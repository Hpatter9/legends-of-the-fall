// ART-WIRE-SMALL (docs/notes/art-wire-small.md): the owner's landed art wired in place of its stand-ins.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { GROUND_FIRE, GUARDIAN, groundFireFrame, guardianFrame, guardianMs } from '../src/render/wiredStripRules';
import { LAND_PIECES } from '../src/render/landPiecesData';
import { PB_ICONS } from '../src/paintedButton';
import layout from '../src/art/units/sheets.json';

const webpSize = (path: string): [number, number] => {
  // (a WebP's canvas size: VP8X's 24-bit fields, else VP8L's 14-bit ones, else VP8's)
  const b = readFileSync(path);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') {
    const n = b.readUInt32LE(21);
    return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
};

test('the ground fire loops through its eight frames and lays its diamond on the tile', () => {
  assert.deepEqual(webpSize('src/art/fx/ground-fire.webp'), [GROUND_FIRE.w * GROUND_FIRE.n, GROUND_FIRE.h]);
  assert.equal(groundFireFrame(0), 0);
  assert.equal(groundFireFrame(GROUND_FIRE.frameMs * 9), 1, 'it loops');
  assert.equal(groundFireFrame(5000, true), 0, 'still for reduced motion');
  // (the diamond, 128 wide, lies on the board's 64 px tile; its middle is the anchor)
  assert.equal(GROUND_FIRE.w * GROUND_FIRE.scale, 64);
  assert.equal(GROUND_FIRE.anchorY * GROUND_FIRE.h, 56);
});

test("Ilyra's guardian plays once, holding its catching pose longest, and keeps that pose still for reduced motion", () => {
  assert.deepEqual(webpSize('src/art/fx/ilyra-guardian.webp'), [GUARDIAN.w * GUARDIAN.n, GUARDIAN.h]);
  assert.equal(GUARDIAN.frameMs.length, GUARDIAN.n);
  const seen = new Set<number>();
  for (let t = 0; t < guardianMs(); t += 20) seen.add(guardianFrame(t));
  assert.deepEqual([...seen], [0, 1, 2, 3, 4, 5], 'every frame, in order');
  assert.equal(guardianFrame(guardianMs()), -1, 'then it is gone');
  assert.equal(Math.max(...GUARDIAN.frameMs), GUARDIAN.frameMs[2], 'the spread wings hold longest');
  assert.equal(guardianFrame(900, true), 2);
  // (fx.ts calls it on each friend Death Denied holds)
  assert.match(readFileSync('src/render/fx.ts', 'utf8'), /kind === 'ilyra'[^\n]*\n[^\n]*\n\s*if \(held\) this\.guardianOver/);
});

test('the sentry turret is the painted turret: its rows and size', () => {
  const s = (layout as Record<string, { w: number; h: number; rows: string[]; counts: Record<string, number> }>).summon_sentry;
  assert.deepEqual(s.rows, ['deploy', 'attack', 'idle', 'hurt', 'dead']);
  assert.equal(s.counts.deploy, 6);
  assert.ok(s.h > 96, 'the painted cell, taller than the stand-in');
});

test("the lands' own set pieces: every row the prompt asked for but the creatures' frames, each with its foot on its picture", () => {
  assert.equal(Object.keys(LAND_PIECES).length, 84);
  for (const [name, p] of Object.entries(LAND_PIECES)) {
    assert.ok(p.foot[0] >= 0 && p.foot[0] <= p.r[2] && p.foot[1] >= 0 && p.foot[1] <= p.r[3], name);
  }
  assert.equal(LAND_PIECES.stalactites.foot[1], 0, 'the stalactites hang from their top');
  assert.ok(existsSync('src/art/land-identity/lands.webp'));
});

test('the traps and the field\'s creatures are painted (the stand-ins step aside with no code change)', () => {
  const traps = JSON.parse(readFileSync('src/art/living-fields/traps.json', 'utf8'));
  const life = JSON.parse(readFileSync('src/art/living-fields/life.json', 'utf8'));
  assert.equal(Object.keys(traps).length, 40);
  assert.equal(Object.keys(life).length, 48);
});

test('the roster wears its own Sort and Filter, the coach its painted hand (the War Council\'s pull tab went with its pack: PARTY-LINE 2)', () => {
  const names: readonly string[] = Object.values(PB_ICONS).flat();
  for (const n of ['sort', 'filter']) assert.ok(names.includes(n), n);
  for (const n of ['pack-tab', 'pack-tab-ready']) assert.ok(!names.includes(n), n);
  const view = readFileSync('src/heroFilterView.ts', 'utf8');
  assert.match(view, /label: 'Sort', icon: 'sort'/);
  assert.match(view, /label: 'Filter', icon: 'filter'/);
  assert.doesNotMatch(readFileSync('src/ornateMenus.css', 'utf8'), /pack-tab|ptPack/);
  assert.match(readFileSync('src/firstSteps.css', 'utf8'), /url\(ui\/coach-hand\.webp\)/);
  assert.deepEqual(webpSize('src/art/ui/coach-hand.webp'), [96, 96]);
  // (the build serves the webp kept in src/art/ui, so it is cached for offline play)
  assert.match(readFileSync('build.mjs', 'utf8'), /readdirSync\('src\/art\/ui'\)\.filter\(\(f\) => \/\\\.\(png\|webp\)\$\//);
});

test('the temperaments are the painted eight', () => {
  const src = readFileSync('src/temperArt.ts', 'utf8');
  for (const t of ['brute', 'schemer', 'glory', 'coward', 'zealot', 'oathbound', 'trickster', 'veteran']) {
    assert.match(src, new RegExp(`'./art/nemesis-temper/${t}.png'`));
    assert.ok(existsSync(`src/art/nemesis-temper/${t}.png`), t);
  }
});
