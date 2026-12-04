// The backdrop behind the board. BATTLE-VISTA (docs/notes/battle-vista.md, the rules in `vistaRules.ts`): the land far below the board's
// clifftop, seen from the board's own angle: each land's painting (`src/art/vista/<land>.webp`, served as `vista/<land>.webp`) once it
// has landed, laid so it follows the camera only in part and never shows an edge; until then a stand-in of a deep gradient in the land's
// colours, drifting mist and the land's motes, all of it CSS on the compositor (still for reduced motion). The rift worlds keep their own
// picture. The old side-on parallax packs (the highlands' Mountain Backgrounds m1 set, `src/art/areas/<area>/bgN.png`) are no longer laid
// behind a fight; the story films still draw from them (`backdropFiles`).

import { worldPicture } from '../sanctuaryArt';
import type { RiftWorld } from '../sim/sanctuary';
import type { Area } from '../sim/board';
import { coverMatrix, PAINT_H, PAINT_W, lockedMatrix, PLATEAUS, standInShift, VISTA, VISTA_LIFE, vistaPlace, vistaUrl, type Plateau } from './vistaRules';
import { VISTA_EDGES, VISTA_PAINTED } from '../vistaArtData';

const LAYERS: Record<Area, number> = { highlands: 5, forest: 5, snow: 3, desert: 5, volcano: 3, dungeon: 4, plains: 4, autumn: 5, swamp: 6, graveyard: 6, ruins: 6, temple: 5, crystal: 5, forge: 4, shrine: 6, warcamp: 5, oasis: 5 };
const file = (area: Area, n: number) => (area === 'highlands' ? `bg${n}.png` : `areas/${area}/bg${n}.png`);

/** The light over the backdrop: a gradient laid on top of the layers. */
const TINT: Record<Area, string> = {
  highlands: 'linear-gradient(rgba(20, 10, 6, 0.1), rgba(20, 10, 6, 0.35))',
  forest: 'linear-gradient(rgba(6, 20, 8, 0.1), rgba(4, 12, 6, 0.4))',
  snow: 'linear-gradient(rgba(200, 225, 255, 0.05), rgba(30, 50, 90, 0.3))',
  desert: 'linear-gradient(rgba(255, 200, 120, 0.08), rgba(90, 40, 10, 0.3))',
  volcano: 'linear-gradient(rgba(60, 0, 0, 0.15), rgba(40, 0, 0, 0.45))',
  dungeon: 'linear-gradient(rgba(10, 8, 24, 0.2), rgba(4, 4, 12, 0.5))',
  plains: 'linear-gradient(rgba(255, 244, 200, 0.05), rgba(20, 40, 10, 0.3))',
  autumn: 'linear-gradient(rgba(255, 200, 120, 0.06), rgba(60, 24, 6, 0.35))',
  swamp: 'linear-gradient(rgba(10, 30, 20, 0.15), rgba(4, 14, 10, 0.45))',
  graveyard: 'linear-gradient(rgba(10, 16, 14, 0.2), rgba(4, 6, 8, 0.5))',
  ruins: 'linear-gradient(rgba(255, 230, 190, 0.05), rgba(50, 36, 20, 0.35))',
  temple: 'linear-gradient(rgba(255, 240, 200, 0.05), rgba(10, 36, 20, 0.3))',
  crystal: 'linear-gradient(rgba(20, 20, 70, 0.15), rgba(6, 6, 30, 0.45))',
  forge: 'linear-gradient(rgba(60, 10, 0, 0.15), rgba(30, 4, 0, 0.45))',
  shrine: 'linear-gradient(rgba(10, 6, 30, 0.1), rgba(6, 2, 18, 0.4))',
  warcamp: 'linear-gradient(rgba(80, 20, 0, 0.1), rgba(40, 10, 0, 0.4))',
  oasis: 'linear-gradient(rgba(255, 224, 160, 0.05), rgba(90, 50, 10, 0.25))',
};

let shown: string | null = null;
let layers: { paint: HTMLElement | null; drift: HTMLElement | null } = { paint: null, drift: null };
/** Where the board's middle rests on the screen when it is pinched all the way out (a share of the screen's height; the page says). */
let restY = 0.4;
let last = { fx: 0, fy: 0, zoom: 1 };
/** The land shown, and where the board is on the screen (the world's scale and origin, its tiles' box): a painting is locked to it. */
let land: Area | null = null;
let lock: { k: number; ox: number; oy: number; board: Plateau } | null = null;

/** The files of an area's old parallax layers, back to front (the story films lay their own copy). */
export const backdropFiles = (area: Area): string[] => Array.from({ length: LAYERS[area] }, (_, i) => file(area, i + 1));

const el = (cls: string, tag: keyof HTMLElementTagNameMap = 'div'): HTMLElement => {
  const e = document.createElement(tag);
  e.className = cls;
  return e;
};

/** Show an area's backdrop (nothing to do when it is already up). */
export function setBackdrop(area: Area, world?: RiftWorld): void {
  const sky = document.getElementById('sky');
  if (!sky || shown === (world ?? area)) return;
  shown = world ?? area;
  sky.replaceChildren();
  layers = { paint: null, drift: null };
  sky.classList.remove('bvOn');
  if (world) {
    const layer = document.createElement('div');layer.className = 'riftBattleBackdrop';layer.append(worldPicture(world));sky.append(layer);
    sky.style.setProperty('--tint', TINT[area]);return;
  }
  const look = VISTA[area];
  land = area;
  sky.classList.add('bvOn');
  sky.dataset.land = area;
  sky.style.setProperty('--bvTop', look.top);
  sky.style.setProperty('--bvMid', look.mid);
  sky.style.setProperty('--bvDeep', look.deep);
  sky.style.setProperty('--bvMist', look.mist);
  sky.style.setProperty('--bvMote', look.moteColour);
  sky.style.setProperty('--tint', TINT[area]);
  // (a painted land: its deep takes the painting's own colours at its top and its foot, so where the painting is smaller than the screen
  // its feathered edges fade into them)
  const edge = VISTA_EDGES[area];
  sky.classList.toggle('bvPainted', !!edge);
  if (edge) {
    sky.style.setProperty('--bvTop', edge[0]);
    sky.style.setProperty('--bvMid', edge[1]);
    sky.style.setProperty('--bvDeep', edge[1]);
  }
  // (the deep: the stand-in's gradient, under the painting too while it is fetched)
  sky.append(el('bvDeep'));
  if (VISTA_PAINTED.includes(area)) {
    // (the painting, and its life laid on it in its own shares, so they move with it: `VISTA_LIFE`)
    const paint = el('bvPaint');
    const img = el('bvPic', 'img') as HTMLImageElement;
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
    img.src = vistaUrl(area);
    paint.append(img);
    VISTA_LIFE[area].forEach((spot, i) => {
      const e = el(`bvLife bvL-${spot.kind}`);
      e.style.left = `${((spot.x - spot.w / 2) * 100).toFixed(2)}%`;
      e.style.top = `${((spot.y - spot.h / 2) * 100).toFixed(2)}%`;
      e.style.width = `${(spot.w * 100).toFixed(2)}%`;
      e.style.height = `${(spot.h * 100).toFixed(2)}%`;
      if (spot.colour) e.style.setProperty('--c', spot.colour);
      e.style.animationDelay = `${-(i * 2.3).toFixed(1)}s`;
      if (spot.kind === 'birds') for (let k = 0; k < 3; k++) e.append(el('bvBird', 'i'));
      paint.append(e);
    });
    sky.append(paint);
    layers.paint = paint;
  }
  // (the life over it: mist drifting across, and the land's motes rising or falling; a wrapper slides with the camera, the layers in it move
  //  by themselves)
  const drift = el(`bvDrift bvMote-${look.mote}${look.rise ? ' bvRise' : ''}`);
  drift.append(el('bvMistA'), el('bvMistB'), el('bvMotesA'), el('bvMotesB'));
  sky.append(drift);
  layers.drift = drift;
  placeVista();
}

/** Where the board's middle rests on the screen at the widest zoom, as a share of its height (the room the bars and the bench leave). */
export function setVistaRest(share: number): void {
  if (Number.isFinite(share) && share > 0 && share < 1) restY = share;
}

/** BATTLE-VISTA: where the board is on the screen: the world's scale `k`, its origin's place (`ox`, `oy`, screen px) and the corners of the
 *  board's top surface (world px, `surfaceCorners`). A painted land's painting is locked to it, its plateau under the board (`lockedMatrix`). */
export function lockVista(k: number, ox: number, oy: number, board: Plateau): void {
  const was = lock;
  if (was && Math.abs(was.k - k) < 1e-5 && Math.abs(was.ox - ox) < 0.05 && Math.abs(was.oy - oy) < 0.05 && was.board === board) return;
  lock = { k, ox, oy, board };
  placeVista();
}

/** Slide the backdrop with the camera, a part as far as the board (`fx`, `fy`: the camera from the board's middle in shares of the board,
 *  about -0.5 to 0.5; `zoom`: the camera's zoom over the widest the player may pinch out to). */
export function panBackdrop(fx: number, fy: number, zoom = 1): void {
  if (Math.abs(fx - last.fx) < 1e-4 && Math.abs(fy - last.fy) < 1e-4 && Math.abs(zoom - last.zoom) < 1e-4) return;
  last = { fx, fy, zoom };
  placeVista();
}

function placeVista(): void {
  const w = innerWidth;
  const h = innerHeight;
  const { fx, fy, zoom } = last;
  if (layers.paint) {
    // (locked to the board where the page has said where it is; else, as the stand-in's depth, following the camera in part)
    if (lock && land) {
      const c = lock.board;
      const cx = lock.ox + ((c.left[0] + c.right[0]) / 2) * lock.k;
      const cy = lock.oy + ((c.top[1] + c.bottom[1]) / 2) * lock.k;
      const m = coverMatrix(lockedMatrix(PLATEAUS[land], lock.k, lock.ox, lock.oy, c), w, h, cx, cy);
      // (its size is the painting's own, set once; only the matrix moves it, so the page's layout is never asked again)
      if (layers.paint.dataset.sized !== '1') {
        layers.paint.style.width = `${PAINT_W}px`;
        layers.paint.style.height = `${PAINT_H}px`;
        layers.paint.dataset.sized = '1';
      }
      layers.paint.style.transform = `matrix(${m.a.toFixed(5)}, ${m.b.toFixed(5)}, ${m.c.toFixed(5)}, ${m.d.toFixed(5)}, ${m.e.toFixed(1)}, ${m.f.toFixed(1)})`;
    } else {
      const p = vistaPlace(w, h, zoom, fx, fy, restY);
      layers.paint.style.width = `${p.width.toFixed(1)}px`;
      layers.paint.style.height = `${p.height.toFixed(1)}px`;
      layers.paint.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
    }
  }
  if (layers.drift) {
    const s = standInShift(w, h, zoom, fx, fy);
    layers.drift.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) scale(${s.scale.toFixed(3)})`;
  }
}
