// FIX-PAID round two, measure only: the Rookery's pity under today's rule and under "the count runs for the nearest hero alone".
// The draw is the game's own `pullOnce`; only the save's count of dry ravens (`unlockDry`) is set before each raven, so the pity's raven
// flies exactly when the rule under test says it is due. Nothing in the repo is changed.
import { newMeta, pickStarter, pullOnce, type Meta } from '../../../../../src/sim/meta';
import { pityAt, PITY_PULLS, PITY_GROW } from '../../../../../src/sim/unlockRules';
import { toCollect, ownedCount, closestTied } from '../../../../../src/sim/unlock';
const fresh = (seed: number): Meta => { const m = newMeta(seed); pickStarter(m, 0); return m; };
const SAVES = 400;
type Rule = 'today' | 'nearest';
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const max = (a: number[]) => a.reduce((x, y) => Math.max(x, y), 0);
function run(rule: Rule, grow: number, hook = true) {
  const at = (owned: number) => PITY_PULLS + grow * Math.max(0, owned - 3);
  const total: number[] = [], nearDry: number[] = [], anyDry: number[] = [];
  const phase: Record<number, number[]> = { 1: [], 2: [], 3: [] }, phaseDry: Record<number, number[]> = { 1: [], 2: [], 3: [] }, phaseNear: Record<number, number[]> = { 1: [], 2: [], 3: [] };
  let pity = 0, ravens = 0;
  for (let s = 0; s < SAVES; s++) {
    const m = fresh(900 + s);
    let n = 0, dry = 0, runNear = 0, runAny = 0, bestNear = 0, bestAny = 0;
    const spent: Record<number, number> = { 1: 0, 2: 0, 3: 0 }, pd: Record<number, number> = { 1: 0, 2: 0, 3: 0 }, pn: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    while (toCollect(m).length) {
      const left = toCollect(m).length, owned = ownedCount(m), near = closestTied(m);
      if (hook) m.unlockDry = dry + 1 >= at(owned) ? pityAt(owned) : 0;
      const p = pullOnce(m); n++;
      if (p.pity) pity++;
      const plea = !!p.unlock || (!!p.lucky && p.isNew) || (p.isNew && !p.lucky);
      const onNear = plea && near.includes(p.kind);
      dry = (rule === 'today' ? plea : onNear) ? 0 : dry + 1;
      runAny = plea ? 0 : runAny + 1; runNear = onNear ? 0 : runNear + 1;
      bestAny = Math.max(bestAny, runAny); bestNear = Math.max(bestNear, runNear);
      if (left <= 3) { spent[left]++; pd[left] = Math.max(pd[left], runAny); pn[left] = Math.max(pn[left], runNear); }
      // (a hero joined: the runs seen in the next phase start from here)
      if (toCollect(m).length < left) { runAny = 0; runNear = 0; }
    }
    total.push(n); nearDry.push(bestNear); anyDry.push(bestAny); ravens += n;
    for (const k of [1, 2, 3]) { phase[k].push(spent[k]); phaseDry[k].push(pd[k]); phaseNear[k].push(pn[k]); }
  }
  const row = { rule, grow, hook, 'pityAt(54 owned)': at(54), ravens, 'pity ravens': pity, 'full roster median': med(total), 'full roster shortest': Math.min(...total), 'full roster longest': max(total),
    'longest run no plea from the nearest (median of saves)': med(nearDry), 'longest run no plea from the nearest (worst save)': max(nearDry),
    'longest run no new plea at all (median)': med(anyDry), 'longest run no new plea at all (worst)': max(anyDry),
    ...Object.fromEntries([3, 2, 1].flatMap((k) => [[`${k} left: ravens to the next hero, median`, med(phase[k])], [`${k} left: longest`, max(phase[k])], [`${k} left: longest run with no new plea`, max(phaseDry[k])], [`${k} left: longest run with no plea from the nearest`, max(phaseNear[k])]])) };
  console.log(JSON.stringify(row));
}
console.log(`PITY_GROW in the game: ${PITY_GROW}`);
run('today', 6, false); // (the game untouched: must match round one)
run('today', 6);        // (the same through the hook: must match the line above)
run('nearest', 6);
run('today', 3);
run('nearest', 3);
