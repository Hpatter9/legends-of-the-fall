// A menu showcase of the real battle frames: one attack, then idle, with fixed feet and no cropped weapons.
import { sheetInfo } from './sheets';
import { breath, idleFrameAt } from './calmIdleRules';

// (RECAP-REVEAL: `opts.walk` lets an earned hero's arrival, `earnedArrival.ts`, show it walking in first: the walk frames join the
//  crop, and `walk()` loops them until `start`. The summoning reveal does not ask, and is cropped and played as before)
/** The one box round every drawn pixel of a sheet's idle and attack frames (and its walk's, with `walk`), in the frame: the crop the
 *  reveal shows its sprite by. Found once a sheet and kept (SUMMON-SMOOTH: it was read from the pixels at the start of every reveal,
 *  in the reveal's first frame; a draw now finds it ahead, while its cards are being read: `warmReveal`). Null for a sheet not loaded. */
const crops = new Map<string, { x0: number; y0: number; x1: number; y1: number }>();
export function revealCrop(sheet: string, walk = false): { x0: number; y0: number; x1: number; y1: number } | null {
  const info = sheetInfo(sheet);
  if (!info) return null;
  const { img, w, h, perRow, rows, counts } = info;
  const hasAttack = rows.includes('attack') && counts.attack > 0;
  const hasWalk = walk && rows.includes('walk') && counts.walk > 0;
  const key = `${sheet}:${hasWalk ? 1 : 0}`;
  const known = crops.get(key);
  if (known) return known;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  // (SUMMON-SHOW: the frames are read on a scratch canvas kept in memory, `willReadFrequently`: reading back the shown canvas, which
  //  lives on the graphics card, took seconds a hero on a slow phone and held up a ten-draw's run of reveals)
  const scan = document.createElement('canvas');
  scan.width = w;
  scan.height = h;
  const sg = scan.getContext('2d', { willReadFrequently: true })!;
  for (const anim of [...(hasAttack ? ['idle', 'attack'] : ['idle']), ...(hasWalk ? ['walk'] : [])]) {
    for (let n = 0; n < counts[anim]; n++) {
      sg.clearRect(0, 0, w, h);
      sg.drawImage(img, (n % perRow) * w, (rows.indexOf(anim) + Math.floor(n / perRow)) * h, w, h, 0, 0, w, h);
      const data = sg.getImageData(0, 0, w, h).data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] <= 8) continue;
        x0 = Math.min(x0, x); y0 = Math.min(y0, y);
        x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
    }
  }
  if (x0 > x1 || y0 > y1) { x0 = y0 = 0; x1 = w - 1; y1 = h - 1; }
  const box = { x0, y0, x1, y1 };
  crops.set(key, box);
  return box;
}

export function revealSprite(sheet: string, reduced: boolean, opts: { walk?: boolean } = {}): { canvas: HTMLCanvasElement; start(attack: boolean): void; stop(): void; walk(): void; facesRight: boolean } {
  const canvas = document.createElement('canvas');
  canvas.className = 'trFigure';
  canvas.setAttribute('aria-hidden', 'true');
  const info = sheetInfo(sheet);
  const g = canvas.getContext('2d')!;
  let raf = 0;
  let started = false;
  const stop = () => { cancelAnimationFrame(raf); };
  if (!info) return { canvas, start() {}, stop, walk() {}, facesRight: true };
  const { img, w, h, perRow, rows, counts, figure, facesRight } = info;
  const hasAttack = rows.includes('attack') && counts.attack > 0;
  const hasWalk = !!opts.walk && rows.includes('walk') && counts.walk > 0;
  const source = (anim: string, frame: number) => ({
    x: (frame % perRow) * w,
    y: (rows.indexOf(anim) + Math.floor(frame / perRow)) * h,
  });
  // Find one crop across both animations, so the attack's reach fits and the figure never jumps between frames.
  canvas.width = w;
  canvas.height = h;
  const { x0, y0, x1, y1 } = revealCrop(sheet, hasWalk)!;
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  canvas.width = cw + 4;
  canvas.height = ch + 4;
  const scale = Math.min(140 / figure, 285 / canvas.width, 180 / canvas.height);
  canvas.style.width = `${Math.round(canvas.width * scale)}px`;
  canvas.style.height = `${Math.round(canvas.height * scale)}px`;
  g.imageSmoothingEnabled = false;
  let previous = '';
  const draw = (anim: string, frame: number, br = { sx: 1, sy: 1 }) => {
    const key = `${anim}:${frame}:${br.sy.toFixed(4)}`;
    if (key === previous) return;
    previous = key;
    const s = source(anim, frame);
    g.clearRect(0, 0, canvas.width, canvas.height);
    // (CALM-IDLES: a calmed idle breathes about its feet, the crop's foot; the crop's two pixels of room take the breath)
    g.setTransform(br.sx, 0, 0, br.sy, (1 - br.sx) * (2 + cw / 2), (1 - br.sy) * (2 + ch));
    g.drawImage(img, s.x + x0, s.y + y0, cw, ch, 2, 2, cw, ch);
    g.setTransform(1, 0, 0, 1, 0, 0);
    canvas.dataset.anim = anim;
    canvas.dataset.frame = `${frame}`;
  };
  draw('idle', idleFrameAt(sheet, counts.idle, 0, sheet, true));
  return {
    canvas,
    facesRight,
    walk() {
      if (started || !hasWalk || reduced) return;
      const at = performance.now();
      const tick = (now: number) => {
        draw('walk', Math.floor(Math.max(0, now - at) / 110) % counts.walk);
        raf = requestAnimationFrame(tick);
      };
      tick(at);
    },
    start(attack) {
      if (started) return;
      started = true;
      cancelAnimationFrame(raf);
      const at = performance.now();
      const attackMs = attack && hasAttack && !reduced ? 650 : 0;
      const tick = (now: number) => {
        const elapsed = Math.max(0, now - at);
        if (elapsed < attackMs) draw('attack', Math.min(counts.attack - 1, Math.floor(elapsed / attackMs * counts.attack)));
        // (CALM-IDLES: the cast's one idle tempo, a restless idle on its steady frames, breathing)
        else draw('idle', idleFrameAt(sheet, counts.idle, elapsed - attackMs, sheet, reduced), breath(sheet, elapsed - attackMs, sheet, reduced));
        if (!reduced) raf = requestAnimationFrame(tick);
      };
      tick(at);
    },
    stop,
  };
}
