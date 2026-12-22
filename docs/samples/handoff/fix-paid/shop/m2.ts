import { newMeta, pickStarter, pullOnce, startedMeta, type Meta } from '../../../../../src/sim/meta';
import { PULL_HEROES, pityAt } from '../../../../../src/sim/unlockRules';
import { toCollect, ownedCount, closest, pityDue } from '../../../../../src/sim/unlock';
import { altarPull, ALTAR_ODDS, ALTAR_PITY } from '../../../../../src/sim/keptCollection';
import { KEPT } from '../../../../../src/sim/keptRelics';
const fresh = (seed: number): Meta => { const m = newMeta(seed); pickStarter(m, 0); return m; };
// natural play to a full roster, many saves: the pity while heroes remain
let stones = 0, pity = 0, late = 0, wrongKind = 0, maxDry = 0, luckyOnDue = 0, saves = 400, toAll: number[] = [];
for (let s = 0; s < saves; s++) {
  const m = fresh(900 + s);
  let n = 0;
  while (toCollect(m).length) {
    const due = pityDue(m), near = closest(m), dry = m.unlockDry ?? 0, at = pityAt(ownedCount(m));
    if (dry + 1 > at) late++;
    const p = pullOnce(m); n++;
    if (due && p.lucky) luckyOnDue++;
    if (due && !p.lucky && !p.pity) late++;
    if (p.pity) { pity++; if (!p.unlock && !p.isNew) wrongKind++; }
    maxDry = Math.max(maxDry, m.unlockDry ?? 0);
  }
  stones += n; toAll.push(n);
}
toAll.sort((a, b) => a - b);
console.log(`natural play, ${saves} saves to a full roster: ${stones} stones; pity pulls ${pity}; pity late ${late}; pity pulls that gave no plea ${wrongKind}; lucky on a due pull ${luckyOnDue}; longest dry ${maxDry}; stones to every hero: median ${toAll[saves / 2]}, min ${toAll[0]}, max ${toAll[saves - 1]}`);
// forced: one hero left, a long dry spell
{
  let ok = 0, tries = 0, exact = 0;
  for (let s = 0; s < 2000; s++) {
    const m = fresh(100 + s);
    const keep = PULL_HEROES.filter((k) => !m.unlocked.includes(k))[s % 50];
    for (const k of PULL_HEROES) if (k !== keep && !m.unlocked.includes(k)) m.unlocked.push(k);
    const at = pityAt(ownedCount(m));
    let n = 0, first = -1;
    while (first < 0 && n < at + 5) { const p = pullOnce(m, { lucky: false }); n++; if (p.unlock || p.isNew) first = n; }
    tries++; if (first > 0 && first <= at) ok++; if (first === at) exact++;
  }
  console.log(`one hero left (54 owned, pity at ${pityAt(54)}), no lucky: a plea within N in ${ok}/${tries}; the pity itself (exactly at N) in ${exact}`);
}
for (const seed of [42, 43, 44]) {
  const m = startedMeta(seed); const N = 1_000_000; m.stones = N; const t: Record<string, number> = {}; let non = 0;
  for (let d = 0; d < N; d += 10000) for (const g of altarPull(m, 10000)) if (!g.pity) { non++; const r = KEPT[g.id].rarity; t[r] = (t[r] ?? 0) + 1; }
  console.log(`altar seed ${seed}: ` + Object.keys(ALTAR_ODDS).map((r) => `${r} ${(100 * t[r] / non).toFixed(4)}%`).join(', '));
}
