// STAMINA (docs/notes/stamina.md; the owner: "Let's add a stamina resource. It will be needed to play the game. Like one run in the army
// takes 1/wave. It'll be another resource we can add to the store."): what a run costs to play, how it comes back, and what refills it.
// Every number is here, behind one switch (`STAMINA.on`: off, nothing is charged, shown or sold, and a save's record waits untouched).
//
// - 1 a wave, taken as the wave's fight begins (`chargeWave`), once a wave: the keep holds how far each run has paid, so a page closed or
//   a wave opened again never pays twice, and a wave never fought is never paid for.
// - A run starts only with enough for all its waves (`canStart`); one begun is never stopped: short of a wave's price it takes what is left.
// - It comes back by the device's clock, open or shut, with no connection (`settleStamina`), up to `CAP`. A refill or a gift may lift it over;
//   it then waits until it is under again.
// - Each new king's level fills the bar, wherever the level came from.
// Pure: no Pixi, no DOM, no clock: the page passes `Date.now()` and the day.

import type { Meta } from './meta';
import type { RunMode } from './run';
import { kingLevel } from './king';
import { ownedCount } from './unlock';
import { PRICE_GROW } from './chestShop';
import { STRETCH } from './road';

export const STAMINA = {
  /** The one switch. */
  on: true,
  /** A full bar. */
  CAP: 120,
  /** One comes back this often (ms). */
  EVERY_MS: 3 * 60_000,
  /** What a wave costs. */
  WAVE: 1,
  /** What one refill gives. It may go over the cap. */
  REFILL: 120,
  /** The crowns of the day's refills in turn, before the price grows with the heroes owned (as the chests' does, `PRICE_GROW`). */
  CROWNS: [600, 1200, 2400] as readonly number[],
  /** The ravens of the day's refills in turn. */
  STONES: [2, 4, 6] as readonly number[],
  /** The most a save can hold, however many refills are bought (a damaged number is brought down to it). */
  MOST: 9999,
};

/** What each mode costs. `wave`: `WAVE` for each. `free`: nothing. */
export const STAMINA_MODES: Readonly<Record<RunMode['kind'], 'wave' | 'free'>> = {
  army: 'wave',
  // (a road run is asked for the waves to its next waystone as it sets out, and pays a wave at a time however far it walks)
  road: 'wave',
  // (the day's own is once a day, and a practice pays nothing, so it costs nothing)
  daily: 'free',
  // (THE FALL: a new save's first fight)
  fall: 'free',
  // (a quest battle says "Losing costs nothing", and starts again by itself; the Muster comes seldom and is three waves)
  quest: 'free',
  muster: 'free',
};

/** The two save slots whose runs can cost: the armies' (the Daily shares it) and the road's. */
export type StaminaSlot = 'army' | 'road';
export interface StaminaRun {
  /** The run's seed: a record of another run says nothing of this one. */
  seed: number;
  /** The last wave paid for (a road run's stage along the whole road). */
  wave: number;
  /** What the run has paid in all. */
  paid: number;
}
export interface StaminaMeta {
  n: number;
  /** The device's time the next one is counted from (ms). */
  at: number;
  /** The highest king's level that has filled the bar. */
  king: number;
  /** The runs under way that pay, by slot. A run with no record here is free: one from before stamina, the guided run, a Daily. */
  runs?: Partial<Record<StaminaSlot, StaminaRun>>;
  /** The first army run lost has been given back. */
  forgiven?: true;
  /** The refills bought on a day (yyyymmdd). */
  bought?: { day: number; crowns: number; stones: number };
}

const whole = (x: unknown, most: number): number => (typeof x === 'number' && Number.isFinite(x) ? Math.min(most, Math.max(0, Math.floor(x))) : 0);

/** A saved record that is sane; undefined (a save from before stamina, or a damaged one) begins full. */
export function readStamina(raw: unknown): StaminaMeta | undefined {
  const r = raw as Partial<StaminaMeta> | null | undefined;
  if (!r || typeof r !== 'object' || typeof r.n !== 'number' || !Number.isFinite(r.n) || typeof r.at !== 'number' || !Number.isFinite(r.at)) return undefined;
  const out: StaminaMeta = { n: whole(r.n, STAMINA.MOST), at: r.at, king: Math.max(1, whole(r.king, 999)) };
  for (const slot of ['army', 'road'] as const) {
    const x = r.runs?.[slot];
    if (x && typeof x.seed === 'number' && Number.isFinite(x.seed)) (out.runs ??= {})[slot] = { seed: x.seed, wave: whole(x.wave, 1e6), paid: whole(x.paid, 1e6) };
  }
  if (r.forgiven === true) out.forgiven = true;
  const b = r.bought;
  if (b && typeof b.day === 'number' && /^\d{8}$/.test(String(b.day))) out.bought = { day: b.day, crowns: whole(b.crowns, STAMINA.CROWNS.length), stones: whole(b.stones, STAMINA.STONES.length) };
  return out;
}

/** The save's stamina brought up to `now`: what the clock has given back, and a full bar for a new king's level. A save with none starts
 *  full. A clock behind the last count only starts the wait again from now: nothing is taken, and the refill never stands still. */
export function settleStamina(m: Meta, now: number): StaminaMeta {
  const s = (m.stamina ??= { n: STAMINA.CAP, at: now, king: kingLevel(m) });
  const { CAP, EVERY_MS } = STAMINA;
  if (s.n < CAP && now > s.at) {
    const back = Math.floor((now - s.at) / EVERY_MS);
    s.n = Math.min(CAP, s.n + back);
    s.at += back * EVERY_MS;
  }
  const level = kingLevel(m);
  if (level > s.king) {
    s.king = level;
    s.n = Math.max(s.n, CAP);
  }
  if (s.n >= CAP || s.at > now) s.at = now;
  return s;
}
export const staminaOf = (m: Meta, now: number): number => settleStamina(m, now).n;

/** The time to the next one, and to a full bar (ms; 0 when it is full or over). */
export function staminaWait(m: Meta, now: number): { next: number; full: number } {
  const s = settleStamina(m, now);
  if (s.n >= STAMINA.CAP) return { next: 0, full: 0 };
  const next = STAMINA.EVERY_MS - (now - s.at);
  return { next, full: next + (STAMINA.CAP - s.n - 1) * STAMINA.EVERY_MS };
}

/** What a run of `waves` waves costs to start: 0 when it is free. `guided`: a new save's guided run. */
export function runCost(mode: RunMode | undefined, waves: number, guided = false): number {
  return !STAMINA.on || !mode || guided || STAMINA_MODES[mode.kind] === 'free' ? 0 : waves * STAMINA.WAVE;
}
/** A road run sets out with enough for the waves to its next waystone. */
export const roadCost = (): number => runCost({ kind: 'road' } as RunMode, STRETCH);
export const canStart = (m: Meta, cost: number, now: number): boolean => cost <= 0 || staminaOf(m, now) >= cost;

export const slotOf = (mode: RunMode | undefined): StaminaSlot | null => (mode?.kind === 'road' ? 'road' : mode?.kind === 'army' || mode?.kind === 'daily' ? 'army' : null);

/** A run begins (never one taken up again): its slot's record starts afresh, nothing paid; a free run leaves none. `wave`: the one it
 *  begins at. */
export function beginStamina(m: Meta, slot: StaminaSlot | null, seed: number, wave: number, cost: number, now: number): void {
  if (!STAMINA.on || !slot) return;
  const s = settleStamina(m, now);
  if (cost > 0) (s.runs ??= {})[slot] = { seed, wave: wave - 1, paid: 0 };
  else if (s.runs) delete s.runs[slot];
}

/** A wave's fight begins: its price is taken, once. Returns what was taken (0: free, paid already, or the bar is empty). */
export function chargeWave(m: Meta, slot: StaminaSlot | null, seed: number, wave: number, now: number): number {
  const run = STAMINA.on && slot ? m.stamina?.runs?.[slot] : undefined;
  if (!run || run.seed !== seed || wave <= run.wave) return 0;
  const s = settleStamina(m, now);
  const cost = Math.min(s.n, STAMINA.WAVE);
  s.n -= cost;
  run.wave = wave;
  run.paid += cost;
  return cost;
}

/** LAST-WAVE RETRY: the wave last paid for is to be fought again, and costs as any wave does: it is owed once more. */
export function oweAgain(m: Meta, slot: StaminaSlot | null, seed: number, wave: number): void {
  const run = STAMINA.on && slot ? m.stamina?.runs?.[slot] : undefined;
  if (run && run.seed === seed) run.wave = Math.min(run.wave, wave - 1);
}

/** An army run is lost: the save's first gives back all it took. Returns what came back. */
export function forgiveFirstLoss(m: Meta, seed: number, now: number): number {
  const run = STAMINA.on ? m.stamina?.runs?.army : undefined;
  if (!run || run.seed !== seed || m.stamina!.forgiven) return 0;
  const s = settleStamina(m, now);
  const back = run.paid;
  s.n = Math.min(STAMINA.MOST, s.n + back);
  s.forgiven = true;
  delete s.runs!.army;
  return back;
}

/** Stamina given (a refill, a gift): it may go over the cap. */
export function giveStamina(m: Meta, n: number, now: number): void {
  const s = settleStamina(m, now);
  s.n = Math.min(STAMINA.MOST, s.n + n);
}

export type RefillKind = 'crowns' | 'stones';
export const refillsSold = (m: Meta, kind: RefillKind, day: number): number => (m.stamina?.bought?.day === day ? m.stamina.bought[kind] : 0);
export const refillStock = (kind: RefillKind): number => (kind === 'crowns' ? STAMINA.CROWNS : STAMINA.STONES).length;
export const refillsLeft = (m: Meta, kind: RefillKind, day: number): number => Math.max(0, refillStock(kind) - refillsSold(m, kind, day));
/** What the day's next refill costs, or null when the day's are gone. */
export function refillPrice(m: Meta, kind: RefillKind, day: number): number | null {
  const base = (kind === 'crowns' ? STAMINA.CROWNS : STAMINA.STONES)[refillsSold(m, kind, day)];
  if (base === undefined) return null;
  return kind === 'stones' ? base : Math.round((base * (1 + PRICE_GROW * Math.max(0, ownedCount(m) - 3))) / 50) * 50;
}
const purse = (m: Meta, kind: RefillKind): number => (kind === 'crowns' ? m.crowns : m.stones ?? 0);
/** What more of the purse the next refill wants (0: it can be bought; null: none left today). */
export function refillShort(m: Meta, kind: RefillKind, day: number): number | null {
  const p = refillPrice(m, kind, day);
  return p === null ? null : Math.max(0, p - purse(m, kind));
}
/** Buy the day's next refill; false (nothing changed) when it is too dear or none is left. */
export function buyRefill(m: Meta, kind: RefillKind, day: number, now: number): boolean {
  const price = refillPrice(m, kind, day);
  if (!STAMINA.on || price === null || purse(m, kind) < price) return false;
  if (kind === 'crowns') m.crowns -= price;
  else m.stones = (m.stones ?? 0) - price;
  giveStamina(m, STAMINA.REFILL, now);
  const s = m.stamina!;
  if (s.bought?.day !== day) s.bought = { day, crowns: 0, stones: 0 };
  s.bought[kind]++;
  return true;
}
