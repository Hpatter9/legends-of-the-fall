// FIX-LATE-GAME (docs/notes/fix-late-game-saves.md): saves a month or a year old, and one with everything done, for the walk of every
// page (`walk.mjs`) and for `test/fix-late-game-saves.test.ts`. Nobody had looked at one before.
//
// Two builders, both pure (no clock, no DOM; every date is counted back from `TODAY`):
//
//   ladder(day)   a daily player's save after `day` days, played forward by the year model's own numbers (`tools/unlockPace.ts`: the days
//                 each army and tier is first cleared, thirteen farm runs a day, the daily, the chest shop, the Long Road's reach), through
//                 the game's own rules (`buyChest`, `useStones`, `openChest`, `rankUp`, `awaken`, `upgrade`, `learn`, `handIn`...).
//   maxed(crowns) everything done: every army star, hero, rank, awakening, talent, quest, relic, Eidolon, achievement, set and building,
//                 the king at the cap, the Long Road laps past its last written waystone.
//
// Every save is then written out and read back by the game's own `loadMeta` (`legal`), so what the page is given is what a real save of
// that shape loads as. What had to be set by hand, because only a fight writes it, is marked "(by hand)" below and listed in the note.

import { ARMIES, armyFoes, firstClearTotal, replayTotal, totalStars, type ArmyRecord } from '../../src/sim/armies';
import { chestSeed, FIRST_CLEAR_CHEST, grantChests, grantFirstClear, openChest } from '../../src/sim/armyStars';
import { TIERS } from '../../src/sim/tiers';
import { grantContent } from '../../src/sim/contentHeroes';
import { loadMeta, newMeta, pickStarter, stonesOf, useStones, type Meta } from '../../src/sim/meta';
import { buyChest, SHOP, shopPrice, stockLeft } from '../../src/sim/chestShop';
import { ALL_HEROES } from '../../src/sim/units';
import { ORES, oreOf, grantOres, cachesOf, openCache } from '../../src/sim/awakenMats';
import { awaken, awakenedOf } from '../../src/sim/awaken';
import { canRankUp, rankUp } from '../../src/sim/rankUp';
import { mixSeed, Rng } from '../../src/sim/rng';
import { giveShards } from '../../src/sim/unlock';
import { dailyChestSeed, dailyCrowns, DAILY_WAVES } from '../../src/sim/daily';
import { GATE_BUILDING_IDS, settleWorks, siteNextCost, startSite, type SiteId } from '../../src/sim/castle';
import { MAP_SITES } from '../../src/sim/keepMap';
import { settleKeep } from '../../src/sim/keepMap';
import { allMilestones, claimCodex, FOE_ENTRIES } from '../../src/sim/codex';
import { passWaystone, ROAD_NEED, STRETCH, lapLength } from '../../src/sim/road';
import { grantClearHero } from '../../src/sim/clearHero';
import { claimSets } from '../../src/sim/hall';
import { ACHIEVEMENTS, claimAchievement, shownAchievements } from '../../src/sim/achievements';
import { MAX_LEVEL, xpFor } from '../../src/sim/levels';
import { TREES, buyPoint, learn as learnTalent } from '../../src/sim/talents';
import { gainKingXp, KING_AT, KING_CAP, kingLevel } from '../../src/sim/king';
import { chooseKing, KING_MILESTONES, winKing } from '../../src/sim/kingsOwned';
import { SCHOOLS, SCHOOL_IDS } from '../../src/sim/schools';
import { enhance, KEYS, learn, PASSIVES, passiveUp, rankUp as spellRankUp, slotSpell, takeKey, treeOf } from '../../src/sim/kingTree';
import { choosePassive, passiveBlock } from '../../src/sim/spellPassives';
import { activeDef, handIn, needOf, objectivesOf, readQuest } from '../../src/sim/quests';
import { openBoard } from '../../src/sim/questBoard';
import { addShards, grantUnique, reliquaryOf, setRelic } from '../../src/sim/keptCollection';
import { KEPT, KEPT_IDS } from '../../src/sim/keptRelics';
import { unlockAllEidolons } from '../../src/sim/devGrant';
import { BOSS_IDS } from '../../src/sim/foes';
import { SCENES } from '../../src/sim/sceneScripts';
import { TUTORIALS } from '../../src/tutorialRules';
import { grantTomes } from '../../src/sim/tomes';
import { ROAD_BOON_IDS } from '../../src/sim/roadBoons';
import { buyWare, markSeen, stockOf } from '../../src/sim/stall';
import { COMBOS } from '../../src/sim/combos';

/** The day every save is "today" on (the walk fixes the page's clock to it): a date, yyyymmdd. */
export const TODAY = 20261221;
const DAY_MS = 86_400_000;
const todayMs = Date.UTC(2026, 11, 21, 12);
/** The date `ago` days before today. */
export const dateAgo = (ago: number): number => {
  const d = new Date(todayMs - ago * DAY_MS);
  return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
};

/** The ladder's days. */
export const DAYS = [3, 7, 14, 30, 60, 120, 365] as const;

// ---- the year model's player (`tools/unlockPace.ts`: the same numbers, so the ladder is the save that model describes) ----
const FARM_RUNS = 13;
const DAILY_CLEAR = 0.7;
const DAILY_FALL_WAVES = 7;
const NORMAL_DAY = [1, 4, 8, 13, 19, 38, 68, 83, 103];
const HARDER: [number, number, number][] = [
  [0, 1, 12], [1, 1, 24], [2, 1, 34], [3, 1, 46], [4, 1, 58], [5, 1, 70], [6, 1, 84], [7, 1, 98], [8, 1, 118],
  [0, 2, 40], [1, 2, 62], [2, 2, 80], [3, 2, 96], [4, 2, 112], [5, 2, 130], [6, 2, 150], [7, 2, 170], [8, 2, 190],
];
const LEGEND_AFTER = 20;
const ROAD_REACH: readonly [number, number][] = [[26, 59], [69, 109], [130, 109], [191, 159], [365, 170]];
/** The level of the party's best five by a day (`npm run level-pace`: 40 at day 26, 60 at 69, 80 at 130, 100 at 191). */
const LEVEL_AT: readonly [number, number][] = [[0, 1], [3, 9], [7, 16], [14, 27], [26, 40], [69, 60], [130, 80], [191, 100]];
const lerp = (pts: readonly [number, number][], x: number): number => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * (x - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0]);
  return pts[pts.length - 1][1];
};

/** A tier of an army cleared with its three stars (one for Legendary and Mythic), through the game's own first-clear and chest rules. */
function clearTier(m: Meta, armyIndex: number, tier: number): ArmyRecord {
  const a = ARMIES[armyIndex];
  const rec = (m.armies[a.id] ??= { waves: a.waves.length, best: a.waves.length, won: a.waves.length, clears: 0, stars: {} });
  // (by hand: the record a won run leaves. `settleArmyRun` writes these from a Run; the stars are the tier's whole mask)
  if (tier === 0) rec.clears = Math.max(1, rec.clears);
  else ((rec.hard ??= {})[String(tier)] ??= { won: a.waves.length, clears: 0 }).clears ||= 1;
  (rec.met ??= {})[String(tier)] = (1 << TIERS[tier].stars) - 1;
  grantFirstClear(m, a, rec, tier);
  grantChests(m, a, rec, tier);
  if (!m.armySeen.includes(a.id)) m.armySeen.push(a.id);
  for (const d of armyFoes(a)) if (!m.codex!.met.includes(d)) m.codex!.met.push(d);
  for (const w of a.waves) if (w.boss && BOSS_IDS.includes(w.boss as string) && !m.bosses.includes(w.boss as string)) m.bosses.push(w.boss as string);
  return rec;
}

/** Every site the builders can raise (the Smithy is gone). */
const SITES: readonly SiteId[] = [...new Set<SiteId>([...MAP_SITES, ...GATE_BUILDING_IDS])];
/** A site's next level paid for and built, the builders' time passed. */
function build(m: Meta, id: SiteId, now: number): boolean {
  if (!startSite(m, id, now)) return false;
  settleWorks(m, now + 30 * DAY_MS);
  settleKeep(m);
  return true;
}

/** Every quest paper on the board read, and up to `most` of them finished and handed in (by hand: a paper's counts, which only fights write). */
function doQuests(m: Meta, date: number, most: number, now: number): number {
  openBoard(m, date, undefined, now);
  let done = 0;
  for (const a of [...(m.quests?.active ?? [])]) {
    readQuest(m, a.id, date);
    if (done >= most) continue;
    const q = activeDef(a);
    if (!q) continue;
    const objs = objectivesOf(q);
    a.progress = needOf(q, 0);
    if (objs.length > 1) a.more = objs.slice(1).map((_, i) => needOf(q, i + 1));
    if (handIn(m, a.id, date, now)) done++;
  }
  return done;
}

/** The king's tree filled as far as its points go: every spell learnt, ranked, enhanced, the passives and a key, the slots set. */
function fillTree(m: Meta, school: string): void {
  const s = SCHOOLS[school as keyof typeof SCHOOLS];
  for (const sp of s.spells) learn(m, school, sp);
  for (let again = true; again; ) {
    again = false;
    for (const sp of s.spells) if (spellRankUp(m, school, sp)) again = true;
  }
  for (const sp of s.spells) enhance(m, school, sp);
  for (const p of PASSIVES[s.id] ?? []) while (passiveUp(m, school, p.id));
  const key = KEYS[s.id]?.[0];
  if (key) takeKey(m, school, key.id);
  const t = treeOf(m, school);
  const learnt = s.spells.filter((sp) => t.nodes[sp]);
  learnt.slice(0, 3).forEach((sp, i) => slotSpell(m, school, sp, i));
  // (each spell's best passive its level and casts allow)
  for (const sp of learnt) for (const n of [3, 2, 1] as const) if (!passiveBlock(m, sp, n) && choosePassive(m, school, sp, n)) break;
}

/** What every built save shares: the tutorials read, the scenes seen, nothing waiting to be told. */
function seenAll(m: Meta): void {
  m.tutorials = TUTORIALS.map((t) => t.id);
  m.scenes = Object.keys(SCENES);
  m.featuresTold = ['autoMerge', 'autoRunes', 'autoPlace'];
  m.firstSteps = { done: [], ran: true, off: true };
  m.heroesSeen = [...m.unlocked];
  m.slotsTold = 4;
  m.fastTold = true;
  m.runsBegun = 99;
  // (every relic's unlock and rank-up shown, as it would have been when it came)
  if (m.reliquary) m.reliquary.seen = { ...m.reliquary.ranks };
}

/** The save written out and read back by the game's own load: what a real save of this shape is on the page. */
export function legal(m: Meta): Meta {
  const raw = JSON.stringify(m);
  const out = loadMeta(1, { getItem: (k) => (k === 'legends.meta' ? raw : null) }, () => {
    throw new Error('the built save does not load');
  });
  return out;
}

/** A daily player's save after `day` days. */
export function ladder(day: number, seed = 7): Meta {
  const m = newMeta(seed);
  pickStarter(m, 0);
  chooseKing(m, 'iron_stag');
  m.codex = { met: [], kills: {} };
  const legendDays: [number, number][] = [];
  const clearedWeeks = new Set<number>();
  const starsOn = (d: number): number => 3 * (NORMAL_DAY.filter((x) => x <= d).length + HARDER.filter(([, , x]) => x <= d).length);
  const open = Array.from({ length: 400 }, (_, i) => i + 1).find((d) => starsOn(d) >= ROAD_NEED) ?? Infinity;
  const roadReach = (d: number): number => (d < open ? 0 : lerp([[open, Math.min(45, ROAD_REACH[0][1])], ...ROAD_REACH.filter(([x]) => x > open)], d));
  for (let d = 1; d <= day; d++) {
    const date = dateAgo(day - d);
    const now = todayMs - (day - d) * DAY_MS;
    // the daily
    const clears = new Rng(mixSeed(seed, 0xda1c, d)).chance(DAILY_CLEAR);
    const stars = new Rng(mixSeed(seed, 0xda1d, d)).int(0, 2);
    m.crowns += dailyCrowns(clears ? DAILY_WAVES : DAILY_FALL_WAVES);
    // (by hand: the daily's record, which the page writes as the run ends)
    m.daily[String(date)] = { best: (clears ? DAILY_WAVES : DAILY_FALL_WAVES) * 100 + stars * 10, plays: 1, wave: clears ? DAILY_WAVES : DAILY_FALL_WAVES + 1, over: true, ...(clears ? { cleared: true, stars } : {}) };
    if (clears) {
      m.stash.push({ army: 'daily', at: 3, tier: 0, seed: dailyChestSeed(m.seed, date), daily: date, bonus: stars });
      gainKingXp(m, 50);
    }
    const wk = Math.floor(d / 7);
    if (clears && !clearedWeeks.has(wk)) {
      clearedWeeks.add(wk);
      for (const [i, ld] of legendDays) if (ld <= d && (wk + i) % 2 === 0) m.stash.push({ army: ARMIES[i].id, at: FIRST_CLEAR_CHEST[4], tier: 4, seed: mixSeed(m.seed, 0x3a7b, i + 1, wk), conquest: true, half: true });
    }
    // the Long Road's waystones
    const reached = Math.floor(roadReach(d) / STRETCH);
    for (let n = (m.longRoad?.paid ?? 0) + 1; n <= reached; n++) passWaystone(m, n);
    if (m.longRoad) {
      m.longRoad.best = Math.max(m.longRoad.best, Math.floor(roadReach(d)));
      m.longRoad.told = true;
      m.longRoad.filmed = true;
    }
    // the armies' first clears
    ARMIES.forEach((a, i) => {
      if (NORMAL_DAY[i] !== d) return;
      const first = !m.armies[a.id]?.first;
      clearTier(m, i, 0);
      m.crowns += firstClearTotal(a, 0);
      grantClearHero(m, a, first);
      gainKingXp(m, 100);
    });
    for (const [i, t, hd] of HARDER) {
      if (hd === d) {
        clearTier(m, i, t);
        m.crowns += firstClearTotal(ARMIES[i], t);
        gainKingXp(m, 150);
      }
      if (t === 2 && hd + LEGEND_AFTER === d) {
        clearTier(m, i, 3);
        legendDays.push([i, d]);
      }
    }
    // the farm: the best tier cleared, thirteen runs (ten of them auto-replays)
    let best = { crowns: 0, i: -1, tier: 0 };
    ARMIES.forEach((a, i) => {
      for (let t = 0; t < 3; t++) {
        const done = t === 0 ? m.armies[a.id]?.clears : m.armies[a.id]?.hard?.[String(t)]?.clears;
        if (done && replayTotal(a, t) > best.crowns) best = { crowns: replayTotal(a, t), i, tier: t };
      }
    });
    m.crowns += FARM_RUNS * best.crowns;
    if (best.i >= 0) {
      const a = ARMIES[best.i];
      const rec = m.armies[a.id]!;
      if (best.tier === 0) rec.clears += FARM_RUNS;
      else rec.hard![String(best.tier)].clears += FARM_RUNS;
      // (the king's XP for those waves: three by hand with casts, ten auto at a third)
      const tier = [1, 1.5, 2][best.tier];
      const waves = a.waves.length;
      gainKingXp(m, Math.round((3 * (waves * (4 * tier + 4) + 2 * 16 * tier) + 10 * (waves * 4 * tier + 2 * 16 * tier) / 3)));
      // (by hand: the codex's kills, which fights count)
      for (const def of armyFoes(a)) m.codex!.kills[def] = (m.codex!.kills[def] ?? 0) + FARM_RUNS * 4;
    }
    // the chests opened the day they come
    while (m.stash.length) openChest(m, 0);
    while (cachesOf(m) > 0) {
      const near = [...m.unlocked].filter((k) => awakenedOf(m, k) < 2 && oreOf(k)).sort((x, y) => (m.shards[y] ?? 0) - (m.shards[x] ?? 0))[0];
      if (!near || !openCache(m, near)) break;
    }
    grantContent(m);
    // two quest papers a day
    doQuests(m, date, 2, now);
    // the castle first (a third of the purse on the cheapest next level), then the chest shop and the ravens
    let purse = Math.floor(m.crowns * 0.3);
    for (;;) {
      const next = SITES.map((id) => ({ id, cost: siteNextCost(m.castle, id, m.chapel) })).filter((x) => x.cost !== null && x.cost <= purse).sort((x, y) => x.cost! - y.cost!)[0];
      if (!next || !build(m, next.id, now)) break;
      purse -= next.cost!;
    }
    settleKeep(m);
    // a tenth of the purse at Hester's stall, the cheapest wares first
    let stall = Math.floor(m.crowns * 0.1);
    const stock = stockOf(m, date);
    for (const ware of [...stock.tomes, ...stock.relics, ...stock.books].sort((x, y) => x.price - y.price)) {
      if (ware.price > stall || !buyWare(m, ware.key, date)) continue;
      stall -= ware.price;
    }
    markSeen(m, date);
    // (today's crowns and ravens are still in the purse: the save is opened before the day's shopping)
    let left = d === day ? 0 : Math.floor(m.crowns * 0.9);
    for (;;) {
      const c = [...SHOP].reverse().find((x) => shopPrice(m, x.kind) <= left && stockLeft(m, x.kind, date) > 0);
      if (!c) break;
      const price = shopPrice(m, c.kind);
      if (!buyChest(m, c.kind, date)) break;
      left -= price;
    }
    claimSets(m);
    while (d < day && stonesOf(m) > 0) useStones(m, stonesOf(m) >= 10 ? 10 : 1);
    grantContent(m);
    for (const k of m.unlocked) {
      while (canRankUp(m, k)) rankUp(m, k);
      while (awaken(m, k));
    }
    // (by hand: the heroes' XP, which fights pay: the party at the model's level for the day, the bench two thirds of it)
    const level = Math.round(lerp(LEVEL_AT, d));
    m.party = m.unlocked.slice(0, 5);
    for (const k of m.unlocked) m.xp[k] = Math.max(m.xp[k] ?? 0, xpFor(m.party.includes(k) ? level : Math.max(1, Math.round(level * 0.66))));
    // the party's talents, as far as their points go
    for (const k of m.party) {
      while (buyPoint(m, k));
      for (let again = true; again; ) {
        again = false;
        for (const n of TREES[k]?.nodes ?? []) if (learnTalent(m, k, n.id)) again = true;
      }
    }
    // the king's tree, and the codex's and achievements' rewards as they come
    for (const sp of SCHOOLS.iron_stag.spells) {
      const k = (m.king!.casts ??= {});
      // (by hand: the casts, counted as waves settle; three a spell a day)
      if (treeOf(m, 'iron_stag').nodes[sp]) k[sp] = (k[sp] ?? 0) + 3;
    }
    fillTree(m, 'iron_stag');
    for (const ms of allMilestones()) claimCodex(m, ms.id);
    // (by hand: the achievements earned, which a fight's end checks: a share of them by day 150, in the list's order)
    const share = Math.min(1, d / 150) * 0.6;
    for (const a of shownAchievements(m).slice(0, Math.floor(ACHIEVEMENTS.length * share))) {
      if (!m.achievements.includes(a.id)) m.achievements.push(a.id);
      claimAchievement(m, a.id);
    }
  }
  m.king!.told = kingLevel(m);
  m.king!.shown = Object.keys(treeOf(m, 'iron_stag').nodes);
  seenAll(m);
  return legal(m);
}

/** Everything done. `crowns` and `stones`: what the purse holds at the end (try the absurd too). */
export function maxed(crowns = 250_000, stones = 400, seed = 7): Meta {
  const m = newMeta(seed);
  pickStarter(m, 0);
  chooseKing(m, 'iron_stag');
  m.codex = { met: [], kills: {} };
  m.crowns = 50_000_000;
  // every army, every tier, every star
  ARMIES.forEach((a, i) => {
    for (let t = 0; t < TIERS.length; t++) {
      const first = !m.armies[a.id]?.first;
      const rec = clearTier(m, i, t);
      if (t === 0) rec.clears = 400;
      else rec.hard![String(t)].clears = 120;
      grantClearHero(m, a, first);
    }
  });
  // the Long Road: three laps and more, far past the last written waystone
  const laps = lapLength() * STRETCH * 3 + 37;
  for (let n = 1; n <= Math.floor(laps / STRETCH); n++) passWaystone(m, n);
  Object.assign(m.longRoad!, { best: laps, told: true, filmed: true, boons: [...ROAD_BOON_IDS] });
  // every hero: collected by shards, the earned ones by their milestones, then the shards for every rank and both awakenings
  for (let i = 0; i < 40; i++) for (const k of ALL_HEROES) if (!m.unlocked.includes(k)) giveShards(m, k, 10);
  grantContent(m);
  // (by hand: a hero only its quest or a milestone the built save cannot reach gives)
  for (const k of ALL_HEROES) if (!m.unlocked.includes(k)) m.unlocked.push(k);
  grantOres(m, Object.keys(ORES).map((trait) => ({ trait, n: 2000 })));
  for (const k of m.unlocked) {
    m.xp[k] = xpFor(MAX_LEVEL);
    for (let i = 0; i < 80; i++) {
      giveShards(m, k, 5);
      while (canRankUp(m, k)) rankUp(m, k);
      while (awaken(m, k));
    }
    while (buyPoint(m, k));
    for (let again = true; again; ) {
      again = false;
      for (const n of TREES[k]?.nodes ?? []) if (learnTalent(m, k, n.id)) again = true;
    }
  }
  m.party = m.unlocked.slice(0, 5);
  // the castle
  for (let again = true; again; ) {
    again = false;
    for (const id of SITES) if (build(m, id, todayMs - 30 * DAY_MS)) again = true;
  }
  settleKeep(m);
  // the king: the cap, every king, every tree as far as the points go, every spell cast a thousand times (by hand: the casts)
  gainKingXp(m, KING_AT[KING_CAP]);
  for (const id of Object.keys(KING_MILESTONES)) winKing(m, id);
  for (const id of SCHOOL_IDS) winKing(m, id);
  const casts = (m.king!.casts ??= {});
  for (const id of SCHOOL_IDS) for (const sp of SCHOOLS[id].spells) casts[sp] = 1000;
  for (const id of m.king!.owned ?? []) fillTree(m, id);
  m.king!.told = KING_CAP;
  m.king!.shown = Object.keys(casts);
  // the kept relics: every one at its top rank, the Uniques whole
  reliquaryOf(m);
  for (const id of KEPT_IDS) {
    if (KEPT[id].rarity === 'unique') grantUnique(m, id);
    else addShards(m, id, 100000);
  }
  KEPT_IDS.filter((id) => KEPT[id].rarity !== 'unique').slice(-3).forEach((id, i) => setRelic(m, i, id));
  m.reliquary!.seen = { ...m.reliquary!.ranks };
  // every quest handed in, a day at a time until the pool gives no more
  for (let d = 400; d >= 0; d--) if (!doQuests(m, dateAgo(d), 99, todayMs - d * DAY_MS) && d < 300 && !(m.quests?.offers.length ?? 0)) break;
  // the Eidolons, as the Developer page binds them
  unlockAllEidolons(m);
  // the codex: every foe met and felled (by hand: the kills), every milestone claimed
  m.codex!.met = [...new Set(FOE_ENTRIES.flatMap((e) => e.defs))];
  for (const d of m.codex!.met) m.codex!.kills[d] = 9999;
  m.bosses = [...BOSS_IDS];
  for (const ms of allMilestones()) claimCodex(m, ms.id);
  // every achievement earned (by hand: a fight's end checks them) and claimed, every set
  for (const a of ACHIEVEMENTS) {
    if (!m.achievements.includes(a.id)) m.achievements.push(a.id);
    claimAchievement(m, a.id);
  }
  claimSets(m);
  // Hester's stall: two months of buying every ware on the shelves, to her best standing
  for (let ago = 60; ago >= 1; ago--) {
    const stock = stockOf(m, dateAgo(ago));
    for (const ware of [...stock.tomes, ...stock.relics, ...stock.books]) buyWare(m, ware.key, dateAgo(ago));
  }
  // (by hand: the five-hero combos seen, which a fight notes)
  m.combosSeen = COMBOS.map((c) => c.id);
  // a year of dailies
  for (let ago = 365; ago >= 1; ago--) m.daily[String(dateAgo(ago))] = { best: 1030, plays: 1, wave: DAILY_WAVES, over: true, cleared: true, stars: 2 };
  // every chest opened, then a few of each size left to open on the page, tomes in the bag
  while (m.stash.length) openChest(m, 0);
  grantTomes(m, { small: 999, medium: 400, large: 120 });
  ARMIES.slice(0, 3).forEach((a, i) => m.stash.push({ army: a.id, at: [3, 5, 10][i], tier: i, seed: chestSeed(m.seed, a, [3, 5, 10][i]) + 1 }));
  m.stash.push({ army: 'daily', at: 3, tier: 0, seed: dailyChestSeed(m.seed, TODAY), daily: dateAgo(1), bonus: 2 });
  seenAll(m);
  m.crowns = crowns;
  m.stones = stones;
  return legal(m);
}

/** The maxed save with the Long Road walked far past anything a year reaches: stage `stage`, every waystone to it claimed. */
export function far(stage = 1117): Meta {
  const m = maxed();
  for (let n = (m.longRoad?.paid ?? 0) + 1; n <= Math.floor(stage / STRETCH); n++) passWaystone(m, n);
  m.longRoad!.best = stage;
  return legal(m);
}

/** How a save stands, in a line (for the tools' logs and the note's table). */
export function summary(m: Meta): string {
  const lv = Math.max(0, ...Object.values(m.xp).map((x) => x));
  return [
    `${m.unlocked.length}/${ALL_HEROES.length} heroes`,
    `${totalStars(m)} stars`,
    `king ${kingLevel(m)}`,
    `castle ${Object.values(m.castle).reduce((n: number, x) => n + (x as number), 0)}`,
    `quests ${m.quests?.done.length ?? 0} done ${m.quests?.active.length ?? 0} up ${m.quests?.offers.length ?? 0} waiting`,
    `road ${m.longRoad?.best ?? 0}`,
    `ach ${m.achievements.length}/${ACHIEVEMENTS.length}`,
    `crowns ${m.crowns} stones ${m.stones}`,
    `top xp ${lv}`,
  ].join(' · ');
}
