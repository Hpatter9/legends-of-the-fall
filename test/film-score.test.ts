import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { FakeContext, FakeNode, installFakeAudio } from './audioFake';
import { DUCKS, FIGHT_DUCKS, OPEN_HZ, SCORE, duckOf } from '../src/render/audioRules';
import { FilmScore, SCORE_AGAIN, SCORE_DRIFT, scoreStep } from '../src/render/filmScore';
import { SHADOW_FILMS } from '../src/eidolonShadowRules';

const films = Object.values(SHADOW_FILMS).flatMap((f) => [f.full, f.short]);

test("each film a call plays has its music, and no music is without its film", () => {
  assert.deepEqual(readdirSync('src/audio/call').sort(), films.map((f) => `${f.file}.opus`).sort());
  // (small files: an Eidolon's two, its whole film's and its short one's, under 90 KB together on the average)
  assert.ok(films.reduce((n, f) => n + statSync(`src/audio/call/${f.file}.opus`).size, 0) < (films.length / 2) * 90 * 1024);
  // (kept for playing offline: the build lists each)
  assert.match(readFileSync('build.mjs', 'utf8'), /AUDIO_FILES\.push\(`audio\/call\/\$\{f\}`\)/);
  assert.ok(existsSync('tools/eidolon-shadow/score.py'));
});

test('the music keeps to the film: begun where the film is, taken up again only when it has drifted, and not for the last moment', () => {
  assert.equal(scoreStep(0, 9, null, 0), 'begin');
  assert.equal(scoreStep(3, 9, null, 0), 'begin', 'late, at the place the film has come to');
  assert.equal(scoreStep(8.8, 9, null, 0), 'leave');
  assert.equal(scoreStep(3, 9, 3 + SCORE_DRIFT * 0.9, 5), 'leave');
  assert.equal(scoreStep(3, 9, 3 + SCORE_DRIFT * 1.1, 5), 'begin');
  assert.equal(scoreStep(3, 9, 4, SCORE_AGAIN / 2), 'leave', 'never chopped');
});

test("the battle's track goes down under the film's music, and a fight's end lets it go", () => {
  assert.ok(duckOf(['eidolon', SCORE]).gain <= 0.1001);
  for (const r of Object.keys(DUCKS)) assert.ok(duckOf([SCORE]).gain < duckOf([r]).gain, `it gives way further than under ${r}`);
  assert.equal(duckOf([SCORE]).hz, OPEN_HZ, 'and is not muffled');
  assert.ok(FIGHT_DUCKS.includes(SCORE));
});

test('it waits for nothing: a file not in yet is joined late, one that fails is not heard, a skip ends it, and the battle is told once each way', async () => {
  const undo = installFakeAudio();
  try {
    const ac = new FakeContext();
    const out = new FakeNode();
    const told: boolean[] = [];
    const asked: string[] = [];
    let land: (b: AudioBuffer) => void = () => {};
    const s = new FilmScore((f) => (asked.push(f), f === 'gone' ? Promise.reject(new Error('404')) : new Promise((r) => (land = r))), (on) => told.push(on));
    const at = (file: string, t: number) => s.at(ac as unknown as BaseAudioContext, out as unknown as AudioNode, file, t);
    const playing = () => FakeContext.made.filter((n) => n.started && !n.stopped);
    void s.warm('askel');
    void s.warm('askel');
    assert.deepEqual(asked, ['askel'], 'asked for once');
    at('askel', 0);
    assert.equal(playing().length, 0);
    assert.deepEqual(told, []);
    land({ duration: 8.6 } as AudioBuffer);
    await new Promise((r) => setTimeout(r, 0));
    at('askel', 2.5);
    assert.equal(playing().length, 1);
    assert.equal(playing()[0].startOffset, 2.5);
    at('askel', 2.52);
    assert.equal(playing().length, 1);
    assert.deepEqual(told, [true]);
    s.stop();
    s.stop();
    assert.equal(playing().length, 0);
    assert.deepEqual(told, [true, false]);
    await s.warm('gone');
    at('gone', 0);
    assert.equal(playing().length, 0);
    await s.warm('gone');
    assert.deepEqual(asked, ['askel', 'gone', 'gone'], 'and asked for again another time');
  } finally {
    undo();
  }
});

test('in the call: started only with the picture on the screen, let go with the film and while the fight is held, never with the music off', () => {
  const call = readFileSync('src/eidolonCall.ts', 'utf8');
  assert.match(call, /if \(v\.style\.visibility === 'visible'\) scoreAt\(file, at\);/);
  assert.match(call, /private dropFilm\(p: Playing\): void \{\n\s*this\.hush\(p, false\);\n\s*scoreOff\(\);/);
  // (one place holds the film and its music: the fight paused, or Settings open over it)
  assert.match(call, /if \(paused\) this\.hold\(\);/);
  assert.match(call, /hold\(\): void \{\n\s*const p = this\.p;\n\s*if \(!p\?\.film\) return;\n\s*p\.film\.pause\(\);\n\s*scoreOff\(\);/);
  const sound = readFileSync('src/render/sound.ts', 'utf8');
  assert.match(sound, /muted \|\| settings\(\)\.music <= 0\) return score\.stop\(\);/);
  assert.match(sound, /setLevel\('score', MUSIC_LEVEL \* musicLevel\(\)\)/);
});
