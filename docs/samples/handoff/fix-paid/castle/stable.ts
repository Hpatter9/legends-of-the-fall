import { newCastle } from '../../../../../src/sim/castle';
import { armyRun, startStage } from '../../../../../src/sim/run';
import { ARMIES } from '../../../../../src/sim/armies';
import { place, canPlace, fight, stepBattle } from '../../../../../src/sim/battle';
import { deployTiles } from '../../../../../src/sim/autoplay';
import { UNITS, HEROES } from '../../../../../src/sim/units';

// the plain sum: what a flat step takes on the 100 ms tick at each Stable level
const kinds = Object.values(UNITS).filter((u) => u.side === 'hero' && !u.summon);
for (let L = 1; L <= 5; L++) {
  let same = 0;
  for (const k of kinds) {
    const t = (l: number) => Math.ceil(Math.round(k.moveMs / (1 + 0.04 * l)) / 100) * 100;
    if (t(L) === t(L - 1)) same++;
  }
  console.log(`stable ${L}: ${same} of ${kinds.length} heroes step no faster on flat ground than at level ${L - 1}`);
}
// the fight: five heroes, the time each takes for its first four steps
for (let L = 0; L <= 5; L++) {
  const c = newCastle(); c.stable = L;
  const run = armyRun(11, ARMIES[0].id, HEROES, c);
  const b = startStage(run);
  const tiles = deployTiles(b.board).slice(-8);
  HEROES.slice(0, 5).forEach((k, i) => { const [u, v] = tiles[i]; if (!place(b, k, u, v, i + 1)) throw new Error('place ' + k); });
  fight(b);
  const steps = new Map<number, number[]>();
  const at = new Map(b.units.filter((u) => u.side === 'hero').map((u) => [u.id, `${u.u},${u.v}`]));
  while (b.t < 8000 && b.phase === 'fight') {
    stepBattle(b);
    for (const u of b.units) if (u.side === 'hero' && at.has(u.id)) { const p = `${u.u},${u.v}`; if (p !== at.get(u.id)) { at.set(u.id, p); (steps.get(u.id) ?? steps.set(u.id, []).get(u.id)!).push(b.t); } }
  }
  console.log(`L${L} heroMove=${b.heroMove ?? 1}`, b.units.filter((u) => u.side === 'hero' && u.tag).map((u) => `${u.def}:${(steps.get(u.id) ?? []).slice(0, 5).join('/')}`).join('  '));
}
