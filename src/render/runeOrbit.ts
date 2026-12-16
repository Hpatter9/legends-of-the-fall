// RUNE-FLOAT (docs/notes/rune-float.md): the runes a hero wears circle it on the board, looks only. Each worn rune is its level's stones (one
// to five) in a short train on a flat ring round the hero, turning slowly; the stones behind the hero are drawn behind its body, the ones
// in front over it; its feet are lit in the ghost flame of its strongest rune. The stones come from the Blender atlas (`runeArt.ts`), cut
// once into frames; each hero's stones are made when its runes change and only moved after that, so a frame allocates nothing. Reduced
// motion holds them still, face on, with the glow steady. The page asks `hit` which worn rune is under a finger, so it can be dragged off.

import { Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { RUNE_ATLAS, RUNE_CELL, RUNE_COLS, runeRow } from './runeArt';
import { loadImage } from './loadImage';
import { feetColour, glideSlots, orbitStones, spinFrame } from '../runeFloatRules';
import { RUNE_KINDS, type Rune } from '../sim/runes';
import { keepReady } from './texReady';

let frames: Map<string, Texture[]> | null = null;
let loading: Promise<void> | null = null;

/** Cut the atlas into each kind's frames (once). */
export function loadRuneArt(): Promise<void> {
  loading ??= loadImage(RUNE_ATLAS).then((img) => {
    const base = Texture.from(img);
    base.source.style.scaleMode = 'linear';
    keepReady('rune-atlas', base.source);
    const out = new Map<string, Texture[]>();
    for (const kind of RUNE_KINDS) {
      const row = runeRow(kind);
      out.set(kind, Array.from({ length: RUNE_COLS }, (_, i) => new Texture({ source: base.source, frame: new Rectangle(i * RUNE_CELL, row * RUNE_CELL, RUNE_CELL, RUNE_CELL) })));
    }
    frames = out;
  });
  return loading;
}

/** A hero's orbit: the layer behind its body (the feet's light and the stones at the back), the one in front, and its stones. */
interface Ring {
  back: Container;
  front: Container;
  feet: Graphics;
  stones: { sprite: Sprite; rune: Rune }[];
  key: string;
  host: Container;
  /** Where each stone was drawn last (client px) and its size, for `hit`. */
  at: { id: number; x: number; y: number; r: number }[];
}

/** What the page tells the orbit each frame: each hero on the board that wears runes, by unit id: its sprite's root (its feet at 0,0) and
 *  its worn runes. */
export interface Wearer {
  id: number;
  root: Container;
  /** The root's scale (the hero's size): the ring is laid at the hero's own scale. */
  size: number;
  worn: readonly Rune[];
}

export class RuneOrbit {
  private rings = new Map<number, Ring>();
  private held: number | null = null;
  /** RUNE-FLOAT 2: each hero's runes' places on its orbit (radians, by rune id), kept as its ring is made again, so when one is added or
   *  taken off the rest glide to their new even spacing; and when the orbits were last laid (the page's clock). */
  private slots = new Map<number, Map<number, number>>();
  private lastMs = -1;

  /** A worn rune held by the finger: its stones are hidden while it is (null shows them again). */
  hold(id: number | null): void {
    this.held = id;
  }

  /** Each frame: every wearer's ring laid round it and turned, the rings of heroes gone (or with no runes now) taken down. `toScreen` turns a
   *  point of a hero's root into client px, for `hit`. */
  frame(ms: number, wearers: readonly Wearer[], still: boolean, toScreen: (root: Container, x: number, y: number) => { x: number; y: number }): void {
    if (!frames) {
      void loadRuneArt();
      return;
    }
    const live = new Set<number>();
    const dt = this.lastMs < 0 ? 0 : Math.min(250, ms - this.lastMs);
    this.lastMs = ms;
    for (const w of wearers) {
      if (!w.worn.length) continue;
      live.add(w.id);
      const ring = this.ringOf(w);
      const slots = glideSlots(this.slots.get(w.id) ?? new Map(), w.worn.map((r) => r.id), dt, still);
      this.slots.set(w.id, slots);
      const list = orbitStones(w.worn.map((r) => r.lv), ms, still, w.worn.map((r) => slots.get(r.id) ?? 0));
      // (the stones of one rune are made in its order, so the list's `rune` index finds them)
      const byRune = w.worn.map((_, i) => ring.stones.filter((s) => s.rune === w.worn[i]));
      const used = w.worn.map(() => 0);
      const k = 1 / (w.size || 1);
      ring.at = [];
      for (const s of list) {
        const st = byRune[s.rune][used[s.rune]++];
        if (!st) continue;
        const want = s.front ? ring.front : ring.back;
        if (st.sprite.parent !== want) want.addChild(st.sprite);
        const px = s.s * k;
        st.sprite.width = st.sprite.height = px;
        st.sprite.position.set(s.x * k, s.y * k);
        st.sprite.alpha = this.held === st.rune.id ? 0 : s.a;
        st.sprite.texture = frames.get(st.rune.kind)![spinFrame(ms, s.phase, still)];
        const p = toScreen(w.root, s.x * k, s.y * k);
        const q = toScreen(w.root, s.x * k + px / 2, s.y * k);
        ring.at.push({ id: st.rune.id, x: p.x, y: p.y, r: Math.max(12, Math.abs(q.x - p.x) + 6) });
      }
      // (the stones of one rune drawn back to front within each layer)
      for (const layer of [ring.back, ring.front]) layer.children.sort((a, b) => a.y - b.y);
      // (the feet's light breathes slowly; held steady for reduced motion)
      ring.feet.alpha = still ? 0.8 : 0.66 + 0.18 * Math.sin(ms / 700);
    }
    for (const [id, ring] of this.rings) if (!live.has(id) || ring.host.destroyed) this.drop(id);
    for (const id of [...this.slots.keys()]) if (!live.has(id)) this.slots.delete(id);
  }

  /** The worn rune whose stone is under a point (client px), the nearest; undefined when none. */
  hit(x: number, y: number): number | undefined {
    let best: number | undefined;
    let near = Infinity;
    for (const ring of this.rings.values())
      for (const a of ring.at) {
        const d = Math.hypot(a.x - x, a.y - y);
        if (d <= a.r && d < near) {
          near = d;
          best = a.id;
        }
      }
    return best;
  }

  /** Take every ring down (a new board). */
  clear(): void {
    for (const id of [...this.rings.keys()]) this.drop(id);
  }

  private drop(id: number): void {
    const ring = this.rings.get(id);
    if (!ring) return;
    ring.back.destroy({ children: true });
    ring.front.destroy({ children: true });
    this.rings.delete(id);
  }

  /** A wearer's ring, made (or made again when its runes changed) and hung on its sprite's root: the back layer just over its shadow, the
   *  front one over everything of it. */
  private ringOf(w: Wearer): Ring {
    const key = w.worn.map((r) => `${r.id}.${r.kind}.${r.lv}`).join();
    let ring = this.rings.get(w.id);
    if (ring && (ring.key !== key || ring.host !== w.root)) {
      this.drop(w.id);
      ring = undefined;
    }
    if (!ring) {
      const back = new Container();
      const front = new Container();
      back.label = 'runeOrbitBack';
      front.label = 'runeOrbitFront';
      const feet = new Graphics();
      const colour = feetColour(w.worn) ?? '#ffffff';
      const k = 1 / (w.size || 1);
      // (the feet's light: soft rings of the flame's colour, added to what is under them)
      for (const [rx, a] of [[34, 0.22], [25, 0.3], [15, 0.42]] as const) feet.ellipse(0, 0, rx * k, rx * 0.36 * k).fill({ color: colour, alpha: a });
      feet.blendMode = 'add';
      back.addChild(feet);
      const stones: Ring['stones'] = [];
      for (const r of w.worn)
        for (let j = 0; j < r.lv; j++) {
          const sp = new Sprite(frames!.get(r.kind)![0]);
          sp.anchor.set(0.5);
          stones.push({ sprite: sp, rune: r });
        }
      // (behind the body: just over the shadow, the hero's first child)
      w.root.addChildAt(back, Math.min(1, w.root.children.length));
      w.root.addChild(front);
      ring = { back, front, feet, stones, key, host: w.root, at: [] };
      this.rings.set(w.id, ring);
    }
    // (kept on top as the hero's other parts come and go)
    if (ring.front.parent === w.root && w.root.children[w.root.children.length - 1] !== ring.front) w.root.addChild(ring.front);
    return ring;
  }
}
