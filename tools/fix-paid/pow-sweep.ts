// FIX-PAID 3: the heroes' table with their talents learnt, the talents' `pow` added to a skill's strength (as the game ships) and multiplied
// (`POW_SHARE`), over the same fights. Every hero has its whole tree for its level, and of each pair the talent with a `pow` where there is one.
//   node tools/fix-paid/pow-sweep.mjs [--games 12000] [--stage 90] [--level 100] [--skill-level 3] [--figures '{"samurai:2b":0.6}'] [--on-only] [--scale 0.6]
// (--scale: every skill power talent's figure times this, with the switch on: the knob that would even the teams out)
import { POW_SHARE } from '../../src/sim/abilities';
import type { EquipStats } from '../../src/sim/equipment';
import { xpFor } from '../../src/sim/levels';
import { startedMeta } from '../../src/sim/meta';
import { learn, talentStats, TALENT_TIERS, tierNodes, TREES } from '../../src/sim/talents';
import { heroTally, SWEEP, SWEEP_POOL } from '../heroSweep';

const arg = (n: string, d: string): string => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const [GAMES, STAGE, LEVEL] = [Number(arg('--games', '12000')), Number(arg('--stage', '90')), Number(arg('--level', '100'))];
const [PART, PARTS] = arg('--part', '0/1').split('/').map(Number);
for (const [id, v] of Object.entries(JSON.parse(arg('--figures', '{}')) as Record<string, number>)) {
  const node = TREES[id.split(':')[0]].nodes.find((n) => n.id === id);
  if (!node?.tal?.pow) throw new Error(`no pow talent ${id}`);
  (node.tal as Record<string, number>).pow = v;
}
/** A hero's whole tree at the level, the `pow` talent of each pair where there is one, as the fight's stats. */
function tree(kind: string): EquipStats | undefined {
  const m = startedMeta(1);
  if (!m.unlocked.includes(kind)) m.unlocked.push(kind);
  m.xp[kind] = xpFor(LEVEL);
  m.shards[kind] = 99;
  for (let t = 1; t <= TALENT_TIERS; t++) {
    const nodes = tierNodes(kind, t as 1);
    for (const n of t === 1 ? nodes : [nodes.find((x) => x.tal?.pow) ?? nodes[0]]) learn(m, kind, n.id);
  }
  return talentStats(m, kind);
}
// (made afresh for each way the switch stands: some talents have a figure of their own with it on)
let worn = new Map<string, EquipStats | undefined>();
SWEEP.equip = (kind) => worn.get(kind);
const out: Record<string, unknown> = {};
for (const on of process.argv.includes('--on-only') ? [true] : [false, true]) {
  POW_SHARE.on = on;
  worn = new Map(SWEEP_POOL.map((k) => [k, tree(k)]));
  if (on) for (const e of worn.values()) if (e?.tal?.pow) e.tal = { ...e.tal, pow: e.tal.pow * Number(arg('--scale', '1')) };
  const t = heroTally(GAMES, STAGE, 0, LEVEL, PART, PARTS);
  out[on ? 'on' : 'off'] = { n: Object.fromEntries(t.inN), w: Object.fromEntries(t.inW) };
}
console.log(JSON.stringify({ picks: Object.fromEntries(SWEEP_POOL.map((k) => [k, worn.get(k)?.tal?.pow ?? 0])), ...out }));
