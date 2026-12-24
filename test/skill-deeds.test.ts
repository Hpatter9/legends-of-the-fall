// BATTLE-FX step C (docs/notes/battle-fx.md): every skill shows what its caster does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KITS, keyOf, type Skill } from '../src/sim/abilities';
import { HERO_KITS } from '../src/sim/heroKits';
import { UNITS } from '../src/sim/units';
import { ELEMENTS, skillElement, statusesOf } from '../src/render/fxRules';
import { BRUSH_CELLS } from '../src/render/brushFxData';
import { MOVE_PAINT } from '../src/render/movePaints';
import { DEED_ON, DEED_TINT, deedMost, deedOf, deedSize, deedTint, SKILL_DEED, thrownAs, type Deed } from '../src/render/skillDeeds';

/** Every skill a hero or a foe has, but the ultimates. */
const skills = new Set<string>();
const ultimates = new Set<string>();
for (const def of Object.keys(UNITS)) {
  const hk = HERO_KITS()[def] as unknown as Record<string, { skill?: Skill } | undefined> | undefined;
  for (const n of ['s1', 's2', 's3']) if (hk?.[n]?.skill?.name) skills.add(keyOf(hk[n]!.skill!));
  const kit = KITS[def];
  if (!hk && kit?.skill.name) skills.add(keyOf(kit.skill));
  if (kit?.ultimate) ultimates.add(keyOf(kit.ultimate));
}

test('every skill in the game has a deed, and no ultimate has', () => {
  assert.ok(skills.size > 200);
  assert.deepEqual([...skills].filter((n) => !deedOf(n)), []);
  // (an ultimate keeps its own show; the few names that are a foe's plain skill as well are told apart by their caster in the renderer)
  assert.deepEqual([...ultimates].filter((n) => deedOf(n) && !skills.has(n)), []);
});

test('each deed is drawn by a painted clip, in a colour for every element, and no more than a few at a time', () => {
  const CLIP: Partial<Record<Deed, string>> = { call: 'rune', cloud: 'smoke', hook: 'rope', flurry: 'bite', cut: 'slash', shot: 'ray', burst: 'streak' };
  for (const d of Object.keys(DEED_ON) as Deed[]) assert.ok((CLIP[d] ?? d) in BRUSH_CELLS, d);
  assert.deepEqual(Object.keys(DEED_TINT).sort(), [...ELEMENTS].sort());
  for (const n of Object.keys(SKILL_DEED)) {
    assert.ok(deedSize(n) >= 0.8 && deedSize(n) <= 1.8, n);
    assert.ok(deedTint(n, skillElement(n)) > 0, n);
    if (thrownAs(n)) assert.equal(deedOf(n), 'shot', n);
  }
  assert.ok(deedMost(true) < deedMost(false) && deedMost(false) <= 5);
});

test('a skill told by its deed keeps of the older painting only what is held while a state lasts', () => {
  for (const [n, m] of Object.entries(MOVE_PAINT)) if (deedOf(n)) assert.deepEqual(Object.keys(m).filter((k) => k !== 'stand' && k !== 'field'), [], n);
});

test('the Barbarian in his rage wears the red aura at his feet, as every fury does', () => {
  const at = (until: number) => statusesOf({ alive: true, kx: { fury: until } } as Parameters<typeof statusesOf>[0], 1000);
  assert.ok(at(2000).includes('frenzy'));
  assert.ok(!at(500).includes('frenzy'));
});
