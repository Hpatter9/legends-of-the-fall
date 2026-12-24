// LONG-ROAD (docs/design/long-road.md; slice 1, docs/notes/long-road-1.md): the Long Road, the game's endless mode. One winding road of
// stages without end, in stretches of ten, each stretch one army's in the war table's order (its troops, its land, its weaknesses, its
// mid-boss at stage 5 and its last boss at stage 10), round the nine armies again and again, every lap with more foes. Every tenth stage is
// a waystone: it pays its reward once, ever, refills the run's lives and saves; a lost stretch can be begun again from the last waystone with
// a fresh warband hired from the stage's gold budget, or from the very beginning.
//
// A stretch is fought as a run of fixed waves (`RunMode` 'road', its own slot `legends.road`): each is a synthetic army of ten waves
// (`roadArmy`) made from the real army's, with the road's own strength curve in place of the army's tuned numbers, so the road only ever
// rises. The road is the same for every player: its boards and lands come from one fixed seed (`roadSeed`), its own side streams; a run's
// hires stay on the run's own seed. Pure rules: no Pixi, no DOM, no clock.

import { ARMIES, landOf, type Army, type BossStats, type Wave } from './armies';
import { UNITS } from './units';
import { totalStars } from './armies';
import { newRun, setRoadSense, SUMMON_BASE, SUMMON_STEP, ARMY_START_GOLD, MAX_GRADE, SQUAD, type Run } from './run';
import { mixSeed } from './rng';
import type { Meta } from './meta';
import type { Castle } from './castle';
import { giveShards, nearestBegun, toCollect } from './unlock';
import { grantTomes } from './tomes';
import { givePrizes, prizesAt, type Prize } from './roadPrizes';

export { LONG_ROAD } from './roadSave';
import { LONG_ROAD } from './roadSave';

/** Stages between two waystones: one stretch, one army. */
export const STRETCH = 10;
/** The army stars the Long Road opens at (the owner's call). */
export const ROAD_NEED = 15;

/**
 * The road's strength curve: the foes' hp and attack at stage `j` of stretch `L` are `start × early^(min(L, knee) − 1) × late^(max(0, L −
 * knee)) × (1 + inside × (j − 1))`. `start` is about the Orc Warband's Normal start. Through the first `knee` stretches the run's gold grows
 * stretch by stretch (the restart budget buys a full warband of grade-4 heroes from stage 40), so the foes rise steeply with it; past it the
 * warband can be no stronger, and the rise is the lasting power's own pace (`late`: a level-100 party is about two and a half times a
 * level-30 one, spread over about eight stretches; LONG-ROAD 2 eased it from 1.1 to 1.08, so a level-100 party with every talent and a top castle reaches
 * the design's 180 to 250; ROAD-BOONS raised it to 1.12, as a run walked on gains a Boon at each mid-boss, so the reach with the Boons is
 * where it was without them; LONG-ROAD 5 to 1.15, as the armies' big maps, the crowds and a restart that keeps the run made the road
 * easier past stretch 5, so the reach stays where it was). `inside` is the armies' own growth wave to wave. Tuned by
 * `tools/long-road/reach.mjs` (`docs/notes/long-road-5.md`).
 */
export const ROAD_CURVE = { start: 0.5, early: 2.3, knee: 5, late: 1.15, inside: 0.05 };

/** The road's bosses, against the mean of their stretch's own troops (hp and attack): every army's mid-boss and last boss as heavy as the
 *  others, so no one army's boss is a wall the rest are not (the armies' own walls run from 4.5 to 12.7 times a troop's health). */
export const ROAD_BOSS = { mid: { hp: 6, atk: 2 }, last: { hp: 8, atk: 2.3 } };

/** Each lap round the nine armies adds escorts to every wave (copies of the wave's own escorts, never a boss) and a little speed. */
export const LAP_ESCORTS: readonly number[] = [0, 1, 2, 3];
export const LAP_SPEED: readonly number[] = [1, 1.05, 1.1, 1.15];

/** The road's fixed seed: every player walks the same road. */
export const ROAD_SEED = 0x10a6d;

/** The stretches in one lap (one for each army; a function, as the armies are read after this module in the run's import cycle). */
export const lapLength = (): number => ARMIES.length;

/** The road stage of stage `j` (1 to 10) of stretch `leg` (from 1). */
export const roadStage = (leg: number, j: number): number => (leg - 1) * STRETCH + j;
/** The stretch a road stage is in. */
export const legOf = (stage: number): number => Math.floor((Math.max(1, stage) - 1) / STRETCH) + 1;
/** The lap a stretch is in (from 1). */
export const lapOf = (leg: number): number => Math.floor((Math.max(1, leg) - 1) / lapLength()) + 1;
/** The real army a stretch belongs to. */
export const legArmy = (leg: number): Army => ARMIES[(Math.max(1, leg) - 1) % lapLength()];
/** The waystone at the end of a stretch (waystone n is stage 10n). */
export const waystoneStage = (n: number): number => n * STRETCH;

/** The road's seed for a stretch: its boards, its long map and its land (a side stream of the road's own seed). */
export const roadSeed = (leg: number): number => mixSeed(ROAD_SEED, 0x5e7c, leg);

/** The foes' strength (hp and attack, as a share of their stats) at stage `j` of stretch `leg`. */
export const roadStrength = (leg: number, j: number): number => {
  const c = ROAD_CURVE;
  return c.start * c.early ** (Math.min(leg, c.knee) - 1) * c.late ** Math.max(0, leg - c.knee) * (1 + c.inside * (j - 1));
};

/** Which of the army's own waves each road stage takes: four field waves, the mid-boss, four more, the last boss. */
function stretchWaves(a: Army): Wave[] {
  const field = a.waves.filter((w) => !w.boss);
  const mid = a.waves.find((w) => w.boss === 'mid') ?? a.waves[a.waves.length - 1];
  const last = a.waves[a.waves.length - 1];
  // (eight field waves taken evenly through the army's own, so the troop mix and the band's size shift as they do through the army)
  const pick = Array.from({ length: 8 }, (_, i) => field[Math.round((i * (field.length - 1)) / 7)]);
  return [...pick.slice(0, 4), mid, ...pick.slice(4), last];
}

/** A wave with a lap's escorts: copies of its own escorts in turn (a boss is never copied; a boss with no escorts stays alone). */
function withEscorts(w: Wave, extra: number): Wave {
  if (!extra) return w;
  const pool = w.boss ? w.foes.slice(1) : w.foes;
  if (!pool.length) return w;
  return { ...w, foes: [...w.foes, ...Array.from({ length: extra }, (_, i) => pool[i % pool.length])] };
}

/** An army's bosses at the road's weight: `ROAD_BOSS` times the mean hp and attack of its field troops. */
function roadBosses(a: Army): { mid: BossStats; last: BossStats } {
  const field = a.waves.filter((w) => !w.boss).flatMap((w) => w.foes).map((k) => UNITS[k]).filter(Boolean);
  const hp = field.reduce((n, u) => n + u.hp, 0) / Math.max(1, field.length);
  const atk = field.reduce((n, u) => n + u.atk, 0) / Math.max(1, field.length);
  return { mid: { hp: hp * ROAD_BOSS.mid.hp, atk: atk * ROAD_BOSS.mid.atk }, last: { hp: hp * ROAD_BOSS.last.hp, atk: atk * ROAD_BOSS.last.atk } };
}

/**
 * LONG-ROAD 5 (the owner: "I want it on the bigger maps like the army runs so we can have more opponents. I want there to be up to 30 people
 * on some waves"): a road wave's band grows with the road, `per` a stretch over its own count, a quarter more on its last three waves and a
 * half more on a boss's wave, never past `cap`. The wave's strength stays where the curve puts it: the foes added are thinner, so the band's
 * health and blows together are the band's before it grew (`Wave.thin`, read by `waveBoost`; the boss itself is never thinned).
 */
/** LONG-ROAD 5: a stretch is fought on its army's own big map (`scenario.ts`, as the army's runs are), section by section with the march
 *  between them; off, the small boards of before. */
export const ROAD_MAPS = { on: true };

export const ROAD_CROWD = { per: 0.15, late: 1.25, lateFrom: 8, boss: 1.5, cap: 30 };

/** How many foes a road wave of `base` foes brings at stage `j` of stretch `leg` (a boss's wave counting its boss). */
export function roadCrowd(base: number, leg: number, j: number, boss: boolean): number {
  const c = ROAD_CROWD;
  const grown = base * (1 + c.per * (Math.max(1, leg) - 1)) * (j >= c.lateFrom ? c.late : 1) * (boss ? c.boss : 1);
  return Math.max(base, Math.min(c.cap, Math.round(grown)));
}

/** A wave grown to its road crowd: copies of its own escorts in turn (a boss is never copied; a boss with no escorts stays alone), each
 *  foe of the band thinned so the band's strength is what it was. */
function crowded(w: Wave, leg: number, j: number): Wave {
  const n = roadCrowd(w.foes.length, leg, j, !!w.boss);
  const pool = w.boss ? w.foes.slice(1) : w.foes;
  if (n <= w.foes.length || !pool.length) return w;
  const foes = [...w.foes, ...Array.from({ length: n - w.foes.length }, (_, i) => pool[i % pool.length])];
  // (the band without its boss: the same health and blows in more bodies)
  const band = (k: number) => (w.boss ? k - 1 : k);
  return { ...w, foes, thin: band(w.foes.length) / band(n) };
}

const made = new Map<number, Army>();

/**
 * Stretch `leg` of the road as an army of ten waves: the real army's troops, lands, bosses and weaknesses, on the road's own curve (its
 * `start` and `growth`), with the lap's escorts and speed. Its XP is paid at the real army's own rate (`xpStart`): the road's foes may be
 * stronger than the army's, but a fight on the road levels no faster than one against the army.
 */
/** LONG-ROAD 3: each army's troops against the road's curve. An army's own troops are not equally strong for their numbers (the curve
 *  is the same for all); measured by `tools/long-road/reach.mjs --stops` over 20 saves a cell, the Yokai Night Parade's stretches stopped
 *  saves where the stretches round them stopped none, and the Labyrinth's in its second lap most of all, so their foes stand a little below
 *  the curve. The curve itself (`roadStrength`) still rises every stretch. An army not listed stands on it. */
export const ROAD_EVEN: Readonly<Record<string, number>> = { yokai: 0.85, labyrinth: 0.88 };

export function roadArmy(leg: number): Army {
  const L = Math.max(1, Math.floor(leg));
  const have = made.get(L);
  if (have) return have;
  const a = legArmy(L);
  const lap = lapOf(L);
  const extra = LAP_ESCORTS[Math.min(lap, LAP_ESCORTS.length) - 1];
  const start = roadStrength(L, 1) * (ROAD_EVEN[a.id] ?? 1);
  const army: Army = {
    ...a,
    id: `road:${L}`,
    name: a.name,
    blurb: `The Long Road, stretch ${L}: ${a.name}.`,
    // (LONG-ROAD 5: each wave's band grown to its crowd, `roadCrowd`)
    waves: stretchWaves(a).map((w, i) => crowded(withEscorts(w, extra), L, i + 1)),
    start,
    growth: ROAD_CURVE.inside,
    tierStart: undefined,
    tierGrowth: undefined,
    tierLift: undefined,
    xpStart: a.xpStart ?? a.start,
    ...roadBosses(a),
    speed: LAP_SPEED[Math.min(lap, LAP_SPEED.length) - 1],
    clear: 0,
  };
  if (made.size > 64) made.clear();
  made.set(L, army);
  return army;
}

/** The army whose weaknesses and resistances the stretch's foes keep (ARMY-WEAKNESS). */
export const roadFoeArmy = (leg: number): string => legArmy(leg).id;
/** The land a stretch is fought on: one of its army's lands, by the road's own seed (the same for everyone). */
export const roadLand = (leg: number) => landOf(legArmy(leg), roadSeed(leg));
/** The traps' tier on a stretch: the lap (the first lap is Normal's, then Hard's, Elite's...). */
export const roadTrapTier = (leg: number): number => Math.min(4, lapOf(leg) - 1);

/** Gold a road win pays at road stage `n`: the army run's own pay held flat from stage 30, and a boss's more. */
export const roadPay = (n: number): number => 20 + 6 * Math.min(n, 30) + (n % 5 === 0 ? 30 : 0);

/** A full warband's price: five heroes at the top grade, every hire at today's Hire prices (the restart budget's cap). A function, as the
 *  run's prices are read after this module in the run's import cycle. */
export function fullWarband(): number {
  const hires = SQUAD * 2 ** (MAX_GRADE - 1);
  let g = 0;
  for (let k = 0; k < hires; k++) g += SUMMON_BASE + SUMMON_STEP * k;
  return g;
}

/** The gold a restart from waystone `n` hires with: what a good run would have earned by it (two hires to begin, and the road's pay for every
 *  stage before it), at most a full warband's price. Waystone 0 is the beginning (the two hires alone). */
export function roadBudget(n: number): number {
  let g = ARMY_START_GOLD;
  for (let s = 1; s <= waystoneStage(Math.max(0, n)); s++) g += roadPay(s);
  return Math.min(fullWarband(), g);
}

/** The road's mode on a run. */
export type RoadMode = { kind: 'road'; leg: number; from: number };

/** Whether a run is on the road. */
export const isRoadRun = (run: Pick<Run, 'mode'>): boolean => run.mode?.kind === 'road';
/** The road stage a road run stands on (its stretch and its wave in it). */
export const roadStageOf = (run: Pick<Run, 'mode' | 'stage'>): number => (run.mode?.kind === 'road' ? roadStage(run.mode.leg, run.stage) : run.stage);

export { readRoad, type RoadMeta } from './roadSave';
import type { RoadMeta } from './roadSave';
/** What the save keeps of the road (none yet: nothing won). */
export const roadOf = (m: Pick<Meta, 'longRoad'>): RoadMeta => m.longRoad ?? { best: 0, paid: 0 };

/** Whether the road is open: 15 army stars (or the save has walked it already). */
export const roadOpen = (m: Meta): boolean => LONG_ROAD.on && (totalStars(m) >= ROAD_NEED || roadOf(m).best > 0);

/** Whether the road's opening is to be told now: it is open and has not been told (QUIET-NOTICES). Marks it told when it is. */
export function roadNoticeDue(m: Meta): boolean {
  if (!roadOpen(m) || m.longRoad?.told) return false;
  m.longRoad = { ...roadOf(m), told: true };
  return true;
}

/** The furthest waystone a restart can begin from: the highest one reached (the waystones are paid as they are reached). */
export const lastWaystone = (m: Pick<Meta, 'longRoad'>): number => roadOf(m).paid;

/** A waystone's reward. */
export interface WaystoneReward {
  stones: number;
  crowns: number;
  shards: number;
  tomes: number;
  /** A medal or title won with it (its name), if any. */
  mark?: string;
  /** LONG-ROAD 3: whether the mark is a medal (shown on the road page) or a title (on the road page and with the Hall of Heroes' titles). */
  markKind?: 'medal' | 'title';
  /** LONG-ROAD 2: the pieces given with it, once each (`roadPrizes.ts`). */
  prizes?: readonly Prize[];
}

/** The first twenty waystones' rewards (`docs/design/long-road.md`, section 4). Their stones from the sixth on are the design's times about
 *  0.63: with the road's reach measured (`tools/long-road/reach.mjs`) a daily player reaches about the sixteenth in a year, and the stones
 *  the road pays then are the old endless mode's moved stones it takes back, so the year's total is unchanged (`npm run unlock-pace -- --road`). */
export const WAYSTONES: readonly WaystoneReward[] = [
  { stones: 10, crowns: 250, shards: 0, tomes: 0 },
  { stones: 10, crowns: 340, shards: 1, tomes: 0 },
  { stones: 12, crowns: 455, shards: 0, tomes: 1 },
  { stones: 12, crowns: 615, shards: 1, tomes: 0 },
  { stones: 15, crowns: 830, shards: 0, tomes: 0, mark: 'Wayfarer', markKind: 'medal' },
  { stones: 10, crowns: 1120, shards: 1, tomes: 0 },
  { stones: 10, crowns: 1510, shards: 0, tomes: 1 },
  { stones: 11, crowns: 2040, shards: 1, tomes: 0 },
  { stones: 11, crowns: 2750, shards: 0, tomes: 0 },
  { stones: 16, crowns: 3700, shards: 2, tomes: 0, mark: 'Roadwarden', markKind: 'title' },
  { stones: 13, crowns: 4600, shards: 0, tomes: 1 },
  { stones: 13, crowns: 5800, shards: 2, tomes: 0 },
  { stones: 14, crowns: 7200, shards: 0, tomes: 1 },
  { stones: 14, crowns: 9000, shards: 2, tomes: 0 },
  { stones: 19, crowns: 11300, shards: 0, tomes: 0, mark: 'Far-strider', markKind: 'medal' },
  { stones: 16, crowns: 14100, shards: 2, tomes: 0 },
  { stones: 16, crowns: 17600, shards: 0, tomes: 1 },
  { stones: 18, crowns: 22000, shards: 2, tomes: 0 },
  { stones: 18, crowns: 27500, shards: 0, tomes: 1 },
  { stones: 25, crowns: 34400, shards: 3, tomes: 0, mark: 'Walker of the Long Road', markKind: 'title' },
];

/** FIX-LATE-GAME (docs/notes/fix-late-game-play.md): the most crowns a waystone past the table pays. A quarter more each time has no end
 *  of its own: waystone 138's crowns were past what a number holds exactly, and waystone 3,151's were without end, which the save cannot
 *  keep (it is written as nothing, and the whole save then reads as broken). The ceiling is far past any waystone a party can reach (the
 *  sixty-sixth is the last under it; a party with nothing left to earn stops in the thirties), so every waystone walked to pays what it did. */
export const WAYSTONE_CROWNS_MAX = 1_000_000_000;

/** Waystone `n`'s reward (from 1): the table's, and past it 25 stones and crowns a quarter more each time (to `WAYSTONE_CROWNS_MAX`), a
 *  title every tenth. */
export function waystoneReward(n: number): WaystoneReward {
  const prizes = prizesAt(n);
  const base = baseReward(n);
  return prizes.length ? { ...base, prizes } : base;
}
function baseReward(n: number): WaystoneReward {
  if (n >= 1 && n <= WAYSTONES.length) return WAYSTONES[n - 1];
  const past = n - WAYSTONES.length;
  return { stones: 25, crowns: Math.min(WAYSTONE_CROWNS_MAX, Math.round(WAYSTONES[WAYSTONES.length - 1].crowns * 1.25 ** past)), shards: 0, tomes: 0, ...(n % 10 === 0 ? { mark: `Long Road: waystone ${n}`, markKind: 'title' as const } : {}) };
}

/** What a waystone paid, for its card. */
export interface WaystonePay {
  n: number;
  reward: WaystoneReward;
  /** Whether it paid now (false: it was paid before, so this pass pays nothing). */
  paid: boolean;
  /** The hero whose shards it gave, if any (and whether it joined with them). */
  shardKind?: string;
  joined?: boolean;
  /** LONG-ROAD 2: the prizes given now (none for one the save held already). */
  given?: Prize[];
  /** FIX-LATE-GAME: with every hero collected the shards went to `shardKind`, a hero owned: how many it kept as rank shards (renewed
   *  oaths), and the crowns paid for those past its cap (`giveShards`). Missing: the shards were a hero's still to join. */
  oaths?: number;
  oathCrowns?: number;
}

/**
 * The run has reached waystone `n`: it pays its reward once, ever (a save that has paid it gets nothing again), and the road's best is kept.
 * The shards go to the locked hero nearest to joining (the most shards begun), else the first still to collect; a tome is a medium tome
 * (the army drops' kind, `tomes.ts`); a prize (`roadPrizes.ts`) is given once, ever, unless the save holds it. Deterministic: no draw.
 */
export function passWaystone(m: Meta, n: number): WaystonePay {
  const road = (m.longRoad ??= { best: 0, paid: 0 });
  road.best = Math.max(road.best, waystoneStage(n));
  const reward = waystoneReward(n);
  // (LONG-ROAD 2: the prizes up to here not yet given, a waystone paid before its prize was added giving it now)
  const given = givePrizes(m, n);
  if (n <= road.paid) return { n, reward, paid: false, ...(given.length ? { given } : {}) };
  // (in order: a waystone is reached only after every one before it, so the count is the highest paid)
  road.paid = n;
  m.stones = (m.stones ?? 0) + reward.stones;
  m.crowns += reward.crowns;
  const out: WaystonePay = { n, reward, paid: true, ...(given.length ? { given } : {}) };
  if (reward.shards) {
    const kind = nearestBegun(m, 1)[0] ?? toCollect(m)[0];
    if (kind) {
      out.joined = giveShards(m, kind, reward.shards).joined;
      out.shardKind = kind;
    } else {
      // (FIX-LATE-GAME: every hero has joined: the shards are rank shards for the hero owned with the fewest, the first of them in the
      // save's own order, and crowns for any past its cap, as a pull's are; before, they were named on the card and given to nobody)
      const owned = [...m.unlocked].sort((a, b) => (m.shards[a] ?? 0) - (m.shards[b] ?? 0))[0];
      if (owned) {
        const g = giveShards(m, owned, reward.shards);
        out.shardKind = owned;
        out.oaths = g.rank;
        out.oathCrowns = g.crowns;
      }
    }
  }
  if (reward.tomes) grantTomes(m, { medium: reward.tomes });
  return out;
}

/** LONG-ROAD 3: the medals and titles a save has won on the road: each waystone's mark, won as the waystone is paid (they are paid in
 *  order, once, so the marks are read from the count paid). */
export function roadMarks(m: Pick<Meta, 'longRoad'>): { medals: string[]; titles: string[] } {
  const out = { medals: [] as string[], titles: [] as string[] };
  for (let n = 1; n <= (m.longRoad?.paid ?? 0); n++) {
    const r = waystoneReward(n);
    if (r.mark) (r.markKind === 'medal' ? out.medals : out.titles).push(r.mark);
  }
  return out;
}

/** Keep the road's best stage (a stage won). */
export function noteRoadStage(m: Meta, stage: number): void {
  const road = (m.longRoad ??= { best: 0, paid: 0 });
  road.best = Math.max(road.best, stage);
}

/**
 * A road run from waystone `from` (0: the beginning): stretch `from + 1`, the party's kinds, the save's castle, and the stage's gold budget to
 * hire with (`roadBudget`); no hero to begin with. `seed` is the run's own (its hires); its fights are the road's.
 */
export function startRoad(party: readonly string[], castle: Castle, seed: number, from = 0): Run {
  const run = newRun(seed, party, castle, 0, roadBudget(from));
  run.mode = { kind: 'road', leg: from + 1, from };
  run.area = roadLand(from + 1);
  setRoadSense(run);
  return run;
}

/**
 * Walk on past a waystone with the warband: the run's next stretch, its first wave, the lives refilled; the roster, the bench, the gold and the
 * runes are kept. The run (cleared at its stretch's last boss) goes on.
 */
export function walkOn(run: Run): Run {
  if (run.mode?.kind !== 'road') return run;
  const leg = run.mode.leg + 1;
  run.mode = { ...run.mode, leg };
  run.stage = 1;
  run.best = 1;
  run.cleared = false;
  run.over = false;
  run.area = roadLand(leg);
  // (TEN-LIVES: a fresh ten for the new stretch)
  run.lives = 0;
  run.retries = 0;
  run.falls = 0;
  // (FIX-RULES: the record of the stretch's waves ends with it; the next stretch's begins at its first wave)
  delete run.clearLog;
  run.event = undefined;
  return run;
}
