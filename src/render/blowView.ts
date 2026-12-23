// EIDOLON-RESTAGE (docs/notes/eidolon-restage.md): the blow a call's film comes back to, drawn by the board's own renderer in one layer over the
// board, the HUD away. This is what every Eidolon's has: the film's own last picture handed to its element, which opens it; the dark and its
// lights; the struck, drawn again over the element; the camera, the whole stage's, the fight's own standing still under it; the numbers. What
// it is made of is the element's (`BlowElement`: `blowFire.ts`, `blowIce.ts`, `blowDawn.ts`, `blowVolt.ts`, `blowStone.ts`, `blowHeath.ts`, `blowEclipse.ts`), and when and how far is data (`BLOWS` in `eidolonBlowRules.ts`). A new
// Eidolon's is a `BlowSpec`, and an element if there is none of its kind. Looks only: it reads the battle and never changes it.

import { Container, Graphics, Mesh, Sprite, Texture, type Geometry, type Shader } from 'pixi.js';
import { BLOWS, camAt, camFrame, camOn, darkAt, easeInOut, easeOut, heldAt, layNumbers, seg, type BlowSpec, type Cam, type LaneOnPage, type P } from '../eidolonBlowRules';
import { Bits, Body, DARK_N, darkLook, FIG, grid, mesh, numberOf, quad } from './blowKit';
import { FireBlow } from './blowFire';
import { IceBlow } from './blowIce';
import { DawnBlow } from './blowDawn';
import { VoltBlow } from './blowVolt';
import { HeathBlow, loadHeathArt } from './blowHeath';
import { StoneBlow } from './blowStone';
import { loadStoneArt } from './stoneArt';
import { EclipseBlow } from './blowEclipse';

/** One edge of a tile's top. */
export interface TileEdge {
  a: P;
  b: P;
  d: number;
}
/** A hero mended by the strike. */
export interface Mended {
  id: number;
  at: P;
  risen: boolean;
}
export interface BlowFoe {
  id: number;
  /** Its feet on the page, the board unframed. */
  at: P;
  /** What the strike took so far, and whether it fell (`BlowScene.struck` as each hit lands). */
  dmg: number;
  felled: boolean;
  /** A boss (it does not go down as the rest do). */
  boss?: boolean;
  /** It has hands to reach up with as it goes under (`hasHands`). */
  hands?: boolean;
}
/** A fighter as the scene poses it (its own px, radians). */
export interface Thrown {
  x: number;
  lift: number;
  rot: number;
  /** Its own body is not drawn: the scene shows a copy of it over the element. */
  hid: boolean;
  /** One felled: how long it has been falling (ms). */
  fall: number;
}
export interface BlowEnv {
  id: string;
  /** Its blow as this call plays it (`blowOf`). */
  spec: BlowSpec;
  stage: Container;
  /** The board's world on the stage. */
  world: Container;
  foes: readonly BlowFoe[];
  /** The film's last picture (null: the film was skipped, or never shown: the blow begins with it already gone). */
  last: HTMLCanvasElement | null;
  /** 1 in full; the short call's is quicker. */
  pace: number;
  saver: boolean;
  /** The board's scale on the page. */
  k: number;
  numbers: boolean;
  /** The edges of the tiles round the struck (page px, the board unframed), the nearest first, `d` tiles from the middle of them. */
  edges: readonly TileEdge[];
  /** DUCHESS-EIDOLON: her lane, and the heroes she has mended (their feet; `risen`: the one she raised). */
  lane: LaneOnPage;
  mended: readonly Mended[];
  pose: (id: number, t: Thrown | null) => void;
  /** A copy of a fighter's body as it stands, in the board's own space. */
  copy: (id: number) => Sprite | null;
}

/** What an element has to draw on and with. */
export interface BlowStage {
  spec: BlowSpec;
  foes: readonly BlowFoe[];
  edges: readonly TileEdge[];
  lane: LaneOnPage;
  mended: readonly Mended[];
  /** A fighter posed by the scene (its own px); null as it stands. */
  pose: (id: number, t: Thrown | null) => void;
  /** Each foe's height (page px). */
  tall: readonly number[];
  /** Each foe's feet on the screen as the camera first holds it. */
  on: readonly P[];
  /** The height of the foes' middle on the screen (px). */
  row: number;
  /** Behind the bodies, and before them; and over everything, on the screen itself, for the film's last picture. */
  U: Bits;
  O: Bits;
  field: Container;
  /** Pictures before the bodies. */
  front: Container;
  cover: Container;
  last: Texture | null;
  /** How the last picture covers the screen, as the film's own element did: shares of it across and down that are seen. */
  fit: [number, number];
  W: number;
  H: number;
  /** The board's scale on the page, and the camera's closeness at the cut. */
  k: number;
  zoom: number;
  saver: boolean;
}
/** One frame of it. */
export interface Moment {
  /** The scene's time (it stands still through a held beat), and seconds of a clock that never stops. */
  t: number;
  T: number;
  zoom: number;
  /** The fight runs again: only what is left on the ground. */
  over: boolean;
  /** How much of what is left still burns (1, then dying after the end). */
  stay: number;
  night: number;
  page: (x: number, y: number) => P;
  screen: (p: P) => P;
  /** A light cut out of the dark (screen px). */
  light: (p: P, radius: number, strength: number) => void;
}
/** Where a struck foe's body is and what it looks like: `x` and `lift` px of the page, `hot`, `ice` and `rim` as the body's shader has them. */
export interface FoePose {
  x: number;
  lift: number;
  rot: number;
  size: number;
  hot: number;
  ice: number;
  rim: number;
  alpha: number;
  /** How far it has burnt away, from its edges inwards (0 to 1). */
  gone?: number;
  /** How much of it is under the ground it stands on (page px): not drawn. */
  sunk?: number;
  /** Drawn wider and taller than it is by these. */
  sx?: number;
  sy?: number;
  /** Its whole outline alight (0 to 1). */
  line?: number;
  fall: number;
  hid: boolean;
}
export interface BlowElement {
  /** The colour of its light on the ground and along the struck, and whose its embers and smoke are (`Bits`: 0 fire, 1 ice, 2 the dawn, 3 lightning, 4 stone, 5 the heath, 6 the black sun). */
  readonly glow: readonly [number, number, number];
  readonly edge: readonly [number, number, number, number];
  readonly cold: number;
  /** When a foe's number lands (ms). */
  numberAt(i: number): number;
  frame(m: Moment): void;
  foe(i: number, m: Moment): FoePose;
  drop(): void;
}
const ELEMENTS: Readonly<Record<BlowSpec['element'], { new (s: BlowStage): BlowElement; warm(): (Mesh<Geometry, Shader> | Sprite)[] }>> = { fire: FireBlow, ice: IceBlow, dawn: DawnBlow, volt: VoltBlow, stone: StoneBlow, heath: HeathBlow, eclipse: EclipseBlow };

/** The pictures an Eidolon's blow is drawn with, fetched as its films are (most have none but their film's own last picture). */
export const loadBlowArt = (id: string): Promise<void> => (BLOWS[id]?.element === 'stone' ? loadStoneArt() : BLOWS[id]?.element === 'heath' ? loadHeathArt() : Promise.resolve());

export const rnd = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const WARM = new Set<string>();
/** An element's shaders made and the figures drawn while the heroes are placed: each drawn on the board's own canvas for a few of its frames, in its corner
 *  and with nothing of it to see (a card makes a shader ready for the picture it is first drawn on, so one warmed elsewhere would be made ready
 *  again in the call). */
export function warmBlow(id: string, stage: Container): void {
  const kind = BLOWS[id]?.element;
  if (!kind || WARM.has(kind)) return;
  WARM.add(kind);
  const box = new Container();
  const bits = new Bits(4);
  bits.begin();
  bits.put(0, 2, 2, 4, 4, 1, 1, 0.012);
  bits.end(0);
  const num = numberOf(0);
  num.scale.set(0.05);
  num.alpha = 0.01;
  const body = new Body(new Sprite(Texture.WHITE));
  body.set({ x: 0, y: 0, rot: 0, size: 1, hot: 1, ice: 0, rim: 1, alpha: 0.02 });
  // (EIDOLON-JOIN: and the renderer's own shader for large shapes, made the first time a fight draws one, at times on the cut's own frame)
  const shape = new Graphics();
  shape.context.batchMode = 'no-batch';
  shape.rect(0, 0, 2, 2).fill({ color: 0, alpha: 0.01 });
  box.addChild(mesh(quad(0, 0, 4, 4), darkLook()), ...ELEMENTS[kind].warm(), bits.mesh, body.mesh, num, shape);
  box.eventMode = 'none';
  stage.addChild(box);
  setTimeout(() => !box.destroyed && box.destroy({ children: true }), 400);
}

/** The screen's size, kept until it changes: asked for on a frame whose page has changed, it has the whole page laid out there and then. */
let size: [number, number] | null = null;
let watched = false;
function screenSize(): [number, number] {
  if (!watched) {
    watched = true;
    window.addEventListener('resize', () => (size = null));
  }
  return (size ??= [innerWidth, innerHeight]);
}

/** How long before the strike the film's cover is used for it (ms). */
export const REHEARSE_MS = 1300;
/** What the blow will ask of the graphics card, asked for ahead, under the film that covers the board: its last picture handed over, and each of its shaders
 *  drawn once over the whole screen, one a frame, so that none of it is done for the first time on the frame of the cut. Called every frame until it
 *  answers false; `drop` takes it away. */
export class Rehearsal {
  private box = new Container();
  private left: (() => Container)[];
  /** (what is drawn once and kept until the strike has drawn its own like it) */
  private kept = new Container();
  constructor(stage: Container, id: string, last: HTMLCanvasElement | null, copy: () => Sprite | null, word: () => Container | null = () => null) {
    const [W, H] = screenSize();
    const kind = BLOWS[id].element;
    const whole = (m: Mesh<Geometry, Shader> | Sprite) => {
      if (m instanceof Sprite) m.setSize(W, H);
      else m.scale.set(W / 4, H / 4);
      return m;
    };
    this.left = [
      () => {
        const sp = new Sprite(last ? Texture.from(last) : Texture.EMPTY);
        sp.setSize(W, H);
        return sp;
      },
      () => whole(mesh(quad(0, 0, 4, 4), darkLook())),
      ...ELEMENTS[kind].warm().map((m) => () => whole(m)),
      () => {
        const bits = new Bits(16);
        bits.begin();
        for (let i = 0; i < 12; i++) bits.put(i, W / 2, H / 2, W / 2, H / 4, i, 0.8, 0.5);
        bits.end(0);
        return bits.mesh;
      },
      () => {
        const sp = copy();
        return sp ? new Body(sp).mesh : new Container();
      },
      () => {
        const w = word();
        if (w) this.kept.addChild(w);
        return new Container();
      },
    ];
    this.box.eventMode = this.kept.eventMode = 'none';
    stage.addChild(this.box, this.kept);
  }
  step(): boolean {
    if (this.box.destroyed) return false;
    for (const c of this.box.removeChildren()) c.destroy();
    const next = this.left.shift();
    if (next) this.box.addChild(next());
    // (its last step hides what is kept, and `drop` lets it go, once the strike has landed)
    else this.kept.visible = false;
    return !!next || this.kept.children.length > 0;
  }
  drop(): void {
    this.left = [];
    if (!this.kept.destroyed) this.kept.destroy({ children: true });
    if (!this.box.destroyed) this.box.destroy({ children: true });
  }
}

/** When the numbers are laid (the scene's ms): a few frames past the cut, whose own frame has enough to do, and well before the first shows. */
const LAY_AT = 60;
/** A number's size on the screen, of its figures'. */
const NUMBER = 0.84;

export class BlowScene {
  private root = new Container();
  /** What stands on the screen and not on the board: the numbers, and the film's last picture. */
  private glass = new Container();
  private words = new Container();
  private dark: Mesh<Geometry, Shader>;
  private bodies = new Container();
  private copies: (Body | null)[];
  private nums: { box: Container; at: number; x: number; y: number }[] = [];
  private spec: BlowSpec;
  private cam: Cam;
  private el: BlowElement;
  private s: BlowStage;
  private from: { x: number; y: number; k: number };
  done = false;
  /** The numbers are to be laid (again). */
  private owed = true;

  constructor(private e: BlowEnv) {
    const spec = (this.spec = e.spec);
    const [W, H] = screenSize();
    this.from = { x: e.world.x, y: e.world.y, k: e.world.scale.x };
    this.bodies.position.set(this.from.x, this.from.y);
    this.bodies.scale.set(this.from.k);
    this.copies = e.foes.map((f) => {
      const sp = e.copy(f.id);
      if (!sp) return null;
      // (one caught between two tiles is struck where it is seen, not where it was going)
      f.at = { x: this.from.x + sp.x * this.from.k, y: this.from.y + sp.y * this.from.k };
      const b = new Body(sp);
      this.bodies.addChild(b.mesh);
      return b;
    });
    this.cam = camOn(e.foes.map((f) => f.at), e.k, W, H, spec.element === 'fire' ? spec.out : 0);
    const c0 = camFrame(this.cam, W, H);
    const on = e.foes.map((f) => ({ x: f.at.x * c0.zoom + c0.tx, y: f.at.y * c0.zoom + c0.ty }));
    // (the row of those the camera holds)
    const held = on.filter((p) => p.x > 0 && p.x < W).map((p) => p.y);
    const row = (held.length ? (Math.min(...held) + Math.max(...held)) / 2 : H * 0.44) - 20 * e.k * c0.zoom * spec.over;
    this.dark = mesh(grid(22, 44), darkLook());
    const cover = e.last ? Math.max(W / e.last.width, H / e.last.height) : 1;
    this.s = {
      spec, foes: e.foes, edges: e.edges, lane: e.lane, mended: e.mended, pose: e.pose, tall: this.copies.map((c) => (c ? c.tall * this.from.k : 60 * e.k)), on, row, W, H, k: e.k, zoom: this.cam.zoom, saver: e.saver,
      U: new Bits(e.saver ? 70 : 150), O: new Bits(e.saver ? 90 : 190), field: new Container(), front: new Container(), cover: new Container(),
      last: e.last ? Texture.from(e.last) : null, fit: e.last ? [W / (e.last.width * cover), H / (e.last.height * cover)] : [1, 1],
    };
    this.glass.addChild(this.words, this.s.cover);
    this.root.addChild(this.dark, this.s.U.mesh, this.s.field, this.bodies, this.s.front, this.s.O.mesh, this.glass);
    this.el = new ELEMENTS[spec.element](this.s);
    for (const c of this.copies) c?.lit(this.el.edge);
    this.root.eventMode = 'none';
    e.stage.addChild(this.root);
  }

  /** A hit of the strike has landed: what it has taken from each so far, and who has fallen. */
  struck(took: ReadonlyMap<number, number>, fallen: (id: number) => boolean): void {
    for (const f of this.e.foes) {
      f.dmg = took.get(f.id) ?? f.dmg;
      f.felled = fallen(f.id);
    }
    this.owed = true;
  }

  /** The numbers, each over its foe and none on another. */
  private lay(): void {
    if (!this.e.numbers) return;
    for (const c of this.words.removeChildren()) c.destroy({ children: true });
    const { on, W, H } = this.s;
    const shown = this.e.foes.map((f, i) => ({ f, i })).filter((x) => x.f.dmg > 0);
    const at = layNumbers(shown.map(({ f, i }) => ({ x: on[i].x + this.spec.out * 0.4, y: on[i].y - 40 * this.e.k * this.cam.zoom, w: (String(Math.round(f.dmg)).length * FIG.step + 12) * NUMBER })), 52 * NUMBER, W, H * 0.1);
    this.nums = shown.map(({ f, i }, n) => {
      const box = numberOf(f.dmg);
      box.visible = false;
      this.words.addChild(box);
      return { box, at: this.el.numberAt(i) + n * 25, ...at[n] };
    });
  }

  /** The scene `ms` after the strike; `now` a clock that never stops (the flames burn through the held beat). `leaving` 0 to 1: the fight's result
   *  is due, and what is left goes. */
  frame(ms: number, now: number, leaving = 0): void {
    if (this.root.destroyed) return;
    const { e, s } = this;
    const b = this.spec.beats;
    const t = heldAt(b, ms / e.pace);
    const { W, H } = s;
    const over = t >= b.END;

    const cam = over ? { zoom: 1, tx: 0, ty: 0 } : camFrame(camAt(this.cam, b, t, W, H), W, H);
    e.stage.scale.set(cam.zoom);
    e.stage.position.set(cam.tx, cam.ty);
    // (the fight runs on under what is left: it keeps to its board)
    const w = e.world, dk = over ? w.scale.x / this.from.k : 1;
    this.root.scale.set(dk);
    this.root.position.set(over ? w.x - this.from.x * dk : 0, over ? w.y - this.from.y * dk : 0);
    // (what is the screen's own stands still on it)
    this.glass.scale.set(1 / cam.zoom);
    this.glass.position.set(-cam.tx / cam.zoom, -cam.ty / cam.zoom);
    this.glass.visible = !over;

    const L = darkLook();
    const lit = L.u.uL as Float32Array;
    lit.fill(0);
    let n = 0;
    const night = darkAt(b, t) * (1 - leaving);
    const m: Moment = {
      t, T: (now % 600000) / 1000, zoom: cam.zoom, over, night,
      stay: (over ? 1 - seg(t, b.END + 900, b.END + 2100) : 1) * (1 - leaving),
      page: (x, y) => ({ x: (x - cam.tx) / cam.zoom, y: (y - cam.ty) / cam.zoom }),
      screen: (p) => ({ x: p.x * cam.zoom + cam.tx, y: p.y * cam.zoom + cam.ty }),
      light: (p, r, a) => {
        if (n < DARK_N && a > 0.01) lit.set([p.x, p.y, r, a], n++ * 4);
      },
    };
    s.U.begin();
    s.O.begin();
    this.el.frame(m);
    e.foes.forEach((fo, i) => {
      const p = this.el.foe(i, m);
      const c = this.copies[i];
      const shown = !!c && !over && p.alpha > 0.01;
      const k = this.from.k;
      if (c) {
        c.mesh.visible = shown;
        if (shown) c.set({ ...p, sunk: p.sunk ? p.sunk / k : 0, x: c.x + p.x / k, y: c.y + (p.sunk ?? 0) / k - (p.lift + c.tall * k * 0.32 * Math.min(1, Math.abs(p.rot))) / k });
      }
      e.pose(fo.id, over ? null : { x: p.x / k, lift: p.lift / k, rot: p.rot, fall: p.fall, hid: !!c && p.hid });
    });
    s.U.end(m.T, this.el.cold);
    s.O.end(m.T, this.el.cold);

    L.u.uDark = night;
    (L.u.uGlow as Float32Array).set(this.el.glow);
    (L.u.uScreen as Float32Array).set([W, H]);
    // (it lies on the screen, whatever the camera does)
    this.dark.position.set(-cam.tx / cam.zoom, -cam.ty / cam.zoom);
    this.dark.scale.set(W / cam.zoom, H / cam.zoom);
    this.dark.visible = night > 0.003;

    // (the numbers: slammed down, held to be read, gone as the light comes)
    if (this.owed && t >= LAY_AT) {
      this.owed = false;
      this.lay();
    }
    for (const q of this.nums) {
      const at = t - q.at;
      q.box.visible = at >= 0 && !over;
      if (!q.box.visible) continue;
      q.box.scale.set(NUMBER * (1 + 0.9 * (1 - easeOut(seg(at, 0, 130)))));
      q.box.position.set(q.x, q.y);
      q.box.alpha = seg(at, 0, 50) * (1 - easeInOut(seg(t, b.BACK + 60, b.BACK + 280)));
    }
    if (t > b.END + 2200 || leaving >= 1) this.done = true;
  }

  /** Take it all away: the stage and every fighter as they were. */
  drop(): void {
    if (this.root.destroyed) return;
    for (const f of this.e.foes) this.e.pose(f.id, null);
    this.e.stage.scale.set(1);
    this.e.stage.position.set(0, 0);
    this.el.drop();
    for (const c of this.copies) c?.destroy();
    // (the shaders are kept for the next call; the shapes go)
    for (const m of [this.dark, this.s.U.mesh, this.s.O.mesh]) {
      const geo = m.geometry;
      m.destroy();
      geo.destroy(true);
    }
    this.root.destroy({ children: true });
    this.s.last?.destroy(true);
    this.done = true;
  }
}
