// CINE-PAINTED: the story films shown as painted motion-comic panels made for an upright phone (the owner: "The cut scenes are still
// terrible. How can we make them better? We still have the ones for the Eidolon."; docs/notes/cine-painted.md). The same scripts, the
// same director (`sim/cineDirector.ts`) and the same clock (`sceneClock.ts`); only how a shot is shown changes. Each directed shot
// becomes a panel that fills the screen: the land's painting (or a stand-in made from its layers until one is painted), the shot's
// subject as a painting over it (a hero's portrait, a herald's, an Eidolon's figure, a giver's face; a stand-in shadow for a foe or
// the ruler not painted yet), and a slow camera move across it. The one speaking is in the dialogue box with their painted face.
// No pixel sprite is ever shown. Pure rules: no Pixi, no DOM (`paintedView.ts` draws them, `paintedArt.ts` names the files).

import type { Angle, CastMember, Cut, Move, Scene, Shot } from '../sim/sceneKit';
import type { Cast } from '../sim/sceneRules';
import { ALL_HEROES } from '../sim/units';

/** The switch: the painted player may play the story films (each film only once all its figures are painted: `playsPainted`); off,
 *  the old pixel player plays them all. `__game.scenes.style` overrides it for tools. */
export const PAINTED_SCENES = true;

/** Who a painting is of: `hero:<kind>` (its portrait), `awake:<kind>` (its awakened picture), `foe:<unit>`, `giver:<id>` (a quest
 *  giver's painted face), `eidolon:<id>`, `king` (the player's ruler) or `duchess`. */
export type FigKey = `hero:${string}` | `awake:${string}` | `foe:${string}` | `giver:${string}` | `eidolon:${string}` | 'king' | 'duchess';

/** How a panel is laid out: `vista` (the land alone, the narrator's), `solo` (one figure, from the waist up, the land behind out of
 *  focus), `two` (two figures facing each other across the panel), `arrival` (a figure seen from below, rising into the panel: a boss
 *  coming on), `dutch` (one figure close and tilted: a threat). */
export type Layout = 'vista' | 'solo' | 'two' | 'arrival' | 'dutch';

export interface PanelFig {
  /** The actor's id in the cast. */
  who: string;
  key: FigKey;
  /** Drawn as a dark shape against the light (a silhouette not yet introduced). */
  shade: boolean;
  /** Which way the figure looks across the panel (a portrait is painted facing the viewer; the side it stands on turns it inwards). */
  side: 'mid' | 'left' | 'right';
}

export interface Panel {
  /** The ground the panel is painted on: a land (an `Area`), or `place:<id>`, a painted place the film is set in (`PAINTED_PLACES`). */
  land: string;
  layout: Layout;
  figs: PanelFig[];
  move: Move;
  cut: Cut;
  /** The land behind thrown out of focus (any panel with a figure in it). */
  soft: boolean;
}

/** The Eidolons met as foes in their chains' trials, drawn as their own painted figures. */
const EIDOLON_FOES: Readonly<Record<string, string>> = { nivraWyrm: 'nivra', voltaraGoddess: 'voltara', vaelkharKing: 'vaelkhar', gormTitan: 'gorm', aurelanLion: 'aurelan' };

/** A painting a figure key names, from the cast as played. `look`: the awakened step it wears. */
export function figKeyOf(m: CastMember, c: Cast | undefined, look: number = m.look ?? 0): FigKey | null {
  if (m.role === 'duchess') return 'duchess';
  if (m.role.startsWith('face:')) return `giver:${m.role.slice(5)}`;
  const kind = c?.kind;
  if (!kind) return null;
  if (kind === 'standKing') return 'king';
  if (ALL_HEROES.includes(kind)) return look > 0 ? `awake:${kind}` : `hero:${kind}`;
  if (EIDOLON_FOES[kind]) return `eidolon:${EIDOLON_FOES[kind]}`;
  return `foe:${kind}`;
}

/** CINE-BACKDROPS: the painted places a film can be set in (`Scene.place`), each a painting the game already has (`paintedArt.ts`): the
 *  Summoning Sanctum (the Eidolon chains' prologues), the throne hall (the court's films) and the Last Keep's title panel (the opening's
 *  first shot). */
export const PAINTED_PLACES: readonly string[] = ['sanctum', 'throneHall', 'lastKeep'];

/** The ground at a shot: the shot's own painted place (that shot only: the opening's title panel), the film's painted place, else the shot's land, else the last one set before it (as the old player's `lookAt`). */
export function landAt(scene: Scene, shot: number): string {
  const own = scene.shots[shot]?.place;
  if (own && PAINTED_PLACES.includes(own)) return `place:${own}`;
  if (scene.place && PAINTED_PLACES.includes(scene.place)) return `place:${scene.place}`;
  for (let i = shot; i >= 0; i--) if (scene.shots[i]?.look) return scene.shots[i].look!;
  return 'highlands';
}

/** The awakened step an actor wears at a shot (its cast look, changed by any `look` act up to that shot). */
export function lookOf(scene: Scene, who: string, shot: number): number {
  let look = scene.cast[who]?.look ?? 0;
  for (let i = 0; i <= shot; i++) for (const a of scene.shots[i]?.acts ?? []) if (a.who === who && 'look' in a) look = a.look;
  return look;
}

/** Whether an actor is hidden by an act of this shot or before it (`hide`, `exit`), and not brought back since. */
function goneAt(scene: Scene, who: string, shot: number): boolean {
  let gone = false;
  for (let i = 0; i <= shot; i++)
    for (const a of scene.shots[i]?.acts ?? []) {
      if (a.who !== who) continue;
      if ('hide' in a || 'exit' in a) gone = true;
      if ('enter' in a) gone = false;
    }
  return gone;
}

const VISTA_ANGLES: ReadonlySet<Angle> = new Set<Angle>(['wide', 'high']);

/** The panel of a directed shot at a line of it (the line's speaker is the subject when the shot names none). */
export function panelOf(scene: Scene, shot: number, beat: number, cast: Readonly<Record<string, Cast>>): Panel {
  const s: Shot | undefined = scene.shots[shot];
  const land = landAt(scene, shot);
  if (!s) return { land, layout: 'vista', figs: [], move: 'still', cut: 'cut', soft: false };
  const angle: Angle = s.angle ?? 'wide';
  const line = s.lines?.[beat] ?? null;
  const speaker = line && line.who !== 'narrator' && scene.cast[line.who] ? line.who : undefined;
  const on = s.cam.on;
  const subject = s.subject && scene.cast[s.subject] ? s.subject : speaker ?? (typeof on === 'string' && scene.cast[on] ? on : undefined);
  const fig = (who: string, side: PanelFig['side']): PanelFig | null => {
    const m = scene.cast[who];
    if (!m || goneAt(scene, who, shot)) return null;
    const key = figKeyOf(m, cast[who], lookOf(scene, who, shot));
    return key ? { who, key, shade: !!m.shade, side } : null;
  };
  const move: Move = s.move ?? 'still';
  const cut: Cut = s.cut ?? 'cut';
  // (a wide or high view of the land, with no one speaking: the land alone, as the narrator's)
  if (!subject || (VISTA_ANGLES.has(angle) && !speaker && !Array.isArray(on))) {
    // (a wide on a few, with no line: the first two of them, as a pair)
    const many = Array.isArray(on) ? on.filter((id) => scene.cast[id]) : [];
    if (many.length >= 2 && !VISTA_ANGLES.has(angle)) return pairOf(land, many, fig, move, cut);
    return { land, layout: 'vista', figs: [], move, cut, soft: false };
  }
  // (a pair framed together, no one speaking: both)
  if (Array.isArray(on) && !speaker && on.length >= 2 && !s.subject) return pairOf(land, on, fig, move, cut);
  // (SCENES-ALIVE: a line said by someone other than the one the shot is framed on: the two of them together, so the speaker is seen)
  if (speaker && subject !== speaker && fig(speaker, 'right')) return pairOf(land, [subject, speaker], fig, move, cut);
  const one = fig(subject, 'mid');
  if (!one) return { land, layout: 'vista', figs: [], move, cut, soft: false };
  const layout: Layout = angle === 'low' ? 'arrival' : angle === 'dutch' ? 'dutch' : 'solo';
  return { land, layout, figs: [one], move, cut, soft: true };
}

function pairOf(land: string, ids: readonly string[], fig: (who: string, side: PanelFig['side']) => PanelFig | null, move: Move, cut: Cut): Panel {
  const figs = ids.map((id, i) => fig(id, i === 0 ? 'left' : 'right')).filter((f): f is PanelFig => !!f).slice(0, 2);
  if (figs.length === 2) return { land, layout: 'two', figs: [{ ...figs[0], side: 'left' }, { ...figs[1], side: 'right' }], move, cut, soft: true };
  if (figs.length === 1) return { land, layout: 'solo', figs: [{ ...figs[0], side: 'mid' }], move, cut, soft: true };
  return { land, layout: 'vista', figs: [], move, cut, soft: false };
}

/** A panel's key: a new key is a new panel (a cut); the same key keeps the panel and its move going. */
export const panelKey = (p: Panel): string => `${p.land}|${p.layout}|${p.figs.map((f) => `${f.key}${f.shade ? '*' : ''}@${f.side}`).join(',')}`;

/** The painting in the dialogue box: the speaker's, or none for the narrator. */
export function speakerKey(scene: Scene, who: string, shot: number, cast: Readonly<Record<string, Cast>>): FigKey | null {
  const m = scene.cast[who];
  if (!m || who === 'narrator') return null;
  return figKeyOf(m, cast[who], lookOf(scene, who, shot));
}

/** Every figure painting a directed film shows: each panel's figures and each speaker's face, once each, in order of first showing. */
export function figuresOf(scene: Scene, cast: Readonly<Record<string, Cast>>): FigKey[] {
  const out = new Set<FigKey>();
  scene.shots.forEach((s, i) => {
    for (let b = 0; b <= (s.lines?.length ?? 0); b++) for (const f of panelOf(scene, i, b, cast).figs) out.add(f.key);
    for (const l of s.lines ?? []) {
      const k = speakerKey(scene, l.who, i, cast);
      if (k) out.add(k);
    }
  });
  return [...out];
}

/** Which player a film plays in (the director: a stand-in foe reads worse than the pixel orcs): the painted one only when every
 *  figure in it has its painting (`has`: `paintedArt.ts` `hasPainting`); a land may still be its blurred stand-in. A film short of any
 *  figure plays in the pixel player, and switches by itself once the paintings are named in `paintedArt.ts`. */
export function playsPainted(scene: Scene, cast: Readonly<Record<string, Cast>>, has: (key: FigKey) => boolean): boolean {
  return figuresOf(scene, cast).every(has);
}

/* ------------------------------------------------------------ the camera across a panel */

/** Where the camera stands on a panel: its scale over the cover fit, its offset (shares of the screen's width and height), its tilt
 *  (degrees). */
export interface Ken {
  s: number;
  x: number;
  y: number;
  r: number;
}

/** How far each move goes over a shot: a push in or pull out of this much scale, a pan this share of the width. Gentle: a painting
 *  is looked at, not swung round. */
export const KEN_PUSH = 0.12;
export const KEN_PAN = 0.06;
/** A snap zoom lands in this long (s). */
export const KEN_SNAP_S = 0.22;
/** A Dutch angle's tilt (degrees). */
export const KEN_TILT = 4;

/** The camera at a shot's start and end, by the move and the layout. Calm (reduced motion): held still, a touch in. */
export function kenOf(move: Move, layout: Layout, calm: boolean): { from: Ken; to: Ken } {
  const r = layout === 'dutch' && !calm ? -KEN_TILT : 0;
  const at = (s: number, x = 0, y = 0): Ken => ({ s, x, y, r });
  if (calm) return { from: at(1.04), to: at(1.04) };
  switch (move) {
    case 'pushIn':
      return { from: at(1.04), to: at(1.04 + KEN_PUSH, 0, layout === 'arrival' ? 0.03 : 0) };
    case 'pullOut':
      return { from: at(1.06 + KEN_PUSH), to: at(1.06) };
    case 'pan':
      return { from: at(1.1, KEN_PAN), to: at(1.1, -KEN_PAN) };
    case 'track':
      return { from: at(1.08, KEN_PAN * 0.6), to: at(1.08, -KEN_PAN * 0.6) };
    case 'snapZoom':
      return { from: at(1.04), to: at(1.24) };
    case 'rack':
      return { from: at(1.06), to: at(1.1) };
    case 'drift':
    case 'shake':
      return { from: at(1.08, -0.015, 0.01), to: at(1.1, 0.015, -0.01) };
    default:
      return { from: at(1.05), to: at(1.07) };
  }
}

const ease = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeOut = (t: number): number => 1 - (1 - t) ** 3;

/** The camera `t` seconds into a shot `len` long. A snap zoom lunges in at its start; every other move glides the whole shot. */
export function kenAt(k: { from: Ken; to: Ken }, move: Move, t: number, len: number): Ken {
  const u = move === 'snapZoom' ? easeOut(Math.min(1, t / KEN_SNAP_S)) : ease(Math.max(0, Math.min(1, t / Math.max(0.5, len))));
  const mix = (a: number, b: number): number => a + (b - a) * u;
  return { s: mix(k.from.s, k.to.s), x: mix(k.from.x, k.to.x), y: mix(k.from.y, k.to.y), r: mix(k.from.r, k.to.r) };
}

/** How a panel comes in: a hard cut, a cross-fade of this long, through black, or through white (s). A change of speaker inside one
 *  shot of the script is a quick cross-fade (a motion comic's turn of the page, not a jump). */
export function cutOf(cut: Cut, calm: boolean): { kind: 'cut' | 'fade' | 'black' | 'white'; s: number } {
  if (calm) return { kind: 'fade', s: 0.4 };
  switch (cut) {
    case 'smash':
      return { kind: 'black', s: 0.24 };
    case 'flash':
      return { kind: 'white', s: 0.3 };
    case 'fade':
      return { kind: 'black', s: 0.7 };
    case 'dissolve':
      return { kind: 'fade', s: 0.55 };
    default:
      return { kind: 'fade', s: 0.22 };
  }
}

/** The figure's place on the panel by layout, as shares of the screen: its middle across, the top of its picture, its height. A solo
 *  figure stands tall in the middle, cut at the dialogue box; an arrival looms from below; a pair face each other at the sides. */
export function figBox(layout: Layout, side: PanelFig['side']): { cx: number; top: number; h: number } {
  switch (layout) {
    case 'arrival':
      return { cx: 0.5, top: 0.08, h: 0.92 };
    case 'dutch':
      return { cx: 0.5, top: 0.04, h: 0.9 };
    case 'two':
      return { cx: side === 'left' ? 0.3 : 0.7, top: 0.16, h: 0.66 };
    default:
      return { cx: 0.5, top: 0.1, h: 0.78 };
  }
}
