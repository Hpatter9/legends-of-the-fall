import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { particleBudget } from '../src/render/vfxRules';

describe('particle budget', () => {
  it('keeps the full count normally and halves it on battery saver', () => {
    assert.deepEqual(particleBudget(false), { density: 1, cap: 200 });
    assert.deepEqual(particleBudget(true), { density: 0.5, cap: 110 });
  });
});
