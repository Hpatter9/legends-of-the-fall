// PHONE-PACE (docs/notes/phone-pace.md): what keeps a sharp phone quick, held in the source (the drawing itself needs a graphics card).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loopCure, LOOP } from '../src/loopRules';

const read = (p: string): string => readFileSync(p, 'utf8');

test('no fighter of the ordinary fight is drawn through a filter', () => {
  const s = read('src/render/unitView.ts');
  // (a nemesis's darker tone alone, and the War is off)
  const made = [...s.matchAll(/new ColorMatrixFilter\(\)/g)].length;
  assert.equal(made, 1);
  assert.match(s, /function nemFilter\(\)[^}]*new ColorMatrixFilter\(\)/);
  assert.match(s, /wear\(this\.body, this\.grade > 2 \? LOOK\.third : LOOK\.second\)/);
});

test('a board at rest behind a page is not taken for a loop that has stopped', () => {
  const s = read('src/main.ts');
  assert.match(s, /if \(!fps\) \{\s*this\.loop\.frameAt = now;/);
  // (what would happen else: the loop started again three times, then the page loaded again in the middle of the pick)
  const still = { running: true, hidden: false, faults: 0, rebuilt: false };
  assert.equal(loopCure({ ...still, sinceFrame: LOOP.STALL_MS, restarts: LOOP.RESTARTS }), 'reload');
  assert.equal(loopCure({ ...still, sinceFrame: 8, restarts: 0 }), 'none');
});

test("the chapel's windows are drawn apart from the page, and by the page where that cannot be had", () => {
  const s = read('src/chapelGlass.ts');
  assert.match(s, /new Worker\('glass\.js'\)/);
  assert.match(s, /left\.push\(kind\)/);
  assert.match(s, /new GlassGl\(\)/);
});
