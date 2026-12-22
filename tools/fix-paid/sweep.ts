// FIX-PAID 2: the joint sweep of the two evening-out switches, `MOVE_EVEN` (every quickened step) and `BLOW_EVEN` (a rune's and a Boon's
// faster blows): the balance tool's own bot and army runs (`playArmy`, as its table 5e), each army on each tier at the level that tier is
// for, with both off, each on alone and both on. The same seeds in all four, so a cell is compared run by run.
//   node tools/fix-paid/sweep.mjs --cells 0:0:1,3:1:30 (see it for the rest)
// Prints one line of JSON a cell, a 1 or 0 for each run in each arm, and the waves each won.
import '../living-fields/switch';
import { ARMIES } from '../../src/sim/armies';
import { BLOW_EVEN, MOVE_EVEN } from '../../src/sim/battle';
import { BUILDINGS, maxLevel, newCastle, type BuildingId, type Castle } from '../../src/sim/castle';
import { mixSeed } from '../../src/sim/rng';
import { playArmy, savedAt } from '../autoplay';

const arg = (n: string, d: string): string => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const RUNS = Number(arg('--runs', '200'));
const FROM = Number(arg('--from', '0'));
const WANT = arg('--arms', 'off,move,blow,both').split(',');
const CELLS = arg('--cells', '').split(',').filter(Boolean);
const PARTY = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];
/** The castle a player has by then: none for the first three armies on Normal (it is shut), half on Normal after, full on Hard and Elite. */
function castleFor(army: number, tier: number): Castle {
  const c = newCastle();
  const share = tier ? 1 : army < 3 ? 0 : 0.5;
  for (const id of Object.keys(BUILDINGS) as BuildingId[]) c[id] = Math.floor(maxLevel(id) * share);
  return c;
}
const ARMS = [['off', false, false], ['move', true, false], ['blow', false, true], ['both', true, true]] as const;
for (const cell of CELLS) {
  const [a, t, L] = cell.split(':').map(Number);
  const out: Record<string, string | number[]> = {};
  for (const [name, move, blow] of ARMS.filter((x) => WANT.includes(x[0]))) {
    MOVE_EVEN.on = move;
    BLOW_EVEN.on = blow;
    let s = '';
    const won: number[] = [];
    for (let i = FROM + 1; i <= FROM + RUNS; i++) {
      const r = playArmy(savedAt(L, PARTY, i), ARMIES[a].id, mixSeed(i, 0xa450, a * 10 + t), PARTY, castleFor(a, t), true, t);
      s += r.cleared ? '1' : '0';
      won.push(r.won);
    }
    out[name] = s;
    out[`${name}W`] = won;
  }
  console.log(JSON.stringify({ a, army: ARMIES[a].name, t, L, ...out }));
}
