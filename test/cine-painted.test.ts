// CINE-PAINTED (docs/notes/cine-painted.md): the story films as painted panels. The rules that pick each shot's panel, the speaker's
// painted face and the camera's move are pure (`render/paintedRules.ts`); these hold them to the pilot (the Orc Warband's march and
// its first boss) and to every film a player can meet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, SCENE_ORDER, type Scene } from '../src/sim/sceneScripts';
import { CHAINS } from '../src/sim/eidolonChainData';
import { questBattleById } from '../src/sim/questBattles';
import { direct } from '../src/sim/cineDirector';
import { castOf } from '../src/sim/sceneRules';
import { figKeyOf, figuresOf, kenAt, kenOf, panelKey, panelOf, PAINTED_PLACES, PAINTED_SCENES, playsPainted, speakerKey } from '../src/render/paintedRules';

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

/** The paintings as they stand: every hero, herald, giver, Eidolon and Duchess painted; no foe and no ruler yet. */
const today = (k: string): boolean => !k.startsWith('foe:') && k !== 'king';

test('a film plays painted only when every figure in it has its painting; the pilot waits for its four', () => {
  const pilot = ['intro:orcs', 'boss:orcs'].map((id) => direct(SCENES[id]));
  for (const s of pilot) {
    const cast = castOf(s, players);
    assert.equal(playsPainted(s, cast, today), false, `${s.id} plays pixel until its foes are painted`);
    assert.equal(playsPainted(s, cast, () => true), true, `${s.id} switches by itself once they are`);
  }
  assert.deepEqual(figuresOf(pilot[0], castOf(pilot[0], players)).filter((k) => !today(k)).sort(), ['foe:orcGrunt', 'foe:orcWarlord']);
  // (a kindred pair's tale: two heroes, so painted today; the opening waits for the ruler and the warlord)
  const bond = direct(SCENES['bond:knight|peasant:1']);
  assert.equal(playsPainted(bond, castOf(bond, players), today), true);
  const opening = direct(SCENES.opening);
  assert.equal(playsPainted(opening, castOf(opening, players), today), false);
  // (a land without a painting does not hold a film back: only figures count)
  assert.ok(figuresOf(bond, castOf(bond, players)).every((k) => /^(hero|awake|herald|giver|eidolon):|^duchess$/.test(k)));
});

test('today 296 of the 340 films a player can meet play painted', () => {
  const hidden = new Set(['calOpen', 'calBoss', 'calVictory', 'calAct', 'spire']);
  const met = SCENE_ORDER.map((id) => SCENES[id]).filter((s) => !s.calamity && !hidden.has(s.moment.kind));
  const painted = met.filter((s) => {
    const d = direct(s);
    return playsPainted(d, castOf(d, players), today);
  });
  assert.equal(met.length, 340);
  assert.equal(painted.length, 296);
});

/* ------------------------------------------------------------ CINE-BACKDROPS: a film set in a painted place */

test('a film set in a painted place shows that painting behind every panel; the pixel player keeps the land', () => {
  const placed: Scene[] = [];
  for (const c of CHAINS) if (c.prologue) placed.push(c.prologue);
  for (const id of ['theAppeal', 'usurperHall']) {
    const qb = questBattleById(id)!;
    placed.push(qb.before!(['knight']), qb.after!(['knight']));
  }
  assert.equal(placed.length, 10);
  for (const s of placed) {
    assert.ok(s.place && PAINTED_PLACES.includes(s.place), `${s.id} names a painted place`);
    const d = direct(s);
    const cast = castOf(d, players);
    d.shots.forEach((sh, i) => {
      for (let b = 0; b <= (sh.lines?.length ?? 0); b++) assert.equal(panelOf(d, i, b, cast).land, `place:${s.place}`, `${s.id} shot ${i}`);
    });
    // (the land under it stays for the pixel player)
    assert.ok(s.shots[0].look, `${s.id} keeps its land`);
  }
  assert.deepEqual([...new Set(placed.slice(0, 6).map((s) => s.place))], ['sanctum']);
  assert.deepEqual([...new Set(placed.slice(6).map((s) => s.place))], ['throneHall']);
  // (today: the six prologues and the two films after a court fight play painted, so show their place; the two before wait for their foes)
  const showing = placed.filter((s) => {
    const d = direct(s);
    return playsPainted(d, castOf(d, players), today);
  });
  assert.equal(showing.length, 8);
  // (a film with no place, or one not painted, is on its land)
  const bond = direct(SCENES['bond:knight|peasant:1']);
  assert.equal(panelOf(bond, 0, 0, castOf(bond, players)).land, 'plains');
  assert.equal(panelOf({ ...bond, place: 'nowhere' }, 0, 0, castOf(bond, players)).land, 'plains');
});
