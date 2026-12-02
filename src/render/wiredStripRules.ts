// ART-WIRE-SMALL (docs/notes/art-wire-small.md): the owner's painted strips for the fight that are not in an atlas, as data: how each
// is cut, where its foot is and how long each frame shows. Pure: the tests read it, `wiredStrips.ts` draws them.

/** BATTLE-FEEL's ground fire (`art-source/fx/ground-fire-loop.png`): eight 128 x 96 frames of low fire filling one tile's diamond
 *  (128 x 64, its bottom point 8 px above the frame's bottom), laid at half size on the board's 64 x 32 tile, looping. */
export const GROUND_FIRE = { w: 128, h: 96, n: 8, frameMs: 100, scale: 0.5, anchorY: (96 - 8 - 32) / 96 } as const;

/** Ilyra's guardian (`art-source/fx/ilyra-guardian.png`, cut by `tools/art-wire-small/cut.py`): six 120 x 192 frames (a point of light,
 *  folded wings, spread and bright, feathers falling, fading, motes), the feet line at y 165. Each frame's time, in ms: it holds the
 *  catching pose while Death Denied holds its allies up. At `scale` the figure (about 103 px of its frame) stands about one and a half
 *  times a hero's height over the friend, its wings out past the body. */
export const GUARDIAN = { w: 120, h: 192, n: 6, anchorY: 165 / 192, scale: 1.4, alpha: 0.9, frameMs: [120, 180, 560, 420, 280, 200] } as const;

/** The whole of the guardian's show, in ms. */
export const guardianMs = (): number => GUARDIAN.frameMs.reduce((a, b) => a + b, 0);

/** The guardian's frame at `t` ms into its show, or -1 once it is over. Kept still (reduced motion), it shows its catching pose,
 *  frame 2, the whole time. */
export function guardianFrame(t: number, still = false): number {
  if (t < 0 || t >= guardianMs()) return -1;
  if (still) return 2;
  let at = 0;
  for (let i = 0; i < GUARDIAN.n; i++) {
    at += GUARDIAN.frameMs[i];
    if (t < at) return i;
  }
  return -1;
}

/** The ground fire's frame at `t` ms (looping; the first frame, kept still). */
export const groundFireFrame = (t: number, still = false): number => (still ? 0 : Math.floor(Math.max(0, t) / GROUND_FIRE.frameMs) % GROUND_FIRE.n);
