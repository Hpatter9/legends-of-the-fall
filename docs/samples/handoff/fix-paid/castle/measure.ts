import { BUILDINGS, BUILDING_IDS, newCastle, type Castle, type BuildingId } from '../../../../../src/sim/castle';
import { armyRun, startStage, type Run } from '../../../../../src/sim/run';
import { ARMIES } from '../../../../../src/sim/armies';
import { startDaily } from '../../../../../src/sim/modes';
import { startRoad } from '../../../../../src/sim/road';
import { startQuestBattle } from '../../../../../src/sim/questRun';
import { startedMeta } from '../../../../../src/sim/meta';
import { place, canPlace } from '../../../../../src/sim/battle';
import { deployTiles } from '../../../../../src/sim/autoplay';
import { blankQuests } from '../../../../../src/sim/quests';
import { QUEST_BATTLES } from '../../../../../src/sim/questBattles';

function read(run: Run) {
  const b = startStage(run);
  let u = undefined as any;
  for (const [x, v] of deployTiles(b.board)) if (canPlace(b, 'paladin', x, v, 99)) { place(b, 'paladin', x, v, 99); u = b.units.find((q) => q.tag === 99); break; }
  return { gold: run.gold, hp: u?.maxHp, power: u?.power ?? 1, rate: b.spells.rate, mana: b.spells.mana, move: b.heroMove ?? 1 };
}
const modes: Record<string, (c: Castle) => Run> = {
  army: (c) => armyRun(7, ARMIES[0].id, ['knight', 'archer'], c),
  daily: (c) => { const m = startedMeta(7); m.castle = c; return startDaily(m, 20261221); },
  road: (c) => startRoad(['knight', 'archer'], c, 7, 0),
  quest: (c) => { const m = startedMeta(7); m.castle = c; for (const qb of QUEST_BATTLES) { m.quests = { ...blankQuests(), won: [qb.id] }; const r = startQuestBattle(m, qb.id, m.party); if (r) return r; } throw new Error('no quest'); },
};
for (const id of BUILDING_IDS) {
  for (let L = 0; L <= BUILDINGS[id].costs.length; L++) {
    const c = newCastle(); c[id as BuildingId] = L;
    const row = Object.entries(modes).map(([k, f]) => { try { return `${k}:${JSON.stringify(read(f(c)))}`; } catch (e) { return `${k}:ERR ${(e as Error).message}`; } });
    console.log(id, L, row.join('  ').replace(/"/g,''));
  }
}
