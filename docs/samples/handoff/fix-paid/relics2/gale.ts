import { BLOW_EVEN, save, baseRun, wear, blows, UNITS, HEROES } from './lib';
import { runeText } from '../../../../../src/sim/runes';
const m = save(); const run = baseRun(m);
const rate = (r: { gaps: number; sum: number }) => r.gaps / r.sum * 1000;
for (const even of [false, true]) {
  BLOW_EVEN.on = even;
  console.log(even ? '== AFTER (BLOW_EVEN on)' : '== BEFORE (BLOW_EVEN off)');
  const plain = blows(m, run, () => {});
  for (const h of HEROES) {
    if (!plain[h]) continue;
    const row = [h.padEnd(9), 'atkMs ' + UNITS[h].atkMs, 'none ' + plain[h].n + ' mean ' + (plain[h].sum / plain[h].gaps).toFixed(0)];
    for (let lv = 1; lv <= 5; lv++) {
      const g = blows(m, run, (r) => wear(r, h, 'gale', lv))[h];
      const card = /\+([\d.]+)% attack speed/.exec(runeText({ kind: 'gale', lv: lv as 1 }))![1];
      row.push(`L${lv} ${g.n} ${(g.sum / g.gaps).toFixed(0)}ms ${JSON.stringify(g.hist)} (+${((rate(g) / rate(plain[h]) - 1) * 100).toFixed(1)}% card +${card}%)`);
    }
    console.log(row.join(' | '));
  }
}
