// HERO-ROW part 2 (docs/notes/hero-row.md, `src/heroStatueRules.ts`): the locked heroes as stone statues past the end of the row. Their
// order (nearest to joining first, the secrets last), what a plinth and a card say (a secret hero keeps its secret), which reveals are due
// and that each plays once, and where a reveal is at a moment.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newMeta, type Meta } from '../src/sim/meta';
import { ALL_HEROES } from '../src/sim/units';
import { needOf } from '../src/sim/unlock';
import { CONTENT_KINDS, PULL_HEROES } from '../src/sim/unlockRules';
import { heroName } from '../src/sim/heroNames';
import {
  BURST, CLOSE_MS, CRACK_MS, FADE_MS, GLIDE_MS, STEP_MS, WALK_MOST_MS, fragmentsOf, revealAt, revealMs, revealsDue, statueOrder, statueWords, walkMs,
} from '../src/heroStatueRules';

const metaWith = (owned: string[], shards: Record<string, number> = {}): Meta => ({ ...newMeta(7), unlocked: owned, unlock: shards });

test('the statues are every locked hero, nearest to joining first: the most shards first, then those not begun, then the secrets', () => {
  const owned = PULL_HEROES.slice(0, 10);
  const [a, b, c, d] = PULL_HEROES.slice(10, 14);
  const m = metaWith(owned, { [c]: 5, [d]: 12, [a]: 5 });
  const order = statueOrder(m, ALL_HEROES);
  assert.equal(order.length, ALL_HEROES.length - owned.length, 'one statue a locked hero');
  assert.deepEqual(new Set(order), new Set(ALL_HEROES.filter((k) => !owned.includes(k))));
  // (the most shards first; of equal shards, the game's own order)
  assert.deepEqual(order.slice(0, 3), [d, a, c]);
  assert.equal(order[3], b, 'then the first not begun');
  // (the secrets last, in the game's order: they show no progress)
  const secrets = order.filter((k) => CONTENT_KINDS.includes(k));
  assert.deepEqual(order.slice(-secrets.length), ALL_HEROES.filter((k) => CONTENT_KINDS.includes(k) && !owned.includes(k)));
  // (a secret joined is no longer a statue)
  assert.ok(!statueOrder(metaWith([...owned, CONTENT_KINDS[0]]), ALL_HEROES).includes(CONTENT_KINDS[0]));
});

test('a plinth says "Shards 23/50" with its bar, the card the hero\'s class, how it joins and its progress', () => {
  const kind = PULL_HEROES[20];
  const m = metaWith(PULL_HEROES.slice(0, 6), { [kind]: 3 });
  const w = statueWords(m, kind);
  const need = needOf(m);
  assert.equal(w.plinth, `Shards 3/${need}`);
  assert.deepEqual([w.now, w.need], [3, need]);
  assert.equal(w.name, heroName(kind), 'the name shown (the director\'s lean)');
  assert.ok(w.cls && w.cls.length > 2, 'its class');
  assert.match(w.how, /Recruit tab/);
  assert.equal(w.progress, `3 of ${need} shards`);
  // (not begun yet: 0 on the plinth, and how its shards come)
  const none = statueWords(m, PULL_HEROES[21]);
  assert.equal(none.plinth, `Shards 0/${need}`);
  assert.match(none.how, /Not recruited yet/);
  // (a statue about to crack, its hero joined: its plinth says so, no count)
  const joined = statueWords(metaWith([...PULL_HEROES.slice(0, 6), kind]), kind);
  assert.deepEqual([joined.plinth, joined.need, joined.name], ['Joined!', 0, heroName(kind)]);
});

test('a secret hero keeps its secret on its statue: "???", a few words of its hint, no class, no count', () => {
  const m = metaWith(PULL_HEROES.slice(0, 6));
  for (const kind of CONTENT_KINDS) {
    const w = statueWords(m, kind);
    assert.equal(w.secret, true);
    assert.equal(w.name, '???');
    assert.equal(w.cls, undefined);
    assert.equal(w.progress, undefined);
    assert.equal(w.need, 0);
    assert.ok(w.plinth.length <= 14, `a few words: ${w.plinth}`);
    assert.ok(!w.how.includes(heroName(kind)) && !w.plinth.includes(heroName(kind)), 'never its name');
  }
});

test('a reveal is due for each hero shown as a statue last time that has joined since, once; none on a first look', () => {
  const [a, b, c] = PULL_HEROES.slice(10, 13);
  assert.deepEqual(revealsDue(null, new Set([a])), [], 'a first look: nothing to reveal (what is shown is noted)');
  assert.deepEqual(revealsDue([a, b, c], new Set([c, a])), [a, c], 'in the order they stood');
  // (once played, the field notes the statues it shows now, so the same joining is never due again)
  const shownNow = [b];
  assert.deepEqual(revealsDue(shownNow, new Set([a, c])), []);
  // (the page writes what it shows as a reveal begins, so leaving half way never plays it twice)
  const field = readFileSync('src/heroField.ts', 'utf8');
  assert.match(field, /Object\.assign\(this\.reveal, \{ statue: \{ \.\.\.st\.spot \}, dist: hero\.spot\.x - st\.spot\.x \}\);\n\s*writeStatues\(\[\.\.\.this\.due, \.\.\.this\.lockedKinds\]\);/);
  assert.match(field, /if \(!shown\) writeStatues\(this\.lockedKinds\);/);
  assert.match(readFileSync('src/heroStatueRules.ts', 'utf8'), /STATUES_KEY = 'legends\.heroStatues'/);
});

test('a reveal glides, cracks, bursts, steps down, walks in and closes up, then is done; with motion reduced, one fade', () => {
  const dist = -300;
  assert.deepEqual(revealAt(0, dist, false).phase, 'glide');
  assert.equal(revealAt(GLIDE_MS + 1, dist, false).phase, 'crack');
  const burst = revealAt(GLIDE_MS + CRACK_MS * BURST + 1, dist, false);
  assert.ok(burst.phase === 'crack' && burst.k >= BURST);
  assert.equal(revealAt(GLIDE_MS + CRACK_MS + 1, dist, false).phase, 'step');
  assert.equal(revealAt(GLIDE_MS + CRACK_MS + STEP_MS + 1, dist, false).phase, 'walk');
  const total = revealMs(dist, false);
  assert.equal(total, GLIDE_MS + CRACK_MS + STEP_MS + walkMs(dist) + CLOSE_MS);
  assert.equal(revealAt(total - CLOSE_MS / 2, dist, false).phase, 'close');
  assert.equal(revealAt(total + 1, dist, false).phase, 'done');
  // (a long walk is quickened, so a hero far down the row never keeps the player waiting)
  assert.equal(walkMs(-20000), WALK_MOST_MS);
  assert.ok(walkMs(-30) >= 300);
  // (motion reduced: a fade alone)
  assert.equal(revealAt(0, dist, true).phase, 'fade');
  assert.equal(revealAt(FADE_MS + 1, dist, true).phase, 'done');
  assert.equal(revealMs(dist, true), FADE_MS);
  // (the burst's stone is the same every time for a hero, flying up and out)
  assert.deepEqual(fragmentsOf('knight'), fragmentsOf('knight'));
  assert.notDeepEqual(fragmentsOf('knight'), fragmentsOf('cleric'));
  assert.ok(fragmentsOf('knight').every((f) => f.dy < 0));
  // (pure: no clock, no randomness)
  assert.doesNotMatch(readFileSync('src/heroStatueRules.ts', 'utf8'), /Math\.random|Date\.now|performance\.now|document\./);
});
