// FOE-HIRES (docs/notes/foe-hires.md): a foe's painted face for the small places that showed a crop of its pixel sprite (the unit card,
// the nemesis board, the taunt cut-in, the duel's bar, the daily's boss). The face (`foeFaceRules.ts`) is loaded once, then each canvas
// is drawn from it smoothly at three times its size, so it stays sharp on a phone. Until it has loaded (or if it never does) the canvas
// shows the sprite portrait it was given.

import { foeFaceOf, foeFaceUrl, foePaintingOf } from './foeFaceRules';
import { figArt } from './render/paintedArt';

const pictures = new Map<string, HTMLImageElement>();
/** How many canvas pixels a face takes for each CSS pixel it is shown at. */
const SHARP = 3;

/**
 * Foe `def`'s painted face as a canvas shown at `size` CSS pixels (where the place's own stylesheet does not size it), or `fallback`
 * itself when the foe has no painting.
 */
export function foeFace(def: string, size: number, fallback: HTMLCanvasElement): HTMLCanvasElement {
  const id = foeFaceOf(def);
  if (!id) return fallback;
  const c = document.createElement('canvas');
  c.width = c.height = size * SHARP;
  c.className = 'foeFace';
  c.dataset.face = id;
  c.style.setProperty('--ff', `${size}px`);
  const g = c.getContext('2d');
  if (!g) return fallback;
  const draw = (from: CanvasImageSource, smooth: boolean): void => {
    g.clearRect(0, 0, c.width, c.height);
    g.imageSmoothingEnabled = smooth;
    g.imageSmoothingQuality = 'high';
    g.drawImage(from, 0, 0, c.width, c.height);
  };
  draw(fallback, false);
  const url = foeFaceUrl(id);
  let img = pictures.get(url);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = url;
    pictures.set(url, img);
  }
  const pic = img;
  if (pic.complete && pic.naturalWidth) draw(pic, true);
  else pic.addEventListener('load', () => draw(pic, true), { once: true });
  return c;
}

/**
 * BOSS-INTRO-FACES: a boss's whole painted figure for its intro card, where it has no herald painting: the cine painting of its kind (or
 * of the painted foe drawn from its sheet), as an upright cutout. Null when it has none: the card keeps the sprite's whole figure.
 */
export function bossFigure(def: string, cls: string): HTMLImageElement | null {
  // (a face-only foe has no cine painting: the card keeps the sprite's whole figure)
  const id = foePaintingOf(def);
  const art = id ? figArt(`foe:${id}`) : null;
  if (!art) return null;
  const img = document.createElement('img');
  img.src = art.url;
  img.className = `${cls} bossFigure`;
  img.alt = '';
  img.draggable = false;
  return img;
}
