import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { addUnit, startBattle, type BattleEvent } from '../src/sim/battle';
import { castSpell, MANA_MAX, SPELL_IDS } from '../src/sim/spells';
import { bareBoard } from './bare';
import { COMMANDS, commandLife, commandPose, drainLinks, isCommand, lifePoint, lifeThread, orbit, royalFlight } from '../src/render/commandRules';
import { MAGIC_SPELL } from '../src/render/paintedMagicRules';
import { isRoyal } from '../src/render/royalPaintRules';
import { FIELD_ROWS } from '../src/render/paintedFieldRules';

function stage() {
  const b = bareBoard(startBattle(3));
  b.units = [];
  b.phase = 'fight';
  b.spells.mana = MANA_MAX;
  return b;
}

// (PAINTED-MAGIC merge: the PR painted the 35 royal spells of 0.627.0's spellbook. KING-FIRST's 45 since then have
// sheets of their own (`docs/notes/kf-spells.md`, `test/kf-spells.test.ts`), so this holds the 35 to one painted treatment each.)
const FIRST_BOOK = ['heal', 'meteor', 'haste', 'shield', 'smite', 'chain', 'poison', 'frost', 'rally', 'quake', 'resurrect', 'cleanse', 'blink',
  'hex', 'lance', 'renewal', 'deepfreeze', 'warcry', 'bulwark', 'wolves', 'starfall', 'firewall', 'icewall', 'shatter', 'gale', 'thunderclap',
  'snare', 'charm', 'foresight', 'sunbeam', 'venom', 'mirage', 'drain', 'bonewall', 'raisedead'];
test('each royal spell of the first spellbook has one painted treatment, including shared beams and sky falls', () => {
  const ids = [...COMMANDS, ...Object.keys(MAGIC_SPELL), ...FIELD_ROWS.filter(x => x !== 'rays'), 'lance', 'sunbeam', 'meteor', 'starfall'];
  assert.equal(new Set(ids).size, ids.length, 'no spell painted twice');
  assert.deepEqual([...ids].sort(), [...FIRST_BOOK].sort());
  assert.deepEqual(SPELL_IDS.filter((id) => !isRoyal(id)).sort(), [...FIRST_BOOK].sort(), 'every spell is painted, one way or the other');
  assert.ok(ids.every((id) => !isRoyal(id) && (SPELL_IDS as readonly string[]).includes(id)));
});

test('all 16 command cells have a solid silhouette, transparent padding and cutout corners', async () => {
  const sharp: typeof import('sharp').default = createRequire(__filename)('sharp');
  const { data, info } = await sharp('src/art/fx/painted-command.webp').extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [512, 512]);
  for (let i = 0; i < 16; i++) {
    let solid = 0, border = 0, corners = 0;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const a = data[(Math.floor(i / 4) * 128 + y) * 512 + i % 4 * 128 + x];
      const dx = Math.min(x, 127 - x), dy = Math.min(y, 127 - y);
      if (a > 128) solid++;
      if (Math.min(dx, dy) < 6) border = Math.max(border, a);
      if (dx < 16 && dy < 16 && a > 80) corners++;
    }
    assert.ok(solid > 120 && solid < 11000 && border < 32 && corners < 100, 'cell ' + i);
  }
});

test('Drain Life only connects the struck foe and actual heals, including rank-three and lethal hits', () => {
  for (const rank of [1, 3]) for (const lethal of [false, true]) for (const full of [false, true]) {
    const b = stage();
    const far = addUnit(b, 'samurai', 2, 7), near = addUnit(b, 'cleric', 4, 5);
    const foe = addUnit(b, 'skeleton', 4, 4);
    if (lethal) foe.hp = 1;
    if (!full) {
      far.hp = 1;
      near.hp = Math.round(near.maxHp * 0.6);
    }
    b.spells.ranks = { drain: rank };
    assert.ok(castSpell(b, 'drain', 4, 4));
    const events = b.spells.events;
    const unrelated: BattleEvent = { kind: 'heal', by: near.id, to: near.id, amount: 16 };
    const links = drainLinks([...events, { kind: 'spell', id: 'rally', u: 3, v: 3 }, unrelated]);
    const heals = events.filter(e => e.kind === 'heal' && e.amount > 0);
    assert.deepEqual(heals.map(e => e.kind === 'heal' && e.to), full ? [] : rank === 3 ? [far.id, near.id] : [far.id]);
    assert.equal(links?.size ?? 0, heals.length);
    for (const h of heals) assert.equal(links?.get(h), foe.id);
    assert.ok(!links?.has(unrelated));
  }
});

test('both wolf counts and the real spell recipients survive staging', () => {
  for (const id of COMMANDS) for (const rank of [1, 3]) {
    if (id === 'drain') continue;
    const b = stage();
    b.spells.ranks = { [id]: rank };
    const hero = addUnit(b, 'samurai', 3, 5);
    const foe = addUnit(b, 'skeleton', 4, 4);
    // (since OWNER-LIST C, Snare runs up one column (`spellShapes.ts`): it is aimed at the foe's own tile)
    assert.ok(castSpell(b, id, id === 'snare' ? foe.u : 3, 4));
    const touches = b.spells.events.flatMap(e => e.kind === 'spellfx' && isCommand(e.id) ? [e.to] : []);
    if (id === 'wolves') {
      assert.equal(touches.length, rank === 3 ? 3 : 2);
      assert.deepEqual(touches, b.units.filter(u => u.def === 'wolf').map(u => u.id));
    } else assert.deepEqual(touches, [id === 'charm' || id === 'snare' ? foe.id : hero.id]);
  }
});

test('stationary poses, thread endpoints and fade-outs', () => {
  for (const id of COMMANDS) {
    assert.equal(commandPose(id, 70, true).rise, 1);
    assert.equal(commandPose(id, 0, false).alpha, 0);
    const end = commandPose(id, commandLife[id], false);
    assert.ok(end.done && end.alpha === 0 && commandLife[id] + 230 < 1700);
  }
  assert.deepEqual(lifeThread(0), { head: 0, tail: 0 });
  assert.deepEqual(lifeThread(705), { head: 1, tail: 1 });
  for (const x of [-110, 110]) {
    const start = lifePoint(0, x, 27, 1), end = lifePoint(1, x, 27, 1);
    assert.ok(start.x === 0 && start.y === 0);
    assert.ok(end.x === x && Math.abs(end.y - 27) < 0.001);
    assert.ok(lifePoint(0.5, x, 27, 1).y < 0);
  }
});

test('four spirits orbit on both sides, three in battery saver, no motion in reduced mode', () => {
  for (const n of [3, 4]) {
    const poses = Array.from({ length: n }, (_, i) => orbit(560, i, n, 900, false));
    assert.ok(poses.some(p => p.z > 0) && poses.some(p => p.z < 0));
    for (const p of poses) assert.ok(Math.abs(Math.hypot(p.x, p.z) - 1) < 1e-9);
    assert.deepEqual(orbit(0, 0, n, 900, true), orbit(9900, 0, n, 900, true));
  }
});

test('royal meteors leave room for the entire tail or keep the ground warning alone', () => {
  const single = royalFlight(false, 600, 500, 900), shower = royalFlight(true, 600, 500, 900);
  assert.ok(single.width > shower.width && single.height > shower.height);
  assert.equal(single.ms, 900);
  assert.equal(shower.ms, 520);
  for (const above of [0, 22, 96, 160, 320, 500]) for (const right of [0, 30, 130, 480]) {
    const f = royalFlight(false, above, right, 900);
    if (!f.height) continue;
    for (let i = 0; i < 101; i++) {
      const t = i / 100, travel = f.height * (1 - (0.55 + 0.45 * t) * t);
      const width = f.width * (0.38 + t * 0.62);
      assert.ok(travel + 1.1 * width <= above, 'top');
      assert.ok(travel * 135 / 245 + 0.81 * width <= right, 'right edge');
    }
  }
});
