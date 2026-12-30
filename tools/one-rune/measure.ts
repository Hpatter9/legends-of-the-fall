// ONE-RUNE (docs/notes/one-rune.md): how far the bot gets with one rune a hero against the three of before, at every tier, on the same seeds,
// and with the runes' numbers raised (`RUNE_SCALE.k`). Each tier at the hero level it is for (docs/notes/difficulty.md).
//
//   node tools/one-rune/measure.mjs                     every tier, 6 runs an army
//   node tools/one-rune/measure.mjs --runs 12 --k 1,1.25,1.5 --tiers 0,3 --armies orcs,golems
import { fight, playOut } from '../../src/sim/battle';
import { ARMIES } from '../../src/sim/armies';
import { BUILDINGS, maxLevel, newCastle, xpRate, type BuildingId } from '../../src/sim/castle';
import { fightXp, gainXp } from '../../src/sim/levels';
import { mixSeed } from '../../src/sim/rng';
import { armyRun, finish, isBossRun, noteFight, startStage } from '../../src/sim/run';
import { ONE_RUNE, RUNE_LEVEL, RUNE_SCALE } from '../../src/sim/runes';
import { ratingOf } from '../../src/sim/stars';
import { learn, tierNodes } from '../../src/sim/talents';
import { TIERS } from '../../src/sim/tiers';
import { autoDeploy, autoRound } from '../../src/sim/autoplay';
import { maybeSpells, savedAt } from '../autoplay';

const text = (name: string, d: string): string => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : d;
};
const nums = (name: string, d: string) => text(name, d).split(',').map(Number);
const RUNS = Number(text('runs', '6'));
const OFF = Number(text('offset', '0'));
const PARTY = text('party', 'knight,archer,wizard,cleric,samurai').split(',');
const LEVELS = [0, 45, 65, 90, 100];
const only = text('armies', '');
const castle = newCastle();
for (const id of Object.keys(BUILDINGS) as BuildingId[]) castle[id] = maxLevel(id);

function one(army: (typeof ARMIES)[number], tier: number, n: number): { waves: number; cleared: boolean; worn: number; best: number } {
  const seed = mixSeed(OFF + n, 0x01e, ARMIES.indexOf(army) * 10 + tier);
  const meta = savedAt(tier ? LEVELS[tier] : army.level, PARTY, OFF + n);
  // (Mythic is meant for heroes with their talents learned)
  if (tier === 4)
    for (const k of PARTY) {
      if (!meta.unlocked.includes(k)) meta.unlocked.push(k);
      for (const t of [1, 2, 3, 4, 5, 6, 7] as const) for (const x of tierNodes(k, t)) learn(meta, k, x.id);
    }
  const run = armyRun(seed, army.id, PARTY, { ...castle }, tier);
  let waves = 0;
  let worn = 0;
  let fights = 0;
  let best = 0;
  while (!run.over) {
    autoRound(run, meta, true);
    const b = startStage(run);
    autoDeploy(b, run, meta);
    const on = Object.values(run.runes?.worn ?? {}).flat();
    worn += on.reduce((s, r) => s + RUNE_LEVEL[r.lv] * RUNE_SCALE.k, 0);
    best = Math.max(best, ...on.map((r) => r.lv));
    fights++;
    fight(b);
    maybeSpells(b, meta);
    playOut(b);
    const ok = b.phase === 'won';
    if (ok) waves++;
    noteFight(run, b);
    finish(run, ok, ratingOf(b, isBossRun(run)).stars);
    gainXp(meta, fightXp(b, xpRate(castle)));
  }
  return { waves, cleared: !!run.cleared, worn: worn / Math.max(1, fights), best };
}

const armies = ARMIES.filter((a) => !only || only.split(',').includes(a.id));
const ways: { name: string; on: boolean; k: number }[] = [{ name: 'three', on: false, k: 1 }, ...nums('k', '1').map((k) => ({ name: `one x${k}`, on: true, k }))];
for (const tier of nums('tiers', '0,1,2,3,4'))
  for (const w of ways) {
    ONE_RUNE.on = w.on;
    RUNE_SCALE.k = w.k;
    const got = armies.flatMap((a) => Array.from({ length: RUNS }, (_, i) => one(a, tier, i + 1)));
    const mean = (f: (x: (typeof got)[number]) => number) => got.reduce((s, x) => s + f(x), 0) / got.length;
    console.log(`${TIERS[tier].name.padEnd(10)} ${w.name.padEnd(10)} waves won ${mean((x) => x.waves).toFixed(2)}  cleared ${(100 * mean((x) => +x.cleared)).toFixed(1)}%  worn power ${mean((x) => x.worn).toFixed(2)}  best rune ${mean((x) => x.best).toFixed(2)}  (${got.length} runs)`);
  }
