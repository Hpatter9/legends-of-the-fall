// The page's sound: the public face of the audio engine. The parts are audiorective processors (`audioProcessors.ts`: the
// cue synth, the music player and the bus mixer), created together by `createEngine` on the first tap; the rules they
// follow (pan, ducking, the ambience beds) are in `audioRules.ts`, and the battle music's (one track a battle, victory music
// at a won battle's end) in `battleMusic.ts`. Nothing in the sim knows about any of this: the page calls `playEvents` on each
// tick's events, `startFight` when a fight begins, `endWave` as one ends, `endVictory` as its results are left, and `play` for the rest.
//
// Phones block sound until a tap, so `setup` starts the audio on the first pointer-down, and every later call is
// safe before that (it does nothing). The mute button's choice is remembered in localStorage (legends.sound); the
// volumes come from the settings page (`settings.ts`).
//
// Buses: music, sfx, ui and ambience, meeting at a master with a limiter (see `BusMixer`). The ambience beds (`audioBeds.ts`)
// follow `setScene`; new cues are added through `play`; `docs/notes/audio-engine.md` and `audio-beds.md` say how.

import { createEngine } from '@audiorective/core';
import type { Battle, BattleEvent } from '../sim/battle';
import { onSettings, settings } from '../settings';
import { BusMixer, CueSynth, MusicPlayer } from './audioProcessors';
import { AmbientBeds } from './audioBeds';
import { DUCK_HOLD_S, DuckCounter, FIGHT_DUCKS, SCORE, WAKE_FADE_S, duckChange, duckOf, panOfEvent, sliderGain, type PlannedCue, type Scene } from './audioRules';
import type { Area } from '../sim/board';
import { TRACK_OF_PLACE, loadScore, placeOf, sceneTrack, type MusicId, type StingId } from './epicMusic';
import { FilmScore } from './filmScore';
import { BOSS_TRACK, CROSSFADE_S, FIGHT_LEVEL, OPENING_OUT_S, OPENING_TRACK, atPlace, crossfadeOf, dipsUnderOpening, endAt, musicOf, type BattleEnd, type MusicState } from './battleMusic';
import { bakeTrack } from './musicBake';
import { Mixer, castsOf, cuesFor, type Cue } from './soundRules';
import { SpellBank } from './spellBank';
import { CueBank } from './cueBank';
import { coveredBySpells, spellParts } from './spellSfx';
import { AMBIENCE_LEVEL, MOMENT_CUES, MUSIC_LEVEL, SFX_LEVEL, UI_LEVEL, busOf } from './audioMix';
import { toolHook } from '../toolHooks';

const SAVE_KEY = 'legends.sound';

export type Sfx = Cue;

interface Parts {
  mixer: BusMixer;
  synth: CueSynth;
  music: MusicPlayer;
  beds: AmbientBeds;
}

let engine: (Parts & { core: { context: AudioContext; start(): Promise<void> } }) | null = null;
const mixer = new Mixer();
let muted = readMuted();
/** What is holding the music down (menus, cards, the summoning show), by reason. */
const ducks = new DuckCounter();
/** The scene asked for before the audio was unlocked. */
let wantScene: Scene | null = null;
let wantLand: Area | null = null;
/** A lift of the ducker waiting out `DUCK_HOLD_S` (a dip comes at once; a lift waits, so a sheet closing as the next opens
 *  never lets the music bob up between them). */
let duckLift: ReturnType<typeof setTimeout> | null = null;
/** The page is out of sight (the sound is faded and the clock suspended). */
let hidden = false;
/** PAUSE-TIPS: the fight is paused (`holdSound`): the clock is suspended as for a hidden page, and nothing but Resume starts it again. */
let held = false;
/** Where the player is, as the music hears it (`placeOf`), the battle on (its one track), whether a fight is being fought and
 *  whether a won battle's victory music is up (`battleMusic.ts`); and whether a cinematic's own score is playing. */
let music: MusicState = { place: 'camp', battle: null, fighting: false, victory: false };
let sceneMusic = false;
/** The score of the cinematic playing (null: a track the tests asked for), so sound that starts or comes back under it takes it up. */
let sceneScore: MusicId | null = null;
/** ONE-SCORE: who holds the music to the opening's one piece (`steadyMusic`): the first battle of a new game, the intro film. While any does, nothing else
 *  is played: no place's track, no battle's or boss's, no scene's score, no sting. */
const steady = new Set<string>();
/** A film with the page's music under it is up: the ambience waits. */
let bedsOff = false;
/** The game has started its sound (`setup`): before that a tap only counts as the player's, and starts nothing. */
let ready = false;

/** FIX-SOUND: nothing can be heard: the mute, or both sliders at 0. The whole clock rests then (no loop, bed or effect is worked out by
 *  a phone nobody hears), and nothing is fetched or decoded for it. */
const silent = (): boolean => muted || (settings().music <= 0 && settings().effects <= 0);
/** Whether the clock should be running now. */
const mayRun = (): boolean => !hidden && !held && !silent();

function readMuted(): boolean {
  try {
    return localStorage.getItem(SAVE_KEY) === 'off';
  } catch {
    return false;
  }
}

/** Starts the audio (the first call) and the town's music. Safe to call again. */
function unlock(): void {
  if (!ready || silent()) return;
  if (!engine) {
    engine = createEngine((ctx) => {
      const mixer = new BusMixer(ctx);
      const synth = new CueSynth(ctx, (n) => mixer.bus(n));
      const music = new MusicPlayer(ctx);
      music.output.connect(mixer.bus('music'));
      const beds = new AmbientBeds(ctx);
      beds.output.connect(mixer.bus('ambience'));
      return { mixer, synth, music, beds };
    });
    engine.mixer.params.master.value = muted ? 0 : 1;
    applyLevels();
    if (ducks.ducked) engine.mixer.setDuck(duckOf(dips()));
    engine.beds.setScene(wantScene, wantLand);
    engine.mixer.stopReadback();
    // (a call or another app can take the sound away with the game still in sight, and nothing gave it back until a tap)
    engine.core.context.addEventListener('statechange', () => setTimeout(rouse, 400));
  }
  // (a phone can hold the clock after the game was away, until a tap: the tap starts it again, and the sound fades back in)
  if (mayRun()) {
    if (engine.core.context.state !== 'running') void engine.core.start().then(() => fadeIn());
  } else if (engine.core.context.state === 'running') {
    // (FIX-SOUND: made while a film or a pause holds the sound: a new clock made in a tap starts by itself, and the game's music would have
    //  played under the film)
    void engine.core.context.suspend();
  }
  warmSpells();
  warmCues();
  if (!engine.music.current) {
    syncMusic();
    // (the fight's track is decoded while the camp's plays, so a fight's music starts at once)
    setTimeout(() => engine?.music.warm('battle'), 1000);
  }
}

/** FIX-SOUND: the sound follows the player's first touch, whatever becomes of the tap: called before the page's tap guards are put up, so a
 *  tap they swallow (on a card that has only just appeared, or outside what the coach has lit) still starts the sound, or wakes it after a
 *  call. Every kind of event a phone may count as the player's own is heard: an iPhone does not count a finger going down, only its lift. */
export function listenForTaps(): void {
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(type, unlock, { capture: true, passive: true });
}

/** NO-BEGIN: the page may sound without a tap (the studio's film just did): the audio starts now, not at the first tap. */
export const soundAllowed = (): void => unlock();

/** The clock started again if it should be running and is not (a call over, the game back in front). */
function rouse(): void {
  if (!engine || !mayRun() || engine.core.context.state === 'running') return;
  void engine.core.context.resume().then(fadeIn, () => undefined);
}

/** Starts the audio on the first tap, and makes every button press a tap sound. Call once, from the page's start. */
export function setup(): void {
  ready = true;
  mixWithOtherApps();
  onSettings(applyLevels);
  // (FIX-SOUND: heard on the way down, so a button that keeps its click to itself (a hero's stats' "‹ Skills", a card's own Skip) ticks as every
  //  other does; and what is a button in all but name, a hero's row in a fight, with them)
  document.addEventListener(
    'click',
    (e) => {
      if ((e.target as Element).closest?.('button, [role="button"]')) play('tap');
    },
    true,
  );
  // (the Effects slider let go: a sound at the volume just set, so it can be set by ear as the music's can)
  document.addEventListener('change', (e) => {
    if ((e.target as HTMLElement).dataset?.volume === 'effects') play('hitSword');
  });
  // (the game hidden, closed or switched away from: every sound stops, and comes back when the game is seen again)
  document.addEventListener('visibilitychange', () => (document.hidden ? hush() : wake()));
  window.addEventListener('pagehide', hush);
  window.addEventListener('pageshow', () => !document.hidden && wake());
  window.addEventListener('focus', rouse);
  // (for the tests and the owner: `window.__audioDebug()` says what the engine is doing)
  toolHook('__audioDebug', debugState);
  toolHook('__audioApi', { setMusic, playSting, duck, setScene, playScene, endScene, probe, bake: bakeTrack, renderCue, play });
}

/** Lets the game's sound mix with whatever else the phone is playing (a music app), and never take the audio focus: the
 *  page's audio session is "ambient" where the browser has the Audio Session API (Safari). Nothing in the game is a media
 *  element (the music is baked into buffers, `musicBake.ts`) and the page registers no media session, which are what make
 *  a browser claim focus and stop other apps. */
function mixWithOtherApps(): void {
  try {
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
  } catch {
    /* (not supported here: the page's sound is Web Audio only, which already mixes) */
  }
}

/** Stop all sound while the game is out of sight: the master fades out in a moment (no click) and the clock is suspended, which
 *  holds every loop, bed and timer where it is. */
function hush(): void {
  if (!engine) return;
  hidden = true;
  const ctx = engine.core.context;
  const master = engine.mixer.params.master;
  master.cancelScheduledValues(ctx.currentTime);
  master.setTargetAtTime(0, ctx.currentTime, 0.015);
  engine.music.hush();
  void ctx.suspend();
}

/** PAUSE-TIPS: the fight paused, or resumed. Paused, every sound fades and the clock is suspended, so the music, the beds and every cue
 *  hold where they are; resumed (and the page in sight), they carry on from there. A tap on the paused card does not start the clock. */
export function holdSound(on: boolean): void {
  if (held === on) return;
  held = on;
  if (!engine) return;
  if (on) {
    const ctx = engine.core.context;
    const master = engine.mixer.params.master;
    master.cancelScheduledValues(ctx.currentTime);
    master.setTargetAtTime(0, ctx.currentTime, 0.015);
    // (the fade's moment, then the clock stops)
    setTimeout(() => held && engine && void engine.core.context.suspend(), 80);
  } else if (mayRun()) void engine.core.context.resume().then(fadeIn, fadeIn);
}

/** FIX-SOUND: the mute or a slider moved: the clock rests once nothing can be heard (after the fade), and runs again as something can. */
let resting = false;
function restOrRun(): void {
  if (!engine) return;
  if (silent() === resting) return;
  resting = silent();
  if (resting) setTimeout(() => silent() && engine && void engine.core.context.suspend(), 250);
  else if (mayRun()) void engine.core.context.resume().then(fadeIn, fadeIn);
}

/** The game is back in sight: the clock runs again, the track that was playing carries on, and the master comes back up from
 *  silence over `WAKE_FADE_S` to exactly where it was (the mute's 0 or 1, never louder or quieter than before the game was left). */
function wake(): void {
  hidden = false;
  if (!engine || !mayRun()) return;
  const ctx = engine.core.context;
  void ctx.resume().then(fadeIn, fadeIn);
  engine.music.wake();
}

/** Brings the master up from silence to the mute's level (on wake, and on a tap that resumed a clock a phone had held). */
function fadeIn(): void {
  if (!engine || hidden || held) return;
  const ctx = engine.core.context;
  const master = engine.mixer.params.master;
  master.cancelScheduledValues(ctx.currentTime);
  master.setValueAtTime(0, ctx.currentTime);
  master.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, WAKE_FADE_S / 3);
}

/** The volumes from the settings page, as gains: each slider is heard on the perceptual curve (`sliderGain`, audioRules.ts). */
const effectsLevel = () => sliderGain(settings().effects);
const musicLevel = () => sliderGain(settings().music);

/** How loud a film plays (its sound is one track, led by its music, so it goes with the Music slider): 0 with the sound switched off. */
export const filmLevel = (): number => (muted ? 0 : musicLevel());

/** The settings page changed a volume: the buses follow. Ambience goes with the music setting, ui and the show with effects. */
function applyLevels(): void {
  if (!engine) return;
  const m = engine.mixer;
  m.setLevel('sfx', SFX_LEVEL * effectsLevel());
  m.setLevel('ui', UI_LEVEL * effectsLevel());
  m.setLevel('music', MUSIC_LEVEL * musicLevel());
  m.setLevel('score', MUSIC_LEVEL * musicLevel());
  m.setLevel('ambience', AMBIENCE_LEVEL * musicLevel());
  // (Music at Off: no track is baked or playing at all, nor any bed under it, the effects carry on)
  engine.music.setEnabled(settings().music > 0);
  engine.beds.setEnabled(settings().music > 0 && !bedsOff);
  if (settings().music <= 0) score.stop();
  restOrRun();
}

/** The mute button: shows the speaker, toggles the sound and remembers the choice. */
export function bindMute(button: HTMLElement): void {
  const show = () => {
    // (the face is a pixel icon, chosen by the page's CSS from this attribute)
    button.textContent = '';
    if (muted) button.dataset.off = '1';
    else delete button.dataset.off;
    button.title = muted ? 'Sound off' : 'Sound on';
    button.setAttribute('aria-label', button.title);
  };
  show();
  button.addEventListener('click', () => {
    muted = !muted;
    try {
      localStorage.setItem(SAVE_KEY, muted ? 'off' : 'on');
    } catch {
      /* (a private window: the choice lasts this visit only) */
    }
    engine?.mixer.setLevel('master', muted ? 0 : 1);
    restOrRun();
    // (a save that starts muted made no sound at all: this tap is what starts it)
    if (!muted) unlock();
    show();
  });
}

/** Puts the music on the track the place, the battle or its victory wants (unless a cinematic's own score is playing). */
function syncMusic(fadeS?: number): void {
  if (steady.size) {
    engine?.music.setTrack(OPENING_TRACK, FIGHT_LEVEL, CROSSFADE_S);
    return;
  }
  if (sceneMusic) {
    if (sceneScore && engine) engine.music.setTrack(sceneScore);
    return;
  }
  const want = musicOf(music, (p) => TRACK_OF_PLACE[p]);
  // (the boss track comes in quickly and gives the battle track back gently: `crossfadeOf`)
  if (engine) engine.music.setTrack(want.track, want.level, fadeS ?? crossfadeOf(engine.music.current, want.track));
}

/** The reasons holding the music down that count now. */
const dips = (): Iterable<string> => (steady.size ? dipsUnderOpening(ducks.reasons) : ducks.reasons);

/** ONE-SCORE: `who` holds the music to the opening's one piece, or lets it go. What the place and the fight would play is still kept count of, and is
 *  faded in when the last of them lets go. May be called before the sound has started: then the first tap starts that piece and no other. */
export function steadyMusic(on: boolean, who: string): void {
  if (on === steady.has(who)) return;
  if (on) steady.add(who);
  else steady.delete(who);
  if (on) {
    engine?.music.stopSting();
    score.stop();
  }
  syncMusic(steady.size ? undefined : OPENING_OUT_S);
  engine?.mixer.setDuck(duckOf(dips()));
}

/** A film plays over the page's own music (`FILMS_OVER_MUSIC`), or is over: the ambience under the screens it covers is still. */
export function filmOverMusic(on: boolean): void {
  bedsOff = on;
  engine?.beds.setEnabled(settings().music > 0 && !on);
  steadyMusic(on, 'film');
}

/** A fight has begun, with its track (`trackOfRun` or `standTrack` in `battleMusic.ts`): the battle track, which every wave
 *  passes again, so the music plays on unbroken from wave to wave; or the boss track for a boss's fight, which crossfades in
 *  over the battle track. A victory's music still up (an auto-replay going straight on) gives way. */
export function startFight(track: MusicId): void {
  mixer.reset();
  releaseFightDucks();
  const was = music.battle;
  music = { ...music, battle: track, fighting: true, victory: false };
  if (was !== track) engine?.music.stopSting();
  syncMusic();
  if (steady.size) return;
  // (the fanfare and the boss track are decoded while the battle plays, so either comes in the moment it is wanted)
  engine?.music.warmSting('victory');
  if (track !== BOSS_TRACK) engine?.music.warm(BOSS_TRACK);
}

/** FIX-SOUND: a boss's entrance on the deploy screen has landed: its track comes in now and is the battle's from here. (It was only put on the
 *  player, so the next thing to ask what should play, a hero moved or the screen drawn again, took it away and the battle track came
 *  back until the fight began, when the boss's started over from its top.) */
export function bossArrives(): void {
  if (music.place !== 'deploy') return;
  music = { ...music, battle: BOSS_TRACK, victory: false };
  syncMusic();
}

/** A battle is left without an end (left mid-wave): the place's music comes back. */
export function endFight(): void {
  music = { ...music, battle: null, fighting: false, victory: false };
  syncMusic();
}

/** A fight has ended and `end` (`endOfFight`) says what the music does: a won battle's victory fanfare, leading into the
 *  triumph loop under the results; a lost one's defeat sting, the place's music after it; a wave won with more to come, the
 *  battle track playing on (back from the boss track after a boss's wave); or nothing (a fall a heart revives). */
export function endWave(end: BattleEnd): void {
  releaseFightDucks();
  // (ONE-SCORE: a wave won or the last lost rings nothing over the opening's piece: the gate and the fall have sounds of their own)
  if (steady.size) {
    music = endAt(music, end).state;
    return syncMusic();
  }
  // (FIX-SOUND: one ending, one sound: the fanfare or the defeat's piece where one rings, and the short stinger for every other end (a wave won
  //  with more to come, a duel lost) and for a player with the music off, who has no fanfare. The stinger used to ring with both)
  const rings = (end === 'victory' || end === 'defeat') && settings().music > 0;
  if (!rings && music.place === 'deploy') play(end === 'next' || end === 'victory' ? 'victory' : 'defeat');
  if (end === 'none') return;
  // (a fight that ended behind the home screen rings nothing there: `endAt`)
  const next = endAt(music, end);
  music = next.state;
  const sting = next.sting;
  // (its file missing or not decodable here: the stinger stands in)
  if (sting) engine?.music.sting(sting, undefined, () => play(sting));
  syncMusic();
}

/** The results of a won battle are left: the fanfare, if still ringing, fades, and the place's music comes back. */
export function endVictory(): void {
  if (!music.victory) return;
  music = { ...music, victory: false };
  engine?.music.stopSting(false);
  syncMusic();
}

/** Sounds for one tick's battle events (`speed` is the button's: quieter at ×2; `pace` how fast the fight really runs, for sounds timed to a look). Each is panned by where on the board it happens. Call after stepping the battle `b`. */
export function playEvents(b: Battle, events: BattleEvent[], speed = 1, pace = speed): void {
  // (a king's spell plays its own rendered cast and effect once they are decoded, and the plain cues they stand in for are
  // left out: `spellSfx.ts`)
  // (FIX-SOUND: a fight still running behind the home screen is not heard there, as its music is not)
  const over = events.some((e) => e.kind === 'end');
  if (over) music = { ...music, fighting: false };
  if (music.place !== 'deploy') return;
  const covered = spellBank?.ready ? coveredBySpells(events) : null;
  const casts = castsOf(events);
  for (const e of events) {
    // (the fight's end has its sound in `endWave`, which knows whether a fanfare rings)
    if (e.kind === 'end') continue;
    if (covered && e.kind === 'spell') playSpell(b, e, events, speed, false, pace);
    if (covered && (e.kind === 'spell' || covered.has(e))) continue;
    const cues = cuesFor(b, e, casts);
    if (cues.length) {
      const pan = panOfEvent(b, e);
      for (const q of cues) cue(q.cue, speed, q.gain ?? 1, q.delay ?? 0, pan);
    }
  }
}

/** A tap skipped the summoning show: whatever of its sound is still ringing fades out at once. */
export function hushSummon(): void {
  if (!engine) return;
  const p = engine.mixer.params.show;
  const t = engine.core.context.currentTime;
  p.cancelScheduledValues(t);
  p.setTargetAtTime(0, t, 0.04);
  p.setTargetAtTime(1, t + 0.4, 0.02);
}

/** How long a skipped moment's bus is held shut (seconds): longer than the ultimate's build-up, so none of it comes back. */
export const MOMENT_HUSH_S = 1.6;
/** A tap skipped an ultimate's moment: its build-up (and slow beat) still ringing fades out in about a tenth of a second, never cut dead,
 *  and the bus opens again once they would have ended. The blow's own sting is not on this bus. */
export function hushMoment(): void {
  if (!engine) return;
  const p = engine.mixer.params.show;
  const t = engine.core.context.currentTime;
  p.cancelScheduledValues(t);
  p.setTargetAtTime(0, t, 0.04);
  p.setTargetAtTime(1, t + MOMENT_HUSH_S, 0.02);
}

/** The moment's bus opened again just before a new moment's cue starts (`delay` ms from now), whatever a skip left scheduled. */
function openMoment(delay: number): void {
  if (!engine) return;
  const p = engine.mixer.params.show;
  const t = engine.core.context.currentTime + delay / 1000;
  p.cancelScheduledValues(t);
  p.setTargetAtTime(1, t, 0.005);
}

/** One effect now, unless the same one played too recently. */
export function play(name: Sfx): void {
  cue(name, 1, 1, 0, 0);
}

/** FIX-SOUND: a finger on something painted (a camp on the war table, a building, a hero on the plain): a button's tick at half its level. */
export const mapTick = (): void => cue('tap', 1, 0.5, 0, 0);

/** Several cues at once, each with its own level and delay (a twist's reveal, a mixed one, is two). */
export function playAll(cues: PlannedCue[]): void {
  for (const q of cues) cue(q.cue, 1, q.gain ?? 1, q.delay ?? 0, 0, q.rate);
}

/** One cue through the mixer: held back if too soon or the mix is full, else made `delay` ms from now. */
function cue(name: Cue, speed: number, gain: number, delay: number, pan: number, rate?: number): void {
  if (!engine || engine.core.context.state !== 'running' || muted) return;
  const v = mixer.request(name, performance.now() + delay, speed, gain);
  if (!v) return;
  // (a moment's cue asked for after a skip hushed the last one's: the bus is opened for it)
  if (MOMENT_CUES.includes(name)) openMoment(delay);
  const t = engine.core.context.currentTime + 0.01 + delay / 1000;
  const o = { gain: v.gain, pitch: v.pitch, bus: busOf(name), pan, rate };
  // (CC0-SOUNDS: a recorded take if the cue has one decoded, else its synthesised voice: `cueSamples.ts`)
  const file = cueBank?.play(name, t, o) ?? null;
  if (!file) engine.synth.play(name, t, o);
  // (a test page can set `window.__sfxLog = []` to see which sounds played, and `window.__cueLog = []` which played a recording)
  const w = window as unknown as { __sfxLog?: string[]; __cueLog?: string[] };
  w.__sfxLog?.push(name);
  if (file) w.__cueLog?.push(file);
}

/** The recorded cues (CC0-SOUNDS): loaded on the first tap with the spells' files (about 340 KB, decoded once). */
let cueBank: CueBank | null = null;
function warmCues(): void {
  if (cueBank || !engine) return;
  const mixer = engine.mixer;
  cueBank = new CueBank(engine.core.context, (n) => mixer.bus(n));
  void cueBank.load();
}

/** The king's spells' rendered sounds: loaded on the first tap (a few hundred KB, decoded once). */
let spellBank: SpellBank | null = null;
function warmSpells(): void {
  if (spellBank || !engine) return;
  spellBank = new SpellBank(engine.core.context, engine.mixer.bus('sfx'));
  void spellBank.load();
}

/** A king's spell's own sounds (`spellParts`): each takes its place in the mix (always heard: the player's big moment), is timed
 *  to the spell's look at the fight's speed, panned to where it lands, and falls back to its synthesised cues if its file is
 *  missing. Not hushed at ×2, as a hero's blows are. */
function playSpell(b: Battle, e: Extract<BattleEvent, { kind: 'spell' }>, events: BattleEvent[], speed: number, wide = false, at = speed): void {
  if (!engine || !spellBank || engine.core.context.state !== 'running' || muted) return;
  const pace = Math.max(1, at);
  for (const part of spellParts(b, e, events)) {
    const p = wide ? { ...part, pan: 0 } : part;
    const delay = p.delay / pace;
    if (!spellBank.has(p.file)) {
      for (const q of p.fallback) cue(q.cue, speed, q.gain ?? 1, delay + (q.delay ?? 0) / pace, p.pan);
      continue;
    }
    const v = mixer.request(p.role === 'cast' ? 'kingCast' : 'kingSpell', performance.now() + delay, 1, p.gain);
    if (!v) continue;
    (window as unknown as { __sfxLog?: string[] }).__sfxLog?.push(`sfx:${p.file}`);
    // (a touch of the mix's random pitch, so a shower's five falls or a chain's leaps are not all alike)
    spellBank.play(p.file, engine.core.context.currentTime + 0.01 + delay / 1000, v.gain, p.pan, 1 + (v.pitch - 1) * 0.4);
  }
}

/** Plays a victory or defeat sting once over the music, which comes back after it. */
export function playSting(id: StingId): void {
  engine?.music.sting(id);
}

/** Crossfades to a track (for the owner and the tests: the page's own music follows the place and the fight); or a scene's, as
 *  `'scene:opening'` (see `playScene`). */
export function setMusic(track: MusicId | `scene:${string}`): void {
  if (track.startsWith('scene:')) return playScene(track.slice(6));
  sceneMusic = false;
  sceneScore = null;
  engine?.music.setTrack(track as MusicId);
}

/** Starts a cinematic's music by the scene's id (`opening`, `villain`, `triumph`, `comic`, `solemn`, `spire`, or the aliases `awakening`, `victory` or `warEnd`); an id with no score leaves the music as it is. It loops until
 *  `endScene`. The scenes' stings are cues: `play('sceneBoss')` for a boss arriving, `play('sceneVictory')` for a victory. */
export function playScene(id: string): void {
  const track = sceneTrack(id);
  if (!track) return;
  sceneMusic = true;
  sceneScore = track;
  if (!engine) return;
  if (steady.size) return syncMusic();
  // (a victory cinematic scores the same triumph the victory music plays: it carries on, its fanfare included, without a restart)
  if (track === engine.music.current) return engine.music.setTrack(track);
  engine.music.stopSting();
  engine.music.setTrack(track);
}

/** The scene is over: the music of the place and the fight comes back. */
export function endScene(): void {
  sceneMusic = false;
  sceneScore = null;
  syncMusic();
}

/** The place the player is in, for the ambience bed under the music (null for none): it crossfades over about 1.5 s, and
 *  the same bed again changes nothing. See `sceneOf` in `audioRules.ts` for what each screen asks for; `land` is the board's land,
 *  which picks a field fight's bed (`bedOf`). */
export function setScene(scene: Scene | null, land: Area | null = null): void {
  wantScene = scene;
  wantLand = land;
  engine?.beds.setScene(scene, land);
  // (the music follows too: the camp's or the tavern's, or the deployment; off the board a battle that was on is over or left, and a
  //  victory's results are behind)
  const left = music.place === 'deploy' && placeOf(scene) !== 'deploy';
  music = atPlace(music, placeOf(scene));
  if (music.place === 'deploy' && !music.battle && !steady.size) engine?.music.warm('battle');
  syncMusic();
  // (FIX-FINGERS, the director's call: a sting still ringing as the board is left, a defeat's above all, fades out quickly once the camp is
  //  on show, and the camp's music, asked for just above, comes in)
  if (left) engine?.music.stopSting();
}

/** Holds the music and the ambience down, by as much as the deepest reason held asks (`DUCKS` in `audioRules.ts`: a little under
 *  a sheet, a card or a cinematic, far and muffled under the shows), or lets it up again. Counted by reason: the music comes back
 *  when every reason has been let go, and a reason raised twice needs two lets. A dip comes at once; a lift waits `DUCK_HOLD_S`. */
export function duck(on: boolean, reason: string): void {
  const before = [...dips()];
  ducks.set(reason, on);
  const change = duckChange(before, dips());
  if (!change) return;
  if (duckLift) clearTimeout(duckLift);
  duckLift = null;
  const apply = () => engine?.mixer.setDuck(duckOf(dips()));
  if (change === 'down') apply();
  else duckLift = setTimeout(() => {
    duckLift = null;
    apply();
  }, DUCK_HOLD_S * 1000);
}

/** EIDOLON-CALLS: the music of a call's film (`filmScore.ts`), the battle's track down under it while it plays. */
const score = new FilmScore(loadScore, (on) => duck(on, SCORE));
/** Fetches a film's music ahead of its call (nothing with the music off). */
export function warmScore(film: string): void {
  if (settings().music > 0 && !steady.size) void score.warm(film);
}
/** The film is up and `at` seconds in: its music keeps to it. Asked every frame; nothing is waited for. */
export function scoreAt(film: string, at: number): void {
  if (!engine || engine.core.context.state !== 'running' || muted || settings().music <= 0) return score.stop();
  if (steady.size) return score.stop();
  warmScore(film);
  score.at(engine.core.context, engine.mixer.bus('score'), film, at);
}
/** The film is over, skipped or held: its music goes with it. */
export const scoreOff = (): void => score.stop();

/** A fight begins or ends: an eidolon's call still holding the music down is let go, so the battle music can never be left held
 *  down by a call that began twice and ended once. */
function releaseFightDucks(): void {
  const before = [...dips()];
  for (const r of FIGHT_DUCKS) ducks.drop(r);
  if (duckChange(before, dips())) engine?.mixer.setDuck(duckOf(dips()));
}

/** Ducks while `el` is showing (not `hidden`), for `reason`: a screen's root element is enough. Checks it now and on every change. */
export function bindDuck(el: HTMLElement, reason: string): void {
  let on = false;
  const sync = () => {
    if (on === !el.hidden) return;
    on = !el.hidden;
    duck(on, reason);
  };
  sync();
  new MutationObserver(sync).observe(el, { attributes: true, attributeFilter: ['hidden'] });
}

/** What the engine is doing, for the tests and the owner. */
function debugState(): unknown {
  if (!engine) return { started: false };
  const ctx = engine.core.context;
  const { music: player, mixer: m } = engine;
  return {
    started: true,
    state: ctx.state,
    muted,
    track: player.current,
    score: score.where(ctx),
    level: player.level,
    sounding: player.sounding,
    sting: player.stingId,
    // (tracks playing from the synthesised stand-in because their file could not be decoded here: muffled and quieter)
    fallback: player.fallback,
    place: music.place,
    battle: music.battle,
    fighting: music.fighting,
    victory: music.victory,
    sceneMusic,
    steady: [...steady],
    scene: engine.beds.scene,
    bed: engine.beds.bed,
    beds: engine.beds.live,
    ducked: ducks.reasons,
    limiter: m.limited,
    // (CC0-SOUNDS: how many recorded takes are decoded)
    cueFiles: cueBank?.decoded ?? 0,
    master: m.params.master.read(),
    buses: { music: m.params.music.read(), sfx: m.params.sfx.read(), ui: m.params.ui.read(), ambience: m.params.ambience.read() },
    duckGain: m.params.duck.read(),
    duckHz: m.params.duckHz.read(),
    // (the music player's own low-pass: open at 20 kHz)
    cutoff: player.params.cutoff.read(),
  };
}

/** For the owner and the tests: renders one cue offline (two and a half seconds, stereo) so it can be saved as a WAV and heard
 *  without a battle. Nothing in the game calls it. */
async function renderCue(name: Cue): Promise<AudioBuffer> {
  const rate = 44100;
  const oc = new OfflineAudioContext(2, Math.round(rate * 2.5), rate);
  const bus = new GainNode(oc, { gain: 0.5 });
  bus.connect(oc.destination);
  new CueSynth(oc, () => bus).play(name, 0.05, { gain: 1, pitch: 1, bus: 'sfx' });
  return oc.startRendering();
}

/** For the owner and the tests: the RMS level (0 to 1) now at the music and ambience buses, before the ducker, to check a bed
 *  sits under the music. Taps are made on the first call and left in place (an analyser costs next to nothing). */
const taps = new Map<'music' | 'ambience', AnalyserNode>();
let masterTap: AnalyserNode[] | null = null;
function probe(): Record<string, number> {
  const out: Record<string, number> = {};
  if (!engine) return out;
  for (const name of ['music', 'ambience'] as const) {
    let a = taps.get(name);
    if (!a) {
      a = new AnalyserNode(engine.core.context, { fftSize: 2048 });
      engine.mixer.bus(name).connect(a);
      taps.set(name, a);
    }
    const d = new Float32Array(a.fftSize);
    a.getFloatTimeDomainData(d);
    out[name] = Math.sqrt(d.reduce((n, x) => n + x * x, 0) / d.length);
  }
  // (FIX-SOUND: everything together as it comes to the master's limiter: the highest sample and the RMS of the last two thirds of a second)
  // (each side by itself: an analyser alone hears the two mixed to one, and a sound panned to a side lower than it is)
  if (!masterTap) {
    const ctx = engine.core.context;
    const sides = new ChannelSplitterNode(ctx, { numberOfOutputs: 2 });
    engine.mixer.output.connect(sides);
    masterTap = [0, 1].map((n) => {
      const a = new AnalyserNode(ctx, { fftSize: 32768 });
      sides.connect(a, n);
      return a;
    });
  }
  out.peak = out.rms = 0;
  for (const a of masterTap) {
    const m = new Float32Array(a.fftSize);
    a.getFloatTimeDomainData(m);
    out.peak = m.reduce((n, x) => Math.max(n, Math.abs(x)), out.peak);
    out.rms = Math.max(out.rms, Math.sqrt(m.reduce((n, x) => n + x * x, 0) / m.length));
  }
  return out;
}
