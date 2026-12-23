// RAVENS (docs/design/ravens.md, docs/notes/ravens-1.md): summoning is a plea for aid. Stage 1 is words only: the game's text says ravens,
// pleas, renewed oaths and the Rookery; the sim keeps its names, odds and save fields.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { classOf } from '../src/sim/armyWeakness';
import { ALL_HEROES } from '../src/sim/units';
import { AREA_NAMES } from '../src/menuArt';
import { HERO_LETTERS, LETTER_STAGES, LOST_OVER, letterOf, letterStage, lostRavenLine } from '../src/ravenLetters';
import { answersCall, heroReplies, oaths, pleas, pleasReceived, ravens } from '../src/ravenWords';

/** Every .ts under src, and the page. */
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
  });
/** The string literals of a file's code (not its comments): what the player can be shown. */
function literals(src: string): string[] {
  const out: string[] = [];
  for (const line of src.split('\n')) {
    const t = line.trim();
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('import ')) continue;
    for (const m of line.matchAll(/(['"`])((?:\\.|(?!\1).)*?)\1/g)) out.push(m[2]);
  }
  return out;
}

/** The old words, as the player would have read them. */
const OLD: readonly RegExp[] = [
  /summoning stones?/i,
  /\bSummoning Sanctum\b/,
  /\bthe Sanctum\b|\bSanctum\b(?! of Light)/,
  /\bRecruit tab\b/,
  /\b(hero|rank|unlock) shards?\b/i,
  /\bshards? (of|from) [A-Z$]/,
  /'s shards\b/,
  /(\d|\})\s?stones?\b(?! statue)/,
  /\bjoins your company\b/i,
];
/** Where an old word is still right: the release history (UPDATES, which is not rewritten), and the senses that are not summoning. */
const ALLOWED_FILES = ['src/updates.ts'];
const ALLOWED: readonly RegExp[] = [/relic shards?/i, /Legendary's shards/, /\bwaystones?\b/i];

test('no player-facing string still says summoning stone, hero shard, the Sanctum or the Recruit tab', () => {
  const bad: string[] = [];
  for (const f of [...files('src'), 'src/index.html']) {
    if (ALLOWED_FILES.includes(f.replace(/\\/g, '/'))) continue;
    const src = readFileSync(f, 'utf8');
    for (const s of f.endsWith('.html') ? src.split('\n') : literals(src)) {
      // (an internal name has no space in it: ids, keys, kinds, class names and file names keep their old words)
      if (!f.endsWith('.html') && !/\s/.test(s)) continue;
      const left = ALLOWED.reduce((t, r) => t.replace(new RegExp(r, 'gi'), ''), s);
      if (OLD.some((r) => r.test(left))) bad.push(`${f}: ${s.slice(0, 120)}`);
    }
  }
  assert.deepEqual(bad, []);
  // (the tab and the building by their new names)
  assert.match(readFileSync('src/home.ts', 'utf8'), /\{ id: 'recruit', label: 'Rookery' \}/);
  assert.match(readFileSync('src/sim/castle.ts', 'utf8'), /sanctum: \{ id: 'sanctum', name: 'Rookery'/);
});

test('the words: ravens, pleas and renewed oaths, counted; a hero answers your call', () => {
  assert.equal(ravens(1), '1 raven');
  assert.equal(ravens(1200), '1,200 ravens');
  assert.equal(pleas(1), '1 plea');
  assert.equal(pleas(7), '7 pleas');
  assert.equal(oaths(3), '3 renewed oaths');
  assert.equal(pleasReceived(7, 10), 'Pleas received 7/10');
  assert.equal(answersCall('Kwame'), 'Kwame answers your call');
  assert.equal(heroReplies(2, 'Vuk', false), '2 pleas from Vuk');
  assert.equal(heroReplies(2, 'Vuk', true), '2 renewed oaths from Vuk');
  assert.equal(heroReplies(1, 'Vuk'), '1 reply from Vuk');
});

test('every hero has its four replies, in its own words, and a land its raven flies to', () => {
  assert.equal(ALL_HEROES.length, 70);
  assert.deepEqual(Object.keys(HERO_LETTERS).sort(), [...ALL_HEROES].sort());
  const seen = new Set<string>();
  for (const k of ALL_HEROES) {
    const h = HERO_LETTERS[k];
    assert.equal(h.lines.length, LETTER_STAGES.length, k);
    for (const line of h.lines) {
      assert.ok(line.length > 20 && line.length <= 160, `${k}: ${line}`);
      assert.ok(!seen.has(line), `${k}: a line another hero has`);
      seen.add(line);
      // (the game's words: no summoning stones or shards in a hero's mouth either)
      assert.ok(!/summon|shard/i.test(line), `${k}: ${line}`);
    }
    assert.ok(h.land in AREA_NAMES, `${k}: ${h.land}`);
    assert.equal(letterOf(k, 'coming'), h.lines[3]);
  }
  assert.equal(letterOf('nobody', 'read'), undefined);
});

test('the stages follow the pleas received; a lost raven is a line over a land, and changes nothing', () => {
  assert.equal(letterStage(0, 10), 'ignored');
  assert.equal(letterStage(3, 10), 'read');
  assert.equal(letterStage(5, 10), 'considering');
  assert.equal(letterStage(9, 10), 'considering');
  assert.equal(letterStage(10, 10), 'coming');
  assert.equal(letterStage(0, 0), 'coming');
  for (const land of Object.keys(AREA_NAMES) as (keyof typeof AREA_NAMES)[]) {
    assert.ok(land in LOST_OVER, land);
    assert.equal(lostRavenLine(land), `One raven was lost over ${LOST_OVER[land]}`);
  }
  // (flavour only: nothing in the sim reads the letters)
  for (const f of files('src/sim')) assert.ok(!readFileSync(f, 'utf8').includes('ravenLetters'), f);
});

test('the shared names the stages build on: regions on the map, tokens, open letters, the hand-off', async () => {
  const { REGION_ON_MAP, regionAt, heroRegion, RAVEN_CLASSES, ravenClassAt, lettersOpen, ARRIVALS_KEY } = await import('../src/ravenShared');
  const { MAP } = await import('../src/warTableRules');
  const { ARRIVALS_KEY: FIELD_KEY } = await import('../src/heroHorizonRules');
  // every land has a region, on the map's parchment, and no two share a spot
  const seen = new Set<string>();
  for (const land of Object.keys(LOST_OVER) as (keyof typeof REGION_ON_MAP)[]) {
    assert.ok(REGION_ON_MAP[land], land);
    const [x, y] = regionAt(land);
    assert.ok(x >= MAP.x && x <= MAP.x + MAP.w && y >= MAP.y && y <= MAP.y + MAP.h, `${land} on the map`);
    const k = `${Math.round(x)},${Math.round(y)}`;
    assert.ok(!seen.has(k), land);
    seen.add(k);
  }
  for (const kind of ALL_HEROES) {
    assert.deepEqual(heroRegion(kind), regionAt(HERO_LETTERS[kind].land));
    // (its token and its far figure are its class's, by its place in the painted strips)
    assert.equal(RAVEN_CLASSES[ravenClassAt(kind)], classOf(kind), kind);
  }
  assert.deepEqual(lettersOpen(0, 10, false), ['ignored']);
  assert.deepEqual(lettersOpen(3, 10, false), ['ignored', 'read']);
  assert.deepEqual(lettersOpen(5, 10, false), ['ignored', 'read', 'considering']);
  assert.deepEqual(lettersOpen(0, 10, true), [...LETTER_STAGES]);
  // the walk-in reads the statues' old key, so an old save's reveals are not played again
  assert.equal(ARRIVALS_KEY, FIELD_KEY);
  assert.equal(ARRIVALS_KEY, 'legends.heroStatues');
});
