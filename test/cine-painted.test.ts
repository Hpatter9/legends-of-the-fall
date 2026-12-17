// CINE-PAINTED (docs/notes/cine-painted.md): the story films as painted panels. The rules that pick each shot's panel, the speaker's
// painted face and the camera's move are pure (`render/paintedRules.ts`); these hold them to the pilot (the Orc Warband's march and
// its first boss) and to every film a player can meet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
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

test('a figure is always a painting key, never a pixel fighter: heroes by portrait, Eidolons, givers, the ruler, the goat', () => {
  assert.equal(figKeyOf({ role: 'party:0', x: 0, facing: 'left' }, { kind: 'knight', name: 'Knight' }), 'hero:knight');
  assert.equal(figKeyOf({ role: 'party:0', x: 0, facing: 'left', look: 1 }, { kind: 'knight', name: 'Knight' }), 'awake:knight');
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
        for (const f of p.figs) assert.match(f.key, /^(hero|awake|foe|giver|eidolon):\w+$|^(king|duchess)$/, `${id} shot ${i}`);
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

/** The paintings before the foes' and rulers' landed (0.641): every hero, giver, Eidolon and Duchess painted, no foe, no ruler. */
const withoutFoes = (k: string): boolean => !k.startsWith('foe:') && k !== 'king';
/** The paintings as they stand, read from the files `paintedArt.ts` imports (CINE-WIRE: every foe in `src/art/cine/`, the ten rulers). */
const onDisk = (k: string): boolean => {
  const [kind, id] = k.split(':');
  if (kind === 'foe') return existsSync(`src/art/cine/foe-${id}.webp`);
  if (kind === 'king') return readdirSync('src/art/cine').filter((f) => f.startsWith('ruler-')).length >= 10;
  if (kind === 'hero') return existsSync(`src/art/heroes/${id}-portrait.webp`);
  if (kind === 'awake') return existsSync(`src/art/heroes/awakened-${id}.webp`);
  return true;
};

test('a film plays painted only when every figure in it has its painting (the pilot waited for its foes until they were painted)', () => {
  const pilot = ['intro:orcs', 'boss:orcs'].map((id) => direct(SCENES[id]));
  for (const s of pilot) {
    const cast = castOf(s, players);
    assert.equal(playsPainted(s, cast, withoutFoes), false, `${s.id} plays pixel without its foes' paintings`);
    assert.equal(playsPainted(s, cast, () => true), true, `${s.id} switches by itself once they are`);
  }
  assert.deepEqual(figuresOf(pilot[0], castOf(pilot[0], players)).filter((k) => !withoutFoes(k)).sort(), ['foe:orcGrunt', 'foe:orcWarlord']);
  // (a kindred pair's tale: two heroes, painted even then; the opening needed the ruler and the warlord)
  const bond = direct(SCENES['bond:knight|peasant:1']);
  assert.equal(playsPainted(bond, castOf(bond, players), withoutFoes), true);
  const opening = direct(SCENES.opening);
  assert.equal(playsPainted(opening, castOf(opening, players), withoutFoes), false);
  // (CINE-WIRE: with the paintings as they stand, the pilot and the opening play painted)
  for (const s of [...pilot, opening]) assert.equal(playsPainted(s, castOf(s, players), onDisk), true, `${s.id} plays painted now`);
  // (a land without a painting does not hold a film back: only figures count)
  assert.ok(figuresOf(bond, castOf(bond, players)).every((k) => /^(hero|awake|giver|eidolon):|^duchess$/.test(k)));
});

// (CALAMITY-GONE: 332, the Calamity's elite meeting, its first ascension and its six heralds' second forms gone with it; VAELKHAR-CHAIN: 333,
//  his chain's prologue back)
test('every one of the 333 films a player can meet plays painted (290 did before the foes and rulers were painted)', () => {
  const hidden = new Set(['spire']);
  const met = SCENE_ORDER.map((id) => SCENES[id]).filter((s) => !hidden.has(s.moment.kind));
  const painted = met.filter((s) => {
    const d = direct(s);
    return playsPainted(d, castOf(d, players), onDisk);
  });
  const before = met.filter((s) => {
    const d = direct(s);
    return playsPainted(d, castOf(d, players), withoutFoes);
  });
  assert.equal(met.length, 333);
  assert.equal(before.length, 290);
  assert.equal(painted.length, 333);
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
  // (all ten play painted (nine while CALAMITY-GONE had taken Vaelkhar's chain and its prologue; VAELKHAR-CHAIN brought it back) with the foes painted; before them the two court films before a fight waited for their foes)
  const showing = placed.filter((s) => {
    const d = direct(s);
    return playsPainted(d, castOf(d, players), onDisk);
  });
  assert.equal(showing.length, 10);
  assert.equal(placed.filter((s) => playsPainted(direct(s), castOf(direct(s), players), withoutFoes)).length, 8);
  // (a film with no place, or one not painted, is on its land)
  const bond = direct(SCENES['bond:knight|peasant:1']);
  assert.equal(panelOf(bond, 0, 0, castOf(bond, players)).land, 'plains');
  assert.equal(panelOf({ ...bond, place: 'nowhere' }, 0, 0, castOf(bond, players)).land, 'plains');
});

test('the opening opens on the Last Keep’s title panel, then its land', () => {
  const s = direct(SCENES.opening);
  const cast = castOf(s, players);
  assert.equal(panelOf(s, 0, 0, cast).land, 'place:lastKeep');
  assert.equal(panelOf(s, 1, 0, cast).land, 'highlands');
  assert.ok(PAINTED_PLACES.includes('lastKeep'));
});
