// CAMP-REST (docs/notes/camp-rest.md): what rests at the camp, how much is left, and that nothing let go stays blank when it is wanted.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../src/sim/battle';
import type { TextureSource } from 'pixi.js';
import { CAMP_BUDGET_MB, REST_AFTER_MS, fighterRests, restsAtCamp, wakeOrder, wakesAtOnce } from '../src/render/campRestRules';
import { canRest, holdWake, lightenArt, restArt, restState, restable, resting, shutArt, wakeArt, wakeLost, wakeOne } from '../src/render/restArt';
import { leanSheet, predictKept } from '../src/render/texReadyRules';
import { KEPT_NEEDS } from '../src/render/keptNeedsData';
import { SPELL_SESSIONS } from '../src/render/spellLooks';
import { ROYAL_ROWS } from '../src/render/royalPaintRules';
import { BFX_CORE, BFX_PX, BFX_SOFT } from '../src/render/blenderFxData';
import { KIT_SESSION } from '../src/ultEpicRules';
import { BfxPages } from '../src/render/blenderFxBudget';

/** A webp's width and height, from its first bytes. */
function sizeOf(file: string): number {
  const b = readFileSync(file);
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return (1 + b.readUIntLE(24, 3)) * (1 + b.readUIntLE(27, 3));
  if (kind === 'VP8L') return (1 + (b.readUInt32LE(21) & 0x3fff)) * (1 + ((b.readUInt32LE(21) >> 14) & 0x3fff));
  return (b.readUInt16LE(26) & 0x3fff) * (b.readUInt16LE(28) & 0x3fff);
}
const MB = new Map<string, number>([
  ...Object.keys(SPELL_SESSIONS).map((s) => [`spell-sheet-${s}`, (sizeOf(`src/art/fx/spells/${s}.webp`) * 4) / 1048576] as const),
  ...BFX_CORE.map((a) => [`bfx-px-${a}`, (BFX_PX[a][0] * BFX_PX[a][1] * 4) / 1048576] as const),
  ...Object.keys(ROYAL_ROWS).map((s) => [`royal-${s}`, (sizeOf(`src/art/fx/royal/${s}.webp`) * 4) / 1048576] as const),
  // (BATTLE-FX: the everyday effects' painted sheet)
  ['brush-fx', (sizeOf('src/art/fx/brush/brush.webp') * 4) / 1048576],
  // (HEAVY-SHOTS: the great shots' sheet)
  ['heavy-fx', (sizeOf('src/art/fx/brush/heavy.webp') * 4) / 1048576],
  ...BFX_SOFT.map((_, i) => [`bfx-soft-${i}`, (sizeOf(`src/art/fx/blender/soft-${i}.webp`) * 4) / 1048576] as const),
]);
const IDS = [...MB.keys()];
const mb = (ids: readonly string[]) => ids.reduce((n, id) => n + MB.get(id)!, 0);
/** What the atlases take at the camp once it has rested: each one left, once (the ultimates' kit never rests). */
const KIT = `spell-sheet-${KIT_SESSION}`;
const left = (needs: ReadonlySet<string>, underWay: boolean) => { const gone = new Set(restsAtCamp(IDS.filter((id) => id !== KIT), needs, underWay)); return mb(IDS.filter((id) => !gone.has(id))); };

test('the camp holds no more effect atlases than its budget', () => {
  // (more than 130 MB once; BATTLE-FX took the king's old spell atlas, 9 MB, out of the download)
  assert.ok(mb(IDS) > 115, 'the atlases were measured');
  assert.ok(left(new Set(), false) <= CAMP_BUDGET_MB.fresh, `${left(new Set(), false)}`);
  // (the heaviest fight there could be: every hero, spell and army at once)
  const all = predictKept(KEPT_NEEDS, { heroes: Object.keys(KEPT_NEEDS.hero), spells: Object.keys(KEPT_NEEDS.spell), army: 'yokai' });
  assert.ok(left(all, true) <= CAMP_BUDGET_MB.most, `${left(all, true)}`);
  // (and a starter's run is well under it)
  const starter = predictKept(KEPT_NEEDS, { heroes: ['knight', 'archer', 'wizard'], spells: ['heal'], army: 'orcs' });
  assert.ok(left(starter, true) < 95, `${left(starter, true)}`);
  assert.ok(REST_AFTER_MS >= 5000, 'a short look at the camp lets nothing go');
});

test('with a run under way, everything its next fight will use is left for Continue', () => {
  for (const army of ['orcs', ...Object.keys(KEPT_NEEDS.army)]) for (const hero of Object.keys(KEPT_NEEDS.hero)) {
    const needs = predictKept(KEPT_NEEDS, { heroes: [hero], spells: ['comet'], army });
    const gone = restsAtCamp(IDS, needs, true);
    assert.ok(gone.every((id) => leanSheet(id) && !needs.has(id)), `${hero} ${army}: ${gone}`);
  }
});

test('a fight waits only for what it may draw', () => {
  assert.equal(wakesAtOnce('bfx-px-1', new Set()), true);
  assert.equal(wakesAtOnce('spell-sheet-g-spells', new Set()), false);
  assert.equal(wakesAtOnce('spell-sheet-g-spells', new Set(['spell-sheet-g-spells'])), true);
});

test('they wake with what the fight is known to draw first', () => {
  const order = wakeOrder(['spell-sheet-g-spells', 'bfx-px-1', 'spell-sheet-f-martial'], new Set(['spell-sheet-f-martial']));
  assert.deepEqual(order, ['spell-sheet-f-martial', 'bfx-px-1', 'spell-sheet-g-spells']);
});

test("a fighter's sheet comes off the card at the camp only when it is an older fight's", () => {
  assert.equal(fighterRests(true, 0, 9000), false, 'the last fight keeps it');
  assert.equal(fighterRests(false, 8900, 9000), false, 'on the board as it was left');
  assert.equal(fighterRests(false, 1000, 9000), true, 'an older fight\'s');
});

test('the fight-loaded atlases are given up, never one that is loading or pinned, and asked for again', () => {
  const book = new BfxPages(() => 100, (a) => a === 0);
  for (const a of [0, 1, 2, 3]) book.ask(a, 0);
  book.step(0);
  book.done(0, true, 1);
  book.done(1, true, 1);
  book.step(1);
  assert.deepEqual(book.clear(), [1]);
  assert.equal(book.state(0), 'ready');
  assert.equal(book.state(2), 'loading');
  assert.equal(book.use(1, 2), false);
  assert.ok(['queued', 'loading'].includes(book.state(1)!));
});

/* ---------- the resting itself, with a pretend picture and graphics card */

class Pic { shut = false; close() { this.shut = true; } }
/** A sheet as the renderer sees it: what the card holds of it is a new object each time it is handed over. */
class Sheet {
  _gpuData: Record<number, { shows: Pic | null }> = {};
  uploadMethodId = 'image';
  destroyed = false;
  constructor(public resource: Pic | null) {}
  draw() {
    if (this.uploadMethodId === 'image' && this.resource?.shut) throw new Error('a closed picture was handed to the card');
    return (this._gpuData[1] ??= { shows: this.uploadMethodId === 'image' ? this.resource : null }).shows;
  }
  update() { if (this._gpuData[1]) this._gpuData[1].shows = this.resource; }
  unload() { this._gpuData = {}; }
}
let made = 0;
let fail = false;
(globalThis as Record<string, unknown>).createImageBitmap = async () => { if (fail) throw new Error('no memory'); made++; return new Pic(); };
const settle = () => new Promise((ok) => setTimeout(ok, 5));
let n = 0;
function sheet() {
  const id = `t${n++}`;
  const pic = new Pic();
  const s = new Sheet(pic);
  canRest(id, s as unknown as TextureSource, new Blob(['x']), pic as unknown as ImageBitmap);
  return { id, pic, s };
}

test('at rest its pixels are given back and it is off the card; it wakes whole, and only once', async () => {
  const { id, pic, s } = sheet();
  s.draw();
  restArt([id]);
  assert.ok(pic.shut && resting(id) && !s._gpuData[1]);
  // (a sprite still holding one of its frames draws an empty sheet, not a dead picture)
  assert.equal(s.draw(), null);
  const was = made;
  wakeArt();
  wakeArt();
  wakeOne(id);
  await settle();
  assert.equal(made, was + 1);
  assert.equal(resting(id), false);
  assert.ok(s.draw() instanceof Pic, 'and the empty sheet on the card was filled');
});

test('one the card holds gives back its copy alone, and can be drawn all the while', async () => {
  const { id, pic, s } = sheet();
  const off = sheet();
  s.draw();
  lightenArt([id, off.id], 1);
  assert.ok(pic.shut && !off.pic.shut, 'one not on the card is left as it is');
  assert.equal(resting(id), false);
  assert.equal(s.draw(), pic, 'the card still shows it');
  // (the graphics context lost and given back: the card has nothing, and the empty sheet drawn meanwhile does not count)
  s.unload();
  assert.equal(resting(id), true);
  assert.equal(s.draw(), null);
  assert.equal(resting(id), true);
  wakeArt();
  await settle();
  assert.equal(resting(id), false);
  assert.ok(s.draw() instanceof Pic && s.draw() !== pic);
});

test('a context lost after it woke finds the new copy; a wake that fails is tried again when it is wanted', async () => {
  const { id, s } = sheet();
  s.draw();
  lightenArt([id], 1);
  wakeOne(id);
  await settle();
  s.unload();
  assert.ok(s.draw() instanceof Pic);
  restArt([id]);
  fail = true;
  const warn = console.warn;
  console.warn = () => undefined;
  wakeArt();
  await settle();
  console.warn = warn;
  fail = false;
  assert.equal(resting(id), true);
  wakeOne(id);
  await settle();
  assert.equal(resting(id), false);
});

test("the spare copy of what the card holds comes back later, not as the board opens; and not at all once the camp is up again", async () => {
  const { id, s } = sheet();
  s.draw();
  lightenArt([id], 1);
  wakeArt();
  await settle();
  assert.ok(shutArt(id) && !resting(id), 'nothing waits for it');
  holdWake();
  assert.equal(restState().waking, 0);
  wakeOne(id);
  await settle();
  assert.equal(shutArt(id), false);
  holdWake();
});

test('the context lost in a fight: every copy given back is made again, whether it is in before the card returns or after', async () => {
  const before = sheet();
  const after = sheet();
  for (const x of [before, after]) x.s.draw();
  lightenArt([before.id, after.id], 1);
  wakeLost();
  // (one is back while the old card still seems to hold it)
  await settle();
  before.s.unload();
  assert.ok(before.s.draw() instanceof Pic, 'handed over afresh');
  lightenArt([after.id], 1);
  after.s.unload();
  assert.equal(after.s.draw(), null);
  wakeLost();
  await settle();
  assert.ok(after.s.draw() instanceof Pic, 'and the empty sheet filled');
});

test("a run gives copies back on its still frames only, and an atlas gets its own back before it leaves the card", () => {
  const src = readFileSync('src/render/texReady.ts', 'utf8');
  const warm = src.slice(src.indexOf('const warm = mayWarm(fighting, still);'), src.indexOf('mayLetGo(fighting, onBoard, still)'));
  assert.match(warm, /if \(twice\) return lightenArt\(\[twice\], card\.uid\)/);
  assert.match(src, /if \(shutArt\(id\)\) \{\s+wakeOne\(id\);\s+continue;/);
  assert.match(readFileSync('src/main.ts', 'utf8'), /webglcontextlost'[\s\S]{0,300}wakeLost\(\)/);
});

test('many wake a few at a time, and all of them', async () => {
  const some = Array.from({ length: 9 }, sheet);
  restArt(some.map((x) => x.id));
  assert.equal(restState().resting.length, 9);
  wakeArt();
  await settle();
  assert.deepEqual(restable().filter(resting), []);
  assert.deepEqual(restState(), { resting: [], waking: 0 });
  holdWake();
});
