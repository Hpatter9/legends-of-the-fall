// KING-FIRST 8, the king's presence: the king on a dais behind the heroes' rows (looks only; the rules are `kingFieldRules.ts`). Four
// sprites and a small slab, laid on the board's own stage and drawn by the page's own frame: no loop of its own, and the king's picture is
// changed only when its frame does (COOL-RUN). The dais is a plain stand-in until its painting lands (`docs/notes/king-first-8-art-prompts.md`).

import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { Battle, BattleEvent } from '../sim/battle';
import { tileAt } from '../sim/board';
import { at, depth, TH, TW } from './iso';
import { rulerTextures } from './rulerArt';
import { KING_FIELD_H, kingFrame, kingSpot, poseOf } from '../kingFieldRules';
import type { RulerId } from '../rulerRules';
import standardUrl from '../art/camp/standard.png';

export class KingField {
  readonly root = new Container();
  private dais = new Graphics();
  private king = new Sprite();
  private flags: Sprite[] = [];
  private ruler: RulerId | null = null;
  private board: Battle['board'] | null = null;
  private pose: { kind: 'cast' | 'command'; at: number } | null = null;
  private shown = '';
  private t = 0;

  constructor() {
    this.root.sortableChildren = true;
    this.king.anchor.set(0.5, 1);
    const flag = Texture.from(standardUrl);
    for (let i = 0; i < 2; i++) {
      const s = new Sprite(flag);
      s.anchor.set(0.5, 1);
      s.scale.set(0.42);
      this.flags.push(s);
    }
    this.root.addChild(this.dais, ...this.flags, this.king);
    this.root.visible = false;
  }

  /** A tick's events: a spell cast or the Decree has the king cast. */
  events(events: readonly BattleEvent[]): void {
    const kind = poseOf(events);
    if (kind) this.pose = { kind, at: this.t };
  }

  /** Each frame: shown or not, laid where the board's near edge is now (the board, its turn and its height), and the frame to draw. */
  frame(dt: number, b: Battle, ruler: RulerId, show: boolean, still: boolean): void {
    this.t += dt;
    this.root.visible = show;
    if (!show) return;
    if (this.board !== b.board || this.ruler !== ruler) this.lay(b, ruler);
    const f = kingFrame(this.t, this.pose, still);
    const key = `${f.action}:${f.col}`;
    if (key !== this.shown) {
      this.shown = key;
      this.king.texture = rulerTextures(ruler, f.action)[f.col];
      this.king.width = this.king.height = KING_FIELD_H;
    }
  }

  /** Lay the dais, the standards and the king at the near edge of this board (called again when the board or the ruler changes). */
  private lay(b: Battle, ruler: RulerId): void {
    this.board = b.board;
    this.ruler = ruler;
    this.shown = '';
    const { u, v } = kingSpot(b.board.w, b.board.d);
    // (the dais stands at the height of the last row's ground in the middle, so it sits on a hill's edge as it would on the plain)
    const h = tileAt(b.board, Math.round(u), b.board.d - 1)?.h ?? 0;
    const [x, y] = at(u, v, h);
    const z = depth(u, v) + 8;
    this.root.zIndex = z;
    // (a low stone dais: its top a diamond a tile and a half across, its two near faces shaded, a gold rim)
    const hw = TW * 0.75, hh = TH * 0.75, lift = 10;
    this.dais.clear()
      .poly([x - hw, y, x, y + hh, x, y + hh + lift, x - hw, y + lift]).fill({ color: 0x3b3328 })
      .poly([x, y + hh, x + hw, y, x + hw, y + lift, x, y + hh + lift]).fill({ color: 0x2a241c })
      .poly([x, y - hh, x + hw, y, x, y + hh, x - hw, y]).fill({ color: 0x6d6150 }).stroke({ color: 0xc9a14a, width: 2, alpha: 0.9 })
      .poly([x, y - hh * 0.55, x + hw * 0.55, y, x, y + hh * 0.55, x - hw * 0.55, y]).fill({ color: 0x7a2d2d, alpha: 0.85 });
    this.flags[0].position.set(x - hw * 0.8, y + 2);
    this.flags[1].position.set(x + hw * 0.8, y + 2);
    this.king.position.set(x, y + 6);
  }

  /** A new board, or the page's camp: laid afresh when next shown. */
  reset(): void {
    this.board = null;
    this.pose = null;
  }
}
