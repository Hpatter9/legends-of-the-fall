// BOSS-ENTRANCE (docs/notes/boss-entrance.md; the owner: "I'd like to have the bosses arrive in the final wave, the first time, with a bit
// more of a dramatic entrance. Like slowly walking out with their name up and a quote under them..."): who gets the full entrance and who
// the short one, the timeline's beats, the camera's keys, the walk, the shake, reduced motion, and every boss's epithet and quote.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ENTRANCE, asideAt, barsAt, beatAt, bossAlpha, braceAt, camAt, cardAt, darkAt, entranceKey, entranceMode, entryTile, faceTo, flexAt, hasMet,
  mayBegin, panMs, shakeAt, timeline, walkAt, withMet,
} from '../src/bossEntranceRules';
import { BOSS_WORD_IDS, bossWords } from '../src/bossWords';
import { BOSS_IDS, isBoss } from '../src/sim/foes';
import { UNITS } from '../src/sim/units';
import { CAL_BOSSES } from '../src/sim/calamityBosses';
import { ELITES } from '../src/sim/elites';
import { TRIALS } from '../src/sim/eidolonTrials';
import { ARMIES } from '../src/sim/armies';
import { dailyBoss } from '../src/sim/daily';
import { parseSettings } from '../src/settings';

test('the first meeting is full, later ones short; the setting can make every one short, or none', () => {
  assert.equal(entranceMode('full', false), 'full');
  assert.equal(entranceMode('full', true), 'short');
  assert.equal(entranceMode(undefined, false), 'full');
  assert.equal(entranceMode('short', false), 'short');
  assert.equal(entranceMode('off', false), 'none');
  assert.equal(entranceMode('off', true), 'none');
  // (an army's story film has just introduced it: the short version follows, never the walk again)
  assert.equal(entranceMode('full', false, true), 'short');
});

test('who has been met: keyed by boss id, an old save has met none, kept once', () => {
  assert.equal(entranceKey({ def: 'lichKing' }), 'lichKing');
  assert.equal(entranceKey({ def: 'orcWarlord', quest: 'q1' }), 'quest:q1');
  assert.equal(entranceKey({ def: 'eliteGorrak', elite: 'gorrak' }), 'elite:gorrak');
  assert.equal(entranceKey({ def: 'orcWarlord', nemesis: 42 }), 'nem:42');
  assert.equal(hasMet(undefined, 'lichKing'), false);
  const once = withMet(undefined, 'lichKing');
  assert.deepEqual(once, ['lichKing']);
  assert.deepEqual(withMet(once, 'lichKing'), ['lichKing']);
  assert.ok(hasMet(once, 'lichKing'));
});

test('the setting defaults to Full, and keeps Short and Off', () => {
  assert.equal(parseSettings(null).bossEntrance, 'full');
  assert.equal(parseSettings(JSON.stringify({ bossEntrance: 'off' })).bossEntrance, 'off');
  assert.equal(parseSettings(JSON.stringify({ bossEntrance: 'short' })).bossEntrance, 'short');
  assert.equal(parseSettings(JSON.stringify({ bossEntrance: 'loud' })).bossEntrance, 'full');
});

test('the full entrance runs bars, pan, walk, flex, card, out: about six to eight seconds', () => {
  const tl = timeline('full', 900);
  assert.ok(tl.end >= 6000 && tl.end <= 8000, `${tl.end} ms`);
  const beats = [0, tl.panAt, tl.walkAt, tl.flexAt, tl.flexAt + ENTRANCE.FLEX_MS, tl.outAt, tl.end].map((t) => beatAt(tl, t));
  assert.deepEqual(beats, ['bars', 'pan', 'walk', 'flex', 'card', 'out', 'done']);
  // (the impact lands inside the flex, and the card with it)
  assert.ok(tl.impact > tl.flexAt && tl.impact < tl.flexAt + ENTRANCE.FLEX_MS);
  assert.equal(cardAt(tl, tl.impact - 1), 'off');
  assert.equal(cardAt(tl, tl.impact), 'in');
  assert.equal(cardAt(tl, tl.outAt), 'out');
  assert.ok(tl.end < ENTRANCE.LIMIT_MS, 'within the freeze-fix deadline');
});

test('the short version: the card and the shake only, about a second and a half, no bars, no walk', () => {
  const tl = timeline('short');
  assert.ok(tl.end >= 1200 && tl.end <= 1800);
  assert.equal(barsAt(tl, 500), 0);
  assert.equal(walkAt(tl, 0, false), 1);
  assert.equal(bossAlpha(tl, 0, false), 1);
  assert.equal(flexAt(tl, 100), null);
  assert.equal(shakeAt(tl, tl.impact, false, 0), ENTRANCE.SHAKE);
  assert.equal(cardAt(tl, tl.impact + 10), 'in');
});

test('the pan takes the way\'s length, within limits', () => {
  const room = { w: 393, h: 600, base: 1, lo: 0.6, hi: 2.4 };
  assert.equal(panMs({ x: 0, y: 0 }, { x: 0, y: 5 }, room), ENTRANCE.PAN_MIN);
  assert.equal(panMs({ x: 0, y: 0 }, { x: 0, y: 5000 }, room), ENTRANCE.PAN_MAX);
});

test('the walk: hidden before it, out of the rim onto its tile, steady and then easing to a stop', () => {
  const tl = timeline('full', 800);
  assert.equal(bossAlpha(tl, tl.walkAt - 1, false), 0);
  assert.equal(walkAt(tl, tl.walkAt, false), 0);
  assert.equal(walkAt(tl, tl.flexAt, false), 1);
  const ks = Array.from({ length: 31 }, (_, i) => walkAt(tl, tl.walkAt + (ENTRANCE.WALK_MS * i) / 30, false));
  for (let i = 1; i < ks.length; i++) assert.ok(ks[i] >= ks[i - 1] - 1e-12, 'never steps back');
  // (the last steps are slower than the first)
  assert.ok(ks[30] - ks[29] < ks[1] - ks[0]);
  // (it comes out beyond the far edge, on its own column)
  assert.deepEqual(entryTile(3, 1), { u: 3, v: -ENTRANCE.ENTRY_TILES });
});

test('the camera: on the party, panning to the far edge, following the boss, held on it', () => {
  const party = { x: 0, y: 300 };
  const entry = { x: 40, y: -60 };
  const tile = { x: 20, y: 40 };
  const tl = timeline('full', 1000);
  const o = { party, entry, tile, reduced: false, startZoom: 1 };
  assert.deepEqual(camAt(tl, 0, o), { ...party, zoom: 1 });
  const mid = camAt(tl, tl.panAt + 500, o);
  assert.ok(mid.y < party.y && mid.y > entry.y, 'between the party and the edge');
  assert.deepEqual(camAt(tl, tl.walkAt, o), { ...entry, zoom: ENTRANCE.BOSS_ZOOM });
  const half = tl.walkAt + ENTRANCE.WALK_MS / 2;
  const c = camAt(tl, half, o);
  const k = walkAt(tl, half, false);
  assert.ok(Math.abs(c.x - (entry.x + (tile.x - entry.x) * k)) < 1e-9 && Math.abs(c.y - (entry.y + (tile.y - entry.y) * k)) < 1e-9, 'following the boss');
  assert.deepEqual(camAt(tl, tl.outAt, o), { ...tile, zoom: ENTRANCE.BOSS_ZOOM });
  // (reduced motion cuts: the party, then the boss)
  const r = { ...o, reduced: true };
  assert.deepEqual(camAt(tl, tl.panAt + 500, r), { ...party, zoom: 1 });
  assert.deepEqual(camAt(tl, tl.walkAt, r), { ...tile, zoom: ENTRANCE.BOSS_ZOOM });
});

test('reduced motion: no walk (a fade on its tile), no shake', () => {
  const tl = timeline('full', 800);
  assert.equal(walkAt(tl, tl.walkAt, true), 1);
  assert.equal(bossAlpha(tl, tl.walkAt, true), 0);
  assert.equal(bossAlpha(tl, tl.walkAt + 600, true), 1);
  assert.equal(shakeAt(tl, tl.impact, true, tl.impact - 16), 0);
});

test('the shake, once, at the impact; the land darkens and the heroes brace from it, lifting as the card goes', () => {
  const tl = timeline('full', 800);
  assert.equal(shakeAt(tl, tl.impact + 5, false, tl.impact - 11), ENTRANCE.SHAKE);
  assert.equal(shakeAt(tl, tl.impact + 30, false, tl.impact + 5), 0);
  assert.equal(darkAt(tl, tl.impact - 1), 0);
  assert.ok(Math.abs(darkAt(tl, tl.impact + 400) - ENTRANCE.DARK) < 1e-9);
  assert.equal(darkAt(tl, tl.end), 0);
  assert.equal(braceAt(tl, tl.impact - 1), 0);
  assert.equal(braceAt(tl, tl.impact + 300), 1);
  assert.equal(braceAt(tl, tl.end), 0);
  assert.equal(barsAt(tl, tl.end), 0);
  assert.equal(barsAt(tl, ENTRANCE.BARS_MS), 1);
});

test('the other foes step aside as it passes, away from it; those far off hold', () => {
  assert.ok(asideAt({ x: 10, y: 0 }, { x: 0, y: 0 }) > 0);
  assert.ok(asideAt({ x: -10, y: 0 }, { x: 0, y: 0 }) < 0);
  assert.equal(asideAt({ x: 100, y: 0 }, { x: 0, y: 0 }), 0);
  assert.equal(faceTo({ x: 0, y: 0 }, { x: 10, y: 0 }), 1);
  assert.equal(faceTo({ x: 0, y: 0 }, { x: -10, y: 0 }), -1);
  assert.equal(faceTo({ x: 0, y: 0 }, { x: 1, y: 30 }, 1), 1);
});

test('it begins only once the march has handed over and the screen is quiet', () => {
  assert.equal(mayBegin({ marching: true, quiet: true, held: false }), false);
  assert.equal(mayBegin({ marching: false, quiet: false, held: false }), false);
  assert.equal(mayBegin({ marching: false, quiet: true, held: true }), false);
  assert.equal(mayBegin({ marching: false, quiet: true, held: false }), true);
});

test('every boss has an epithet and a quote of 60 characters or fewer, in British spelling', () => {
  const all = new Set<string>([
    ...BOSS_IDS,
    ...CAL_BOSSES,
    ...ELITES.map((e) => e.def),
    ...TRIALS.map((t) => t.boss.id),
    // (the armies' boss waves, the Daily's boss of the day over a year, and the Weekly Trial's armies are among these)
    ...ARMIES.flatMap((a) => a.waves.filter((w) => w.boss).map((w) => w.foes[0])).filter((id) => isBoss(id)),
    ...Array.from({ length: 365 }, (_, d) => dailyBoss(Date.UTC(2026, 0, 1) + d * 86400000)),
  ]);
  for (const id of all) {
    const w = bossWords(id);
    assert.ok(w, `${id} has words`);
    assert.ok(w.epithet.length > 0 && w.quote.length > 0, id);
    assert.ok(w.quote.length <= 60, `${id}'s quote is ${w.quote.length} characters`);
    assert.ok(!/\b(color|honor|armor|center|realize|gray)\b/i.test(w.quote + w.epithet), `${id}: British spelling`);
    assert.ok(UNITS[id] || TRIALS.some((t) => t.boss.id === id), `${id} is a fighter`);
  }
  assert.ok(BOSS_WORD_IDS.length >= all.size);
});

test('a nemesis speaks with its own taunt, not a line of its own here', () => {
  const page = readFileSync('src/main.ts', 'utf8');
  assert.ok(/takeTaunt\(/.test(page), 'the entrance takes the nemesis\'s own queued taunt');
});

test('the landing blow starts at the crash\'s burst, past the solid dust dome of its first frames', () => {
  assert.equal(ENTRANCE.IMPACT_FROM, 2);
  const fx = readFileSync('src/render/fx.ts', 'utf8');
  const body = fx.slice(fx.indexOf('  bossImpact('), fx.indexOf('  bossImpact(') + 1600);
  assert.ok(body.includes('frames.slice(this.reduced ? c.hold : ENTRANCE.IMPACT_FROM)'));
  // (never the painted packs' wave, drawn solid: it read as an object)
  assert.ok(!/packKey\('earth', 'wave'\)/.test(body));
});
