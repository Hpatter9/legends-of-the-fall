// LONG-ROAD reach (docs/notes/long-road-1.md): how far a bot gets on the Long Road at a hero level and a castle. Each save walks the road as a
// player would: from the beginning, on past every waystone with its warband; a lost stretch is begun again from its waystone with the stage's
// gold budget (a fresh warband), and after `--tries` lost tries of one stretch the save stops there. Its reach is the furthest stage won. The
// heroes do not level as they go (the level is the cell's), the bot hires, merges and casts as the balance tools' does.
//
//   node tools/long-road/reach.mjs [--levels 10,20,30,40,60] [--castles none,half,maxed] [--saves 6] [--tries 4] [--talents] [--max 300] [--stops] [--no-boons] [--mentor atk|hp|shield] [--move-even] [--pow] [--pow-picks]
//
// LONG-ROAD 3: `--stops` adds, over every save of every cell, each stretch's count of saves that reached it, the mean tries it took, and the
// saves that stopped there, so a lap's first stretch (10, 19, 28: its escorts and speed) can be seen against the stretches round it.
// ROAD-BOONS: the bot takes the first Boon of each mid-boss's offer (`--no-boons`: none, the road as it was).
// LONG-ROAD 5: a lost stretch restarts from its waystone's snapshot (`--fresh`: a fresh warband with the gold, as before); the stretches are
// fought on their armies' big maps with their crowds (`--small`: the small boards; `--crowd 0`: no crowds).
// FIX-PAID 2: `--mentor atk|hp|shield` seats a level-100 mentor of that perk in each calling (heroes outside the party), so the whole party
// are apprentices at the perk's top band, and each run takes the perks as the page's does (`takeLegacy`): the road with the Mentors' Lodge.
import '../joint/off';
import '../trait-perks/env';
import '../tactics/off';
import { POW_SHARE } from '../../src/sim/abilities';
import { fight, MOVE_EVEN, playOut } from '../../src/sim/battle';
import { BUILDINGS, maxLevel, newCastle, type BuildingId, type Castle } from '../../src/sim/castle';
import { boostOf, finish, isBossRun, noteFight, startStage, type Owned, type Run } from '../../src/sim/run';
import { heroRank } from '../../src/sim/meta';
import { levelOfKind } from '../../src/sim/levels';
import { heroStats } from '../../src/sim/talents';
import { autoDeploy, autoRound } from '../../src/sim/autoplay';
import { ratingOf } from '../../src/sim/stars';
import { maybeSpells, savedAt } from '../autoplay';
import { roadBudget, roadStageOf, startRoad, walkOn, ROAD_CROWD, ROAD_CURVE, ROAD_MAPS, STRETCH } from '../../src/sim/road';
import { loadStone, saveStone } from '../../src/sim/roadStones';
import { castleRank } from '../../src/sim/keepMap';
import { mixSeed } from '../../src/sim/rng';
import { learn, tierNodes } from '../../src/sim/talents';
import type { Meta } from '../../src/sim/meta';
import { autoBoon, offerBoons, takeBoon } from '../../src/sim/roadBoons';
import { boundOf } from '../../src/sim/warHorn';
import { CALLINGS, callingOf, legacyBoost, PERKS, takeLegacy, type PerkKind } from '../../src/sim/legacy';
import { xpFor } from '../../src/sim/levels';

const flag = (k: string): string | undefined => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : undefined);
const LEVELS = (flag('--levels') ?? '10,20,30,40,60').split(',').map(Number);
const CASTLES = (flag('--castles') ?? 'none,half,maxed').split(',');
const SAVES = Number(flag('--saves') ?? 6);
const TRIES = Number(flag('--tries') ?? 4);
const MAX = Number(flag('--max') ?? 300);
const TALENTS = process.argv.includes('--talents');
const STOPS = process.argv.includes('--stops');
const BOONS = !process.argv.includes('--no-boons');
const FRESH = process.argv.includes('--fresh');
if (process.argv.includes('--small')) ROAD_MAPS.on = false;
if (flag('--crowd')) ROAD_CROWD.per = Number(flag('--crowd'));
/** `--stops`: by stretch, saves that reached it, their tries in it, and those that stopped there. */
const byLeg = new Map<number, { reached: number; tries: number; stopped: number }>();
if (flag('--start')) ROAD_CURVE.start = Number(flag('--start'));
if (flag('--early')) ROAD_CURVE.early = Number(flag('--early'));
if (flag('--late')) ROAD_CURVE.late = Number(flag('--late'));
if (flag('--knee')) ROAD_CURVE.knee = Number(flag('--knee'));
const PARTY = ['knight', 'paladin', 'archer', 'cleric']; // (four since PARTY-FOUR; the Warlock was the fifth)
const MENTOR = flag('--mentor') as PerkKind | undefined;
// (FIX-PAID 3: `--pow` measures the road with a talent's skill power as a true share, `POW_SHARE`; with `--pow-picks` the party learns the talent with
// skill power of each pair, as `tools/fix-paid/sweep.ts` does, whichever way the switch stands)
if (process.argv.includes('--pow')) POW_SHARE.on = true;
const POW_PICKS = process.argv.includes('--pow-picks');
// (FIX-PAID 2: `--move-even` measures the road with every quickening of a hero's step counted whole, `MOVE_EVEN`)
if (process.argv.includes('--move-even')) MOVE_EVEN.on = true;

/** `--mentor`: a mentor of the asked perk seated in every calling, at level 100, none of them of the party. */
function seatMentors(meta: Meta): void {
  if (!MENTOR) return;
  meta.castle.hall = CALLINGS.length;
  meta.mentors = {};
  for (const c of CALLINGS) {
    const kind = Object.keys(PERKS).find((k) => callingOf(k) === c && PERKS[k].kind === MENTOR && !PARTY.includes(k));
    if (!kind) continue;
    // (its level alone is set: it is not added to the heroes owned, so nothing but its perk reaches the fights)
    meta.xp[kind] = xpFor(100);
    meta.mentors[c] = { kind, since: 0 };
  }
}

function castleOf(kind: string): Castle {
  const c = newCastle();
  if (kind === 'none') return c;
  for (const id of Object.keys(BUILDINGS) as BuildingId[]) c[id] = kind === 'maxed' ? maxLevel(id) : Math.ceil(maxLevel(id) / 2);
  return c;
}

/** One stretch of a run, played to its end: true when its last boss fell. */
function playStretch(meta: Meta, run: Run, castle: Castle): boolean {
  while (!run.over) {
    autoRound(run, meta, false);
    const b = startStage(run);
    // (with talents, the heroes fight with what they learnt, as the balance tool's deep levels do)
    autoDeploy(b, run, meta, TALENTS ? (h: Owned) => legacyBoost(run.legacy, h.kind, boostOf(h, heroRank(meta, h.kind), levelOfKind(meta, h.kind), heroStats(meta, h.kind))) : undefined);
    fight(b);
    maybeSpells(b, meta, castle);
    playOut(b);
    noteFight(run, b);
    finish(run, b.phase === 'won', ratingOf(b, isBossRun(run)).stars);
    // (ROAD-BOONS: at a mid-boss's win the bot takes the first Boon offered; `--no-boons` measures the road without them)
    if (BOONS && offerBoons(run, boundOf(meta))) takeBoon(run, undefined, autoBoon(run));
  }
  return !!run.cleared;
}

/** A save's walk: returns its furthest stage won and the tries each stretch it reached took. */
function walk(meta: Meta, castle: Castle, save: number): { best: number; tries: number[] } {
  let from = 0;
  let best = 0;
  const tries: number[] = [];
  let run = takeLegacy(meta, startRoad(PARTY, castle, mixSeed(save, 0x7a0d, 0), 0));
  // (the save's waystone snapshots, in memory)
  const kept = new Map<string, string>();
  const stones = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  let n = 0;
  while (best < MAX) {
    n++;
    const ok = playStretch(meta, run, castle);
    const leg = run.mode?.kind === 'road' ? run.mode.leg : 1;
    best = Math.max(best, ok ? leg * STRETCH : roadStageOf(run) - 1);
    if (ok) {
      tries.push(n);
      n = 0;
      from = leg;
      run = walkOn(run);
      // (LONG-ROAD 5: the waystone keeps the run as it walked on past it)
      if (!FRESH) saveStone(from, run, stones);
      continue;
    }
    // (LONG-ROAD 5: a restart takes up the waystone's snapshot, the run as it stood; the bot plays it as it did, so a second try of the
    // same stretch is the same fight: one try a stretch. `--fresh`: the old restart, a fresh warband with the stage's gold)
    const kept = FRESH || !from ? null : loadStone(from, stones);
    if (n >= (kept ? 1 : TRIES)) {
      tries.push(n);
      break;
    }
    run = kept ?? takeLegacy(meta, startRoad(PARTY, castle, mixSeed(save, 0x7a0d, from * 100 + n), from));
  }
  return { best, tries };
}

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

console.log(`The Long Road's reach (${BOONS ? 'Boons taken at the mid-bosses' : 'no Boons'}; ${FRESH ? 'restarts hire afresh' : 'restarts from the waystone snapshot'}; ${ROAD_MAPS.on ? 'big maps' : 'small boards'}, crowd x${ROAD_CROWD.per} a stretch; the recruits' party: ${PARTY.join(', ')}; ${SAVES} saves a cell, ${TRIES} tries a stretch at most; curve start ${ROAD_CURVE.start}, x${ROAD_CURVE.early} a stretch to stretch ${ROAD_CURVE.knee}, then x${ROAD_CURVE.late}${TALENTS ? '; every talent the level opens' : ''}${MENTOR ? `; a level-100 ${MENTOR} mentor in every calling` : ''}${MOVE_EVEN.on ? '; MOVE_EVEN on' : ''})`);
console.log(`restart budgets: ${[1, 2, 3, 4, 5].map((n) => `stage ${n * STRETCH}: ${roadBudget(n)}`).join(' · ')}`);
const head = ['level', ...CASTLES.map((c) => `castle ${c} (rank ${castleRank({ castle: castleOf(c), keep: { plots: {} } } as unknown as Meta)})`)];
console.log(head.map((h, i) => (i ? h.padStart(30) : h.padEnd(8))).join(''));
for (const L of LEVELS) {
  const cells = CASTLES.map((c) => {
    const castle = castleOf(c);
    const bests: number[] = [];
    for (let save = 1; save <= SAVES; save++) {
      const meta = savedAt(L, PARTY, save);
      meta.castle = { ...castle };
      seatMentors(meta);
      if (TALENTS)
        for (const k of PARTY) {
          // (a hero not owned learns nothing: the Paladin, the Warlock and the like had no talents here before)
          if (!meta.unlocked.includes(k)) meta.unlocked.push(k);
          for (const t of [1, 2, 3, 4, 5, 6, 7] as const) {
            const nodes = tierNodes(k, t);
            const first = POW_PICKS && t > 1 ? nodes.find((x) => x.tal?.pow) : undefined;
            for (const node of first ? [first, ...nodes] : nodes) learn(meta, k, node.id);
          }
        }
      const w = walk(meta, castle, save * 1000 + L);
      bests.push(w.best);
      w.tries.forEach((n, i) => {
        const e = byLeg.get(i + 1) ?? { reached: 0, tries: 0, stopped: 0 };
        e.reached++;
        e.tries += n;
        if (i === w.tries.length - 1 && w.best < (i + 1) * STRETCH) e.stopped++;
        byLeg.set(i + 1, e);
      });
    }
    return `${median(bests)} (${Math.min(...bests)} to ${Math.max(...bests)})`;
  });
  console.log([String(L).padEnd(8), ...cells.map((c) => c.padStart(30))].join(''));
}
if (STOPS) {
  console.log('\nstretch (lap)   reached   mean tries   stopped there');
  for (const [leg, e] of [...byLeg].sort((a, b) => a[0] - b[0]))
    console.log(`${String(leg).padStart(4)} (${Math.floor((leg - 1) / 9) + 1})${String(e.reached).padStart(12)}${(e.tries / e.reached).toFixed(2).padStart(13)}${String(e.stopped).padStart(16)}`);
}
