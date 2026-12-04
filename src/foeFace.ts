// FOE-HIRES (docs/notes/foe-hires.md): a foe's painted face for the small places that showed a crop of its pixel sprite (the unit card,
// the nemesis board, the taunt cut-in, the duel's bar, the daily's boss). The face (`foeFaceRules.ts`) is loaded once, then each canvas
// is drawn from it smoothly at three times its size, so it stays sharp on a phone. Until it has loaded (or if it never does) the canvas
// shows the sprite portrait it was given.

import { foeFaceOf, foeFaceUrl } from './foeFaceRules';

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
