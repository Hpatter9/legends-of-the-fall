// DUCHESS-EIDOLON: how the Old Road's waves end (docs/notes/duchess-eidolon.md): won with Duchess at the top or with every foe felled, lost with her fallen or
// the party down; how long each took, how far she was, how often she stopped.   node tools/duchess-eidolon/road.mjs [tries] [ease] [hp] [lift]
import { fight, stepBattle } from '../../src/sim/battle';
import { armyById, ARMIES } from '../../src/sim/armies';
import { autoDeploy, autoEvent, pickSquad } from '../../src/sim/autoplay';
import { climbed } from '../../src/sim/climb';
import { autoMerge } from '../../src/sim/merge';
import { finish, startStage, summon } from '../../src/sim/run';
import { forgetQuestArmies, questBattleById } from '../../src/sim/questBattles';
import { startQuestBattle } from '../../src/sim/questRun';
import { LIVES_RULE } from '../../src/sim/lives';
import { savedAt } from '../autoplay';

const [tries, ease, hp, lift] = [2, 3, 4, 5].map((i) => Number(process.argv[i]) || 0);
LIVES_RULE.on = process.argv.includes('--lives');
const qb = questBattleById('oldRoad')!;
if (ease) (qb as { ease: number }).ease = ease;
if (hp) (qb.rules!.climb as { hp: number }).hp = hp;
forgetQuestArmies();
const party = ['knight', 'samurai', 'archer', 'peasant', 'kunoichi'];
const waves = qb.waves.map(() => ({ n: 0, top: 0, clear: 0, fell: 0, party: 0, secs: 0, way: 0, stopped: 0, left: 0 }));
let won = 0;
for (let i = 1; i <= (tries || 20); i++) {
  const m = savedAt(armyById(qb.like.army)!.level + lift, party, 1000 + i);
  m.party = [...party];
  for (const a of ARMIES) m.armies[a.id] = { waves: 15, best: 15, won: 15, clears: 1, stars: {} };
  m.quests = { active: [], offers: [], done: [], won: [qb.id] };
  const run = startQuestBattle(m, qb.id, party)!;
  while (!run.over) {
    autoEvent(run);
    autoMerge(run);
    while (summon(run)) autoMerge(run);
    run.squad = pickSquad(run, m, []).slice(0, 5).map((h) => h.id);
    const w = waves[run.stage - 1];
    const b = startStage(run);
    autoDeploy(b, run, m);
    fight(b);
    while (b.phase === 'fight') stepBattle(b);
    const her = b.units.find((x) => x.id === b.guard)!;
    const ok = (b.phase as string) === 'won';
    w.n++;
    if (ok) climbed(b) ? w.top++ : w.clear++;
    else her.alive ? w.party++ : w.fell++;
    w.secs += b.t / 1000;
    w.way += (b.climb!.from - her.v) / Math.max(1, b.climb!.from - b.climb!.top);
    w.stopped += b.climb!.told.includes('stopped') ? 1 : 0;
    w.left += her.alive ? her.hp / her.maxHp : 0;
    finish(run, ok);
  }
  if (run.cleared) won++;
}
console.log(`ease ${qb.ease} hp ${qb.rules!.climb!.hp}: won ${won}/${tries || 20}`);
waves.forEach((w, i) => console.log(`  wave ${i + 1}: ${w.n} fought · at the top ${w.top} · all felled ${w.clear} · she fell ${w.fell} · party down ${w.party} · ${(w.secs / Math.max(1, w.n)).toFixed(0)} s · ${Math.round((100 * w.way) / Math.max(1, w.n))}% of the way · stopped ${w.stopped} · her health left ${Math.round((100 * w.left) / Math.max(1, w.n))}%`));
