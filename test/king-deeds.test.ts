// BATTLE-FX step C, part 2 (docs/notes/battle-fx.md): the king's older spells painted in the one hand of the battle's other effects.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/sim/battle';
import { SPELL_IDS, type SpellId } from '../src/sim/spells';
import { BRUSH_CELLS } from '../src/render/brushFxData';
import { BRUSH_TIME } from '../src/render/brushFxRules';
import { KING_APART, KING_LANCE, KING_SUN, KING_TOUCH, kingMost, kingStagger } from '../src/render/kingDeeds';
import { isRoyal } from '../src/render/royalPaintRules';

const OLDER = SPELL_IDS.filter((id) => !isRoyal(id));

test('each older spell is drawn one way, on whom it touches or on its own ground, and no royal one is here', () => {
  assert.equal(OLDER.length, 35);
  for (const id of OLDER) assert.ok(!!KING_TOUCH[id] !== !!KING_APART[id], id);
  for (const id of [...Object.keys(KING_TOUCH), ...Object.keys(KING_APART)]) assert.ok((OLDER as readonly SpellId[]).includes(id as SpellId), id);
});

test('no two older spells lay the same picture in the same colour, and none hides a fighter for long', () => {
  const looks = new Map<string, string>();
  for (const [id, layers] of Object.entries(KING_TOUCH)) {
    assert.ok(layers.length >= 1 && layers.length <= 3, id);
    const key = layers.map((l) => `${l.clip}:${l.tint ?? ''}`).join(' ');
    assert.equal(looks.get(key), undefined, `${id} and ${looks.get(key)}`);
    looks.set(key, id);
    for (const l of layers) {
      assert.ok(l.clip in BRUSH_CELLS, `${id} ${l.clip}`);
      assert.ok(l.size >= 0.5 && l.size <= 1.5, `${id} ${l.clip}`);
      assert.ok(BRUSH_TIME[l.clip].ms + (l.delay ?? 0) <= 1000, `${id} ${l.clip}`);
      // (none stays whole over a body: a shield is stood behind it, towards the foe)
      assert.ok(l.lay !== 'whole' && (l.clip !== 'guard' || l.at === 'fore'), id);
    }
  }
});

test('a spell goes along those it touches quickly, all at once with reduced motion, and the battery saver lays fewer', () => {
  for (const id of OLDER) {
    assert.equal(kingStagger(id, 0, false), 0);
    assert.ok(kingStagger(id, 99, false) <= 500);
    assert.equal(kingStagger(id, 4, true), 0);
  }
  assert.ok(kingMost(true) < kingMost(false));
  assert.ok(KING_LANCE.tail < 1 && KING_SUN.IN_MS + KING_SUN.STAND_MS + KING_SUN.OUT_MS < 700);
});
