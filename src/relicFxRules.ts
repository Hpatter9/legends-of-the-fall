// RELIC-FX (docs/notes/relic-fx.md): the kept relics' animated rarity frames and their moments, as rules (pure: no DOM, so the tests read
// it). The owner: "Make them visually interesting and animated wherever possible."
//
// The pictures are Blender strips (`tools/blender-fx/relics/`), packed into two atlases (`src/art/fx/relic/frames.webp`, `moments.webp`)
// with their manifest (`relic.json`): one row a strip, CELL px a frame. A frame is a rounded square (the Unique's a circle) round a window
// in the middle WINDOW of the cell, where the relic's own picture sits; whatever moves stays inside the cell. `relicFx.ts` draws them as
// page elements, stepped by the stylesheet (a few frames a second, never more than COOL-RUN's caps), still for reduced motion.

/** The five rarities a relic is drawn in (the kept relics' design, section 2). */
export type RelicRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'unique';
export const RARITIES: readonly RelicRarity[] = ['common', 'rare', 'epic', 'legendary', 'unique'];

/** The strips of the moments' atlas. */
export type MomentStrip = 'pulse' | 'ring' | 'burst' | 'crack' | 'ripple' | 'wisp' | 'flare';

/** The atlases' manifest, as `pack.py` writes it: each strip's row and its number of frames. */
export interface RelicFxManifest {
  cell: number;
  frames: { cols: number; strips: Record<RelicRarity, [row: number, frames: number]> };
  moments: { cols: number; strips: Record<MomentStrip, [row: number, frames: number]> };
}

/** The share of a cell the relic's window fills (90 of its 144 px): a frame drawn over an element is this much larger than it, so the
 *  window lies over the element. */
export const WINDOW = 90 / 144;
/** How far a frame stands out beyond the element it frames, as a share of the element's size on each side. */
export const FRAME_INSET = (1 / WINDOW - 1) / 2;

/** Each frame's loop: how long a picture is held (ms), and how long the loop rests on its first picture before it runs again (the Common's
 *  glint comes only now and then). The loops run at 7 to 11 pictures a second: the stylesheet steps them, far under COOL-RUN's caps. */
export const LOOP: Record<RelicRarity, { ms: number; rest: number }> = {
  common: { ms: 90, rest: 3600 },
  rare: { ms: 140, rest: 0 },
  epic: { ms: 120, rest: 0 },
  legendary: { ms: 90, rest: 0 },
  unique: { ms: 110, rest: 0 },
};

/** The picture a frame shows still (reduced motion): each strip's most telling one (the Rare at its breath's height, the Legendary's
 *  flames standing). */
export const STILL: Record<RelicRarity, number> = { common: 0, rare: 8, epic: 0, legendary: 5, unique: 0 };

/** Each rarity's light: the glow a moment takes round its pictures, so a moment on an Epic relic is lit violet. */
export const TINT: Record<RelicRarity, string> = {
  common: '#d0905a',
  rare: '#62adff',
  epic: '#b77bff',
  legendary: '#ffcf5e',
  unique: '#e6dcff',
};

/** What a loop takes, its pictures held for `ms` each then a rest; on the battery saver (or the automatic cool mode) every picture is held
 *  twice as long (half the steps a second). */
export function loopOf(rarity: RelicRarity, frames: number, saver: boolean): { ms: number; run: number; total: number } {
  const l = LOOP[rarity];
  const ms = saver ? l.ms * 2 : l.ms;
  const run = frames * ms;
  return { ms, run, total: run + (saver ? l.rest * 2 : l.rest) };
}

/** The moments the other builder (and the game) asks for. */
export type RelicMomentKind =
  /** a relic set in a socket */
  | 'set'
  /** a medallion's relic firing in a fight */
  | 'trigger'
  /** a relic ranked up (I to V: `rank`) */
  | 'rankUp'
  /** a relic unlocked: the silhouette cracks to colour (the reveal at `revealAt`) */
  | 'unlock'
  /** Karnok's Hourglass: the rewind's ripple */
  | 'rewind'
  /** The Lich King's Phylactery: the shade's wisp */
  | 'shade'
  /** The Crown of the First King: the second Decree's flare */
  | 'decree';
export const MOMENT_KINDS: readonly RelicMomentKind[] = ['set', 'trigger', 'rankUp', 'unlock', 'rewind', 'shade', 'decree'];

/** One layer of a moment: a strip played once, from `delay` ms, a picture each `ms`, at `scale` times the frame's size. */
export interface MomentLayer {
  strip: MomentStrip;
  delay: number;
  ms: number;
  scale: number;
}

/** A moment's plan: its layers, its glow, when the reveal comes (an unlock's: the page shows the relic's colours then), and when it is all
 *  over. Under reduced motion each layer is its one brightest picture, faded in and out where it stands (`still`), nothing moving. */
export interface MomentPlan {
  layers: MomentLayer[];
  tint: string;
  revealAt: number | null;
  total: number;
  still: boolean;
}

/** Each strip's brightest picture: the one a reduced-motion moment shows. */
export const PEAK: Record<MomentStrip, number> = { pulse: 0, ring: 0, burst: 3, crack: 9, ripple: 6, wisp: 6, flare: 12 };
/** How long a reduced-motion moment's still picture shows (faded in and out). */
export const STILL_MS = 600;

/** The rank-up burst grows with the rank: a I is a small star, a V a large one with a ring behind it and a second star after it. */
export function rankLayers(rank: number, pulse: MomentStrip = 'pulse'): MomentLayer[] {
  const r = Math.max(1, Math.min(5, Math.round(rank)));
  const layers: MomentLayer[] = [{ strip: 'burst', delay: 0, ms: 55, scale: 0.8 + 0.1 * r }];
  if (r >= 3) layers.unshift({ strip: pulse, delay: 0, ms: 50, scale: 1 + 0.04 * r });
  if (r >= 5) layers.push({ strip: 'burst', delay: 330, ms: 60, scale: 1.45 });
  return layers;
}

/** A moment's plan for a relic of `rarity` (its tint), by its kind. */
export function momentPlan(
  kind: RelicMomentKind,
  o: { rarity?: RelicRarity; rank?: number; reduced?: boolean; frames?: Record<MomentStrip, number> } = {},
): MomentPlan {
  const frames = o.frames ?? DEFAULT_FRAMES;
  // (the Unique's frame is round: its pulse is the round one)
  const pulse: MomentStrip = o.rarity === 'unique' ? 'ring' : 'pulse';
  let layers: MomentLayer[];
  let revealAt: number | null = null;
  switch (kind) {
    case 'set':
      layers = [{ strip: pulse, delay: 0, ms: 55, scale: 1 }];
      break;
    case 'trigger':
      // (quick and sharp, as it fires mid-fight; the frame's own size, so it never covers the next medallion)
      layers = [{ strip: pulse, delay: 0, ms: 38, scale: 1.05 }];
      break;
    case 'rankUp':
      layers = rankLayers(o.rank ?? 1, pulse);
      break;
    case 'unlock':
      layers = [
        { strip: 'crack', delay: 0, ms: 70, scale: 1 },
        { strip: 'burst', delay: 70 * 9, ms: 50, scale: 1.2 },
      ];
      // (the colours come in under the crack's flood of light)
      revealAt = 70 * 9;
      break;
    case 'rewind':
      layers = [{ strip: 'ripple', delay: 0, ms: 60, scale: 1.25 }];
      break;
    case 'shade':
      layers = [{ strip: 'wisp', delay: 0, ms: 70, scale: 1.35 }];
      break;
    case 'decree':
      layers = [
        { strip: 'flare', delay: 0, ms: 55, scale: 1.3 },
        { strip: pulse, delay: 55 * 10, ms: 45, scale: 1.1 },
      ];
      break;
  }
  const reduced = !!o.reduced;
  const total = reduced
    ? Math.max(...layers.map((l) => l.delay)) + STILL_MS
    : Math.max(...layers.map((l) => l.delay + frames[l.strip] * l.ms));
  return { layers, tint: TINT[o.rarity ?? 'legendary'], revealAt: revealAt === null ? null : reduced ? 0 : revealAt, total, still: reduced };
}

/** Each moment strip's length as `pack.py` packs it (the manifest's, kept here so the rules need no file; the test checks they agree). */
export const DEFAULT_FRAMES: Record<MomentStrip, number> = { pulse: 10, ring: 10, burst: 14, crack: 12, ripple: 14, wisp: 14, flare: 16 };

/** Where picture `k` of a row of `cols` lies, as a background position along the row (CSS %). */
export const colAt = (k: number, cols: number): number => (cols > 1 ? (k / (cols - 1)) * 100 : 0);
/** Where row `row` of `rows` lies, as a background position down the sheet (CSS %). */
export const rowAt = (row: number, rows: number): number => (rows > 1 ? (row / (rows - 1)) * 100 : 0);

/** The stylesheet's steps for one strip: its keyframes, running its `frames` pictures along the row from the first, then (with a rest)
 *  holding the first. Stepping past the last picture's place shows the first again, so a loop has no seam. */
export function stripKeyframes(name: string, frames: number, cols: number, runShare = 1): string {
  const end = colAt(frames, cols);
  if (runShare >= 1) return `@keyframes ${name}{from{background-position-x:0%}to{background-position-x:${round(end)}%}}`;
  const p = round(runShare * 100);
  return `@keyframes ${name}{0%{background-position-x:0%;animation-timing-function:steps(${frames},end)}${p}%{background-position-x:${round(end)}%}${round(p + 0.01)}%,100%{background-position-x:0%}}`;
}

const round = (n: number): number => Math.round(n * 1000) / 1000;

/** The whole stylesheet the frames and moments are drawn by: each rarity's frame class (its row, its loop, its still picture for reduced
 *  motion; held twice as long on the saver), and each moment strip's class (played once). `frameUrl`, `momentUrl`: the atlases' URLs. */
export function relicCss(m: RelicFxManifest, frameUrl: string, momentUrl: string): string {
  const fr = RARITIES.length;
  const mr = Object.keys(m.moments.strips).length;
  const out: string[] = [
    `.rfFrame{position:absolute;inset:${round(-FRAME_INSET * 100)}%;pointer-events:none;background:url(${frameUrl}) no-repeat;background-size:${m.frames.cols * 100}% ${fr * 100}%;z-index:1}`,
    `.rfBase{position:absolute;inset:${round(-FRAME_INSET * 100)}%;pointer-events:none;background:center/contain no-repeat;z-index:1}`,
    `.rfMoment{position:fixed;pointer-events:none;z-index:60;background:url(${momentUrl}) no-repeat;background-size:${m.moments.cols * 100}% ${mr * 100}%;background-position-x:0%;opacity:0}`,
    `.rfMoment.go{opacity:1}`,
  ];
  for (const r of RARITIES) {
    const [row, n] = m.frames.strips[r];
    for (const saver of [false, true]) {
      const l = loopOf(r, n, saver);
      const name = `rf-${r}${saver ? '-s' : ''}`;
      out.push(stripKeyframes(name, n, m.frames.cols, l.run / l.total));
      const sel = saver ? `.rfSaver .rfFrame.rf-${r}` : `.rfFrame.rf-${r}`;
      out.push(`${sel}{background-position-y:${round(rowAt(row, fr))}%;animation:${name} ${l.total}ms ${l.run === l.total ? `steps(${n},end)` : 'linear'} infinite}`);
    }
    out.push(`.rfFrame.rf-${r}.rfStill{animation:none;background-position-x:${round(colAt(STILL[r], m.frames.cols))}%}`);
    out.push(`@media (prefers-reduced-motion: reduce){.rfFrame.rf-${r},.rfSaver .rfFrame.rf-${r}{animation:none;background-position-x:${round(colAt(STILL[r], m.frames.cols))}%}}`);
  }
  for (const [s, [row, n]] of Object.entries(m.moments.strips) as [MomentStrip, [number, number]][]) {
    out.push(stripKeyframes(`rfm-${s}`, n, m.moments.cols));
    out.push(`.rfMoment.rfm-${s}{background-position-y:${round(rowAt(row, mr))}%}`);
    out.push(`.rfMoment.rfm-${s}.go{animation:rfm-${s} var(--rfMs) steps(${n},end) both}`);
    out.push(`.rfMoment.rfm-${s}.still{background-position-x:${round(colAt(PEAK[s], m.moments.cols))}%}`);
  }
  out.push(`@keyframes rfm-fade{0%,100%{opacity:0}30%,60%{opacity:1}}`);
  out.push(`.rfMoment.still.go{animation:rfm-fade ${STILL_MS}ms ease both}`);
  return out.join('\n');
}
