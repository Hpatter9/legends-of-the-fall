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
