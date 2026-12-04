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
export const retireNow = (still: boolean): boolean => still;
/** The section's things drawn into its picture at a time (each a column with what stands on it), in depth order onto what is drawn. */
export const RETIRE_DRAW_EACH = 12;
