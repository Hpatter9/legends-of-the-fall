// ART-WIRE-7 (docs/notes/art-wire-7b.md): the art wired in: each achievement's medal, the gate buildings' paintings, the opening
// backdrop and the summoning's dais, each in place and named where the page looks for it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ACHIEVEMENTS } from '../src/sim/achievements';
import { MEDAL_OF, MEDAL_THEMES, medalUrl } from '../src/achievementMedalRules';
import { GATE_ART, gateArtUrl, isGateArt } from '../src/castleArt';
import { GATE_BUILDING_IDS } from '../src/sim/castle';

test('every achievement wears one of the eight painted medals, and every medal is worn', () => {
  for (const a of ACHIEVEMENTS) assert.ok(MEDAL_OF[a.id], `${a.id} has a medal`);
  for (const t of MEDAL_THEMES) {
    assert.ok(existsSync(`src/art/ui/release/achievement-medal-${t}.webp`), t);
    assert.ok(Object.values(MEDAL_OF).includes(t), `${t} is worn`);
  }
  assert.equal(medalUrl('firstWin'), 'ui/release/achievement-medal-battle.webp');
  assert.equal(medalUrl('duchessCrown'), 'ui/release/achievement-medal-goat.webp');
});

test('the three gate buildings wear their own paintings, served by URL with the castle\'s (and so kept for offline play)', () => {
  assert.deepEqual([...GATE_ART].sort(), [...GATE_BUILDING_IDS].sort());
  for (const id of GATE_ART) {
    assert.ok(isGateArt(id));
    assert.ok(existsSync(`src/art/castle-remake/${id}.webp`), id);
    assert.equal(gateArtUrl(id), `ui/castle/${id}.webp`);
  }
  assert.ok(!isGateArt('library'));
  // (build.mjs copies every picture in src/art/castle-remake to ui/castle and lists it for the service worker)
  assert.match(readFileSync('build.mjs', 'utf8'), /readdirSync\('src\/art\/castle-remake'\)[\s\S]{0,200}UI_FILES\.push\(`ui\/castle\/\$\{f\}`\)/);
});

// (THE DARK CHAPEL, the owner's pick: the first heroes are lit on the chapel's own wall now, docs/notes/dark-chapel.md)
test('the opening backdrop stands behind the first screens, the pixel gate gone', () => {
  for (const f of ['src/storyFilm.ts', 'src/kingPick.ts']) assert.match(readFileSync(f, 'utf8'), /art\/first-hour\/opening-backdrop\.webp/, f);
  assert.ok(!existsSync('src/art/release/starter-backdrop.webp'));
  // (RAVENS 2b: the summoning's dais went with the summoner's chamber; a hero who answers arrives at the overlook)
  assert.ok(!existsSync('src/art/first-hour/summon-dais.webp'));
});
