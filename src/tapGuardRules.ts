// MENU-GLITCH: the rule behind the page's ghost-click guard (`tapGuard.ts`), kept free of the DOM so a test can read it.
//
// On a phone, the click a tap makes is aimed afresh after the finger's pointerup has run. A scene that acts on pointerup (the camp's
// heroes, the tavern's board) opens a panel there, and the click then lands on whatever of the new panel is under the finger: a
// quest row, a tab, a Close. A click is that ghost when it lands on something unrelated to what the finger went down on (neither it,
// inside it nor round it), soon after the finger lifted, while what it went down on is still on the page.

/** The little a node needs for the rule (a DOM Node has all of it). */
export interface TapNode {
  contains(other: TapNode | null): boolean;
  readonly isConnected: boolean;
}

/** How long after the finger lifts a stray click still counts as that tap's (a real click comes within a frame or two). */
export const GHOST_MS = 600;

/** Whether a click is a ghost to swallow: `down` is what the finger went down on, `msSinceUp` the time since it lifted. A click with no
 *  tap before it (a key, a script, a screen reader) is never one. FIX-RUNS: nor is one that lands in the very control the finger went
 *  down in (`sameControl`: both inside one button, link or label): a phone aims the click afresh, and a finger down on a button's icon
 *  often has its click aimed at the label beside it, a sibling, neither inside the other. That click was swallowed, and the button did
 *  nothing: at 360 px wide the middle of every tier pill on an army's page (its star beside its count) was such a seam. */
export function isGhostClick(down: TapNode | null, target: TapNode | null, msSinceUp: number, sameControl = false): boolean {
  if (sameControl) return false;
  if (!down || !target || msSinceUp > GHOST_MS) return false;
  // (what the finger went down on was taken away, a list drawn again under it: the click on the new one is the tap's own)
  if (!down.isConnected) return false;
  return !(down === target || down.contains(target) || target.contains(down));
}

/** FIX-FINGERS (docs/notes/fix-fingers.md): the longest a finger's bounce is off the glass (ms), and how far it strays (page pixels). A
 *  person tapping twice as fast as they can lifts for longer than this; a finger that skips on the glass lands again well within it. */
export const BOUNCE_MS = 70;
export const BOUNCE_PX = 16;

/** Whether a finger set down at `down` is the same tap bouncing: just lifted (`up`), and landed again on the same spot. Times are the
 *  events' own (the finger's), so a page that was busy reads them right. `other`: it landed on another control while the first was still
 *  there to be pressed: two thumbs on two buttons side by side, both meant. */
export const isBounce = (up: { x: number; y: number; t: number; other?: boolean } | null, down: { x: number; y: number; t: number }): boolean =>
  !!up && !up.other && down.t >= up.t && down.t - up.t < BOUNCE_MS && Math.hypot(down.x - up.x, down.y - up.y) <= BOUNCE_PX;
