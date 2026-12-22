// MENU-GLITCH: the page's ghost-click guard. A tap's click that lands on a panel the same tap opened (on pointerup, before the click
// is aimed) is swallowed, so a tap opens a panel without also pressing what of it was under the finger. The rule is in
// `tapGuardRules.ts`. A label's click on its control, and a click with no tap before it, pass.

import { BOUNCE_PX, GHOST_MS, isBounce, isGhostClick } from './tapGuardRules';
import { toolHook } from './toolHooks';

/** One finger lifted: where and when (the event's own time), what it had gone down on, the control that is part of,
 *  A tap and its bounces share one `tap`, a lift of a tap of its own has one to itself. */
interface Lift {
  x: number;
  y: number;
  t: number;
  down: Node | null;
  on: Element | null;
  tap: { clicked: boolean };
}
/** The lifts whose clicks may still come, oldest first. */
let lifts: Lift[] = [];
/** The last finger lifted, and the ones down now (by pointer: two thumbs are two). */
let last: Lift | null = null;
const downs = new Map<number, { node: Node | null; bounce: boolean }>();
/** What the guard swallowed as a bounce, for the checks (`window.__tapGuard`). */
const eaten: { x: number; y: number; t: number; on: string }[] = [];
/** And as a ghost: a tap's click on a panel the same tap opened. */
const ghosts: typeof eaten = [];
const note = (list: typeof eaten, e: MouseEvent, t: Node | null): void => {
  list.push({ x: e.clientX, y: e.clientY, t: Math.round(e.timeStamp), on: (t instanceof Element && (t.id || String(t.className))) || '' });
  if (list.length > 400) list.shift();
};

/** The control a node is of (the thing a tap on it presses), or the node itself. */
const controlOf = (n: EventTarget | null): Element | null => (n instanceof Element ? (n.closest('button, a, input, select, textarea, summary, [role="button"]') ?? n) : null);
/** The things a tap presses as one: a click anywhere in one of them is that control's, whichever of its parts it lands on. */
const PRESSED_AS_ONE = 'button, a[href], label, summary, [role="button"], [role="tab"], [role="option"], [role="menuitem"]';
const wholeOf = (n: Node | null): Element | null => (n instanceof Element ? n : n?.parentElement ?? null)?.closest(PRESSED_AS_ONE) ?? null;
/** FIX-RUNS: whether the finger went down in, and the click landed in, the very same control (a button's icon and its label, say). */
const sameControl = (a: Node | null, b: Node | null): boolean => {
  const c = wholeOf(a);
  return !!c && c === wholeOf(b);
};
/** Whether the control last tapped is still what a finger finds where it was tapped (not gone, nor under something its tap opened). */
const stillThere = (l: Lift): boolean => {
  const at = document.elementFromPoint(l.x, l.y);
  return !!l.on?.isConnected && !!at && l.on.contains(at);
};

/** FIX-FINGERS (docs/notes/fix-fingers.md): the lift a click came of: the one made at the click's own time (Chrome
 *  stamps a click with its finger's lift, though it may give it the place of a newer touch), else the one at its place, nearest in time. A busy page
 *  hears of the next finger, and the next, before the first one's click: read against the newest finger down, a quick tap on one button
 *  after another was taken for a ghost and lost. None: a click with no finger to it (a screen reader's, a key's). */
function liftOf(e: MouseEvent): Lift | null {
  let best: Lift | null = null;
  for (const l of lifts) {
    const off = Math.abs(e.timeStamp - l.t);
    if (off < 1.5) {
      best = l;
      break;
    }
    if (off > GHOST_MS || Math.hypot(e.clientX - l.x, e.clientY - l.y) > BOUNCE_PX) continue;
    if (!best || off < Math.abs(e.timeStamp - best.t)) best = l;
  }
  if (best) lifts = lifts.filter((l) => l !== best);
  return best;
}

export function installTapGuard(): void {
  addEventListener('pointerdown', (e) => {
    const touch = e.isTrusted && e.pointerType === 'touch';
    const bounce = touch && isBounce(last && { x: last.x, y: last.y, t: last.t, other: controlOf(e.target) !== last.on && stillThere(last) }, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    downs.set(e.pointerId, { node: e.target instanceof Node ? e.target : null, bounce });
  }, true);
  addEventListener('pointerup', (e) => {
    const d = downs.get(e.pointerId);
    downs.delete(e.pointerId);
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp, down: d?.node ?? null, on: controlOf(d?.node ?? null), tap: d?.bounce && last ? last.tap : { clicked: false } };
    lifts = [...lifts.filter((l) => e.timeStamp - l.t < 4000), last].slice(-40);
  }, true);
  addEventListener('pointercancel', (e) => void downs.delete(e.pointerId), true);
  addEventListener('click', (e) => {
    const t = e.target instanceof Node ? e.target : null;
    // (a key's or a script's click has no finger to it)
    if (!e.isTrusted || e.detail === 0) return;
    const l = liftOf(e);
    if (!l) return;
    // (FIX-FINGERS: a tap and its bounces make one click between them, so no button is pressed twice by one stuttering finger: a second
    // hire, claim or rank, a "Sure?" answered)
    if (l.tap.clicked) {
      note(eaten, e, t);
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    l.tap.clicked = true;
    // (given a newer touch's place, it lands on what that touch was on: the browser's doing, and no panel opened under the finger)
    if (Math.hypot(e.clientX - l.x, e.clientY - l.y) > 1 || !isGhostClick(l.down, t, e.timeStamp - l.t, sameControl(l.down, t))) return;
    // (a label passes its click on to its control: that is the tap's own)
    if (t instanceof HTMLElement && 'labels' in t && [...((t as HTMLInputElement).labels ?? [])].some((x) => l.down && x.contains(l.down))) return;
    note(ghosts, e, t);
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  toolHook('__tapGuard', { eaten, ghosts });
}
