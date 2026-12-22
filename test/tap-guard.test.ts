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
  // (two buttons side by side: what a finger finds at x)
  class El {
    isConnected = true;
    closest() { return this; }
    matches() { return true; }
    contains(o: unknown) { return o === this; }
    id = 'b';
    className = '';
  }
  const left = new El();
  const right = new El();
  let over: El | null = null;
  const was = { add: g.addEventListener, Node: g.Node, HTMLElement: g.HTMLElement, Element: g.Element, document: g.document };
  g.document = { elementFromPoint: (x: number) => over ?? (x < 16 ? left : right) };
  g.Element = El;
  g.addEventListener = (t: string, f: (e: unknown) => void) => void (on[t] = f);
  g.Node = El;
  g.HTMLElement = class {};
  const { installTapGuard } = await import('../src/tapGuard');
  installTapGuard();
  g.addEventListener = was.add;
  let passed = 0;
  let at = 10;
  const down = (t: number, x = 10, pointerType = 'touch') => on.pointerdown({ isTrusted: true, pointerType, pointerId: x, clientX: x, clientY: 10, timeStamp: (last = t), target: over ?? (x < 16 ? left : right) });
  const up = (t: number, x = 10) => on.pointerup({ pointerId: (at = x), clientX: x, clientY: 10, timeStamp: (last = t), target: over ?? (x < 16 ? left : right) });
  let last = 0;
  const click = (detail = 1, t = last, x = at) => {
    let dead = false;
    on.click({ isTrusted: true, detail, timeStamp: t, clientX: x, clientY: 10, target: over ?? (x < 16 ? left : right), preventDefault: () => {}, stopImmediatePropagation: () => void (dead = true) });
    if (!dead) passed++;
  };
  const count = (play: () => unknown) => ((passed = 0), play(), passed);
  assert.equal(count(() => (down(0), up(15), click(), down(35), up(50), click())), 1, 'a bounce');
  assert.equal(count(() => (down(1000), up(1015), down(1035), up(1050), click(1, 1015), click(1, 1050))), 1, 'a bounce a busy page hears of late');
  assert.equal(count(() => (down(2000), up(2060), click(), down(2200), up(2260), click())), 2, 'a double tap');
  assert.equal(count(() => (down(3000), up(3015), down(3030), up(3045), click())), 1, 'one click where the browser made one of the two');
  // (a bounce that made no click, a drag's end, leaves nothing behind to eat the next tap)
  assert.equal(count(() => (down(4000), up(4300), down(4320), up(4330), down(5000), up(5050), click())), 1);
  assert.equal(count(() => (down(6000), up(6015), click(), down(6030, 200), up(6045, 200), click())), 2, 'two buttons');
  assert.equal(count(() => (down(7000, 10, 'mouse'), up(7010), click(), down(7020, 10, 'mouse'), up(7030), click())), 2, 'a mouse');
  assert.equal(count(() => (down(8000), up(8015), click(), down(8030), up(8040), click(0))), 2, 'a key or a script');
  // (a quick tap on one button after another, the first one's click heard only after the second finger is down, or up: neither is lost)
  assert.equal(count(() => (down(8500, 10), up(8540, 10), down(8560, 200), click(1, 8540, 10), up(8600, 200), click(1, 8600, 200))), 2, 'the next finger down first');
  assert.equal(count(() => (down(8700, 10), up(8740, 10), down(8760, 200), up(8800, 200), click(1, 8740, 10), click(1, 8800, 200))), 2, 'the next finger gone first');
  // (Chrome on a busy page: the first half's click has its own time and the second half's place)
  assert.equal(count(() => (down(8900, 10), up(8915, 10), down(8930, 13), up(8945, 13), click(1, 8915, 13), click(1, 8945, 13))), 1, 'the newer touch’s place');
  // (three stuttering taps heard of all at once)
  assert.equal(count(() => { for (const t of [13000, 13400, 13800]) (down(t), up(t + 15), down(t + 35), up(t + 50)); for (const t of [13000, 13400, 13800]) (click(1, t + 15), click(1, t + 50)); }), 3, 'late bounces');
  // (two thumbs on two buttons side by side, one landing as the other lifts: both meant)
  assert.equal(count(() => (down(9000, 12), up(9015, 12), click(), down(9030, 20), up(9045, 20), click())), 2, 'neighbours');
  // (but a card the first tap opened over its button is no neighbour: the bounce does not press it)
  assert.equal(count(() => (down(10000, 12), up(10015, 12), click(), (over = new El()), down(10030, 12), up(10045, 12), click(), (over = null))), 1, 'a card opened under the finger');
  // (a bounce whose click never came leaves nothing for a screen reader's click, which has no touch before it, to pay)
  assert.equal(count(() => (down(11000), up(11015), click(), down(11030), up(11040), click(1, 13000))), 2, 'a screen reader');
  assert.equal(count(() => (down(12000), up(12060), click(), click(1, 12900), click(1, 13800))), 3, 'a screen reader after a tap');
  assert.equal(count(() => (down(22800, 12), up(22815, 12), down(22830, 20), up(22845, 20), click(1, 22815, 20), click(1, 22845, 20))), 2, 'two thumbs, the first click moved to the second’s place');
  Object.assign(g, { Node: was.Node, HTMLElement: was.HTMLElement, Element: was.Element, document: was.document });
});

// FIX-RUNS: a finger down on a button's icon, its click aimed by the phone at the label beside it: siblings, neither inside the other, so
// the rule read it as a ghost and the button did nothing (the middle of every tier pill on an army's page at 360 px wide).
test('a click that lands in the very control the finger went down in is that tap\'s own, whichever of its parts it lands on', () => {
  const kids = new Map<TapNode, TapNode[]>();
  const node = (...children: TapNode[]): TapNode => {
    const n: TapNode = { isConnected: true, contains: (o) => o === n || (kids.get(n) ?? []).some((c) => c.contains(o)) };
    kids.set(n, children);
    return n;
  };
  const icon = node();
  const label = node();
  node(icon, label);
  // (what the page saw: siblings, soon after the finger lifted)
  assert.equal(isGhostClick(icon, label, 15), true, 'by their places in the tree alone it reads as a ghost');
  assert.equal(isGhostClick(icon, label, 15, true), false, 'in one control: the tap\'s own click');
  assert.equal(isGhostClick(label, icon, 15, true), false);
  // (and a click on another control is still a ghost)
  const other = node();
  assert.equal(isGhostClick(icon, other, 15, false), true);
});
