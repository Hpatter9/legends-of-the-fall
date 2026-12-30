// PLAY-LISTING (docs/notes/play-listing.md): the Google Play listing's words (docs/store/listing/) held to Play's lengths and to the game
// as it is, so a line that stops being true fails here before a stranger reads it; and the pictures' sizes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { AREAS } from '../src/sim/board';
import { eidolons } from '../src/sim/eidolons';
import { NEMESIS } from '../src/sim/nemesis';

const words = (f: string) => readFileSync(`docs/store/listing/${f}.txt`, 'utf8').trim();
const title = words('title'), short = words('short'), full = words('full'), shop = words('with-shop');
const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

test("the words fit Play's boxes: 30, 80 and 4000 characters", () => {
  assert.ok(title.length > 0 && title.length <= 30, `title ${title.length}`);
  assert.ok(short.length > 0 && short.length <= 80, `short ${short.length}`);
  assert.ok(full.length > 0 && full.length + shop.length <= 4000, `full ${full.length}`);
});

test('the words are true of the game: its Eidolons, its lands, no Nemesis War while it is off, no party size', () => {
  assert.match(full, new RegExp(`\\b${NUMBER[eidolons().length]} Eidolons`));
  assert.match(full, new RegExp(`\\b${NUMBER[AREAS.length]} lands`));
  if (!NEMESIS.on) assert.doesNotMatch(short + full, /nemesis|dark council|foes who remember/i);
  // (the party's size may change: the listing never counts it)
  assert.doesNotMatch(short + full, /\b(three|four|five|six) heroes/i);
});

test('a purchase is spoken of only in the line for the day the Shop opens', () => {
  assert.doesNotMatch(short + full, /purchase|shop\b/i);
  assert.match(shop, /Optional purchases/);
});

test('eight phone pictures at 1080x1920 and the feature graphic at 1024x500', () => {
  const phones = readdirSync('docs/store').filter((f) => /^phone-/.test(f)).sort();
  assert.deepEqual(phones.map((f) => f.slice(0, 7)), [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `phone-${n}`));
  for (const f of phones) {
    const b = readFileSync(`docs/store/${f}`);
    let at = 2; // (a JPEG's parts, one after another, to the one that holds its size)
    while (!(b[at + 1] >= 0xc0 && b[at + 1] <= 0xc2)) at += 2 + b.readUInt16BE(at + 2);
    assert.deepEqual([b.readUInt16BE(at + 7), b.readUInt16BE(at + 5)], [1080, 1920], f);
  }
  const g = readFileSync('docs/store/feature-graphic.png');
  assert.deepEqual([g.readUInt32BE(16), g.readUInt32BE(20)], [1024, 500]);
});
