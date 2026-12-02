// MERGE-FLAIR (docs/notes/thumb-hud.md): what a hero does when a merge raises it, by its kind. The owner: "The merge of heroes should
// have some extra effects added to it to show it happens. Depending on the type: robots might spark and look electrocuted for a second, a
// warrior might salute, one can flex, things like this."
//
// Every merge keeps the old grade-up burst (`fx.promote`); on top of it the merged hero plays a short reaction of its family for about a
// second: a pose drawn from its own battle sheet's rows (attack, hurt, defend, idle), an effect strip rendered in Blender
// (`tools/blender-fx/merge/`, its atlas `src/art/fx/merge/`) and a sound from the game's own cues. Nothing waits on it: the bench and
// the board are usable at once. Reduced motion has only the burst. Pure data and rules: no Pixi, no DOM.

import type { Cue } from './render/soundRules';

/** The families of reaction. */
export type FlairFamily =
  | 'robot' | 'warrior' | 'brawler' | 'mage' | 'archer' | 'gunner' | 'undead' | 'beast' | 'holy' | 'ninja' | 'nature' | 'blood' | 'storm'
  | 'bard' | 'sea' | 'star' | 'dragon' | 'stone' | 'dark';

/** How the hero's own sheet moves:
 *  jolt     the hurt row flickering, the body shaking side to side (electrocuted)
 *  salute   the guard raised and held (the defend row's last frame, else the attack row's first), standing tall
 *  flex     the attack row's wind-up held, swelling a size bigger for a beat
 *  cast     the attack row played through slowly, rising a little (a spell gathered and let go)
 *  shoot    the attack row played through, tilted back as if aimed at the sky
 *  rattle   the hurt row, jittering up and down (bones shaken)
 *  howl     the head thrown back (tilted), risen on its toes
 *  pray     bowed a little, then lifted, still
 *  vanish   gone in the smoke for a moment, and back
 *  hop      two bounces to the beat
 *  float    lifted off the ground and set down again
 *  stomp    a hop and a hard landing that shakes it */
export type FlairPose = 'jolt' | 'salute' | 'flex' | 'cast' | 'shoot' | 'rattle' | 'howl' | 'pray' | 'vanish' | 'hop' | 'float' | 'stomp';

export interface MergeFlair {
  family: FlairFamily;
  pose: FlairPose;
  /** The effect strip in the merge atlas (`src/art/fx/merge/atlas.json`): rendered round a standard hero standing at the frame's feet
   *  point, so it is drawn at the hero's feet and scaled to its height. */
  fx: string;
  /** The sound it plays. */
  cue: Cue;
  /** A few words of what it is, for the samples and the note. */
  words: string;
}

/** How much larger than the hero's own height its strip is drawn (the strips are rendered round a standard hero; a little larger reads on a
 *  phone, where a hero on the board is a thumb's width). */
export const FLAIR_SCALE = 1.35;
/** How long a reaction plays (ms): about a second, never holding the game. */
export const FLAIR_MS = 1000;
/** Auto merge's merges, several at once, play their reactions this far apart, so they do not pile up (ms). */
export const FLAIR_GAP = 380;
/** The reaction starts this long after the merge, once the grade-up burst has risen (ms). */
export const FLAIR_LEAD = 180;

/** Each family's reaction. */
export const FAMILIES: Readonly<Record<FlairFamily, Omit<MergeFlair, 'family'>>> = {
  robot: { pose: 'jolt', fx: 'sparks', cue: 'crackle', words: 'sparks and a jolt: a blue crackle, shaken a second' },
  warrior: { pose: 'salute', fx: 'glint', cue: 'block', words: 'a salute: guard raised, a glint of steel' },
  brawler: { pose: 'flex', fx: 'flex', cue: 'hitFist', words: 'a flex: swells, power lines burst off it' },
  mage: { pose: 'cast', fx: 'runes', cue: 'spell', words: 'a swirl of runes rising round it' },
  archer: { pose: 'shoot', fx: 'skyshot', cue: 'bow', words: 'a shot into the air, a star where it bursts' },
  gunner: { pose: 'shoot', fx: 'muzzle', cue: 'gun', words: 'a shot fired skyward: a muzzle flash and smoke' },
  undead: { pose: 'rattle', fx: 'soul', cue: 'boneClatter', words: 'a bone rattle, green soul-wisps rising' },
  beast: { pose: 'howl', fx: 'roar', cue: 'wolfHowl', words: 'a howl: head thrown back, rings of the roar' },
  holy: { pose: 'pray', fx: 'ray', cue: 'holyChime', words: 'a ray of light from above, a bowed head' },
  ninja: { pose: 'vanish', fx: 'smoke', cue: 'blink', words: 'gone in a puff of smoke, and back' },
  nature: { pose: 'cast', fx: 'leaves', cue: 'rustle', words: 'leaves swirling up round it' },
  blood: { pose: 'cast', fx: 'blood', cue: 'shadowHum', words: 'a crimson mist drawn in, spiralling' },
  storm: { pose: 'jolt', fx: 'bolt', cue: 'thunder', words: 'a bolt from the sky, charged a second' },
  bard: { pose: 'hop', fx: 'waves', cue: 'drumHit', words: 'two hops to the beat, rings of sound' },
  sea: { pose: 'cast', fx: 'splash', cue: 'windGust', words: 'a wave bursting up round it' },
  star: { pose: 'float', fx: 'stars', cue: 'sparkle', words: 'lifted, stars wheeling round it' },
  dragon: { pose: 'howl', fx: 'flame', cue: 'fireWhoosh', words: 'a roar and a ring of fire' },
  stone: { pose: 'stomp', fx: 'quake', cue: 'earthRumble', words: 'a stomp: dust and stone thrown up' },
  dark: { pose: 'cast', fx: 'shadow', cue: 'shadowHum', words: 'dark flame rising round it' },
};

/** Every hero kind's family. */
export const FAMILY_OF: Readonly<Record<string, FlairFamily>> = {
  knight: 'warrior', samurai: 'warrior', kunoichi: 'ninja', archer: 'archer', wizard: 'mage', peasant: 'warrior', ninjaMonk: 'brawler',
  wanderer: 'mage', lightningMage: 'storm', kitsune: 'ninja', karasu: 'ninja', yamabushi: 'storm', werewolf: 'beast', minotaur: 'brawler',
  satyr: 'bard', gorgon: 'stone', samuraiCommander: 'warrior', paladin: 'holy', cleric: 'holy', druid: 'nature', barbarian: 'brawler',
  ranger: 'archer', warlock: 'dark', illusionist: 'mage', gunslinger: 'gunner', shambler: 'undead', rifleBot: 'robot', mercenary: 'warrior',
  mummy: 'undead', buccaneer: 'gunner', wolfBard: 'bard', beastmaster: 'beast', kraken: 'sea', lancer: 'warrior', reaper: 'undead',
  timeWitch: 'star', arcBlade: 'storm', dreadPirate: 'gunner', siegeBot: 'robot', priestess: 'holy', dragoon: 'dragon', juggernaut: 'stone',
  sage: 'star', demonSwordsman: 'dark', tyrant: 'dark', vampireLord: 'blood', hemomancer: 'blood', nightstalker: 'blood',
  bloodGargoyle: 'blood', dhampir: 'archer', warDrummer: 'bard', geomancer: 'stone', bellWarden: 'bard', falconer: 'beast',
  banneret: 'warrior', astralSphinx: 'star', mirageDancer: 'bard', plagueDoctor: 'undead', bombardier: 'gunner', astrologer: 'star',
  inquisitor: 'holy', seraph: 'holy', corsairSurgeon: 'sea', harpooner: 'sea', seaReaver: 'sea',
  // (the five Mythics)
  vael: 'dark', astrax: 'dragon', ilyra: 'holy', orrun: 'nature', nyxara: 'star',
};

/** A hero kind's reaction to a merge (a kind not in the table, as a new hero before it is given one, salutes). */
export function mergeFlairOf(kind: string): MergeFlair {
  const family = FAMILY_OF[kind] ?? 'warrior';
  return { family, ...FAMILIES[family] };
}

/** When the `i`th of several merges at once (Auto merge) plays its reaction, after the merge (ms). */
export function flairDelay(i: number): number {
  return FLAIR_LEAD + Math.max(0, i) * FLAIR_GAP;
}

/** The pose at `p` (0 to 1 through the reaction): which of the sheet's rows to draw and how far through it (0 to 1; null for its own
 *  idle), and how the body is moved: px up (`lift`), px aside (`dx`), a tilt (radians, toward its facing), a size (1 is its own), how
 *  solid. `jitter` is a number from the clock, so a shake is the same frame to frame in a test. */
export interface FlairFrame {
  row: 'attack' | 'hurt' | 'defend' | null;
  /** How far through the row (0 to 1); 1 holds its last frame. */
  at: number;
  lift: number;
  dx: number;
  tilt: number;
  scale: number;
  alpha: number;
}

export function flairFrame(pose: FlairPose, p: number, jitter = 0): FlairFrame {
  const k = Math.max(0, Math.min(1, p));
  // (in and out: up over the first fifth, held, and down over the last fifth)
  const env = k < 0.2 ? k / 0.2 : k > 0.8 ? (1 - k) / 0.2 : 1;
  const f: FlairFrame = { row: null, at: 0, lift: 0, dx: 0, tilt: 0, scale: 1, alpha: 1 };
  switch (pose) {
    case 'jolt':
      return { ...f, row: 'hurt', at: (Math.floor(k * 12) % 2) * 0.6, dx: (jitter % 2 ? 1.5 : -1.5) * env, lift: env };
    case 'salute':
      return { ...f, row: 'defend', at: 1, lift: 2 * env, tilt: -0.04 * env };
    case 'flex':
      return { ...f, row: 'attack', at: 0.25, scale: 1 + 0.14 * env, lift: env };
    case 'cast':
      return { ...f, row: 'attack', at: k, lift: 4 * env };
    case 'shoot':
      return { ...f, row: 'attack', at: Math.min(1, k * 1.6), tilt: -0.16 * env, lift: env };
    case 'rattle':
      return { ...f, row: 'hurt', at: 0.5, lift: (jitter % 2 ? 1.5 : 0) * env, dx: (jitter % 3) - 1 };
    case 'howl':
      return { ...f, row: 'attack', at: 0, tilt: -0.22 * env, lift: 3 * env };
    case 'pray':
      return { ...f, tilt: 0.08 * env * (k < 0.5 ? 1 : 1 - (k - 0.5) * 2), lift: 2 * env * (k > 0.5 ? 1 : 0) };
    case 'vanish':
      return { ...f, alpha: k < 0.15 ? 1 - k / 0.15 : k < 0.55 ? 0 : Math.min(1, (k - 0.55) / 0.2) };
    case 'hop':
      return { ...f, lift: Math.abs(Math.sin(k * Math.PI * 2)) * 7 * env };
    case 'float':
      return { ...f, lift: 9 * env, tilt: 0.03 * Math.sin(k * Math.PI * 2) };
    case 'stomp':
      return { ...f, row: 'attack', at: k < 0.4 ? 0 : 1, lift: k < 0.4 ? Math.sin((k / 0.4) * Math.PI) * 9 : 0, dx: k > 0.4 && k < 0.6 ? (jitter % 2 ? 1.5 : -1.5) : 0 };
  }
}
