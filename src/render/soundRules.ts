// The rules behind the battle's sound, kept free of Web Audio and the DOM so the tests can check them: which sounds a
// tick's events call for (`cuesFor`), and the mixing that keeps a busy fight from turning to noise (`Mixer`: a
// cooldown per sound, a limit on how many play at once, a little random pitch, and quieter at ×2 speed). The sounds
// themselves are made in `sound.ts`.

import type { Battle, BattleEvent, Unit } from '../sim/battle';
import { defOf } from '../sim/battle';
import { keyOfKit, kitOf, ultKeyOf } from '../sim/abilities';
import type { Shot } from '../sim/units';
import { BIG_FOE_HP } from './skillFx';
import { heavyShot } from './heavyShotRules';
import { SPELL_ELEMENT, deathKind, impactElement, isBackstab, missileOf, skillElement, type Element } from './fxRules';
import { soundOf } from '../sim/spellSounds';

/** Every sound the page can make. The first group is the page's own (taps, summons, stingers); the rest are the fight's. */
export type Cue =
  | 'tap' | 'summon' | 'merge' | 'coin' | 'star' | 'levelUp' | 'boom' | 'victory' | 'defeat' | 'skill' | 'spell'
  // blows: the swing, then what it lands as
  | 'swingLight' | 'swingSword' | 'swingHeavy' | 'swingSpear' | 'swingFist'
  | 'hitLight' | 'hitSword' | 'hitHeavy' | 'hitBone' | 'hitFist' | 'hitSpear' | 'crit' | 'block' | 'miss'
  // shots
  | 'bow' | 'arrowFly' | 'arrowHit' | 'gun' | 'shell' | 'bulletHit' | 'throwBone' | 'boneClatter'
  // the elements
  | 'fireWhoosh' | 'fireBoom' | 'frostCrack' | 'frostShatter' | 'crackle' | 'thunder' | 'holyChime' | 'shadowHum' | 'poisonHiss' | 'rustle'
  | 'windGust' | 'earthRumble' | 'meteorFall' | 'arrowRain'
  // help
  | 'heal' | 'shieldHum' | 'horn' | 'pipes'
  // moves and traps
  | 'dash' | 'blink' | 'trap'
  // big moments (`kingCast` and `kingSpell` hold the mix's voices for a king's spell's own rendered sounds: `spellSfx.ts`)
  | 'ultimate' | 'bossSkill' | 'kingCast' | 'kingSpell'
  // an ultimate's moment (ULT-EPIC, `ultMoment.ts`): the band slashing across, and the blow landing
  | 'ultSlash' | 'ultImpact'
  // a boss's signature attack (BOSS-BIG, `bossFx.ts`): its windup's sting, and its blow landing, both darker than the ultimate's
  | 'bossSlash' | 'bossImpact'
  // the summoning hall's build-up and stinger, and a ribbon slamming in
  | 'riseSummon' | 'stingSummon' | 'slam'
  // deaths
  | 'deathBones' | 'deathBurn' | 'deathThud' | 'deathStone' | 'deathBlood' | 'deathLight'
  // the tower: footsteps on the stairs, a twist's reveal (dark or bright), an elite's sting, a relic set's chime (two pieces, three)
  | 'steps' | 'twistCurse' | 'twistBlessing' | 'eliteSting' | 'setChime2' | 'setChime3'
  // the menus: coins from a recycle and from a claim, a lucky hire's sparkle, an auto-replay's start, stop and finish
  | 'coinRecycle' | 'coinClaim' | 'sparkle' | 'autoStart' | 'autoStop' | 'autoDone'
  // the cinematics' stings, for any scene to reuse: a boss arriving, and a victory
  | 'sceneBoss' | 'sceneVictory'
  // the cinematics' shot language (CINE-001, `cineShots.ts`): a voice's blips under its words, a smash cut's hit, a whoosh through a
  // flash or a snap zoom, a swell under a reveal
  | 'blipQuill' | 'blipHero' | 'blipBoss' | 'blipBeast' | 'blipKing' | 'blipGoat' | 'cineHit' | 'cineWhoosh' | 'cineSwell'
  // the Assault's holds (HOLD-SOUND, `holdSound.ts`): a gate, a wall and a drum struck, the ram's head, a gate and a wall broken, a ladder
  // up and thrown down, the trebuchet let go, a keg's fuse, a weak point found, the great horn, a drum silenced, the wolves, the keep
  // falling, the host marching out, the Last Hold's dread and the War's end
  | 'gateHit' | 'wallHit' | 'drumHit' | 'ramHit' | 'gateBreak' | 'wallBreak' | 'ladderUp' | 'ladderDown' | 'trebLoose' | 'fuse'
  | 'weakPoint' | 'greatHorn' | 'drumSilenced' | 'wolfHowl' | 'keepFall' | 'hostMarch' | 'lastHold' | 'warEnd'
  // a hand-fired ultimate's three seconds (BATTLE-POLISH): the power gathering through its opening, and the slow beat after the blow
  | 'ultCharge' | 'ultSlow'
  // the menus: the rune bench's pull bar sliding, two runes merging, a rune set on a hero; a ledger's page turned (the Castle's views, the
  // Summoning tab's nearest row)
  | 'runeSlide' | 'runeMerge' | 'runeSet' | 'ledger'
  // a duel made a show (DUEL-SHOW, `duelShow.ts`): the two walking into the ring, the crowd cheering a blow, the tug-of-war bar swinging
  | 'duelWalk' | 'crowdCheer' | 'tugSwing';

/** How a sound mixes. `gap`: least ms (real time) between two of it. `ms`: how long it rings, which is how long it holds
 *  its voices. `weight`: voices it uses. `prio`: 0 may be dropped first when the mix is full, 3 always plays. `gain`: its
 *  level against the rest, set by measuring each cue's loudness against its family's target (`tools/audio-mix/targets.mjs`,
 *  `docs/notes/audio-mix.md`); the quietest synthesised voices (a miss, a rustle, a gust of wind) need the most. */
export interface CueSpec {
  gap: number;
  ms: number;
  weight: number;
  prio: 0 | 1 | 2 | 3;
  gain: number;
}

const c = (gap: number, ms: number, weight: number, prio: 0 | 1 | 2 | 3, gain = 1): CueSpec => ({ gap, ms, weight, prio, gain });

export const CUES: Record<Cue, CueSpec> = {
  tap: c(60, 60, 1, 1, 3.13),
  summon: c(60, 600, 2, 2, 1),
  merge: c(60, 900, 3, 2, 0.8),
  coin: c(80, 400, 1, 1, 1.14),
  star: c(120, 300, 2, 1, 0.94),
  levelUp: c(200, 700, 3, 2, 0.91),
  boom: c(0, 1000, 3, 3, 0.92),
  victory: c(0, 1500, 4, 3, 0.94),
  defeat: c(0, 2000, 4, 3, 0.82),
  skill: c(150, 400, 3, 1, 0.8),
  spell: c(200, 400, 2, 1, 0.8),
  steps: c(300, 600, 2, 1, 1.44),
  twistCurse: c(400, 900, 2, 2, 0.86),
  twistBlessing: c(400, 900, 2, 2, 0.82),
  eliteSting: c(0, 1400, 3, 3, 0.96),
  sceneBoss: c(0, 3000, 2, 2, 0.77),
  sceneVictory: c(0, 3000, 2, 2, 0.95),
  // (the blips are faint on purpose: a texture under the words, never a beep)
  blipQuill: c(45, 60, 1, 0, 0.35),
  blipHero: c(45, 70, 1, 0, 0.4),
  blipBoss: c(60, 110, 1, 0, 0.45),
  blipBeast: c(60, 100, 1, 0, 0.4),
  blipKing: c(45, 80, 1, 0, 0.4),
  blipGoat: c(90, 120, 1, 0, 0.35),
  cineHit: c(150, 900, 3, 3, 0.9),
  // (FIX-SOUND: about as loud as a gust of wind: it sat 24 dB under the hit it goes with, not to be heard)
  cineWhoosh: c(150, 500, 2, 2, 8.9),
  cineSwell: c(400, 2600, 2, 2, 0.8),
  setChime2: c(0, 1200, 3, 2, 0.76),
  setChime3: c(0, 1800, 4, 3, 0.71),
  coinRecycle: c(100, 600, 2, 1, 0.94),
  coinClaim: c(100, 800, 2, 1, 0.99),
  sparkle: c(150, 900, 2, 1, 1.62),
  autoStart: c(0, 400, 1, 2, 2.67),
  autoStop: c(0, 600, 2, 2, 1.85),
  autoDone: c(0, 1000, 3, 2, 0.87),
  runeSlide: c(120, 300, 1, 1, 4.3),
  runeMerge: c(60, 900, 3, 2, 1.74),
  runeSet: c(60, 600, 2, 2, 2.29),
  ledger: c(150, 350, 1, 1, 4.27),
  // (DUEL-SHOW: the walk-in plays once; the crowd's cheers and the bar's swing are kept apart so a flurry of blows is one roar)
  duelWalk: c(0, 1700, 2, 2, 1.24),
  crowdCheer: c(700, 1100, 2, 1, 2.54),
  tugSwing: c(500, 500, 1, 1, 2),

  // (the holds: the blows on the structures are many and soft, never dropped behind a fight's own; the news of the battle always plays)
  gateHit: c(260, 300, 2, 1, 1.22),
  wallHit: c(260, 300, 2, 1, 1.48),
  drumHit: c(260, 400, 2, 1, 0.94),
  ramHit: c(300, 700, 3, 2, 0.83),
  gateBreak: c(0, 1400, 4, 3, 0.91),
  wallBreak: c(0, 1500, 4, 3, 1),
  ladderUp: c(200, 500, 2, 2, 2.04),
  ladderDown: c(200, 600, 2, 2, 1.86),
  trebLoose: c(300, 900, 3, 2, 1.45),
  fuse: c(300, 1200, 2, 2, 2.72),
  // (FIX-SOUND: a gap, now a boss's weakness calls it: some are struck blow after blow)
  weakPoint: c(2500, 1200, 3, 3, 1.72),
  greatHorn: c(0, 2400, 4, 3, 0.68),
  drumSilenced: c(0, 1300, 3, 3, 0.76),
  wolfHowl: c(600, 1800, 2, 2, 1.05),
  keepFall: c(0, 3000, 5, 3, 0.82),
  hostMarch: c(0, 2000, 3, 3, 1.08),
  lastHold: c(0, 3200, 4, 3, 0.71),
  warEnd: c(0, 4200, 5, 3, 1),
  ultCharge: c(0, 1450, 3, 3, 1.05),
  ultSlow: c(0, 700, 2, 3, 1.29),

  swingLight: c(110, 120, 1, 0, 0.8),
  // (FIX-SOUND: the fight mutes it; an ultimate's cut calls it, and it was as good as silent there)
  swingSword: c(110, 160, 1, 0, 7),
  swingHeavy: c(160, 320, 2, 1, 1.91),
  swingSpear: c(130, 140, 1, 0, 0.8),
  swingFist: c(110, 100, 1, 0, 0.8),
  hitLight: c(80, 150, 2, 1, 1.07),
  hitSword: c(80, 200, 2, 1, 0.7),
  hitHeavy: c(120, 400, 3, 2, 0.61),
  hitBone: c(80, 200, 2, 1, 0.63),
  hitFist: c(80, 200, 2, 1, 0.57),
  hitSpear: c(80, 160, 2, 1, 0.89),
  crit: c(100, 500, 3, 2, 0.8),
  block: c(120, 300, 2, 2, 0.89),
  miss: c(150, 150, 1, 0, 8),

  bow: c(90, 200, 2, 1, 0.85),
  arrowFly: c(90, 250, 1, 0, 3.6),
  arrowHit: c(70, 100, 1, 0, 1.71),
  gun: c(120, 300, 3, 2, 1.17),
  shell: c(150, 200, 1, 0, 1),
  bulletHit: c(100, 200, 1, 0, 2.07),
  throwBone: c(110, 250, 1, 0, 3.39),
  boneClatter: c(100, 350, 2, 1, 2.64),

  fireWhoosh: c(200, 400, 2, 1, 5.73),
  fireBoom: c(140, 600, 3, 2, 0.94),
  frostCrack: c(140, 250, 2, 1, 1.91),
  frostShatter: c(140, 300, 3, 2, 1.54),
  crackle: c(120, 350, 2, 1, 1.82),
  thunder: c(300, 1000, 3, 2, 1.05),
  holyChime: c(140, 800, 3, 1, 0.61),
  shadowHum: c(200, 700, 2, 1, 1.4),
  poisonHiss: c(160, 450, 2, 1, 1.61),
  rustle: c(160, 350, 2, 0, 8),
  windGust: c(200, 500, 2, 1, 8),
  earthRumble: c(200, 800, 2, 2, 1.65),
  meteorFall: c(0, 900, 2, 3, 1.4),
  arrowRain: c(300, 700, 2, 1, 6.12),

  heal: c(150, 500, 3, 1, 0.97),
  shieldHum: c(250, 600, 2, 1, 0.81),
  horn: c(400, 700, 2, 2, 1.42),
  pipes: c(400, 600, 2, 1, 2.03),

  dash: c(120, 250, 1, 0, 1.93),
  blink: c(150, 250, 2, 1, 1.46),
  trap: c(200, 300, 2, 1, 1.11),

  ultimate: c(600, 1400, 6, 3, 1.34),
  bossSkill: c(500, 900, 4, 3, 1.43),
  ultSlash: c(0, 700, 3, 3, 2.49),
  ultImpact: c(0, 1400, 5, 3, 1),
  bossSlash: c(0, 900, 3, 3, 1.6),
  bossImpact: c(0, 1600, 5, 3, 1),
  kingCast: c(0, 600, 2, 3),
  kingSpell: c(0, 1200, 3, 3),

  riseSummon: c(0, 2300, 4, 3, 0.83),
  stingSummon: c(0, 1800, 4, 3, 0.85),
  slam: c(0, 700, 2, 3, 0.95),

  deathBones: c(140, 600, 3, 2, 0.99),
  deathBurn: c(160, 900, 3, 2, 2.02),
  deathThud: c(160, 600, 3, 2, 0.8),
  deathStone: c(160, 600, 3, 2, 0.82),
  deathBlood: c(140, 500, 2, 1, 0.89),
  deathLight: c(160, 700, 2, 1, 1.69),
};

/** One sound to make: `delay` ms after the event (a meteor's boom is when it lands), `gain` on top of the sound's own. */
export interface Cued {
  cue: Cue;
  delay?: number;
  gain?: number;
}

/* ------------------------------------------------------------------ events to sounds */

/** The element's own sound, for a spell, a skill's wind-up or a hit of that element. */
function elementCue(el: Element): Cue {
  switch (el) {
    case 'fire': return 'fireWhoosh';
    case 'ice': return 'frostCrack';
    case 'lightning': return 'crackle';
    case 'light': return 'holyChime';
    case 'dark': return 'shadowHum';
    case 'forest': return 'rustle';
    case 'poison': return 'poisonHiss';
    case 'earth': return 'earthRumble';
    case 'wind': return 'windGust';
    case 'blood': return 'swingHeavy';
  }
}

export type Weight = 'light' | 'sword' | 'heavy' | 'spear' | 'fist' | 'bone';

/** How a fighter's weapon sounds, from its name (the same split the slashes use): clubs, axes and claws are heavy, spears
 *  thrust, fists thump, the skeletons clack, daggers and claws of the quick are light, and the rest are swords. */
export function weightOf(name: string): Weight {
  if (/skeleton/i.test(name)) return 'bone';
  if (/ogre|brute|minotaur|warlord|demon lord|boar|werewolf|barbarian|treant|forest boss|gorgon|juggernaut|tyrant|siege bot|shambler|dire wolf/i.test(name)) return 'heavy';
  if (/monk/i.test(name)) return 'fist';
  if (/spear|peasant|yamabushi|staff|cleric|lancer|dragoon/i.test(name)) return 'spear';
  if (/kunoichi|karasu|kitsune|imp|assassin|illusionist|decoy|reaper|arc blade|buccaneer|mercenary/i.test(name)) return 'light';
  return 'sword';
}

const SWING: Record<Weight, Cue> = { light: 'swingLight', sword: 'swingSword', heavy: 'swingHeavy', spear: 'swingSpear', fist: 'swingFist', bone: 'swingSword' };
const HIT: Record<Weight, Cue> = { light: 'hitLight', sword: 'hitSword', heavy: 'hitHeavy', spear: 'hitSpear', fist: 'hitFist', bone: 'hitBone' };
const DEATH = { bones: 'deathBones', burn: 'deathBurn', thud: 'deathThud', stone: 'deathStone', blood: 'deathBlood', light: 'deathLight' } as const;

/** The sound a shot makes as it leaves, from its kind and shooter. The kind is the event's own: a melee hero's ultimate can
 *  throw one too (the Queen Dragoon's), and a hero with no shot of its own broke the sound and froze the fight. */
function leaving(unit: Unit, shot: Shot): Cued[] {
  const great = heavyShot(unit.def, shot);
  if (great?.leaves) return [...great.leaves];
  const m = missileOf(shot, defOf(unit).name);
  if (m.look === 'arrow') return [{ cue: 'bow' }, { cue: 'arrowFly', delay: 40 }];
  if (m.look === 'bone') return [{ cue: 'throwBone' }];
  if (m.look === 'tracer') return [{ cue: 'gun' }, { cue: 'shell', delay: 260 }];
  return [{ cue: elementCue(m.el), gain: 0.8 }];
}

/** How long after the doorway swap its event may be heard (ms: the tick it happened in, and the one after). */
export const DOORWAY_MS = 200;
/** Whether a swap just made was the doorway one (`unjam` in `battle.ts`): it stamps the two with the battle's time (`swapAt`); a kit's or
 *  a spell's swap does not. */
export function isDoorwaySwap(b: Pick<Battle, 't' | 'units'>, id: number): boolean {
  const at = b.units.find((x) => x.id === id)?.swapAt;
  return at !== undefined && b.t - at >= 0 && b.t - at <= DOORWAY_MS;
}

/** The skills cast in one tick, by caster (`castsOf`): a cast's own hits come before its `skill` event, so a hit looks its skill up here. */
export function castsOf(events: readonly BattleEvent[]): Map<number, string> {
  const m = new Map<number, string>();
  for (const e of events) if (e.kind === 'skill') m.set(e.by, e.name);
  return m;
}

/** The sounds one battle event calls for. `b` is the battle just stepped (for who is who); `casts` the tick's casts (`castsOf`), so a skill's
 *  hit sounds in that skill's element and not its caster's first skill's. */
export function cuesFor(b: Battle, e: BattleEvent, casts?: ReadonlyMap<number, string>): Cued[] {
  const unit = (id: number) => b.units.find((x) => x.id === id);
  switch (e.kind) {
    case 'swing': {
      const by = unit(e.by);
      if (!by || defOf(by).shot) return [];
      const w = weightOf(defOf(by).name);
      // Cinematic filter: mute repetitive generic melee swings (light, sword, spear, fist) to keep the battle mix clear;
      // heavy windups (ogres, minotaurs, brutes) keep their impactful swoosh.
      return w === 'heavy' ? [{ cue: SWING[w] }] : [];
    }
    case 'shot': {
      const by = unit(e.by);
      return by ? leaving(by, e.shot) : [];
    }
    case 'dodge':
      return [{ cue: 'miss' }];
    case 'boom':
      return [{ cue: 'fireBoom', gain: 0.9 }];
    // (BOSS-BIG: a boss's signature: its windup's dark sting, its blow's deep boom; a fizzle is quiet)
    case 'bossSig':
      return e.phase === 'warn' ? [{ cue: 'bossSlash' }] : e.phase === 'land' ? [{ cue: 'bossImpact' }] : [];
    case 'hazard':
      // (the living land: a strike is heard as it goes off; the river's current and a spring's welling are quiet)
      if (e.phase !== 'go') return [];
      return e.what === 'flare' ? [{ cue: 'fireWhoosh', gain: 0.7 }]
        : e.what === 'rockfall' || e.what === 'stampede' ? [{ cue: 'boom', gain: 0.7 }]
        : e.what === 'geyser' ? [{ cue: 'poisonHiss', gain: 0.7 }]
        : e.what === 'spikes' || e.what === 'blades' ? [{ cue: 'block', gain: 0.6 }]
        : e.what === 'lightning' ? [{ cue: 'thunder', gain: 0.8 }]
        : e.what === 'grasp' ? [{ cue: 'shadowHum', gain: 0.6 }]
        : e.what === 'spring' ? [{ cue: 'holyChime', gain: 0.5 }]
        : [];
    // (LIVING-FIELDS: a trap springs, `fieldTraps.ts`; deep mud and a totem are quiet)
    case 'fieldTrap':
      return e.what === 'spikes' || e.what === 'snare' ? [{ cue: 'trap', gain: 0.8 }]
        : e.what === 'ward' ? [{ cue: 'crackle', gain: 0.8 }]
        : e.what === 'brambles' ? [{ cue: 'rustle', gain: 0.6 }]
        : e.what === 'bog' ? [{ cue: 'poisonHiss', gain: 0.5 }]
        : e.what === 'cracked' ? [{ cue: 'frostCrack', gain: 0.7 }]
        : e.what === 'thin' ? [{ cue: 'frostShatter', gain: 0.8 }]
        : e.what === 'brazier' ? [{ cue: 'fireBoom', gain: 0.7 }]
        : [];
    // (STATUS-FX: a frozen fighter's ice shatters)
    case 'shatter':
      return [{ cue: 'frostShatter', gain: 0.8 }];
    case 'hit': {
      const by = unit(e.by);
      const to = unit(e.to);
      if (!to) return [];
      const out: Cued[] = [];
      if (!by) {
        // (no `by` is the king's meteor: its boom is on the 'spell' event)
        if (e.killed) out.push({ cue: DEATH[deathKind(defOf(to).name, to.side)] });
        return out;
      }
      if (e.src === 'dot') {
        // (the ailment's own tick: a curse hums, fire whooshes; bleeds, poison and sparks are quiet under the fight, STATUS-FX)
        if (e.ail === 'curse') out.push({ cue: 'shadowHum', gain: 0.4 });
        else if (e.ail === undefined || e.ail === 'burn') out.push({ cue: 'fireWhoosh', gain: 0.35 });
        else if (e.ail === 'poison') out.push({ cue: 'poisonHiss', gain: 0.25 });
        else if (e.ail === 'shock') out.push({ cue: 'crackle', gain: 0.35 });
      } else if (e.src === 'skill') {
        const name = casts?.get(by.id) ?? keyOfKit(by);
        out.push({ cue: elementCue(skillElement(name)), gain: 0.7 });
      } else if (to.guardUntil !== undefined && to.guardUntil > b.t) {
        out.push({ cue: 'block' });
      } else if (defOf(by).shot) {
        const m = missileOf(defOf(by).shot!, defOf(by).name);
        const el = impactElement(m);
        const great = heavyShot(by.def, defOf(by).shot);
        if (great?.lands) out.push(...great.lands);
        else if (m.look === 'arrow') out.push({ cue: 'arrowHit' });
        else if (m.look === 'bone') out.push({ cue: 'boneClatter', gain: 0.6 });
        else if (m.look === 'tracer') out.push({ cue: 'bulletHit' });
        else out.push({ cue: el === 'fire' ? 'fireBoom' : el === 'ice' ? 'frostShatter' : elementCue(el), gain: el === 'fire' ? 0.5 : 0.8 });
      } else {
        out.push({ cue: HIT[weightOf(defOf(by).name)] });
      }
      // (a crit, or a blow from height, lands heavier still)
      if (e.heavy && e.src === 'blow') out.push({ cue: 'crit' });
      const backstab = by && to && isBackstab(by.facing, to.facing);
      if (backstab && e.killed) out.push({ cue: 'deathThud', gain: 1.25 });
      if (e.killed) out.push({ cue: DEATH[deathKind(defOf(to).name, to.side)], delay: 40, gain: to.maxHp >= BIG_FOE_HP ? 1.4 : 1 });
      return out;
    }
    case 'skill': {
      const by = unit(e.by);
      const kit = by ? kitOf(by) : undefined;
      if (kit?.ultimate && by && ultKeyOf(by) === e.name) return [{ cue: 'ultimate' }];
      const el = skillElement(e.name);
      const out: Cued[] = [{ cue: elementCue(el), gain: 0.8 }];
      if (by && by.side === 'foe' && by.maxHp >= BIG_FOE_HP) out.push({ cue: 'bossSkill', delay: 60 });
      if (el === 'light' || el === 'earth') out.push({ cue: 'shieldHum', delay: 80, gain: 0.6 });
      return out;
    }
    case 'dash':
      return [{ cue: 'dash' }];
    case 'blink':
      return [{ cue: 'blink' }];
    // (the movement toolkit, RPG-SPELLS batch 1: the shared cues until the rendered `mv-` sounds of the design's section 6.4)
    case 'shove':
      return [{ cue: 'windGust', gain: 0.7 }];
    case 'launch':
      return [{ cue: 'windGust' }, { cue: 'earthRumble', delay: e.ms, gain: 0.8 }];
    case 'slam':
      return [{ cue: 'hitHeavy', gain: 0.9 }];
    case 'fall':
      return [{ cue: 'deathThud', gain: 0.6 }];
    case 'burrow':
      return [{ cue: 'earthRumble', gain: e.phase === 'up' ? 1.1 : 0.7 }];
    case 'swap':
      // (HOLD-SOUND: a blocked hero and its shooter changing places in a doorway (`unjam`, which stamps both with the moment) is two
      //  pairs of feet shuffling past each other, not a spell's blink)
      if (isDoorwaySwap(b, e.a)) return [{ cue: 'steps', gain: 0.6 }];
      return [{ cue: 'blink' }, { cue: 'blink', delay: 80, gain: 0.8 }];
    case 'aura':
      return [{ cue: 'shieldHum', gain: 0.7 }];
    case 'wallBreak':
      return [{ cue: 'frostShatter' }];
    case 'revive':
      return [{ cue: 'heal' }, { cue: 'holyChime', delay: 120 }];
    case 'area':
      // (the meteor whistles down and lands with a boom `ms` later; a volley rains)
      return e.id === 'meteor'
        ? [{ cue: 'meteorFall', delay: Math.max(0, e.ms - 850) }, { cue: 'fireBoom', delay: e.ms, gain: 1.5 }, { cue: 'thunder', delay: e.ms + 60, gain: 0.8 }]
        : [{ cue: 'arrowRain' }, { cue: 'arrowHit', delay: Math.max(0, e.ms - 100), gain: 0.8 }];
    case 'arc':
      return [{ cue: 'crackle' }];
    case 'trap':
      return [{ cue: 'trap' }];
    case 'zone':
      return [{ cue: 'fireWhoosh', gain: 0.6 }];
    case 'spell':
      return spellCues(e.id);
    case 'heal':
      return e.amount > 0 ? [{ cue: 'heal' }] : [];
    case 'gaze':
      return [{ cue: 'shadowHum', gain: 0.8 }];
    // (BATTLE-FEEL: ground a skill lays, in its own voice; its going again is quiet)
    case 'terrain':
      return e.ms > 0 ? terrainCue(e.what) : [];
    // (BATTLE-FEEL: a skill's mark on a fighter that changes what it does is heard; the quiet bookkeeping marks are not)
    case 'mark':
      return markCue(e.what);
    // (FIX-SOUND: a boss's weakness struck, the "Weakness!" over it: its own two notes, made for a weak point found and never called)
    case 'weakness':
      return [{ cue: 'weakPoint', gain: 0.8 }];
    // (a ward or a boss's ladder turns an ailment aside: the soft ring of a block)
    case 'immune':
      return [{ cue: 'block', gain: 0.5 }];
    case 'song':
      return [{ cue: 'pipes' }];
    case 'banner':
      return [{ cue: 'horn' }];
    case 'haste':
      return [];
    // (a combo: the five gather with the big sting, and the move lands with a boom and thunder; a tier skill's ring is a soft swell; a promotion chimes)
    case 'comboCast':
      return [{ cue: 'ultimate' }];
    case 'comboLand':
      return [{ cue: 'fireBoom', gain: 1.2 }, { cue: 'thunder', delay: 80, gain: 0.9 }];
    case 'duoCombo':
      return [{ cue: 'ultimate', gain: 0.8 }, { cue: 'holyChime', delay: 100, gain: 0.7 }];
    case 'decoyLog':
      return [{ cue: 'shadowHum', gain: 0.7 }, { cue: 'fireWhoosh', delay: 60, gain: 0.5 }];
    case 'wisp':
      return [{ cue: 'sparkle', gain: 0.6 }];
    // (TRAIT-PERKS: a perk's beat, in the voice of what it is; the small marks are quiet)
    case 'perk':
      return PERK_CUES[e.what] ?? [];
    case 'burst':
      return e.tone === 'tier' ? [{ cue: 'shieldHum', gain: 0.5 }] : [];
    case 'promote':
      return e.grade > 2 ? [{ cue: 'merge' }, { cue: 'holyChime', delay: 120 }, { cue: 'sparkle', delay: 260 }] : [{ cue: 'merge' }];
    case 'end':
      return [{ cue: e.won ? 'victory' : 'defeat' }];
    default:
      return [];
  }
}

/** The sound of ground a kit lays (BATTLE-FEEL): fire roars, thorns rustle, ice cracks, stone and statues rumble, wind gusts, light chimes,
 *  water rushes. */
export function terrainCue(what: string): Cued[] {
  switch (what) {
    case 'fire': return [{ cue: 'fireWhoosh', gain: 0.6 }];
    case 'thorns': return [{ cue: 'rustle', gain: 0.7 }];
    case 'ice': return [{ cue: 'frostCrack', gain: 0.7 }];
    case 'stone': case 'rampart': case 'statue': return [{ cue: 'earthRumble', gain: 0.6 }];
    case 'wind': return [{ cue: 'windGust', gain: 0.6 }];
    case 'light': return [{ cue: 'holyChime', gain: 0.5 }];
    case 'flood': return [{ cue: 'windGust', gain: 0.5 }];
    default: return [];
  }
}

/** The sound of a kit's mark (BATTLE-FEEL): the ones that change how a fighter acts (turned to stone, frightened, changed into a beast,
 *  charged with lightning, hexed) are heard; the rest are left to the fight's own sounds. */
export function markCue(what: string): Cued[] {
  switch (what) {
    case 'stone': return [{ cue: 'deathStone', gain: 0.5 }];
    case 'fear': return [{ cue: 'shadowHum', gain: 0.7 }];
    case 'polymorph': case 'puppet': return [{ cue: 'blink', gain: 0.7 }];
    case 'charged': return [{ cue: 'crackle', gain: 0.6 }];
    case 'curse': case 'brand': case 'condemned': case 'edict': return [{ cue: 'shadowHum', gain: 0.5 }];
    case 'ward': case 'angel': case 'shield': case 'scales': return [{ cue: 'shieldHum', gain: 0.6 }];
    case 'acid': return [{ cue: 'poisonHiss', gain: 0.6 }];
    default: return [];
  }
}

/** The king's spells' synthesised cues: each in its own element's voice. Their rendered sounds (`spellSfx.ts`) play instead
 *  once decoded; these stand in until then, or where a browser cannot decode the files. */
export function spellCues(id: keyof typeof SPELL_ELEMENT): Cued[] {
  switch (id) {
    case 'heal': return [{ cue: 'heal' }];
    case 'shield': return [{ cue: 'shieldHum' }, { cue: 'holyChime', gain: 0.5, delay: 100 }];
    // (its fall and boom come from its own `area` event, timed to the landing: played here too, the fall rang twice)
    case 'meteor': return [];
    case 'chain': return [{ cue: 'crackle' }, { cue: 'thunder', delay: 120, gain: 0.7 }];
    case 'frost': return [{ cue: 'frostCrack' }, { cue: 'frostShatter', delay: 160 }];
    case 'rally': return [{ cue: 'horn' }, { cue: 'fireWhoosh', gain: 0.6 }];
    case 'quake': return [{ cue: 'earthRumble', gain: 1.4 }];
    case 'smite': return [{ cue: 'holyChime' }, { cue: 'thunder', delay: 80, gain: 0.8 }];
    case 'resurrect': return [{ cue: 'holyChime' }, { cue: 'heal', delay: 200 }];
    case 'haste': return [{ cue: 'windGust' }];
    case 'poison': return [{ cue: 'poisonHiss', gain: 1.2 }];
    case 'cleanse': return [{ cue: 'holyChime' }, { cue: 'heal', delay: 150, gain: 0.7 }];
    // (the blink event plays its own cue)
    case 'blink': return [];
    case 'hex': return [{ cue: 'shadowHum' }];
    case 'lance': return [{ cue: 'holyChime' }, { cue: 'thunder', delay: 60, gain: 0.7 }];
    case 'renewal': return [{ cue: 'heal' }];
    case 'deepfreeze': return [{ cue: 'frostCrack' }, { cue: 'frostShatter', delay: 200, gain: 0.6 }];
    case 'warcry': return [{ cue: 'horn' }];
    case 'bulwark': return [{ cue: 'shieldHum' }, { cue: 'earthRumble', gain: 0.6 }];
    case 'wolves': return [{ cue: 'windGust', gain: 0.8 }, { cue: 'shadowHum', gain: 0.5, delay: 100 }];
    // (each meteor's fall and boom come from its own `area` event)
    case 'starfall': return [{ cue: 'fireWhoosh', gain: 0.5 }];
    // (a school's new spell borrows its cue: KING-SPELLS batch 4)
    default: return spellCues(soundOf(id));
  }
}

/* ------------------------------------------------------------------ the mix */

/** How loud and how high one play of a sound is. */
export interface Voice {
  gain: number;
  /** A multiplier on the sound's pitch (1 = as written). */
  pitch: number;
}

/** Quieter at ×2: the gain is divided by this much per extra speed step. */
export const SPEED_HUSH = 0.4;
/** The most random pitch change either way (a share). */
export const PITCH_JITTER = 0.07;
/** A sound of priority 0 is dropped once the mix is this full; priority 1 at `FULL`; priority 2 at `FULL` + `HEADROOM`. */
const BUSY = 0.65;
const FULL = 1;
const HEADROOM = 0.5;

/** The furthest ahead a cue is asked for (ms): longer than any delay in the game. */
const LONGEST_DELAY_MS = 6000;

export class Mixer {
  /** When each cue last started, the newest few (a cue asked for with a delay starts later than one asked for after it). */
  private starts = new Map<Cue, number[]>();
  /** The sounds ringing or still to start: from when to when each holds its voices (ms) and how many. */
  private live: { start: number; end: number; weight: number }[] = [];

  /** `limit`: the voices that may ring at once. `rand`: 0 to 1 (the renderer's own; a test passes a fixed one). */
  constructor(
    private limit = 14,
    private rand: () => number = Math.random,
  ) {}

  /** The voices in use at `now` (ms). FIX-SOUND: `now` may be a moment still to come (a meteor's boom, asked for as it starts to fall). It used
   *  to let go of everything that would have ended by then, sounds still ringing now among them, so a delayed cue emptied the mix and
   *  the next cues piled up; and a sound still to start was counted as ringing already. */
  load(now: number): number {
    // (only what ended well before any moment asked about is forgotten: no cue is asked for so far ahead)
    this.live = this.live.filter((v) => v.end > now - LONGEST_DELAY_MS);
    return this.live.reduce((n, v) => n + (v.start <= now && v.end > now ? v.weight : 0), 0);
  }

  /** Asks to play `cue` at `now` (ms, real time) at fight speed `speed`; null if it is held back (too soon after the same
   *  sound, or the mix is full of louder ones), else its gain and pitch. `gain` is the caller's own scale. */
  request(cue: Cue, now: number, speed = 1, gain = 1): Voice | null {
    const spec = CUES[cue];
    // (faster fights fire more events a second: the gap grows with the speed)
    const gap = spec.gap * (1 + 0.5 * (Math.max(1, speed) - 1));
    // (FIX-SOUND: too near any start of the same cue, before it or after. Told by the last start alone, one still to come held back every
    //  other of its kind until it had sounded: no explosion was heard for the second a meteor took to fall)
    const starts = this.starts.get(cue) ?? [];
    if (starts.some((at) => Math.abs(now - at) < gap)) return null;
    const used = this.load(now);
    const room = spec.prio === 0 ? BUSY : spec.prio === 1 ? FULL : spec.prio === 2 ? FULL + HEADROOM : Infinity;
    if (used + spec.weight > this.limit * room && used > 0) return null;
    this.starts.set(cue, [...starts.slice(-7), now]);
    this.live.push({ start: now, end: now + spec.ms, weight: spec.weight });
    const hush = 1 / (1 + SPEED_HUSH * (Math.max(1, speed) - 1));
    return { gain: spec.gain * gain * hush, pitch: 1 + (this.rand() * 2 - 1) * PITCH_JITTER };
  }

  /** Forgets everything (a new fight). */
  reset(): void {
    this.starts.clear();
    this.live = [];
  }
}

/** How tense the fight is, 0 to 1, from the share of each side still standing: it climbs as either side thins out, so
 *  the battle music can quicken as the fight nears its end. */
export function intensityOf(b: Battle): number {
  let hero = 0, heroAll = 0, foe = 0, foeAll = 0;
  for (const u of b.units) {
    if (defOf(u).summon) continue;
    if (u.side === 'hero') { heroAll++; if (u.alive) hero++; }
    else { foeAll++; if (u.alive) foe++; }
  }
  const low = Math.min(heroAll ? hero / heroAll : 1, foeAll ? foe / foeAll : 1);
  return Math.max(0, Math.min(1, (0.75 - low) / 0.6));
}

/** TRAIT-PERKS: the cues of the perks' beats (`traitPerks.ts`): the big ones heard, the small marks (a plating, a pin, a sling) quiet. */
const PERK_CUES: Partial<Record<string, { cue: Cue; delay?: number; gain?: number }[]>> = {
  rise: [{ cue: 'earthRumble', gain: 0.8 }, { cue: 'shadowHum', delay: 120, gain: 0.7 }],
  poem: [{ cue: 'holyChime', gain: 0.8 }],
  conflux: [{ cue: 'thunder', gain: 0.8 }],
  twin: [{ cue: 'fireWhoosh', gain: 0.6 }],
  dusk: [{ cue: 'shadowHum' }],
  oath: [{ cue: 'block', gain: 0.8 }],
  standard: [{ cue: 'horn' }],
  risen: [{ cue: 'heal' }, { cue: 'holyChime', delay: 120 }],
  stampede: [{ cue: 'earthRumble', gain: 1.2 }, { cue: 'hitHeavy', delay: 200, gain: 0.8 }],
  weave: [{ cue: 'crackle' }],
  boom: [{ cue: 'fireBoom' }],
  sentry: [{ cue: 'shieldHum', gain: 0.6 }],
  regicide: [{ cue: 'horn' }, { cue: 'thunder', delay: 100, gain: 0.8 }],
  tide: [{ cue: 'windGust', gain: 0.6 }],
  broadside: [{ cue: 'fireBoom', gain: 1.2 }, { cue: 'fireBoom', delay: 160, gain: 0.9 }, { cue: 'fireBoom', delay: 320, gain: 0.7 }],
  thrall: [{ cue: 'shadowHum', gain: 0.8 }],
  cuts: [{ cue: 'hitHeavy', gain: 0.8 }],
  volley: [{ cue: 'arrowRain' }],
  overcast: [{ cue: 'crackle', gain: 0.8 }],
  circle: [{ cue: 'shieldHum' }],
  mirrors: [{ cue: 'blink' }, { cue: 'blink', delay: 90, gain: 0.8 }],
  roar: [{ cue: 'horn', gain: 0.7 }],
  kegBoom: [{ cue: 'fireBoom' }],
  shells: [{ cue: 'meteorFall', gain: 0.6 }, { cue: 'fireBoom', delay: 400 }],
  execute: [{ cue: 'hitHeavy' }],
  shadow: [{ cue: 'blink' }],
  hymn: [{ cue: 'pipes', gain: 0.8 }],
  rally: [{ cue: 'horn', gain: 0.8 }],
  onslaught: [{ cue: 'earthRumble' }, { cue: 'hitHeavy', delay: 80 }],
  anchor: [{ cue: 'holyChime' }, { cue: 'windGust', delay: 80, gain: 0.7 }],
  earthworks: [{ cue: 'earthRumble', gain: 0.8 }],
};
