// The pace of unlocking heroes for a typical daily player, 30 to 45 minutes a day: the daily challenge, ten auto-replays and a few
// manual army runs on the best army and tier cleared so far, a tower climb, the star and first-clear chests, and the milestones
// reached at a plausible pace. It plays the real rules (`buyChest`, `useStones`, `openChest`, `grantContent`) on a real Meta and reports the day
// each hero count is reached (the starter's three count). Every assumption is a constant below; change one and run it again.
//
//   node tools/unlockPace.mjs [--seeds 20] [--share 0.9] [--days 365] [--awaken]
//
// `--awaken` adds the awakening pace (AWAKEN-MATS): the day heroes first have the shards for awakening I and II, and with the rift
// ores (`awakenMats.ts`: the armies' boss waves and first clears, the chests, the Calamity's bosses, mini-bosses and Rift Cache) the day
// they are taken by the real `awaken`, the player awakening greedily (the most-sharded hero first) and opening each cache on the hero
// nearest its next step.

import { payClear } from '../src/sim/calReward';
import { ARMIES, armyFoes, replayTotal, firstClearTotal } from '../src/sim/armies';
import { chestSeed, firstClearSeed, FIRST_CLEAR_CHEST, openChest } from '../src/sim/armyStars';
import { WARBAND_SALT } from '../src/sim/modes';
import { grantContent, CONTENT_HEROES } from '../src/sim/contentHeroes';
import { totalQuestStones } from '../src/sim/questPay';
import { newMeta, pickStarter, stageCrowns, stonesOf, useStones, type Meta } from '../src/sim/meta';
import { TOME_SIZES, TOMES, tomesOf } from '../src/sim/tomes';
import { buyChest, SHOP, shopPrice, stockLeft } from '../src/sim/chestShop';
import { ALL_HEROES } from '../src/sim/units';
import { AWAKEN_ORES, FINAL_CHANCE, MID_CHANCE, bossOres, cachesOf, eliteOres, grantOres, openCache, oreOf, settleArmyOres, type OreDrop } from '../src/sim/awakenMats';
import { awaken, awakenedOf } from '../src/sim/awaken';
import { canRankUp, rankUp } from '../src/sim/rankUp';
import { heroRank } from '../src/sim/awaken';
import { bossesOf } from '../src/sim/armies';
import { AWAKEN_SHARDS } from '../src/sim/awakenRules';
import { PULL_HEROES, unlockNeed } from '../src/sim/unlockRules';
import { mixSeed, Rng } from '../src/sim/rng';
import { settleArmyDrop, SHARD_CHANCE, TOME_CHANCE } from '../src/sim/armyDrops';
import { closest, giveShards } from '../src/sim/unlock';
import { SHARD_WEEK } from '../src/sim/council';
import { dailyChestSeed, dailyCrowns, DAILY_WAVES } from '../src/sim/daily';
import { TRIAL_TIERS } from '../src/sim/trial';
import { MAP_CROWNS } from '../src/sim/tower';
import { BUILDINGS } from '../src/sim/castle';
import { crownsTotal, FOE_ENTRIES, shownEntries, stonesTotal } from '../src/sim/codex';
import { achievementShown, modesHidden, questShown, setModesHidden, setStonesMoved } from '../src/sim/hiddenModes';
import { LONG_ROAD, passWaystone, ROAD_NEED } from '../src/sim/road';
import { grantClearHero } from '../src/sim/clearHero';
import { QUESTS } from '../src/sim/questData';
import { claimSets, HALL, hallBonus, HALL_STATS, type HallBonus } from '../src/sim/hall';
import { ACHIEVEMENTS, stonesOfAchievement } from '../src/sim/achievements';

const arg = (name: string, fallback: number): number => {
  const i = process.argv.indexOf(name);
  return i >= 0 && Number(process.argv[i + 1]) > 0 ? Number(process.argv[i + 1]) : fallback;
};
const SEEDS = arg('--seeds', 20);
// `--shop "500:2:2,1800:1:6,6000:1:20"`: try other shop chests (price:stock:stones for bronze, silver, gold) without editing the rules.
const shopArg = process.argv[process.argv.indexOf('--shop') + 1];
if (process.argv.includes('--shop') && shopArg)
  shopArg.split(',').forEach((t, i) => {
    const [price, stock, stones] = t.split(':').map(Number);
    Object.assign(SHOP[i], { price, stock, stones });
  });
/** `--noshop 1`: the player buys no chests (only the stones that come free). */
const NO_SHOP = arg('--noshop', 0) > 0;
const DAYS = arg('--days', 365);
/** The share of crowns that goes to chests once the castle is built (the rest buys other things: spells, rebuilds, rerolls). */
const PULL_SHARE = arg('--share', 0.9);
/** While the castle is unbuilt, this share of the day's crowns goes to it first (it costs about 13000 in all). */
const CASTLE_SHARE = 0.3;
const CASTLE_TOTAL = Object.values(BUILDINGS).reduce((n, b) => n + b.costs.reduce((s, c) => s + c, 0), 0);

// ---- the player ----
/** The army runs a day on the best tier cleared: ten auto-replays and three by hand. */
const FARM_RUNS = arg('--runs', 13);
/** The daily challenge (`daily.ts`): the player clears it this share of days (the greedy player's 69% with the hearts, `npm run daily-rate`; a stronger player later does better, so this is a floor), and a fall comes at about wave 8. A clear pays the waves' crowns and a daily chest (about one bonus star in two), a fall the waves' crowns before it. */
const DAILY_CLEAR = 0.7;
const DAILY_FALL_WAVES = 7;
/** WEEKLY-TRIAL: the share of weeks the greedy player clears all seven waves (`npm run trial-rate`, about 75% over the rosters), and of the
 *  rest the share that reach five. (No week shuts a save out: a week whose rules bar its heroes lends it some.) */
const TRIAL_CLEAR = 0.75;
const TRIAL_FIVE = 0.8;
const WITH_TRIAL = !process.argv.includes('--no-trial');
/** A tower climb a day: floors reached grow from `TOWER_START` with the days, at `TOWER_GROWTH` floors a day, to a ceiling. */
const TOWER_START = 6;
const TOWER_GROWTH = 0.18;
const TOWER_CEIL = 45;
/** The day each army is first cleared on Normal. */
// (ARMY-PACE: the last four armies come later, at the favourite's day for their new recommended levels 45, 58, 65 and 74, and the Golem Forge's Hard a little later, day 118; they were 26, 34, 43, 53 and 112)
const NORMAL_DAY = [1, 4, 8, 13, 19, 38, 68, 83, 103];
/** The day an army's Hard, Elite tier is first cleared ([army index, tier, day]); only the armies a daily player gets to. */
const HARDER: [number, number, number][] = [
  [0, 1, 12], [1, 1, 24], [2, 1, 34], [3, 1, 46], [4, 1, 58], [5, 1, 70], [6, 1, 84], [7, 1, 98], [8, 1, 118],
  [0, 2, 40], [1, 2, 62], [2, 2, 80], [3, 2, 96], [4, 2, 112], [5, 2, 130], [6, 2, 150], [7, 2, 170], [8, 2, 190],
];
/**
 * LONG-ROAD (`docs/notes/long-road-1.md`): the Long Road opens at 15 army stars (three a tier cleared, by the days above), and is walked as
 * far as the measured reach allows on each day: `tools/long-road/reach.mjs` at 16 saves a cell (LONG-ROAD 3: level 40 with no castle
 * stage 59, level 60 and 80 with a half-built castle 109 (level 60's median, 119, read as the noise it is: its range 89 to 119), level 100
 * with every talent and a half-built castle 159), on the days `npm run level-pace` puts those levels (26, 69, 130, 191). Each
 * waystone reached pays once (`passWaystone`). With the road on, the old endless mode's moved stones are not paid (`hiddenStoneShare`); `--no-road`
 * turns the road off, to compare the year (`--road`, the default, says so).
 */
const ROAD_ON = LONG_ROAD.on && !process.argv.includes('--no-road');
if (!ROAD_ON) LONG_ROAD.on = false;
const ROAD_REACH: readonly [number, number][] = [[26, 59], [69, 109], [130, 109], [191, 159], [365, 170]];
/** The army stars the model's player holds on a day. */
const starsOn = (day: number): number => 3 * (NORMAL_DAY.filter((d) => d <= day).length + HARDER.filter(([, , d]) => d <= day).length);
/** The furthest road stage walked by a day (0 before it opens). */
function roadReach(day: number): number {
  const open = Array.from({ length: DAYS }, (_, i) => i + 1).find((d) => starsOn(d) >= ROAD_NEED) ?? Infinity;
  if (day < open) return 0;
  const pts: [number, number][] = [[open, Math.min(45, ROAD_REACH[0][1])], ...ROAD_REACH.filter(([d]) => d > open)];
  for (let i = 1; i < pts.length; i++) if (day <= pts[i][0]) return pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * (day - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0]);
  return pts[pts.length - 1][1];
}

/** A calamity is cleared at this day, then a level higher after each gap of days; one is tried a week. */
const CALAMITY_DAY = 70;
const ASCENSION_GAP = 28;
/** `--awaken`: calamities tried before the first clear (from this day, one a week, beating a map more each fortnight from two), and runs a week once clearing (`--calweek`). Losses keep their bosses' ores. */
const CAL_TRY_DAY = arg('--caltry', 35);
const CAL_WEEK = arg('--calweek', 1);
// `--ores "6,14"`: try other ore costs for awakening I and II without editing the rules.
const oresArg = process.argv[process.argv.indexOf('--ores') + 1];
// `--armyrate 0.5`: the armies' boss-wave chances times this (first clears unchanged).
const ARMY_RATE = arg('--armyrate', 1);
for (const t of [MID_CHANCE, FINAL_CHANCE] as number[][]) t.forEach((c, i) => (t[i] = c * ARMY_RATE));
if (process.argv.includes('--ores') && oresArg) oresArg.split(',').forEach((n, i) => ((AWAKEN_ORES as number[])[i] = Number(n)));
/** Achievements and the codex pay about this many crowns in all over the first 150 days. */
const EXTRA_CROWNS = 900;
/** And the stones they pay beside those crowns: the same share of every achievement's and codex reward's stones as `EXTRA_CROWNS` is of their crowns. `--nobadges 1` leaves them out. */
// (FIRST-HOUR 2: while the old climb and the Calamity are hidden (`hiddenModes.ts`) the model plays neither and counts nothing only they
// give: no spire climb, no Calamity, none of their achievements or quests. `--with-modes 1` plays them as before, to compare.)
const WITH_MODES = !modesHidden() || arg('--with-modes', 0) > 0;
// (FIRST-HOUR 3: with the modes played their stones are the game's own again, and the stones moved while they are hidden go away: the
// flag itself is lifted, so `movedStones` reads 0. `--nomoved 1` keeps the modes hidden and pays no moved stones, to see the gap.)
if (WITH_MODES) setModesHidden(false);
if (arg('--nomoved', 0) > 0) setStonesMoved(false);
// The Legendary clear (the tenth star). The model has no Legendary days, so an army's comes `LEGEND_AFTER` days after its Elite clear (the
// first army's ten stars come at about level 45, day 39 to 45: `docs/notes/army-pace.md`), as the Assault's first conquest did. RELEASE-TRIM:
// its first-clear chest pays what the hold's first fall paid (`legendFirstStones`), and from then on the week's first daily clear brings
// the army's regrouped Warband's chest every second week (`warbandChests`). The Assault's own Conquest chests were in this model from
// FIRST-HOUR 3 until the Assault was withdrawn (with `--noassault`, which is gone with them).
const LEGEND_AFTER = 20;
const BADGES = ACHIEVEMENTS.filter((a) => WITH_MODES || achievementShown(a.id, []));
const BADGE_CROWNS = BADGES.reduce((n, a) => n + a.crowns, 0) + crownsTotal('bestiary') + crownsTotal('heroes');
const BADGE_STONES = BADGES.reduce((n, a) => n + stonesOfAchievement(a), 0) + stonesTotal('bestiary') + stonesTotal('heroes');
/** The stones every one-off quest pays in all (`questPay.ts`); `--noquests 1` leaves quests out. */
const QUEST_STONES = totalQuestStones(QUESTS.filter((q) => WITH_MODES || questShown(q)));
const NO_QUESTS = arg('--noquests', 0) > 0;
/** `--nodrops 1`: the army waves drop no shards or tomes (ARMY-DROPS: the pace before them). */
const NO_DROPS = arg('--nodrops', 0) > 0;
// `--droprate 0.5`: the drops' chances times this (shards and tomes alike), to try other rates without editing the rules.
const DROP_RATE = arg('--droprate', 1);
for (const t of [SHARD_CHANCE, TOME_CHANCE] as Record<string, number>[]) for (const k of Object.keys(t)) t[k] *= DROP_RATE;
/** `--war 1`: the Nemesis War's Spoils (`council.ts`): from the War's opening (the Undead Legion's first Normal clear) the player buys the
 *  week's whole cap of unlock shards, `SHARD_WEEK`, each on the hero nearest joining: the worst case, as if War Trophies never ran short. */
const WAR_SHARDS = arg('--war', 0) > 0;
const EXTRA_STONES = arg('--nobadges', 0) > 0 ? 0 : Math.round((BADGE_STONES * Math.min(1, EXTRA_CROWNS / BADGE_CROWNS)));

interface Report { hall: Record<number, HallBonus>; sets: Record<number, number>; ledger: Record<string, number>; aw: { shards1: number; shards2: number; ore1: number; ore2: number; all1: number; all2: number; n1: Record<number, number>; n2: Record<number, number>; s1: Record<number, number>; s2: Record<number, number>; top5: Record<number, number>; src: { army: number; chest: number; calamity: number; cache: number } }; tomeXp: Record<number, number>; pdays: Record<number, number>; by: Record<number, number>; pullable: number; days: Record<number, number>; at: Record<string, number>; pulls: number; crowns: number; drops: { shards: number; tomes: number } }
const MARKS = [5, 10, 15, 20, 30, 40, 45];
/** The pullable heroes owned (the starter's three count): the 4th is the first after the starter. */
const PULL_MARKS = [4, 5, 6, 10, 15, 20, 30, 35];
const CHECKS = [1, 2, 3, 7, 14, 30, 60, 90, 120, 150, 180, 240, 365];

function simulate(seed: number): Report {
  const m: Meta = newMeta(seed);
  pickStarter(m, 0);
  const at: Record<string, number> = {};
  const days: Record<number, number> = {};
  const pdays: Record<number, number> = {};
  const tomeXp: Record<number, number> = {};
  let spent = 0;
  let income = 0;
  let castleLeft = CASTLE_TOTAL;
  let pulls = 0;
  const drops = { shards: 0, tomes: 0 };
  const hall: Record<number, HallBonus> = {};
  const sets: Record<number, number> = {};
  // (the best army and tier cleared, which the farm replays; and its crowns a run)
  const bestPick = (): { crowns: number; army?: string; tier: number } => {
    let best: { crowns: number; army?: string; tier: number } = { crowns: 0, tier: 0 };
    ARMIES.forEach((a) => {
      for (let t = 0; t < 3; t++) {
        const done = t === 0 ? m.armies[a.id]?.clears : m.armies[a.id]?.hard?.[String(t)]?.clears;
        if (done && replayTotal(a, t) > best.crowns) best = { crowns: replayTotal(a, t), army: a.id, tier: t };
      }
    });
    return best;
  };
  const bestFarm = (): number => bestPick().crowns;
  let asc = -1;
  // (the awakening model: the ores go into the meta by the real rules; the sources are counted for the report)
  const aw = { shards1: Infinity, shards2: Infinity, ore1: Infinity, ore2: Infinity, all1: Infinity, all2: Infinity, n1: {} as Record<number, number>, n2: {} as Record<number, number>, s1: {} as Record<number, number>, s2: {} as Record<number, number>, top5: {} as Record<number, number>, src: { army: 0, chest: 0, calamity: 0, cache: 0 } };
  const held = (): number => Object.values(m.ores ?? {}).reduce((n, x) => n + x, 0);
  const gain = (d: OreDrop) => {
    grantOres(m, [d]);
    aw.src.calamity += d.n;
  };
  const armyGain = (r: { drops: OreDrop[] }) => (aw.src.army += r.drops.reduce((n, d) => n + d.n, 0));
  // (a Rift Cache is opened on the hero with the most shards that still has a step to take)
  const openCaches = () => {
    while (cachesOf(m) > 0) {
      const near = [...m.unlocked].filter((k) => awakenedOf(m, k) < 2 && oreOf(k)).sort((a, b) => (m.shards[b] ?? 0) - (m.shards[a] ?? 0))[0];
      if (!near || !openCache(m, near)) break;
      aw.src.cache += 8;
    }
  };
  // (QUESTS-3: the stones each source paid, by day windows, for the report's ledger)
  const ledger: Record<string, number> = {};
  const note = (src: string, n: number) => void (ledger[src] = (ledger[src] ?? 0) + n);
  const legendDays: [number, number][] = [];
  const clearedWeeks = new Set<number>();
  let pullable = Infinity;
  const by: Record<number, number> = {};
  for (let day = 1; day <= DAYS; day++) {
    // the daily: a clear pays its ten waves and puts a daily chest in the stash; a fall pays the waves before it
    const clears = new Rng(mixSeed(seed, 0xda1c, day)).chance(DAILY_CLEAR);
    let today = dailyCrowns(clears ? DAILY_WAVES : DAILY_FALL_WAVES);
    if (clears) m.stash.push({ army: 'daily', at: 3, tier: 0, seed: dailyChestSeed(m.seed, 20260000 + day), daily: 20260000 + day, bonus: new Rng(mixSeed(seed, 0xda1d, day)).int(0, 2) });
    // (the week's first cleared daily brings the Warbands' chests: as `warbandChests`, on the model's own weeks and Legendary days)
    const wk = Math.floor(day / 7);
    if (clears && !clearedWeeks.has(wk)) {
      clearedWeeks.add(wk);
      for (const [i, d] of legendDays) if (d <= day && (wk + i) % 2 === 0) m.stash.push({ army: ARMIES[i].id, at: FIRST_CLEAR_CHEST[4], tier: 4, seed: mixSeed(m.seed, WARBAND_SALT, i + 1, wk), conquest: true, half: true });
    }
    // (WEEKLY-TRIAL: the week's trial, tried on its first day: each reward tier reached pays once (`TRIAL_TIERS`), at the greedy player's
    // rates, `npm run trial-rate`: three waves always, five 95% of weeks, all seven `TRIAL_CLEAR`. `--no-trial` leaves it out, to read
    // the change.)
    if (WITH_TRIAL && day % 7 === 1) {
      const rng = new Rng(mixSeed(seed, 0x7a1b, day));
      const reach = rng.chance(TRIAL_CLEAR) ? 7 : rng.chance(TRIAL_FIVE) ? 5 : 3;
      const was = m.stones ?? 0;
      for (const t of TRIAL_TIERS) if (reach >= t.waves) (today += t.crowns), (m.stones = (m.stones ?? 0) + (t.stones ?? 0));
      note('Weekly Trial', (m.stones ?? 0) - was);
    }
    // (LONG-ROAD: the waystones the day's walk reaches, each paid once)
    if (ROAD_ON) {
      const was = m.stones ?? 0;
      const reached = Math.floor(roadReach(day) / 10);
      for (let n = (m.longRoad?.paid ?? 0) + 1; n <= reached; n++) {
        // (its crowns go with the day's, which the model counts and spends as one)
        const paid = passWaystone(m, n);
        m.crowns -= paid.reward.crowns;
        today += paid.reward.crowns;
      }
      note('Long Road waystones', (m.stones ?? 0) - was);
    }
    // the armies' first clears and their chests
    ARMIES.forEach((a, i) => {
      if (NORMAL_DAY[i] === day) {
        const rec = (m.armies[a.id] ??= { waves: a.waves.length, best: a.waves.length, won: a.waves.length, clears: 0, stars: {} });
        rec.clears = 1;
        today += firstClearTotal(a, 0);
        m.stash.push({ army: a.id, at: FIRST_CLEAR_CHEST[0], tier: 0, seed: firstClearSeed(m.seed, a, 0), first: true });
        // (FIRST-HOUR 3: the first two armies' first clear gives a new save its fourth and fifth hero)
        grantClearHero(m, a, true);
        armyGain(settleArmyOres(m, a.id, 'final', 0, true, true, mixSeed(seed, 0x0e55, day, i), a.waves.length));
        m.stash.push({ army: a.id, at: 3, tier: 0, seed: chestSeed(m.seed, a, 3) });
        ((m.codex ??= { met: [], kills: {} }).met).push(...armyFoes(a));
      }
    });
    for (const [i, t, d] of HARDER) {
      if (d !== day) continue;
      const a = ARMIES[i];
      const rec = m.armies[a.id]!;
      ((rec.hard ??= {})[String(t)] ??= { won: a.waves.length, clears: 0 }).clears = 1;
      today += firstClearTotal(a, t);
      m.stash.push({ army: a.id, at: FIRST_CLEAR_CHEST[t], tier: t, seed: firstClearSeed(m.seed, a, t), first: true });
      armyGain(settleArmyOres(m, a.id, 'final', t, true, true, mixSeed(seed, 0x0e56, day, i), a.waves.length));
      if (t === 1) m.stash.push({ army: a.id, at: 5, tier: t, seed: chestSeed(m.seed, a, 5) });
    }
    // the Legendary clears (the tenth star): their first-clear chest
    for (const [i, t, d] of HARDER) {
      if (t !== 2 || d + LEGEND_AFTER !== day) continue;
      const a = ARMIES[i];
      legendDays.push([i, day]);
      m.stash.push({ army: a.id, at: FIRST_CLEAR_CHEST[3], tier: 3, seed: firstClearSeed(m.seed, a, 3), first: true });
    }
    // the farm: the best tier cleared, thirteen runs
    today += FARM_RUNS * bestFarm();
    // (the farm's boss waves now and then drop the army's ores)
    const pick = bestPick();
    const farmed = pick.army ? ARMIES.find((a) => a.id === pick.army)! : undefined;
    if (farmed)
      for (let r = 0; r < FARM_RUNS; r++)
        for (const b of bossesOf(farmed)) armyGain(settleArmyOres(m, farmed.id, farmed.waves[b.wave - 1].boss, pick.tier, true, false, mixSeed(seed, 0x0e54, day, r), b.wave));
    // (ARMY-DROPS: every won wave of the farm rolls its rare drop: shards towards a hero, now and then a tome)
    if (farmed && !NO_DROPS)
      for (let r = 0; r < FARM_RUNS; r++)
        farmed.waves.forEach((w, i) => {
          const d = settleArmyDrop(m, true, w.boss, pick.tier, mixSeed(seed, 0xd40a, day, r), i + 1);
          if (d?.drop.shards) drops.shards++;
          if (d?.drop.tome) drops.tomes++;
        });
    // the tower: one climb, its crowns, its chests
    if (WITH_MODES && (m.bestStage >= 1 || m.armies[ARMIES[0].id]?.clears)) {
      const floors = Math.min(TOWER_CEIL, Math.floor(TOWER_START + TOWER_GROWTH * day));
      let crowns = 0;
      for (let f = 1; f <= floors; f++) crowns += stageCrowns(f);
      today += crowns;
      // (QUESTS-3: the spire's stones are only in the chests of a new best; the model's best moves up on the days the climb passes it)
      const dry = floors <= m.tower ? { dry: true } : {};
      m.tower = Math.max(m.tower, floors);
      for (let k = 0; k < Math.floor(floors / 8); k++) m.stash.push({ army: ARMIES[Math.min(ARMIES.length - 1, Math.floor(day / 12))].id, at: 3, tier: 0, seed: mixSeed(seed, 0x70e7, day, k), tower: true, ...dry });
      for (let k = 0; k < Math.floor(floors / 15); k++) m.stash.push({ army: ARMIES[Math.min(ARMIES.length - 1, Math.floor(day / 12))].id, at: 5, tier: 0, seed: mixSeed(seed, 0x70e8, day, k), tower: true, ...dry });
    }
    // the calamity: from CALAMITY_DAY, one a week; each full clear a level higher
    if (WITH_MODES && day >= CALAMITY_DAY && (day - CALAMITY_DAY) % 7 === 0) {
      const level = Math.min(10, asc + 1);
      if (day === CALAMITY_DAY || (day - CALAMITY_DAY) % ASCENSION_GAP === 0) asc = level;
      today += MAP_CROWNS.reduce((n, c) => n + c, 0) * (1 + 0.2 * Math.max(0, asc));
      m.calamity = { best: 6, clears: 1 + Math.floor((day - CALAMITY_DAY) / 7), asc };
      m.stash.push({ army: ARMIES[Math.min(ARMIES.length - 1, Math.floor(day / 12))].id, at: 10, tier: 0, seed: mixSeed(seed, 0xca1c, day), tower: true, half: true });
      // (the finishing reward: crowns, shards, a title; `calReward.ts`)
      const calBefore = m.stones ?? 0;
      payClear(m, mixSeed(seed, 0xca1d, day), asc);
      note('Calamity clear', (m.stones ?? 0) - calBefore);
      // (the ores: six bosses and three mini-bosses of their maps' kinds; the clear's Rift Cache came with payClear)
      const rs = mixSeed(seed, 0x0e51, day);
      for (let map = 1; map <= 6; map++) gain(bossOres(rs, map, asc));
      for (const map of [2, 4, 6]) gain(eliteOres(rs, map, map * 7, asc));
    }
    if (day <= 150) {
      today += EXTRA_CROWNS / 150;
      const badge = Math.floor((EXTRA_STONES * day) / 150) - Math.floor((EXTRA_STONES * (day - 1)) / 150);
      m.stones = (m.stones ?? 0) + badge;
      note('Achievements and codex', badge);
    }
    // (QUESTS-3: the quests, modelled from the pay table: the stones of every one-off quest, spread over the first 240 days as a daily
    // player reaches them, and the four weekly contracts (2 stones each) after the first month; `--noquests 1` leaves them out)
    if (!NO_QUESTS) {
      const q = Math.floor((QUEST_STONES * day) / 240) - Math.floor((QUEST_STONES * (day - 1)) / 240) + (day > 30 && day % 7 === 0 ? 2 : 0);
      m.stones = (m.stones ?? 0) + q;
      note('Quests', q);
    }
    m.crowns += Math.round(today);
    income += Math.round(today);
    // the chests are opened the day they come
    const before = held();
    while (m.stash.length) {
      const c = m.stash[0];
      const was = m.stones ?? 0;
      openChest(m, 0);
      note(c.conquest ? 'Warbands\' chests (with the daily)' : c.daily !== undefined ? 'Daily chest' : c.half ? 'Calamity chest' : c.tower ? 'Spire chests' : c.first && c.tier === 3 ? 'Legendary first clears' : 'Army first-clear and star chests', (m.stones ?? 0) - was);
    }
    aw.src.chest += held() - before;
    for (const k of grantContent(m)) at[k] = at[k] ?? day;
    // (the Nemesis War's Spoils: the week's unlock shards, once the War is open)
    if (WAR_SHARDS && day >= NORMAL_DAY[1] && (day - NORMAL_DAY[1]) % 7 === 0)
      for (let i = 0; i < SHARD_WEEK; i++) {
        const k = closest(m);
        if (k) giveShards(m, k, 1);
      }
    // the castle first, then the pulls
    const toCastle = Math.min(castleLeft, Math.floor(m.crowns * CASTLE_SHARE));
    castleLeft -= toCastle;
    m.crowns -= toCastle;
    const budget = Math.floor(m.crowns * PULL_SHARE);
    let left = budget;
    // the chest shop: the dearest chest the budget reaches, again and again; every stone is then used (ten at a time, then singles)
    for (;;) {
      const c = [...SHOP].reverse().find((x) => shopPrice(m, x.kind) <= left && stockLeft(m, x.kind, 20260000 + day) > 0);
      const was = m.stones ?? 0;
      if (NO_SHOP || !c || !buyChest(m, c.kind, 20260000 + day)) break;
      note('Chest shop', (m.stones ?? 0) - was);
      left -= shopPrice(m, c.kind);
    }
    // (HALL-OF-HEROES: every trait set the save has completed is claimed, once; its stones go to the pulls with the rest, its crowns wait)
    {
      const was = m.stones ?? 0;
      claimSets(m);
      if ((m.stones ?? 0) > was) note('Trait sets (Hall of Heroes)', (m.stones ?? 0) - was);
    }
    while (stonesOf(m) > 0) {
      const n = stonesOf(m) >= 10 ? 10 : 1;
      pulls += useStones(m, n)!.length;
    }
    for (const k of grantContent(m)) at[k] = at[k] ?? day;
    // (awakening: shards alone, then greedily with the ores, the most-sharded hero first)
    const byShards = [...m.unlocked].sort((a, b) => (m.shards[b] ?? 0) - (m.shards[a] ?? 0));
    if ((m.shards[byShards[0]] ?? 0) >= AWAKEN_SHARDS[0]) aw.shards1 = Math.min(aw.shards1, day);
    if ((m.shards[byShards[0]] ?? 0) >= AWAKEN_SHARDS[1]) aw.shards2 = Math.min(aw.shards2, day);
    openCaches();
    for (const k of byShards) {
      // (the ranks the shards earned are taken first: an awakening needs the top rank taken)
      while (canRankUp(m, k)) rankUp(m, k);
      while (awaken(m, k)) {
        if (awakenedOf(m, k) === 1) aw.ore1 = Math.min(aw.ore1, day);
        if (awakenedOf(m, k) === 2) aw.ore2 = Math.min(aw.ore2, day);
      }
    }
    const owned = m.unlocked.filter((k) => oreOf(k));
    if (owned.length >= ALL_HEROES.length && owned.every((k) => awakenedOf(m, k) >= 1)) aw.all1 = Math.min(aw.all1, day);
    if (owned.length >= ALL_HEROES.length && owned.every((k) => awakenedOf(m, k) >= 2)) aw.all2 = Math.min(aw.all2, day);
    if (CHECKS.includes(day)) {
      aw.s1[day] = m.unlocked.filter((k) => (m.shards[k] ?? 0) >= AWAKEN_SHARDS[0]).length;
      aw.s2[day] = m.unlocked.filter((k) => (m.shards[k] ?? 0) >= AWAKEN_SHARDS[1]).length;
      aw.n1[day] = m.unlocked.filter((k) => awakenedOf(m, k) >= 1).length;
      aw.n2[day] = m.unlocked.filter((k) => awakenedOf(m, k) >= 2).length;
      // (ASSAULT-DEV: the whole rank, awakenings in it, of the five best-ranked heroes owned: a party's rank on that day, `--ranks`)
      aw.top5[day] = [...m.unlocked].map((k) => heroRank(m, k)).sort((a, b) => b - a).slice(0, 5).reduce((n, r) => n + r, 0) / 5;
      // (HALL-OF-HEROES: the Hall's bonus on the day, `--hall`)
      hall[day] = hallBonus(m);
      sets[day] = m.hallSets?.length ?? 0;
    }
    // (the tries before the first clear: the bosses beaten pay their ores; and extra clears a week with `--calweek`)
    if (day >= CAL_TRY_DAY && day < CALAMITY_DAY && (day - CAL_TRY_DAY) % 7 === 0) {
      const beaten = Math.min(5, 2 + Math.floor((day - CAL_TRY_DAY) / 14));
      for (let map = 1; map <= beaten; map++) gain(bossOres(mixSeed(seed, 0x0e52, day), map, 0));
      gain(eliteOres(mixSeed(seed, 0x0e52, day), 2, 14, 0));
    }
    if (day >= CALAMITY_DAY && [3, 5, 1, 2, 4, 6].slice(0, CAL_WEEK - 1).includes((day - CALAMITY_DAY) % 7)) {
      const rs = mixSeed(seed, 0x0e53, day);
      for (let map = 1; map <= 6; map++) gain(bossOres(rs, map, Math.max(0, asc)));
      for (const map of [2, 4, 6]) gain(eliteOres(rs, map, map * 7, Math.max(0, asc)));
      m.caches = cachesOf(m) + 1;
    }
    if (CHECKS.includes(day)) by[day] = m.unlocked.length;
    // (the XP tomes are kept, not read: what they would give in all, for `npm run level-pace -- --tomes`)
    if (CHECKS.includes(day)) tomeXp[day] = TOME_SIZES.reduce((n, size) => n + tomesOf(m, size) * TOMES[size].xp, 0);
    if (pullable === Infinity && PULL_HEROES.every((k) => m.unlocked.includes(k))) pullable = day;
    const ownedPull = PULL_HEROES.filter((k) => m.unlocked.includes(k)).length;
    for (const n of PULL_MARKS) if (pdays[n] === undefined && ownedPull >= n) pdays[n] = day;
    for (const n of MARKS) if (days[n] === undefined && m.unlocked.length >= n) days[n] = day;
    spent += 0;
  }
  void spent;
  return { ledger, aw, tomeXp, pdays, by, pullable, days, at, pulls, crowns: income, drops, hall, sets };
}

// (HALL-OF-HEROES: `--nohall 1` plays the save without the Hall: no trait sets claimed, for the stones before)
if (arg('--nohall', 0) > 0) HALL.on = false;
const reports = Array.from({ length: SEEDS }, (_, i) => simulate(i * 7919 + 13));
const mean = (xs: number[]) => xs.reduce((n, x) => n + x, 0) / xs.length;
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
console.log(`Unlock pace for a daily player (${SEEDS} seeds, ${DAYS} days; ${Math.round(PULL_SHARE * 100)}% of crowns to pulls after the castle; ${WITH_MODES ? FOE_ENTRIES.length : shownEntries().length} bestiary entries, ${BADGES.length} achievements${WITH_MODES ? '' : '; the hidden modes not played'}; the Long Road ${ROAD_ON ? 'walked (its waystones paid, the Last Stand\'s moved stones not)' : 'off (`--no-road`)'})`);
console.log(`Crowns earned: ${Math.round(mean(reports.map((r) => r.crowns)))} in ${DAYS} days; stones used: ${Math.round(mean(reports.map((r) => r.pulls)))} (${EXTRA_STONES} of them from achievements and the codex's milestones)`);
console.log(`Army drops in ${DAYS} days (mean): ${Math.round(mean(reports.map((r) => r.drops.shards)))} shard drops, ${Math.round(mean(reports.map((r) => r.drops.tomes)))} tomes${NO_DROPS ? ' (--nodrops: none)' : ''}`);
console.log('\nstones by source, a year (mean per save)');
const srcs = [...new Set(reports.flatMap((r) => Object.keys(r.ledger)))];
const total = srcs.reduce((n, k) => n + mean(reports.map((r) => r.ledger[k] ?? 0)), 0);
for (const k of srcs) console.log(`${k.padEnd(36)} ${String(Math.round(mean(reports.map((r) => r.ledger[k] ?? 0)))).padStart(6)}  ${Math.round((mean(reports.map((r) => r.ledger[k] ?? 0)) / total) * 100)}%`);
console.log(`${'All'.padEnd(36)} ${String(Math.round(total)).padStart(6)}`);
console.log('\nheroes  day reached (median, earliest, latest)');
for (const n of MARKS) {
  const ds = reports.map((r) => r.days[n] ?? Infinity);
  const fmt = (x: number) => (Number.isFinite(x) ? String(x) : `>${DAYS}`);
  console.log(`${String(n).padStart(6)}  ${fmt(med(ds)).padStart(5)}  (${fmt(Math.min(...ds))} to ${fmt(Math.max(...ds))})`);
}
console.log('\npullable heroes owned  day reached (median, earliest, latest)');
for (const n of PULL_MARKS) {
  const ds = reports.map((r) => r.pdays[n] ?? Infinity);
  const fmt = (x: number) => (Number.isFinite(x) ? String(x) : `>${DAYS}`);
  console.log(`${String(n).padStart(8)}  ${fmt(med(ds)).padStart(5)}  (${fmt(Math.min(...ds))} to ${fmt(Math.max(...ds))})`);
}
console.log('\nday   heroes owned (median)');
for (const d of CHECKS) console.log(`${String(d).padStart(3)}   ${med(reports.map((r) => r.by[d] ?? 0))}`);
console.log(`\nevery pullable hero (${PULL_HEROES.length}) owned by day ${med(reports.map((r) => r.pullable))}`);
console.log('\ncontent hero          day it joins (median)');
for (const c of CONTENT_HEROES) {
  const ds = reports.map((r) => r.at[c.kind] ?? Infinity);
  console.log(`${c.kind.padEnd(20)}  ${Number.isFinite(med(ds)) ? med(ds) : `>${DAYS}`}`);
}
console.log('\nowned (pullable)  shards to unlock the next  odds that a pull is a new hero shard (nothing begun)');
for (const n of [3, 4, 5, 6, 8, 10, 14, 18, 22, 26, 30, 34]) console.log(`${String(n).padStart(8)}  ${String(unlockNeed(n)).padStart(8)}  ${(((PULL_HEROES.length - n) / PULL_HEROES.length) * 100).toFixed(1).padStart(8)}%`);
console.log('\nday   XP tomes collected, as XP (median; `npm run level-pace -- --tomes "<day>:<xp>,..."` reads this line)');
for (const d of CHECKS) if (d <= DAYS) console.log(`${String(d).padStart(3)}   ${med(reports.map((r) => r.tomeXp[d] ?? 0))}`);
console.log(`--tomes "${CHECKS.filter((d) => d <= DAYS).map((d) => `${d}:${med(reports.map((r) => r.tomeXp[d] ?? 0))}`).join(',')}"`);
void ALL_HEROES;

if (process.argv.includes('--awaken')) {
  const fmt = (x: number) => (Number.isFinite(x) ? String(x) : `>${DAYS}`);
  const first = (f: (r: Report) => number) => fmt(med(reports.map(f)));
  console.log('\nawakening (median day)               shards only (today)   with the ores');
  console.log(`first hero ready for awakening I     ${first((r) => r.aw.shards1).padStart(8)}             ${first((r) => r.aw.ore1).padStart(8)}`);
  console.log(`first hero ready for awakening II    ${first((r) => r.aw.shards2).padStart(8)}             ${first((r) => r.aw.ore2).padStart(8)}`);
  console.log('\nday   heroes with the shards for I / II   awakened I / II with the ores (median)');
  for (const d of CHECKS) if (d <= DAYS) console.log(`${String(d).padStart(3)}   ${String(med(reports.map((r) => r.aw.s1[d] ?? 0))).padStart(8)} / ${String(med(reports.map((r) => r.aw.s2[d] ?? 0))).padEnd(8)}                ${String(med(reports.map((r) => r.aw.n1[d] ?? 0))).padStart(4)} / ${med(reports.map((r) => r.aw.n2[d] ?? 0))}`);
  console.log(`every hero awakened I / II         ${first((r) => r.aw.all1).padStart(8)} / ${first((r) => r.aw.all2)}  (all ${ALL_HEROES.length} owned)`);
  const src = (k: 'army' | 'chest' | 'calamity' | 'cache') => Math.round(mean(reports.map((r) => r.aw.src[k])));
  console.log(`ores earned in ${DAYS} days (mean): armies ${src('army')}, chests ${src('chest')}, the Calamity's bosses and mini-bosses ${src('calamity')}, Rift Caches ${src('cache')}`);
}

// (ASSAULT-DEV, `docs/notes/assault-dev.md`: the party's rank by day, the mean of the five best-ranked heroes' whole ranks (0 to 4 taken, 5
//  and 6 awakened), for the developer's Assault trial's force (`src/sim/assault/devTrial.ts`))
if (process.argv.includes('--ranks')) {
  console.log('\nday   the five best-ranked heroes\' mean rank (median of the seeds; ranks 5 and 6 are awakened)');
  for (const d of CHECKS) if (d <= DAYS) console.log(`${String(d).padStart(3)}   ${med(reports.map((r) => r.aw.top5[d] ?? 0)).toFixed(1)}`);
}

// (HALL-OF-HEROES, `docs/notes/hall-of-heroes.md`: the Hall's bonus by day, the median of the seeds, and the trait sets claimed; `--hall`)
if (process.argv.includes('--hall')) {
  console.log('\nday   the Hall (median: HP, ATK, crit, skill charge)   trait sets claimed (median)');
  for (const d of CHECKS) if (d <= DAYS) {
    const at = (s: (typeof HALL_STATS)[number]) => `${(med(reports.map((r) => r.hall[d]?.[s] ?? 0)) * 100).toFixed(1)}%`;
    console.log(`${String(d).padStart(3)}   ${HALL_STATS.map(at).join(' / ').padEnd(40)} ${String(med(reports.map((r) => r.sets[d] ?? 0))).padStart(4)}`);
  }
}
