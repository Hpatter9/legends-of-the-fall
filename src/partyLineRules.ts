// PARTY-LINE (docs/notes/party-line.md): the War Council as a plain menu, with the party standing on the bar over March to battle. The
// owner: "The party making screen is cumbersome. Let's get rid of the art, and instead make it a menu that has the right amount of info
// and doesn't overcomplicate things. Since we're removing the art and we need to know who's in the party, let's make them show up on the
// bottom of the screen just above the menu, like they're standing on the main menu's bar across the bottom. They show up after being
// selected." The owner's choice of how they stand there:
//
// - March in and stand ready: a hero picked walks in from the left (its battle sheet's walk), stops at its place on the bar, gives one
//   flourish of its weapon (its attack row) and settles to its idle. A hero taken out gives a short beat where it stands and walks off
//   to the right.
// - The battle line and banner: the line stands behind the king's banner; heroes who share a trait are joined by a soft glowing link;
//   when the last place is filled all of them raise their weapons together ("Ready!": the attack frame held, a flash, a horn).
// - The battle ahead as the background: the army about to be faced is the page's ground (its land, its host in the far distance, the
//   line facing it); a hero the army is weak to glows, one it resists stands in a dim shadow.
//
// Pure: no DOM and no Pixi. `partyLine.ts` draws what this says on one small canvas; `party.ts` is the page.

import { ARMY_WEAKNESS, matchOf } from './sim/armyWeakness';
import { TRAITS, traitsOf } from './sim/traits';
import { CLASS_OF, type StarterClass } from './sim/starter';

/** What a hero on the line is doing. */
/** `poised`: PARTY-LINE 2, the party set and the ready beat given, each hero holds its class's ready pose (`POSES`) in a small loop. */
export type Phase = 'enter' | 'flourish' | 'idle' | 'shift' | 'salute' | 'leave' | 'ready' | 'poised';

/** One hero on the bar: where it stands (CSS px from the stage's left edge), where it is walking to, and for how long it has been at it. */
export interface Actor {
  kind: string;
  x: number;
  to: number;
  phase: Phase;
  /** Milliseconds in this phase. */
  t: number;
}

/** The line's timings and places. */
export const LINE = {
  /** How fast a hero walks (CSS px a second). */
  WALK: 125,
  /** Where a hero marching in starts, off the stage's left edge. */
  ENTER_FROM: -26,
  /** The beat a hero taken out gives where it stands, before it walks off. */
  SALUTE_MS: 420,
  /** How long the five hold their weapons up together. */
  READY_MS: 1100,
  /** The weapon's flourish: the attack row's frames a second. */
  ATTACK_FPS: 14,
  /** The walk's and the idle's frames a second. */
  WALK_FPS: 11,
  IDLE_FPS: 7,
  /** The banner's place, and the first hero's. */
  BANNER_X: 24,
  FIRST_X: 66,
  /** The share of the stage's width the line may take; the host stands in the far distance past it. */
  LINE_SHARE: 0.76,
} as const;

/** The king's banner (PL1, `src/art/party/kings-banner.png`): a strip of frames side by side, each a cell with the pole's foot at the bottom
 *  centre; the cloth stirs in a loop while the pole stands still. */
export const BANNER = { FRAMES: 6, W: 32, H: 96, FPS: 7 } as const;

/** The banner's frame at `now` ms: its loop at its own rate, the first frame held with reduced motion. */
export const bannerFrame = (now: number, reduced = false): number => (reduced ? 0 : Math.floor((Math.max(0, now) / 1000) * BANNER.FPS) % BANNER.FRAMES);

/** Where each of `slots` places stands on a stage `width` wide (the first just past the banner, the last short of the host). */
export function slotsX(slots: number, width: number): number[] {
  const last = Math.max(LINE.FIRST_X, width * LINE.LINE_SHARE);
  const gap = slots > 1 ? Math.min(80, (last - LINE.FIRST_X) / (slots - 1)) : 0;
  return Array.from({ length: slots }, (_, i) => Math.floor(LINE.FIRST_X + i * gap));
}

/** The line after the party changed: a hero new to it marches in from the left, one gone from it salutes and walks off, and the rest walk
 *  to their new places. With reduced motion every hero is simply in its place, and one gone is gone. */
export function syncLine(actors: readonly Actor[], picked: readonly string[], slots: number, width: number, reduced: boolean): Actor[] {
  const xs = slotsX(slots, width);
  const full = slots > 0 && picked.length === slots;
  // (a hero placed without walking stands at ease, or in its ready pose once the party is set)
  const still: Phase = full ? 'poised' : 'idle';
  const out: Actor[] = [];
  for (const a of actors.map((x) => (!full && (x.phase === 'poised' || x.phase === 'ready') ? { ...x, phase: 'idle' as Phase, t: 0 } : x))) {
    const i = picked.indexOf(a.kind);
    if (i < 0) {
      if (reduced || a.phase === 'leave') {
        if (!reduced) out.push(a);
        continue;
      }
      out.push({ ...a, phase: 'salute', t: 0, to: width + 30 });
      continue;
    }
    // (a hero leaving and picked again turns round and comes back)
    const to = xs[i];
    if (reduced) out.push({ ...a, x: to, to, phase: a.phase === 'poised' || a.phase === 'ready' || full ? still : 'idle', t: a.phase === still ? a.t : 0 });
    else if (a.phase === 'salute' || a.phase === 'leave') out.push({ ...a, to, phase: 'shift', t: 0 });
    else if (a.to !== to) out.push({ ...a, to, phase: a.phase === 'enter' ? 'enter' : 'shift', t: a.phase === 'enter' ? a.t : 0 });
    else out.push(a);
  }
  picked.forEach((kind, i) => {
    if (out.some((a) => a.kind === kind)) return;
    out.push(reduced ? { kind, x: xs[i], to: xs[i], phase: still, t: 0 } : { kind, x: LINE.ENTER_FROM, to: xs[i], phase: 'enter', t: 0 });
  });
  return out;
}

/** How long a hero's flourish lasts: its attack row once through. */
export const flourishMs = (attackFrames: number): number => Math.round((Math.max(1, attackFrames) / LINE.ATTACK_FPS) * 1000);

/** One hero `dt` ms on. `attackFrames` is its sheet's attack row's length. Returns null once a hero walking off is off the stage. */
export function stepActor(a: Actor, dt: number, attackFrames: number, width: number): Actor | null {
  const t = a.t + dt;
  const walk = (to: number): number => {
    const d = to - a.x;
    const s = (LINE.WALK * dt) / 1000;
    return Math.abs(d) <= s ? to : a.x + Math.sign(d) * s;
  };
  switch (a.phase) {
    case 'enter': {
      const x = walk(a.to);
      return x === a.to ? { ...a, x, phase: 'flourish', t: 0 } : { ...a, x, t };
    }
    case 'shift': {
      const x = walk(a.to);
      return x === a.to ? { ...a, x, phase: 'idle', t: 0 } : { ...a, x, t };
    }
    case 'flourish':
      return t >= flourishMs(attackFrames) ? { ...a, phase: 'idle', t: 0 } : { ...a, t };
    case 'salute':
      return t >= LINE.SALUTE_MS ? { ...a, phase: 'leave', t: 0 } : { ...a, t };
    case 'leave': {
      const x = walk(width + 30);
      return x >= width + 30 ? null : { ...a, x, t };
    }
    case 'ready':
      // (the beat given, each holds its class's ready pose)
      return t >= LINE.READY_MS ? { ...a, phase: 'poised', t: 0 } : { ...a, t };
    default:
      return { ...a, t };
  }
}

/** The row of the hero's sheet and the frame of it to draw now. The ready beat holds the attack row's swing at its height. */
export function frameOf(a: Actor, counts: Readonly<Record<string, number>>, now: number, hold = 0.45): { row: 'walk' | 'attack' | 'idle'; frame: number } {
  const n = (row: string) => Math.max(1, counts[row] ?? 1);
  const row: 'walk' | 'attack' | 'idle' = a.phase === 'enter' || a.phase === 'shift' || a.phase === 'leave' ? (counts.walk ? 'walk' : 'idle') : a.phase === 'flourish' || a.phase === 'ready' || a.phase === 'poised' ? (counts.attack ? 'attack' : 'idle') : 'idle';
  // (the ready pose: the attack row's wind-up, held; its loop is the breath and the glow, `poseBob`, `poseGlow`)
  if (a.phase === 'poised') return { row, frame: row === 'attack' ? Math.min(n(row) - 1, Math.floor(n(row) * hold)) : 0 };
  if (a.phase === 'ready') {
    // (up through the swing to its height, then held there)
    const up = Math.max(0, Math.floor(n(row) * 0.45));
    return { row, frame: Math.min(up, Math.floor((a.t / 1000) * LINE.ATTACK_FPS)) };
  }
  if (a.phase === 'flourish') return { row, frame: Math.min(n(row) - 1, Math.floor((a.t / 1000) * LINE.ATTACK_FPS)) };
  const fps = row === 'walk' ? LINE.WALK_FPS : LINE.IDLE_FPS;
  return { row, frame: Math.floor((now / 1000) * fps) % n(row) };
}

/** Where a frame lies in its sheet (cells across, rows down): a row longer than the sheet is wide carries on along the next line, as the
 *  battle's own frames are cut (`sheets.ts`). */
export function cellOf(rows: readonly string[], row: string, frame: number, perRow: number): { col: number; line: number } {
  const per = Math.max(1, perRow);
  return { col: frame % per, line: Math.max(0, rows.indexOf(row)) + Math.floor(frame / per) };
}

/** Whether a hero faces the host (right) or the way it is walking: the line faces the battle ahead, but a hero walks the way it goes. */
export const facesRight = (a: Actor): boolean => !((a.phase === 'shift' || a.phase === 'enter') && a.to < a.x);

/** The "Ready!" beat: the party has just become full (the last place filled now, not on opening the page already full). */
export const readyBeat = (before: number, after: number, slots: number): boolean => slots > 0 && before < slots && after === slots;

/** Whether every hero of the party has reached its place (none walking in or along the line): the ready beat waits for this. */
export const settled = (actors: readonly Actor[]): boolean => actors.every((a) => a.phase !== 'enter' && a.phase !== 'shift');

/** Every hero standing still in its place takes up the ready pose together. Heroes still walking in join it as they arrive (they flourish). */
export const raiseAll = (actors: readonly Actor[]): Actor[] => actors.map((a) => (a.phase === 'idle' || a.phase === 'flourish' ? { ...a, phase: 'ready', t: 0 } : a));

/** Whether anything on the line is moving (the stage draws at the full rate), or it only breathes (a slow rate is enough). */
export const moving = (actors: readonly Actor[]): boolean => actors.some((a) => a.phase !== 'idle' && a.phase !== 'poised');

/** The soft links between heroes who share a trait: one per pair of neighbours in the line who share it (the line's order), the traits
 *  shared by the most heroes first, at most `most` of them (so the line is never a tangle). */
export function traitLinks(line: readonly string[], most = 3): { a: string; b: string; trait: string }[] {
  const by = new Map<string, string[]>();
  for (const k of line) for (const t of traitsOf(k)) by.set(t, [...(by.get(t) ?? []), k]);
  const shared = [...by.entries()].filter(([, ks]) => ks.length > 1).sort((x, y) => y[1].length - x[1].length || x[0].localeCompare(y[0]));
  const out: { a: string; b: string; trait: string }[] = [];
  for (const [trait, ks] of shared.slice(0, most)) for (let i = 1; i < ks.length; i++) out.push({ a: ks[i - 1], b: ks[i], trait });
  return out;
}

/** A hero's mark against the army faced: 'weak' (it hits a weakness: a glow), 'resist' (it is resisted: a dim shadow), or none. */
export function markOf(army: string | undefined, kind: string): 'weak' | 'resist' | '' {
  if (!ARMY_WEAKNESS.on || !army) return '';
  return matchOf(army, kind) ?? '';
}

// --- the list's pages (it pages, never scrolls) ---

/** How many rows a page holds in a list box `height` px tall with rows `rowH` px tall (one at the least). */
export const perPage = (height: number, rowH: number): number => Math.max(1, Math.floor((height + 0.5) / rowH));

/** How many pages `n` rows make. */
export const pageCount = (n: number, per: number): number => Math.max(1, Math.ceil(n / Math.max(1, per)));

/** A page number kept in range. */
export const clampPage = (page: number, n: number, per: number): number => Math.max(0, Math.min(pageCount(n, per) - 1, page));

/** The rows of one page. */
export const pageOf = <T>(rows: readonly T[], page: number, per: number): T[] => rows.slice(clampPage(page, rows.length, per) * per, clampPage(page, rows.length, per) * per + per);

/** The least sideways pull that turns a page, and the most it may wander up or down and still count. */
export const SWIPE = { MIN: 42, SLANT: 0.8 } as const;

/** The page a swipe lands on: a pull left turns forward, a pull right turns back; a short or slanting one stays. */
export function swipeTo(dx: number, dy: number, page: number, pages: number): number {
  if (Math.abs(dx) < SWIPE.MIN || Math.abs(dy) > Math.abs(dx) * SWIPE.SLANT) return page;
  return Math.max(0, Math.min(pages - 1, page + (dx < 0 ? 1 : -1)));
}

/** The page a hero's row is on (to open the list where a hero is), or 0. */
export const pageWith = <T>(rows: readonly T[], item: T, per: number): number => Math.max(0, Math.floor(Math.max(0, rows.indexOf(item)) / Math.max(1, per)));

/** The Trait perks in one line: the perks awake by name, then how many traits are part-way to their first tier ("Yokai, Frontier · 2
 *  part-way"). (LOOSE-ENDS: one name for the rule, "Trait perks", where the Council said "Bonds of battle" and "building".) */
export function bondsLine(counts: readonly { trait: { name: string }; active: boolean }[]): string {
  const on = counts.filter((c) => c.active).map((c) => c.trait.name);
  const building = counts.length - on.length;
  if (!counts.length) return 'None yet: heroes who share a trait wake its perk';
  return `${on.length ? on.join(', ') : 'None awake'}${building ? ` · ${building} part-way` : ''}`;
}

// --- PARTY-LINE 2: the links' words, the ready poses, the sliding grid ---

/** Each link's words, once a trait: its name and how many of the party share it ("Holy ×3"), set on the middle link of its chain. */
export function linkLabels(line: readonly string[], most = 3): { trait: string; text: string; a: string; b: string }[] {
  const links = traitLinks(line, most);
  const traits = [...new Set(links.map((l) => l.trait))];
  return traits.map((t) => {
    const chain = links.filter((l) => l.trait === t);
    const mid = chain[Math.floor((chain.length - 1) / 2)];
    return { trait: t, text: `${TRAITS[t]?.name ?? t} ×${chain.length + 1}`, a: mid.a, b: mid.b };
  });
}

/** The key under the bar, once any link is drawn. */
export const LINK_KEY = 'Lines join heroes who share a trait perk';

/** A class's ready pose: how far into its attack row the wind-up is held (a share of the row), and the light it holds. */
export interface Pose {
  hold: number;
  /** `glint`: a weapon readied, a spark on its edge; `nock`: an arrow drawn, a gleam at its head; `charge`: a spell gathering at the
   *  hands; `holy`: holy light raised over the head. */
  glow: 'glint' | 'nock' | 'charge' | 'holy';
  colour: string;
}

export const POSES: Readonly<Record<StarterClass, Pose>> = {
  front: { hold: 0.3, glow: 'glint', colour: '#e6efff' },
  striker: { hold: 0.3, glow: 'glint', colour: '#fff0c8' },
  shooter: { hold: 0.5, glow: 'nock', colour: '#ffd98a' },
  caster: { hold: 0.35, glow: 'charge', colour: '#b98cff' },
  support: { hold: 0.35, glow: 'holy', colour: '#ffe7a0' },
};

/** A hero's ready pose, by the class on its card (a hero with none readies its weapon). */
export const poseOf = (kind: string): Pose => POSES[CLASS_OF[kind] ?? 'striker'];

/** The pose's breath: a pixel up and down, slow (still with reduced motion). */
export const poseBob = (t: number, reduced = false): number => (reduced ? 0 : Math.round(Math.sin(t / 520)));

/** The pose's light, 0 to 1: a charge that swells and ebbs; a glint that flashes now and then; steady with reduced motion. */
export function poseGlow(p: Pose, t: number, reduced = false): number {
  if (reduced) return p.glow === 'glint' ? 0 : 0.8;
  if (p.glow === 'glint') return Math.max(0, Math.sin(t / 380)) ** 8;
  return 0.6 + 0.4 * Math.sin(t / 300);
}

/** Where the pose's light is, from the hero's feet, in figure heights, facing right (`x` forward, `y` up). */
export const glowSpot = (p: Pose): { x: number; y: number } =>
  p.glow === 'holy' ? { x: 0, y: 1.08 } : p.glow === 'charge' ? { x: 0.3, y: 0.55 } : p.glow === 'nock' ? { x: 0.45, y: 0.62 } : { x: 0.36, y: 0.78 };

/** The grid's shape in a box `w` x `h`: three or four tiles across, as many rows as fit but three at most (so a tile stays tall enough
 *  for a big figure, and every phone pages the same twelve), one at the least. */
export function gridShape(w: number, h: number, tileW = 78, tileH = 72, most = 3): { cols: number; rows: number } {
  return { cols: Math.max(3, Math.min(4, Math.floor(w / tileW))), rows: Math.max(1, Math.min(most, Math.floor(h / tileH))) };
}

/** The strip's offset while a finger drags it (px): it follows the finger, with a give past the first and last page. */
export function dragOffset(page: number, dx: number, pages: number, width: number): number {
  const base = -page * width;
  const past = (page === 0 && dx > 0) || (page === pages - 1 && dx < 0);
  return base + (past ? dx * 0.3 : dx);
}

/** The page a drag lets go on: past a fifth of the page, or a flick (fast enough), turns it; anything less springs back. */
export function dragSettle(page: number, dx: number, ms: number, pages: number, width: number): number {
  const flick = Math.abs(dx) > 24 && Math.abs(dx) / Math.max(1, ms) > 0.5;
  const turn = Math.abs(dx) > width * 0.2 || flick;
  return turn ? Math.max(0, Math.min(pages - 1, page + (dx < 0 ? 1 : -1))) : page;
}

/** PARTY-LINE 2: the links' plates laid low, at the line's feet: each between the two heroes it joins, on one of `rows` rows (the
 *  first at foot level, the next just over it), so the faces and "Ready!" stay clear. The labels come strongest first; a plate that
 *  finds no room on any row is not drawn, and the last plate drawn says how many are left out ("Beast ×2 +1"). `width` measures a text. */
export function layPlates(labels: readonly { text: string; x: number }[], width: (text: string) => number, rows = 2, gap = 4): { text: string; x: number; row: number }[] {
  const out: { text: string; x: number; row: number; w: number }[] = [];
  let left = 0;
  for (const l of labels) {
    const w = width(l.text);
    const row = Array.from({ length: rows }, (_, r) => r).find((r) => out.every((p) => p.row !== r || Math.abs(p.x - l.x) >= (p.w + w) / 2 + gap));
    if (row === undefined) left++;
    else out.push({ text: l.text, x: l.x, row, w });
  }
  if (left && out.length) out[out.length - 1].text += ` +${left}`;
  return out.map(({ text, x, row }) => ({ text, x, row }));
}

/** PARTY-LINE 2: a tile's figure, crisp: the whole number of device pixels to an art pixel that brings a figure `boxH` art pixels tall
 *  nearest `target` CSS px, but never past `maxW` x `maxH`. Where even one device pixel to an art pixel is too big (a big sheet on a
 *  screen of one or two device pixels to the CSS pixel), the figure is shrunk to fit instead: it is never cut. Returns the scale and the
 *  CSS size it makes. */
export function wholeScale(boxW: number, boxH: number, target: number, maxW: number, maxH: number, dpr: number): { k: number; w: number; h: number } {
  const d = Math.max(1, dpr);
  const bw = Math.max(1, boxW);
  const bh = Math.max(1, boxH);
  let k = Math.max(1, Math.round((target * d) / bh));
  while (k > 1 && ((bh * k) / d > maxH || (bw * k) / d > maxW)) k--;
  if ((bh * k) / d > maxH || (bw * k) / d > maxW) k = Math.min((maxH * d) / bh, (maxW * d) / bw);
  return { k, w: (bw * k) / d, h: (bh * k) / d };
}
