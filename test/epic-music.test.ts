import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { EPIC_MANIFEST } from '../src/render/epicManifest';
import { redoOf } from '../src/render/musicRedo';
import { EPIC_INFO, type Baked } from '../src/render/musicBake';
import { SCORES, SCENE_TRACKS } from '../src/render/musicScore';
import { OPEN_HZ } from '../src/render/audioRules';
import { LOOP_START, STING_IDS, SYNTH_OF, TRACK_OF_PLACE, epicOf, loopWindow, placeOf, type MusicId } from '../src/render/epicMusic';
import { FakeContext, installFakeAudio } from './audioFake';

const LOOPS = ['camp', 'deploy', 'battle', 'boss', 'tavern', ...SCENE_TRACKS] as const;

test('every track has a file, the files are on disk, loops run a sensible length and the whole is small enough to download', () => {
  for (const id of LOOPS) {
    const e = EPIC_MANIFEST[id];
    assert.ok(e, `${id} has a manifest entry`);
    assert.ok(e.loop && e.seconds >= 40 && e.seconds <= 120, `${id} loops ${e.seconds} s`);
    assert.equal(statSync(`src/audio/${e.file}`).size, e.bytes, `${id}'s file is the one the manifest measured`);
  }
  for (const id of STING_IDS) assert.ok(!EPIC_MANIFEST[id].loop && EPIC_MANIFEST[id].seconds < 20, `${id} is a short sting`);
  // (a file in the folder the manifest does not know would never be cached for offline play; one it names but is missing would break it)
  const files = readdirSync('src/audio').filter((f) => f.endsWith('.opus')).sort();
  assert.deepEqual(files, Object.values(EPIC_MANIFEST).map((e) => e.file).sort());
  const total = Object.values(EPIC_MANIFEST).reduce((n, e) => n + e.bytes, 0);
  // (one battle track and one boss track: about 4.9 MB, docs/notes/battle-music-2.md; it was 7.7 MB with the armies' own)
  assert.ok(total < 5.5 * 1024 * 1024, `${(total / 1048576).toFixed(2)} MB of audio`);
  // (the build copies every file in the folder and lists each in the service worker's FILES)
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /AUDIO_FILES\.map/);
});

test('every track the player can be asked for has a file or a synth fallback, and `town` is the camp', () => {
  for (const id of Object.keys(SYNTH_OF) as MusicId[]) {
    assert.ok(id in SCORES || id in EPIC_MANIFEST, id);
    assert.ok(SYNTH_OF[id] in SCORES, `${id} falls back to a score`);
  }
  // (MUSIC-REDO: a track of the new score plays in place of the old file it replaces once it has landed, else the old file)
  assert.equal(epicOf('town'), redoOf('camp') ?? EPIC_MANIFEST.camp);
  assert.equal(epicOf('boss'), redoOf('boss') ?? EPIC_MANIFEST.boss);
  // (the armies' own battle tracks and the Calamity's are gone, files and all: docs/notes/battle-music-2.md; CALAMITY-GONE took its map's,
  // the old tower map's and its heralds'; its first herald's became the villains' own, `villain`)
  for (const gone of ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems', 'calbattle', 'calmap', 'tower', 'gorvak', 'herald2', 'herald3', 'herald4', 'herald5', 'herald6']) {
    assert.ok(!(gone in EPIC_MANIFEST) && !(gone in SYNTH_OF), gone);
  }
});

test('the place chooses the track (a battle\'s own is chosen in battleMusic.ts: test/battle-music.test.ts)', () => {
  assert.equal(placeOf(null), 'camp');
  for (const s of ['camp', 'hall', 'castle', 'spells', 'armies', 'tavern'] as const) assert.equal(placeOf(s), 'camp');
  assert.equal(placeOf('field'), 'deploy');
  assert.equal(placeOf('tower2'), 'deploy', 'any other scene of the board is a deployment');
  assert.equal(TRACK_OF_PLACE.camp, 'camp');
});

/** A baked track as an epic file would give it: one stem with its loop window. */
function epicBaked(ctx: FakeContext): Baked {
  const buf = ctx.createBuffer(2, 100) as unknown as AudioBuffer;
  const b: Baked = { pad: buf, bass: null, lead: null, drums: null };
  EPIC_INFO.set(b, { loop: [LOOP_START, LOOP_START + 90] });
  return b;
}

test('an epic track loops its window, and takes no colour from the tower act', async () => {
  const undo = installFakeAudio();
  const { MusicPlayer } = await import('../src/render/audioProcessors');
  try {
    const ctx = new FakeContext();
    const music = new MusicPlayer(ctx as unknown as AudioContext, async () => epicBaked(ctx));
    const cutoff = () => (music.params.cutoff.audioParam as unknown as { target?: number }).target;
    const before = FakeContext.made.length;
    music.setTrack('battle');
    await new Promise((r) => setTimeout(r, 10));
    const sources = FakeContext.made.slice(before).filter((n) => n.loop);
    assert.equal(sources.length, 1, 'the file is one stem');
    const src = sources[0] as unknown as { loopStart: number; loopEnd: number; started: boolean };
    assert.ok(src.started);
    assert.equal(src.loopStart, LOOP_START);
    assert.equal(src.loopEnd, LOOP_START + 90);
    // (open, and no tower act's ceiling or drone)
    assert.equal(cutoff(), OPEN_HZ);
    const nodes = FakeContext.made.length;
    music.setAct(1);
    assert.equal(cutoff(), OPEN_HZ, 'the act does not close the filter');
    assert.equal(FakeContext.made.length, nodes, 'and starts no drone');
    // (the play-rate stays put too: a pitch change would only detune a rendered track)
    assert.equal((sources[0] as unknown as { playbackRate: { target?: number } }).playbackRate.target, 1);
    music.destroy();
  } finally {
    undo();
  }
});

test('a sting holds the music back, lets it return, and a new fight cuts it short', async () => {
  const undo = installFakeAudio();
  const { MusicPlayer } = await import('../src/render/audioProcessors');
  try {
    const ctx = new FakeContext();
    const sting = { duration: 1 } as unknown as AudioBuffer;
    const music = new MusicPlayer(ctx as unknown as AudioContext, async () => epicBaked(ctx), async () => sting);
    const loops = () => FakeContext.made.filter((n) => n.loop && n.started);
    music.setTrack('battle');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(loops().length, 1);
    music.sting('victory');
    await new Promise((r) => setTimeout(r, 10));
    const played = FakeContext.made.filter((n) => n.started && !n.loop && n.buffer === sting);
    assert.equal(played.length, 1, 'the sting plays once');
    // (the music is asked for while the sting rings: it waits)
    music.setTrack('deploy');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(music.current, 'deploy');
    assert.equal(loops().length, 1, 'no new loop yet');
    await new Promise((r) => setTimeout(r, 1700));
    assert.equal(loops().length, 2, 'after the sting the deployment music starts');
    // a fight begins during a second sting: it stops, and the music is let back at once
    music.sting('defeat');
    await new Promise((r) => setTimeout(r, 10));
    music.setTrack('battle');
    await new Promise((r) => setTimeout(r, 10));
    const n = loops().length;
    music.stopSting();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(loops().length, n + 1, 'the battle track comes in without waiting out the sting');
    music.destroy();
  } finally {
    undo();
  }
});

test('a battle track built on the theme plays its intro once, then loops from the intro\'s end', async () => {
  const undo = installFakeAudio();
  const { MusicPlayer } = await import('../src/render/audioProcessors');
  try {
    const ctx = new FakeContext();
    const buf = ctx.createBuffer(2, 100) as unknown as AudioBuffer;
    const b: Baked = { pad: buf, bass: null, lead: null, drums: null };
    const w = loopWindow(EPIC_MANIFEST.battle);
    EPIC_INFO.set(b, w);
    const music = new MusicPlayer(ctx as unknown as AudioContext, async () => b);
    const before = FakeContext.made.length;
    music.setTrack('battle');
    await new Promise((r) => setTimeout(r, 10));
    const sources = FakeContext.made.slice(before).filter((n) => n.loop);
    assert.equal(sources.length, 1);
    const src = sources[0] as unknown as { loopStart: number; loopEnd: number; started: boolean; startOffset: number };
    assert.ok(src.started);
    assert.equal(src.startOffset, LOOP_START, 'from the intro\'s first downbeat');
    assert.equal(src.loopStart, LOOP_START + EPIC_MANIFEST.battle.start, 'the loop from the intro\'s end');
    assert.equal(src.loopEnd, LOOP_START + EPIC_MANIFEST.battle.seconds);
    music.destroy();
  } finally {
    undo();
  }
});
test('every battle track on the theme has a four-bar intro, its loop a whole number of bars (40), so it joins on the beat', () => {
  for (const id of ['battle', 'boss'] as const) {
    const e = EPIC_MANIFEST[id];
    const bar = e.start / 4;
    assert.ok(e.start > 4 && e.start < 8, `${id}'s intro is ${e.start} s`);
    assert.ok(Math.abs(e.seconds / bar - 44) < 1e-3, `${id} is 44 bars`);
    const w = loopWindow(e);
    assert.ok(w.loop[1] - w.loop[0] >= 50 && w.loop[1] - w.loop[0] <= 90, `${id} loops ${(w.loop[1] - w.loop[0]).toFixed(1)} s`);
  }
  // (a track with no intro loops the whole of itself, from the start)
  assert.deepEqual(loopWindow(EPIC_MANIFEST.deploy), { from: LOOP_START, loop: [LOOP_START, LOOP_START + EPIC_MANIFEST.deploy.seconds] });
});
