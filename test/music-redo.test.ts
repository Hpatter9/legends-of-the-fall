// MUSIC-REDO (docs/notes/music-redo.md; the owner: "I'm not feeling it", the score to be made again in Suno): the new tracks replace
// the old ones by name as each lands (`musicRedo.ts`, `redoManifest.ts` written by `tools/music-redo/ingest.mjs`), and until one lands
// the old one plays. The plan covers every old track once, its prompts fit Suno, and what lands is levelled as the old music is.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EPIC_MANIFEST } from '../src/render/epicManifest';
import { epicOf } from '../src/render/epicMusic';
import { PLAN, redoOf, styleOf, type RedoEntry } from '../src/render/musicRedo';
import { REDO_MANIFEST } from '../src/render/redoManifest';

const OLD = Object.keys(EPIC_MANIFEST);

test('the plan: between 15 and 25 tracks, each old track replaced by exactly one new one', () => {
  assert.ok(PLAN.tracks.length >= 15 && PLAN.tracks.length <= 25, `${PLAN.tracks.length} tracks`);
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

test('each prompt fits Suno\'s style box, shares the score\'s sound and motif, names its tempo, and a loop asks for no fade-out', () => {
  for (const t of PLAN.tracks) {
    const s = styleOf(t);
    assert.ok(s.length <= 1000, `${t.id}: ${s.length} characters`);
    assert.ok(s.includes(PLAN.common) && s.toLowerCase().includes(PLAN.motif.toLowerCase()), `${t.id}: the shared sound and motif`);
    assert.match(s, /\d+ BPM/, `${t.id}: its tempo`);
    assert.match(s, /\b(minor|major|Dorian|Phrygian)\b/, `${t.id}: its key or mode`);
    assert.match(s, /\binstrumental\b/i, `${t.id}: instrumental`);
    if (t.loop) assert.match(s, /no fade out/, `${t.id}: no fade-out, so it loops`);
  }
  assert.match(PLAN.exclude, /lyrics/);
});

test('docs/music-needed.md lists every track by its file name and status, with its prompt', () => {
  const doc = readFileSync('docs/music-needed.md', 'utf8');
  for (const t of PLAN.tracks) {
    assert.ok(doc.includes(`\`${t.id}.wav\``), `${t.id}.wav listed`);
    assert.ok(doc.includes(styleOf(t)), `${t.id}: its prompt in full`);
    assert.ok(doc.includes(`| ${REDO_MANIFEST[t.id] ? 'Landed' : 'Needed'} |`), `${t.id}: its status`);
  }
  assert.match(doc, /music-source\/<file name>/);
  assert.match(doc, /Music: <name>/);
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
