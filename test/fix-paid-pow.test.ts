// FIX-PAID 3: with `POW_SHARE` on, a talent that says N% stronger makes the skill it names N% stronger, at every skill level and beside
// every other talent; with it off (as the game ships until the owner decides) every cast is as it was. Walks every hero's tree and kit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POW_SHARE, powered, type Skill } from '../src/sim/abilities';
import { startBattle, type Unit } from '../src/sim/battle';
import { HERO_KITS, POW_TUNES } from '../src/sim/heroKits';
import { DEEP_KITS } from '../src/sim/talentsDeep';
import { levelSlot, MAX_LEVEL as MAX_SKILL_LEVEL } from '../src/sim/skillLevels';
import { POW_FIGURES, TREES } from '../src/sim/talents';
import { ALL_HEROES } from '../src/sim/units';

const b = startBattle(1, []);
/** The strength a skill is cast at, for a hero with this `pow` of talents. */
function strength(kind: string, tune: number, pow: number): number {
  let got = 0;
  const me = { id: 1, def: kind, side: 'hero', power: 1, eq: { tal: pow ? { pow } : {} } } as unknown as Unit;
  powered(b, me, { name: 'probe', cast: (_b: unknown, u: Unit) => ((got = u.power!), true) } as unknown as Skill, tune - 1, []);
  return got;
}
const withShare = <T>(on: boolean, f: () => T): T => {
  const was = POW_SHARE.on;
  POW_SHARE.on = on;
  try {
    return f();
  } finally {
    POW_SHARE.on = was;
  }
};

test('switched on, every talent that says N% stronger gives N%, at every skill level, and its words say no "at skill level 1"', () => {
  let seen = 0;
  for (const kind of ALL_HEROES) {
    const slots = HERO_KITS()[kind].slots;
    const own = slots.find((s) => s.skill.name === DEEP_KITS[kind]?.skill) ?? slots[0];
    for (const node of TREES[kind].nodes.filter((n) => n.tal?.pow)) {
      seen++;
      withShare(true, () => {
        // (its figure, and its skill's own strength, as they stand with the switch on: `POW_FIGURES`, `POW_TUNES`)
        const pow = node.tal!.pow!;
        assert.ok(node.text.includes(`${Math.round(pow * 100)}%`), `${node.id}: "${node.text}" says ${pow * 100}%`);
        assert.ok(!/at skill level 1/.test(node.text), node.text);
        for (let lv = 1; lv <= MAX_SKILL_LEVEL; lv++) {
          const tune = levelSlot(own, lv, kind).tune;
          assert.ok(Math.abs(strength(kind, tune, pow) / strength(kind, tune, 0) - 1 - pow) < 1e-9, `${node.id} at level ${lv}`);
        }
      });
    }
  }
  assert.ok(seen > 100);
});

test('switched off, a talent\'s figure is added to the skill\'s strength as it was, and its words say so', () => {
  assert.equal(POW_SHARE.on, false, 'off until the owner decides');
  assert.ok(Math.abs(strength('samurai', 0.4, 0.35) - 0.75) < 1e-9);
  assert.match(TREES.samurai.nodes.find((n) => n.id === 'samurai:2b')!.text, /at skill level 1/);
});

test('the figures and strengths kept for the switch are read only with it on, and none takes anything from a hero', () => {
  for (const id of Object.keys(POW_FIGURES)) {
    const node = TREES[id.split(':')[0]].nodes.find((n) => n.id === id)!;
    const off = node.tal!.pow!;
    assert.notEqual(off, POW_FIGURES[id], id);
    withShare(true, () => assert.equal(node.tal!.pow, POW_FIGURES[id], id));
    assert.ok(POW_FIGURES[id] > off, `${id} is raised`);
    assert.equal(node.tal!.pow, off, `${id}: back as it was`);
  }
  for (const [kind, on] of Object.entries(POW_TUNES)) {
    const off = HERO_KITS()[kind].slots[0].tune;
    assert.ok(on > off, kind);
    withShare(true, () => assert.equal(HERO_KITS()[kind].slots[0].tune, on, kind));
    assert.equal(HERO_KITS()[kind].slots[0].tune, off, kind);
  }
});
