import { newMeta, pickStarter, pullOnce, type Meta } from '../../../../../src/sim/meta';
import { unlockNeed, PULL_HEROES } from '../../../../../src/sim/unlockRules';
import { toCollect, ownedCount } from '../../../../../src/sim/unlock';
const fresh = (seed: number): Meta => { const m = newMeta(seed); pickStarter(m, 0); return m; };
let lucky = 0, pleas = 0; const byOwned: Record<string, [number, number]> = {};
for (let s = 0; s < 400; s++) {
  const m = fresh(900 + s);
  while (toCollect(m).length) {
    const owned = ownedCount(m);
    const p = pullOnce(m);
    if (p.isNew) { const b = owned < 10 ? '3-9' : owned < 20 ? '10-19' : owned < 40 ? '20-39' : '40-54'; (byOwned[b] ??= [0, 0])[p.lucky ? 0 : 1]++; p.lucky ? lucky++ : pleas++; }
  }
}
console.log({ heroes: PULL_HEROES.length, lucky, pleas, byOwned, need: [5, 10, 20, 30, 40, 50, 52, 53, 54].map((o) => `${o} owned: ${unlockNeed(o)}`) });
