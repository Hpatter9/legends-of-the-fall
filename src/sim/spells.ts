// The king's spell cards, King God Castle style: the one thing the player does during a fight. Mana fills slowly over
// the fight; a spell costs some and then has to cool down. Each spell also has a power rating (shown as pips in the spellbook; the power
// budget it once counted against went with the Schools of the Crown: `schools.ts` holds the loadout's rules now). Most work on a 3x3 of tiles, some on a shape of their own (OWNER-LIST C: `spellShapes.ts`); Rally, Earthquake, Battle Cry and Bulwark need no tile. `castSpell` is the only way in; it
// checks the mana, the cooldown and the tile, and leaves its events for the next tick to hand to the renderer.
//
// Pure rules: no Pixi, no DOM, no randomness (a cast does the same every time).

import { standable, tileAt } from './board';
import { CHARGE_MAX, mendUnit } from './abilities';
import { addUnit, apart, defOf, hurt, TICK_MS, unitAt, wayTo, type Battle, type BattleEvent, type Unit } from './battle';
import { AILMENT_SWITCH, burnFor, charmFor, chillFor, cleanse, curseFor, freezeFor, hasAil, isFrozen, poisonFor, shockFor, stunFor, tagged, unfear, ward } from './ailments';
import { raiseWall, wallAt } from './toolkit/walls';
import type { PassiveState } from './passiveHooks';
import { passiveCan, passiveCast, tickPassives } from './spellPassiveFx';
import { displace, moveMany } from './toolkit/move';
import { relicFoeSlow, relicMana, relicSpeed } from './relicFight';
import { perkSpeed, perkSpell, spellCost, spellHook, spellPower } from './traitPerks';
import { fallenHeroes, raiseFree } from './lives';
import { crownFree, crownSpend, keptCast, keptManaMult } from './keptFight';
import { inReach, reachOf, reachScale, type Reach } from './spellShapes';

export type SpellId =
  | 'heal' | 'meteor' | 'haste' | 'shield' | 'chain' | 'frost' | 'rally' | 'quake' | 'smite' | 'resurrect' | 'poison'
  | 'cleanse' | 'blink' | 'hex' | 'lance' | 'renewal' | 'deepfreeze' | 'warcry' | 'bulwark' | 'wolves' | 'starfall'
  // (KING-SPELLS batch 4: the schools' new spells)
  | 'firewall' | 'icewall' | 'shatter' | 'gale' | 'thunderclap' | 'snare' | 'charm' | 'foresight' | 'sunbeam' | 'venom' | 'mirage' | 'drain' | 'bonewall' | 'raisedead'
  // (KING-FIRST 1: the three starting schools' new spells, docs/design/king-first.md section 3)
  | 'shieldBash' | 'spearThrow' | 'pikeWall' | 'ironSkin' | 'unbroken'
  | 'ember' | 'hearthfire' | 'cinders' | 'flameLeap' | 'phoenix' | 'inferno' | 'heatHaze'
  | 'sunspark' | 'viperStrike' | 'radiance' | 'dawn'
  // (KING-FIRST 5: the other five schools' new spells)
  | 'iceShard' | 'frostArmour' | 'hail' | 'mendingFrost' | 'glacier' | 'absoluteZero' | 'spark' | 'squall' | 'staticShock' | 'seaSpray' | 'ballLightning' | 'eyeOfStorm' | 'thornDart' | 'rosewater' | 'briarLash' | 'thornMantle' | 'wilt' | 'gardensDue' | 'moonbeam' | 'fallingStar' | 'gravityWell' | 'comet' | 'timeSlip' | 'eclipse' | 'graveBolt' | 'boneSpear' | 'deathMark' | 'corpseBurst' | 'armyOfDead';

/** The mana bar's top, and what it gains each second. */
export const MANA_MAX = 10;
/** (half of what it was: a spell is a choice, not a habit). */
export const MANA_PER_SEC = 0.5;
/** The mana a fight starts with. KING-FIRST 6 (hand casting, the owner-approved design): 4, so the first Core spell is in hand as the foes
 *  close (2 before; the Mage Tower's top levels add more, `towerMana`). */
export const MANA_START = 4;

/** A hasted hero attacks and walks this much faster, for `HASTE_MS`. */
export const HASTE_MULT = 1.5;
export const HASTE_MS = 5000;
/** How long a meteor takes to fall, and the raw power it lands with (the foe's defence comes off). */
export const METEOR_MS = 900;
export const METEOR_POWER = 110;
/** The share of its health a heal gives back. */
export const HEAL_SHARE = 0.4;
/** A shield soaks this share of a hero's health, for `SHIELD_MS`. */
export const SHIELD_SHARE = 0.4;
export const SHIELD_MS = 6000;
/** Chain Lightning: raw power on the first foe, each jump this much of the one before, and how many jumps and how far. */
export const CHAIN_POWER = 70;
export const CHAIN_FALLOFF = 0.8;
export const CHAIN_JUMPS = 3;
export const CHAIN_REACH = 3;
/** Frost Nova: foes in the area stand frozen for `FREEZE_MS`, then move and strike at half speed until `SLOW_MS` from the cast. */
export const FREEZE_MS = 2000;
export const SLOW_MS = 6000;
export const SLOW_MULT = 0.5;
/** Rally: every hero's attack goes up by this much for `RALLY_MS`. */
export const RALLY_MULT = 1.25;
export const RALLY_MS = 8000;
/** Earthquake: foes standing this low or lower take this raw power. */
export const QUAKE_LOW = 1;
export const QUAKE_POWER = 60;
/** Smite: raw power on the sturdiest foe in the area. */
export const SMITE_POWER = 160;
/** Resurrect: the share of its health a fallen hero rises with. */
export const RESURRECT_SHARE = 0.5;
/** Poison Cloud: how long it lingers, how often it bites and how hard (defence does not count). */
export const POISON_MS = 6000;
export const POISON_EVERY = 1000;
export const POISON_DMG = 14;

/** Light Lance: raw power on every foe in the tapped tile's column. */
export const LANCE_POWER = 85;
/** Bulwark: every hero's shield soaks this share of its health, for `BULWARK_MS`. */
export const BULWARK_SHARE = 0.3;
export const BULWARK_MS = 6000;
/** Deep Freeze: the sturdiest foe in the area is held for `DEEPFREEZE_MS` and takes `BRITTLE_MULT` times from every blow until it thaws. */
export const DEEPFREEZE_MS = 4000;
/** Battle Cry: every hero's skill meter jumps by this much. */
export const WARCRY_CHARGE = 40;
/** Meteor Shower: five small meteors (a plus, two tiles out), one every `SHOWER_GAP` ms, each blasting a 3x3 for `SHOWER_POWER` raw. */
export const SHOWER_POWER = 55;
export const SHOWER_GAP = 300;
export const SHOWER_SPOTS: readonly (readonly [number, number])[] = [[0, 0], [-2, 0], [2, 0], [0, -2], [0, 2]];
/** Call the Wolves: this many Dire Wolves (a little tougher than the Beastmaster's) come up on free tiles in the area. */
export const WOLVES = 2;
export const WOLF_BOOST = { hp: 1.3, atk: 1.1 };
/** Cleanse: the share of its health a cleansed hero gains back. */
export const CLEANSE_HEAL = 0.15;
/** Blink: the most wounded hero leaps to the tapped tile and cannot be targeted for `BLINK_HIDE_MS`. */
export const BLINK_HIDE_MS = 1500;
/** Renewal: heroes in the area regain this share of their health every second for `RENEWAL_MS`. */
export const RENEWAL_SHARE = 0.08;
export const RENEWAL_MS = 8000;
/** Hex: foes in the area strike with this share of their attack for `HEX_MS`. */
export const HEX_MULT = 0.7;
export const HEX_MS = 8000;

export interface Spell {
  id: SpellId;
  name: string;
  text: string;
  cost: number;
  /** Before it can be cast again (ms). */
  cooldownMs: number;
  /** How strong it counts against the loadout's power budget. */
  power: number;
  /** Where it goes: the 3x3 around a tapped tile, or everywhere at once. */
  target: 'tile' | 'all';
  /** KING-FIRST: a Basic spell, free on a short cooldown, that gives `BASIC_MANA` back as it is cast. */
  basic?: true;
}

const sp = (id: SpellId, name: string, text: string, cost: number, cooldownMs: number, power: number, target: 'tile' | 'all' = 'tile'): Spell => ({ id, name, text, cost, cooldownMs, power, target });
/** KING-FIRST: a Basic spell (free, a 5 s cooldown, a mana back). */
const basic = (id: SpellId, name: string, text: string): Spell => ({ ...sp(id, name, text, 0, 5000, 1), basic: true });
/** The mana a Basic spell gives back as it is cast. */
export const BASIC_MANA = 1;

export const SPELLS: Record<SpellId, Spell> = {
  heal: sp('heal', 'Heal', 'Heroes in a 3x3 regain 40% of their health', 3, 6000, 2),
  meteor: sp('meteor', 'Meteor', 'A meteor blasts the foes in a diamond five tiles across', 5, 10000, 4),
  haste: sp('haste', 'Haste', 'Heroes in a 3x3 attack and move 50% faster for 5s', 3, 8000, 2),
  shield: sp('shield', 'Shield', 'Heroes in a 3x3 gain a shield worth 40% of their health for 6s', 3, 8000, 2),
  smite: sp('smite', 'Smite', 'A bolt of light strikes the foe on the tapped tile for great damage', 3, 8000, 3),
  chain: sp('chain', 'Chain Lightning', 'Lightning hits a foe in a 3x3, then leaps to three more, weaker each time', 4, 9000, 3),
  poison: sp('poison', 'Poison Cloud', 'A cloud on a 5x5 poisons foes inside it for 6s', 4, 12000, 3),
  frost: sp('frost', 'Frost Nova', 'Foes in the ring round the tapped tile freeze for 2s, then move and strike at half speed', 4, 12000, 3),
  rally: sp('rally', 'Rally', 'Every hero attacks 25% harder for 8s', 4, 14000, 3, 'all'),
  quake: sp('quake', 'Earthquake', 'The ground shakes: every foe on low ground takes damage', 5, 14000, 4, 'all'),
  resurrect: sp('resurrect', 'Resurrect', 'A fallen hero in a 3x3 rises with half its health', 5, 20000, 5),
  cleanse: sp('cleanse', 'Cleanse', 'Heroes in a 3x3 shake off every ailment and regain 15% of their health', 2, 8000, 1),
  blink: sp('blink', 'Blink', 'Your most wounded hero leaps to the tapped tile and cannot be targeted for 1.5s', 3, 12000, 2),
  hex: sp('hex', 'Hex', 'Foes in a cone opening up the board from the tapped tile strike 30% weaker for 8s', 3, 10000, 2),
  lance: sp('lance', 'Light Lance', 'A beam of light runs down a whole column and hits every foe in it', 4, 9000, 3),
  renewal: sp('renewal', 'Renewal', 'Heroes in a 3x3 regain 8% of their health every second for 8s. The first each fight also freezes every foe for 3s', 4, 14000, 3),
  deepfreeze: sp('deepfreeze', 'Deep Freeze', 'The sturdiest foe in a 3x3 is frozen for 4s and takes 30% more from every blow', 4, 12000, 3),
  warcry: sp('warcry', 'Battle Cry', 'Every hero\'s skill meter jumps by 40', 4, 14000, 3, 'all'),
  bulwark: sp('bulwark', 'Bulwark', 'Every hero gains a shield worth 30% of its health for 6s', 5, 16000, 4, 'all'),
  wolves: sp('wolves', 'Call the Wolves', 'Two wolves come up on free tiles in a 3x3 and fight for you', 5, 20000, 4),
  starfall: sp('starfall', 'Meteor Shower', 'Five small meteors rain round the tapped tile, one after another, each blasting a 3x3', 7, 18000, 5),
  // (KING-SPELLS batch 4: the schools' new spells, docs/notes/king-spells-b4.md)
  firewall: sp('firewall', 'Wall of Fire', 'A wall of fire three tiles wide burns the foes that stand in it or cross it for 6s', 4, 12000, 3),
  icewall: sp('icewall', 'Ice Wall', 'A wall of ice three tiles wide bars the foes\' way for 6s and chills those beside it', 3, 12000, 2),
  shatter: sp('shatter', 'Shatter', 'Foes in a cross of five tiles take a heavy blow, twice as heavy on a frozen or chilled foe', 4, 10000, 3),
  gale: sp('gale', 'Gale', 'A gust blown up the board in a cone from the tapped tile throws the foes in it two tiles back from your heroes', 3, 10000, 2),
  thunderclap: sp('thunderclap', 'Thunderclap', 'Thunder strikes every foe beside a hero and stuns it for 1s', 4, 12000, 3, 'all'),
  snare: sp('snare', 'Thorn Snare', 'Thorns run four tiles up the board from the tapped tile and hold the foes on them still for 3s', 3, 12000, 2),
  charm: sp('charm', 'Charm', 'The sturdiest foe in a 3x3 (never a boss) fights for you for 4s', 4, 14000, 3),
  foresight: sp('foresight', 'Foresight', 'Heroes in a 3x3 slip from sight for 2s: no foe can single them out', 3, 12000, 2),
  sunbeam: sp('sunbeam', 'Sunbeam', 'A beam of sun runs along the tapped row and burns every foe in it', 4, 9000, 3),
  venom: sp('venom', 'Venom Fang', 'The sturdiest foe in a 3x3 is bitten and poisoned three times over', 3, 8000, 2),
  mirage: sp('mirage', 'Mirage', 'Two decoys rise on free tiles in a 3x3 and draw the foes\' blows', 3, 14000, 2),
  drain: sp('drain', 'Drain Life', 'The sturdiest foe in a 3x3 is struck, and your most wounded hero heals by the harm done. Once a fight it also raises a fallen hero', 4, 10000, 3),
  bonewall: sp('bonewall', 'Bone Wall', 'A wall of bone three tiles wide bars the foes\' way for 8s', 3, 14000, 2),
  raisedead: sp('raisedead', 'Raise Dead', 'Up to two foes that fell in a 3x3 rise as wraiths and fight for you', 5, 20000, 4),
  // (KING-FIRST 1: the three starting schools' new spells, docs/notes/king-first-1.md)
  shieldBash: basic('shieldBash', 'Shield Bash', 'The foe nearest the tapped tile takes a blow and is stunned for 0.5s. Free, and gives 1 mana back'),
  spearThrow: basic('spearThrow', 'Spear Throw', 'A spear down the tapped column strikes the foe nearest your heroes. Free, and gives 1 mana back'),
  pikeWall: sp('pikeWall', 'Pike Wall', 'A wall of pikes three tiles wide bars the foes\' way for 6s, and the foes beside it take a blow', 4, 12000, 3),
  ironSkin: sp('ironSkin', 'Iron Skin', 'Your most wounded hero takes half damage for 4s', 4, 14000, 3, 'all'),
  unbroken: sp('unbroken', 'Unbroken', 'For 4s no hero can fall below 1 health', 8, 30000, 5, 'all'),
  ember: basic('ember', 'Ember', 'A firebolt strikes the sturdiest foe in a 3x3 and sets it burning. Free, and gives 1 mana back'),
  hearthfire: sp('hearthfire', 'Hearthfire', 'Heroes in a 3x3 regain 30% of their health', 3, 8000, 2),
  cinders: basic('cinders', 'Cinders', 'Sparks blow up the board in a cone from the tapped tile and set every foe in it burning. Free, and gives 1 mana back'),
  flameLeap: sp('flameLeap', 'Flame Leap', 'Your hero nearest the tapped tile leaps onto it, and the foes beside it take a blow and burn', 3, 12000, 2),
  phoenix: sp('phoenix', 'Phoenix Ash', 'A fallen hero in a 3x3 rises from the ash with 40% of its health and a shield of 20%', 5, 20000, 5),
  inferno: sp('inferno', 'Inferno', 'The ground of a 5x5 erupts a moment later: a blow, three times as heavy on a burning foe', 5, 12000, 4),
  heatHaze: sp('heatHaze', 'Heat Haze', 'Heroes in a 3x3 shimmer in the heat: they take half damage for 3s', 4, 14000, 3),
  sunspark: basic('sunspark', 'Sunspark', 'A mote of light strikes the foe nearest the tapped tile, and your most wounded hero heals by half the harm. Free, and gives 1 mana back'),
  viperStrike: basic('viperStrike', 'Viper Strike', 'A fang of light bites the sturdiest foe in a 3x3 and poisons it twice. Free, and gives 1 mana back'),
  radiance: sp('radiance', 'Radiance', 'Every hero regains 6% of its health every second for 6s', 5, 18000, 4, 'all'),
  dawn: sp('dawn', 'Dawn', 'Every fallen hero rises with 30% of its health, and every hero regains 30%', 8, 40000, 5, 'all'),
  // (KING-FIRST 5: the other five schools' new spells, docs/notes/king-first-5.md)
  iceShard: basic('iceShard', 'Ice Shard', 'A shard strikes the sturdiest foe in a 3x3 and chills it. Free, and gives 1 mana back'),
  frostArmour: sp('frostArmour', 'Frost Armour', 'Heroes in a 3x3 gain a shield worth 35% of their health for 6s', 3, 8000, 2),
  hail: basic('hail', 'Hail', 'Hail strikes every foe in a 5x5 lightly and chills it. Free, and gives 1 mana back'),
  mendingFrost: sp('mendingFrost', 'Mending Frost', 'Heroes in a 3x3 regain 30% of their health', 4, 10000, 3),
  glacier: sp('glacier', 'Glacier', 'The tapped row turns to ice: every foe on it is chilled and slowed', 4, 14000, 3),
  absoluteZero: sp('absoluteZero', 'Absolute Zero', 'Every foe is frozen for 3s', 8, 30000, 5, 'all'),
  spark: basic('spark', 'Spark', 'A spark strikes the foe nearest the tapped tile and shocks it. Free, and gives 1 mana back'),
  squall: sp('squall', 'Squall', 'Rain on a 5x5: heroes in it regain 4.8% of their health every second for 5s', 3, 10000, 2),
  staticShock: basic('staticShock', 'Static', 'Every foe in a cross five tiles across is shocked. Free, and gives 1 mana back'),
  seaSpray: sp('seaSpray', 'Sea Spray', 'Every hero gains a shield worth 20% of its health and is hasted for 3s', 4, 14000, 3, 'all'),
  ballLightning: sp('ballLightning', 'Ball Lightning', 'A ball of lightning rolls down the tapped column, striking and shocking each foe it passes', 5, 12000, 4),
  eyeOfStorm: sp('eyeOfStorm', 'Eye of the Storm', 'Lightning strikes the six sturdiest foes and shocks them', 8, 30000, 5, 'all'),
  thornDart: basic('thornDart', 'Thorn Dart', 'A dart strikes the sturdiest foe in a 3x3 and poisons it. Free, and gives 1 mana back'),
  rosewater: sp('rosewater', 'Rosewater', 'Heroes in a 3x3 regain 35% of their health', 3, 8000, 2),
  briarLash: basic('briarLash', 'Briar Lash', 'A lash along the tapped row strikes every foe in it lightly and chills it. Free, and gives 1 mana back'),
  thornMantle: sp('thornMantle', 'Thorn Mantle', 'Heroes in a 3x3 gain a shield worth 30% of their health for 6s', 4, 12000, 3),
  wilt: sp('wilt', 'Wilt', 'Foes in a diamond five tiles across lose their shields and take a blow', 4, 12000, 3),
  gardensDue: sp('gardensDue', 'The Garden\'s Due', 'Every poisoned or hexed foe takes a heavy blow', 7, 24000, 5, 'all'),
  moonbeam: basic('moonbeam', 'Moonbeam', 'A beam strikes the sturdiest foe in a 3x3. Free, and gives 1 mana back'),
  fallingStar: basic('fallingStar', 'Falling Star', 'A small star lands on a cross of five tiles a moment later. Free, and gives 1 mana back'),
  gravityWell: sp('gravityWell', 'Gravity Well', 'Foes within two tiles of the tapped tile are pulled towards it', 4, 12000, 3),
  comet: sp('comet', 'Comet', 'A comet crosses the tapped row and strikes every foe in it', 5, 12000, 4),
  timeSlip: sp('timeSlip', 'Time Slip', 'Every hero\'s skill meter jumps by 30, and the king\'s other spells cool 3s sooner', 5, 20000, 4, 'all'),
  eclipse: sp('eclipse', 'Eclipse', 'Every foe strikes 30% weaker and moves at half speed for 5s', 7, 26000, 5, 'all'),
  graveBolt: basic('graveBolt', 'Grave Bolt', 'A bolt strikes the sturdiest foe in a 3x3 and curses it. Free, and gives 1 mana back'),
  boneSpear: basic('boneSpear', 'Bone Spear', 'A spear of bone runs down the tapped column through every foe in it. Free, and gives 1 mana back'),
  deathMark: sp('deathMark', 'Death Mark', 'The sturdiest foe in a 3x3 takes a heavy blow and is cursed', 3, 12000, 3),
  corpseBurst: sp('corpseBurst', 'Corpse Burst', 'Every fallen foe in a 3x3 bursts, striking the foes round it', 4, 10000, 3),
  armyOfDead: sp('armyOfDead', 'Army of the Dead', 'Up to three wraiths rise on free tiles in a 3x3 and fight for you', 8, 30000, 5),
};
export const SPELL_IDS: SpellId[] = ['heal', 'meteor', 'haste', 'shield', 'smite', 'chain', 'poison', 'frost', 'rally', 'quake', 'resurrect', 'cleanse', 'blink', 'hex', 'lance', 'renewal', 'deepfreeze', 'warcry', 'bulwark', 'wolves', 'starfall',
  'firewall', 'icewall', 'shatter', 'gale', 'thunderclap', 'snare', 'charm', 'foresight', 'sunbeam', 'venom', 'mirage', 'drain', 'bonewall', 'raisedead',
  'shieldBash', 'spearThrow', 'pikeWall', 'ironSkin', 'unbroken', 'ember', 'hearthfire', 'cinders', 'flameLeap', 'phoenix', 'inferno', 'heatHaze', 'sunspark', 'viperStrike', 'radiance', 'dawn',
  'iceShard', 'frostArmour', 'hail', 'mendingFrost', 'glacier', 'absoluteZero', 'spark', 'squall', 'staticShock', 'seaSpray', 'ballLightning', 'eyeOfStorm', 'thornDart', 'rosewater', 'briarLash', 'thornMantle', 'wilt', 'gardensDue', 'moonbeam', 'fallingStar', 'gravityWell', 'comet', 'timeSlip', 'eclipse', 'graveBolt', 'boneSpear', 'deathMark', 'corpseBurst', 'armyOfDead'];
/** The three every save starts with (and has equipped). */
export const STARTER_SPELLS: readonly SpellId[] = ['heal', 'meteor', 'haste'];
/** How many spells a run takes. */
export const LOADOUT_SIZE = 3;

/** A meteor falling, from when and onto which tile. */
export interface Fall {
  at: number;
  u: number;
  v: number;
  /** The rank's strength it lands with (1 when unset). */
  mult?: number;
  /** The raw power it lands with (a meteor's own `METEOR_POWER` when unset). */
  power?: number;
  /** KING-FIRST: an Inferno's eruption: three times as heavy on a burning foe, and (at the top rank) it sets the rest burning. */
  fire?: { burn: boolean };
  /** OWNER-LIST C: the shape it lands on (`spellShapes.ts`; the 3x3 when unset, as a Meteor Shower's stars land). */
  reach?: Reach;
}

/** A poison cloud over the tiles round a tile (its `reach`: the 3x3 when unset). */
export interface Cloud {
  u: number;
  v: number;
  until: number;
  next: number;
  /** The rank's strength it bites with (1 when unset). */
  mult?: number;
  /** OWNER-LIST C: the shape it hangs over (`spellShapes.ts`). */
  reach?: Reach;
}

/** The spell state a battle carries. */
export interface SpellState {
  mana: number;
  /** When each spell may next be cast. */
  ready: Record<SpellId, number>;
  falls: Fall[];
  /** Poison clouds lingering, and when each next bites. */
  clouds: Cloud[];
  /** How fast the mana fills (1 is usual; the castle's Mage Tower raises it). */
  rate: number;
  /** NECRO-RISE: Drain Life has raised its fallen hero this fight. */
  drainRose?: boolean;
  /** ORACLE-STILL: Renewal has frozen the foes this fight. */
  renewalStill?: boolean;
  /** Events recorded between ticks, handed out by the next one. */
  events: BattleEvent[];
  /** Mana over the bar's top, kept to pour back in (`fillMana`); unset until some spills. */
  spill?: number;
  /** The fallen foes Raise Dead has already lifted (KING-SPELLS batch 4), so none rises twice. */
  risen?: number[];
  /** Each spell's rank, 1 to 3 (KING-SPELLS batch 3: the page copies the save's ranks onto the fight); unset is rank 1 for all. */
  ranks?: Partial<Record<SpellId, number>>;
  /** When a spell was last cast on its own (AUTO-CAST, `autoCast.ts`); unset until one is. */
  autoAt?: number;
  /** KING-FIRST 6, the hand-casting bot: the spell the chooser wants and since when (`Battle.autoReact`), and how many it has cast
   *  (`Battle.autoCasts`). */
  autoWant?: { id: SpellId; since: number };
  autoN?: number;
  /** KING-FIRST 3: the king's tree on this fight (the page copies it from the save, `kingTree.ts`): ranks to 5, the Enhancements and the
   *  passives. Unset (every tool's fight, and the old ranks) plays by `ranks` as before. */
  kingFx?: KingFx;
  /** KING-FIRST 3: the paid casts so far (a Key Passive frees every third). */
  paid?: number;
  /** KING-FIRST 9: what the spell passives keep through the fight, made by the first cast with one (`spellPassiveFx.ts`). */
  pv?: PassiveState;
}

/** KING-FIRST 3: what the king's passives add on a fight. */
export interface KingMods {
  /** Shares added to the strength of the king's harm spells and of the spells that help the heroes. */
  harm: number;
  ward: number;
  /** A share off every cooldown. */
  cool: number;
  /** Seconds off a Basic's cooldown, and mana more it gives back. */
  basicCool: number;
  basicMana: number;
  /** Mana more at the fight's start (the page adds it). */
  start: number;
  /** Every third paid spell is free. */
  thirdFree?: boolean;
}
export const noMods = (): KingMods => ({ harm: 0, ward: 0, cool: 0, basicCool: 0, basicMana: 0, start: 0 });
/** KING-FIRST 3: the king's tree as a fight reads it. */
export interface KingFx {
  /** Each spell's rank, 1 to 5 (`TREE_RANK_MAX`). */
  ranks: Partial<Record<SpellId, number>>;
  /** The spells whose Enhancement is taken (their rider). */
  enh: Partial<Record<SpellId, true>>;
  mods: KingMods;
  /** KING-FIRST 9: each spell's chosen passive (1 to 3), the open ones only (`spellPassives.ts`; what each does, `spellPassiveFx.ts`). */
  pass?: Partial<Record<SpellId, 1 | 2 | 3>>;
}
/** KING-FIRST 3: the tree's ranks: +12% strength and 6% off the cooldown a rank above the first, to rank 5. */
export const TREE_RANK_MAX = 5;
export const TREE_POWER = [1, 1, 1.12, 1.24, 1.36, 1.48] as const;
export const TREE_COOL = [1, 1, 0.94, 0.88, 0.82, 0.76] as const;
/** The spells that help the heroes (the passives' "ward" share); the rest harm the foes. */
export const WARD_SPELLS: ReadonlySet<SpellId> = new Set<SpellId>(['heal', 'renewal', 'shield', 'bulwark', 'cleanse', 'resurrect', 'blink', 'foresight', 'haste', 'rally', 'warcry',
  'hearthfire', 'ironSkin', 'unbroken', 'phoenix', 'radiance', 'dawn', 'heatHaze', 'mirage',
  'frostArmour', 'mendingFrost', 'squall', 'seaSpray', 'rosewater', 'thornMantle', 'timeSlip', 'armyOfDead']);
/** A spell's strength, cooldown and whether its rider is on, on this fight: by the king's tree when the fight has one, else by the old ranks. */
export function spellGrade(b: Battle, id: SpellId): { power: number; cool: number; top: boolean } {
  const k = b.spells.kingFx;
  if (!k) {
    const rk = rankOf(b, id);
    return { power: RANK_POWER[rk], cool: RANK_COOL[rk], top: rk >= RANK_MAX };
  }
  return treeGrade(k, id);
}
/** KING-FIRST 10: a spell's strength, cooldown and rider by the king's tree (its rank, or the rank given, and the passives' shares): the
 *  fight's own sum, and the spell card's (`spellStats.ts`). */
export function treeGrade(k: Pick<KingFx, 'ranks' | 'enh' | 'mods'>, id: SpellId, rank?: number): { power: number; cool: number; top: boolean } {
  const rk = Math.max(1, Math.min(TREE_RANK_MAX, Math.floor(rank ?? k.ranks[id] ?? 1)));
  const side = WARD_SPELLS.has(id) ? k.mods.ward : k.mods.harm;
  return { power: TREE_POWER[rk] * (1 + side), cool: TREE_COOL[rk] * Math.max(0.5, 1 - k.mods.cool), top: !!k.enh[id] };
}

export const freshSpells = (rate = 1, extra = 0): SpellState => ({ mana: MANA_START + extra, ready: Object.fromEntries(SPELL_IDS.map((id) => [id, 0])) as Record<SpellId, number>, falls: [], clouds: [], rate, events: [] });

/** The king stands behind the meteor's blows: not on the board, so it has no side effects on the fighters. */
export const KING: Unit = { id: 0, def: 'king', side: 'hero', u: 0, v: 0, hp: 1, maxHp: 1, facing: 0, alive: true, busyUntil: 0, charge: 0 };

const inArea = (x: { u: number; v: number }, u: number, v: number) => Math.abs(x.u - u) <= 1 && Math.abs(x.v - v) <= 1;

/** Whether a hero is hasted now. */
export const isHasted = (b: Battle, x: Unit) => x.hasteUntil !== undefined && x.hasteUntil > b.t;
/** Whether a fighter is slowed (Frost Nova) now. */
export const isSlowed = (b: Battle, x: Unit) => x.slowUntil !== undefined && x.slowUntil > b.t;
/** How much faster a fighter acts now (1 when neither hasted nor slowed): it moves and swings at this speed. */
export const speedOf = (b: Battle, x: Unit) => (isHasted(b, x) ? (x.pv?.over !== undefined && x.pv.over > b.t ? 2 : HASTE_MULT) : 1) * (isSlowed(b, x) ? SLOW_MULT : 1) * (x.side === 'hero' ? (b.traits?.speed ?? 1) * relicSpeed(b, x) : (b.foeSpeed ?? 1) * relicFoeSlow(b, x)) * (b.twist?.pace ?? 1) * (b.perk ? perkSpeed(b, x) : 1);

/** Mana that comes in over the top of the bar is kept, up to this much more (KING-SPELLS batch 1): it waits behind the bar and pours back in as
 *  soon as a cast makes room, so a king who waits for the right moment loses nothing. */
export const SPILL_MAX = 10;

/** Mana gain for one tick; what will not fit in the bar goes to the spill, and the spill tops the bar up when there is room.
 *  (KEPT-RELICS: the Herald's Horn brings it in sooner.) */
export function fillMana(b: Battle): void {
  const s = b.spells;
  const r3 = (n: number) => Math.round(n * 1000) / 1000;
  const total = r3(s.mana + (s.spill ?? 0) + (TICK_MS * MANA_PER_SEC * s.rate * relicMana(b) * (b.kr ? keptManaMult(b) : 1)) / 1000);
  s.mana = Math.min(MANA_MAX, total);
  const spill = Math.min(SPILL_MAX, r3(total - s.mana));
  if (spill > 0 || s.spill !== undefined) s.spill = spill;
}

/**
 * How hard the king's blows land (KING-SPELLS batch 1): the damage spells were flat numbers, so they faded as the foes grew with the level and
 * the tier. Now they grow with the health boost the fight's foes were made with (`Battle.foeBoost`: the army, the tier, the wave and the mode's
 * own), from `MIGHT_FROM` (about the first army's), to the power `MIGHT_POWER`. Never below 1, so the first armies, and any fight with no boost
 * (the tests' arenas), play as before.
 */
export const MIGHT_FROM = 1.4;
export const MIGHT_POWER = 0.5;
export const kingMight = (b: Battle) => Math.max(1, ((b.foeBoost?.hp ?? 1) / MIGHT_FROM) ** MIGHT_POWER);

/** The mana bar's words: the mana, and the spill waiting behind it ("10/10 +4"). */
export const manaText = (s: SpellState) => `${Math.floor(s.mana)}/${MANA_MAX}${(s.spill ?? 0) >= 1 ? ` +${Math.floor(s.spill!)}` : ''}`;

/**
 * A spell's rank (KING-SPELLS batch 3, `spellRanks.ts`): rank 2 strikes, heals and shields 20% harder and cools 15% sooner; rank 3 40% harder
 * and 30% sooner, and adds the spell's rider (`RIDERS`). Durations do not grow, bar the riders that say so.
 */
export const RANK_MAX = 3;
export const RANK_POWER = [1, 1, 1.2, 1.4] as const;
export const RANK_COOL = [1, 1, 0.85, 0.7] as const;
export const rankOf = (b: Battle, id: SpellId) => Math.max(1, Math.min(RANK_MAX, Math.floor(b.spells.ranks?.[id] ?? 1)));
/** What rank 3 adds to each spell (the spellbook's words; the rules are in `castSpell`). */
export const RIDERS: Record<SpellId, string> = {
  heal: 'also lifts every ailment from those it heals',
  meteor: 'a second, smaller meteor falls on the spot a moment later',
  haste: 'also fills each hasted hero\'s skill meter by 20',
  shield: 'the shield lasts 9s',
  smite: 'the bolt also stuns for 1s',
  chain: 'the lightning leaps once more',
  poison: 'the cloud lingers 9s',
  frost: 'the freeze lasts 3s',
  rally: 'also heals every hero 10%',
  quake: 'reaches foes one step higher',
  resurrect: 'the hero rises with 75% of its health',
  cleanse: 'also shields each hero for 15% of its health',
  blink: 'the hero cannot be targeted for 3s',
  hex: 'the hexed foes are also slowed',
  lance: 'the beam sets its foes burning',
  renewal: 'also lifts every ailment at once',
  deepfreeze: 'freezes the second sturdiest foe in the area too',
  warcry: 'the meters jump by 60',
  bulwark: 'the shields last 9s',
  wolves: 'three wolves come',
  starfall: 'seven meteors fall',
  firewall: 'the wall is five tiles wide',
  icewall: 'the wall is five tiles wide',
  shatter: 'a frozen or chilled foe takes three times as much',
  gale: 'the gust throws them three tiles',
  thunderclap: 'the stun lasts 2s',
  snare: 'the thorns hold for 4.5s',
  charm: 'the charm lasts 6s',
  foresight: 'they stay out of sight for 3s',
  sunbeam: 'the beam runs along three rows',
  venom: 'the bite poisons five times over',
  mirage: 'three decoys rise',
  drain: 'every hero in the area heals too',
  bonewall: 'the wall is five tiles wide',
  raisedead: 'three wraiths rise',
  shieldBash: 'the stun lasts 1s',
  spearThrow: 'the spear runs on through a second foe at half strength',
  pikeWall: 'the wall is five tiles wide',
  ironSkin: 'the hero is guarded for 6s',
  unbroken: 'also heals every hero 10%',
  ember: 'the foes beside it burn too',
  hearthfire: 'also lifts every ailment from those it heals',
  cinders: 'the sparks also strike each foe',
  flameLeap: 'the hero cannot be targeted for 1.5s after the leap',
  phoenix: 'the hero rises with 60% of its health',
  inferno: 'it sets every foe it strikes burning',
  heatHaze: 'the haze lasts 5s',
  sunspark: 'the hero heals by all the harm',
  viperStrike: 'it poisons four times over',
  radiance: 'also lifts every ailment at once',
  dawn: 'the fallen rise with half their health',
  iceShard: 'the shard freezes it for 1s', frostArmour: 'the shields last 9s', hail: 'the hail strikes twice as hard', mendingFrost: 'also lifts every ailment',
  glacier: 'the ice also holds them 1s', absoluteZero: 'the freeze lasts 4s', spark: 'the spark leaps to a second foe', squall: 'the rain lasts 8s',
  staticShock: 'it also strikes each foe', seaSpray: 'the haste lasts 5s', ballLightning: 'it strikes half again as hard', eyeOfStorm: 'ten foes are struck',
  thornDart: 'it poisons twice', rosewater: 'also lifts every ailment', briarLash: 'the lash strikes twice as hard', thornMantle: 'the shields last 9s',
  wilt: 'the blow is twice as heavy', gardensDue: 'the blow is half again as heavy', moonbeam: 'a little stronger for each spell cast this fight',
  fallingStar: 'it lands half again as hard', gravityWell: 'it reaches foes a tile further off', comet: 'it also sets them burning', timeSlip: 'the meters jump by 50',
  eclipse: 'it lasts 7s', graveBolt: 'the curse lasts twice as long', boneSpear: 'it strikes half again as hard', deathMark: 'the blow is half again as heavy',
  corpseBurst: 'each burst also poisons', armyOfDead: 'five wraiths rise',
};
// (the sound table, `SPELL_SOUND`, `soundOf` and `withSounds`, lives in `spellSounds.ts`: the sound reads it without loading the fight's modules)
export { soundOf, SPELL_SOUND, withSounds, type BaseSpellId } from './spellSounds';
export const RIDER_SPOTS: readonly (readonly [number, number])[] = [[-2, -2], [2, 2]];

/** Milliseconds until a spell may be cast again (0 when ready). */
export const cooldownLeft = (b: Battle, id: SpellId) => Math.max(0, b.spells.ready[id] - b.t);

/** Whether a spell could be cast now (mana and cooldown; the tile is checked by `castSpell`). */
export const canAfford = (b: Battle, id: SpellId) => b.phase === 'fight' && b.spells.mana >= costOf(b, id) && cooldownLeft(b, id) === 0;
/** What a spell costs in this fight (TRAIT-PERKS: Mystic I's Ley Lines take a share off). */
export const costOf = (b: Battle, id: SpellId): number => (freeNext(b, id) ? 0 : spellCost(b, SPELLS[id].cost));
/** FIX-PAID 2: whether this spell's next cast is the free third of a Key Passive ("Every third spell you pay for costs no mana"): it asks for
 *  no mana in hand, so the button lights with an empty bar (it used to need its whole cost held, and then keep it). A Basic is never counted. */
/** (KEPT-RELICS: nor do the Crown of the First King's two, `crownFree`.) */
export const freeNext = (b: Battle, id: SpellId): boolean => !SPELLS[id].basic && (crownFree(b) || (!!b.spells.kingFx?.mods.thirdFree && ((b.spells.paid ?? 0) + 1) % 3 === 0));

/** FIX-PAID 2 (the owner's call): a shield of the king's never takes the place of a larger one. A hero already under a live shield with
 *  more left on it than the new one would give keeps it, whole and with its own time; otherwise the new shield is laid as ever. (Every
 *  shield spell and its passives' shields lay theirs through here; the heroes' own skills lay theirs as they did.) */
export function layShield(b: Battle, x: Unit, sh: NonNullable<Unit['shield']>): void {
  const worn = x.shield;
  if (worn && worn.until > b.t && worn.hp > sh.hp) return;
  x.shield = sh;
}

/** NECRO-RISE (docs/notes/decrees-gone.md): the share of its health a hero Drain Life raises stands up with (once a fight, for no life). */
export const DRAIN_RISE = 0.4;
/** ORACLE-STILL (docs/notes/decrees-gone.md): how long the first Renewal of a fight freezes every foe (a boss as long as the freeze's own rule holds one). */
export const RENEWAL_FREEZE_MS = 3000;
/** KING-SPELLS batch 4: the schools' new spells' numbers. */
export const SHATTER_POWER = 90;
export const THUNDER_POWER = 50;
export const SUNBEAM_POWER = 75;
export const VENOM_POWER = 40;
export const DRAIN_POWER = 100;
export const RISEN_BOOST = { hp: 1.3, atk: 1.1 };
/** FIX-PAID 2, Gilded Bones (the Death school's ward passive, which reached nothing): the dead the king raises and the wolves he calls come
 *  with 5% more health and attack a rank. Only the Death school summons, and its only ward share is this passive's, so the share is read
 *  where the other schools' heals and shields read theirs. A fight without a king's tree (a recorded one) is as it was. */
export const risen = (b: Battle, boost: { hp: number; atk: number }): { hp: number; atk: number } => {
  const w = b.spells.kingFx?.mods.ward ?? 0;
  return w ? { hp: boost.hp * (1 + w), atk: boost.atk * (1 + w) } : boost;
};
/** The walls: what kind (`toolkit/walls.ts`) and how long they stand. */
export const WALLS = { firewall: { kind: 'fire', ms: 6000 }, icewall: { kind: 'ice', ms: 6000 }, bonewall: { kind: 'stone', ms: 8000 }, pikeWall: { kind: 'stone', ms: 6000 } } as const;
/** A row of tiles centred on (u, v), `half` either side, on the board. */
const rowTiles = (b: Battle, u: number, v: number, half: number) => {
  const out: { u: number; v: number }[] = [];
  for (let du = -half; du <= half; du++) if (tileAt(b.board, u + du, v)) out.push({ u: u + du, v });
  return out;
};
/** Whether a wall could stand on a tile (a fire wall may burn under a fighter). */
const wallFree = (b: Battle, at: { u: number; v: number }, onFighters: boolean) => {
  const t = tileAt(b.board, at.u, at.v);
  return !!t && standable(t) && !wallAt(b, at.u, at.v) && (onFighters || !unitAt(b, at.u, at.v));
};
/** The foes fallen in the 3x3 that Raise Dead could lift: not a boss or a summoned fighter, on a tile now free, and not already risen. */
export const fallenFoesIn = (b: Battle, u: number, v: number) =>
  b.units
    .filter((x) => !x.alive && x.side === 'foe' && (x.size ?? 1) <= 1 && !defOf(x).summon && inArea(x, u, v) && !b.spells.risen?.includes(x.id) && !unitAt(b, x.u, x.v))
    .sort((x, y) => apart(x, { u, v }) - apart(y, { u, v }) || x.id - y.id);

/** The foes in the 3x3 around a tile, in id order; or, given the spell, in its own reach (OWNER-LIST C: `spellShapes.ts`). */
const foesIn = (b: Battle, u: number, v: number, id?: SpellId) => b.units.filter((x) => x.alive && x.side === 'foe' && (id ? inReach(reachOf(id), x, u, v) : inArea(x, u, v)));
/** The fallen hero a Resurrect on this tile would lift: the nearest in the 3x3 whose tile is free. */
export const fallenIn = (b: Battle, u: number, v: number) =>
  b.units
    .filter((x) => !x.alive && x.side === 'hero' && !defOf(x).summon && inArea(x, u, v) && !b.units.some((o) => o.alive && o.u === x.u && o.v === x.v))
    .sort((x, y) => apart(x, { u, v }) - apart(y, { u, v }) || x.id - y.id)[0];

/** The free tiles in the 3x3 around a tile that a conjured fighter could stand on, nearest first. */
const freeIn = (b: Battle, u: number, v: number) => {
  const spots: { u: number; v: number }[] = [];
  for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) if (standable(tileAt(b.board, u + du, v + dv)) && !unitAt(b, u + du, v + dv)) spots.push({ u: u + du, v: v + dv });
  return spots.sort((x, y) => apart(x, { u, v }) - apart(y, { u, v }) || x.v - y.v || x.u - y.u);
};
/** The hero Blink would move: the one with the least health left, as a share (the lowest id of equals). */
const mostWounded = (b: Battle) => b.units.filter((x) => x.alive && x.side === 'hero' && !defOf(x).summon).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp || x.id - y.id)[0];

/** KING-FIRST 1: the new spells' numbers. */
export const BASH_POWER = 50;
export const BASH_STUN_MS = 500;
export const SPEAR_POWER = 70;
export const PIKE_POWER = 40;
export const PIKE_MS = 6000;
export const IRON_SKIN_MS = 4000;
export const UNBROKEN_MS = 4000;
export const EMBER_POWER = 45;
export const HEARTH_SHARE = 0.3;
export const CINDER_POWER = 15;
export const LEAP_POWER = 40;
export const PHOENIX_SHARE = 0.4;
export const PHOENIX_SHIELD = 0.2;
export const INFERNO_POWER = 80;
export const INFERNO_MS = 1000;
export const HAZE_MS = 3000;
export const SPARK_POWER = 40;
export const VIPER_POWER = 30;
export const RADIANCE_SHARE = 0.06;
export const RADIANCE_MS = 6000;
export const DAWN_SHARE = 0.3;
/** The foe nearest a tile (in the 3x3 round it), the lowest id of equals. */
const nearestFoeIn = (b: Battle, u: number, v: number) => foesIn(b, u, v).sort((x, y) => apart(x, { u, v }) - apart(y, { u, v }) || x.id - y.id)[0];
/** The heroes on the board who are not conjured (the ones a spell aimed at "a hero" means). */
const realHeroes = (b: Battle) => b.units.filter((x) => x.alive && x.side === 'hero' && x.id !== 0 && !defOf(x).summon);
/** The hero Flame Leap would move: the one nearest the tile. */
const leaperTo = (b: Battle, u: number, v: number) => realHeroes(b).sort((x, y) => apart(x, { u, v }) - apart(y, { u, v }) || x.id - y.id)[0];
/** The fallen heroes Dawn would raise: every one whose tile is free. */
const fallenAll = (b: Battle) => b.units.filter((x) => !x.alive && x.side === 'hero' && !defOf(x).summon && x.owner === undefined && !b.units.some((o) => o.alive && o.u === x.u && o.v === x.v));
/** Raise a fallen hero with this share of its health. */
const raise = (b: Battle, x: Unit, sh: number, ev: BattleEvent[]) => {
  x.alive = true;
  x.hp = Math.max(1, Math.round(x.maxHp * sh));
  x.diedAt = undefined;
  x.busyUntil = b.t + 500;
  x.charge = 0;
  x.charge2 = undefined;
  cleanse(b, x);
  ev.push({ kind: 'heal', to: x.id, amount: x.hp });
};

/** KING-FIRST 5: the other schools' new spells' numbers: the simple strikes as data (where, how hard, the ailment), the rest by hand. */
type Shape = 'sturdy' | 'near' | 'area' | 'row' | 'col';
type Ail = 'chill' | 'shock' | 'poison' | 'curse' | 'burn' | 'none';
export const STRIKES: Readonly<Partial<Record<SpellId, { shape: Shape; power: number; ail: Ail; heavy?: true }>>> = {
  iceShard: { shape: 'sturdy', power: 40, ail: 'chill' },
  hail: { shape: 'area', power: 15, ail: 'chill' },
  spark: { shape: 'near', power: 35, ail: 'shock' },
  staticShock: { shape: 'area', power: 0, ail: 'shock' },
  ballLightning: { shape: 'col', power: 60, ail: 'shock' },
  thornDart: { shape: 'sturdy', power: 35, ail: 'poison' },
  briarLash: { shape: 'row', power: 15, ail: 'chill' },
  wilt: { shape: 'area', power: 40, ail: 'none' },
  moonbeam: { shape: 'sturdy', power: 40, ail: 'none' },
  comet: { shape: 'row', power: 70, ail: 'none', heavy: true },
  graveBolt: { shape: 'sturdy', power: 45, ail: 'curse' },
  boneSpear: { shape: 'col', power: 40, ail: 'none' },
  deathMark: { shape: 'sturdy', power: 90, ail: 'curse', heavy: true },
};
/** What each of those does at its top rank: a share more strength (the rest of the riders are by hand). */
const STRIKE_TOP: Readonly<Partial<Record<SpellId, number>>> = { hail: 2, ballLightning: 1.5, briarLash: 2, wilt: 2, boneSpear: 1.5, deathMark: 1.5, staticShock: 1 };
export const ZERO_MS = 3000;
export const SQUALL_SHARE = 0.08;
export const SPRAY_SHARE = 0.2;
export const GARDEN_POWER = 120;
export const STAR_POWER = 45;
export const BURST_POWER = 50;
export const STORM_POWER = 60;
export const ECLIPSE_MS = 5000;
/** KING-FIRST 10: the numbers the spells' own code used as they stood, named so the spell card reads them (`spellStats.ts`). */
export const FROST_ARMOUR_SHARE = 0.35;
export const MANTLE_SHARE = 0.3;
export const MEND_SHARE = 0.3;
export const ROSE_SHARE = 0.35;
export const SQUALL_MS = 5000;
export const SPRAY_HASTE_MS = 3000;
export const EYE_COUNT = 6;
export const THUNDER_STUN_MS = 1000;
export const SNARE_MS = 2000;
export const CHARM_MS = 4000;
export const FORESIGHT_MS = 2000;
export const SLIP_CHARGE = 30;
export const SLIP_COOL_MS = 3000;
export const GALE_TILES = 2;
export const ARMY_WRAITHS = 3;
export const RAISE_COUNT = 2;
export const DECOYS = 2;
export const WELL_REACH = 2;
/** FIX-RULES: how far the Gravity Well reaches with its Enhancement (it was written as a longer drag, which a foe two tiles off could never use). */
export const WELL_TOP = 3;
export const VENOM_STACKS = 3;
export const VIPER_STACKS = 2;
/** Shatter's blow on a frozen or chilled foe (three times at its top), and how far a wall reaches either side of the tapped tile. */
export const SHATTER_BRITTLE = 2;
export const WALL_HALF = 1;

/** A raw blow from the king, grown by the might: the foe's defence comes off. */
export const kingStrike = (b: Battle, x: Unit, power: number, heavy: boolean, out: BattleEvent[], might = kingMight(b)) => hurt(b, KING, x, Math.max(1, Math.round(power * might) - defOf(x).def), heavy, false, out, 'skill');

/** Cast a spell on the 3x3 around tile (u, v) (the tile is ignored by spells that go everywhere). False (and nothing changed) if the fight isn't on, the tile isn't on the board, the mana or cooldown isn't there, or Resurrect has nobody to lift. */
export function castSpell(b: Battle, id: SpellId, u: number, v: number, echo?: number): boolean {
  const spell = SPELLS[id];
  // (the Nemesis War, phase 4: the king's spells stay out of a duel)
  if (b.duel) return false;
  // (TRAIT-PERKS: an echo or Conflux's second cast is free, has no cooldown and is not logged: the cast it follows brings it back on a replay)
  if (!spell || (spell.target === 'tile' && !tileAt(b.board, u, v)) || (echo === undefined ? !canAfford(b, id) : b.phase !== 'fight')) return false;
  // (KING-FIRST 9: the spell's chosen passive, which may ask other than the spell does to be cast: `spellPassiveFx.ts`)
  const pass = b.spells.kingFx?.pass?.[id] ?? 0;
  const own = pass ? passiveCan(b, id, pass, u, v) : undefined;
  if (own === false) return false;
  const fallen = id === 'resurrect' ? fallenIn(b, u, v) : undefined;
  if (id === 'resurrect' && !fallen) return false;
  // (Blink needs a free tile to land on and a hero to move; the wolves need room to come up)
  const leaper = id === 'blink' ? mostWounded(b) : undefined;
  if (id === 'blink' && own === undefined && (!leaper || !standable(tileAt(b.board, u, v)) || unitAt(b, u, v))) return false;
  const room = id === 'wolves' || id === 'mirage' ? freeIn(b, u, v) : [];
  if ((id === 'wolves' || id === 'mirage') && !room.length && own === undefined) return false;
  // (KING-SPELLS batch 4: a wall needs a tile to stand on; Raise Dead a foe fallen in the area to lift)
  const grade = spellGrade(b, id);
  const wall = WALLS[id as keyof typeof WALLS];
  const wallTiles = wall ? rowTiles(b, u, v, grade.top ? 2 : WALL_HALF).filter((at) => wallFree(b, at, wall.kind === 'fire')) : [];
  if (wall && !wallTiles.length && own === undefined) return false;
  const corpses = id === 'raisedead' ? fallenFoesIn(b, u, v) : [];
  if (id === 'raisedead' && !corpses.length) return false;
  // (KING-FIRST 1: Phoenix Ash needs a fallen hero; Flame Leap a free tile and a hero to leap)
  const ashen = id === 'phoenix' ? fallenIn(b, u, v) : undefined;
  if (id === 'phoenix' && !ashen && own === undefined) return false;
  const jumper = id === 'flameLeap' ? leaperTo(b, u, v) : undefined;
  if (id === 'flameLeap' && own === undefined && (!jumper || !standable(tileAt(b.board, u, v)) || unitAt(b, u, v))) return false;
  // (KING-FIRST 5: the Army of the Dead needs room to rise)
  const graves = id === 'armyOfDead' ? freeIn(b, u, v) : [];
  if (id === 'armyOfDead' && !graves.length && own === undefined) return false;
  const s = b.spells;
  // (KING-FIRST 3: a Key Passive frees every third paid spell; FIX-PAID 2: `costOf` answers nothing for the free one, so `canAfford` asked
  // for no mana either. An echo pays nothing in any case and is not counted.)
  const cost = costOf(b, id);
  // (KEPT-RELICS: one of the two the Crown of the First King gives is not one the king pays for, so the Key Passive does not count it)
  const crowned = echo === undefined && !spell.basic && crownSpend(b, s.events);
  if (echo === undefined && s.kingFx?.mods.thirdFree && !spell.basic && !crowned) s.paid = (s.paid ?? 0) + 1;
  if (echo === undefined) s.mana -= cost;
  // (the rank: its strength, its cooldown, and at the top its rider; TRAIT-PERKS: Arcanist I's Runic Study, an echo's share)
  // (KING-FIRST 3: by the king's tree when the fight carries one: ranks to 5, the Enhancement for the rider, the passives' shares)
  const pot = grade.power * spellPower(b) * (echo ?? 1);
  const top = grade.top;
  const basicCut = spell.basic && s.kingFx ? s.kingFx.mods.basicCool * 1000 : 0;
  if (echo === undefined && !crowned) s.ready[id] = b.t + Math.max(1000, Math.round(spell.cooldownMs * grade.cool - basicCut));
  s.events.push({ kind: 'spell', id, u, v });
  // (kept in the fight's log with the heroes' ultimates, so a recorded fight replays whole: `orders.ts`)
  if (echo === undefined) (b.log ??= []).push({ t: b.t, kind: 'spell', id, u, v });
  // (KEPT-RELICS: the Spellwoven Crown's stack)
  if (echo === undefined && b.kr) keptCast(b, s.events);
  const ev = s.events;
  const fx = (to: Unit) => ev.push({ kind: 'spellfx', id, to: to.id });
  // (KING-FIRST 9: a passive plays the spell its own way; the rest (the mana back, the perks' echo) follows as ever)
  if (!(pass && passiveCast(b, id, pass, u, v, { ev, pot, top, wallTiles })))
  switch (id) {
    case 'meteor': {
      // (OWNER-LIST C: a diamond's crater, each foe struck by its share: `spellShapes.ts`)
      const m = pot * reachScale(id);
      s.falls.push({ at: b.t + METEOR_MS, u, v, reach: reachOf(id), ...(m !== 1 ? { mult: m } : {}) });
      ev.push({ kind: 'area', by: 0, id: 'meteor', u, v, ms: METEOR_MS, reach: reachOf(id) });
      if (top) {
        s.falls.push({ at: b.t + METEOR_MS + 600, u, v, power: METEOR_POWER / 2, mult: m, reach: reachOf(id) });
        ev.push({ kind: 'area', by: 0, id: 'meteor', u, v, ms: METEOR_MS + 600, reach: reachOf(id) });
      }
      break;
    }
    case 'heal':
    case 'haste':
    case 'shield':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero' || !inArea(x, u, v)) continue;
        if (id === 'heal') {
          const amount = Math.min(x.maxHp - x.hp, Math.round(x.maxHp * HEAL_SHARE * pot * (x.healMult ?? 1)));
          x.hp += amount;
          ev.push({ kind: 'heal', to: x.id, amount });
          if (top) cleanse(b, x);
        } else if (id === 'haste') {
          x.hasteUntil = b.t + HASTE_MS;
          ev.push({ kind: 'haste', to: x.id, ms: HASTE_MS });
          if (top) x.charge = Math.min(CHARGE_MAX, x.charge + 20);
        } else layShield(b, x, { hp: Math.round(x.maxHp * SHIELD_SHARE * pot), until: b.t + SHIELD_MS * (top ? 1.5 : 1) });
        fx(x);
      }
      break;
    case 'rally':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero') continue;
        // (a second rally only lengthens the first: the attack is raised once)
        if (x.rallyUntil === undefined) x.power = (x.power ?? 1) * RALLY_MULT;
        x.rallyUntil = b.t + RALLY_MS;
        if (top) mendUnit(x, x.maxHp * 0.1, ev);
        fx(x);
      }
      break;
    case 'smite': {
      const target = foesIn(b, u, v, id).sort((x, y) => y.hp - x.hp || x.id - y.id)[0];
      if (target) {
        fx(target);
        kingStrike(b, target, SMITE_POWER * reachScale(id) * pot, true, ev);
        // (FIX-RULES: a stun, as its words say; it was a freeze, ice and all, from a bolt of light)
        if (top && target.alive && stunFor(b, target, 1000, true)) target.step = undefined;
      }
      break;
    }
    case 'chain': {
      let at = foesIn(b, u, v).sort((x, y) => apart(x, { u, v }) - apart(y, { u, v }) || x.id - y.id)[0];
      const hit = new Set<number>();
      let power = CHAIN_POWER * pot;
      const jumps = CHAIN_JUMPS + (top ? 1 : 0);
      for (let n = 0; at && n <= jumps; n++) {
        hit.add(at.id);
        fx(at);
        kingStrike(b, at, power, false, ev);
        shockFor(b, KING, at);
        power *= CHAIN_FALLOFF;
        const from: Unit = at;
        if (n === jumps) break;
        at = b.units.filter((x) => x.alive && x.side === 'foe' && !hit.has(x.id) && apart(x, from) <= CHAIN_REACH).sort((x, y) => apart(x, from) - apart(y, from) || x.id - y.id)[0];
        if (at) ev.push({ kind: 'arc', from: from.id, to: at.id });
      }
      break;
    }
    case 'frost':
      for (const x of foesIn(b, u, v, id)) {
        if (freezeFor(b, x, top ? 3000 : FREEZE_MS, true)) x.step = undefined;
        chillFor(b, x, SLOW_MS, true, true);
        fx(x);
      }
      break;
    case 'quake':
      for (const x of b.units.filter((y) => y.alive && y.side === 'foe' && tileAt(b.board, y.u, y.v)!.h <= QUAKE_LOW + (top ? 1 : 0))) {
        fx(x);
        kingStrike(b, x, QUAKE_POWER * pot, false, ev);
      }
      break;
    case 'poison':
      s.clouds.push({ u, v, until: b.t + POISON_MS + (top ? 3000 : 0), next: b.t + POISON_EVERY, reach: reachOf(id), ...(pot * reachScale(id) !== 1 ? { mult: pot * reachScale(id) } : {}) });
      break;
    case 'lance':
      for (const x of b.units.filter((y) => y.alive && y.side === 'foe' && y.u === u).sort((y, z) => y.v - z.v || y.id - z.id)) {
        fx(x);
        kingStrike(b, x, LANCE_POWER * pot, false, ev);
        if (top && x.alive) burnFor(b, KING, x);
      }
      break;
    case 'bulwark':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero') continue;
        layShield(b, x, { hp: Math.round(x.maxHp * BULWARK_SHARE * pot), until: b.t + BULWARK_MS * (top ? 1.5 : 1) });
        fx(x);
      }
      break;
    case 'deepfreeze': {
      for (const x of foesIn(b, u, v).sort((y, z) => z.hp - y.hp || y.id - z.id).slice(0, top ? 2 : 1)) {
        if (freezeFor(b, x, DEEPFREEZE_MS, true)) x.step = undefined;
        // (with the ailments on, the freeze itself makes it brittle, as long as it holds)
        if (!AILMENT_SWITCH.on) x.brittleUntil = b.t + DEEPFREEZE_MS;
        fx(x);
      }
      break;
    }
    case 'warcry':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero') continue;
        x.charge = Math.min(CHARGE_MAX, x.charge + (top ? 60 : WARCRY_CHARGE));
        // (the cry steadies them: no hero stays afraid, STATUS-FX)
        unfear(x);
        fx(x);
      }
      break;
    case 'starfall':
      [...SHOWER_SPOTS, ...(top ? RIDER_SPOTS : [])].forEach(([du, dv], i) => {
        const at = { u: u + du, v: v + dv };
        if (!tileAt(b.board, at.u, at.v)) return;
        const ms = METEOR_MS + i * SHOWER_GAP;
        s.falls.push({ at: b.t + ms, ...at, power: SHOWER_POWER, ...(pot !== 1 ? { mult: pot } : {}) });
        ev.push({ kind: 'area', by: 0, id: 'meteor', ...at, ms });
      });
      break;
    case 'wolves':
      for (const at of room.slice(0, WOLVES + (top ? 1 : 0))) fx(addUnit(b, 'wolf', at.u, at.v, risen(b, WOLF_BOOST)));
      break;
    // (KING-SPELLS batch 4: the schools' new spells)
    case 'firewall':
    case 'icewall':
    case 'bonewall':
      raiseWall(b, KING, wallTiles, wall!.kind, wall!.ms, ev, wall!.kind === 'fire' ? { pow: pot, onFighters: true } : {});
      break;
    // (KING-FIRST 1: the three starting schools' new spells)
    case 'pikeWall':
      raiseWall(b, KING, wallTiles, wall!.kind, wall!.ms, ev, {});
      for (const x of b.units.filter((y) => y.alive && y.side === 'foe' && wallTiles.some((w) => apart(w, y) <= 1)).sort((y, z) => y.id - z.id)) {
        fx(x);
        kingStrike(b, x, PIKE_POWER * pot, false, ev);
      }
      break;
    case 'shieldBash': {
      const x = nearestFoeIn(b, u, v);
      if (x) {
        fx(x);
        kingStrike(b, x, BASH_POWER * pot, true, ev);
        if (x.alive && stunFor(b, x, top ? 1000 : BASH_STUN_MS, true)) x.step = undefined;
      }
      break;
    }
    case 'spearThrow': {
      const heroes = realHeroes(b);
      const near = (x: Unit) => Math.min(99, ...heroes.map((h) => apart(h, x)));
      const line = b.units.filter((y) => y.alive && y.side === 'foe' && y.u === u).sort((y, z) => near(y) - near(z) || y.id - z.id);
      line.slice(0, top ? 2 : 1).forEach((x, i) => {
        fx(x);
        kingStrike(b, x, SPEAR_POWER * pot * (i ? 0.5 : 1), true, ev);
      });
      break;
    }
    case 'ironSkin': {
      const x = mostWounded(b);
      if (x) {
        x.guardUntil = Math.max(x.guardUntil ?? 0, b.t + (top ? 6000 : IRON_SKIN_MS));
        fx(x);
      }
      break;
    }
    case 'unbroken':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero') continue;
        x.undyingUntil = b.t + UNBROKEN_MS;
        if (top) mendUnit(x, x.maxHp * 0.1, ev);
        fx(x);
      }
      break;
    case 'ember': {
      const x = foesIn(b, u, v).sort((y, z) => z.hp - y.hp || y.id - z.id)[0];
      if (x) {
        fx(x);
        kingStrike(b, x, EMBER_POWER * pot, false, ev);
        if (x.alive) burnFor(b, KING, x);
        if (top) for (const y of b.units.filter((z) => z.alive && z.side === 'foe' && z !== x && apart(z, x) <= 1)) burnFor(b, KING, y);
      }
      break;
    }
    case 'hearthfire':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero' || !inArea(x, u, v)) continue;
        const amount = Math.min(x.maxHp - x.hp, Math.round(x.maxHp * HEARTH_SHARE * pot * (x.healMult ?? 1)));
        x.hp += amount;
        ev.push({ kind: 'heal', to: x.id, amount });
        if (top) cleanse(b, x);
        fx(x);
      }
      break;
    case 'cinders':
      for (const x of foesIn(b, u, v, id)) {
        fx(x);
        if (top) kingStrike(b, x, CINDER_POWER * pot, false, ev);
        if (x.alive) burnFor(b, KING, x);
      }
      break;
    case 'flameLeap': {
      const x = jumper!;
      const from = { u: x.u, v: x.v };
      x.u = u;
      x.v = v;
      x.step = undefined;
      x.swing = undefined;
      x.busyUntil = Math.max(x.busyUntil, b.t + TICK_MS * 2);
      if (top) x.hideUntil = b.t + BLINK_HIDE_MS;
      ev.push({ kind: 'blink', by: x.id, from, to: { u, v } });
      fx(x);
      for (const y of b.units.filter((z) => z.alive && z.side === 'foe' && apart(z, { u, v }) <= 1).sort((y, z) => y.id - z.id)) {
        fx(y);
        kingStrike(b, y, LEAP_POWER * pot, false, ev);
        if (y.alive) burnFor(b, KING, y);
      }
      break;
    }
    case 'phoenix': {
      const x = ashen!;
      raise(b, x, top ? 0.6 : PHOENIX_SHARE, ev);
      layShield(b, x, { hp: Math.round(x.maxHp * PHOENIX_SHIELD * pot), until: b.t + SHIELD_MS });
      fx(x);
      break;
    }
    case 'inferno':
      s.falls.push({ at: b.t + INFERNO_MS, u, v, power: INFERNO_POWER, fire: { burn: top }, reach: reachOf(id), ...(pot * reachScale(id) !== 1 ? { mult: pot * reachScale(id) } : {}) });
      ev.push({ kind: 'area', by: 0, id: 'meteor', u, v, ms: INFERNO_MS, reach: reachOf(id) });
      break;
    case 'heatHaze':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero' || !inArea(x, u, v)) continue;
        x.guardUntil = Math.max(x.guardUntil ?? 0, b.t + (top ? 5000 : HAZE_MS));
        fx(x);
      }
      break;
    case 'sunspark': {
      const x = nearestFoeIn(b, u, v);
      if (x) {
        fx(x);
        const before = x.hp;
        kingStrike(b, x, SPARK_POWER * pot, false, ev);
        const dealt = Math.max(0, before - Math.max(0, x.hp));
        const low = mostWounded(b);
        if (low && dealt) mendUnit(low, top ? dealt : dealt / 2, ev);
      }
      break;
    }
    case 'viperStrike': {
      const x = foesIn(b, u, v).sort((y, z) => z.hp - y.hp || y.id - z.id)[0];
      if (x) {
        fx(x);
        kingStrike(b, x, VIPER_POWER * pot, false, ev);
        if (x.alive) for (let i = 0; i < (top ? 4 : VIPER_STACKS); i++) poisonFor(b, KING, x);
      }
      break;
    }
    case 'radiance':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero') continue;
        x.hot = { amount: x.maxHp * RADIANCE_SHARE * pot, every: 1000, next: b.t + 1000, until: b.t + RADIANCE_MS + 1, by: x.id };
        if (top) cleanse(b, x);
        fx(x);
      }
      break;
    // (KING-FIRST 5: the other schools' new spells)
    case 'iceShard': case 'hail': case 'spark': case 'staticShock': case 'ballLightning': case 'thornDart': case 'briarLash': case 'wilt':
    case 'moonbeam': case 'comet': case 'graveBolt': case 'boneSpear': case 'deathMark': {
      const k = STRIKES[id]!;
      const all = b.units.filter((y) => y.alive && y.side === 'foe');
      const hit = k.shape === 'area' ? foesIn(b, u, v, id)
        : k.shape === 'row' ? all.filter((y) => y.v === v).sort((y, z) => y.u - z.u || y.id - z.id)
        : k.shape === 'col' ? all.filter((y) => y.u === u).sort((y, z) => y.v - z.v || y.id - z.id)
        : k.shape === 'near' ? [nearestFoeIn(b, u, v)].filter((y): y is Unit => !!y).concat(top && id === 'spark' ? all.filter((y) => y !== nearestFoeIn(b, u, v) && apart(y, { u, v }) <= 3).sort((y, z) => apart(y, { u, v }) - apart(z, { u, v }) || y.id - z.id).slice(0, 1) : [])
        : foesIn(b, u, v).sort((y, z) => z.hp - y.hp || y.id - z.id).slice(0, 1);
      // (Moonbeam grows a little with each spell cast this fight: its rider)
      const casts = top && id === 'moonbeam' ? (b.log ?? []).filter((e) => e.kind === 'spell').length : 0;
      // (OWNER-LIST C: an area's strike by its shape's share: `spellShapes.ts`)
      const power = k.power * (top ? (STRIKE_TOP[id] ?? 1) : 1) * (1 + 0.1 * Math.min(10, casts)) * (k.shape === 'area' ? reachScale(id) : 1);
      for (const x of hit) {
        fx(x);
        if (id === 'wilt') x.shield = undefined;
        if (power > 0) kingStrike(b, x, power * pot, !!k.heavy, ev);
        else if (top && id === 'staticShock') kingStrike(b, x, 20 * reachScale(id) * pot, false, ev);
        if (!x.alive) continue;
        if (k.ail === 'chill') chillFor(b, x, SLOW_MS, true, true);
        else if (k.ail === 'shock') shockFor(b, KING, x);
        else if (k.ail === 'poison') for (let i = 0; i < (top && id === 'thornDart' ? 2 : 1); i++) poisonFor(b, KING, x);
        else if (k.ail === 'curse') curseFor(b, KING, x, top && id === 'graveBolt' ? HEX_MS * 2 : HEX_MS);
        if (top && id === 'iceShard' && freezeFor(b, x, 1000, true)) x.step = undefined;
        if (top && id === 'comet') burnFor(b, KING, x);
      }
      break;
    }
    case 'frostArmour':
    case 'thornMantle':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero' || !inArea(x, u, v)) continue;
        layShield(b, x, { hp: Math.round(x.maxHp * (id === 'frostArmour' ? FROST_ARMOUR_SHARE : MANTLE_SHARE) * pot), until: b.t + SHIELD_MS * (top ? 1.5 : 1) });
        fx(x);
      }
      break;
    case 'mendingFrost':
    case 'rosewater':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero' || !inArea(x, u, v)) continue;
        const amount = Math.min(x.maxHp - x.hp, Math.round(x.maxHp * (id === 'rosewater' ? ROSE_SHARE : MEND_SHARE) * pot * (x.healMult ?? 1)));
        x.hp += amount;
        ev.push({ kind: 'heal', to: x.id, amount });
        if (top) cleanse(b, x);
        fx(x);
      }
      break;
    case 'glacier':
      for (const x of b.units.filter((y) => y.alive && y.side === 'foe' && y.v === v).sort((y, z) => y.u - z.u || y.id - z.id)) {
        chillFor(b, x, SLOW_MS, true, true);
        if (top && stunFor(b, x, 1000, true)) x.step = undefined;
        fx(x);
      }
      break;
    case 'absoluteZero':
      for (const x of b.units.filter((y) => y.alive && y.side === 'foe')) {
        if (freezeFor(b, x, top ? 4000 : ZERO_MS, true)) x.step = undefined;
        fx(x);
      }
      break;
    case 'squall':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero' || !inReach(reachOf(id), x, u, v)) continue;
        x.hot = { amount: x.maxHp * SQUALL_SHARE * reachScale(id) * pot, every: 1000, next: b.t + 1000, until: b.t + (top ? 8000 : SQUALL_MS) + 1, by: x.id };
        fx(x);
      }
      break;
    case 'seaSpray':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero') continue;
        layShield(b, x, { hp: Math.round(x.maxHp * SPRAY_SHARE * pot), until: b.t + SHIELD_MS });
        x.hasteUntil = b.t + (top ? 5000 : SPRAY_HASTE_MS);
        ev.push({ kind: 'haste', to: x.id, ms: top ? 5000 : SPRAY_HASTE_MS });
        fx(x);
      }
      break;
    case 'eyeOfStorm':
      for (const x of b.units.filter((y) => y.alive && y.side === 'foe').sort((y, z) => z.hp - y.hp || y.id - z.id).slice(0, top ? 10 : EYE_COUNT)) {
        fx(x);
        kingStrike(b, x, STORM_POWER * pot, false, ev);
        if (x.alive) shockFor(b, KING, x);
      }
      break;
    case 'gardensDue':
      for (const x of b.units.filter((y) => y.alive && y.side === 'foe' && (hasAil(y, 'poison', b.t) || hasAil(y, 'curse', b.t) || (y.weakUntil !== undefined && y.weakUntil > b.t)))) {
        fx(x);
        kingStrike(b, x, GARDEN_POWER * pot * (top ? 1.5 : 1), true, ev);
      }
      break;
    case 'fallingStar':
      s.falls.push({ at: b.t + METEOR_MS, u, v, power: STAR_POWER * (top ? 1.5 : 1), reach: reachOf(id), ...(pot * reachScale(id) !== 1 ? { mult: pot * reachScale(id) } : {}) });
      ev.push({ kind: 'area', by: 0, id: 'meteor', u, v, ms: METEOR_MS, reach: reachOf(id) });
      break;
    case 'gravityWell': {
      const by = realHeroes(b).sort((x, y) => apart(x, { u, v }) - apart(y, { u, v }) || x.id - y.id)[0];
      const reach = top ? WELL_TOP : WELL_REACH;
      const fs = b.units.filter((y) => y.alive && y.side === 'foe' && apart(y, { u, v }) <= reach && apart(y, { u, v }) > 0);
      // (each is thrown towards the well's middle, the nearest first, a shove aimed in (a drag would aim at the hero); the hero nearest lends it
      // its strength against their saves)
      for (const x of fs.sort((y, z) => apart(y, { u, v }) - apart(z, { u, v }) || y.id - z.id)) {
        fx(x);
        if (by && x.alive) displace(b, by, x, wayTo(x, { u, v }), Math.min(reach, apart(x, { u, v })), 'shove', ev);
      }
      break;
    }
    case 'timeSlip':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero') continue;
        x.charge = Math.min(CHARGE_MAX, x.charge + (top ? 50 : SLIP_CHARGE));
        fx(x);
      }
      for (const k of Object.keys(s.ready) as SpellId[]) if (k !== id) s.ready[k] = Math.max(b.t, s.ready[k] - SLIP_COOL_MS);
      break;
    case 'eclipse':
      for (const x of b.units.filter((y) => y.alive && y.side === 'foe')) {
        if (x.weakUntil === undefined) x.power = (x.power ?? 1) * HEX_MULT;
        x.weakUntil = Math.max(x.weakUntil ?? 0, b.t + (top ? 7000 : ECLIPSE_MS));
        chillFor(b, x, top ? 7000 : ECLIPSE_MS, true, true);
        fx(x);
      }
      break;
    case 'corpseBurst': {
      const dead = b.units.filter((x) => !x.alive && x.side === 'foe' && inArea(x, u, v));
      for (const d of dead)
        for (const x of b.units.filter((y) => y.alive && y.side === 'foe' && apart(y, d) <= 1)) {
          fx(x);
          kingStrike(b, x, BURST_POWER * pot, false, ev);
          if (top && x.alive) poisonFor(b, KING, x);
        }
      break;
    }
    case 'armyOfDead':
      for (const at of graves.slice(0, top ? 5 : ARMY_WRAITHS)) fx(addUnit(b, 'wraith', at.u, at.v, risen(b, RISEN_BOOST)));
      break;
    case 'dawn':
      for (const x of fallenAll(b)) {
        raise(b, x, top ? 0.5 : DAWN_SHARE, ev);
        fx(x);
      }
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero' || x.id === 0) continue;
        mendUnit(x, x.maxHp * DAWN_SHARE * pot, ev);
        fx(x);
      }
      break;
    case 'shatter':
      for (const x of foesIn(b, u, v, id)) {
        const brittle = isFrozen(b, x) || isSlowed(b, x) || hasAil(x, 'chill', b.t);
        fx(x);
        kingStrike(b, x, SHATTER_POWER * reachScale(id) * pot * (brittle ? (top ? 3 : SHATTER_BRITTLE) : 1), true, ev);
      }
      break;
    case 'gale': {
      // (thrown back from the hero nearest the gust, who lends the shove its strength against the foes' saves)
      const by = b.units.filter((x) => x.alive && x.side === 'hero' && x.id !== 0).sort((x, y) => apart(x, { u, v }) - apart(y, { u, v }) || x.id - y.id)[0];
      const fs = foesIn(b, u, v, id);
      for (const x of fs) fx(x);
      // (OWNER-LIST C: its cone throws by its shape's share, `spellShapes.ts`: one, a cone being nine tiles)
      if (by) moveMany(b, by, fs, Math.round((top ? 3 : GALE_TILES) * reachScale(id)), 'shove', ev);
      break;
    }
    case 'thunderclap':
      for (const x of b.units.filter((y) => y.alive && y.side === 'foe' && b.units.some((h) => h.alive && h.side === 'hero' && h.id !== 0 && apart(h, y) <= 1))) {
        fx(x);
        kingStrike(b, x, THUNDER_POWER * pot, false, ev);
        if (x.alive && stunFor(b, x, top ? 2000 : THUNDER_STUN_MS, true)) x.step = undefined;
      }
      break;
    case 'snare':
      // (OWNER-LIST C: a lance of thorns up one column, its hold half as long again: `spellShapes.ts`)
      for (const x of foesIn(b, u, v, id)) {
        if (stunFor(b, x, Math.round((top ? 3000 : SNARE_MS) * reachScale(id)), true)) x.step = undefined;
        fx(x);
      }
      break;
    case 'charm': {
      const x = foesIn(b, u, v).filter((y) => (y.size ?? 1) <= 1).sort((y, z) => z.hp - y.hp || y.id - z.id)[0];
      if (x) {
        charmFor(b, x, top ? 6000 : CHARM_MS);
        fx(x);
      }
      break;
    }
    case 'foresight':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero' || !inArea(x, u, v)) continue;
        x.hideUntil = Math.max(x.hideUntil ?? 0, b.t + (top ? 3000 : FORESIGHT_MS));
        fx(x);
      }
      break;
    case 'sunbeam':
      for (const x of b.units.filter((y) => y.alive && y.side === 'foe' && Math.abs(y.v - v) <= (top ? 1 : 0)).sort((y, z) => y.u - z.u || y.v - z.v || y.id - z.id)) {
        fx(x);
        kingStrike(b, x, SUNBEAM_POWER * pot, false, ev);
        if (x.alive) burnFor(b, KING, x);
      }
      break;
    case 'venom': {
      const x = foesIn(b, u, v).sort((y, z) => z.hp - y.hp || y.id - z.id)[0];
      if (x) {
        fx(x);
        kingStrike(b, x, VENOM_POWER * pot, false, ev);
        if (x.alive) for (let i = 0; i < (top ? 5 : VENOM_STACKS); i++) poisonFor(b, KING, x);
      }
      break;
    }
    case 'mirage':
      for (const at of room.slice(0, top ? 3 : DECOYS)) fx(addUnit(b, 'decoy', at.u, at.v));
      break;
    case 'drain': {
      const x = foesIn(b, u, v).sort((y, z) => z.hp - y.hp || y.id - z.id)[0];
      if (x) {
        fx(x);
        const before = x.hp;
        kingStrike(b, x, DRAIN_POWER * pot, true, ev);
        const dealt = Math.max(0, before - Math.max(0, x.hp));
        const low = mostWounded(b);
        if (low && dealt) mendUnit(low, dealt, ev);
        if (top && dealt) for (const h of b.units) if (h.alive && h.side === 'hero' && h !== low && inArea(h, u, v)) mendUnit(h, dealt / 2, ev);
      }
      break;
    }
    case 'raisedead':
      for (const x of corpses.slice(0, top ? 3 : RAISE_COUNT)) {
        (s.risen ??= []).push(x.id);
        fx(addUnit(b, 'wraith', x.u, x.v, risen(b, RISEN_BOOST)));
      }
      break;
    case 'cleanse':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero' || !inArea(x, u, v)) continue;
        cleanse(b, x);
        x.slowUntil = undefined;
        x.charmUntil = undefined;
        x.weakUntil = undefined;
        // (a hold or freeze is broken: the hero is free to act on the next tick)
        if (x.stunUntil !== undefined && x.stunUntil > b.t) x.busyUntil = Math.min(x.busyUntil, b.t + TICK_MS);
        x.stunUntil = undefined;
        mendUnit(x, x.maxHp * CLEANSE_HEAL * pot, ev);
        // (and wards them a moment against the next: STATUS-FX)
        ward(b, x);
        if (top) layShield(b, x, { hp: Math.round(x.maxHp * 0.15), until: b.t + SHIELD_MS });
        fx(x);
      }
      break;
    case 'blink': {
      const x = leaper!;
      const from = { u: x.u, v: x.v };
      x.u = u;
      x.v = v;
      x.step = undefined;
      x.swing = undefined;
      x.busyUntil = Math.max(x.busyUntil, b.t + TICK_MS * 2);
      x.hideUntil = b.t + (top ? 3000 : BLINK_HIDE_MS);
      ev.push({ kind: 'blink', by: x.id, from, to: { u, v } });
      fx(x);
      break;
    }
    case 'renewal':
      for (const x of b.units) {
        if (!x.alive || x.side !== 'hero' || !inArea(x, u, v)) continue;
        x.hot = { amount: x.maxHp * RENEWAL_SHARE * pot, every: 1000, next: b.t + 1000, until: b.t + RENEWAL_MS + 1, by: x.id }; // (+1: the eighth second's mend still lands)
        if (top) cleanse(b, x);
        fx(x);
      }
      break;
    case 'hex':
      for (const x of foesIn(b, u, v, id)) {
        // (a second hex only lengthens the first: the attack is cut once)
        if (x.weakUntil === undefined) x.power = (x.power ?? 1) * HEX_MULT;
        x.weakUntil = b.t + HEX_MS;
        // (and its healing is turned to harm: STATUS-FX)
        curseFor(b, KING, x, HEX_MS);
        if (top) chillFor(b, x, SLOW_MS, true, true);
        fx(x);
      }
      break;
    case 'resurrect': {
      const x = fallen!;
      x.alive = true;
      x.hp = Math.max(1, Math.round(x.maxHp * (top ? 0.75 : RESURRECT_SHARE)));
      x.diedAt = undefined;
      x.busyUntil = b.t + 500;
      x.charge = 0;
      x.charge2 = undefined;
      cleanse(b, x);
      ev.push({ kind: 'heal', to: x.id, amount: x.hp });
      fx(x);
      break;
    }
  }
  // (NECRO-RISE: Drain Life, whichever way its passive plays it: the life taken puts the hero longest down back on its feet, once a fight)
  if (id === 'drain' && echo === undefined && !s.drainRose) {
    const down = fallenHeroes(b).sort((x, y) => (x.diedAt ?? 0) - (y.diedAt ?? 0) || x.id - y.id)[0];
    if (down && raiseFree(b, down, DRAIN_RISE, ev)) s.drainRose = true;
  }
  // (ORACLE-STILL: the first Renewal, whichever way its passive plays it)
  if (id === 'renewal' && echo === undefined && !s.renewalStill) {
    s.renewalStill = true;
    for (const x of b.units) if (x.alive && x.side === 'foe' && freezeFor(b, x, RENEWAL_FREEZE_MS, true)) x.step = undefined;
  }
  // (TRAIT-PERKS: the Mystics' echo and Conflux, the Arcanists' answer; an echo has none of its own)
  if (echo === undefined && b.perk) s.mana += perkSpell(b, id, u, v, cost, ev);
  // (KING-FIRST: a Basic gives mana back; what will not fit is spilt, as the bar's own fill is)
  if (echo === undefined && spell.basic) {
    s.mana += BASIC_MANA + (s.kingFx?.mods.basicMana ?? 0);
    if (s.mana > MANA_MAX) {
      const over = s.mana - MANA_MAX;
      s.mana = MANA_MAX;
      s.spill = Math.min(SPILL_MAX, (s.spill ?? 0) + over);
    }
  }
  return true;
}

// (TRAIT-PERKS: a perk's free cast of a king's spell: an echo, Conflux's second)
spellHook.cast = (b, id, u, v, share) => void castSpell(b, id as SpellId, u, v, share);

/** Every tick: meteors that have fallen strike the foes in their reach (a 3x3 unless the fall names another), poison clouds bite, and rallies wear off. */
export function settleFalls(b: Battle, out: BattleEvent[]): void {
  const s = b.spells;
  // (KING-FIRST 9: the spell passives' work to come, only once one has been cast)
  if (s.pv) tickPassives(b, out);
  s.falls.sort((x, y) => x.at - y.at);
  while (s.falls.length && s.falls[0].at <= b.t) {
    const f = s.falls.shift()!;
    const might = kingMight(b);
    for (const x of b.units) {
      if (!x.alive || x.side !== 'foe' || !inReach(f.reach ?? 'square3', x, f.u, f.v)) continue;
      const blaze = f.fire && hasAil(x, 'burn', b.t) ? 3 : 1;
      hurt(b, KING, x, Math.max(1, Math.round((f.power ?? METEOR_POWER) * might * (f.mult ?? 1) * blaze) - defOf(x).def), true, false, out, 'skill');
      // (a meteor, not a shower's star, sets what it strikes burning: STATUS-FX; and an Inferno at its top rank)
      if (f.power === undefined || (x.alive && f.fire?.burn)) burnFor(b, KING, x);
    }
  }
  for (const c of s.clouds) {
    while (c.next <= b.t && c.next <= c.until) {
      c.next += POISON_EVERY;
      const might = kingMight(b);
      for (const x of b.units.filter((y) => y.alive && y.side === 'foe' && inReach(c.reach ?? 'square3', y, c.u, c.v))) {
        tagged(out, 'poison', () => hurt(b, KING, x, Math.round(POISON_DMG * might * (c.mult ?? 1)), false, false, out, 'dot'));
        // (and each bite leaves a stack of poison: STATUS-FX)
        poisonFor(b, KING, x);
      }
    }
  }
  s.clouds = s.clouds.filter((c) => c.until > b.t);
  for (const x of b.units) {
    if (x.rallyUntil !== undefined && x.rallyUntil <= b.t) {
      x.power = (x.power ?? 1) / (x.rallyMult ?? RALLY_MULT);
      x.rallyUntil = undefined;
      x.rallyMult = undefined;
    }
    if (x.weakUntil !== undefined && x.weakUntil <= b.t) {
      x.power = (x.power ?? 1) / (x.weakMult ?? HEX_MULT);
      x.weakUntil = undefined;
      x.weakMult = undefined;
    }
  }
}

/* -------------------------------------------------------------- the loadout */

/** The spells a player knows, the school slots' spells and the open slot's (the Schools of the Crown: `schools.ts`). Kept in the Meta. */
export interface Loadout {
  owned: SpellId[];
  /** The school slots (three at most). */
  equipped: SpellId[];
  /** The open slot: any spell known (KING-SPELLS batch 2). */
  open?: SpellId;
  /** The school the loadout was last fitted to (`fitSchool`); unset on a save from before the schools. */
  school?: string;
  /** Each spell's rank above the first (KING-SPELLS batch 3, `spellRanks.ts`); a spell not listed is rank 1. */
  ranks?: Partial<Record<SpellId, number>>;
  /** SPELL-SLOTS: the spell slots this save holds open whatever its stars (`spellSlots.ts`): what a save from before the slots had filled.
   *  Unset means one, the slot every save starts with. */
  slots?: number;
}

/** The spell a new save carries in its one slot (SPELL-SLOTS; `schools.ts` calls it `OPEN_START`). Heal: of the spells a new save knows it
 *  is the one that holds the first army to about two tries on its own (`docs/notes/spell-slots.md`). */
export const FIRST_SPELL: SpellId = 'heal';

/** A new save's: the starting three known, and Heal in its one slot, the open slot (SPELL-SLOTS; the other slots open with the army stars,
 *  `spellSlots.ts`). */
export const newLoadout = (): Loadout => ({ owned: [...STARTER_SPELLS], equipped: [], open: FIRST_SPELL });
/** A save from before the spells, or before the slots, with nothing saved: the starting three in the slots, as it had them. */
const oldLoadout = (): Loadout => ({ owned: [...STARTER_SPELLS], equipped: [...STARTER_SPELLS] });

/** The total power of some spells. */
export const powerOf = (ids: readonly SpellId[]) => ids.reduce((n, id) => n + SPELLS[id].power, 0);

/** A loadout read from a saved value: the starting three are always known (and in the slots when nothing was saved); the slots and the open
 *  slot hold only spells known, three at most in the slots. The slots it has filled stay open (`slots`). Old saves keep every spell they own; the page then fits the slots to the ruler's
 *  school (`fitSchool`). */
export function readLoadout(raw: unknown): Loadout {
  const l = oldLoadout();
  // (SPELL-SLOTS: a save keeps open the slots it had filled, so one from before the slots loses no spell)
  const keep = (saved: unknown): Loadout => {
    const n = Math.min(LOADOUT_SIZE + 1, Math.max(typeof saved === 'number' && Number.isFinite(saved) ? Math.floor(saved) : 0, l.equipped.length + (l.open ? 1 : 0)));
    if (n > 1) l.slots = n;
    return l;
  };
  if (!raw || typeof raw !== 'object') return keep(undefined);
  const list = (x: unknown): SpellId[] => (Array.isArray(x) ? [...new Set(x.filter((id): id is SpellId => typeof id === 'string' && id in SPELLS))] : []);
  const r = raw as Record<string, unknown>;
  l.owned = [...new Set([...STARTER_SPELLS, ...list(r.owned)])];
  l.equipped = (Array.isArray(r.equipped) ? list(r.equipped).filter((id) => l.owned.includes(id)) : [...STARTER_SPELLS]).slice(0, LOADOUT_SIZE);
  if (typeof r.open === 'string' && l.owned.includes(r.open as SpellId) && !l.equipped.includes(r.open as SpellId)) l.open = r.open as SpellId;
  if (typeof r.school === 'string') l.school = r.school;
  // (the ranks: whole numbers from 2 to the top, on real spells; a spell not yet known keeps its rank for when it is)
  if (r.ranks && typeof r.ranks === 'object') {
    const ranks: Partial<Record<SpellId, number>> = {};
    for (const [id, n] of Object.entries(r.ranks as Record<string, unknown>)) if (id in SPELLS && typeof n === 'number' && n >= 2) ranks[id as SpellId] = Math.min(RANK_MAX, Math.floor(n));
    if (Object.keys(ranks).length) l.ranks = ranks;
  }
  return keep(r.slots);
}
