// BOSS-ENTRANCE (docs/notes/boss-entrance.md): a boss's arrival on its wave. The owner: "I'd like to have the bosses arrive in the final
// wave, the first time, with a bit more of a dramatic entrance. Like slowly walking out with their name up and a quote under them. The
// camera panning to them and following them. They walk out and flex/roar/do an attack to show off. The screen shakes a little and shows
// their name. It will feel very cinematic."
//
// The full entrance, the first time a save meets a boss (its id kept in `Meta.entrances`), about 7.5 s:
//
//   bars     letterbox bars slide in, the page's HUD fades, the music sinks to a low drone; the camera is on the party
//   pan      the camera pans from the party to the board's far edge, where the boss will come out (its length by the way: `travelMs`)
//   walk     the boss walks slowly out of the far rim onto its tile, the camera following it; the wave's other foes step aside
//   flex     on its tile it shows off: its attack (or its strongest skill's cast) as a roar. At the impact: dust, a crack under it, a shake,
//            the title card lands (its name, an epithet, a quote), the land darkens, the boss track hits and the heroes brace
//   card     the card holds
//   out      the card and the bars slide away, the HUD comes back
//
// Every later meeting is the short version (about 1.5 s: the card and the shake, the camera on the boss, no walk); Settings, "Boss
// entrances", can make every one short, or turn them off. OWNER-LIST A (docs/notes/owner-list-a.md; the owner: "Final boss of a run always
// walks in with the boss intro."): the boss of a run's last wave (an army's, a Daily's, a Trial's, a quest's or a muster's) walks in with
// the full entrance every time, met before or not, unless Settings says Short (the short one) or Off (none). A tap skips to the end. Reduced motion: no pan (the camera cuts), no walk (the
// boss fades in on its tile), no shake, and the card fades in.
//
// Pure: no DOM, no Pixi, no clock of its own. The battle is never touched: the boss walks as a staged pose of its sprite.

import { travelMs } from './ultCameraRules';
import type { Room } from './ultCameraRules';

/** The setting: a full entrance the first time and a short one after; always short; or none. */
export type EntranceSetting = 'full' | 'short' | 'off';
export const ENTRANCE_SETTINGS: readonly EntranceSetting[] = ['full', 'short', 'off'];
/** What plays: the full entrance, the short one, or nothing. */
export type EntranceMode = 'full' | 'short' | 'none';

/** What plays for a boss: the setting, whether this save has met it before, whether a film has just introduced it (a story film for an
 *  army's first boss: the short version follows it, never the walk again), and whether it is the boss of the run's last wave (OWNER-LIST
 *  A: it walks in with the full entrance every time, seen or not). */
export function entranceMode(setting: EntranceSetting | undefined, seen: boolean, filmJustPlayed = false, finalBoss = false): EntranceMode {
  const s = setting ?? 'full';
  if (s === 'off') return 'none';
  if (s === 'short' || filmJustPlayed) return 'short';
  if (finalBoss) return 'full';
  return seen ? 'short' : 'full';
}

/** A run's last wave as the waves say it (`waveArmyOf(run).waves`): the fighter id of its boss (a boss wave's first foe) when `stage` is the
 *  run's last wave and that wave holds its final boss; else null (an endless run, a mid-boss, a wave before the last). */
export function finalBossOf(waves: readonly { foes: readonly string[]; boss?: 'mid' | 'final' }[] | undefined, stage: number): string | null {
  if (!waves?.length || stage !== waves.length) return null;
  const w = waves[stage - 1];
  return w.boss === 'final' && w.foes.length ? w.foes[0] : null;
}

/** The key a boss is kept under: its fighter id; a quest battle's own boss by its battle; an elite by its id; a nemesis by its own id. */
export function entranceKey(o: { def: string; quest?: string; elite?: string; nemesis?: number }): string {
  if (o.nemesis !== undefined) return `nem:${o.nemesis}`;
  if (o.quest) return `quest:${o.quest}`;
  if (o.elite) return `elite:${o.elite}`;
  return o.def;
}

/** Whether a save has met a boss (an old save has met none). */
export const hasMet = (seen: readonly string[] | undefined, key: string): boolean => !!seen?.includes(key);
/** The list with a boss met (once). */
export const withMet = (seen: readonly string[] | undefined, key: string): string[] => (hasMet(seen, key) ? [...seen!] : [...(seen ?? []), key]);

/** The full entrance's timings (ms), but for the pan's length, which is the way's (`timeline`). */
export const ENTRANCE = {
  BARS_MS: 450,
  /** The pan's length, between these (`travelMs` asked with the slower pace below). */
  PAN_MIN: 700,
  PAN_MAX: 1250,
  /** A slow, deliberate walk. */
  WALK_MS: 3000,
  /** The flex, and when in it the impact lands (its attack's blow). */
  FLEX_MS: 1100,
  IMPACT_IN_FLEX: 480,
  /** The card's hold after the impact, and the slide away. */
  HOLD_MS: 1900,
  OUT_MS: 550,
  /** How far beyond the far edge the boss comes out from (tiles). */
  ENTRY_TILES: 3,
  /** The camera's zoom on the boss through the walk and the flex, over the layout's own (`Room.base`). */
  BOSS_ZOOM: 2,
  /** The shake at the impact (the fight's trauma, 0 to 1): a little, as the owner asks. */
  SHAKE: 0.55,
  /** How much the land darkens under the card (0 to 1). */
  DARK: 0.28,
  /** The short version: the card lands, holds, goes. */
  SHORT_IMPACT: 150,
  SHORT_MS: 1500,
  SHORT_OUT_MS: 300,
  /** A foe beside the boss's way steps this far aside (world px), within this reach of it (world px). */
  ASIDE_PX: 12,
  ASIDE_REACH: 40,
  /** The landing blow (the earth's rendered crash) is played from this frame: its first two are its dust gathering into a solid dome,
   *  which under a boss's feet read as a bowl standing on the ground. */
  IMPACT_FROM: 2,
  /** FREEZE-FIX: no entrance outlives this (ms of the page's clock), whatever happens: it ends and the deploy goes on. */
  LIMIT_MS: 12000,
};

/** A world point. */
export interface Pt {
  x: number;
  y: number;
}

/** The moments of one entrance (ms from its start). */
export interface Timeline {
  mode: Exclude<EntranceMode, 'none'>;
  panAt: number;
  walkAt: number;
  flexAt: number;
  impact: number;
  outAt: number;
  end: number;
}

/** The pan's length: the way from the party to the far edge on the screen, at the travel's pace, a little slower for a stately pan. */
export function panMs(from: Pt, to: Pt, room: Room): number {
  const t = travelMs({ cx: from.x, cy: from.y }, { cx: to.x, cy: to.y, zoom: 1 }, room) * 1.4;
  return Math.round(Math.min(ENTRANCE.PAN_MAX, Math.max(ENTRANCE.PAN_MIN, t)));
}

/** The moments of a full or a short entrance (`pan`, the pan's length, for a full one). */
export function timeline(mode: Exclude<EntranceMode, 'none'>, pan = ENTRANCE.PAN_MIN): Timeline {
  if (mode === 'short') {
    const E = ENTRANCE;
    return { mode, panAt: 0, walkAt: 0, flexAt: 0, impact: E.SHORT_IMPACT, outAt: E.SHORT_MS - E.SHORT_OUT_MS, end: E.SHORT_MS };
  }
  const panAt = ENTRANCE.BARS_MS;
  const walkAt = panAt + pan;
  const flexAt = walkAt + ENTRANCE.WALK_MS;
  const impact = flexAt + ENTRANCE.IMPACT_IN_FLEX;
  const outAt = impact + ENTRANCE.HOLD_MS;
  return { mode, panAt, walkAt, flexAt, impact, outAt, end: outAt + ENTRANCE.OUT_MS };
}

/** The beat at `t` ms. */
export type Beat = 'bars' | 'pan' | 'walk' | 'flex' | 'card' | 'out' | 'done';
export function beatAt(tl: Timeline, t: number): Beat {
  if (t >= tl.end) return 'done';
  if (t >= tl.outAt) return 'out';
  if (tl.mode === 'short') return 'card';
  if (t >= tl.impact && t >= tl.flexAt + ENTRANCE.FLEX_MS) return 'card';
  if (t >= tl.flexAt) return 'flex';
  if (t >= tl.walkAt) return 'walk';
  if (t >= tl.panAt) return 'pan';
  return 'bars';
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (k: number) => k * k * (3 - 2 * k);

/** How far along its walk the boss is (0 at the entry, 1 on its tile): a steady walk, easing to a stop over its last steps. A short entrance,
 *  or reduced motion, never walks: it is on its tile. */
export function walkAt(tl: Timeline, t: number, reduced: boolean): number {
  if (tl.mode === 'short' || reduced) return 1;
  const k = clamp01((t - tl.walkAt) / ENTRANCE.WALK_MS);
  // (linear for the first 80%, then easing out: the last steps slow, it plants its feet)
  return k < 0.8 ? k * 0.85 / 0.8 : 0.85 + 0.15 * (1 - (1 - (k - 0.8) / 0.2) ** 2);
}

/** The boss's place on its walk (world px): from the entry to its tile. */
export const walkPoint = (entry: Pt, tile: Pt, k: number): Pt => ({ x: entry.x + (tile.x - entry.x) * k, y: entry.y + (tile.y - entry.y) * k });

/** How seen the boss is (0 to 1): hidden before its walk (it has not come out yet), faded in as it steps out of the rim; with reduced motion,
 *  faded in on its tile over the walk's first part. */
export function bossAlpha(tl: Timeline, t: number, reduced: boolean): number {
  if (tl.mode === 'short') return 1;
  if (reduced) return clamp01((t - tl.walkAt) / 600);
  return t < tl.walkAt ? 0 : clamp01((t - tl.walkAt) / 500);
}

/** How far through its flex the boss is (0 to 1; null outside it): its attack's row, played once. */
export function flexAt(tl: Timeline, t: number): number | null {
  if (tl.mode === 'short' || t < tl.flexAt || t >= tl.flexAt + ENTRANCE.FLEX_MS) return null;
  return (t - tl.flexAt) / ENTRANCE.FLEX_MS;
}

/** The camera at `t` (world px and zoom over the layout's own): on the party through the bars; panning to the far edge; following the boss
 *  through its walk and its flex; held there through the card. Reduced motion cuts instead of panning. A short entrance holds on the boss. */
export function camAt(tl: Timeline, t: number, o: { party: Pt; entry: Pt; tile: Pt; reduced: boolean; startZoom: number }): Pt & { zoom: number } {
  const Z = ENTRANCE.BOSS_ZOOM;
  if (tl.mode === 'short') return { ...o.tile, zoom: Z };
  if (o.reduced) return t < tl.walkAt ? { ...o.party, zoom: o.startZoom } : { ...o.tile, zoom: Z };
  if (t < tl.panAt) return { ...o.party, zoom: o.startZoom };
  if (t < tl.walkAt) {
    const k = smooth(clamp01((t - tl.panAt) / Math.max(1, tl.walkAt - tl.panAt)));
    return { x: o.party.x + (o.entry.x - o.party.x) * k, y: o.party.y + (o.entry.y - o.party.y) * k, zoom: o.startZoom + (Z - o.startZoom) * k };
  }
  const p = walkPoint(o.entry, o.tile, walkAt(tl, t, false));
  return { ...p, zoom: Z };
}

/** The shake at `t`: a jolt at the impact (none with the screen kept still). */
export const shakeAt = (tl: Timeline, t: number, reduced: boolean, lastT: number): number => (!reduced && lastT < tl.impact && t >= tl.impact ? ENTRANCE.SHAKE : 0);

/** The letterbox bars (0 to 1: how far in). A short entrance has none. */
export function barsAt(tl: Timeline, t: number): number {
  if (tl.mode === 'short') return 0;
  if (t >= tl.outAt) return 1 - clamp01((t - tl.outAt) / (tl.end - tl.outAt));
  return smooth(clamp01(t / ENTRANCE.BARS_MS));
}

/** The title card: 'off' before the impact, 'in' from it, 'out' as it slides away. */
export const cardAt = (tl: Timeline, t: number): 'off' | 'in' | 'out' => (t < tl.impact ? 'off' : t < tl.outAt ? 'in' : 'out');

/** How much the land is darkened (0 to `DARK`): from the impact, lifting as the card goes. */
export function darkAt(tl: Timeline, t: number): number {
  if (t < tl.impact) return 0;
  const on = clamp01((t - tl.impact) / 350);
  const off = t >= tl.outAt ? clamp01((t - tl.outAt) / Math.max(1, tl.end - tl.outAt)) : 0;
  return ENTRANCE.DARK * on * (1 - off);
}

/** How braced the heroes are (0 to 1): from the impact to the end. */
export function braceAt(tl: Timeline, t: number): number {
  if (t < tl.impact) return 0;
  const on = clamp01((t - tl.impact) / 250);
  const off = t >= tl.outAt ? clamp01((t - tl.outAt) / Math.max(1, tl.end - tl.outAt)) : 0;
  return on * (1 - off);
}

/** How far a foe standing at `foe` steps aside (world px, its sign the side away from the boss) while the boss is at `boss`: the nearer,
 *  the further, and only beside the way (a foe ahead of or behind the boss holds). */
export function asideAt(foe: Pt, boss: Pt): number {
  const dx = foe.x - boss.x;
  const d = Math.hypot(dx, foe.y - boss.y);
  if (d >= ENTRANCE.ASIDE_REACH) return 0;
  return Math.sign(dx || 1) * ENTRANCE.ASIDE_PX * (1 - d / ENTRANCE.ASIDE_REACH);
}

/** Which way the boss faces on the screen (1 right, -1 left): along its walk, then towards the party for its flex. */
export const faceTo = (from: Pt, to: Pt, fallback: 1 | -1 = -1): 1 | -1 => (Math.abs(to.x - from.x) < 2 ? fallback : to.x > from.x ? 1 : -1);

/** The entry tile: beyond the far edge (row 0 is the far one), on the boss's own column. */
export const entryTile = (u: number, v: number): { u: number; v: number } => ({ u, v: Math.min(v, 0) - ENTRANCE.ENTRY_TILES });

/** Whether an entrance may begin: the march's hand-over done and the screen at rest (MARCH-STAYS, MARCH-STUTTER), nothing else on it. */
export const mayBegin = (o: { marching: boolean; quiet: boolean; held: boolean }): boolean => !o.marching && o.quiet && !o.held;
