// FIX-LATE-GAME: how often each save clears the daily, over a run of real dates, and how much stronger its foes would have to be for a
// save to clear 70 to 75% of them. Measured only (`daily-late.mjs`). Each date is played on its own fresh copy of the save.
//   args: who, dates, the foes' strength times this (a list), part, parts
import '../joint/off';
import '../trait-perks/env';
import '../tactics/off';
import { fight, stepBattle, TIME_LIMIT_MS } from '../../src/sim/battle';
import { boostOf, finish, isBossRun, keepCharges, noteFight, startStage, type Owned, type Run } from '../../src/sim/run';
import { heroRank, startedMeta, type Meta } from '../../src/sim/meta';
import { fightXp, gainXp, levelOfKind, xpFor } from '../../src/sim/levels';
import { xpRate } from '../../src/sim/castle';
import { heroStats } from '../../src/sim/talents';
import { hpShare } from '../../src/sim/health';
import { autoDeploy, autoRound } from '../../src/sim/autoplay';
import { ratingOf } from '../../src/sim/stars';
import { maybeSpells } from '../autoplay';
import { startDaily } from '../../src/sim/modes';
import { dailyTheme } from '../../src/sim/dailyThemes';
import { maxedMeta, reread, yearMeta } from './play-save';
import { ladder } from './saves';

const [who, dates, mults, part, parts] = [process.argv[2], Number(process.argv[3]), process.argv[4].split(',').map(Number), Number(process.argv[5]), Number(process.argv[6])];
const boostFor = (meta: Meta, run: Run) => (h: Owned) => {
  const b = boostOf(h, heroRank(meta, h.kind), levelOfKind(meta, h.kind), heroStats(meta, h.kind));
  const share = hpShare(run, h.id);
  return share < 1 ? { ...b, carry: share } : b;
};
/** The year-in save with every hero taken to a level and nothing else ("y80"): what stands between level 60 and finished. */
const yearAt = (level: number): Meta => { const m = yearMeta(); for (const h of m.unlocked) m.xp[h] = xpFor(level); return m; };
const saved = who.startsWith('y') && who !== 'year' ? yearAt(Number(who.slice(1))) : who === 'new' ? startedMeta(7) : who === 'maxed' ? maxedMeta() : who === 'year' ? yearMeta() : ladder(Number(who.replace('day', '')));
const text = JSON.stringify(saved);
const out: { x: number; date: number; theme: string; scale: number; level: number; cleared: boolean; at: number; lives: number }[] = [];
for (let d = 0; d < dates; d++) {
  if (d % parts !== part) continue;
  const day = new Date(Date.UTC(2027, 0, 1 + d));
  const date = day.getUTCFullYear() * 10000 + (day.getUTCMonth() + 1) * 100 + day.getUTCDate();
  for (const x of mults) {
    const meta = reread(JSON.parse(text) as Meta);
    delete meta.daily[String(date)];
    const run = startDaily(meta, date);
    const m = run.mode as { scale?: number };
    const scale = (m.scale ?? 1) * x;
    if (scale > 1) m.scale = scale;
    while (!run.over) {
      autoRound(run, meta, false);
      const b = startStage(run);
      autoDeploy(b, run, meta, boostFor(meta, run));
      fight(b);
      maybeSpells(b, meta, run.castle);
      while (b.phase === 'fight' && b.t < TIME_LIMIT_MS * 8) stepBattle(b);
      const won = b.phase === 'won';
      const rating = ratingOf(b, isBossRun(run));
      noteFight(run, b);
      if (won) keepCharges(run, b);
      finish(run, won, rating.stars);
      // (the heroes rise between the waves, as on the page: a new save's most of all)
      gainXp(meta, fightXp(b, xpRate(meta.castle)));
    }
    const five = dailyTheme(date)!.five;
    out.push({ x, date, theme: dailyTheme(date)!.id, scale, level: five.reduce((n, h) => n + levelOfKind(saved, h), 0) / 5, cleared: !!run.cleared, at: run.stage, lives: (run as { lives?: number }).lives ?? 0 });
  }
}
console.log(JSON.stringify(out));
