// KING-CASTS (docs/notes/king-casts.md): each of the king's spells travels its own way, by its school and, where it has an identity of its
// own, by the spell; each ruler adds its own flourish (sigil, gesture, tint, touch); no cast is a streak from the hand. Looks only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  CAST_LOOKS, castLife, castTints, dropAt, DROP_HANG, fallFrom, gestureAt, lobAt, PIECES, RULER_STYLE, SCHOOL_COLOUR, scatter, sigilAt, SIGIL_ORDER, swarmAt, WAY_MS, weaveAt,
  type School,
} from '../src/kingCastRules';
import '../src/sim/battle';
import { SPELL_IDS, SPELLS, type SpellId } from '../src/sim/spells';
import { SCHOOLS } from '../src/sim/schools';

const RULERS = ['ash_empress', 'ember_sovereign', 'frost_witch', 'gilded_necromancer', 'iron_stag', 'moon_oracle', 'rose_duchess', 'starlit_empress', 'storm_corsair', 'sun_viper'];
const OF: Record<string, School> = { iron_stag: 'steel', ash_empress: 'fire', sun_viper: 'sun', frost_witch: 'ice', storm_corsair: 'storm', rose_duchess: 'thorns', moon_oracle: 'stars', gilded_necromancer: 'death' };

test('every spell has a look, in its own school, and none is a streak from the hand', () => {
  assert.deepEqual(Object.keys(CAST_LOOKS).sort(), [...SPELL_IDS].sort());
  for (const [rid, s] of Object.entries(SCHOOLS)) for (const id of s.spells) assert.equal(CAST_LOOKS[id].school, OF[rid], `${id} is cast as its school ${s.name}`);
  for (const id of SPELL_IDS) {
    const look = CAST_LOOKS[id];
    assert.ok(look.way in WAY_MS, id);
    assert.ok(look.n >= 1 && look.n <= 6, `${id}: ${look.n} pieces`);
    // (a spell over the whole field goes to the foes or the heroes it reaches, not to a tile no one tapped)
    if (SPELLS[id].target === 'all') assert.notEqual(look.to, 'tile', `${id} reaches those it touches`);
  }
});

test("each school's attacks travel its own way, and no two schools share one", () => {
  const sig: Record<School, SpellId[]> = {
    fire: ['ember', 'meteor', 'cinders', 'inferno'],
    ice: ['iceShard', 'frost', 'hail', 'deepfreeze'],
    storm: ['spark', 'chain', 'staticShock'],
    thorns: ['snare', 'wilt', 'poison'],
    stars: ['fallingStar', 'blink'],
    death: ['graveBolt', 'drain', 'deathMark'],
    steel: ['spearThrow', 'shieldBash'],
    sun: ['sunspark', 'viperStrike', 'venom'],
  };
  const ways = Object.entries(sig).map(([school, ids]) => {
    const w = new Set(ids.map((id) => CAST_LOOKS[id].way));
    assert.equal(w.size, 1, `${school}'s attacks travel one way`);
    return [...w][0];
  });
  assert.equal(new Set(ways).size, ways.length, `the schools' ways: ${ways.join(', ')}`);
  assert.equal(CAST_LOOKS.ember.piece, 'fireball');
  assert.equal(CAST_LOOKS.iceShard.piece, 'shard');
  assert.equal(CAST_LOOKS.spark.piece, 'bolt');
  assert.equal(CAST_LOOKS.snare.piece, 'vine');
  assert.equal(CAST_LOOKS.graveBolt.piece, 'wisp');
});

test('a spell with an identity of its own has its own look: walls, shields, heals, a pull, a gust, a cry, a summoning, a sweep', () => {
  for (const id of ['firewall', 'icewall', 'bonewall', 'pikeWall'] as SpellId[]) assert.equal(CAST_LOOKS[id].way, 'wall', id);
  for (const id of ['shield', 'frostArmour', 'thornMantle', 'bulwark', 'foresight'] as SpellId[]) assert.equal(CAST_LOOKS[id].way, 'ward', id);
  for (const id of ['heal', 'hearthfire', 'rosewater', 'mendingFrost', 'renewal', 'radiance', 'dawn'] as SpellId[]) assert.equal(`${CAST_LOOKS[id].way}:${CAST_LOOKS[id].piece}`, 'sky:pillar', id);
  assert.equal(CAST_LOOKS.gravityWell.way, 'swirl');
  assert.equal(CAST_LOOKS.gale.way, 'gust');
  for (const id of ['rally', 'warcry', 'timeSlip'] as SpellId[]) assert.equal(CAST_LOOKS[id].way, 'shout', id);
  for (const id of ['wolves', 'raisedead', 'armyOfDead', 'mirage'] as SpellId[]) assert.equal(CAST_LOOKS[id].way, 'swirl', id);
  for (const id of ['lance', 'sunbeam', 'glacier', 'comet', 'briarLash', 'boneSpear', 'ballLightning'] as SpellId[]) assert.equal(CAST_LOOKS[id].way, 'sweep', id);
});

test("each ruler's flourish is its own: a sigil, a gesture, a colour, a touch", () => {
  assert.deepEqual(Object.keys(RULER_STYLE).sort(), RULERS);
  assert.deepEqual([...SIGIL_ORDER].sort(), RULERS);
  assert.equal(new Set(Object.values(RULER_STYLE).map((s) => s.colour)).size, RULERS.length, 'a colour each');
  assert.equal(new Set(Object.values(RULER_STYLE).map((s) => s.touch)).size, RULERS.length, 'a touch each');
  assert.deepEqual(new Set(Object.values(RULER_STYLE).map((s) => s.gesture)), new Set(['raise', 'thrust', 'sweep']));
  // (the same spell from two kings: tinted apart, edged in each one's colour)
  for (const id of ['ember', 'iceShard', 'heal', 'graveBolt'] as SpellId[]) {
    const a = castTints(CAST_LOOKS[id], 'frost_witch');
    const b = castTints(CAST_LOOKS[id], 'ash_empress');
    assert.notDeepEqual(a, b, id);
    assert.equal(a.edge, RULER_STYLE.frost_witch.colour);
  }
});

test("a ruler's tint never loses the school: a painted piece stays light (fire is still fire), a white one leans to its school", () => {
  const ch = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  for (const r of RULERS) {
    // (Frost Witch's fireball: the painted fire under a light, cold-edged tint)
    for (const c of ch(castTints(CAST_LOOKS.ember, r).piece)) assert.ok(c >= 0xa0, `${r}'s fire keeps its colour`);
    // (a glint of the stars stays nearer its school's colour than its ruler's)
    const t = ch(castTints(CAST_LOOKS.fallingStar, r).piece);
    const s = ch(SCHOOL_COLOUR.stars);
    const k = ch(RULER_STYLE[r].colour);
    const d = (x: number[], y: number[]) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
    assert.ok(d(t, s) <= d(t, k) + 1, `${r}'s starfall is still the stars'`);
  }
});

test('the paths: a lob arcs and lands, a drop forms over its target and falls, a swarm curls out to both sides, a weave sways and arrives', () => {
  const from = { x: 0, y: 0 };
  const to = { x: 200, y: -100 };
  assert.deepEqual([lobAt(from, to, 0).x, lobAt(from, to, 0).y], [0, 0]);
  assert.deepEqual([lobAt(from, to, 1).x, lobAt(from, to, 1).y], [200, -100]);
  assert.ok(lobAt(from, to, 0.5).y < -50 - 40, 'it rises over the straight line');
  assert.deepEqual(dropAt(to, 0.2), { x: 200, y: -100 - DROP_HANG, formed: 0.2 / 0.55 });
  assert.equal(dropAt(to, 1).y, -100);
  const a = swarmAt(from, to, 0.4, 0);
  const b = swarmAt(from, to, 0.4, 1);
  const side = (p: { x: number; y: number }) => Math.sign(to.x * p.y - to.y * p.x);
  assert.notEqual(side(a), side(b), 'two wisps curl out to either side');
  assert.ok(Math.hypot(swarmAt(from, to, 1, 3).x - 200, swarmAt(from, to, 1, 3).y + 100) < 1e-6);
  assert.ok(Math.abs(weaveAt(from, to, 0.1).y - lerpLine(0.1)) > 1, 'it sways off the line');
  assert.ok(Math.hypot(weaveAt(from, to, 1).x - 200, weaveAt(from, to, 1).y + 100) < 1e-6);
  const f = fallFrom(to, false);
  assert.ok(f.y < to.y && f.x < to.x, 'a star falls at an angle from above, from the king’s side');
  assert.equal(scatter(to, 3).length, 3);
  assert.deepEqual(scatter(to, 3)[0], to);
  function lerpLine(k: number) {
    return -100 * k;
  }
});

test("the gesture: a raised hand rises, a thrust goes out to the target, a sweep crosses; the sigil comes and goes (still for reduced motion)", () => {
  assert.ok(gestureAt('raise', 0.35, 0.35, false).dy < -20);
  assert.ok(gestureAt('thrust', 0.4, 0.35, false).dx > 10);
  assert.ok(gestureAt('thrust', 0.4, 0.35, true).dx < -10, 'thrust the way the king faces');
  assert.ok(gestureAt('sweep', 0.02, 0.35, false).dx < 0 && gestureAt('sweep', 0.35, 0.35, false).dx > 0, 'swept across');
  assert.equal(sigilAt(-1, 1000, false).alpha, 0);
  assert.ok(sigilAt(400, 1000, false).alpha > 0.8);
  assert.equal(sigilAt(1000, 1000, false).alpha, 0);
  assert.deepEqual(sigilAt(400, 1000, true), { alpha: 0.7, scale: 1, turn: 0 });
  for (const id of SPELL_IDS) assert.ok(castLife(CAST_LOOKS[id]) < 2000, `${id} is done in under 2 s`);
});

test('the rendered pieces are in the build: the sheets, their manifest and the service worker', () => {
  for (const f of ['elements.webp', 'beams.webp', 'sigils.webp', 'casts.json']) assert.ok(existsSync(`src/art/fx/king-casts/${f}`), f);
  const meta = JSON.parse(readFileSync('src/art/fx/king-casts/casts.json', 'utf8'));
  assert.deepEqual(meta.elements, [...PIECES]);
  assert.deepEqual(meta.sigils, SIGIL_ORDER);
  assert.match(readFileSync('build.mjs', 'utf8'), /ui\/king-casts\/\$\{f\}/);
});
