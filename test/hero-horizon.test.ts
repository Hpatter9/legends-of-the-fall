// RAVENS stage 3 (docs/notes/ravens-3.md, `src/heroHorizonRules.ts`), in place of HERO-ROW's statues: the heroes still to answer on the
// Hero Field's horizon, each a silhouette by a far campfire. Their order (nearest to answering first, the secrets last), what the horizon
// and a card say (a secret hero keeps its secret), the letters a card shows, which arrivals are due and that each plays once, where an
// arrival is at a moment, and the road it walks in along.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { newMeta, type Meta } from '../src/sim/meta';
import { ALL_HEROES } from '../src/sim/units';
import { needOf } from '../src/sim/unlock';
import { CONTENT_KINDS, PULL_HEROES } from '../src/sim/unlockRules';
import { heroName } from '../src/sim/heroNames';
import { letterOf, LETTER_STAGES } from '../src/ravenLetters';
import { ARRIVALS_KEY as SHARED_KEY } from '../src/ravenShared';
import {
  ARRIVALS_KEY, CLOSE_MS, FADE_MS, GLIDE_MS, LETTER_HEADS, RISE_MS, WALK_MOST_MS, circling, flicker, horizonOrder, horizonWords, lettersOf,
  ravenArtToLoad, revealAt, revealMs, revealsDue, roadAt, roadBend, roadLength, walkMs,
} from '../src/heroHorizonRules';

const metaWith = (owned: string[], pleas: Record<string, number> = {}): Meta => ({ ...newMeta(7), unlocked: owned, unlock: pleas });

test('the horizon is every hero still to answer, nearest first: the most pleas first, then those none has reached, then the secrets', () => {
  const owned = PULL_HEROES.slice(0, 10);
  const [a, b, c, d] = PULL_HEROES.slice(10, 14);
  const m = metaWith(owned, { [c]: 5, [d]: 12, [a]: 5 });
  const order = horizonOrder(m, ALL_HEROES);
  assert.equal(order.length, ALL_HEROES.length - owned.length, 'one far fire a hero still to answer');
  assert.deepEqual(new Set(order), new Set(ALL_HEROES.filter((k) => !owned.includes(k))));
  // (the most pleas first; of equal pleas, the game's own order)
  assert.deepEqual(order.slice(0, 3), [d, a, c]);
  assert.equal(order[3], b, 'then the first none has reached');
  // (the secrets last, in the game's order: they show no progress)
  const secrets = order.filter((k) => CONTENT_KINDS.includes(k));
  assert.deepEqual(order.slice(-secrets.length), ALL_HEROES.filter((k) => CONTENT_KINDS.includes(k) && !owned.includes(k)));
  // (a secret who has answered is no longer on the horizon)
  assert.ok(!horizonOrder(metaWith([...owned, CONTENT_KINDS[0]]), ALL_HEROES).includes(CONTENT_KINDS[0]));
});

test('under a far hero: "Pleas 7/14" with its bar; its card the class, how it answers, its pleas received and its letters', () => {
  const kind = PULL_HEROES[20];
  const m = metaWith(PULL_HEROES.slice(0, 6), { [kind]: 3 });
  const w = horizonWords(m, kind);
  const need = needOf(m);
  assert.equal(w.plate, `Pleas 3/${need}`);
  assert.deepEqual([w.now, w.need], [3, need]);
  assert.equal(w.name, heroName(kind));
  assert.ok(w.cls && w.cls.length > 2, 'its class');
  assert.match(w.how, /Rookery/);
  assert.equal(w.progress, `Pleas received 3/${need}`);
  // (none reached yet: 0, and how the pleas go)
  const none = horizonWords(m, PULL_HEROES[21]);
  assert.equal(none.plate, `Pleas 0/${need}`);
  assert.match(none.how, /No raven has reached this hero yet/);
  // (a hero who has answered, about to walk in: no count)
  const joined = horizonWords(metaWith([...PULL_HEROES.slice(0, 6), kind]), kind);
  assert.deepEqual([joined.plate, joined.need, joined.name], ['Answered!', 0, heroName(kind)]);
});

test('a card\'s letters: one a plea milestone, in order, each the hero\'s own words; all four once it has answered', () => {
  const kind = PULL_HEROES[20];
  // (enough owned that a hero needs several pleas, so each milestone has a count of its own)
  const owned = PULL_HEROES.slice(0, 30).filter((k) => k !== kind);
  const need = needOf(metaWith(owned));
  assert.ok(need >= 4, `${need}`);
  const at = (have: number) => lettersOf(metaWith(owned, { [kind]: have }), kind);
  assert.deepEqual(at(0).map((l) => l.stage), ['ignored'], 'no plea yet: the raven came back with nothing');
  assert.deepEqual(at(1).map((l) => l.stage), ['ignored', 'read']);
  assert.deepEqual(at(Math.ceil(need / 2)).map((l) => l.stage), ['ignored', 'read', 'considering']);
  const all = lettersOf(metaWith([...owned, kind]), kind);
  assert.deepEqual(all.map((l) => l.stage), [...LETTER_STAGES], 'answered: every letter');
  for (const l of all) assert.equal(l.text, letterOf(kind, l.stage));
  assert.deepEqual(horizonWords(metaWith(owned, { [kind]: 1 }), kind).letters, at(1));
  // (each stage has its heading)
  for (const s of LETTER_STAGES) assert.ok(LETTER_HEADS[s].length > 2, s);
  // (every hero has its four letters to show)
  for (const k of ALL_HEROES.filter((x) => !CONTENT_KINDS.includes(x))) assert.equal(lettersOf(metaWith([k]), k).length, 4, k);
});

test('a secret hero keeps its secret on the horizon: "???", no class, no count, no letters', () => {
  const m = metaWith(PULL_HEROES.slice(0, 6));
  for (const kind of CONTENT_KINDS) {
    const w = horizonWords(m, kind);
    assert.equal(w.secret, true);
    assert.equal(w.name, '???');
    assert.equal(w.plate, '???');
    assert.equal(w.cls, undefined);
    assert.equal(w.progress, undefined);
    assert.equal(w.need, 0);
    assert.deepEqual(w.letters, []);
    assert.ok(!w.how.includes(heroName(kind)), 'never its name');
  }
});

test('an arrival is due for each hero on the horizon last time who has answered since, once; none on a first look', () => {
  const [a, b, c] = PULL_HEROES.slice(10, 13);
  assert.deepEqual(revealsDue(null, new Set([a])), [], 'a first look: nothing to play (what is shown is noted)');
  assert.deepEqual(revealsDue([a, b, c], new Set([c, a])), [a, c], 'in the order they stood');
  assert.deepEqual(revealsDue([b], new Set([a, c])), [], 'once played, never again');
  // (the page writes what it shows as an arrival begins, so leaving half way never plays it twice)
  const field = readFileSync('src/heroField.ts', 'utf8');
  assert.match(field, /Object\.assign\(rv, \{ statue: \{ \.\.\.st\.spot \}, bend, dist:[^\n]*\);\n\s*writeStatues\(\[\.\.\.this\.due, \.\.\.this\.lockedKinds\]\);/);
  assert.match(field, /if \(!shown\) writeStatues\(this\.lockedKinds\);/);
  // (the hand-off: the statues' own key, so an old save's reveals are not played again; the Rookery never writes it)
  assert.equal(ARRIVALS_KEY, 'legends.heroStatues');
  assert.equal(ARRIVALS_KEY, SHARED_KEY);
  assert.match(field, /localStorage\.setItem\(ARRIVALS_KEY,/);
});

test('an arrival glides to the far fire, the hero rises, walks in along the road and the horizon closes up; with motion reduced, one fade', () => {
  const dist = -300;
  assert.equal(revealAt(0, dist, false).phase, 'glide');
  assert.equal(revealAt(GLIDE_MS + 1, dist, false).phase, 'rise');
  assert.equal(revealAt(GLIDE_MS + RISE_MS + 1, dist, false).phase, 'walk');
  const total = revealMs(dist, false);
  assert.equal(total, GLIDE_MS + RISE_MS + walkMs(dist) + CLOSE_MS);
  assert.equal(revealAt(total - CLOSE_MS / 2, dist, false).phase, 'close');
  assert.equal(revealAt(total + 1, dist, false).phase, 'done');
  // (a long road is walked faster, so a hero from the far horizon never keeps the player waiting)
  assert.equal(walkMs(-20000), WALK_MOST_MS);
  assert.ok(walkMs(-30) >= 400);
  assert.equal(revealAt(0, dist, true).phase, 'fade');
  assert.equal(revealAt(FADE_MS + 1, dist, true).phase, 'done');
  assert.equal(revealMs(dist, true), FADE_MS);
});

test('the road in starts at the far fire, ends at the hero\'s place and bends once, away from the field\'s middle', () => {
  const from: [number, number] = [100, 200];
  const to: [number, number] = [400, 600];
  const bend = roadBend(from, to, 500);
  assert.deepEqual(roadAt(from, to, bend, 0), from);
  assert.deepEqual(roadAt(from, to, bend, 1), to);
  assert.ok(bend[0] < (from[0] + to[0]) / 2, 'a fire left of the middle bends the road out to the left');
  assert.ok(roadBend([900, 200], to, 500)[0] > (900 + to[0]) / 2, 'and right of it, to the right');
  const straight = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const len = roadLength(from, to, bend);
  assert.ok(len > straight && len < straight * 1.5, `${len} against ${straight}`);
  // (the walk goes down the plain all the way: never back up it)
  let y = from[1];
  for (let k = 0.05; k <= 1; k += 0.05) {
    const p = roadAt(from, to, bend, k);
    assert.ok(p[1] >= y - 1e-9);
    y = p[1];
  }
});

test('the fires flicker and the secrets\' ravens circle, each out of step, the same every time; the rules are pure', () => {
  for (let t = 0; t < 5000; t += 37) {
    const f = flicker(t, 'knight');
    assert.ok(f >= 0.69 && f <= 1.01, `${f}`);
  }
  assert.equal(flicker(1234, 'knight'), flicker(1234, 'knight'));
  assert.notEqual(flicker(1234, 'knight'), flicker(1234, 'cleric'));
  const c = circling(800, 'reaper');
  assert.ok(Math.abs(c.dx) <= 1 && Math.abs(c.dy) <= 0.35);
  assert.deepEqual(circling(800, 'reaper'), c);
  assert.doesNotMatch(readFileSync('src/heroHorizonRules.ts', 'utf8'), /Math\.random|Date\.now|performance\.now|document\./);
});

test('the statues are gone: their rules, their paintings and their packing', () => {
  for (const f of ['src/heroStatueRules.ts', 'src/heroStatueArtData.ts', 'src/art/hero-field/statue-plinth.webp', 'src/art/hero-field/statue-stone.webp', 'src/art/hero-field/statue-veiled.webp', 'tools/hero-row/pack.py'])
    assert.ok(!existsSync(f), f);
  const field = readFileSync('src/heroField.ts', 'utf8');
  assert.doesNotMatch(field, /toStone|veiledStone|fragmentsOf|STATUE_ART/);
  // (stage 4's paintings are wired in by name, each with its stand-in until it lands: FIX-FIRST-HOUR moved the names from the field to
  // `ravenArtToLoad`, which asks only for those the build found, and the field loads each part from it)
  assert.deepEqual(ravenArtToLoad(['raven-perch', 'raven-fly', 'letter-sealed', 'campfire-far']), { perch: 'ravens/raven-perch.webp', fly: 'ravens/raven-fly.webp', letter: 'ravens/letter-sealed.webp', fire: 'ravens/campfire-far.webp' });
  assert.deepEqual(ravenArtToLoad([]), {}, 'none painted: none asked for');
  for (const part of ['perch', 'fly', 'letter', 'fire']) assert.ok(field.includes(`if (RAVEN_FILES.${part}) void loadImage(RAVEN_FILES.${part})`), part);
});
