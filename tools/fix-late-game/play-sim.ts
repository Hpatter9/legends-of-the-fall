// FIX-LATE-GAME, part 4 (docs/notes/fix-late-game-play.md): the late game played in the simulation, and every fight watched for what a
// player a year in would call broken: a fight that never ends, a number that is not a number, a reward that pays nothing and says it paid.
//
//   --armies   a maxed party against every army's Mythic tier, each wave settled as the page settles it (crowns, XP, stars, drops)
//   --road     the Long Road walked as far as a maxed bot gets, on past every waystone, a Boon taken at every mid-boss
//   --far      the road's rules asked for stages no bot reaches (250, 500, 1000, 5000, 50000): the curve, a fight there, the waystones'
//              rewards and words, the Boons run dry, the map's rules, the restart budgets
//   --daily    the daily for dates across two years, with the maxed save and with a year-in one, settled as the page settles it
//   --auto     the auto-replay's rules through its whole count on a maxed save, each run played and paid
//   --fox      whose side a Fox Spirit's decoys stand on (the cause of the fight that stood still; said, not counted a fault)
//
// The fights are played with the run's ten lives, as the page plays them (the runner sets LIVES=1).
import '../joint/off';
import '../trait-perks/env';
import '../tactics/off';
import { fight, place, startBattle, stepBattle, TIME_LIMIT_MS, type Battle } from '../../src/sim/battle';
import { DEPLOY_ROWS, standable, tileAt } from '../../src/sim/board';
import { HEROES } from '../../src/sim/units';
import { ARMIES, armyById, armyStars, armyXpShare, settleWave, totalStars } from '../../src/sim/armies';
import { xpRate } from '../../src/sim/castle';
import { boostOf, finish, isBossRun, keepCharges, noteFight, startStage, armyRun, tierOfRun, waveArmyOf, type Owned, type Run } from '../../src/sim/run';
import { heroRank, type Meta } from '../../src/sim/meta';
import { fightXp, gainXp, levelOfKind, MAX_LEVEL, progressOf, xpFor } from '../../src/sim/levels';
import { heroStats } from '../../src/sim/talents';
import { autoDeploy, autoRound } from '../../src/sim/autoplay';
import { ratingOf } from '../../src/sim/stars';
import { maybeSpells } from '../autoplay';
import { settleArmyRun } from '../../src/sim/armyStars';
import { settleArmyDrop } from '../../src/sim/armyDrops';
import { settleArmyOres } from '../../src/sim/awakenMats';
import { TIERS, tierOf } from '../../src/sim/tiers';
import { dailyStatus, dailyLine, settleDaily, settleRun, startDaily, dailyScale } from '../../src/sim/modes';
import { gainKingXp, kingLevel, waveXp, DAILY_XP } from '../../src/sim/king';
import { hpShare } from '../../src/sim/health';
import { lastWaystone, lapOf, legArmy, noteRoadStage, passWaystone, roadArmy, roadBudget, roadMarks, roadPay, roadStageOf, roadStrength, startRoad, STRETCH, walkOn, waystoneReward, fullWarband, WAYSTONES } from '../../src/sim/road';
import { autoBoon, boonPool, drawBoons, offerBoons, ROAD_BOON_IDS, takeBoon } from '../../src/sim/roadBoons';
import { boundOf } from '../../src/sim/warHorn';
import { loadStone, saveStone } from '../../src/sim/roadStones';
import { mixSeed } from '../../src/sim/rng';
import { checkpointWords, plateLine, rewardWords, roadStarts, roadSub, waystoneLines } from '../../src/roadRules';
import { bandWords, clampRoadCam, focusStage, homeRoadCam, legBand, markLine, roadLine, roadTap, shownLegs, stageAt, worldH } from '../../src/roadMapRules';
import { afterFight, AUTO_COUNTS, AUTO_TICKETS, maxSpeed, spendTicket, startAuto, startAutoDaily, ticketsLeft } from '../../src/sim/autoReplay';
import { giveShards, toCollect } from '../../src/sim/unlock';
import { LATE_PARTY, maxedMeta, reread, yearMeta } from './play-save';

const has = (k: string): boolean => process.argv.includes(k);
const flag = (k: string): string | undefined => (has(k) ? process.argv[process.argv.indexOf(k) + 1] : undefined);
const PARTS = ['--armies', '--road', '--far', '--daily', '--auto', '--fox'];
const want = (k: string): boolean => has(k) || !PARTS.some(has);
const SEEDS = Number(flag('--seeds') ?? 2);
const DAYS = Number(flag('--days') ?? 24);
const MAX = Number(flag('--max') ?? 400);

/** Everything found wrong, said once each. */
const faults: string[] = [];
const seen = new Set<string>();
function fault(what: string): void {
  // (said once for each kind of thing, whatever its numbers)
  const key = what.replace(/[\d.e+]+/g, '#');
  if (seen.has(key)) return;
  seen.add(key);
  faults.push(what);
  console.log(`  !! ${what}`);
}
const fine = (x: unknown): boolean => typeof x === 'number' && Number.isFinite(x);
/** Every number in a value, to a few levels: the first that is not finite, or past what a number holds exactly. */
function badNumber(x: unknown, path = '', depth = 0): string | null {
  if (typeof x === 'number') return Number.isFinite(x) ? null : `${path} = ${x}`;
  if (!x || typeof x !== 'object' || depth > 4) return null;
  for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
    const bad = badNumber(v, `${path}.${k}`, depth + 1);
    if (bad) return bad;
  }
  return null;
}
const words = (s: string, where: string): void => {
  if (/NaN|undefined|Infinity|∞|\bnull\b|\[object|\de\+\d|s's /.test(s)) fault(`${where}: the words read "${s.slice(0, 160)}"`);
};

/** A hero's boost as the page's player has it: grade, rank, level, talents, awakening, skill levels and the Hall's share. */
const boostFor = (meta: Meta, run: Run) => (h: Owned) => {
  const b = boostOf(h, heroRank(meta, h.kind), levelOfKind(meta, h.kind), heroStats(meta, h.kind));
  const share = hpShare(run, h.id);
  return share < 1 ? { ...b, carry: share } : b;
};

interface Watch {
  fights: number;
  longest: number;
  longestAt: string;
  timeouts: number;
  topHp: number;
  topDmg: number;
  /** The fights that ran to the clock's limit, and who was still standing when they did. */
  slow: string[];
}
const newWatch = (): Watch => ({ fights: 0, longest: 0, longestAt: '', timeouts: 0, topHp: 0, topDmg: 0, slow: [] });

/** A fight played to its end, watched: it must end, in a bounded time, with every fighter's numbers real. */
function watchFight(b: Battle, w: Watch, where: string): void {
  // (the clock's limit, and every life's worth of more time a fight can buy: past this a fight has not ended)
  const cap = TIME_LIMIT_MS * 6;
  let ticks = 0;
  while (b.phase === 'fight') {
    const evs = stepBattle(b);
    ticks++;
    for (const e of evs) {
      const dmg = (e as { dmg?: unknown }).dmg;
      if (dmg !== undefined && !fine(dmg)) fault(`${where}: a blow of ${String(dmg)} damage (${e.kind})`);
      if (typeof dmg === 'number') w.topDmg = Math.max(w.topDmg, dmg);
      if (e.kind === 'life' && (e as { why?: string }).why === 'time') {
        w.timeouts++;
        const left = b.units.filter((u) => u.alive && u.side === 'foe').map((u) => `${u.def} ${Math.round(u.hp)}/${Math.round(u.maxHp)} at ${u.u},${u.v}`);
        const mine = b.units.filter((u) => u.alive && u.side === 'hero').map((u) => `${u.def} at ${u.u},${u.v}`);
        w.slow.push(`${where}: at ${Math.round(b.t / 1000)} s the foes left were ${left.join('; ')} and the heroes ${mine.join('; ')}`);
      }
    }
    if (ticks % 50 === 0 || b.phase !== 'fight')
      for (const u of b.units) {
        // (every number a fighter carries: none may be NaN or without end)
        for (const [k, v] of Object.entries(u)) if (typeof v === 'number' && !Number.isFinite(v)) fault(`${where}: ${u.side} ${u.def}'s ${k} is ${v}`);
        w.topHp = Math.max(w.topHp, fine(u.maxHp) ? u.maxHp : 0);
      }
    if (b.t > cap) {
      fault(`${where}: the fight has not ended after ${Math.round(b.t / 1000)} s of its own clock`);
      break;
    }
  }
  w.fights++;
  if (b.t > w.longest) [w.longest, w.longestAt] = [b.t, where];
}

/** One wave of a run, played and settled in the save as the page settles it. Returns the fight. */
function playWave(meta: Meta, run: Run, w: Watch, where: string, auto = false): { b: Battle; won: boolean; crowns: number; xp: number } {
  autoRound(run, meta, false);
  const b = startStage(run);
  autoDeploy(b, run, meta, boostFor(meta, run));
  fight(b);
  maybeSpells(b, meta, run.castle);
  watchFight(b, w, where);
  const won = b.phase === 'won';
  const stage = run.stage;
  const army = run.mode?.kind === 'army' ? armyById(run.mode.army) : undefined;
  const fixed = waveArmyOf(run);
  const rating = ratingOf(b, isBossRun(run));
  const boss = isBossRun(run);
  noteFight(run, b);
  if (won) keepCharges(run, b);
  finish(run, won, rating.stars);
  if (run.mode?.kind === 'road') {
    if (won) noteRoadStage(meta, roadStageOf(run) - (run.cleared ? 0 : 1));
    if (won) offerBoons(run, boundOf(meta));
  }
  const pay = army ? settleWave(meta, army.id, stage, won, rating.stars, tierOfRun(run)) : null;
  const daily = run.mode?.kind === 'daily' ? settleDaily(meta, run, { won, stage }) : null;
  gainKingXp(meta, waveXp({ won, tier: army ? tierOfRun(run) : 0, boss, auto, casts: (b.log ?? []).filter((x) => x.kind === 'spell').length, firstClear: !!pay?.firstClear }) + (daily?.chest ? DAILY_XP : 0));
  settleRun(meta, run, { won, stage, stars: rating.stars, battle: b });
  const stars = settleArmyRun(meta, run);
  if (army) {
    settleArmyOres(meta, army.id, army.waves[stage - 1]?.boss, tierOfRun(run), won, !!stars?.firstClear, run.seed, stage);
    settleArmyDrop(meta, won, army.waves[stage - 1]?.boss, tierOfRun(run), run.seed, stage);
  }
  const gains = fightXp(b, xpRate(meta.castle) * tierOf(tierOfRun(run)).xp * (army ? armyXpShare(army, tierOfRun(run)) : run.mode?.kind === 'road' && fixed ? armyXpShare(fixed) : 1));
  const bad = badNumber(gains, 'xp');
  if (bad) fault(`${where}: the fight's XP: ${bad}`);
  gainXp(meta, gains);
  if (!fine(run.gold) || run.gold < 0) fault(`${where}: the run's gold is ${run.gold}`);
  if (!fine(meta.crowns)) fault(`${where}: the save's crowns are ${meta.crowns}`);
  return { b, won, crowns: pay?.crowns ?? daily?.crowns ?? 0, xp: Object.values(gains).reduce((a, x) => a + x, 0) };
}

const secs = (ms: number): string => `${(ms / 1000).toFixed(0)} s`;
const report = (w: Watch): string => `${w.fights} fights, the longest ${secs(w.longest)} (${w.longestAt}), ${w.timeouts} bought more time with lives, the most health on one fighter ${Math.round(w.topHp).toLocaleString('en-GB')}, the heaviest blow ${Math.round(w.topDmg).toLocaleString('en-GB')}`;

/* ------------------------------------------------------------------------------------------------ (a) every army's Mythic */
if (want('--armies')) {
  console.log(`\n(a) A maxed party (${LATE_PARTY.join(', ')}) on every army's Mythic tier, ${SEEDS} runs each`);
  const w = newWatch();
  const meta = reread(maxedMeta());
  const top = TIERS.length - 1;
  const starsBefore = totalStars(meta);
  for (const a of ARMIES) {
    const line: string[] = [];
    for (let s = 1; s <= SEEDS; s++) {
      const crownsBefore = meta.crowns;
      const xpBefore = meta.xp[LATE_PARTY[0]];
      const stash = meta.stash.length;
      const run = armyRun(mixSeed(0x1a7e, s, ARMIES.indexOf(a)), a.id, meta.party, meta.castle, top);
      let waves = 0;
      while (!run.over) {
        const r = playWave(meta, run, w, `${a.id} Mythic, run ${s}, wave ${run.stage}`);
        if (r.won) waves++;
      }
      line.push(`${run.cleared ? 'cleared' : `fell at ${run.stage}`} (+${meta.crowns - crownsBefore} crowns, +${Math.round(meta.xp[LATE_PARTY[0]] - xpBefore)} XP to a level-${levelOfKind(meta, LATE_PARTY[0])} ${LATE_PARTY[0]}, ${meta.stash.length - stash} chests)`);
      if (run.cleared && meta.stash.length !== stash) fault(`${a.id}: a Mythic tier cleared before put ${meta.stash.length - stash} chest(s) in the stash again`);
    }
    console.log(`  ${a.name.padEnd(22)} ${line.join(' · ')}`);
  }
  console.log(`  ${report(w)}`);
  for (const l of w.slow) console.log(`    slow: ${l}`);
  // (the cap: a level-100 hero's level, bar and stars hold)
  for (const k of LATE_PARTY) {
    const p = progressOf(meta.xp[k]);
    if (p.level !== MAX_LEVEL || p.into !== 0 || p.need !== 0) fault(`${k}: at the cap its bar reads level ${p.level}, ${p.into}/${p.need}`);
  }
  console.log(`  a level-100 hero's XP after it all: ${Math.round(meta.xp[LATE_PARTY[0]]).toLocaleString('en-GB')} (level 100 is ${xpFor(MAX_LEVEL).toLocaleString('en-GB')}); it is kept and counts for nothing`);
  if (totalStars(meta) !== starsBefore) fault(`the army stars moved from ${starsBefore} to ${totalStars(meta)} on a save that had them all`);
  for (const a of ARMIES) if (armyStars(meta, a).got !== armyStars(meta, a).max) fault(`${a.id}: ${armyStars(meta, a).got}/${armyStars(meta, a).max} stars after the replays`);
  console.log(`  king level ${kingLevel(meta)}, XP ${meta.king?.xp} (held at the cap)`);
  // (shards for a hero with nothing left to buy)
  const c0 = meta.crowns;
  const g = giveShards(meta, LATE_PARTY[0], 5);
  console.log(`  5 shards to a maxed hero: ${g.rank} kept, ${g.crowns} crowns instead (${meta.crowns - c0} paid); heroes left to collect: ${toCollect(meta).length}`);
  // (what piles up on a save with nothing left to spend it on)
  console.log(`  what the replays left on a save with nothing to spend it on: tomes ${JSON.stringify(meta.tomes ?? {})}, rift ores ${JSON.stringify(meta.ores ?? {})}, caches ${meta.caches ?? 0}`);
  const bad = badNumber(JSON.parse(JSON.stringify(meta)), 'meta');
  if (bad) fault(`the save after the Mythic runs: ${bad}`);
}

/* ------------------------------------------------------------------------------------------------ (b) the Long Road, walked */
if (want('--road')) {
  console.log(`\n(b) The Long Road walked by a maxed save, on past every waystone (to stage ${MAX} at most)`);
  for (let s = 1; s <= Math.max(1, Math.min(SEEDS, 2)); s++) {
    const w = newWatch();
    const meta = reread(maxedMeta(7 + s));
    const kept = new Map<string, string>();
    const stones = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
    let run = startRoad(meta.party, meta.castle, mixSeed(s, 0x7a0d, 0), 0);
    let best = 0;
    let boons = 0;
    let offersShort = 0;
    const paid: string[] = [];
    while (best < MAX) {
      const leg = run.mode?.kind === 'road' ? run.mode.leg : 1;
      while (!run.over) {
        playWave(meta, run, w, `the road, stage ${roadStageOf(run)} (${legArmy(leg).id}, lap ${lapOf(leg)})`);
        if (run.boons) {
          if (run.boons.length < 3) offersShort++;
          if (takeBoon(run, meta, autoBoon(run))) boons++;
        }
      }
      best = Math.max(best, run.cleared ? leg * STRETCH : roadStageOf(run) - 1);
      if (!run.cleared) break;
      const held = [Object.values(meta.shards).reduce((a, x) => a + x, 0), meta.crowns];
      const pay = passWaystone(meta, leg);
      // (what the card names must have been given: a waystone's shards on a save with every hero collected)
      if (pay.paid && pay.reward.shards && Object.values(meta.shards).reduce((a, x) => a + x, 0) === held[0] && meta.crowns === held[1] + pay.reward.crowns && !pay.joined)
        fault(`waystone ${leg}: its card reads "${waystoneLines(pay)[0]}" and the save was given no shard and nothing for it`);
      for (const l of [...waystoneLines(pay), checkpointWords(pay).title, checkpointWords(pay).line]) words(l, `waystone ${leg}'s card`);
      paid.push(`${leg}:${pay.reward.crowns}`);
      run = walkOn(run);
      saveStone(leg, run, stones);
      const back = loadStone(leg, stones);
      if (!back || back.mode?.kind !== 'road' || back.mode.leg !== leg + 1) fault(`waystone ${leg}'s snapshot does not read back as the run that walked on`);
    }
    console.log(`  save ${s}: reached stage ${best} (stretch ${Math.floor(best / STRETCH) + 1}, lap ${lapOf(Math.floor(best / STRETCH) + 1)}), ${lastWaystone(meta)} waystones paid, ${boons} Boons taken (of ${ROAD_BOON_IDS.length}), ${offersShort} offers short of three`);
    console.log(`    ${report(w)}`);
    console.log(`    the run's gold at the end: ${run.gold.toLocaleString('en-GB')}; the save's crowns ${meta.crowns.toLocaleString('en-GB')}; its road line: "${roadSub(meta)}"`);
    words(roadSub(meta), 'the road page');
    words(plateLine(meta, null), "the Overlook's plate");
    const bad = badNumber(JSON.parse(JSON.stringify(meta)), 'meta') ?? badNumber(JSON.parse(JSON.stringify(run)), 'run');
    if (bad) fault(`the save after the road: ${bad}`);
  }
}

/* ------------------------------------------------------------------------------------------------ (b) the road, far past any bot */
if (want('--far')) {
  console.log('\n(b) The road asked for stages no bot reaches');
  const meta = reread(maxedMeta(21));
  console.log('  stage      stretch  lap   strength (x a foe\'s stats)   waystone pays');
  for (const stage of [250, 500, 1000, 5000, 20000, 50000]) {
    const leg = stage / STRETCH;
    const st = roadStrength(leg, 10);
    const r = waystoneReward(leg);
    console.log(`  ${String(stage).padEnd(10)} ${String(leg).padEnd(8)} ${String(lapOf(leg)).padEnd(5)} ${st.toExponential(3).padEnd(28)} ${rewardWords(r).slice(0, 110)}`);
    if (!fine(st)) fault(`stage ${stage}: the road's strength is ${st}`);
    if (!fine(r.crowns) || r.crowns > Number.MAX_SAFE_INTEGER) fault(`waystone ${leg} (stage ${stage}) pays ${r.crowns} crowns: "${rewardWords(r)}"`);
    words(rewardWords(r), `waystone ${leg}'s reward`);
    const a = roadArmy(leg);
    if (a.waves.length !== STRETCH || !fine(a.start) || a.waves.some((x) => !x.foes.length || x.foes.length > 30)) fault(`stretch ${leg}: its army is not ten waves of 1 to 30 foes at a real strength`);
  }
  // (where the curve itself ends: said, not counted a fault, as no party gets within sight of it)
  let endLeg = 1;
  while (Number.isFinite(roadStrength(endLeg, 10)) && endLeg < 1e6) endLeg++;
  let exact = 1;
  while (roadStrength(exact, 10) * 3000 < Number.MAX_SAFE_INTEGER) exact++;
  console.log(`  the curve is without end (Infinity) from stretch ${endLeg} (stage ${(endLeg - 1) * STRETCH + 1}); a 3,000-health boss's health passes 2^53 at stretch ${exact}`);
  // (a fight far up the road: it must still end, with real numbers)
  const w = newWatch();
  for (const leg of [25, 50, 100, 500, 2000]) {
    const run = startRoad(meta.party, meta.castle, 99, leg - 1);
    for (const st of [1, 5, 10]) {
      run.stage = st;
      run.over = false;
      autoRound(run, meta, false);
      const b = startStage(run);
      autoDeploy(b, run, meta, boostFor(meta, run));
      fight(b);
      maybeSpells(b, meta, run.castle);
      watchFight(b, w, `the road, stretch ${leg} wave ${st}`);
      const xp = fightXp(b, 1);
      const bad = badNumber(xp, 'xp');
      if (bad) fault(`stretch ${leg} wave ${st}: ${bad}`);
    }
  }
  console.log(`  fights at stretches 25, 50, 100, 500 and 2000: ${report(w)}`);
  // (the restart budget from a far waystone)
  console.log(`  restart budgets: ${[1, 4, 5, 25, 100, 500, 5000].map((n) => `waystone ${n}: ${roadBudget(n)}`).join(' · ')} (a full warband is ${fullWarband()}); a win at stage 5000 pays ${roadPay(5000)} gold`);
  // (the Boons run dry)
  const all = [...ROAD_BOON_IDS];
  const run = startRoad(meta.party, meta.castle, 5, 30);
  run.stage = 6;
  for (const left of [4, 3, 2, 1, 0]) {
    run.relics = all.slice(0, all.length - left);
    run.boons = undefined;
    const offer = offerBoons(run, boundOf(meta));
    console.log(`  ${left} Boons left to find: the offer is ${offer ? `${offer.length} (${offer.join(', ')})` : 'none (no card)'}`);
    if ((offer?.length ?? 0) !== Math.min(3, left)) fault(`with ${left} Boons left the offer was ${offer?.length ?? 0}`);
    if (offer && new Set(offer).size !== offer.length) fault('an offer named the same Boon twice');
  }
  if (boonPool(all, boundOf(meta)).length || drawBoons(31, all, boundOf(meta)).length) fault('a run holding every Boon is still offered one');
  // (a save that has walked to stage 5000: the page's words and the map's rules)
  for (const best of [250, 1000, 5000]) {
    const far = reread(maxedMeta(31, { road: { paid: best / STRETCH, best } }));
    const marks = roadMarks(far);
    const sub = roadSub(far);
    const starts = roadStarts(far, null, null, []);
    const legs = shownLegs(best / STRETCH, best, null);
    const t0 = Date.now();
    const line = roadLine(legs);
    const cam = homeRoadCam(393, 852, legs, focusStage(best / STRETCH, null));
    const hit = roadTap(stageAt(best + 10, legs), cam.s, legs);
    const ms = Date.now() - t0;
    const next = markLine({ kind: 'waystone', n: best / STRETCH + 1 }, best / STRETCH, best);
    console.log(`  best stage ${best}: the page's line is ${sub.length} letters long (${marks.titles.length} titles, ${marks.medals.length} medals); the map shows ${legs} stretches, ${worldH(legs).toLocaleString('en-GB')} px tall, ${line.length} road points; first tap ${ms} ms`);
    console.log(`    "${sub.slice(0, 150)}${sub.length > 150 ? '…' : ''}"`);
    console.log(`    starts: ${starts.map((x) => `${x.title} (${x.line})`).join(' | ')}`);
    console.log(`    the next waystone: "${next}"; its band: "${bandWords(legBand(best / STRETCH + 1, legs))}"`);
    for (const l of [sub, next, ...starts.flatMap((x) => [x.title, x.line])]) words(l, `the road page at best stage ${best}`);
    if (!hit || hit.kind !== 'waystone' || hit.n !== best / STRETCH + 1) fault(`best stage ${best}: a tap on the next waystone finds ${JSON.stringify(hit)}`);
    if (![cam.x, cam.y, cam.s].every(fine) || clampRoadCam(cam, 393, 852, legs).y !== cam.y) fault(`best stage ${best}: the map's camera is ${JSON.stringify(cam)}`);
    const pay = passWaystone(far, best / STRETCH + 1);
    for (const l of waystoneLines(pay)) words(l, `waystone ${best / STRETCH + 1}'s card`);
    console.log(`    waystone ${best / STRETCH + 1} paid: ${waystoneLines(pay)[0]}`);
    // (and a waystone passed again pays nothing, and says so)
    const again = passWaystone(far, best / STRETCH + 1);
    if (again.paid || waystoneLines(again)[0] !== 'Already claimed: a waystone pays once.') fault('a waystone passed twice paid twice');
  }
  console.log(`  (the table of waystones is ${WAYSTONES.length} long; past it each pays 25 ravens and a quarter more crowns than the last)`);
}

/* ------------------------------------------------------------------------------------------------ (c) the daily, a year or two on */
if (want('--daily')) {
  console.log(`\n(c) The daily on ${DAYS} dates across two years`);
  const dates: number[] = [];
  // (from the day the themes begin, about a month apart, and the days round a year's end)
  for (let i = 0; i < DAYS; i++) {
    const d = new Date(Date.UTC(2026, 11, 21 + Math.round((i * 730) / Math.max(1, DAYS - 1))));
    dates.push(d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate());
  }
  for (const [name, make] of [['maxed', () => reread(maxedMeta(41))], ['a year in', () => reread(yearMeta(43))]] as const) {
    const meta = make();
    const w = newWatch();
    let cleared = 0;
    let chests = 0;
    const scales: number[] = [];
    const crowns0 = meta.crowns;
    for (const date of dates) {
      const stash = meta.stash.length;
      const run = startDaily(meta, date);
      scales.push(dailyScale(meta, date));
      while (!run.over) playWave(meta, run, w, `the daily of ${date} (${name})`);
      if (run.cleared) cleared++;
      chests += meta.stash.length - stash;
      for (const l of [dailyStatus(meta, date), dailyLine(meta, date)]) words(l, `the daily's line on ${date}`);
      const e = meta.daily[String(date)];
      if (!e?.over || (run.cleared && !e.cleared)) fault(`the daily of ${date}: its record reads ${JSON.stringify(e)} after a run that ${run.cleared ? 'cleared' : 'fell'}`);
      // (a second play of the date is practice: it pays nothing and changes no record)
      const before = JSON.stringify([meta.crowns, meta.daily[String(date)], meta.stash.length]);
      const again = startDaily(meta, date);
      if (again.mode?.kind !== 'daily' || !again.mode.practice) fault(`the daily of ${date}: a second play is not practice`);
      const pay = settleDaily(meta, { ...again, cleared: true, over: true }, { won: true, stage: 10 });
      const now = JSON.stringify([meta.crowns, { ...meta.daily[String(date)], plays: e.plays }, meta.stash.length]);
      if (pay.counted || now !== JSON.stringify([JSON.parse(before)[0], { ...JSON.parse(before)[1], plays: e.plays }, JSON.parse(before)[2]])) fault(`the daily of ${date}: a practice run paid`);
    }
    console.log(`  ${name.padEnd(10)} cleared ${cleared}/${dates.length}; foes scaled x${Math.min(...scales)} to x${Math.max(...scales)}; ${chests} chests; +${(meta.crowns - crowns0).toLocaleString('en-GB')} crowns; ${Object.keys(meta.daily).length} days on record`);
    console.log(`    ${report(w)}`);
    const bad = badNumber(JSON.parse(JSON.stringify(meta)), 'meta');
    if (bad) fault(`the ${name} save after the dailies: ${bad}`);
  }
  // (a record of a thousand days: the counts and the week's chests still read)
  const old = reread(maxedMeta(47));
  for (let i = 0; i < 1000; i++) {
    const d = new Date(Date.UTC(2026, 0, 1 + i));
    old.daily[String(d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate())] = { best: 1030, plays: 3, cleared: true, wave: 10, over: true, stars: 3 };
  }
  const back = reread(old);
  const t0 = Date.now();
  const run = startDaily(back, 20290101);
  const pay = settleDaily(back, { ...run, cleared: true, over: true, stage: 10 }, { won: true, stage: 10 });
  console.log(`  a save with ${Object.keys(back.daily).length} days on record (${JSON.stringify(back.daily).length.toLocaleString('en-GB')} letters of the save): a new day's clear settles in ${Date.now() - t0} ms, chest ${pay.chest}, ${back.stash.length} chest(s) in the stash`);
  if (Object.keys(back.daily).length < 1000) console.log(`    (the loader kept ${Object.keys(back.daily).length} of 1,000 days)`);
}

/* ------------------------------------------------------------------------------------------------ (d) auto-replay's whole count */
if (want('--auto')) {
  const most = Math.max(...AUTO_COUNTS);
  console.log(`\n(d) Auto-replay's whole count on a maxed save: ${most} runs (the day's ${AUTO_TICKETS} tickets)`);
  const meta = reread(maxedMeta(51));
  const day = 20271221;
  const w = newWatch();
  const top = TIERS.length - 1;
  const army = ARMIES[ARMIES.length - 1];
  const a = startAuto(meta, army.id, top, most, day);
  if (!a) fault('auto-replay would not begin on a maxed save');
  else {
    console.log(`  fights at ×${maxSpeed(meta, army.id, top, true)}; tickets left before: ${ticketsLeft(meta, day)}`);
    const crowns0 = meta.crowns;
    let safety = 0;
    let next: 'wave' | 'run' | 'end' = 'run';
    let run: Run | null = null;
    while (next !== 'end' && safety++ < 400) {
      if (next === 'run') {
        if (!spendTicket(meta, day)) {
          a.ended = 'tickets';
          break;
        }
        run = armyRun(mixSeed(0xa07, a.run), army.id, meta.party, meta.castle, top);
      }
      const stage = run!.stage;
      const r = playWave(meta, run!, w, `auto-replay run ${a.run}, wave ${stage}`, true);
      next = afterFight(a, { won: r.won, cleared: !!run!.cleared, wave: stage, crowns: r.crowns, xp: r.xp });
      if (next !== 'wave' && !run!.over) fault(`auto-replay moved on from a run that is not over (run ${a.run})`);
    }
    console.log(`  ended "${a.ended}" at run ${a.run} of ${a.count}: ${a.totals.runs} runs cleared, ${a.totals.crowns.toLocaleString('en-GB')} crowns counted (the save rose by ${(meta.crowns - crowns0).toLocaleString('en-GB')}), ${Math.round(a.totals.xp).toLocaleString('en-GB')} XP; tickets left ${ticketsLeft(meta, day)}`);
    console.log(`    ${report(w)}`);
    if (a.ended === 'done' && (a.totals.runs !== most || ticketsLeft(meta, day) !== AUTO_TICKETS - most)) fault(`auto-replay ended done with ${a.totals.runs} runs and ${ticketsLeft(meta, day)} tickets left`);
    if (!a.ended) fault('auto-replay never ended');
    if (startAuto(meta, army.id, top, 1, day) && ticketsLeft(meta, day) < 1) fault('auto-replay begins with no ticket left');
    console.log(`  another today: ${startAuto(meta, army.id, top, 1, day) ? 'allowed' : 'refused (no tickets)'}; tomorrow: ${startAuto(meta, army.id, top, most, day + 1) ? `allowed (${ticketsLeft(meta, day + 1)} tickets)` : 'refused'}`);
    const bad = badNumber(a.totals, 'totals') ?? badNumber(JSON.parse(JSON.stringify(meta)), 'meta');
    if (bad) fault(`after the auto-replay: ${bad}`);
  }
  // (the daily, cleared: its replays are practice)
  const d = startAutoDaily(meta, day, 1);
  console.log(`  the daily not yet cleared today: auto-replay ${d ? 'allowed' : 'refused'}`);
}

/* ------------------------------------------------------------------------------------------------ the Fox Spirit's decoys */
if (want('--fox')) {
  console.log("\nThe Fox Spirit's Mirror Image (its kit says: \"Slips away, leaving two decoys that draw the heroes nearby for 3s\")");
  let casts = 0;
  let forHeroes = 0;
  let forFoes = 0;
  let drawn = 0;
  let timed = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const b = startBattle(seed, ['yokaiFox', 'yokaiFox', 'yokaiFox']);
    const spots: [number, number][] = [];
    for (let v = b.board.d - DEPLOY_ROWS; v < b.board.d; v++) for (let u = 0; u < b.board.w; u++) if (standable(tileAt(b.board, u, v))) spots.push([u, v]);
    HEROES.forEach((id, i) => place(b, id, ...spots[(i * 3) % spots.length]));
    fight(b);
    const seen = new Set<number>();
    while (b.phase === 'fight' && b.t < 60000) {
      stepBattle(b);
      for (const d of b.units.filter((u) => u.def === 'decoy' && !seen.has(u.id))) {
        seen.add(d.id);
        const owner = b.units.find((u) => u.id === d.owner);
        if (owner?.side !== 'foe') continue;
        casts++;
        if (d.side === 'hero') forHeroes++;
        else forFoes++;
        if (d.expires !== undefined) timed++;
        if (b.units.some((u) => u.side === 'hero' && u.def !== 'decoy' && u.taunt?.to === d.id)) drawn++;
      }
    }
  }
  console.log(`  ${casts} decoys left by Fox Spirits over 12 fights: ${forHeroes} stand on the heroes' side and ${forFoes} on the foes'; ${timed} have a timer; a hero was drawn to ${drawn} of them`);
}

console.log(faults.length ? `\n${faults.length} fault(s):\n${faults.map((f) => `  - ${f}`).join('\n')}` : '\nNo fault found.');
process.exit(faults.length ? 1 : 0);
