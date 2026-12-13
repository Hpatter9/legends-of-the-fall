// MUSIC-REDO (docs/notes/music-redo.md; the owner: "I'm not feeling it", the score made again from licensed music): the new tracks replace
// the old ones by name as each lands (`musicRedo.ts`, `redoManifest.ts` written by `tools/music-redo/ingest.mjs`), and until one lands
// the old one plays. The plan covers every old track once, every candidate's licence is fit for a commercial game, and what lands is
// levelled as the old music is.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EPIC_MANIFEST } from '../src/render/epicManifest';
import { epicOf } from '../src/render/epicMusic';
import { PLAN, redoOf, type RedoEntry } from '../src/render/musicRedo';
import { REDO_MANIFEST } from '../src/render/redoManifest';

const OLD = Object.keys(EPIC_MANIFEST);

// (CALAMITY-GONE: its map's and its heralds' four tracks went with it, so the plan is 13 now; it was 17)
test('the plan: between 12 and 25 tracks, each old track replaced by exactly one new one', () => {
  assert.ok(PLAN.tracks.length >= 12 && PLAN.tracks.length <= 25, `${PLAN.tracks.length} tracks`);
  const ids = PLAN.tracks.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, 'no two tracks share a name');
  const covered = PLAN.tracks.flatMap((t) => t.replaces);
  assert.deepEqual([...covered].sort(), [...OLD].sort(), 'every old track is replaced once, and nothing else');
  for (const t of PLAN.tracks) {
    assert.match(t.id, /^[a-z0-9]+$/, `${t.id}: a plain file name`);
    // (a sting plays once; every other track loops, as the one it replaces did)
    for (const r of t.replaces) assert.equal(EPIC_MANIFEST[r as keyof typeof EPIC_MANIFEST].loop, t.loop, `${t.id} replaces ${r}: loop or once alike`);
    assert.ok(t.seconds >= (t.loop ? 60 : 6) && t.seconds <= 240, `${t.id}: a target of ${t.seconds} s`);
    assert.ok([1, 2, 3].includes(t.priority));
  }
});

test('each track has a mood brief to judge candidates by: its instruments, tempo, key and energy', () => {
  assert.ok(PLAN.sound.length > 20);
  for (const t of PLAN.tracks) {
    assert.ok(t.brief.length > 60 && t.brief.length < 400, `${t.id}: a short brief`);
    if (t.loop) assert.match(t.brief, /\d+ (to \d+ )?BPM/, `${t.id}: its tempo`);
    else assert.match(t.brief, /\d+ to \d+ seconds/, `${t.id}: its length`);
    assert.match(t.brief, /energy|seconds/, `${t.id}: its energy`);
  }
});

test('every candidate is human-composed music under a licence fit for a commercial game (CC0, CC-BY, OGA-BY; never NC, ND, SA or GPL)', () => {
  const { candidates } = JSON.parse(readFileSync('music-source/sources.json', 'utf8')) as { candidates: { id: string; track: string; title: string; composer: string; url: string; file: string; licence: string; licenceUrl: string; credit: string }[] };
  const ids = new Set(PLAN.tracks.map((t) => t.id));
  const seen = new Set<string>();
  for (const c of candidates) {
    assert.ok(ids.has(c.track), `${c.id}: a track of the plan`);
    assert.ok(!seen.has(c.id), `${c.id}: once`);
    seen.add(c.id);
    assert.ok(['CC0', 'CC-BY 3.0', 'CC-BY 4.0', 'OGA-BY 3.0'].includes(c.licence), `${c.id}: ${c.licence}`);
    assert.doesNotMatch(c.licence, /NC|ND|SA|GPL/);
    assert.match(c.licenceUrl, /^https:\/\//);
    assert.match(c.url, /^https:\/\/(opengameart\.org|incompetech\.com)\//);
    assert.ok(c.title && c.composer && c.file, `${c.id}: its title, composer and file`);
    // (a CC-BY or OGA-BY track's credit names its title, its composer and its licence)
    if (c.licence !== 'CC0') assert.ok(c.credit.includes(c.title) && c.credit.includes(c.composer) && c.credit.includes(c.licence), `${c.id}: its credit`);
  }
  for (const t of PLAN.tracks) {
    const cs = candidates.filter((c) => c.track === t.id) as { lead?: boolean }[];
    assert.ok(cs.length <= 3, `${t.id}: at most three candidates`);
    // (one to try first for each track that has any)
    if (cs.length) assert.equal(cs.filter((c) => c.lead).length, 1, `${t.id}: one lead`);
  }
});

test('docs/music-needed.md lists every track by its name, status, brief and candidates', () => {
  const doc = readFileSync('docs/music-needed.md', 'utf8');
  const { candidates } = JSON.parse(readFileSync('music-source/sources.json', 'utf8')) as { candidates: { id: string; track: string }[] };
  for (const t of PLAN.tracks) {
    assert.ok(doc.includes(`\`${t.id}\``), `${t.id} listed`);
    assert.ok(doc.includes(t.brief), `${t.id}: its brief`);
    const n = candidates.filter((c) => c.track === t.id).length;
    assert.ok(doc.includes(`| ${REDO_MANIFEST[t.id] ? 'Landed' : n ? `${n} candidates` : 'Gap'} |`), `${t.id}: its status`);
  }
  for (const c of candidates) assert.ok(doc.includes(`\`${c.id}\``), `${c.id} listed`);
  assert.doesNotMatch(doc, /Suno/);
});

test('until a track lands its old file plays; once it lands it plays for every old id it replaces', () => {
  // (as shipped: whatever has landed plays, the rest are the old files)
  for (const id of OLD) {
    const landed = redoOf(id);
    assert.equal(epicOf(id as Parameters<typeof epicOf>[0])?.file, landed ? landed.file : EPIC_MANIFEST[id as keyof typeof EPIC_MANIFEST].file, id);
  }
  // (a manifest with one track landed: it plays for both its old ids, `town` the camp's old name included; nothing else changes)
  const camp: RedoEntry = { file: 'redo/camp.opus', loop: true, seconds: 70, start: 12, bytes: 1, replaces: ['camp', 'tavern'], lufs: -18, tp: -1.5, phone: -21 };
  const m = { camp };
  assert.equal(redoOf('camp', m), camp);
  assert.equal(redoOf('tavern', m), camp);
  assert.equal(redoOf('town', m), camp);
  assert.equal(redoOf('battle', m), null);
  assert.equal(redoOf('victory', {}), null);
});

test('every track that has landed is levelled as the old music is (-18 LUFS, peaks under -1 dBTP) and loops inside its file', () => {
  for (const [id, e] of Object.entries(REDO_MANIFEST)) {
    assert.ok(Math.abs(e.lufs + 18) <= 1, `${id}: ${e.lufs} LUFS`);
    assert.ok(e.tp <= -1, `${id}: ${e.tp} dBTP`);
    assert.ok(Number.isFinite(e.phone), `${id}: its loudness on a phone`);
    assert.equal(e.file, `redo/${id}.opus`);
    const t = PLAN.tracks.find((x) => x.id === id);
    assert.ok(t, `${id}: a track of the plan`);
    assert.deepEqual(e.replaces, t!.replaces);
    if (e.loop) assert.ok(e.start >= 0 && e.seconds - e.start >= 20, `${id}: a loop of ${e.seconds - e.start} s`);
  }
});

test('the build serves the landed tracks and lists them for offline play', () => {
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /src\/audio\/redo/);
  assert.match(build, /AUDIO_FILES\.push\(`audio\/redo\/\$\{f\}`\)/);
});
