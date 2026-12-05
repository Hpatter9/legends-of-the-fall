import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AIM_RATE, aimRate, AUTO_H, AUTO_W, BUTTON, burstDelay, fanLayout, fanRelease, NODE, NODE_GAP, NODE_HIT, nodeUnder, PEEK, PEEK_GAP, PEEK_SCALE, peekLayout, peekState } from '../src/spellFanRules';
import { HOLD_LIFT, mergePreview, SNAP_PAD, SNAP_STICK, snapTarget, type DropBody } from '../src/mergeDropRules';

// THUMB-HUD: the king's spell button low in the corner and its fan of nodes; the held hero lifted and snapped to its match.

const SIZES = [[360, 780], [393, 852], [412, 915]] as const;
/** The button's centre as the page sets it: 8 px from the left, its foot 10 px over the hero rows' panel (about 250 px tall). */
const centre = (h: number) => ({ cx: 8 + BUTTON / 2, cy: h - 250 - 10 - BUTTON / 2 });

// (COMBAT-KING: the Decree is the fan's last node, so a fight with four spells has five)
test('every count of nodes (one to five: up to four spells and the Decree) fans on the screen, clear of the button, the Auto switch and each other', () => {
  for (const [w, h] of SIZES)
    for (const side of ['left', 'right'] as const)
      for (let n = 1; n <= 5; n++) {
        const { cx: lx, cy } = centre(h);
        const cx = side === 'left' ? lx : w - lx;
        const { nodes, auto } = fanLayout(n, cx, cy, w, h, side);
        assert.equal(nodes.length, n);
        for (const p of nodes) {
          assert.ok(p.x - NODE / 2 >= 0 && p.x + NODE / 2 <= w && p.y - NODE / 2 >= 0 && p.y + NODE / 2 <= h, `on screen ${w} ${n} ${side}`);
          // (clear of the button: centre to centre at least the two radii)
          assert.ok(Math.hypot(p.x - cx, p.y - cy) >= NODE / 2 + BUTTON / 2 + 8, `clear of the button ${n}`);
          // (clear of the Auto switch's box)
          const nx = Math.max(auto.x, Math.min(p.x, auto.x + auto.w));
          const ny = Math.max(auto.y, Math.min(p.y, auto.y + auto.h));
          assert.ok(Math.hypot(p.x - nx, p.y - ny) >= NODE / 2 + 2, `clear of the Auto switch ${n} ${side} ${w}`);
          // (above the button's foot: nothing fans over the hero rows)
          assert.ok(p.y + NODE / 2 <= cy + BUTTON / 2, `over the rows ${n}`);
        }
        for (let i = 1; i < n; i++) assert.ok(Math.hypot(nodes[i].x - nodes[i - 1].x, nodes[i].y - nodes[i - 1].y) >= NODE + NODE_GAP - 0.5, `apart ${n}`);
        // (the Auto switch beside the button on its side, its foot no lower than the button's)
        assert.equal(auto.w, AUTO_W);
        assert.ok(auto.y + AUTO_H <= cy + BUTTON / 2);
        assert.ok(side === 'left' ? auto.x >= cx + BUTTON / 2 : auto.x + auto.w <= cx - BUTTON / 2);
      }
});

test('the fan opens from up round to the side of the button, the first spell highest', () => {
  const { nodes } = fanLayout(4, 38, 560, 393, 852);
  assert.ok(nodes[0].y < nodes[3].y && nodes[0].x < nodes[3].x);
  const right = fanLayout(4, 355, 560, 393, 852, 'right').nodes;
  assert.ok(right[3].x < right[0].x);
});

test('a finger on a node, or within its reach, picks it; the nearest wins; nothing past it', () => {
  const nodes = [{ x: 100, y: 100 }, { x: 200, y: 100 }];
  assert.equal(nodeUnder(nodes, 104, 98), 0);
  assert.equal(nodeUnder(nodes, 100 + NODE_HIT - 1, 100), 0);
  assert.equal(nodeUnder(nodes, 168, 100), 1);
  assert.equal(nodeUnder([{ x: 100, y: 100 }, { x: 150, y: 100 }], 127, 100), 1);
  assert.equal(nodeUnder(nodes, 100, 100 + NODE_HIT + 2), -1);
});

test('what letting go does', () => {
  const base = { moved: true, overNode: false, nodeNeedsTarget: true, picked: false, overBoard: false };
  assert.equal(fanRelease({ ...base, moved: false }), 'toggle');
  assert.equal(fanRelease({ ...base, overNode: true }), 'arm');
  assert.equal(fanRelease({ ...base, overNode: true, nodeNeedsTarget: false }), 'cast');
  assert.equal(fanRelease({ ...base, picked: true, overBoard: true }), 'cast');
  assert.equal(fanRelease({ ...base, picked: true }), 'cancel');
  assert.equal(fanRelease(base), 'keep');
});

test('the burst staggers the nodes, and reduced motion has none', () => {
  assert.equal(burstDelay(0, false), 0);
  assert.ok(burstDelay(3, false) > burstDelay(1, false));
  assert.equal(burstDelay(3, true), 0);
});

test('the fight eases to the aiming pace and back, never stopping', () => {
  let r = 1;
  for (let i = 0; i < 80; i++) r = aimRate(r, true, 16);
  assert.equal(r, AIM_RATE);
  assert.ok(aimRate(1, true, 16) < 1 && aimRate(1, true, 16) > AIM_RATE);
  for (let i = 0; i < 80; i++) r = aimRate(r, false, 16);
  assert.equal(r, 1);
  assert.ok(AIM_RATE > 0 && AIM_RATE < 1);
});

const body = (id: number, x: number, y: number, match = true, w = 40, h = 60): DropBody => ({ id, box: { x, y, w, h }, match });

test('a held hero snaps to a match within the generous reach, from the finger or the lifted feet', () => {
  const m = [body(7, 100, 100)];
  // (the finger is below the body, out of reach; the lifted feet over it are in reach)
  const fy = 160 + SNAP_PAD + HOLD_LIFT - 4;
  assert.equal(snapTarget(m, [{ x: 120, y: fy }], null), null);
  assert.equal(snapTarget(m, [{ x: 120, y: fy }, { x: 120, y: fy - HOLD_LIFT }], null), 7);
  assert.equal(snapTarget(m, [{ x: 140 + SNAP_PAD - 2, y: 130 }], null), 7);
});

test('the snap holds a little past its reach, then lets go; never onto another body', () => {
  const m = [body(7, 100, 100), body(8, 220, 100, false)];
  const past = { x: 140 + SNAP_PAD + SNAP_STICK - 4, y: 130 };
  assert.equal(snapTarget(m, [past], null), null);
  assert.equal(snapTarget(m, [past], 7), 7);
  assert.equal(snapTarget(m, [{ x: 140 + SNAP_PAD + SNAP_STICK + 6, y: 130 }], 7), null);
  // (squarely on the other hero: that drop is the other's)
  const m2 = [body(7, 100, 100), body(8, 150, 100, false)];
  assert.equal(snapTarget(m2, [{ x: 170, y: 130 }], 7), null);
});

test('the preview names the grade the two make', () => {
  assert.equal(mergePreview(1), 'Merge → ★★');
  assert.equal(mergePreview(3), 'Merge → ★★★★');
});

test('COMBAT-KING: the button at the bottom right fans up and to the left, every node clear of the screen\'s left half corner', () => {
  for (const [w, h] of SIZES)
    for (let n = 1; n <= 5; n++) {
      const cx = w - 8 - BUTTON / 2;
      const { cy } = centre(h);
      const { nodes } = fanLayout(n, cx, cy, w, h, 'right');
      for (const p of nodes) {
        assert.ok(p.x <= cx + BUTTON / 2, `up and to the left ${w} ${n}`);
        assert.ok(p.y < cy, `above the button's middle ${w} ${n}`);
        // (clear of the War Horn and Advance at the bottom left: 8 to 64 px across)
        assert.ok(p.x - NODE / 2 > 64 + 4, `clear of the horn's column ${w} ${n}`);
      }
    }
});

// SPELL-PEEK (docs/notes/spell-peek.md): the fan shut, its nodes rest as small circles round the book, on the board's side, each telling
// its cooldown, its want of mana or its readiness.
test('the peek: small circles in a tight arc round the book on the board side, apart, on the screen; each shows cooling, short of mana or ready', () => {
  for (const [w, h, cx, cy] of [[393, 852, 355, 560], [360, 780, 322, 500], [412, 915, 374, 620]]) {
    for (const n of [1, 2, 3, 4, 5]) {
      const rest = peekLayout(n, cx, cy, w, h, 'right');
      assert.equal(rest.length, n);
      for (const p of rest) {
        const d = Math.hypot(p.x - cx, p.y - cy);
        assert.ok(d >= BUTTON / 2 + PEEK / 2 - 0.5, `${w}/${n}: clear of the book (${d.toFixed(1)})`);
        assert.ok(d <= 80, `${w}/${n}: close to the book (${d.toFixed(1)})`);
        assert.ok(p.x <= cx + 0.5, `${w}/${n}: on the board's side (left of a right-hand book)`);
        assert.ok(p.y <= cy + 0.5, `${w}/${n}: never below the book's middle, so the hero rows stay clear`);
        assert.ok(p.x - PEEK / 2 >= 0 && p.x + PEEK / 2 <= w, `${w}/${n}: on the screen`);
      }
      for (let i = 1; i < n; i++) assert.ok(Math.hypot(rest[i].x - rest[i - 1].x, rest[i].y - rest[i - 1].y) >= PEEK + PEEK_GAP - 0.5, `${w}/${n}: apart`);
    }
  }
  assert.ok(PEEK < NODE * 0.5 && PEEK_SCALE === PEEK / NODE, 'small: under half a node');
  assert.equal(peekState(true, false), 'cool', 'cooling is told before the mana');
  assert.equal(peekState(true, true), 'cool');
  assert.equal(peekState(false, false), 'mana');
  assert.equal(peekState(false, true), 'ready');
});
