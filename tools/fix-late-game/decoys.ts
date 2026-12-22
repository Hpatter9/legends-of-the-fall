// FIX-LATE-GAME: what the decoys' fading changes, and what a timer on a Fox Spirit's decoys would: the same Yokai Night Parade Mythic
// runs played three ways (`decoys.mjs` runs the ways side by side). Measured only: the game has the fading, never the timer.
//   old    a decoy stands until it is struck down (before the fix)
//   fade   every decoy fades when the clock runs out and lives buy more time (the fix)
//   timer  a Fox Spirit's decoys stand for 3 s (and no fading)
import '../joint/off';
import '../trait-perks/env';
import '../tactics/off';
import { fight, stepBattle, TIME_LIMIT_MS } from '../../src/sim/battle';
import { armyRun, boostOf, finish, isBossRun, keepCharges, noteFight, startStage, type Owned, type Run } from '../../src/sim/run';
import { heroRank, type Meta } from '../../src/sim/meta';
import { hpShare } from '../../src/sim/health';
import { levelOfKind } from '../../src/sim/levels';
import { heroStats } from '../../src/sim/talents';
import { autoDeploy, autoRound } from '../../src/sim/autoplay';
import { ratingOf } from '../../src/sim/stars';
import { maybeSpells } from '../autoplay';
import { mixSeed } from '../../src/sim/rng';
import { DECOYS_FADE } from '../../src/sim/lives';
import { maxedMeta, reread, yearMeta } from './play-save';

/** A hero's boost as the page's player has it (as `play-sim.ts`'s). */
const boostFor = (meta: Meta, run: Run) => (h: Owned) => {
  const b = boostOf(h, heroRank(meta, h.kind), levelOfKind(meta, h.kind), heroStats(meta, h.kind));
  const share = hpShare(run, h.id);
  return share < 1 ? { ...b, carry: share } : b;
};
const [way, who, from, to] = [process.argv[2], process.argv[3], Number(process.argv[4]), Number(process.argv[5])];
DECOYS_FADE.on = way === 'fade';
const TIMER_MS = 3000;
const rows: { run: number; cleared: boolean; at: number; waves: { won: boolean; t: number; bought: number; stuck: string[]; print: string }[] }[] = [];
for (let s = from; s <= to; s++) {
  // (each run on its own fresh save, so no run hangs on the ones before it)
  const meta = reread(who === 'maxed' ? maxedMeta() : yearMeta());
  const run = armyRun(mixSeed(0xdec0, s), 'yokai', meta.party, meta.castle, 4);
  const waves: (typeof rows)[number]['waves'] = [];
  while (!run.over) {
    autoRound(run, meta, false);
    const b = startStage(run);
    autoDeploy(b, run, meta, boostFor(meta, run));
    fight(b);
    maybeSpells(b, meta, run.castle);
    let bought = 0;
    const stuck: string[] = [];
    const seen = new Set<number>();
    while (b.phase === 'fight' && b.t < TIME_LIMIT_MS * 8) {
      for (const e of stepBattle(b)) if (e.kind === 'life' && (e as { why?: string }).why === 'time') {
        bought++;
        const on = (side: string) => b.units.filter((u) => u.alive && u.side === side).map((u) => `${u.def} ${Math.round(u.hp)}/${Math.round(u.maxHp)} at ${u.u},${u.v}`).join('; ');
        stuck.push(`run ${s} wave ${run.stage} at ${Math.round(b.t / 1000)} s: foes ${on('foe')} | heroes ${on('hero')}`);
      }
      if (way === 'timer')
        for (const d of b.units)
          if (d.def === 'decoy' && !seen.has(d.id)) {
            seen.add(d.id);
            if (b.units.find((u) => u.id === d.owner)?.side === 'foe') d.expires = b.t + TIMER_MS;
          }
    }
    const won = b.phase === 'won';
    const rating = ratingOf(b, isBossRun(run));
    waves.push({ won, t: b.t, bought, stuck, print: `${b.phase}:${b.t}:${b.units.map((u) => Math.round(u.hp)).join(',')}` });
    noteFight(run, b);
    if (won) keepCharges(run, b);
    finish(run, won, rating.stars);
  }
  rows.push({ run: s, cleared: !!run.cleared, at: run.stage, waves });
}
console.log(JSON.stringify(rows));
