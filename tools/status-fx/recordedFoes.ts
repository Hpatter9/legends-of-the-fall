// The one retired foe the recorded fights still meet. The `armyFoes` scenario's band of elites (`logs.ts`) was recorded with the old
// Calamity's fifth boss in it, Vorgrath the Hellbringer (`calBoss5`). The Calamity is gone from the game (CALAMITY-GONE), and its bosses
// with it, but the proofs that every other fight plays exactly as recorded (`test/ailments-identical.test.ts`, `test/spells-identity.test.ts`)
// must not be re-recorded: so for the length of that scenario alone he is laid back on the sim's tables exactly as he stood (his look, his
// kit, his second form, a boss of the fire), and taken off again after. Nothing in the game reaches him.

import { FOES, BOSS_IDS } from '../../src/sim/foes';
import { UNITS, type UnitDef } from '../../src/sim/units';
import { KITS, VENOMOUS, type Kit, type Passive } from '../../src/sim/abilities';
import { PHASE2, type PhaseKit } from '../../src/sim/bossPhases';
import { FIRE } from '../../src/sim/ailments';

/** The retired foe's id, as the recordings name him. */
export const RECORDED_FOE = 'calBoss5';

/** His fighter: the Devil Leader's look under his own name and numbers. */
const def = (): UnitDef => ({ ...FOES.devilLeader, hp: 2623, atk: 50, id: RECORDED_FOE, name: 'Vorgrath the Hellbringer', role: 'Poisons, and drinks what it deals' });

/** His kit, built from the others' skills as it was. */
function kit(): Kit {
  const passive: Passive = {
    name: 'Blight',
    text: 'Enrages, shielded, poisons, and drinks what it deals',
    rage: 0.6,
    block: 0.25,
    steady: true,
    ignite: { kind: 'curse', dmg: 4, every: 500, ms: 2500 },
    leech: 0.15,
  };
  return { skill: KITS.demonLord.skill, ultimate: KITS.hornedOgre.skill, passive };
}

/** His second form. */
const phase: PhaseKit = { line: 'FEAST UPON THE WRATH OF THE FINAL CINDER!', atk: 1.2, heal: 0.1, haste: 5000, skill: 'boarKing', passive: { ignite: { kind: 'burn', dmg: 4, every: 500, ms: 2500 } } };

/** Play `fn` with the retired foe laid on the sim's tables, and take him off again after (whatever `fn` does). */
export function withRecordedFoes<T>(fn: () => T): T {
  const bosses = BOSS_IDS as string[];
  UNITS[RECORDED_FOE] = def();
  KITS[RECORDED_FOE] = kit();
  PHASE2[RECORDED_FOE] = phase;
  bosses.push(RECORDED_FOE);
  FIRE.add(RECORDED_FOE);
  VENOMOUS.add(RECORDED_FOE);
  try {
    return fn();
  } finally {
    delete UNITS[RECORDED_FOE];
    delete KITS[RECORDED_FOE];
    delete PHASE2[RECORDED_FOE];
    bosses.splice(bosses.indexOf(RECORDED_FOE), 1);
    FIRE.delete(RECORDED_FOE);
    VENOMOUS.delete(RECORDED_FOE);
  }
}
