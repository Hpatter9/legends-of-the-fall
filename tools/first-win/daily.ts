// FIRST-WIN: is every day's Daily a fair fight for a player fresh from the first win? The same young save (level 7, no castle, no spells)
// tried on every date of a stretch, the wins by theme and by boss. `daily.mjs` runs it over four processes.
import '../living-fields/switch';
import { dailyBossName } from '../../src/sim/daily';
import { dailyTheme } from '../../src/sim/dailyThemes';
import { dateKey } from '../../src/sim/dailySeed';
import { xpFor } from '../../src/sim/levels';
import { newSaveMeta, playDaily } from '../autoplay';
const [part, parts, days] = process.argv.slice(2).map(Number);
const out: unknown[] = [];
for (let d = part; d < days; d += parts) {
  // (DATE=20261223: that one day, over and over, a save a time)
  const date = Number(process.env.DATE) || dateKey(2027, 1 + (Math.floor(d / 28) % 12), 1 + (d % 28));
  for (let p = 0; p < 3; p++) {
    const m = newSaveMeta(9000 + d * 3 + p, p);
    for (const k of m.party) m.xp[k] = xpFor(7);
    const r = playDaily(m, date, true);
    out.push([date, dailyTheme(date)?.name ?? 'no theme', dailyBossName(date), r.won, r.cleared]);
  }
}
console.log(JSON.stringify(out));
