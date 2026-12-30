// THE DARK CHAPEL (docs/notes/dark-chapel.md): how a new save fares in the first army with each trio the chapel can light, and with the three
// fixed groups before it: waves won at the first try, and tries till the Orc Warband falls (at most eight), as the greedy bot plays it with
// the king's spells still shut. Set beside tools/first-win, from which its play is taken. Run by measure.mjs, some trios to a process.
import '../living-fields/switch';
import { settleWave } from '../../src/sim/armies';
import { settleArmyRun } from '../../src/sim/armyStars';
import { newCastle } from '../../src/sim/castle';
import { newMeta, pickStarter, type Meta } from '../../src/sim/meta';
import { armyRun } from '../../src/sim/run';
import { playWaves } from '../autoplay';

const SAVES = Number(process.argv[2]);
const trios = process.argv.slice(3).map((t) => t.split(','));
const play = (m: Meta, seed: number) => {
  const run = armyRun(seed, 'orcs', m.party, newCastle(), 0);
  run.easyStart = true;
  const won = playWaves(m, run);
  for (let n = 1; n <= won; n++) settleWave(m, 'orcs', n, true, 2, 0);
  if (won < run.stage || !run.cleared) settleWave(m, 'orcs', Math.min(15, won + 1), false, 0, 0);
  settleArmyRun(m, run);
  return { won, cleared: !!run.cleared };
};
const rows = trios.map((trio) => {
  let first = 0, atOnce = 0, tries = 0, never = 0;
  for (let s = 0; s < SAVES; s++) {
    const m = newMeta(5000 + s * 7);
    m.starter!.packs.push(trio);
    pickStarter(m, m.starter!.packs.length - 1);
    delete m.ranked;
    m.firstSteps = { done: [], ran: true } as Meta['firstSteps'];
    let t = 0;
    for (let ok = false; t < 8 && !ok; t++) {
      const r = play(m, 91 * s + t + 1);
      if (!t) (first += r.won), (atOnce += +r.cleared);
      ok = r.cleared;
      if (!ok && t === 7) never++;
    }
    tries += t;
  }
  return { trio: trio.join(' '), first: first / SAVES, atOnce: atOnce / SAVES, tries: tries / SAVES, never };
});
console.log(JSON.stringify(rows));
