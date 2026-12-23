// FIX-SOUND (docs/notes/fix-sound.md): the faults found hunting the page's sound as a player meets it.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { startBattle, type BattleEvent } from '../src/sim/battle';
import { CUES, Mixer, cuesFor, type Cue } from '../src/render/soundRules';
import { SHADOW_FILMS } from '../src/eidolonShadowRules';
import { CUE_SAMPLES, LOADED_FILES, SAMPLE_FILES, UNCALLED } from '../src/render/cueSamples';
import { FILM_LUFS, FILM_TARGET_LUFS, filmGain } from '../src/filmGainRules';
import { FakeContext, installFakeAudio } from './audioFake';

const mid = () => 0.5;

test('a sound still to come does not hold back its fellows now: a meteor falling, other explosions are heard', () => {
  const m = new Mixer(14, mid);
  assert.ok(m.request('fireBoom', 1000 + 1200), 'the boom of the landing, asked for as it starts to fall');
  assert.ok(m.request('fireBoom', 1010), 'an explosion now');
  assert.equal(m.request('fireBoom', 1050), null, 'but not two at once');
  assert.equal(m.request('fireBoom', 2190), null, 'nor one right before the landing');
  assert.ok(m.request('fireBoom', 1500));
});

test('a delayed sound neither empties the mix nor fills it before it starts', () => {
  const m = new Mixer(14, mid);
  m.request('ultimate', 1000);
  const ringing = m.load(1001);
  assert.equal(ringing, CUES.ultimate.weight);
  m.request('fireBoom', 1000 + 1500);
  assert.equal(m.load(1002), ringing, 'what rings now still rings, and the boom is not here yet');
  assert.equal(m.load(2501), CUES.fireBoom.weight, 'the ultimate is over by the time it lands');
});

test('a boss\'s weakness struck and the king\'s Decree are heard', () => {
  const b = startBattle(1, 'orcs', {});
  assert.deepEqual(cuesFor(b, { kind: 'weakness', by: 1, def: 'x' } as BattleEvent).map((c) => c.cue), ['weakPoint']);
  assert.deepEqual(cuesFor(b, { kind: 'decree', id: 'redSky', look: 'starfall' } as BattleEvent).map((c) => c.cue), ['greatHorn']);
  assert.ok(CUES.weakPoint.gap >= 2000, 'a weakness struck blow after blow rings now and then');
});

/** Every source file's text but the tables that only name the cues. */
function sources(dir = 'src'): string {
  let out = '';
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) out += e.name === 'art' ? '' : sources(p);
    else if (p.endsWith('.ts') && !/audioProcessors|audioMix|cueSample|soundRules/.test(p)) out += readFileSync(p, 'utf8');
  }
  return out;
}

test('the recordings loaded are those a cue in use can play: none of a cue nothing calls, all of every other', () => {
  const rules = readFileSync('src/render/soundRules.ts', 'utf8');
  const all = sources() + rules.slice(rules.indexOf('events to sounds'));
  for (const c of UNCALLED) {
    const asked = new RegExp(`(cue: |play\\(|playSfx\\(|sound: |Sound: |sting: )'${c}'`);
    // (the films' own cues are a table of [when, cue]: EIDOLON-CALLS)
    for (const f of Object.values(SHADOW_FILMS)) for (const k of [f.full, f.short]) assert.ok(!k.cues.some((q) => q[1] === c), `${c} is called by ${k.file}: take it off UNCALLED`);
    assert.doesNotMatch(all, asked, `${c} is called: take it off UNCALLED`);
  }
  for (const [c, takes] of Object.entries(CUE_SAMPLES) as unknown as [Cue, readonly { file: string }[]][])
    for (const t of takes) assert.equal(LOADED_FILES.includes(t.file), !UNCALLED.has(c), t.file);
  assert.ok(LOADED_FILES.length < SAMPLE_FILES.length);
});

const loop = (ctx: FakeContext) => ({ pad: ctx.createBuffer(1, 800), bass: null, lead: null, drums: null }) as never;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('the game put away while the fanfare rings: the music under it waits for the fanfare, not for the clock on the wall', async () => {
  const undo = installFakeAudio();
  const { MusicPlayer } = await import('../src/render/audioProcessors');
  try {
    const ctx = new FakeContext();
    const music = new MusicPlayer(ctx as unknown as AudioContext, async () => loop(ctx), async () => ({ duration: 1 }) as unknown as AudioBuffer);
    music.setTrack('battle');
    await wait(10);
    music.sting('victory');
    music.setTrack('triumph');
    await wait(100);
    await ctx.suspend();
    await wait(2000);
    assert.deepEqual(music.sounding, [], 'nothing comes in while the sound stands still');
    await ctx.resume();
    await wait(300);
    assert.deepEqual(music.sounding, [], 'nor as it comes back, the fanfare still ringing');
    await wait(1500);
    assert.deepEqual(music.sounding, ['triumph'], 'then the triumph');
    music.destroy();
  } finally {
    undo();
  }
});

test('the Music slider to 0 and back leaves the battle\'s music at its own level', async () => {
  const undo = installFakeAudio();
  const { MusicPlayer } = await import('../src/render/audioProcessors');
  try {
    const ctx = new FakeContext();
    const music = new MusicPlayer(ctx as unknown as AudioContext, async () => loop(ctx));
    music.setTrack('battle', 0.84);
    await wait(10);
    music.setEnabled(false);
    music.setEnabled(true);
    await wait(10);
    assert.equal(music.level, 0.84);
    assert.deepEqual(music.sounding, ['battle']);
    music.destroy();
  } finally {
    undo();
  }
});

test('with the music at 0 no bed is made, and one comes back with it', async () => {
  const undo = installFakeAudio();
  const { AmbientBeds } = await import('../src/render/audioBeds');
  try {
    const beds = new AmbientBeds(new FakeContext() as unknown as AudioContext, mid);
    beds.setEnabled(false);
    beds.setScene('camp');
    assert.equal(beds.bed, null);
    beds.setEnabled(true);
    assert.equal(beds.bed, 'camp');
    beds.setEnabled(false);
    assert.equal(beds.bed, null);
    beds.destroy();
  } finally {
    undo();
  }
});

test('the page: taps start the sound before the guards that swallow them, a boss\'s track is the battle\'s, one ending has one sound', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  assert.ok(main.indexOf('\nlistenForTaps();') > 0 && main.indexOf('\nlistenForTaps();') < main.indexOf('\ninstallPopupGuard();'));
  assert.ok(main.indexOf('\nsetup();') < main.indexOf('\nnew Game()'), 'the sound is ready before the title, the king\'s pick and the first heroes');
  assert.doesNotMatch(main, /setMusic\(/, 'no track is put on the player past the rules');
  const sound = readFileSync('src/render/sound.ts', 'utf8');
  assert.match(sound, /if \(e\.kind === 'end'\) continue;/);
});

test('the quiet moments have their sounds, and a finger on a painted map ticks at half a button\'s level', () => {
  const has: [string, RegExp][] = [
    ['kingMoment', /playAll\(\[\{ cue: 'levelUp'/],
    ['kingView', /spent\(rankUp\(/],
    ['roadBoonsView', /play\('runeMerge'\)/],
    ['roadView', /play\('setChime3'\)/],
    ['hallView', /claimSet\(m, s\.trait\)\) \{\s*play\('coinClaim'\)/],
    ['revealCard', /play\('setChime2'\)/],
    ['main', /if \(woke\.length && [^\n]*'shieldHum'/],
    ['main', /items\.some\(\(i\) => i\.lines\.length\)\) play\('sparkle'\)/],
    ['kingPick', /cue: 'greatHorn', gain: 0\.5/],
    ['warTableView', /if \(hit\) mapTick\(\)/],
    ['keepMapView', /mapTick\(\)/],
    ['heroField', /mapTick\(\)/],
    ['roadMapView', /if \(hit\) mapTick\(\)/],
  ];
  for (const [f, what] of has) assert.match(readFileSync(`src/${f}.ts`, 'utf8'), what, f);
  assert.match(readFileSync('src/render/sound.ts', 'utf8'), /mapTick = \(\): void => cue\('tap', 1, 0\.5,/);
});

test('every film has its loudness measured, and none plays louder than the game\'s music', () => {
  const films = ['src/films', 'src/films/ending'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.mp4')).map((f) => f.slice(0, -4)));
  assert.ok(films.length > 40);
  for (const f of films) assert.ok(typeof FILM_LUFS[f] === 'number', `${f}: run node tools/fix-sound/films.mjs`);
  for (const f of films) {
    const g = filmGain(f);
    assert.ok(g > 0.3 && g <= 1, f);
    assert.ok(FILM_LUFS[f] + 20 * Math.log10(g) <= FILM_TARGET_LUFS + 0.01, f);
  }
  // (the player reads it, by the name of the film that plays, before the film is given its file)
  assert.match(readFileSync('src/eidolonFilm.ts', 'utf8'), /video\.volume = level \* filmGain\(host\.dataset\.film \?\? film\.name\);\n\s+video\.src = blobUrl;/);
});
