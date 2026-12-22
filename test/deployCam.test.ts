import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEPLOY_BODY, DEPLOY_COMFORT, DEPLOY_MAX_K, DEPLOY_PAD, deployBox, deployClear, deployFit, deployView, tileUnder } from '../src/render/deployCam';
import { overlapping, safeRect, type Rect } from '../src/render/safeRectRules';
import { KING_BACK, KING_FADE, kingCover, kingHides } from '../src/kingFieldRules';
import { rawAt, TH, TW } from '../src/render/iso';
import { DEPLOY_ROWS } from '../src/sim/board';

/** The placement tiles' tops of a flat board `w` across and `d` deep (the near `DEPLOY_ROWS` rows). */
const rows = (w: number, d: number) => {
  const tops = [];
  for (let v = d - DEPLOY_ROWS; v < d; v++) for (let u = 0; u < w; u++) {
    const [x, y] = rawAt(u, v, 0);
    tops.push({ x, y });
  }
  return tops;
};
/** The whole board's tops. */
const all = (w: number, d: number) => {
  const tops = [];
  for (let v = 0; v < d; v++) for (let u = 0; u < w; u++) {
    const [x, y] = rawAt(u, v, 0);
    tops.push({ x, y });
  }
  return tops;
};

describe('the deploy camera', () => {
  it('boxes the placement tiles with room above for the heroes standing on them', () => {
    const box = deployBox([{ x: 0, y: 0 }, { x: 64, y: 32 }])!;
    assert.deepEqual(box, { x0: -TW / 2 - DEPLOY_PAD.side, x1: 64 + TW / 2 + DEPLOY_PAD.side, y0: -TH / 2 - DEPLOY_PAD.top, y1: 32 + TH / 2 + DEPLOY_PAD.bottom });
    assert.equal(deployBox([]), null);
  });
  it('frames the placement rows closer than the whole board, centred on them', () => {
    const near = deployBox(rows(8, 11))!;
    const whole = deployBox(all(8, 11))!;
    assert.ok(near.x1 - near.x0 < whole.x1 - whole.x0);
    const v = deployView(near, 393, 520, 0.7, 0.5, 4);
    assert.ok(v.zoom > 1, `zoomed in: ${v.zoom}`);
    assert.equal(v.cx, (near.x0 + near.x1) / 2);
    assert.equal(v.cy, (near.y0 + near.y1) / 2);
    // (the box fits the room at that zoom)
    const k = 0.7 * v.zoom;
    assert.ok((near.x1 - near.x0) * k <= 393 + 1e-6 && (near.y1 - near.y0) * k <= 520 + 1e-6);
  });
  it('never comes closer than DEPLOY_MAX_K screen px a world px, nor past the free camera\'s most', () => {
    const tiny = deployBox([{ x: 0, y: 0 }])!;
    assert.equal(deployView(tiny, 393, 520, 1, 0.5, 4).zoom, DEPLOY_MAX_K);
    assert.equal(deployView(tiny, 393, 520, 1, 0.5, 1.5).zoom, 1.5);
  });
  it('frames the Calamity\'s wider rows whole, out past the usual view if it must', () => {
    const cal = deployBox(rows(10, 13))!;
    const v = deployView(cal, 360, 480, 1.2, 0.4, 4);
    assert.ok(v.zoom < 1);
    assert.ok((cal.x1 - cal.x0) * 1.2 * v.zoom <= 360 + 1e-6);
    // (a board that does fit stays at least as close as the usual view)
    assert.ok(deployView(cal, 393, 520, 0.5, 0.4, 4).zoom >= 1);
  });
});

describe('the deploy camera set down on the board (FIRST-FIVE)', () => {
  const near = deployBox(rows(14, 18))!;
  const board = deployBox(all(14, 18))!;
  const v = deployView(near, 377, 442, 0.58, 0.47, 6.8);
  const f = deployFit(v, near, board, 377, 442, 0.58, 0.47);
  // (BIGGER-BOARD: the comfort is 1 now, so the view is the exact fit; it is never closer than that, nor out of the close view)
  it('stands no closer than an exact fit, never out of the close view', () => {
    assert.ok(f.zoom <= v.zoom && f.zoom >= Math.min(1, v.zoom), `${f.zoom} from ${v.zoom}`);
    assert.ok(f.zoom >= v.zoom * DEPLOY_COMFORT - 1e-9);
  });
  it('keeps every placement tile inside the room', () => {
    const k = 0.58 * f.zoom;
    assert.ok(near.x0 >= f.cx - 377 / 2 / k - 1e-6 && near.x1 <= f.cx + 377 / 2 / k + 1e-6);
    assert.ok(near.y0 >= f.cy - 442 / 2 / k - 1e-6 && near.y1 <= f.cy + 442 / 2 / k + 1e-6);
  });
  it('moves towards the middle of the board, not away', () => {
    const mx = (board.x0 + board.x1) / 2;
    const my = (board.y0 + board.y1) / 2;
    assert.ok(Math.hypot(f.cx - mx, f.cy - my) < Math.hypot(v.cx - mx, v.cy - my), 'closer to the board\'s middle');
  });
  it('leaves a box wider than the room centred on itself', () => {
    const wide = { x0: -1000, x1: 1000, y0: 0, y1: 10 };
    const g = deployFit({ cx: 0, cy: 5, zoom: 1 }, wide, { x0: -2000, x1: 2000, y0: -500, y1: 500 }, 300, 400, 0.5, 0.2);
    assert.equal(g.cx, 0);
  });
});

// FIX-RUNS: on a section turned on the long map the placement rows run into the corner the Formation button and the king's seal hang in.
describe('the deploy camera, clear of the page', () => {
  const W = 8;
  const D = 11;
  /** A board tile's top with the board turned `rot` quarters. */
  const turned = (rot: number) => (u: number, v: number) => {
    const [a, b] = rot === 0 ? [u, v] : rot === 1 ? [D - 1 - v, u] : rot === 2 ? [W - 1 - u, D - 1 - v] : [v, W - 1 - u];
    const [x, y] = rawAt(a, b, 0);
    return { x, y };
  };
  const phones = [[393, 852, 595], [360, 780, 523], [412, 915, 658]] as const;
  const scene = (rot: number, w: number, panel: number) => {
    const t = turned(rot);
    const tops = [];
    const board = [];
    for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) { board.push(t(u, v)); if (v >= D - DEPLOY_ROWS) tops.push(t(u, v)); }
    // (the bar, the Formation button beside the seal, the panel, as the page lays them)
    const covers: Rect[] = [{ x0: 0, y0: 0, x1: w, y1: 92 }, { x0: w - 160, y0: 96, x1: w - 64, y1: 166 }, { x0: w - 54, y0: 98, x1: w - 10, y1: 142 }, { x0: 0, y0: panel, x1: w, y1: panel + 260 }];
    const room = safeRect({ x0: 0, y0: 0, x1: w, y1: panel + 260 }, [covers[0], covers[3]]);
    const base = 0.583;
    const lo = 0.6;
    const [rw, rh] = [room.x1 - room.x0, room.y1 - room.y0];
    const box = deployBox(tops)!;
    const xs = board.map((q) => q.x);
    const ys = board.map((q) => q.y);
    const all4 = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    const fit = deployFit(deployView(box, rw, rh, base, lo, 4), box, all4, rw, rh, base, lo);
    const k0 = t((W - 1) / 2, D - 1 + KING_BACK);
    const c = kingCover(k0.x, k0.y);
    const mid = { x: room.x0 + rw / 2, y: room.y0 + rh / 2 };
    return { tops, covers, room, mid, base, lo, fit, king: { x0: c.x, y0: c.y, x1: c.x + c.w, y1: c.y + c.h } };
  };
  /** How many tiles, or heroes standing on them, lie under a part of the page or off the room. */
  const under = (s: ReturnType<typeof scene>, v: { cx: number; cy: number; zoom: number }) => {
    const k = s.base * v.zoom;
    return s.tops.filter((t) => {
      const x = s.mid.x + (t.x - v.cx) * k;
      const y = s.mid.y + (t.y - v.cy) * k;
      const hw = DEPLOY_BODY.half * k;
      return x - (TW / 2) * k < -0.5 || s.covers.some((c) => tileUnder(x, y, k, c) || (x + hw > c.x0 && x - hw < c.x1 && y > c.y0 && y - DEPLOY_BODY.up * k < c.y1));
    }).length;
  };

  it('leaves no placement tile or hero under a control, whichever way the section lies, on each phone', () => {
    let was = 0;
    for (const [w, , panel] of phones)
      for (let rot = 0; rot < 4; rot++) {
        const s = scene(rot, w, panel);
        was += under(s, s.fit);
        const v = deployClear(s.fit, s);
        assert.equal(under(s, v), 0, `turn ${rot} at ${w}`);
        assert.ok(v.zoom >= s.fit.zoom * 0.7, `turn ${rot} at ${w} stands back no more than it must: ${v.zoom} of ${s.fit.zoom}`);
      }
    assert.ok(was > 0, 'the framing before it did hide some');
  });

  it('counts a control added later, and leaves a view alone that hides nothing', () => {
    const s = scene(0, 393, 595);
    const free = { ...s, covers: [s.covers[0], s.covers[3]], king: null };
    assert.deepEqual(deployClear(s.fit, free), s.fit);
    // (a new button dropped on the very middle of the rows)
    const k = s.base * s.fit.zoom;
    const t = s.tops[12];
    const x = s.mid.x + (t.x - s.fit.cx) * k;
    const y = s.mid.y + (t.y - s.fit.cy) * k;
    const late = { ...s, covers: [...s.covers, { x0: x - 20, y0: y - 20, x1: x + 20, y1: y + 20 }] };
    assert.ok(under(late, s.fit) > 0);
    assert.equal(under(late, deployClear(s.fit, late)), 0);
  });

  it('gives the view back when nothing will do, and with no tiles', () => {
    const s = scene(0, 393, 595);
    assert.deepEqual(deployClear(s.fit, { ...s, covers: [{ x0: 0, y0: 0, x1: 393, y1: 852 }] }), s.fit);
    assert.deepEqual(deployClear(s.fit, { ...s, tops: [] }), s.fit);
  });

  it('names the controls that lie over one another', () => {
    const seal = { id: 'seal', x0: 339, y0: 98, x1: 383, y1: 142 };
    assert.deepEqual(overlapping([seal, { id: 'form', x0: 290, y0: 96, x1: 385, y1: 166 }]), [['seal', 'form']], 'as they were');
    assert.deepEqual(overlapping([seal, { id: 'form', x0: 234, y0: 96, x1: 329, y1: 166 }]), []);
  });

  it('has the king seen through only while he stands before a hero', () => {
    assert.ok(KING_FADE > 0.2 && KING_FADE < 0.5);
    const at = { x: 100, y: 200 };
    assert.equal(kingHides(at.x, at.y, []), false);
    assert.equal(kingHides(at.x, at.y, [{ x: 110, y: 160, before: true }]), true, 'a hero behind him');
    assert.equal(kingHides(at.x, at.y, [{ x: 110, y: 160, before: false }]), false, 'a hero nearer the eye');
    assert.equal(kingHides(at.x, at.y, [{ x: 220, y: 160, before: true }]), false, 'a hero beside him');
  });
});
