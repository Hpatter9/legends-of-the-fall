import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hallLayout, MIN_H, ROOM_W, WALL_H } from '../src/render/hallSpots';
import { CANDLES, LECTERN, LIB_H, LIB_W } from '../src/render/libraryLayout';

test('the hall keeps its circle on the floor, clear of the wall, for any page height', () => {
  for (const h of [200, 280, 310, 360, 420]) {
    const l = hallLayout(h);
    assert.ok(l.h >= MIN_H);
    assert.ok(l.circle.y > WALL_H + 20 && l.circle.y < l.h - 90, `circle at ${h}`);
    assert.equal(l.circle.x, ROOM_W / 2);
    for (const b of [...l.pillars, ...l.braziers, l.summoner]) assert.ok(b.x > 0 && b.x < ROOM_W && b.y < l.h, 'inside the room');
  }
});

test('the library puts its candles and its lectern inside the room', () => {
  for (const c of CANDLES) assert.ok(c.x > 0 && c.x < LIB_W && c.y > 0 && c.y < LIB_H);
  assert.ok(LECTERN.x === LIB_W / 2 && LECTERN.y <= LIB_H);
});
