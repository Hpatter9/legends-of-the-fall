// KING-FIRST 8, the king's presence: the king on a dais behind the heroes' rows (looks only; the rules are `kingFieldRules.ts`). COMBAT-KING
// (docs/notes/combat-king.md) made it a rig (the rules are `kingRigRules.ts`): the dais laid in the battlefield's own ground; the king facing
// the foes, breathing at ease; a cast raised and released towards the spell's target in the king's colour; a hand raised and a thread of
// light run out to a fallen hero as a life raises it (both arms and a thread to each when the whole party rises); on its knees under the
// loss card. A king's painted sheets drop in by file name (`src/art/king-field/<ruler>-<sheet>.webp`, served as `ui/king-field/`); until
// they land its ruler sheet stands in. No loop of its own: the page's frame lays it, and the king's picture is changed only when its frame
// does (COOL-RUN). KING-DISC (docs/notes/combat-king-art.md): the dais became a magic disc, the ruler's own (`tools/blender-fx/king-disc/`),
// hovering and bobbing with a shadow on the ground, its aura breathing (brighter for a cast and a revive), gliding after the party through
// the march and shedding its trail as it goes; the rules are `kingDiscRules.ts`.

import { Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import discMeta from '../art/fx/king-disc/discs.json';
import { auraAt, bobAt, DISC_W, discFrame, glide, HOVER, sheds, TRAIL_MS, followSpot } from '../kingDiscRules';
import type { Battle, BattleEvent } from '../sim/battle';
import { tileAt } from '../sim/board';
import { at, depth } from './iso';
import { rulerTextures } from './rulerArt';
import { loadImage } from './loadImage';
import { KING_FIELD_H, kingSpot } from '../kingFieldRules';
import { CAST_HAND } from '../kingHandData';
import { CAST_MS, KING_CELL, KING_SHEETS, kingFacing, kingPose, RELEASE_AT, REVIVE_HOLD, RISE_MS, reviveBeats, sheetFile, sheetFrame, standIn, swayAt, type KingFacing, type KingPose, type KingSheet } from '../kingRigRules';
import { rulerOf, type RulerId } from '../rulerRules';
import { CAST_LOOKS, DECREE_LOOK, gestureAt, styleOf, type CastLook, type Pt } from '../kingCastRules';
import { KingCast } from './kingCast';
import { isRoyal } from './royalPaintRules';
import { royalReady } from './royalPaint';
import { keepReady } from './texReady';
import { spellTiles } from './fxPlace';

/** The painted sheets the build found (file name without its extension: served path). */
const PAINTED: Readonly<Record<string, string>> = typeof __KING_ART__ !== 'undefined' ? __KING_ART__ : {};
const sheets = new Map<string, Texture[] | 'loading' | 'none'>();

/** MARCH-STUTTER: the sheets asked for as a ruler takes the field (its idles, its cast, its hand raised for a revive and a rise), each
 *  then kept ready (`texReady.ts`); the kneel shows only under the loss card, so it waits for its first ask. */
const WARM_SHEETS: readonly KingSheet[] = KING_SHEETS.filter((s) => s !== 'kneel');

/** A painted sheet's frames, loaded on first ask (null until then, or for one the build did not find). */
function paintedFrames(ruler: RulerId, sheet: KingSheet): Texture[] | null {
  const key = sheetFile(ruler, sheet);
  const have = sheets.get(key);
  if (Array.isArray(have)) return have;
  if (have) return null;
  const url = PAINTED[key];
  if (!url) {
    sheets.set(key, 'none');
    return null;
  }
  sheets.set(key, 'loading');
  void loadImage(url).then(
    (img) => {
      const base = Texture.from(img);
      // (MARCH-STUTTER: kept on the graphics card while the board is up, handed to it on a still frame before it is first drawn: the
      // king turning to the foes as a deploy opened drew its south-east idle for the first time there, under the camera's ease)
      if (sheet !== 'kneel') keepReady(`king:${key}`, base.source);
      // (a strip of square frames: the cell is the strip's height, so a sheet cut smaller than the paintings' `KING_CELL` plays the same)
      const cell = img.height || KING_CELL;
      const n = Math.max(1, Math.floor(img.width / cell));
      sheets.set(key, Array.from({ length: n }, (_, i) => new Texture({ source: base.source, frame: new Rectangle(i * cell, 0, cell, cell) })));
    },
    () => sheets.set(key, 'none'),
  );
  return null;
}

/** KING-DISC: the discs' sheets (served as `ui/king-disc/`, `build.mjs`): a ruler's turning loop, and the trails' sheet, cut into frames on
 *  first ask. */
const DISC = discMeta as unknown as { cell: number; discY: number; unitPx: number; frames: Record<string, number>; trailCell: number; trails: Record<string, [number, number]>; aura?: Record<string, string> };
const discSheets = new Map<string, Texture[] | 'loading' | 'none'>();
function strip(key: string, url: string, cell: number, row: number, n: number): Texture[] | null {
  const have = discSheets.get(key);
  if (Array.isArray(have)) return have;
  if (have) return null;
  discSheets.set(key, 'loading');
  void loadImage(url).then(
    (img) => {
      const base = Texture.from(img);
      discSheets.set(key, Array.from({ length: n }, (_, i) => new Texture({ source: base.source, frame: new Rectangle(i * cell, row * cell, cell, cell) })));
    },
    () => discSheets.set(key, 'none'),
  );
  return null;
}
const discFrames = (ruler: RulerId): Texture[] | null => (DISC.frames[ruler] ? strip(`disc:${ruler}`, `ui/king-disc/${ruler}.webp`, DISC.cell, 0, DISC.frames[ruler]) : null);
const trailFrames = (ruler: RulerId): Texture[] | null => {
  const t = DISC.trails[ruler];
  if (!t) return null;
  return strip(`trail:${ruler}`, 'ui/king-disc/trails.webp', DISC.trailCell, t[0], t[1]);
};
/** The feet in a painted frame stand this share of the cell up from its foot (as `tools/combat-king/cut-art.py` lines them). */
const FEET_UP = 12 / 224;

/** 0xRRGGBB of a CSS hex colour. */
const hex = (c: string): number => parseInt(c.replace('#', ''), 16) || 0xffd36a;

export class KingField {
  readonly root = new Container();
  /** KING-DISC: the disc's shadow on the ground, its aura, the disc, and the trail it sheds. */
  private shadow = new Graphics();
  private aura = new Graphics();
  private disc = new Sprite();
  private trail = new Container();
  private specks: { s: Sprite; at: number }[] = [];
  /** The specks' sprites between lives, hidden, to be used again. */
  private spare: Sprite[] = [];
  private lastShed = 0;
  private king = new Sprite();
  private glow = new Graphics();
  private threads = new Graphics();
  /** KING-CASTS: each spell sent its own way, with the ruler's flourish (`kingCast.ts`). */
  private casts = new KingCast();
  private ruler: RulerId | null = null;
  private board: Battle['board'] | null = null;
  /** The disc's own spot on this board (the ground under it), and where it is now (it glides there, or after the marching party). */
  private kx = 0;
  private ky = 0;
  private px = 0;
  private py = 0;
  /** Where the disc was last drawn, on the screen (a new board's lay picks the glide up from there), and when. */
  private seen: { x: number; y: number; at: number } | null = null;
  private facing: KingFacing = 'ne';
  /** The last cast: when (the page's clock) and where it went (stage px), or none. */
  private cast: { at: number; x: number; y: number } | null = null;
  /** The last whole-party rise: the fight's time and who rose; and when the last single rise stood up. */
  private rise: { at: number; ids: number[] } | null = null;
  private stoodAt: number | null = null;
  private shown = '';
  private t = 0;
  /** The pose shown and when it began (the page's clock): a kneel or a revive plays from its own start (LIVELY). */
  private pose: KingPose = 'idle';
  private poseAt = 0;

  constructor() {
    this.king.anchor.set(0.5, 1);
    this.disc.anchor.set(0.5, DISC.discY);
    this.disc.scale.set(DISC_W / (2 * DISC.unitPx));
    this.aura.blendMode = 'add';
    // (the shadow and the aura are drawn once, round their own middles, and only moved, sized and faded each frame: COOL-RUN)
    this.shadow.ellipse(0, 0, DISC_W * 0.4, DISC_W * 0.15).fill({ color: 0x000000, alpha: 1 });
    this.paintAura(0x3f9eff);
    this.trail.blendMode = 'add';
    this.root.addChild(this.shadow, this.trail, this.aura, this.disc, this.casts.sigilLayer, this.glow, this.king, this.threads, this.casts.root);
    this.root.visible = false;
  }

  /** A tick's events: a spell or the Decree has the king cast (towards the spell's tile); the whole party rising has it raise both arms. */
  events(events: readonly BattleEvent[], b?: Battle): void {
    for (const e of events) {
      if (e.kind === 'spell' || e.kind === 'decree') {
        // (a spell over the whole field, or the Decree, goes out the way the king faces)
        const tile = e.kind === 'spell' && b && (e.u || e.v) ? tileAt(b.board, e.u, e.v) : undefined;
        const [x, y] = tile && e.kind === 'spell' ? at(e.u, e.v, tile.h) : [this.kx + (this.facing[1] === 'e' ? 90 : -90), this.ky - 120];
        this.cast = { at: this.t, x, y };
        // (KING-CASTS: the spell sent its own way, from the hand at the cast's release)
        const look = e.kind === 'spell' ? CAST_LOOKS[e.id] : DECREE_LOOK;
        if (look && b) {
          const west = x < this.px;
          const line = (look.way === 'sweep' || look.way === 'wall') && e.kind === 'spell' ? this.lineOf(b, e.id, e.u, e.v) : [];
          this.casts.start(look, this.ruler ?? 'iron_stag', this.t, RELEASE_AT * CAST_MS, { x: this.px, y: this.py }, this.targetsOf(look, b, { x, y }), line, west, e.kind === 'spell' && isRoyal(e.id) && royalReady(e.id));
        }
      } else if (e.kind === 'life' && b) {
        if (e.why === 'all') this.rise = { at: b.t, ids: [...e.to] };
        else this.stoodAt = b.t;
      }
    }
  }

  /** KING-CASTS: where a cast goes: the tapped tile, or the foes or heroes a spell over the whole field reaches (as many as its look sends). */
  private targetsOf(look: CastLook, b: Battle, tile: Pt): Pt[] {
    if (look.to === 'tile' || look.to === 'field') return [tile];
    const side = look.to === 'foes' ? 'foe' : 'hero';
    const pts = b.units
      .filter((u) => u.side === side && u.alive)
      .map((u) => {
        const [x, y] = at(u.u, u.v, tileAt(b.board, u.u, u.v)?.h ?? 0);
        return { x, y };
      })
      .sort((p, q) => Math.hypot(p.x - this.px, p.y - this.py) - Math.hypot(q.x - this.px, q.y - this.py))
      .slice(0, look.n);
    return pts.length ? pts : [tile];
  }

  /** The tiles a sweep runs along or a wall rises on (the sim's own, `spellTiles`), nearest the king first. */
  private lineOf(b: Battle, id: Parameters<typeof spellTiles>[1], u: number, v: number): Pt[] {
    return spellTiles(b.board, id, u, v)
      .map((p) => {
        const [x, y] = at(p.u, p.v, tileAt(b.board, p.u, p.v)?.h ?? 0);
        return { x, y };
      })
      .sort((p, q) => Math.hypot(p.x - this.px, p.y - this.py) - Math.hypot(q.x - this.px, q.y - this.py));
  }

  /** Each frame: shown or not, laid where the board's near edge is now, facing the foes, and the pose and frame to draw. */
  frame(dt: number, b: Battle, ruler: RulerId, show: boolean, still: boolean, party: { x: number; y: number } | null = null): void {
    this.t += dt;
    this.root.visible = show;
    if (!show) {
      this.speed = 0;
      return;
    }
    if (this.board !== b.board || this.ruler !== ruler) this.lay(b, ruler);
    // (towards the middle of the foes standing; held as it was when none stand)
    const foes = b.units.filter((u) => u.side === 'foe' && u.alive).map((u) => {
      const [x, y] = at(u.u, u.v, tileAt(b.board, u.u, u.v)?.h ?? 0);
      return { x, y };
    });
    this.facing = kingFacing({ x: this.kx, y: this.ky }, foes, this.facing);
    const fallen = b.units.filter((u) => u.side === 'hero' && !u.alive && u.owner === undefined && u.diedAt !== undefined && !u.fled).map((u) => ({ id: u.id, diedAt: u.diedAt! }));
    const beats = b.phase === 'fight' && b.lives ? reviveBeats(b.t, fallen, b.lives.left, b.reviveMs) : [];
    const reviving = beats.length > 0 || (this.stoodAt !== null && b.t - this.stoodAt >= 0 && b.t - this.stoodAt < REVIVE_HOLD);
    const { pose, p } = kingPose({ phase: b.phase, t: b.t, riseAt: this.rise?.at ?? null, reviving, now: this.t, castAt: this.cast?.at ?? null });
    // (a cast turns the king to its target)
    if (pose === 'cast' && this.cast) this.facing = kingFacing({ x: this.kx, y: this.ky }, [this.cast], this.facing);
    const colour = hex(rulerOf(ruler).colour);
    this.drawDisc(ruler, dt, pose, still, party);
    this.drawKing(ruler, pose, p, still);
    const hand = this.drawGlow(ruler, pose, p, colour, still);
    this.casts.frame(this.t, hand, { x: this.px, y: this.discTop }, DISC_W, trailFrames(ruler), still);
    this.drawThreads(b, pose, p, beats, colour, still);
  }

  /** The king's picture: its painted sheet for the pose and facing if it has one, else the ruler sheet standing in. */
  private drawKing(ruler: RulerId, pose: ReturnType<typeof kingPose>['pose'], p: number, still: boolean): void {
    if (pose !== this.pose) {
      this.pose = pose;
      this.poseAt = this.t;
    }
    const ms = pose === 'cast' ? p * CAST_MS : pose === 'rise' ? p * RISE_MS : pose === 'idle' ? this.t : this.t - this.poseAt;
    // (the painted sheets' own frame counts, once loaded: a fuller sheet plays all its frames, and its mirrored twin view)
    const counts = (sheet: KingSheet): number | undefined => {
      const fr = paintedFrames(ruler, sheet);
      // (0: no painted sheet for it at all, so a west idle takes its east twin, mirrored, even before that twin has loaded)
      return fr ? fr.length : PAINTED[sheetFile(ruler, sheet)] ? undefined : 0;
    };
    const f = sheetFrame(pose, this.facing, ms, still, counts);
    const painted = paintedFrames(ruler, f.sheet);
    if (painted) {
      // (the moments are painted facing up and to the right: turned to the west, they are mirrored; a fuller idle's twin view too)
      const flip = f.flip;
      const key = `p:${f.sheet}:${f.frame}:${flip}`;
      if (key !== this.shown) {
        this.shown = key;
        this.king.texture = painted[Math.min(painted.length - 1, f.frame)];
        const k = KING_FIELD_H / Math.max(1, this.king.texture.height);
        this.king.scale.set(k * (flip ? -1 : 1), k);
        this.king.rotation = 0;
      }
      // (its feet on the disc's top face, carried by its bob; the body swaying a little on it, the feet still: LIVELY)
      const sw = swayAt(this.t, still);
      // (KING-CASTS: the body follows the ruler's gesture a little through a cast)
      const ge = pose === 'cast' && !still ? gestureAt(styleOf(ruler).gesture, p, RELEASE_AT, this.facing[1] === 'w') : { dx: 0, dy: 0, lean: 0 };
      this.king.skew.x = sw.skew + ge.lean;
      this.king.position.set(this.px + sw.dx + ge.dx * 0.15, this.discTop + FEET_UP * KING_FIELD_H);
      return;
    }
    const s = standIn(pose, this.facing, p, this.t, still);
    const key = `s:${s.action}:${s.col}:${s.flip}`;
    if (key !== this.shown) {
      this.shown = key;
      this.king.texture = rulerTextures(ruler, s.action)[s.col];
    }
    // (mirrored to face west; the breath and a pose's lean drawn each frame)
    this.king.skew.x = 0;
    this.king.scale.set(1);
    const k = KING_FIELD_H / Math.max(1, this.king.texture.height);
    this.king.scale.set(k * (s.flip ? -1 : 1), k * s.scaleY);
    this.king.rotation = s.tilt * (s.flip ? -1 : 1);
    this.king.position.set(this.px, this.discTop + 6 + s.drop * KING_FIELD_H);
  }

  /** A cast's light in the hand: gathered through the wind-up along the ruler's gesture (raised, thrust or swept: KING-CASTS), and let go at
   *  the release, when the spell leaves on its own way (`kingCast.ts`; no streak from the hand). Returns where the hand is. */
  private drawGlow(ruler: RulerId, pose: string, p: number, colour: number, still: boolean): Pt {
    const g = this.glow.clear();
    const west = this.facing[1] === 'w';
    const gest = pose === 'cast' && !still ? gestureAt(styleOf(ruler).gesture, p, RELEASE_AT, west) : { dx: 0, dy: 0, lean: 0 };
    // (ART-WIRE-5: at the release the light is where the painting's hand thrusts it (`CAST_HAND`, measured from the cast sheet); the gesture
    //  leads up to that point through the wind-up. A ruler with no painted cast keeps the old rest by its side)
    const painted = CAST_HAND[ruler];
    const at = gestureAt(styleOf(ruler).gesture, RELEASE_AT, RELEASE_AT, west);
    const [restX, restY] = painted
      ? [this.px + (west ? -1 : 1) * painted[0] * KING_FIELD_H - at.dx, this.discTop + FEET_UP * KING_FIELD_H + painted[1] * KING_FIELD_H - at.dy]
      : [this.px + (west ? -22 : 22), this.discTop - KING_FIELD_H * 0.72];
    const hx = restX + gest.dx;
    const hy = restY + gest.dy;
    if (pose !== 'cast' || !this.cast) return { x: hx, y: hy };
    const edge = hex(rulerOf(ruler).colour);
    if (still) {
      g.circle(hx, hy, 9).fill({ color: colour, alpha: 0.5 }).circle(hx, hy, 4).fill({ color: 0xffffff, alpha: 0.85 });
      return { x: hx, y: hy };
    }
    if (p < RELEASE_AT) {
      const k = p / RELEASE_AT;
      g.circle(hx, hy, 5 + 9 * k).fill({ color: edge, alpha: 0.3 + 0.4 * k });
      g.circle(hx, hy, 2 + 4 * k).fill({ color: 0xffffff, alpha: 0.85 });
      return { x: hx, y: hy };
    }
    // (let go: a flash in the hand, fading)
    const k = Math.min(1, (p - RELEASE_AT) / 0.3);
    g.circle(hx, hy, 14 + 10 * k).fill({ color: edge, alpha: 0.45 * (1 - k) });
    g.circle(hx, hy, 5 * (1 - k)).fill({ color: 0xffffff, alpha: 0.9 * (1 - k) });
    return { x: hx, y: hy };
  }

  /** The revive's threads of light from the king's raised hand: one running out to each hero being raised (reaching it as it stands), or
   *  one to every hero the whole party's rise lifted. */
  private drawThreads(b: Battle, pose: string, p: number, beats: readonly { id: number; p: number }[], colour: number, still: boolean): void {
    const g = this.threads.clear();
    const ends: { id: number; p: number; a: number }[] = [];
    if (pose === 'rise' && this.rise) for (const id of this.rise.ids) ends.push({ id, p: still ? 1 : Math.min(1, p / 0.35), a: 1 - Math.max(0, (p - 0.6) / 0.4) });
    else if (pose === 'revive') for (const r of beats) ends.push({ id: r.id, p: still ? 1 : r.p, a: 1 });
    if (!ends.length) return;
    const hx = this.px + (this.facing[1] === 'w' ? -16 : 16);
    const hy = this.discTop - KING_FIELD_H * 0.95;
    // (the raised hand's light)
    g.circle(hx, hy, 7).fill({ color: colour, alpha: 0.5 }).circle(hx, hy, 3).fill({ color: 0xffffff, alpha: 0.9 });
    for (const e of ends) {
      const u = b.units.find((x) => x.id === e.id);
      if (!u) continue;
      const [tx, ty0] = at(u.u, u.v, tileAt(b.board, u.u, u.v)?.h ?? 0);
      const ty = ty0 - 14;
      // (the thread arcs up a little on its way, and is drawn as far as it has run)
      const steps = 14;
      const pts: [number, number][] = [];
      for (let i = 0; i <= steps * e.p; i++) {
        const k = i / steps;
        pts.push([hx + (tx - hx) * k, hy + (ty - hy) * k - Math.sin(Math.PI * k) * 26]);
      }
      if (pts.length < 2) continue;
      const line = (w: number, c: number, a: number) => {
        g.moveTo(pts[0][0], pts[0][1]);
        for (const [x, y] of pts.slice(1)) g.lineTo(x, y);
        g.stroke({ color: c, width: w, alpha: a * e.a });
      };
      line(8, colour, 0.25);
      line(3, colour, 0.8);
      line(1.2, 0xffffff, 0.95);
      const [ex, ey] = pts[pts.length - 1];
      g.circle(ex, ey, 4).fill({ color: 0xffffff, alpha: 0.9 * e.a });
      // (as it reaches the hero, a short pillar of the king's light on its tile)
      if (e.p >= 1) g.rect(tx - 9, ty - 46, 18, 56).fill({ color: colour, alpha: 0.28 * e.a }).rect(tx - 3, ty - 46, 6, 56).fill({ color: 0xffffff, alpha: 0.4 * e.a });
    }
  }

  /** Lay the disc and the king at the near edge of this board (called again when the board or the ruler changes). A new board laid just
   *  after the disc was on show (the march's hand-over) picks its glide up from where it was on the screen, so it drifts to its new spot. */
  private lay(b: Battle, ruler: RulerId): void {
    this.board = b.board;
    if (this.ruler !== ruler) {
      // (MARCH-STUTTER: every sheet the ruler is drawn from in a deploy or a fight is asked for now, not on its first frame: `WARM_SHEETS`)
      for (const sh of WARM_SHEETS) paintedFrames(ruler, sh);
      this.clearTrail();
      this.paintAura(hex(DISC.aura?.[ruler] ?? '#3f9eff'));
    }
    this.ruler = ruler;
    this.shown = '';
    this.cast = null;
    this.casts.reset();
    this.rise = null;
    this.stoodAt = null;
    const { u, v } = kingSpot(b.board.w, b.board.d);
    // (over the height of the last row's ground in the middle, so it hovers over a hill's edge as it would over the plain)
    const { x, y } = KingField.restOn(b.board);
    this.root.zIndex = depth(u, v) + 8;
    this.kx = x;
    this.ky = y;
    const was = this.seen && this.t - this.seen.at < 1500 && this.root.parent ? this.root.parent.toLocal(this.seen) : null;
    this.px = was ? was.x : x;
    this.py = was ? was.y : y;
  }

  /** How fast the disc glided on the last frame (world px a second; 0 at rest or not shown), for the page's still frames (MARCH-STUTTER). */
  speed = 0;

  /** The disc's top face, where the king's feet stand (world px): `HOVER` over the ground, bobbing. */
  private discTop = 0;

  /** The aura's pool of light in the disc's own glow (blue, or the ruler's colour: `discs.json` `aura`), drawn once a ruler. */
  private paintAura(colour: number): void {
    const lighter = (c: number) => (Math.min(255, ((c >> 16) & 255) + 45) << 16) | (Math.min(255, ((c >> 8) & 255) + 45) << 8) | Math.min(255, (c & 255) + 45);
    this.aura.clear().ellipse(0, 0, DISC_W * 0.66, DISC_W * 0.28).fill({ color: colour, alpha: 0.16 }).ellipse(0, -1, DISC_W * 0.54, DISC_W * 0.21).fill({ color: lighter(colour), alpha: 0.22 });
  }

  /** KING-DISC: the disc, its shadow, its breathing aura and its trail, glided to its spot or after the marching party. */
  private drawDisc(ruler: RulerId, dt: number, pose: string, still: boolean, party: { x: number; y: number } | null): void {
    const to = party ? followSpot(party) : { x: this.kx, y: this.ky };
    const g = glide({ x: this.px, y: this.py }, to, dt, still);
    this.px = g.x;
    this.py = g.y;
    this.speed = g.speed;
    // (following the march, it stands over the party's rear, drawn over the road and the marchers behind it)
    if (party) this.root.zIndex = 1e6;
    this.discTop = this.py - HOVER + bobAt(this.t, still);
    const frames = discFrames(ruler);
    if (frames) {
      this.disc.texture = frames[discFrame(this.t, frames.length, still)];
      this.disc.visible = true;
    } else this.disc.visible = false;
    this.disc.position.set(this.px, this.discTop);
    // (its shadow on the ground under it, smaller and fainter as it bobs up)
    const lift = this.py - this.discTop;
    this.shadow.position.set(this.px, this.py + 2);
    this.shadow.scale.set(1 - lift * 0.006);
    this.shadow.alpha = 0.3 - lift * 0.004;
    // (the aura: a breathing pool of blue light round the disc, brighter as the king casts or raises the fallen)
    this.aura.position.set(this.px, this.discTop + 3);
    this.aura.alpha = auraAt(this.t, pose, still);
    // (the trail: a speck shed now and then while it moves, each playing its life and gone)
    const tf = trailFrames(ruler);
    // (MARCH-STUTTER: the specks' sprites are kept and used again, hidden between lives, and the list pruned where it stands: nothing is
    // made or thrown away frame by frame through the glide)
    if (tf && sheds(g.speed, this.t - this.lastShed, this.specks.length, still)) {
      this.lastShed = this.t;
      let sp = this.spare.pop();
      if (!sp || sp.destroyed) {
        sp = new Sprite(tf[0]);
        sp.anchor.set(0.5);
        sp.scale.set(2.2);
        this.trail.addChild(sp);
      }
      sp.texture = tf[0];
      sp.visible = true;
      sp.position.set(this.px + (Math.random() - 0.5) * DISC_W * 0.6, this.discTop + 6 + Math.random() * 6);
      this.specks.push({ s: sp, at: this.t });
    }
    let live = 0;
    for (const k of this.specks) {
      const age = (this.t - k.at) / TRAIL_MS;
      if (age >= 1 || !tf) {
        k.s.visible = false;
        this.spare.push(k.s);
        continue;
      }
      k.s.texture = tf[Math.min(tf.length - 1, Math.floor(age * tf.length))];
      this.specks[live++] = k;
    }
    this.specks.length = live;
    const gp = this.root.parent ? this.root.parent.toGlobal({ x: this.px, y: this.py }) : null;
    if (gp) this.seen = { x: gp.x, y: gp.y, at: this.t };
  }

  private clearTrail(): void {
    for (const k of this.specks) k.s.destroy();
    for (const sp of this.spare) sp.destroy();
    this.specks = [];
    this.spare = [];
  }

  /** Where the king's feet stand on the board's stage (for the camera's shot of a lost wave). */
  feet(): { x: number; y: number } {
    return { x: this.px, y: this.discTop };
  }

  /** FIX-RUNS: where the king will stand at rest on a board (its feet's ground), before he is laid there or while he still glides. */
  static restOn(board: Battle['board']): { x: number; y: number } {
    const { u, v } = kingSpot(board.w, board.d);
    const [x, y] = at(u, v, tileAt(board, Math.round(u), board.d - 1)?.h ?? 0);
    return { x, y };
  }

  /** A new board, or the page's camp: laid afresh when next shown. */
  reset(): void {
    this.board = null;
    this.seen = null;
    this.clearTrail();
    this.cast = null;
    this.casts.reset();
    this.rise = null;
    this.stoodAt = null;
  }
}

/** The sheets a king can have, for the tools and the note. */
export const KING_SHEET_NAMES = KING_SHEETS;
