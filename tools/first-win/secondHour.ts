// SECOND-HOUR (docs/notes/second-hour.md): from the first win to the third army, a new save doing what the game points it to, run after run:
// the first army on Normal while it is a newcomer, then the camp's own next fight. The first ravens sent, the crowns spent on the
// buildings the camp calls for and then on the cheapest that make heroes stronger. Prints each save's runs as a line of JSON.
import '../living-fields/switch';
import { ARMIES, armyCleared, armyUnlocked, settleWave, totalStars } from '../../src/sim/armies';
import { armyChallenge } from '../../src/sim/armyChallenge';
import { settleArmyRun } from '../../src/sim/armyStars';
import { newCastle } from '../../src/sim/castle';
import { levelOfKind } from '../../src/sim/levels';
import { pullOnce, type Meta } from '../../src/sim/meta';
import { kindPower } from '../../src/sim/power';
import { armyRun } from '../../src/sim/run';
import { suggestParty } from '../../src/sim/suggest';
import { nextFight, pointedArmy } from '../../src/nextFightRules';
import { newcomer } from '../../src/sim/firstWin';
import { BUILDINGS } from '../../src/sim/castle';
import { LAST_WAVE_BOT, newSaveMeta, playWaves } from '../autoplay';
// (LAST-WAVE RETRY: RETRY=1 plays the saves with the last wave's one more try taken)
LAST_WAVE_BOT.on = process.env.RETRY === '1';

const [part, parts, SAVES, MAX = 24] = process.argv.slice(2).map(Number);
const PROBE = process.env.PROBE === '1';
const castleOf = (m: Meta) => (m.castle ??= newCastle()) as unknown as Record<string, number>;
const spend = (m: Meta): string[] => {
  const c = castleOf(m); const built: string[] = [];
  const pay = (id: string, cost: number) => { if (m.crowns < cost) return false; m.crowns -= cost; c[id] = (c[id] ?? 0) + 1; built.push(id); return true; };
  if (!c.sanctum) c.sanctum = 1;
  // (the camp's calls, in their order, each at its stars)
  for (const [id, cost, stars] of [['heroHall', 50, 3], ['mageTower', 80, 3], ['armoury', 60, 6]] as const) if (!c[id]) { if (totalStars(m) < stars || !pay(id, cost)) return built; }
  for (let go = true; go; ) {
    const next = (['barracks', 'armoury', 'library', 'mageTower'] as const).map((id) => ({ id, cost: BUILDINGS[id].costs[c[id] ?? 0] })).filter((x) => x.cost).sort((a, b) => a.cost - b.cost)[0];
    go = !!next && pay(next.id, next.cost);
  }
  return built;
};
for (let s = part; s < SAVES; s += parts) {
  const m = newSaveMeta(5000 + s * 7, s % 3);
  m.firstSteps = { done: [], ran: true } as Meta['firstSteps'];
  const runs: unknown[] = [];
  for (let i = 0; i < MAX && !armyCleared(m, ARMIES[2].id); i++) {
    const built = i ? spend(m) : [];
    let pulls = 0;
    // (the first ravens come from the Rookery and the achievements: three held at the least once it stands)
    if (i === 1) m.stones = Math.max(m.stones ?? 0, 3);
    while (i && (m.stones ?? 0) > 0) { pullOnce(m); pulls++; if (pulls > 60) break; }
    if (i) m.party = suggestParty(m.unlocked, 5, (k) => kindPower(m, k));
    const nf = i ? nextFight(m) : null;
    const army = nf?.army ?? (i ? pointedArmy(m) : ARMIES[0]) ?? ARMIES.find((a) => armyUnlocked(m, a.id) && !armyCleared(m, a.id)) ?? ARMIES[0];
    const tier = nf?.tier ?? 0;
    const lv = m.party.reduce((n, k) => n + levelOfKind(m, k), 0) / m.party.length;
    const { label } = armyChallenge(m, army, tier);
    const young = newcomer(m);
    // (PROBE=1: at each stop as a newcomer, one try at the second army from a copy of the save: when could they have gone on?)
    if (PROBE && young) {
      const c = JSON.parse(JSON.stringify(m)) as Meta;
      const r = armyRun(91 * s + i * 17 + 9, ARMIES[1].id, c.party, c.castle, 0);
      if (i < 3) r.easyStart = true;
      const w = playWaves(c, r, c.castle);
      const { strength, target } = armyChallenge(m, ARMIES[1], 0);
      const lvs = m.party.map((k) => levelOfKind(m, k)).sort((a, b) => b - a);
      runs.push({ probe: true, won: w, cleared: !!r.cleared, lv: +lv.toFixed(1), top3: +((lvs[0] + lvs[1] + lvs[2]) / 3).toFixed(1), ratio: +(strength / target).toFixed(2), tower: castleOf(m).mageTower ?? 0, tries: i });
    }
    const run = armyRun(91 * s + i * 17 + 1, army.id, m.party, m.castle, tier);
    if (i < 3) run.easyStart = true;
    const won = playWaves(m, run, m.castle);
    for (let n = 1; n <= won; n++) settleWave(m, army.id, n, true, 2, tier);
    if (!run.cleared) settleWave(m, army.id, Math.min(army.waves.length, won + 1), false, 0, tier);
    settleArmyRun(m, run);
    runs.push({ army: army.id, tier, label, young, lv: +lv.toFixed(1), heroes: m.unlocked.length, won, cleared: !!run.cleared, min: +((run.tally?.ms ?? 0) / 60000).toFixed(1), stars: totalStars(m), crowns: Math.round(m.crowns), built, pulls });
  }
  console.log(JSON.stringify({ save: s, runs }));
}
