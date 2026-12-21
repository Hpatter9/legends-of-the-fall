// MENU-GLITCH: the page's ghost-click guard. A tap's click that lands on a panel the same tap opened (on pointerup, before the click
// is aimed) is swallowed, so a tap opens a panel without also pressing what of it was under the finger. The rule is in
// `tapGuardRules.ts`. A label's click on its control, and a click with no tap before it, pass.

import { isGhostClick } from './tapGuardRules';

/** The things a tap presses as one: a click anywhere in one of them is that control's, whichever of its parts it lands on. */
const CONTROL = 'button, a[href], label, summary, [role="button"], [role="tab"], [role="option"], [role="menuitem"]';
const controlOf = (n: Node | null): Element | null => (n instanceof Element ? n : n?.parentElement ?? null)?.closest(CONTROL) ?? null;
/** FIX-RUNS: whether the finger went down in, and the click landed in, the very same control (a button's icon and its label, say). */
const sameControl = (a: Node | null, b: Node | null): boolean => {
  const c = controlOf(a);
  return !!c && c === controlOf(b);
};

let down: Node | null = null;
let upAt = -Infinity;

export function installTapGuard(): void {
  addEventListener('pointerdown', (e) => {
    down = e.target instanceof Node ? e.target : null;
    upAt = Infinity;
  }, true);
  addEventListener('pointerup', () => (upAt = performance.now()), true);
  addEventListener('pointercancel', () => (down = null), true);
  addEventListener('click', (e) => {
    const t = e.target instanceof Node ? e.target : null;
    const was = down;
    down = null;
    if (!e.isTrusted || !isGhostClick(was, t, performance.now() - upAt, sameControl(was, t))) return;
    // (a label passes its click on to its control: that is the tap's own)
    if (t instanceof HTMLElement && 'labels' in t && [...((t as HTMLInputElement).labels ?? [])].some((l) => was && l.contains(was))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
}
