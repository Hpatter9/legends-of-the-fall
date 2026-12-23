// DUCHESS-EIDOLON: Duchess from the owner's paintings (tools/duchess-eidolon/pack.py): her four looks, each a sheet of 24 cels (a slow stride, standing and breathing, lying down, her head
// bowed to the ground), with whatever has been hung on her put on at the collar, cel by cel. Every place that draws her small asks here: the camp, the castle map, the fight's
// edge and the field, her card, the bows. Behind `SEVENTH`, as all of her is; which cel she is in is `goatCel` (`render/duchessRules.ts`).

import look1 from './art/duchess/look-1.webp';
import look2 from './art/duchess/look-2.webp';
import look3 from './art/duchess/look-3.webp';
import look4 from './art/duchess/look-4.webp';
import keepUrl from './art/duchess/keepsakes.webp';
import { DUCHESS_CEL, HUNG } from './duchessArtData';
import { FRAME, goatCel, HUNG_AS, type DuchessCosmeticId, type Goat } from './render/duchessRules';
import { hungAt } from './duchessHungRules';
import { loadImage } from './render/loadImage';
import { settings } from './settings';
import type { DuchessLook } from './sim/duchessDay';

/** Which of her four looks she wears now (`main.ts` sets it from the save). */
export const DUCHESS_LOOK: { of: () => DuchessLook } = { of: () => 1 };
const URLS: Record<DuchessLook, string> = { 1: look1, 2: look2, 3: look3, 4: look4 };

const pics = new Map<string, HTMLImageElement | null>();
/** A picture once it has loaded (asked for the first time it is wanted). */
function pic(url: string): HTMLImageElement | null {
  if (!pics.has(url)) {
    pics.set(url, null);
    void loadImage(url).then((im) => pics.set(url, im), () => undefined);
  }
  return pics.get(url) ?? null;
}

/** Her sheet as she is now, made once a look, a thing hung and a size: `cel` px a cel (her own `DUCHESS_CEL`, or smaller for a canvas drawn in few pixels). Null until its
 *  pictures are in. */
const sheets = new Map<string, HTMLCanvasElement>();
export function duchessSheet(cel = DUCHESS_CEL, look: DuchessLook = DUCHESS_LOOK.of(), hat: DuchessCosmeticId = settings().duchessHat): HTMLCanvasElement | null {
  const thing = HUNG_AS[hat];
  const key = `${look}|${thing ?? ''}|${cel}`;
  const had = sheets.get(key);
  if (had) return had;
  const im = pic(URLS[look]);
  const keep = thing === undefined ? null : pic(keepUrl);
  if (!im || (thing !== undefined && !keep)) return null;
  const c = document.createElement('canvas');
  c.width = cel * 6;
  c.height = cel * 4;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, 0, 0, c.width, c.height);
  if (keep && thing !== undefined)
    for (let i = 0; i < 24; i++) {
      const h = hungAt(look, i, thing, cel);
      g.save();
      g.beginPath();
      g.rect((i % 6) * cel, Math.floor(i / 6) * cel, cel, cel);
      g.clip();
      g.translate((i % 6) * cel + h.x, Math.floor(i / 6) * cel + h.y);
      g.rotate(h.rot);
      g.drawImage(keep, thing * 96, 0, HUNG[thing].w, HUNG[thing].h, -HUNG[thing].hold[0] * h.k, -HUNG[thing].hold[1] * h.k, HUNG[thing].w * h.k, HUNG[thing].h * h.k);
      g.restore();
    }
  // (one look and one thing are worn at a time: the last few are kept)
  if (sheets.size > 5) sheets.delete(sheets.keys().next().value!);
  sheets.set(key, c);
  return c;
}

/** Her pictures asked for ahead, so she is there the first time she is drawn. */
export function warmDuchess(): void {
  duchessSheet();
}

/** Draw her at a cel (row and column), her hooves' middle at (`x`, `foot`), in a box `size` px across, facing right or left. */
export function drawCel(g: CanvasRenderingContext2D, cel: { row: number; col: number }, x: number, foot: number, size: number, face: 1 | -1, px = DUCHESS_CEL): void {
  const sheet = duchessSheet(px);
  if (!sheet) return;
  g.save();
  g.imageSmoothingEnabled = px !== size;
  g.imageSmoothingQuality = 'high';
  g.translate(x, foot);
  if (face === -1) g.scale(-1, 1);
  g.drawImage(sheet, cel.col * px, cel.row * px, px, px, -size / 2, -size, size, size);
  g.restore();
}
/** Draw her as she is now. */
export const drawDuchess = (g: CanvasRenderingContext2D, goat: Goat, now: number, x: number, foot: number, size = FRAME, reduced = false, px = DUCHESS_CEL): void => drawCel(g, goatCel(goat, now, reduced, DUCHESS_LOOK.of()), x, foot, size, goat.face, px);

/** Her six frames in the old strip's layout (three facing left, three right, the middle one of each standing), for the old scene player. */
export async function duchessStrip(): Promise<HTMLCanvasElement | null> {
  await Promise.all([loadImage(URLS[DUCHESS_LOOK.of()]), loadImage(keepUrl)]).catch(() => undefined);
  for (let i = 0; i < 20 && !duchessSheet(FRAME); i++) await new Promise((r) => setTimeout(r, 50));
  if (!duchessSheet(FRAME)) return null;
  const c = document.createElement('canvas');
  c.width = FRAME * 6;
  c.height = FRAME;
  const g = c.getContext('2d')!;
  [[0, 1], [1, 0], [0, 4]].forEach(([row, col], i) => {
    drawCel(g, { row, col }, i * FRAME + FRAME / 2, FRAME, FRAME, -1, FRAME);
    drawCel(g, { row, col }, (i + 3) * FRAME + FRAME / 2, FRAME, FRAME, 1, FRAME);
  });
  return c;
}
