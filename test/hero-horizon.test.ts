// RAVENS stage 3 (docs/notes/ravens-3.md, `src/heroHorizonRules.ts`): the heroes still to answer, as the Heroes page shows them. Their order
// (nearest to answering first, the secrets last), what a window and a card say (a secret hero keeps its secret), the letters a card shows,
// and which arrivals are due, each played once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newMeta, type Meta } from '../src/sim/meta';
import { ALL_HEROES } from '../src/sim/units';
import { needOf } from '../src/sim/unlock';
import { CONTENT_KINDS, PULL_HEROES } from '../src/sim/unlockRules';
import { heroName } from '../src/sim/heroNames';
import { letterOf, LETTER_STAGES } from '../src/ravenLetters';
import { ARRIVALS_KEY as SHARED_KEY } from '../src/ravenShared';
import { ARRIVALS_KEY, LETTER_HEADS, circling, horizonOrder, horizonWords, lettersOf, revealsDue } from '../src/heroHorizonRules';

const metaWith = (owned: string[], pleas: Record<string, number> = {}): Meta => ({ ...newMeta(7), unlocked: owned, unlock: pleas });

test('the dark windows are every hero still to answer, nearest first: the most pleas first, then those none has reached, then the secrets', () => {
  const owned = PULL_HEROES.slice(0, 10);
  const [a, b, c, d] = PULL_HEROES.slice(10, 14);
  const m = metaWith(owned, { [c]: 5, [d]: 12, [a]: 5 });
  const order = horizonOrder(m, ALL_HEROES);
  assert.equal(order.length, ALL_HEROES.length - owned.length, 'one dark window a hero still to answer');
  assert.deepEqual(new Set(order), new Set(ALL_HEROES.filter((k) => !owned.includes(k))));
  // (the most pleas first; of equal pleas, the game's own order)
  assert.deepEqual(order.slice(0, 3), [d, a, c]);
  assert.equal(order[3], b, 'then the first none has reached');
  // (the secrets last, in the game's order: they show no progress)
  const secrets = order.filter((k) => CONTENT_KINDS.includes(k));
  assert.deepEqual(order.slice(-secrets.length), ALL_HEROES.filter((k) => CONTENT_KINDS.includes(k) && !owned.includes(k)));
  // (a secret who has answered is no longer among them)
  assert.ok(!horizonOrder(metaWith([...owned, CONTENT_KINDS[0]]), ALL_HEROES).includes(CONTENT_KINDS[0]));
});

test('under a dark window: "Pleas 7/14" with its bar; its card the class, how it answers, its pleas received and its letters', () => {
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
  // (a hero who has answered, about to be lit: no count)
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

test('a secret hero keeps its secret: "???", no class, no count, no letters', () => {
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

test('an arrival is due for each hero shown waiting last time who has answered since, once; none on a first look', () => {
  const [a, b, c] = PULL_HEROES.slice(10, 13);
  assert.deepEqual(revealsDue(null, new Set([a])), [], 'a first look: nothing to play (what is shown is noted)');
  assert.deepEqual(revealsDue([a, b, c], new Set([c, a])), [a, c], 'in the order they stood');
  assert.deepEqual(revealsDue([b], new Set([a, c])), [], 'once played, never again');
  // (the page writes what it shows as an arrival begins, so leaving half way never plays it twice)
  const page = readFileSync('src/heroWindows.ts', 'utf8');
  assert.match(page, /this\.due\.shift\(\);\n[^\n]*\n\s*writeShown\(\[\.\.\.this\.due, \.\.\.this\.waiting\]\);/);
  assert.match(page, /if \(!shown\) writeShown\(this\.waiting\);/);
  // (the hand-off: the statues' own key, so an old save's reveals are not played again; the Rookery never writes it)
  assert.equal(ARRIVALS_KEY, 'legends.heroStatues');
  assert.equal(ARRIVALS_KEY, SHARED_KEY);
  assert.match(page, /localStorage\.setItem\(ARRIVALS_KEY,/);
});

test('the secrets\' ravens circle, the same every time; the rules are pure', () => {
  const c = circling(800, 'reaper');
  assert.ok(Math.abs(c.dx) <= 1 && Math.abs(c.dy) <= 0.35);
  assert.deepEqual(circling(800, 'reaper'), c);
  assert.doesNotMatch(readFileSync('src/heroHorizonRules.ts', 'utf8'), /Math\.random|Date\.now|performance\.now|document\./);
});
