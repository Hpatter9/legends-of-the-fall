// KING-FIRST 8, the king's presence: the king on a dais behind the heroes' rows (looks only; the rules are `kingFieldRules.ts`). COMBAT-KING
// (docs/notes/combat-king.md) made it a rig (the rules are `kingRigRules.ts`): the dais laid in the battlefield's own ground; the king facing
// the foes, breathing at ease; a cast raised and released towards the spell's target in the king's colour; a hand raised and a thread of
// light run out to a fallen hero as a life raises it (both arms and a thread to each when the whole party rises); on its knees under the
// loss card. A king's painted sheets drop in by file name (`src/art/king-field/<ruler>-<sheet>.webp`, served as `ui/king-field/`); until
// they land its ruler sheet stands in. No loop of its own: the page's frame lays it, and the king's picture is changed only when its frame
// does (COOL-RUN).

import { Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import type { Battle, BattleEvent } from '../sim/battle';
import { tileAt } from '../sim/board';
import { at, depth, TH, TW } from './iso';
import { rulerTextures } from './rulerArt';
import { floorArt, gradedGround, loadFloorArt } from './floorArt';
import { loadImage } from './loadImage';
import { KING_FIELD_H, kingSpot } from '../kingFieldRules';
import { CAST_MS, KING_CELL, KING_SHEETS, kingFacing, kingGround, kingPose, RELEASE_AT, REVIVE_HOLD, RISE_MS, reviveBeats, sheetFile, sheetFrame, standIn, type KingFacing, type KingSheet } from '../kingRigRules';
import { rulerOf, type RulerId } from '../rulerRules';
import standardUrl from '../art/camp/standard.png';

/** The painted sheets the build found (file name without its extension: served path). */
const PAINTED: Readonly<Record<string, string>> = typeof __KING_ART__ !== 'undefined' ? __KING_ART__ : {};
const sheets = new Map<string, Texture[] | 'loading' | 'none'>();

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
      const n = Math.max(1, Math.floor(img.width / KING_CELL));
      sheets.set(key, Array.from({ length: n }, (_, i) => new Texture({ source: base.source, frame: new Rectangle(i * KING_CELL, 0, KING_CELL, Math.min(KING_CELL, img.height)) })));
    },
    () => sheets.set(key, 'none'),
  );
  return null;
}

/** 0xRRGGBB of a CSS hex colour. */
const hex = (c: string): number => parseInt(c.replace('#', ''), 16) || 0xffd36a;

export class KingField {
  readonly root = new Container();
  private daisSides = new Graphics();
  private daisTop = new Sprite();
  private king = new Sprite();
  private glow = new Graphics();
  private threads = new Graphics();
  private flags: Sprite[] = [];
  private ruler: RulerId | null = null;
  private board: Battle['board'] | null = null;
  private grounded = false;
  /** The king's feet on the board's stage. */
  private kx = 0;
  private ky = 0;
  private facing: KingFacing = 'ne';
  /** The last cast: when (the page's clock) and where it went (stage px), or none. */
  private cast: { at: number; x: number; y: number } | null = null;
  /** The last whole-party rise: the fight's time and who rose; and when the last single rise stood up. */
  private rise: { at: number; ids: number[] } | null = null;
  private stoodAt: number | null = null;
  private shown = '';
  private t = 0;

  constructor() {
    this.root.sortableChildren = true;
    this.king.anchor.set(0.5, 1);
    this.daisTop.anchor.set(0.5, 0.5);
    const flag = Texture.from(standardUrl);
    for (let i = 0; i < 2; i++) {
      const s = new Sprite(flag);
      s.anchor.set(0.5, 1);
      s.scale.set(0.42);
      this.flags.push(s);
    }
    this.root.addChild(this.daisSides, this.daisTop, ...this.flags, this.glow, this.king, this.threads);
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
      } else if (e.kind === 'life' && b) {
        if (e.why === 'all') this.rise = { at: b.t, ids: [...e.to] };
        else this.stoodAt = b.t;
      }
    }
  }

  /** Each frame: shown or not, laid where the board's near edge is now, facing the foes, and the pose and frame to draw. */
  frame(dt: number, b: Battle, ruler: RulerId, show: boolean, still: boolean): void {
    this.t += dt;
    this.root.visible = show;
    if (!show) return;
    if (this.board !== b.board || this.ruler !== ruler) this.lay(b, ruler);
    else if (!this.grounded) this.ground(b);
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
    this.drawKing(ruler, pose, p, still);
    this.drawGlow(pose, p, colour, still);
    this.drawThreads(b, pose, p, beats, colour, still);
  }

  /** The king's picture: its painted sheet for the pose and facing if it has one, else the ruler sheet standing in. */
  private drawKing(ruler: RulerId, pose: ReturnType<typeof kingPose>['pose'], p: number, still: boolean): void {
    const ms = pose === 'cast' ? p * CAST_MS : pose === 'rise' ? p * RISE_MS : this.t;
    const f = sheetFrame(pose, this.facing, ms, still);
    const painted = paintedFrames(ruler, f.sheet);
    if (painted) {
      const key = `p:${f.sheet}:${f.frame}`;
      if (key !== this.shown) {
        this.shown = key;
        this.king.texture = painted[Math.min(painted.length - 1, f.frame)];
        this.king.width = this.king.height = KING_FIELD_H;
        this.king.rotation = 0;
      }
      return;
    }
    const s = standIn(pose, this.facing, p, this.t, still);
    const key = `s:${s.action}:${s.col}:${s.flip}`;
    if (key !== this.shown) {
      this.shown = key;
      this.king.texture = rulerTextures(ruler, s.action)[s.col];
    }
    // (mirrored to face west; the breath and a pose's lean drawn each frame)
    this.king.scale.set(1);
    const k = KING_FIELD_H / Math.max(1, this.king.texture.height);
    this.king.scale.set(k * (s.flip ? -1 : 1), k * s.scaleY);
    this.king.rotation = s.tilt * (s.flip ? -1 : 1);
    this.king.y = this.ky + 6 + s.drop * KING_FIELD_H;
  }

  /** A cast's light: gathered in the raised hand, then a streak to the spell's target as it is released. */
  private drawGlow(pose: string, p: number, colour: number, still: boolean): void {
    const g = this.glow.clear();
    if (pose !== 'cast' || !this.cast || still) return;
    const west = this.facing[1] === 'w';
    const hx = this.kx + (west ? -22 : 22);
    const hy = this.ky - KING_FIELD_H * 0.72;
    if (p < RELEASE_AT) {
      const k = p / RELEASE_AT;
      g.circle(hx, hy, 4 + 8 * k).fill({ color: colour, alpha: 0.35 + 0.4 * k });
      g.circle(hx, hy, 2 + 3 * k).fill({ color: 0xffffff, alpha: 0.8 });
      return;
    }
    const k = Math.min(1, (p - RELEASE_AT) / 0.25);
    const fade = 1 - Math.max(0, (p - RELEASE_AT - 0.25) / (1 - RELEASE_AT - 0.25));
    const x = hx + (this.cast.x - hx) * k;
    const y = hy + (this.cast.y - hy) * k;
    g.moveTo(hx, hy).lineTo(x, y).stroke({ color: colour, width: 7, alpha: 0.35 * fade });
    g.moveTo(hx, hy).lineTo(x, y).stroke({ color: 0xffffff, width: 2, alpha: 0.85 * fade });
    g.circle(x, y, 6).fill({ color: colour, alpha: 0.9 * fade });
  }

  /** The revive's threads of light from the king's raised hand: one running out to each hero being raised (reaching it as it stands), or
   *  one to every hero the whole party's rise lifted. */
  private drawThreads(b: Battle, pose: string, p: number, beats: readonly { id: number; p: number }[], colour: number, still: boolean): void {
    const g = this.threads.clear();
    const ends: { id: number; p: number; a: number }[] = [];
    if (pose === 'rise' && this.rise) for (const id of this.rise.ids) ends.push({ id, p: still ? 1 : Math.min(1, p / 0.35), a: 1 - Math.max(0, (p - 0.6) / 0.4) });
    else if (pose === 'revive') for (const r of beats) ends.push({ id: r.id, p: still ? 1 : r.p, a: 1 });
    if (!ends.length) return;
    const hx = this.kx + (this.facing[1] === 'w' ? -16 : 16);
    const hy = this.ky - KING_FIELD_H * 0.95;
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

  /** Lay the dais, the standards and the king at the near edge of this board (called again when the board or the ruler changes). */
  private lay(b: Battle, ruler: RulerId): void {
    this.board = b.board;
    this.ruler = ruler;
    this.shown = '';
    this.cast = null;
    this.rise = null;
    this.stoodAt = null;
    const { u, v } = kingSpot(b.board.w, b.board.d);
    // (the dais stands at the height of the last row's ground in the middle, so it sits on a hill's edge as it would on the plain)
    const h = tileAt(b.board, Math.round(u), b.board.d - 1)?.h ?? 0;
    const [x, y] = at(u, v, h);
    this.root.zIndex = depth(u, v) + 8;
    this.kx = x;
    this.ky = y;
    this.flags[0].position.set(x - TW * 0.75 * 0.8, y + 2);
    this.flags[1].position.set(x + TW * 0.75 * 0.8, y + 2);
    this.king.position.set(x, y + 6);
    this.ground(b);
  }

  /** The dais in the battlefield's own ground (COMBAT-KING): its top the land's plain ground from its floor sheet, graded to the land's
   *  colour as the board's own tiles are, its two near faces that ground shaded; flat colours until the sheet has loaded. */
  private ground(b: Battle): void {
    const x = this.kx;
    const y = this.ky;
    const hw = TW * 0.75, hh = TH * 0.75, lift = 10;
    const g = kingGround(b.board.area);
    const art = floorArt(g.hold);
    if (!art) void loadFloorArt(g.hold);
    const tex = art && g.slot >= 0 ? (g.tint !== undefined ? gradedGround(g.hold, g.slot, g.tint) : null) : null;
    this.grounded = !!art;
    // (the land's ground: its colour, or the sheet's own texture's middle when it has no tint)
    const base = g.tint ?? 0x6d6150;
    const shade = (c: number, k: number) => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
    this.daisSides.clear()
      .poly([x - hw, y, x, y + hh, x, y + hh + lift, x - hw, y + lift]).fill({ color: shade(base, 0.55) })
      .poly([x, y + hh, x + hw, y, x + hw, y + lift, x, y + hh + lift]).fill({ color: shade(base, 0.4) });
    const c = document.createElement('canvas');
    c.width = Math.round(hw * 2);
    c.height = Math.round(hh * 2);
    const ctx = c.getContext('2d')!;
    ctx.beginPath();
    ctx.moveTo(hw, 0);
    ctx.lineTo(hw * 2, hh);
    ctx.lineTo(hw, hh * 2);
    ctx.lineTo(0, hh);
    ctx.closePath();
    ctx.clip();
    if (art && g.slot >= 0) {
      // (a square of the ground texture laid on the diamond, as the board lays each tile's quarter of the sheet)
      const S = 96;
      ctx.setTransform(hw / S, hh / S, -hw / S, hh / S, hw, 0);
      if (tex) ctx.drawImage(tex, 0, 0, S, S, 0, 0, S, S);
      else ctx.drawImage(art.ground, (g.slot % 4) * 256, Math.floor(g.slot / 4) * 256, S, S, 0, 0, S, S);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      ctx.fillStyle = `#${base.toString(16).padStart(6, '0')}`;
      ctx.fillRect(0, 0, c.width, c.height);
    }
    // (a faint rim, so the dais reads as a step and not a hole in the board)
    ctx.strokeStyle = 'rgba(255,240,200,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const old = this.daisTop.texture;
    this.daisTop.texture = Texture.from(c);
    if (old && old !== Texture.EMPTY) old.destroy(true);
    this.daisTop.position.set(x, y);
  }

  /** Where the king's feet stand on the board's stage (for the camera's shot of a lost wave). */
  feet(): { x: number; y: number } {
    return { x: this.kx, y: this.ky };
  }

  /** A new board, or the page's camp: laid afresh when next shown. */
  reset(): void {
    this.board = null;
    this.cast = null;
    this.rise = null;
    this.stoodAt = null;
  }
}

/** The sheets a king can have, for the tools and the note. */
export const KING_SHEET_NAMES = KING_SHEETS;
