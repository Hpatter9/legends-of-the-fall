// LONG-ROAD 2 (docs/notes/long-road-2.md): the Long Road's map, a winding road inked up a long parchment scroll, its rules pure for the
// tests (no DOM, no clock): the world's frame (as wide as one map, as tall as the stretches shown), where each stage stands on the road,
// each stretch's band (its army and land), each waystone's state (lit once claimed), the bosses, the player's place and best stage, the
// camera's limits (pan and pinch, as the war table's) and what a tap finds. The view is `roadMapView.ts`.

import { type Area, landOf, type Land } from './sim/board';
import { LAND_WORD } from './sim/nemesisMoments';
import { lapOf, legArmy, legOf, roadLand, STRETCH, waystoneReward, waystoneStage } from './sim/road';
import { rewardWords } from './roadRules';

/** The world, in world px: one scroll across; each stretch a band of the road up it, the first at the foot; a margin above and below. */
export const ROAD_MAP = { w: 1000, band: 720, pad: 300 } as const;
/** How far the road swings from the scroll's middle (world px), and how many stages a full swing takes. */
export const SWING = { reach: 250, stages: 7 } as const;
/** The least stretches the map shows, and how many past the player's furthest it shows (the road beyond lies in the fog). */
export const SHOWN_MIN = 3;
export const SHOWN_AHEAD = 2;

/** How many stretches the map shows: the furthest of the waystones claimed, the best stage and a run under way, and two past it. */
export function shownLegs(paid: number, best: number, going: number | null): number {
  const far = Math.max(paid, best > 0 ? legOf(best) : 0, going ? legOf(going) : 0);
  return Math.max(SHOWN_MIN, far + SHOWN_AHEAD);
}

/** The world's height for so many stretches. */
export const worldH = (legs: number): number => legs * ROAD_MAP.band + ROAD_MAP.pad * 2;

/** Where along the road (in stages, 0 at the foot of the first) a world y is, and the other way round. */
const yOfT = (t: number, legs: number): number => worldH(legs) - ROAD_MAP.pad - (t * ROAD_MAP.band) / STRETCH;
/** The road's x at a point along it: a long swing from side to side with a gentler one over it, so it winds and never repeats too
 *  plainly. The same for every player. */
export function roadX(t: number): number {
  const a = (t / SWING.stages) * Math.PI * 2;
  return ROAD_MAP.w / 2 + SWING.reach * (0.82 * Math.sin(a + 0.6) + 0.18 * Math.sin(a * 2.3 + 1.7));
}
/** A point along the road (world px). */
export const roadAt = (t: number, legs: number): [number, number] => [Math.round(roadX(t) * 10) / 10, Math.round(yOfT(t, legs) * 10) / 10];

/** A stage's place on the road: each stage at the middle of its tenth of its stretch's band. */
export const stageAt = (stage: number, legs: number): [number, number] => roadAt(stage - 0.5, legs);

/** The road's line for drawing, from the foot to the top of the last stretch shown, a point every `step` of a stage. */
export function roadLine(legs: number, step = 0.25): [number, number][] {
  const out: [number, number][] = [];
  const end = legs * STRETCH + 0.6;
  for (let t = -0.8; t <= end + 1e-9; t += step) out.push(roadAt(t, legs));
  return out;
}

/** What a stage is: a fight, its stretch's mid-boss (the fifth), or the waystone with its last boss (the tenth). */
export type StageKind = 'fight' | 'boss' | 'waystone';
export const stageKind = (stage: number): StageKind => (stage % STRETCH === 0 ? 'waystone' : stage % STRETCH === STRETCH / 2 ? 'boss' : 'fight');

/** A waystone's state on the map: lit once claimed, the next to reach, or unlit ahead. */
export type StoneState = 'lit' | 'next' | 'unlit';
export const stoneState = (n: number, paid: number): StoneState => (n <= paid ? 'lit' : n === paid + 1 ? 'next' : 'unlit');

/** A stretch's band on the map: its top and foot (world y), its army and land, the lap, and where its army's piece stands (beside the
 *  road, where the road is furthest from it). */
export interface LegBand {
  leg: number;
  y0: number;
  y1: number;
  army: string;
  armyName: string;
  land: Area;
  landWord: string;
  lap: number;
  piece: [number, number];
  /** The side its name is lettered on (the piece's side). */
  side: 'left' | 'right';
}
export function legBand(leg: number, legs: number): LegBand {
  const y1 = yOfT((leg - 1) * STRETCH, legs);
  const y0 = yOfT(leg * STRETCH, legs);
  const a = legArmy(leg);
  const land = roadLand(leg);
  const piece = pieceSpot(leg, legs);
  return { leg, y0, y1, army: a.id, armyName: a.name, land, landWord: LAND_WORD[landOf(land)], lap: lapOf(leg), piece, side: piece[0] < ROAD_MAP.w / 2 ? 'left' : 'right' };
}

/** Where a stretch's army piece stands: the spot in its band furthest from the road (its foot and its height above it, and the lettering
 *  under it), searched over a grid; the same each time. Kept, as the map asks for it every frame. */
const spots = new Map<string, [number, number]>();
function pieceSpot(leg: number, legs: number): [number, number] {
  const key = `${leg},${legs}`;
  const kept = spots.get(key);
  if (kept) return kept;
  const road: [number, number][] = [];
  for (let t = (leg - 1) * STRETCH - 2; t <= leg * STRETCH + 2; t += 0.25) road.push(roadAt(t, legs));
  let best: [number, number] = [ROAD_MAP.w / 2, yOfT((leg - 0.5) * STRETCH, legs)];
  let bestD = -1;
  for (let x = 150; x <= ROAD_MAP.w - 150; x += 25)
    for (let t = (leg - 1) * STRETCH + 2.5; t <= leg * STRETCH - 2.5; t += 0.5) {
      const y = yOfT(t, legs) + 40;
      // (the piece's middle, a little above its foot, and its name's middle, under it)
      let d = Infinity;
      for (const [rx, ry] of road) d = Math.min(d, Math.hypot(rx - x, ry - (y - 60)), Math.hypot(rx - x, ry - y), Math.hypot(rx - x, ry - (y + 60)));
      if (d > bestD + 1e-9) [best, bestD] = [[x, Math.round(y)], d];
    }
  spots.set(key, best);
  return best;
}

/** The bands' lettering: the army's name and its land, with the lap past the first ("Orc Warband · the highlands · lap 2"). */
export const bandWords = (b: LegBand): string => `${b.armyName} · ${b.landWord}${b.lap > 1 ? ` · lap ${b.lap}` : ''}`;

/** The camera: the world point at the middle of the view and the zoom (screen px a world px). */
export interface RoadCam {
  x: number;
  y: number;
  s: number;
}
/** The zoom's limits: out to the scroll's width across the view, in to two and a half times that. */
export function roadZoom(vw: number): { min: number; max: number } {
  const min = vw / ROAD_MAP.w;
  return { min, max: min * 2.5 };
}
/** The camera kept inside its limits: the zoom between them, the view never past the scroll's edges (a view taller than the world is
 *  set on its foot, where the road begins). */
export function clampRoadCam(c: RoadCam, vw: number, vh: number, legs: number): RoadCam {
  const { min, max } = roadZoom(vw);
  const s = Math.max(min, Math.min(max, Number.isFinite(c.s) ? c.s : min));
  const H = worldH(legs);
  const hw = vw / 2 / s;
  const hh = vh / 2 / s;
  const x = hw * 2 >= ROAD_MAP.w ? ROAD_MAP.w / 2 : Math.max(hw, Math.min(ROAD_MAP.w - hw, c.x));
  const y = hh * 2 >= H ? H - hh : Math.max(hh, Math.min(H - hh, c.y));
  return { x, y, s };
}
/** The zoom a visit opens at: a little closer than the whole width, so the road's marks read. */
export const homeRoadZoom = (vw: number): number => roadZoom(vw).min * 1.15;
/** Where a visit opens: on the stage the player stands at (a run under way), else the next waystone's stretch start (the stage after the
 *  last claimed), the road ahead above it. */
export function homeRoadCam(vw: number, vh: number, legs: number, focusStage: number): RoadCam {
  const s = homeRoadZoom(vw);
  const [x, y] = stageAt(Math.max(1, focusStage), legs);
  // (the focus a third of the way up from the view's foot: more road ahead than behind)
  return clampRoadCam({ x, y: y - vh / 2 / s + (vh * 0.36) / s, s }, vw, vh, legs);
}
/** The stage a visit focuses on: the run under way, else the first stage after the last waystone claimed. */
export const focusStage = (paid: number, going: number | null): number => going ?? waystoneStage(paid) + 1;

/** How far from a mark a tap still finds it (world px), and the least it may be on the screen (px): a finger's size. */
export const MARK_REACH = 70;
export const MARK_MIN_PX = 24;
/** What a tap finds: a waystone (its number), a boss's stage, or a stretch's army piece; the nearest within reach. Waystones first when
 *  two are as near (they are what a tap is mostly for). */
export type RoadHit = { kind: 'waystone'; n: number } | { kind: 'boss'; stage: number } | { kind: 'army'; leg: number };
export function roadTap(p: readonly [number, number], s: number, legs: number): RoadHit | null {
  const reach = Math.max(MARK_REACH, MARK_MIN_PX / Math.max(1e-6, s));
  let best: RoadHit | null = null;
  let bestD = Infinity;
  const consider = (hit: RoadHit, at: readonly [number, number], r: number, bias: number) => {
    const d = Math.hypot(p[0] - at[0], p[1] - at[1]) - bias;
    if (d <= r && d < bestD) [best, bestD] = [hit, d];
  };
  for (let leg = 1; leg <= legs; leg++) {
    const wn = leg;
    consider({ kind: 'waystone', n: wn }, stageAt(waystoneStage(wn), legs), reach, 8);
    consider({ kind: 'boss', stage: (leg - 1) * STRETCH + STRETCH / 2 }, stageAt((leg - 1) * STRETCH + STRETCH / 2, legs), reach, 0);
    const b = legBand(leg, legs);
    // (the piece stands up from its foot: measured from its middle)
    consider({ kind: 'army', leg }, [b.piece[0], b.piece[1] - 70], Math.max(reach, 95), 0);
  }
  return best;
}

/** FIX-LATE-GAME: an army's name as the owner of its boss: "Ogre Clans' last boss", not "Ogre Clans's". */
export const armysOwn = (name: string): string => (name.endsWith('s') ? `${name}'` : `${name}'s`);

/** The line under the map for a mark tapped (or the map's own line with nothing picked). */
export function markLine(hit: RoadHit | null, paid: number, best: number): string {
  if (!hit) return paid > 0 ? 'Tap a lit waystone to start from it.' : 'Reach a waystone to light it: you can start from it ever after.';
  if (hit.kind === 'waystone') {
    const st = waystoneStage(hit.n);
    const state = stoneState(hit.n, paid);
    // (FIX-WORDS: no gold named: a waystone with its snapshot starts the run as it stood there, and the choice below says which, `roadStarts`)
    if (state === 'lit') return `Waystone ${hit.n} · lit · start from stage ${st + 1}`;
    return `Waystone ${hit.n} · stage ${st} · ${armysOwn(legArmy(hit.n).name)} last boss · pays ${rewardWords(waystoneReward(hit.n))}`;
  }
  if (hit.kind === 'boss') return `Stage ${hit.stage} · ${armysOwn(legArmy(legOf(hit.stage)).name)} mid-boss${best >= hit.stage ? ' · beaten' : ''}`;
  const lap = lapOf(hit.leg);
  return `Stages ${(hit.leg - 1) * STRETCH + 1} to ${hit.leg * STRETCH} · ${legArmy(hit.leg).name}${lap > 1 ? ` · lap ${lap}: more of them, and quicker` : ''}`;
}

/** A lit waystone's glow, 1 at rest, breathing a little (still for reduced motion); the next waystone's a slower, fainter beckon. */
export const stoneGlow = (ms: number, state: StoneState, reduced: boolean): number =>
  state === 'unlit' ? 0 : reduced ? (state === 'lit' ? 1 : 0.6) : state === 'lit' ? 1 + 0.15 * Math.sin(ms / 600) : 0.6 + 0.25 * Math.sin(ms / 900);

/** The ink of each land's wash on the parchment (looks only): a faint colour laid under its stretch. */
export const LAND_INK: Readonly<Record<Land, string>> = {
  highlands: '#7d8a5a', forest: '#3f6b3a', snow: '#9fb6c8', desert: '#c89b55', volcano: '#a3452a', dungeon: '#5a5266', plains: '#8fa250',
  autumn: '#b0662c', swamp: '#4f6146', graveyard: '#5e6470', ruins: '#8a7d68', temple: '#b69a4a', crystal: '#7a8fc4', forge: '#8a4f2e',
  shrine: '#a8584f', warcamp: '#7a3b2e', oasis: '#4f9a8a',
};

/** LONG-ROAD 2: the owner's paintings for the road (`docs/notes/long-road-art-prompts.md`), by file name under `ui/long-road/`, dropped
 *  in as they land (`tools/long-road/pack.py` cuts them into `src/art/long-road/`); until then the war table's pieces stand in. */
export const ROAD_ART = ['scroll', 'waystone-unlit', 'waystone-lit', 'pin-stage', 'pin-boss', 'pin-you'] as const;
export type RoadArt = (typeof ROAD_ART)[number];
/** LONG-ROAD 3: each waystone mark's painted medal, by file name (`medals.png`, cut by `tools/long-road/pack.py`). */
export const MARK_ART: Readonly<Record<string, string>> = { Wayfarer: 'medal-wayfarer', Roadwarden: 'medal-roadwarden', 'Far-strider': 'medal-farstrider', 'Walker of the Long Road': 'medal-walker' };
/** The marks won that have their painting landed, with its address (a mark without one is named in words only). */
export const markPictures = (marks: readonly string[], have: readonly string[]): { mark: string; url: string }[] =>
  marks.filter((k) => MARK_ART[k] && have.includes(MARK_ART[k])).map((k) => ({ mark: k, url: `ui/long-road/${MARK_ART[k]}.webp` }));

/** LONG-ROAD-ART: a painting of the road's own outside the map, by file name (`tools/long-road/pack.py`): the Overlook's signpost
 *  ('signpost', for the stand-in pixel sign) and the moment a waystone is reached ('waystone-arrival', over its card); null until it lands. */
export const roadPicture = (name: 'signpost' | 'waystone-arrival', have: readonly string[]): string | null => (have.includes(name) ? `ui/long-road/${name}.webp` : null);

/** What stands in for a painting not yet landed: a war-table piece (`ui/war-table/<name>.webp`), or nothing (drawn in ink). */
export const ROAD_STAND_IN: Readonly<Record<RoadArt, string | null>> = {
  scroll: 'map', 'waystone-unlit': null, 'waystone-lit': null, 'pin-stage': null, 'pin-boss': 'dagger', 'pin-you': null,
};
/** The picture a part of the map is drawn with: the painting when it has landed (`have`, the build's list), else its stand-in. */
export function artUrl(name: RoadArt, have: readonly string[]): string | null {
  if (have.includes(name)) return `ui/long-road/${name}.webp`;
  const s = ROAD_STAND_IN[name];
  return s ? `ui/war-table/${s}.webp` : null;
}
