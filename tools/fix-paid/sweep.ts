// FIX-PAID 2: the joint sweep of the two evening-out switches, `MOVE_EVEN` (every quickened step) and `BLOW_EVEN` (a rune's and a Boon's
// faster blows): the balance tool's own bot and army runs (`playArmy`, as its table 5e), each army on each tier at the level that tier is
// for, with both off, each on alone and both on. The same seeds in all four, so a cell is compared run by run.
//   node tools/fix-paid/sweep.mjs --cells 0:0:1,3:1:30 (see it for the rest)
// Prints one line of JSON a cell, a 1 or 0 for each run in each arm, and the waves each won.
import '../living-fields/switch';
import { ARMIES } from '../../src/sim/armies';
import { POW_SHARE } from '../../src/sim/abilities';
import { BLOW_EVEN, MOVE_EVEN, type Boost } from '../../src/sim/battle';
import { BUILDINGS, maxLevel, newCastle, type BuildingId, type Castle } from '../../src/sim/castle';
import { levelOfKind } from '../../src/sim/levels';
import { heroRank, type Meta } from '../../src/sim/meta';
import type { EquipStats } from '../../src/sim/equipment';
import { mixSeed } from '../../src/sim/rng';
import { boostOf, type Owned } from '../../src/sim/run';
import { heroStats, learn, TALENT_TIERS, tierNodes } from '../../src/sim/talents';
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
// (`tal`, `pow` and `trim`, FIX-PAID 3: every hero with its talents learnt, their skill power added as the game ships, as a true share, and as
// a true share with every such talent's figure times `--scale`. The three play with the game's own `MOVE_EVEN` and `BLOW_EVEN`, both on.)
const ARMS = [['off', false, false], ['move', true, false], ['blow', false, true], ['both', true, true], ['tal', false, false], ['pow', false, false], ['trim', false, false]] as const;
/** Every talent row the level opens learnt: of each pair, the one with skill power where there is one. */
function learnAll(meta: Meta): void {
  for (const k of PARTY) {
    if (!meta.unlocked.includes(k)) meta.unlocked.push(k);
    for (let t = 1; t <= TALENT_TIERS; t++) {
      const nodes = tierNodes(k, t as 1);
      for (const n of t === 1 ? nodes : [nodes.find((x) => x.tal?.pow) ?? nodes[0]]) learn(meta, k, n.id);
    }
  }
}
for (const cell of CELLS) {
  const [a, t, L] = cell.split(':').map(Number);
  const out: Record<string, string | number[]> = {};
  for (const [name, move, blow] of ARMS.filter((x) => WANT.includes(x[0]))) {
    const talents = name === 'tal' || name === 'pow' || name === 'trim';
    POW_SHARE.on = talents && name !== 'tal';
    MOVE_EVEN.on = talents || move;
    BLOW_EVEN.on = talents || blow;
    const scale = name === 'trim' ? Number(arg('--scale', '1')) : 1;
    let s = '';
    const won: number[] = [];
    for (let i = FROM + 1; i <= FROM + RUNS; i++) {
      const meta = savedAt(L, PARTY, i);
      if (talents) learnAll(meta);
      const castle = castleFor(a, t);
      const boostFor = (h: Owned): Boost => boostOf(h, heroRank(meta, h.kind), levelOfKind(meta, h.kind), trimmed(heroStats(meta, h.kind)));
      const trimmed = (e: EquipStats | undefined): EquipStats | undefined => (e?.tal?.pow && scale !== 1 ? { ...e, tal: { ...e.tal, pow: e.tal.pow * scale } } : e);
      const r = playArmy(meta, ARMIES[a].id, mixSeed(i, 0xa450, a * 10 + t), PARTY, castle, true, t, talents ? boostFor : undefined);
      s += r.cleared ? '1' : '0';
      won.push(r.won);
    }
    out[name] = s;
    out[`${name}W`] = won;
  }
  console.log(JSON.stringify({ a, army: ARMIES[a].name, t, L, ...out }));
}
