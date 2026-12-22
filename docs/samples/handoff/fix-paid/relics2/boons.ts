import { BLOW_EVEN, save, baseRun, wear, blows } from './lib';
import { RELICS } from '../../../../../src/sim/relics';
import { addShards, setRelic, loadoutOf, shardsNeed, reliquaryOf } from '../../../../../src/sim/keptCollection';
import { fight, stepBattle, hurt } from '../../../../../src/sim/battle';
const m = save(); const run = baseRun(m);
const rate = (r: { gaps: number; sum: number }) => r.gaps / r.sum * 1000;
const quick = Object.values(RELICS).filter((r: any) => (r.effects.speed && r.effects.speed !== 1) || r.effects.hooks?.grief);
console.log('boons that change the heroes\' speed:', quick.map((r: any) => r.id + ' ' + JSON.stringify({ speed: r.effects.speed, grief: r.effects.hooks?.grief }) + ' "' + r.text + '"' + (r.price ? ' price "' + r.price + '"' : '')).join('\n  '));
// the Loupe at rank V
const lm = save(); for (let r = reliquaryOf(lm).ranks.runeLoupe ?? 0; r < 5; r++) addShards(lm, 'runeLoupe', shardsNeed('runeLoupe', r)!);
setRelic(lm, 0, 'runeLoupe'); const loupe = loadoutOf(lm)!;
for (const even of [false, true]) {
  BLOW_EVEN.on = even;
  console.log(even ? '== AFTER' : '== BEFORE');
  const plain = blows(m, run, () => {});
  for (const h of ['knight', 'archer', 'samurai']) {
    const row = [h.padEnd(8)];
    for (const r of quick as any[]) {
      if (r.effects.hooks?.grief) continue;
      const g = blows(m, run, (x) => { x.relics = [r.id]; })[h];
      row.push(`${r.id} ${(g.sum / g.gaps).toFixed(0)}ms (${((rate(g) / rate(plain[h]) - 1) * 100).toFixed(1)}% card ${((r.effects.speed - 1) * 100).toFixed(0)}%)`);
    }
    for (let lv = 1; lv <= 5; lv++) {
      const g = blows(m, run, (x) => { wear(x, h, 'gale', lv); x.keptRelics = loupe; })[h];
      const want = Math.min(0.8, [0, 0.1, 0.2, 0.35, 0.55, 0.8][lv] * 1.3);
      row.push(`Loupe V+Gale ${lv} ${(g.sum / g.gaps).toFixed(0)}ms (+${((rate(g) / rate(plain[h]) - 1) * 100).toFixed(1)}% want +${(want * 100).toFixed(1)}%)`);
    }
    console.log(row.join(' | '));
  }
}
