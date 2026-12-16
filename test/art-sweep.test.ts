// ART-SWEEP (docs/notes/art-sweep.md): the owner's painted small icons wired in: every named icon is cut and served for offline play, a
// line of words with glyphs is drawn with the pictures in the glyphs' places (and its sums with their currencies' pictures), and the
// places the audit found no longer draw a code-made mark or an emoji.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { GLYPH_ICONS, iconRuns, SWEEP_ICONS, sweepUrl } from '../src/sweepIconRules';

test('every painted icon named is cut into src/art/ui/sweep and served from ui/sweep for offline play', () => {
  for (const name of SWEEP_ICONS) assert.ok(existsSync(`src/art/ui/sweep/${name}.webp`), `${name}.webp is cut`);
  assert.equal(readdirSync('src/art/ui/sweep').length, SWEEP_ICONS.length, 'no stray file in the folder');
  assert.equal(sweepUrl('coin'), 'ui/sweep/coin.webp');
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /readdirSync\('src\/art\/ui\/sweep'\)[\s\S]{0,200}UI_FILES\.push\(`ui\/sweep\/\$\{f\}`\)/, 'copied and listed in the service worker');
  assert.match(build, /readFileSync\('src\/sweepIcons\.css', 'utf8'\)/, 'its stylesheet is in the page');
});

test('a line of glyphs is cut into words and pictures, in order', () => {
  assert.deepEqual(iconRuns('★★☆ · Lv 3'), [{ icon: 'star' }, { icon: 'star' }, { icon: 'star-empty' }, { text: ' · Lv 3' }]);
  assert.deepEqual(iconRuns('Inti ▲ · Natsu ▼'), [{ text: 'Inti ' }, { icon: 'up' }, { text: ' · Natsu ' }, { icon: 'down' }]);
  assert.deepEqual(iconRuns('✓ Done'), [{ icon: 'tick' }, { text: ' Done' }]);
  // (the emoji's variation selector is dropped with it)
  assert.deepEqual(iconRuns('Kitsune 🔒️'), [{ text: 'Kitsune ' }, { icon: 'lock' }]);
  assert.deepEqual(iconRuns('plain words'), [{ text: 'plain words' }]);
  // (◆ is an ornament unless the caller names what it stands for)
  assert.deepEqual(iconRuns('◆ Bonds'), [{ text: '◆ Bonds' }]);
  assert.deepEqual(iconRuns('★★ ◆◇', 'awaken'), [{ icon: 'star' }, { icon: 'star' }, { text: ' ' }, { icon: 'awaken' }, { icon: 'awaken-empty' }]);
  for (const icon of Object.values(GLYPH_ICONS)) assert.ok((SWEEP_ICONS as readonly string[]).includes(icon), `${icon} is a painted icon`);
});

test('sums in a line take their currencies\' pictures', () => {
  assert.deepEqual(iconRuns('+53 gold · +17 crowns · 0:16', undefined, true), [{ icon: 'coin' }, { text: '+53 · ' }, { icon: 'crown' }, { text: '+17 · 0:16' }]);
  assert.deepEqual(iconRuns('+1,200 XP', undefined, true), [{ icon: 'xp' }, { text: '+1,200' }]);
  assert.deepEqual(iconRuns('3 of 5 heroes standing · +12 gold', undefined, true), [{ text: '3 of 5 heroes standing · ' }, { icon: 'coin' }, { text: '+12' }]);
  // (a word that only starts like a currency is left alone)
  assert.deepEqual(iconRuns('2 golden keys', undefined, true), [{ text: '2 golden keys' }]);
});

test('the audit\'s places draw the painted art, not a code-made mark or an emoji', () => {
  const css = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  // the green arrow on a hero (army weakness), its rows in the War Room, the upgrade chevron, the dread skull, the merge badge
  assert.match(css('src/warRoom.css'), /\.card \.matchMark \{[^}]*url\(ui\/sweep\/weak\.webp\)/);
  assert.match(css('src/warRoom.css'), /\.card \.matchMark\.down \{[^}]*url\(ui\/sweep\/resist\.webp\)/);
  assert.doesNotMatch(css('src/warRoom.css'), /content: '[▲▼]'/);
  assert.match(css('src/rankUps.css'), /\.upMark \{[^}]*url\(ui\/sweep\/upgrade\.webp\)/);
  assert.doesNotMatch(readFileSync('src/rankUpList.ts', 'utf8'), /createElementNS/);
  assert.match(css('src/nemesis.css'), /\.card \.dreadMark \{[^}]*url\(ui\/sweep\/skull\.webp\)/);
  assert.match(css('src/index.html'), /\.card \.mergeMark \{[^}]*url\(ui\/sweep\/merge\.webp\)/);
  assert.doesNotMatch(css('src/pixel.css'), /🔒/);
  // the high-ground arrow and the picked hero's chevron on the board
  assert.match(readFileSync('src/render/fx.ts', 'utf8'), /sweepTexture\('high-ground'\)/);
  assert.match(readFileSync('src/render/unitView.ts', 'utf8'), /sweepTexture\('pick'\)/);
  // the fight's gold and the hire's price wear the coin
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /setSum\(\$\('gold'\), 'coin', run\.gold, 'gold'\)/);
  assert.match(main, /setSum\(buy, 'coin', summonCost\(run\), 'gold', 'Hire · '\)/);
  // the currencies, chests and tomes are the painted ones
  assert.match(readFileSync('src/menuArt.ts', 'utf8'), /crowns: sweepUrl\('crown'\), stones: sweepUrl\('stone'\), gold: sweepUrl\('coin'\)/);
  assert.doesNotMatch(readFileSync('src/chestStash.ts', 'utf8'), /chest-\w+\.png/);
  assert.doesNotMatch(readFileSync('src/tomeArt.ts', 'utf8'), /tome-\w+\.png/);
  // no emoji left standing in for an icon on the page's buttons
  const html = readFileSync('src/index.html', 'utf8');
  assert.doesNotMatch(html, />[🏆⚙]</);
});
