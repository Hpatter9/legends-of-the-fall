// MARCH-STUTTER (docs/notes/march-stutter.md): the hand-over from one wave to the next, kept smooth. The owner (the Android app, a Galaxy
// S21): "the game gets slow once the heroes are walking to the next section but only after they get to their spot and the king zooms to
// behind them. it stutters a bit." Pure: the rules of when the page may do its heavy work through a hand-over. The page carries them out.

/** A frame is still when nothing on the screen is travelling: no march, the camera moved less than `CAM_STILL_PX` screen px and its
 *  zoom less than `ZOOM_STILL` since the last frame, and the king's disc gliding slower than `DISC_STILL` world px a second. */
export const CAM_STILL_PX = 0.5;
export const ZOOM_STILL = 0.0005;
export const DISC_STILL = 4;
export function stillFrame(p: { marching: boolean; camPx: number; zoomStep: number; discSpeed: number }): boolean {
  return !p.marching && p.camPx < CAM_STILL_PX && Math.abs(p.zoomStep) < ZOOM_STILL && p.discSpeed < DISC_STILL;
}

/** How many still frames in a row there have been, after this one: a moving frame starts the count again. */
export const stillRun = (before: number, still: boolean): number => (still ? before + 1 : 0);

/** Heavy work that waits for the screen to be still (a sheet handed to the graphics card) waits for `QUIET_FRAMES` still frames in a row,
 *  so a camera that pauses for a frame in the middle of its ease is not mistaken for one at rest. */
export const QUIET_FRAMES = 3;
export const quiet = (run: number): boolean => run >= QUIET_FRAMES;

/** The section the party walked off is made into one picture for the road behind (`BoardView.retire`): its tiles made for at most
 *  `RETIRE_SLICE_MS` of each frame from the party's arrival (the phone's frame is about 16 ms), and the picture itself, drawn in one go,
 *  taken in their place on a still frame. Until then its live tiles stay on show, as they were. */
export const RETIRE_SLICE_MS = 3;
/** WAVE-START: how much of a frame goes to a section of the road behind being made into its picture as a run is carried on part-way (ms).
 *  While the camera moves, a slice as under the march. On a still frame more, so they are all there sooner: a quarter of the time between
 *  frames where a device draws few of them (`gap`), and never more than `BAKE_SLICE_MOST`. */
export const BAKE_SLICE_MS = 8;
export const BAKE_SLICE_MOST = 24;
export const bakeSlice = (still: boolean, gap: number): number => (still ? Math.min(BAKE_SLICE_MOST, Math.max(BAKE_SLICE_MS, gap / 4)) : RETIRE_SLICE_MS);
export const retireNow = (still: boolean): boolean => still;
/** The section's things drawn into its picture at a time (each a column with what stands on it), in depth order onto what is drawn. */
export const RETIRE_DRAW_EACH = 12;

/** MARCH-STUTTER 2: the next fight's board is made ahead from the march's rehearsal of it (`BoardView.prebuild`), in the same slice as the
 *  section walked off and after it: only once that section is drawn into its picture (or there is none). */
export const prebuildNow = (retireDrawn: boolean): boolean => retireDrawn;

/** A board's content as the board's view draws it (every part of it, and the look and the turn it is drawn with): the deploy takes the
 *  board made ahead from the rehearsal's copy only when the fight's own has the same key. Any difference at all (a trap, a flood, a tile's
 *  height or ground, a hazard) and the deploy makes its board as it always did. A board that cannot be written out is never taken. */
let unkeyed = 0;
export function boardKey(board: unknown, look: unknown, rot: number): string {
  try {
    return JSON.stringify([board, look, rot]);
  } catch {
    return `unkeyed:${++unkeyed}`;
  }
}
