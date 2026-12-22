// MENU-GLITCH: the page's ghost-click guard. A tap's click that lands on a panel the same tap opened (on pointerup, before the click
// is aimed) is swallowed, so a tap opens a panel without also pressing what of it was under the finger. The rule is in
// `tapGuardRules.ts`. A label's click on its control, and a click with no tap before it, pass.

import { isBounce, isGhostClick } from './tapGuardRules';

let down: Node | null = null;
let upAt = -Infinity;
/** FIX-FINGERS: where and when the last finger lifted, whether the tap being made has bounced (`isBounce`), and the clicks it has made. A tap
 *  and its bounces make one click between them, so no button is pressed twice by one stuttering finger (a second hire, claim or rank, a
 *  "Sure?" answered); a finger set down for a new tap starts the count again. */
let lifted: { x: number; y: number; t: number } | null = null;
let bounced = false;
let made = 0;

export function installTapGuard(): void {
  addEventListener('pointerdown', (e) => {
    down = e.target instanceof Node ? e.target : null;
    upAt = Infinity;
    const again = e.isTrusted && e.pointerType === 'touch' && isBounce(lifted, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (!again) made = 0;
    bounced = again;
  }, true);
  addEventListener('pointerup', (e) => {
    upAt = performance.now();
    lifted = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  }, true);
  addEventListener('pointercancel', () => (down = null), true);
  addEventListener('click', (e) => {
    const t = e.target instanceof Node ? e.target : null;
    // (a key's or a script's click has no finger to it)
    if (e.isTrusted && e.detail > 0 && ++made > 1 && bounced) {
      down = null;
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    const was = down;
    down = null;
    if (!e.isTrusted || !isGhostClick(was, t, performance.now() - upAt)) return;
    // (a label passes its click on to its control: that is the tap's own)
    if (t instanceof HTMLElement && 'labels' in t && [...((t as HTMLInputElement).labels ?? [])].some((l) => was && l.contains(was))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
}
