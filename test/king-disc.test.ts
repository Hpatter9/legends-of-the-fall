// KING-DISC (docs/notes/combat-king-art.md): the king's magic disc in place of the dais, looks only: its hover and bob, its aura's breath,
// its glide after the marching party, its trail, and reduced motion; and the painted sheets' line-up (COMBAT-KING-ART).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { auraAt, BOB, bobAt, DISC_FRAME_MS, discFrame, FOLLOW_BACK, followSpot, glide, GLIDE_MAX, HOVER, sheds, TRAIL_EVERY, TRAIL_MAX, TRAIL_SPEED } from '../src/kingDiscRules';
import { kingShown } from '../src/kingFieldRules';
import { KING_SHEETS } from '../src/kingRigRules';

const RULERS = ['ash_empress', 'ember_sovereign', 'frost_witch', 'gilded_necromancer', 'iron_stag', 'moon_oracle', 'rose_duchess', 'starlit_empress', 'storm_corsair', 'sun_viper'];

test('the disc hovers over the ground and bobs gently; reduced motion holds it still', () => {
  assert.ok(HOVER > BOB * 2, 'it never touches the ground');
  const ys = Array.from({ length: 40 }, (_, i) => bobAt(i * 100, false));
  assert.ok(Math.max(...ys) <= BOB && Math.min(...ys) >= -BOB && Math.max(...ys) - Math.min(...ys) > BOB, 'it bobs, within its reach');
  assert.equal(bobAt(1234, true), 0);
  assert.equal(discFrame(DISC_FRAME_MS * 17, 16, false), 1, 'its loop turns and comes round');
  assert.equal(discFrame(5000, 16, true), 0);
});

test('its aura breathes on a slow beat, brighter for a cast and for a revive or the party\'s rise; reduced motion a steady glow', () => {
  const idle = Array.from({ length: 30 }, (_, i) => auraAt(i * 100, 'idle', false));
  assert.ok(Math.max(...idle) - Math.min(...idle) > 0.1, 'it pulses');
  assert.ok(auraAt(500, 'cast', false) > Math.max(...idle));
  assert.ok(auraAt(500, 'revive', false) > Math.max(...idle) && auraAt(500, 'rise', false) > Math.max(...idle));
  assert.equal(auraAt(100, 'idle', true), auraAt(2000, 'idle', true));
});

test('in the march it glides after the party, behind its rear, never jumping; reduced motion goes at once', () => {
  const rear = { x: 100, y: 200 };
  assert.deepEqual(followSpot(rear), { x: 100, y: 200 + FOLLOW_BACK });
  let at = { x: 0, y: 0 };
  let fastest = 0;
  for (let i = 0; i < 120; i++) {
    const g = glide(at, { x: 300, y: 0 }, 16, false);
    fastest = Math.max(fastest, g.speed);
    at = g;
  }
  assert.ok(fastest <= GLIDE_MAX + 1e-6, `no faster than ${GLIDE_MAX} px a second (${fastest.toFixed(0)})`);
  assert.ok(at.x > 280, 'and it gets there');
  assert.deepEqual(glide({ x: 0, y: 0 }, { x: 300, y: 0 }, 16, true), { x: 300, y: 0, speed: 0 });
});

test('it sheds its trail only as it moves, now and then, a few at most; none for reduced motion', () => {
  assert.equal(sheds(TRAIL_SPEED + 50, TRAIL_EVERY, 0, false), true);
  assert.equal(sheds(TRAIL_SPEED - 1, TRAIL_EVERY, 0, false), false, 'standing still');
  assert.equal(sheds(200, TRAIL_EVERY - 1, 0, false), false, 'not every frame');
  assert.equal(sheds(200, TRAIL_EVERY, TRAIL_MAX, false), false, 'a few at most');
  assert.equal(sheds(200, TRAIL_EVERY, 0, true), false);
});

test('the king is shown through the march now, its disc following the party', () => {
  assert.equal(kingShown({ phase: 'won', duel: false, stand: false, home: false, marching: true, on: true }), true);
  assert.equal(kingShown({ phase: 'won', duel: false, stand: false, home: false, marching: true, on: false }), false);
});

test('every ruler has its disc and its trail, and its painted sheets, cut as strips of square frames (a west idle only while its twin is not fuller)', () => {
  const meta = JSON.parse(readFileSync('src/art/fx/king-disc/discs.json', 'utf8'));
  for (const r of RULERS) {
    assert.ok(existsSync(`src/art/fx/king-disc/${r}.webp`) && meta.frames[r] === 16, `${r}'s disc`);
    assert.ok(meta.trails[r], `${r}'s trail`);
    for (const s of KING_SHEETS) {
      // (ART-WIRE-5: a west idle whose east twin has sixteen frames is mirrored from it, and not cut, `tools/combat-king/cut-art.py`)
      const west = s === 'idle-nw' || s === 'idle-sw';
      const twin = `art-source/king-field/${r}-idle-${s[5]}e.png`;
      if (west && existsSync(twin) && sourceFrames(twin) >= 9) assert.ok(!existsSync(`src/art/king-field/${r}-${s}.webp`), `${r}-${s} mirrored, not carried`);
      else assert.ok(existsSync(`src/art/king-field/${r}-${s}.webp`), `${r}-${s}`);
    }
  }
  assert.ok(existsSync('src/art/fx/king-disc/trails.webp'));
});

/** A painted source strip's frames (224 px square cells), read from its PNG header's width. */
function sourceFrames(path: string): number {
  const b = readFileSync(path);
  return Math.floor(b.readUInt32BE(16) / 224);
}
