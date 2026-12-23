import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeTier, closestTrait, countTraits, nextTierLine, TRAITS } from '../src/sim/traits';

const get = (kinds: string[], id: string) => countTraits(kinds).find((c) => c.trait.id === id)!;

test('a trait with no tier yet says what the first one needs', () => {
  const c = get(['samurai'], 'samurai');
  assert.equal(activeTier(c), null);
  assert.equal(nextTierLine(c), "1 more hero wakes Iaijutsu. Each Samurai's first blow of a wave is a crit");
});

test('an active trait gives its tier and still asks for the next', () => {
  const c = get(['samurai', 'kunoichi'], 'samurai');
  assert.equal(activeTier(c)?.text, "Each Samurai's first blow of a wave is a crit");
  assert.equal(nextTierLine(c), '1 more hero wakes Way of the Duel. A duel won alone hastes the Samurai');
});

test('a trait at its last tier wants nothing more', () => {
  const c = get(['samurai', 'kunoichi', 'archer', 'ninjaMonk'], 'samurai');
  assert.equal(activeTier(c)?.text, 'The first Samurai to fall fights on, unkillable');
  assert.equal(nextTierLine(c), null);
});

test('the closest trait is the one needing the fewest more heroes', () => {
  assert.equal(closestTrait(countTraits([])), null);
  const near = closestTrait(countTraits(['samurai', 'kunoichi', 'archer']));
  assert.equal(near?.trait.id, 'samurai');
});

test('every trait at every tier reads as two sentences: what wakes, then what it does', () => {
  for (const t of Object.values(TRAITS))
    t.tiers.forEach((x, i) => {
      const line = nextTierLine({ trait: t, count: x.need - 1, tier: i - 1 } as never)!;
      assert.equal(line, `1 more hero wakes ${x.name}. ${x.text}`);
      // (a sentence of its own: it begins with a capital, no line cut short with a bare sum or a semicolon)
      assert.match(x.text, /^[A-Z]/, line);
      assert.doesNotMatch(x.text, /[;.]|(^|: )[+-]\d|\bult\b/, line);
      assert.ok(x.text.length <= 62, `${line}: ${x.text.length}`);
    });
  assert.match(nextTierLine({ trait: TRAITS.undead, count: 0, tier: -1 } as never)!, /^2 more heroes wake /);
});
