// SCENES-ALIVE (docs/notes/scenes-alive.md): the painted films' paintings brought to life, one loop per painting. Which loop a land or a
// figure plays, when loops play at all, and the pilot (the Frost Witch's quest films) asked for by name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { questBattleById } from '../src/sim/questBattles';
import { direct } from '../src/sim/cineDirector';
import { castOf } from '../src/sim/sceneRules';
import { panelOf, speakerKey } from '../src/render/paintedRules';
import { loopName, loopsPlay, loopUrl } from '../src/render/aliveLoopRules';

const players = { party: ['knight', 'archer', 'cleric'], lead: 'knight' };

test('a painting\'s loop is named as the tools name it', () => {
  assert.equal(loopName({ land: 'forest' }), 'land-forest');
  assert.equal(loopName({ land: 'place:sanctum' }), 'land-place-sanctum');
  assert.equal(loopName({ fig: 'giver:kWitch', ruler: 'iron_stag' }), 'giver-kWitch');
  assert.equal(loopName({ fig: 'foe:forestBoss3', ruler: 'iron_stag' }), 'foe-forestBoss3');
  assert.equal(loopName({ fig: 'duchess', ruler: 'iron_stag' }), 'duchess');
  // (the player's ruler: each ruler's own painting)
  assert.equal(loopName({ fig: 'king', ruler: 'frost_witch' }), 'king-frost_witch');
});

test('loops play unless motion is reduced or the battery saver is on; a painting without its loop keeps its still', () => {
  assert.equal(loopsPlay({ reduced: false, saver: false }), true);
  assert.equal(loopsPlay({ reduced: true, saver: false }), false);
  assert.equal(loopsPlay({ reduced: false, saver: true }), false);
  assert.equal(loopUrl('land-forest', ['land-forest']), 'cine-alive/land-forest.mp4');
  assert.equal(loopUrl('land-forest', []), null);
});

test('the pilot: the Frost Witch\'s quest films show the forest and the swamp, her face and the Last Reader', () => {
  const lands = new Set<string>();
  const figs = new Set<string>();
  for (const id of ['kbWitchMargins', 'kbWitchFootnote', 'kbWitchWinter']) {
    const q = questBattleById(id);
    assert.ok(q, id);
    for (const make of [q.before, q.after]) {
      const s = direct(make([]));
      const cast = castOf(s, players);
      s.shots.forEach((sh, i) => {
        for (let b = 0; b <= (sh.lines?.length ?? 0); b++) {
          const p = panelOf(s, i, b, cast);
          lands.add(loopName({ land: p.land }));
          for (const f of p.figs) figs.add(loopName({ fig: f.key, ruler: 'iron_stag' }));
        }
        for (const l of sh.lines ?? []) if (l.who !== 'narrator') speakerKey(s, l.who, i, cast);
      });
    }
  }
  assert.deepEqual([...lands].sort(), ['land-forest', 'land-swamp']);
  for (const f of ['giver-kWitch', 'foe-forestBoss3']) assert.ok(figs.has(f), f);
});

test('every loop built in is a painting the films show by that name', () => {
  const dir = 'src/art/cine/alive';
  if (!existsSync(dir)) return;
  for (const f of readdirSync(dir)) {
    assert.match(f, /^(land|giver|foe|king|hero|awake|eidolon)-[\w-]+\.mp4$|^duchess\.mp4$/, f);
  }
});

/* ------------------------------------------------------------ stage 1: alive in code */
import { airOf, bodyOf, breathAt, driftAt, mistOf, phaseOf, BREATH_S, DRIFT } from '../src/render/figureLifeRules';

test('a breath rises and falls once a cycle, in quickly and out slowly, and two figures do not breathe together', () => {
  assert.ok(breathAt(0) < 0.01);
  assert.ok(Math.abs(breathAt(BREATH_S * 0.4) - 1) < 0.01);
  assert.ok(breathAt(BREATH_S * 0.999) < 0.01);
  for (let t = 0; t < 10; t += 0.1) assert.ok(breathAt(t) >= 0 && breathAt(t) <= 1);
  assert.notEqual(phaseOf('giver:kWitch'), phaseOf('foe:forestBoss3'));
  assert.equal(phaseOf('hero:knight'), phaseOf('hero:knight'));
  for (let t = 0; t < 30; t += 0.5) assert.ok(Math.abs(driftAt(t).x) <= DRIFT && Math.abs(driftAt(t).y) <= DRIFT);
});

test('the body in a painting: a full figure is planted at its feet, a bust is not, and the chest sits where each has it', () => {
  // (a standing figure: margin, a head, a body, feet, margin)
  const full = [0, 0, 10, 20, 40, 40, 40, 40, 40, 30, 30, 20, 0];
  const b = bodyOf(full, 100);
  assert.equal(b.bust, false);
  assert.ok(b.top > 0.1 && b.bottom < 1);
  assert.ok(b.chest > b.top && b.chest < b.top + (b.bottom - b.top) * 0.5);
  // (a bust: cut off at the picture's foot, wide there)
  const bust = bodyOf([0, 20, 30, 50, 70, 80, 90, 90], 100);
  assert.equal(bust.bust, true);
  assert.ok(bust.chest > 0.5);
});

test('the air of a panel: the shot\'s own, else the Frost Witch\'s winter, else the land\'s; the mist of a land', () => {
  assert.equal(airOf('embers', 'forest', ['giver:kWitch'], 'iron_stag'), 'embers');
  assert.equal(airOf(undefined, 'forest', ['giver:kWitch'], 'iron_stag'), 'snow');
  assert.equal(airOf('none', 'forest', ['hero:knight'], 'iron_stag'), 'leaves');
  assert.equal(airOf(undefined, 'forest', ['king'], 'frost_witch'), 'snow');
  assert.equal(airOf(undefined, 'volcano', [], 'iron_stag'), 'embers');
  assert.equal(airOf(undefined, 'nowhere', [], 'iron_stag'), 'motes');
  assert.ok(mistOf('swamp'));
  assert.equal(mistOf('volcano'), null);
});

test('a line said by someone other than the one the shot is framed on shows the speaker too (the Frost Witch over the lead)', () => {
  const s = direct(questBattleById('kbWitchWinter')!.after([]));
  const cast = castOf(s, players);
  const i = s.shots.findIndex((sh) => sh.subject === 'lead' && sh.lines?.some((l) => l.who === 'witch'));
  assert.ok(i >= 0);
  const p = panelOf(s, i, 0, cast);
  assert.equal(p.layout, 'two');
  assert.deepEqual(p.figs.map((f) => f.who).sort(), ['lead', 'witch']);
  assert.ok(p.figs.some((f) => f.key === 'giver:kWitch'));
});
