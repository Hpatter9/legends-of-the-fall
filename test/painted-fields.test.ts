import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { addUnit, startBattle } from '../src/sim/battle';
import { castSpell, MANA_MAX } from '../src/sim/spells';
import { spellTiles } from '../src/render/fxPlace';
import { DISSOLVE, FIELD_ROWS, alongRay, hazardPose, rayArrival, rayPaths, wardPose, wallOffset, wallPose, WALL_RELEASE, risingPose } from '../src/render/paintedFieldRules';
import { bareBoard } from './bare';

test('all packed cells have transparent borders and a visible subject', async () => {
  const sharp: typeof import('sharp').default = createRequire(__filename)('sharp');
  const { data, info } = await sharp('src/art/fx/painted-fields.webp')
    .extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.width, 512);
  assert.equal(info.height, FIELD_ROWS.length * 128);
  for (let row = 0; row < FIELD_ROWS.length; row++) for (let col = 0; col < 4; col++) {
    let ink = 0, border = 0;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const a = data[(128 * row + y) * info.width + 128 * col + x];
      if (a > 127) ink++;
      if (Math.min(x, y, 127 - x, 127 - y) < 6) border = Math.max(border, a);
    }
    assert.ok(ink > 100 && border < 32, FIELD_ROWS[row] + ' frame ' + col);
  }
});

test('beams follow every legal tile in order and never jump between rows or over gaps', () => {
  const { board } = bareBoard(startBattle(7));
  for (const id of ['sunbeam', 'lance'] as const) {
    for (const rank of [1, 3]) for (const v of [0, 3, board.d - 1]) {
      const tiles = spellTiles(board, id, 1, v, rank);
      const paths = rayPaths(id, tiles);
      assert.deepEqual(paths.flat(), tiles);
      assert.equal(paths.length, id === 'lance' || rank < 3 ? 1 : v === 3 ? 3 : 2);
      for (const path of paths) for (const [i, tile] of path.entries()) {
        assert.equal(rayArrival(id, tile, false), 75 + i * (id === 'sunbeam' ? 70 : 45));
        assert.equal(rayArrival(id, tile, true), 0);
      }
    }
  }
  assert.equal(rayPaths('sunbeam', [{ u: 2, v: 1 }, { u: 4, v: 1 }]).length, 2);
  assert.deepEqual(rayPaths('lance', []), []);
  assert.deepEqual(alongRay([[0, 0], [32, -8], [64, 32]], 1.5), [48, 12]);
  assert.deepEqual(alongRay([[0, 0], [32, -8]], 4), [32, -8]);
});

test('the ward closes, settles behind the wearer and scatters only on release', () => {
  assert.deepEqual([0, 90, 200, 1900].map(t => wardPose(t, 0, false).frame), [0, 1, 2, 2]);
  assert.ok(wardPose(300, 0, false).alpha > wardPose(3000, 0, false).alpha);
  assert.equal(wardPose(3000, 50, false).frame, 3);
  assert.equal(wardPose(3000, DISSOLVE, false).alpha, 0);
  for (const ending of [0, 20, DISSOLVE]) assert.equal(wardPose(300, ending, true).frame, 2);
});

test('hazards open and fade, offset their loops and hold a steady reduced-motion pose', () => {
  for (const id of ['firewall', 'poison'] as const) {
    const pose = (age: number, ending = 0, phase = 0, still = false, saver = false) =>
      hazardPose(id, age, ending, phase, still, saver);
    assert.equal(pose(0).alpha, 0);
    assert.equal(pose(1000).alpha, 1);
    assert.equal(pose(6100, DISSOLVE).alpha, 0);
    assert.ok(pose(6100, 100).height < pose(6000).height);
    assert.notEqual(pose(900).frame, pose(900, 0, 1).frame);
    assert.deepEqual(pose(1200, 0, 2, true), pose(5400, 0, 2, true));
    assert.equal(pose(900, 0, 0, false, true).mix, 0);
    assert.equal(pose(900, 0, 0, false, true).frame, pose(450).frame);
  }
});

test('a top-rank poison cloud persists for three more seconds', () => {
  for (const rank of [1, 3]) {
    const b = bareBoard(startBattle(7));
    b.phase = 'fight';
    b.spells.mana = MANA_MAX;
    b.spells.ranks = { poison: rank };
    assert.ok(castSpell(b, 'poison', 3, 4));
    assert.equal(b.spells.clouds[0].until - b.t, rank === 3 ? 9000 : 6000);
  }
});

test('the crest sits on one legal segment of each actual three- or five-tile wall', () => {
  for (const id of ['icewall', 'bonewall'] as const) for (const rank of [1, 3]) {
    const b = bareBoard(startBattle(3));
    b.phase = 'fight';
    b.units = [];
    b.spells.mana = MANA_MAX;
    b.spells.ranks = { [id]: rank };
    assert.ok(castSpell(b, id, 4, 4));
    const walls = b.walls!;
    assert.equal(walls.length, rank === 1 ? 3 : 5);
    for (const tile of walls) {
      assert.equal(tile.by, 0);
      assert.equal(tile.until - b.t, id === 'icewall' ? 6000 : 8000);
      assert.equal(wallOffset(walls, tile, b.board.w), tile.i % b.board.w - 4);
    }
  }
});

test('an occupied centre stays open and other walls do not shift the crest', () => {
  const b = bareBoard(startBattle(3));
  b.units = [];
  addUnit(b, 'knight', 3, 4);
  b.spells.mana = MANA_MAX;
  b.phase = 'fight';
  assert.ok(castSpell(b, 'bonewall', 3, 4));
  const tiles = b.walls!;
  assert.deepEqual(tiles.map(t => t.i % b.board.w).sort(), [2, 4]);
  const other = { ...tiles[0], i: 4 * b.board.w + 3 };
  const mixed = [...tiles, { ...other, by: 1 }, { ...other, until: other.until + 500 }, { ...other, kind: 'ice' as const }];
  const offsets = tiles.map(tile => wallOffset(mixed, tile, b.board.w));
  assert.deepEqual(offsets.sort(), [-2, 0]);
});

test('the base appears before the crest, then the solid part clears before the debris', () => {
  for (const ice of [true, false]) {
    const pose = (age: number, end = 0, offset = 0) => wallPose(ice, offset, age, end, false);
    assert.ok(pose(50).base > 0);
    assert.ok(pose(160).height > pose(160, 0, 2).height);
    assert.equal(pose(500, 0, 2).height, 1);
    assert.equal(pose(4000).solid, 1);
    assert.equal(pose(4000, 190).solid, 0);
    assert.ok(pose(4000, 190).base > 0);
    assert.equal(pose(4000, WALL_RELEASE).base, 0);
    assert.deepEqual(wallPose(ice, 2, 100, 0, true), { height: 1, base: 1, solid: 1, flash: 0 });
    assert.equal(wallPose(ice, 0, 2000, 175, true).flash, 0);
  }
});

test('a revival opens over the actual recipient, with the heal and a single touch', () => {
  const b = bareBoard(startBattle(3));
  b.units = [];
  b.phase = 'fight';
  b.spells.mana = MANA_MAX;
  const fallen = addUnit(b, 'samurai', 4, 5);
  fallen.alive = false;
  fallen.hp = 0;
  assert.ok(castSpell(b, 'resurrect', 3, 5));
  const cues = b.spells.events;
  assert.deepEqual(cues.filter(e => e.kind === 'spellfx'), [{ kind: 'spellfx', id: 'resurrect', to: fallen.id }]);
  assert.ok(cues.some(e => e.kind === 'heal' && e.to === fallen.id));
  assert.equal(risingPose('resurrect', 720, 0, false).alpha, 1);
});

test('Raise Dead touches the two or three new wraiths, not the fallen enemies', () => {
  for (const rank of [1, 3]) {
    const b = bareBoard(startBattle(3));
    b.units = [];
    b.phase = 'fight';
    b.spells.mana = MANA_MAX;
    b.spells.ranks = { raisedead: rank };
    for (const x of [2, 3, 4]) {
      const foe = addUnit(b, 'packBlack', x, 4);
      foe.alive = false;
      foe.hp = 0;
    }
    assert.ok(castSpell(b, 'raisedead', 3, 4));
    const wraiths = b.units.filter(u => u.def === 'wraith');
    assert.equal(wraiths.length, rank === 1 ? 2 : 3);
    assert.deepEqual(b.spells.events.filter(e => e.kind === 'spellfx'),
      wraiths.map(u => ({ kind: 'spellfx', id: 'raisedead', to: u.id })));
  }
});

test('spectral openings are simultaneous, their flames follow in order and both spells clear', () => {
  const a = risingPose('raisedead', 90, 0, false);
  const c = risingPose('raisedead', 90, 2, false);
  assert.ok(a.ring > 0 && a.ring === c.ring);
  assert.ok(a.alpha > 0 && c.alpha === 0);
  for (const id of ['resurrect', 'raisedead'] as const) {
    const still = risingPose(id, 200, 2, true);
    assert.equal(still.lift, 1);
    assert.equal(still.open, 1);
    assert.deepEqual(still, risingPose(id, 200, 0, true));
    for (const reduced of [true, false]) {
      const end = risingPose(id, 1500, 2, reduced);
      assert.ok(end.done && !end.alpha && !end.ring);
    }
  }
});
