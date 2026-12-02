import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { attackMotion, attackTween } from '../src/render/motionRules';

describe('attack presentation', () => {
  it('starts and ends at rest and clamps outside the swing', () => {
    assert.deepEqual(attackMotion(0), { offset: 0, stretch: 0 });
    assert.deepEqual(attackMotion(1), { offset: 0, stretch: 0 });
    assert.deepEqual(attackMotion(-1), attackMotion(0));
    assert.deepEqual(attackMotion(2), attackMotion(1));
  });
  it('draws back before a forward strike and settles without snapping', () => {
    assert.ok(attackMotion(0.2).offset < 0);
    assert.ok(attackMotion(0.45).offset > attackMotion(0.8).offset);
    for (const join of [0.25, 0.45]) {
      const a = attackMotion(join - 0.00001);
      const b = attackMotion(join + 0.00001);
      assert.ok(Math.abs(a.offset - b.offset) < 0.01);
      assert.ok(Math.abs(a.stretch - b.stretch) < 0.01);
    }
  });
});

describe('attack in-between frames', () => {
  it('adds one transition for a two-pose attack and two for longer rows', () => {
    for (const count of [2, 3, 4, 15]) {
      const transitions = Array.from({ length: count }, (_, i) => attackTween((i + 0.8) / count, count))
        .filter(i => i >= 0);
      assert.deepEqual(transitions, count === 2 ? [0] : [0, count - 2]);
    }
  });

  it('keeps the start of every authored pose and skips a one-pose row', () => {
    for (const count of [1, 2, 3, 4, 15]) {
      for (let i = 0; i <= count; i++) assert.equal(attackTween(i / count, count), -1);
    }
    assert.equal(attackTween(0.9, 1), -1);
  });
});
