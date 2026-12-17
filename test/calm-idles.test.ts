// CALM-IDLES (docs/notes/calm-idles.md): every hero idle the game plays keeps its weapon hand and its anchor steady, or is on the calmed
// list and plays only its steady frames, breathing in code; one idle tempo for the cast, wherever the idle plays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { BREATH_AMP, BREATH_MS, IDLE_MS, breath, calmed, idleFrameAt, phaseOf, steadyFrames } from '../src/render/calmIdleRules';
import { CALM_IDLE } from '../src/render/calmIdleData';
import units from '../src/art/units/sheets.json';
import awakened from '../src/art/awakened/manifest.json';

type Layout = { rows: string[]; counts: Record<string, number> };
type Entry = { md5: string; frames: number; weapon: boolean; motion: boolean; keep: number[]; clean: number[] };
const RECORD = JSON.parse(readFileSync('tools/calm-idles/record.json', 'utf8')) as Record<string, Entry>;
const LAYOUTS = { ...(units as unknown as Record<string, Layout>), ...(awakened.layouts as unknown as Record<string, Layout>) };
const HERO = /^(hero_|awakened_|mythic_|guest_)/;
const fileOf = (sheet: string) => (existsSync(`src/art/units/${sheet}.png`) ? `src/art/units/${sheet}.png` : `src/art/awakened/${sheet}.png`);

test('the audit has measured every hero idle the game can play, as the art stands now (new art asks for the audit again)', () => {
  const heroes = Object.keys(LAYOUTS).filter((s) => HERO.test(s) && LAYOUTS[s].rows.includes('idle') && existsSync(fileOf(s)));
  assert.ok(heroes.length > 250, `${heroes.length} hero idles`);
  for (const s of heroes) {
    const r = RECORD[s];
    // (a byte-for-byte twin is measured once, under the name the audit met first)
    const twin = !r && Object.entries(RECORD).find(([, e]) => e.md5 === createHash('md5').update(readFileSync(fileOf(s))).digest('hex'));
    assert.ok(r || twin, `${s} measured (python3 tools/calm-idles/audit.py)`);
    if (!r) continue;
    assert.equal(createHash('md5').update(readFileSync(fileOf(s))).digest('hex'), r.md5, `${s} measured as it stands: run python3 tools/calm-idles/audit.py`);
    assert.equal(r.frames, LAYOUTS[s].counts.idle, s);
  }
});

test('every idle whose weapon or pose does not hold steady is on the calmed list, and plays only frames that do', () => {
  let n = 0;
  for (const [s, r] of Object.entries(RECORD)) {
    const restless = r.weapon || r.motion;
    if (!restless) continue;
    n++;
    assert.ok(calmed(s), `${s} is calmed`);
    const frames = steadyFrames(s, r.frames);
    assert.deepEqual([...frames], r.keep, s);
    // (the usual pose, the sheet's first frame, is always kept; every kept frame holds the weapon hand and the feet)
    assert.equal(frames[0], 0, s);
    for (const f of frames) assert.ok(r.clean.includes(f), `${s} frame ${f + 1} is steady`);
    // (and whatever the clock, only those are drawn)
    for (let ms = 0; ms < 20 * IDLE_MS; ms += 37) assert.ok(frames.includes(idleFrameAt(s, r.frames, ms, 'k', false)), s);
  }
  // (the list is exactly the idles the audit flags, one for one: as painted calm idles land (ART-WIRE heroes) it shrinks towards none)
  assert.equal(n, Object.keys(CALM_IDLE).length, `${n} restless, ${Object.keys(CALM_IDLE).length} calmed`);
  // (the two the owner named, Kian the Mercenary and Itzel the Beastmaster, now stand in painted calm idles (ART-WIRE heroes): steady by
  //  the audit, off the list, every frame played)
  for (const s of ['hero_res_mercenary', 'hero_res_beastmaster']) {
    assert.ok(!calmed(s), s);
    assert.ok(!RECORD[s].weapon && !RECORD[s].motion, s);
    assert.equal(steadyFrames(s, 4).length, 4, s);
  }
  // (nothing on the list the audit did not flag)
  for (const s of Object.keys(CALM_IDLE)) assert.ok(RECORD[s], `${s} measured`);
});

test('one idle tempo for the cast; a hero out of step with the next; motion reduced holds the first steady frame', () => {
  const plain = 'hero_res_paladin';
  assert.ok(!calmed(plain));
  const seen = new Set(Array.from({ length: 12 }, (_, i) => idleFrameAt(plain, 4, i * IDLE_MS, 'a', false)));
  assert.equal(seen.size, 4, 'every frame of a steady idle, one each IDLE_MS');
  assert.equal(idleFrameAt(plain, 4, 0, 'a', false), idleFrameAt(plain, 4, IDLE_MS * 4, 'a', false), 'its loop is four steps');
  assert.ok(['b', 'c', 'd', 'e', 'f'].some((k) => idleFrameAt(plain, 4, 0, k, false) !== idleFrameAt(plain, 4, 0, 'a', false)), 'out of step');
  for (const ms of [0, 999, 123456]) {
    assert.equal(idleFrameAt(plain, 4, ms, 'a', true), 0);
    assert.equal(idleFrameAt('hero_res_kunoichi', 4, ms, 'a', true), steadyFrames('hero_res_kunoichi', 4)[0]);
  }
});

test('a calmed hero breathes about its feet, gently and slowly, each at its own phase; a steady one and reduced motion do not', () => {
  // (ART-WIRE-6b: Ayame's and Edmund's painted idles landed, the last two on the list, so none is calmed now; a sheet put on the list for
  //  this test stands in for the next restless idle the audit flags)
  assert.equal(calmed('hero_res_kunoichi'), false);
  assert.equal(calmed('hero_res_tyrant'), false);
  const s = 'test_restless_sheet';
  const list = CALM_IDLE as Record<string, readonly number[]>;
  list[s] = [0];
  try {
    assert.ok(calmed(s), s);
    let lo = 2, hi = 0;
    for (let ms = 0; ms < BREATH_MS; ms += 50) {
      const b = breath(s, ms, 'kunoichi', false);
      lo = Math.min(lo, b.sy);
      hi = Math.max(hi, b.sy);
      // (taller as it narrows: the figure keeps its weight)
      assert.ok((b.sy - 1) * (b.sx - 1) <= 0);
    }
    assert.ok(hi - lo > BREATH_AMP && hi <= 1 + BREATH_AMP + 1e-9 && lo >= 1 - BREATH_AMP - 1e-9, `${lo}..${hi}`);
    assert.ok(BREATH_AMP >= 0.01 && BREATH_AMP <= 0.02 && BREATH_MS >= 3000 && BREATH_MS <= 4000, 'about 1–2%, about 3–4 s');
    assert.deepEqual(breath(s, 900, 'kunoichi', true), { sx: 1, sy: 1 });
  } finally {
    delete list[s];
  }
  // (a painted calm idle breathes in its own frames, not in code)
  assert.deepEqual(breath('hero_res_mercenary', 900, 'mercenary', false), { sx: 1, sy: 1 });
  assert.deepEqual(breath('hero_res_paladin', 900, 'paladin', false), { sx: 1, sy: 1 });
  assert.deepEqual(breath('hero_res_kunoichi', 900, 'kunoichi', false), { sx: 1, sy: 1 });
  const phases = new Set(['knight', 'cleric', 'wizard', 'archer', 'samurai', 'mercenary', 'beastmaster'].map((k) => phaseOf(k).toFixed(2)));
  assert.ok(phases.size >= 6, 'staggered');
});

test('every place a hero idle plays asks the same rules (the field, the board, the party line, the arrivals, the cards, the keep map)', () => {
  const uses: [string, RegExp[]][] = [
    ['src/heroField.ts', [/idleFrameAt\(hero\.sheet/, /breath\(hero\.sheet/]],
    ['src/render/unitView.ts', [/idleFrameAt\(this\.sheet/, /breath\(this\.sheet/, /steadyFrames\(this\.sheet/]],
    ['src/partyLine.ts', [/idleFrameAt\(sheet/, /breath\(sheet/]],
    ['src/render/revealSprite.ts', [/idleFrameAt\(sheet/, /breath\(sheet/]],
    ['src/render/sheets.ts', [/idleFrameAt\(sheet/, /breath\(sheet/]],
    // (the hall's altar show, where a pull's heroes idled, went with RAVENS 2b: a hero who answers arrives by `revealSprite.ts`)
    ['src/camp.ts', [/idleFrameAt\(a\.cut/]],
    ['src/keepMapView.ts', [/idleFrameAt\(w\.cut/]],
    ['src/rankUpView.ts', [/IDLE_MS/]],
    ['src/codexView.ts', [/IDLE_MS/]],
  ];
  for (const [file, res] of uses) for (const re of res) assert.match(readFileSync(file, 'utf8'), re, file);
  // (the rules are pure, and the data is the audit's)
  const rules = readFileSync('src/render/calmIdleRules.ts', 'utf8');
  assert.doesNotMatch(rules, /document\.|pixi|Math\.random|Date\.now|performance\.now/);
  assert.match(readFileSync('src/render/calmIdleData.ts', 'utf8'), /tools\/calm-idles\/audit\.py writes this/);
});
