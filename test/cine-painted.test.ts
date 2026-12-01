// CINE-PAINTED (docs/notes/cine-painted.md): the story films as painted panels. The rules that pick each shot's panel, the speaker's
// painted face and the camera's move are pure (`render/paintedRules.ts`); these hold them to the pilot (the Orc Warband's march and
// its first boss) and to every film a player can meet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, SCENE_ORDER } from '../src/sim/sceneScripts';
import { direct } from '../src/sim/cineDirector';
import { castOf } from '../src/sim/sceneRules';
import { figKeyOf, kenAt, kenOf, panelKey, panelOf, PAINTED_SCENES, speakerKey } from '../src/render/paintedRules';

const players = { party: ['knight', 'archer', 'cleric'], lead: 'knight' };

test('the painted player is the one that plays the films', () => {
  assert.equal(PAINTED_SCENES, true);
});

test('the Orc Warband march: the land for the narrator, the warlord arriving from below, each speaker in a panel of their own', () => {
  const s = direct(SCENES['intro:orcs']);
  const cast = castOf(s, players);
  const first = panelOf(s, 0, 0, cast);
  assert.equal(first.layout, 'vista');
  assert.equal(first.land, 'warcamp');
  assert.equal(first.figs.length, 0);
  const arrival = s.shots.findIndex((x) => x.angle === 'low');
  const a = panelOf(s, arrival, 0, cast);
  assert.equal(a.layout, 'arrival');
  assert.deepEqual(a.figs.map((f) => f.key), ['foe:orcWarlord']);
  // (every line said by someone shows that one, with their face in the box)
  s.shots.forEach((sh, i) =>
    (sh.lines ?? []).forEach((l, b) => {
      if (l.who === 'narrator') return;
      const p = panelOf(s, i, b, cast);
      assert.ok(p.figs.some((f) => f.who === l.who), `${l.who} is in the panel of their line`);
      assert.ok(speakerKey(s, l.who, i, cast), `${l.who} has a face for the box`);
    }),
  );
  assert.equal(speakerKey(s, 'hero', 0, cast), 'hero:knight');
});

test('the Orc Warband first boss: the chieftain on the title card from below, then the hero answering', () => {
  const s = direct(SCENES['boss:orcs']);
  const cast = castOf(s, players);
  const keys = s.shots.map((_, i) => panelOf(s, i, 0, cast).figs.map((f) => f.key).join());
  assert.ok(keys.includes('foe:orcChieftain'));
  assert.ok(keys.includes('hero:knight'));
  const titled = s.shots.findIndex((x) => x.title);
  assert.equal(panelOf(s, titled, 0, cast).layout, 'arrival');
});

test('a figure is always a painting key, never a pixel fighter: heroes by portrait, heralds, Eidolons, givers, the ruler, the goat', () => {
  assert.equal(figKeyOf({ role: 'party:0', x: 0, facing: 'left' }, { kind: 'knight', name: 'Knight' }), 'hero:knight');
  assert.equal(figKeyOf({ role: 'party:0', x: 0, facing: 'left', look: 1 }, { kind: 'knight', name: 'Knight' }), 'awake:knight');
  assert.equal(figKeyOf({ role: 'unit:calBoss1', x: 0, facing: 'left' }, { kind: 'calBoss1', name: 'Gorvak' }), 'herald:calBoss1');
  assert.equal(figKeyOf({ role: 'unit:nivraWyrm', x: 0, facing: 'left' }, { kind: 'nivraWyrm', name: 'Nivra' }), 'eidolon:nivra');
  assert.equal(figKeyOf({ role: 'face:gwen', x: 0, facing: 'left' }, { kind: null, name: 'Gwen' }), 'giver:gwen');
  assert.equal(figKeyOf({ role: 'duchess', x: 0, facing: 'left' }, { kind: null, name: 'Duchess' }), 'duchess');
  assert.equal(figKeyOf({ role: 'unit:standKing', x: 0, facing: 'left' }, { kind: 'standKing', name: 'King' }), 'king');
  for (const id of SCENE_ORDER) {
    const s = direct(SCENES[id]);
    const cast = castOf(s, players);
    s.shots.forEach((sh, i) => {
      for (let b = 0; b <= (sh.lines?.length ?? 0); b++) {
        const p = panelOf(s, i, b, cast);
        assert.ok(p.land, `${id} shot ${i} has a land`);
        for (const f of p.figs) assert.match(f.key, /^(hero|awake|herald|foe|giver|eidolon):\w+$|^(king|duchess)$/, `${id} shot ${i}`);
        assert.ok(p.figs.length <= 2);
        assert.equal(panelKey(p), panelKey(panelOf(s, i, b, cast)), 'the same beat gives the same panel');
      }
    });
  }
});

test('the camera glides gently over a panel, and holds still with reduced motion', () => {
  const push = kenOf('pushIn', 'solo', false);
  assert.ok(push.to.s > push.from.s && push.to.s - push.from.s <= 0.2);
  const pan = kenOf('pan', 'vista', false);
  assert.ok(pan.from.x > 0 && pan.to.x < 0 && Math.abs(pan.from.x) <= 0.1);
  for (const m of ['pushIn', 'pullOut', 'pan', 'track', 'snapZoom', 'rack', 'drift', 'shake', 'still'] as const) {
    const k = kenOf(m, 'dutch', true);
    assert.deepEqual(k.from, k.to, `${m} is still when calm`);
    assert.equal(k.from.r, 0, 'no tilt when calm');
  }
  assert.ok(kenOf('still', 'dutch', false).from.r !== 0, 'a Dutch panel tilts');
  // (eased: it starts where it starts and lands where it ends; a snap zoom lands early)
  assert.deepEqual(kenAt(push, 'pushIn', 0, 4), push.from);
  assert.ok(Math.abs(kenAt(push, 'pushIn', 4, 4).s - push.to.s) < 1e-9);
  const snap = kenOf('snapZoom', 'solo', false);
  assert.ok(Math.abs(kenAt(snap, 'snapZoom', 0.5, 4).s - snap.to.s) < 1e-9);
});
