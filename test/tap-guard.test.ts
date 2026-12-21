import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GHOST_MS, isGhostClick, type TapNode } from '../src/tapGuardRules';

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
