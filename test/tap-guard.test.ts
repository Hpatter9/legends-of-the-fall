import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOUNCE_MS, GHOST_MS, isBounce, isGhostClick, type TapNode } from '../src/tapGuardRules';

// MENU-GLITCH: a tap that opens a panel on pointerup must not also click what of the panel is under the finger.
class N implements TapNode {
  kids: N[] = [];
  isConnected = true;
  constructor(public parent: N | null = null) {
    parent?.kids.push(this);
  }
  contains(o: TapNode | null): boolean {
    for (let n = o as N | null; n; n = n.parent) if (n === this) return true;
    return false;
  }
}

test('a click on what the finger went down on, inside it or round it, is the tap’s own', () => {
  const page = new N();
  const button = new N(page);
  const label = new N(button);
  assert.equal(isGhostClick(button, button, 10), false);
  assert.equal(isGhostClick(label, button, 10), false);
  assert.equal(isGhostClick(button, label, 10), false);
  assert.equal(isGhostClick(label, page, 10), false);
});

test('a click landing on a panel the tap opened is a ghost', () => {
  const page = new N();
  const canvas = new N(page);
  const sheet = new N(page);
  const row = new N(sheet);
  assert.equal(isGhostClick(canvas, row, 20), true);
  assert.equal(isGhostClick(canvas, sheet, 20), true);
});

test('no tap before it, a tap long gone, or a redrawn list: the click passes', () => {
  const page = new N();
  const old = new N(page);
  const fresh = new N(page);
  assert.equal(isGhostClick(null, fresh, 0), false);
  assert.equal(isGhostClick(old, fresh, GHOST_MS + 1), false);
  old.isConnected = false;
  assert.equal(isGhostClick(old, fresh, 10), false);
});

// FIX-FINGERS (docs/notes/fix-fingers.md): a finger that skips on the glass is one tap, whatever button is under it.
test('a finger that lands again at once on the same spot is the same tap bouncing; a double tap, or a tap elsewhere, is not', () => {
  const up = { x: 100, y: 200, t: 1000 };
  assert.equal(isBounce(up, { x: 102, y: 199, t: 1020 }), true);
  assert.equal(isBounce(up, { x: 100, y: 200, t: 1000 + BOUNCE_MS }), false, 'as fast as a person taps twice');
  assert.equal(isBounce(up, { x: 160, y: 200, t: 1020 }), false, 'another button');
  assert.equal(isBounce(null, { x: 100, y: 200, t: 5 }), false, 'the first tap of all');
  assert.equal(isBounce(up, { x: 100, y: 200, t: 990 }), false);
});

/** The guard itself on a page of nothing but listeners: what each run of finger events lets through as a click. */
test('a tap and its bounce make one click between them, in whatever order a busy page hears of them, and a new tap is never eaten', async () => {
  const on: Record<string, (e: unknown) => void> = {};
  const g = globalThis as unknown as Record<string, unknown>;
  const was = { add: g.addEventListener, Node: g.Node, HTMLElement: g.HTMLElement };
  g.addEventListener = (t: string, f: (e: unknown) => void) => void (on[t] = f);
  g.Node = class {};
  g.HTMLElement = class {};
  const { installTapGuard } = await import('../src/tapGuard');
  installTapGuard();
  g.addEventListener = was.add;
  let passed = 0;
  const down = (t: number, x = 10, pointerType = 'touch') => on.pointerdown({ isTrusted: true, pointerType, clientX: x, clientY: 10, timeStamp: t, target: null });
  const up = (t: number, x = 10) => on.pointerup({ clientX: x, clientY: 10, timeStamp: t });
  const click = (detail = 1) => {
    let dead = false;
    on.click({ isTrusted: true, detail, target: null, preventDefault: () => {}, stopImmediatePropagation: () => void (dead = true) });
    if (!dead) passed++;
  };
  const count = (play: () => void) => ((passed = 0), play(), passed);
  assert.equal(count(() => (down(0), up(15), click(), down(35), up(50), click())), 1, 'a bounce');
  assert.equal(count(() => (down(1000), up(1015), down(1035), up(1050), click(), click())), 1, 'a bounce a busy page hears of late');
  assert.equal(count(() => (down(2000), up(2060), click(), down(2200), up(2260), click())), 2, 'a double tap');
  assert.equal(count(() => (down(3000), up(3015), down(3030), up(3045), click())), 1, 'one click where the browser made one of the two');
  // (a bounce that made no click, a drag's end, leaves nothing behind to eat the next tap)
  assert.equal(count(() => (down(4000), up(4300), down(4320), up(4330), down(5000), up(5050), click())), 1);
  assert.equal(count(() => (down(6000), up(6015), click(), down(6030, 200), up(6045, 200), click())), 2, 'two buttons');
  assert.equal(count(() => (down(7000, 10, 'mouse'), up(7010), click(), down(7020, 10, 'mouse'), up(7030), click())), 2, 'a mouse');
  assert.equal(count(() => (down(8000), up(8015), click(), down(8030), up(8040), click(0))), 2, 'a key or a script');
  Object.assign(g, { Node: was.Node, HTMLElement: was.HTMLElement });
});
