// Each army on Normal at the level it is for, met by the player `tools/army-pace` uses (its five, the talents their levels open, the castle a climb
// has by then), with the run's ten lives; XP carried from try to try, until the army is beaten (25 at most). The same saves and seeds with
// the last wave's one more try taken and without it. An army is `id` or `id:level` (another level than its own). One JSON line a save.
import '../living-fields/switch';
import { ARMIES } from '../../src/sim/armies';
import { BUILDINGS, maxLevel, newCastle, type BuildingId, type Castle } from '../../src/sim/castle';
import { LAST_WAVE } from '../../src/sim/lastWave';
import { levelOfKind } from '../../src/sim/levels';
import { LIVES_RULE } from '../../src/sim/lives';
import { heroRank, type Meta } from '../../src/sim/meta';
import { mixSeed } from '../../src/sim/rng';
import { boostOf, type Owned } from '../../src/sim/run';
import { heroStats, learn, tierNodes } from '../../src/sim/talents';
import { LAST_WAVE_BOT, playArmy, savedAt } from '../autoplay';

const [part, parts, SAVES, ...ids] = process.argv.slice(2).map((x, i) => (i < 3 ? Number(x) : x)) as [number, number, number, ...string[]];
const party = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];
const CAP = 25;
LIVES_RULE.on = true;
// (FLOOR=n: the fewest lives the try is given, to measure another than the rule's)
if (process.env.FLOOR) LAST_WAVE.FLOOR = Number(process.env.FLOOR);
/** The castle a climb has at a hero level (`tools/army-pace/pace.ts`: none to level 30, 6 levels at 38, 13 at 40, 18 at 46, 22 at 52, then one every two). */
function castleAt(L: number): Castle {
  const pts: [number, number][] = [[30, 0], [38, 6], [40, 13], [46, 18], [52, 22]];
  let n = L <= 30 ? 0 : Math.round(22 + (L - 52) / 2);
  if (L > 30) for (let i = 1; i < pts.length; i++) if (L <= pts[i][0]) { n = Math.round(pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * (L - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0])); break; }
  const c = newCastle();
  const all = Object.keys(BUILDINGS) as BuildingId[];
  const spread = (['barracks', 'armoury', 'library', 'treasury', 'stable', 'mage'] as BuildingId[]).filter((x) => x in BUILDINGS);
  for (; n > 0; n--) {
    const id = [...spread, ...all.filter((x) => !spread.includes(x))].filter((x) => c[x] < maxLevel(x)).sort((a, b) => c[a] - c[b])[0];
    if (!id) break;
    c[id]++;
  }
  return c;
}
const talented = (m: Meta): void => {
  for (const k of party) {
    if (!m.unlocked.includes(k)) m.unlocked.push(k);
    for (const t of [1, 2, 3, 4, 5, 6, 7] as const) for (const n of tierNodes(k, t)) learn(m, k, n.id);
  }
};
const cells = ids.length ? ids.map((x) => x.split(':')).map(([id, lv]) => ({ a: ARMIES.find((y) => y.id === id)!, level: Number(lv) || ARMIES.find((y) => y.id === id)!.level })) : ARMIES.map((a) => ({ a, level: a.level }));
for (const { a, level } of cells)
  for (let s = part; s < SAVES; s += parts)
    for (const retry of [false, true]) {
      Object.assign(LAST_WAVE_BOT, { on: retry, taken: 0, won: 0 });
      const m = savedAt(level, party, s + 1);
      const castle = castleAt(level);
      let tries = 0;
      while (tries < CAP) {
        tries++;
        talented(m);
        if (playArmy(m, a.id, mixSeed(s + 1, 0x1a57, ARMIES.indexOf(a) * 100 + tries), party, castle, true, 0, (h: Owned) => boostOf(h, heroRank(m, h.kind), levelOfKind(m, h.kind), heroStats(m, h.kind))).cleared) break;
      }
      console.log(JSON.stringify({ army: `${a.id}:${level}`, level, retry, tries, taken: LAST_WAVE_BOT.taken, won: LAST_WAVE_BOT.won }));
    }
