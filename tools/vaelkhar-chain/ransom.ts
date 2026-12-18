// VAELKHAR-CHAIN (docs/notes/vaelkhar-chain.md): how much damage a party deals in Hard army runs with no king's spell cast, to set part 3's
// "king's ransom". The recruits' party at each level (a fresh save a run, a maxed castle, as `npm run balance -- --deep` plays) plays an
// army on Hard as the greedy bot does, casting nothing, and the damage its heroes dealt in each wave it won is summed.
//
//   node tools/vaelkhar-chain/ransom.mjs [runs] [levels: 60,65] [armies: ogres,infernal,yokai]
import { fight, stepBattle } from '../../src/sim/battle';
import { armyRun, finish, isBossRun, noteFight, startStage } from '../../src/sim/run';
import { autoDeploy, autoRound } from '../../src/sim/autoplay';
import { startStats, tally } from '../../src/sim/fightStats';
import { BUILDINGS, maxLevel, newCastle, type BuildingId } from '../../src/sim/castle';
import { ratingOf } from '../../src/sim/stars';
import { savedAt } from '../autoplay';

const runs = Number(process.argv[2]) || 6;
const levels = (process.argv[3] ?? '60,65').split(',').map(Number);
const armies = (process.argv[4] ?? 'ogres,infernal,yokai').split(',');
const party = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];
const castle = newCastle();
for (const id of Object.keys(BUILDINGS) as BuildingId[]) castle[id] = maxLevel(id);

for (const L of levels)
  for (const a of armies) {
    let dealt = 0;
    let won = 0;
    for (let s = 1; s <= runs; s++) {
      const meta = savedAt(L, party, s);
      const run = armyRun(9000 + s, a, party, castle, 1);
      while (!run.over) {
        autoRound(run, meta, true);
        const b = startStage(run);
        autoDeploy(b, run, meta);
        const stats = startStats(b.units);
        fight(b);
        while (b.phase === 'fight') tally(stats, stepBattle(b), b.units);
        const ok = b.phase === 'won';
        if (ok) {
          won++;
          dealt += Object.values(stats).reduce((n, h) => n + (h.dealt ?? 0), 0);
        }
        noteFight(run, b);
        finish(run, ok, ratingOf(b, isBossRun(run)).stars);
      }
    }
    console.log(`level ${L}  ${a.padEnd(9)}  Hard  ${runs} runs  waves won ${won}  dealt a won wave ${Math.round(dealt / Math.max(1, won))}  waves for 200,000: ${(200000 / Math.max(1, dealt / Math.max(1, won))).toFixed(1)}`);
  }
