import { addUnit, startBattle } from '../../../../../src/sim/battle';
import { bareBoard } from '../../../../../test/bare';
import { castSpell, MANA_MAX, noMods } from '../../../../../src/sim/spells';
for (const id of ['wolves', 'armyOfDead'] as const) for (const r of [0, 1, 2, 3]) {
  const b = startBattle(5); bareBoard(b); b.units = []; b.phase = 'fight'; b.kits = {};
  b.spells.kingFx = { ranks: {}, enh: {}, mods: { ...noMods(), ward: 0.05 * r } };
  b.spells.mana = MANA_MAX;
  addUnit(b, 'orcGrunt', 3, 4);
  const n = b.units.length;
  console.log(id, 'rank', r, castSpell(b, id, 3, 8), b.units.slice(n).map((x) => `${x.def} hp ${x.maxHp} atk x${(x.power ?? 1).toFixed(3)}`).join('; '));
}
