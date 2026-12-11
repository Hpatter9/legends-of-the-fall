// FOE-HIRES-WIRE (docs/notes/foe-hires-wire.md): the foe sheets painted again at twice the pixel density, as the board draws them: every
// cel of every row inside its picture, on the old sheet's grid at twice the size, no picture wider than a phone's graphics card takes, and
// the sheets sent back to be painted again not among them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FOE_HIRES, FOE_HIRES_DENSITY, FOE_HIRES_MAX_W, hiresCel } from '../src/render/foeHiresData';

const LAYOUT = JSON.parse(readFileSync('src/art/units/sheets.json', 'utf8')) as Record<string, { w: number; h: number; perRow: number; rows: string[]; counts: Record<string, number> }>;
/** A PNG's width and height, from its header. */
function pngSize(path: string): [number, number] {
  const b = readFileSync(path);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

test('each sheet painted again: its picture there, as large as recorded, and no wider than a phone takes', () => {
  assert.equal(FOE_HIRES_DENSITY, 2);
  assert.ok(Object.keys(FOE_HIRES).length > 0);
  for (const [id, h] of Object.entries(FOE_HIRES)) {
    assert.ok(LAYOUT[id], `${id} is a sheet of the game`);
    assert.deepEqual(pngSize(`src/art/units/hires/${id}.png`), [h.w, h.h], id);
    assert.ok(h.w <= FOE_HIRES_MAX_W && h.h <= FOE_HIRES_MAX_W, `${id} ${h.w} x ${h.h}`);
  }
});

test('every cel of every row lies inside its picture, on the old grid at twice the size, and no two rows share a line', () => {
  for (const [id, h] of Object.entries(FOE_HIRES)) {
    const l = LAYOUT[id];
    const cw = l.w * FOE_HIRES_DENSITY;
    const ch = l.h * FOE_HIRES_DENSITY;
    assert.equal(h.w % cw, 0, `${id}: the picture is a whole number of cels across`);
    assert.equal(h.h % ch, 0, `${id}: and down`);
    const taken = new Map<string, string>();
    for (const row of l.rows)
      for (let i = 0; i < l.counts[row]; i++) {
        const [cx, cy] = hiresCel(h, row, i);
        assert.ok((cx + 1) * cw <= h.w && (cy + 1) * ch <= h.h, `${id} ${row} ${i + 1} inside the picture`);
        const at = `${cx},${cy}`;
        assert.ok(!taken.has(at), `${id} ${row} ${i + 1} on its own cel (${taken.get(at)} is there)`);
        taken.set(at, `${row} ${i + 1}`);
      }
  }
});

// (ART-WIRE-7: the White Werewolf, the last sheet sent back, came back a third time on a clean background, passed tools/foe-hires/check.py
// and the director's eye, and is wired in: no sheet waits on a repaint now)
test('the White Werewolf\'s third try is wired in: every foe sheet painted again is on the board', () => {
  assert.ok(FOE_HIRES.werewolf_white, 'werewolf_white');
  assert.equal(Object.keys(FOE_HIRES).length, 26);
});
