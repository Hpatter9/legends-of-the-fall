import { MYTHIC_KINDS } from './mythicRules';
// Hero talents: a small tree for every hero kind, kept per kind in the meta like levels and shards. Four cheap stat nodes
// (tier 1), a choice between two changes to the hero's own skill (tier 2) and a capstone choice between two strong, flavourful
// options (tier 3): eight nodes, of which a hero takes at most seven (one of each pair). A node costs its tier in points (1, 2,
// 3), so a full tree is 9 points; tier 2 opens with two tier-1 nodes taken and tier 3 with a tier-2 node taken. Points come
// from the hero's level (one every `LEVEL_POINT_EVERY` levels) and from shards (`SHARD_POINT_COST` of a kind's shards buy one,
// up to `MAX_SHARD_POINTS`; the shards still count towards its rank, so spending them never lowers it). A respec costs crowns
// and gives every point back.
//
// A tree is data. The nodes' numbers reach the fight as a hero's `EquipStats` (`heroStats` below puts the talents together
// with the equipment): the stat nodes are stats, a skill or passive change is a number under a key of `EquipStats.tal` that
// the skills in `abilities.ts` read (`TAL_KEYS`), and a capstone may also be an ability run by the same hooks as an Epic
// piece of equipment's (`equipFx.ts`). A hero with no talents taken has none of it, so every fight plays out as before.
// Pure rules: no Pixi, no DOM, no randomness of its own.

import { fightLoadout } from './books';
import { fightLevels } from './skillLevels';
import type { Ability, Kind, Trig } from './equipBases';
import { addStats, capStats, emptyStats, STAT_KEYS, type EquipStats, type StatKey } from './equipment';
import { levelOfKind, milestonePoints } from './levels';
import type { Meta } from './meta';
import { awakenSpent } from './awakenRules';
import { awakenStats } from './awaken';
import { ALL_HEROES, COMING_HEROES } from './units';
import { DEEP_KITS, deepNodes } from './talentsDeep';
import { HERO_KITS } from './heroKits';
import { KITS, POW_SHARE } from './abilities';
import { withHall } from './hall';
import { ABILITIES, ABILITY_SHORT, profileOf, type Scores } from './stats';

/** One point for every this many levels (3, 6, 9, ... 99), and one more at each deep milestone (levels 40 to 100: `levelPoints`). */
export const LEVEL_POINT_EVERY = 3;
/** Shards of a kind that buy one point, and how many points shards can buy. */
export const SHARD_POINT_COST = 3;
export const MAX_SHARD_POINTS = 3;
/** What a node costs, by tier. */
export const TIER_COST: readonly number[] = [0, 1, 2, 3, 5, 7, 8, 9];
/** The lasting level a tier opens at (the deep rows, `talentsDeep.ts`; the first three open from the start). */
export const TIER_LEVEL: readonly number[] = [0, 1, 1, 1, 40, 60, 80, 100];
/** The tiers of a full tree: three to start with and four deep rows. */
export const TALENT_TIERS = 7;
/** Tier-1 nodes that must be taken before tier 2 opens. */
export const TIER2_NEEDS = 2;
/** A respec costs this much, and this much more for each point spent. */
export const RESPEC_BASE = 50;
export const RESPEC_PER_POINT = 25;

/** The skill and passive changes a node can make (`EquipStats.tal`), and what each does. The skills read them in `abilities.ts`. */
export const TAL_KEYS: Readonly<Record<string, string>> = {
  pow: 'Skill damage, healing and what a skill calls up: a share more of the hero\'s attack while it casts',
  ultPow: 'The same, for the ultimate only',
  dur: 'A share longer for what a skill lasts (taunts, guards, stuns, charms, songs, banners, curses, burning ground, traps)',
  reach: 'Tiles more reach or radius for a skill',
  extra: 'One more of what a skill makes (strikes, jumps, traps, treants, a second volley or meteor)',
  castHeal: 'A share of max hp healed when the skill goes off',
  castShield: 'A shield of this share of max hp (3s) when the skill goes off',
  castHaste: 'Milliseconds of haste when the skill goes off',
  refund: 'Charge given back when the skill goes off',
  skillSlow: 'Milliseconds the skill slows what it hits',
  skillStun: 'Milliseconds the skill holds what it hits',
  ultRate: 'A share faster charge for the ultimate',
  block: 'More of a blow from the front turned aside',
  thorns: 'More of a melee blow taken sent back',
  leech: 'More of the damage its blows deal healed',
  huddle: 'Less taken from each ally beside it',
  rage: 'More attack as its health falls',
  frenzyMax: 'More stacks of the kill frenzy',
};

export interface TalentNode {
  /** `<kind>:<tier><letter>`; the letter is the node's place in its row. */
  id: string;
  tier: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  name: string;
  /** What it does, in plain words. */
  text: string;
  /** An icon of the equipment set (`src/art/equip/<icon>.png`). */
  icon: string;
  /** Stat shares it adds (`def` is flat). */
  stats?: Partial<Record<StatKey, number>>;
  /** Ability score points it adds (a tier-1 node that gave health gives CON +2, one that gave attack the hero's blow ability +2: STATS
   *  batch 2, the design's section 6). */
  scores?: Partial<Scores>;
  /** Skill and passive changes (`TAL_KEYS`). */
  tal?: Record<string, number>;
  /** Abilities it switches on (ids of `TALENT_ABILITIES`). */
  abilities?: string[];
}

export interface TalentTree {
  kind: string;
  nodes: TalentNode[];
}

// ---- the abilities the capstones use (run by `equipFx.ts`) ----
export const TALENT_ABILITIES: Record<string, Ability> = {};
const ab = (id: string, name: string, trig: Trig, kind: Kind, o: Partial<Ability> = {}): string => {
  TALENT_ABILITIES[id] = { id, name, trig, kind, ...o };
  return id;
};

// ---- writing a tree ----
const pct = (v: number) => `${Math.round(v * 100)}%`;
const STAT_TEXT: Record<StatKey, (v: number) => string> = {
  hp: (v) => `+${pct(v)} hp`,
  atk: (v) => `+${pct(v)} attack`,
  def: (v) => `+${Math.round(v * 10) / 10} defence`,
  atkSpeed: (v) => `+${pct(v)} attack speed`,
  moveSpeed: (v) => `+${pct(v)} move speed`,
  crit: (v) => `+${pct(v)} crit chance`,
  range: (v) => `+${v} range`,
  dodge: (v) => `+${pct(v)} dodge`,
  charge: (v) => `+${pct(v)} faster pool refill`,
  regen: (v) => `mends ${Math.round(v * 1000) / 10}% hp a second`,
  resist: (v) => `+${pct(v)} resist to burning and bleeding`,
  jump: (v) => `+${v} jump`,
};
export const statText = (stats: Partial<Record<StatKey, number>>): string => STAT_KEYS.filter((k) => stats[k]).map((k) => STAT_TEXT[k](stats[k]!)).join(', ');

type Stats = Partial<Record<StatKey, number>>;
interface Pick {
  name: string;
  icon: string;
  text: string;
  stats?: Stats;
  tal?: Record<string, number>;
  abilities?: string[];
}
const LETTERS = 'abcd';
/** The score points a tier-1 stat node gives in place of its health or attack share (`NODE_SCORE` each). */
export const NODE_SCORE = 2;
function nodeScores(kind: string, stats: Stats): Partial<Scores> | undefined {
  const p = profileOf(kind);
  if (!p || (!stats.hp && !stats.atk)) return undefined;
  const out: Partial<Scores> = {};
  if (stats.hp) out.con = (out.con ?? 0) + NODE_SCORE;
  if (stats.atk) out[p.blow] = (out[p.blow] ?? 0) + NODE_SCORE;
  return out;
}
/** Score points in words: "CON +2". */
export const scoreText = (s: Partial<Scores>): string => ABILITIES.filter((a) => s[a]).map((a) => `${ABILITY_SHORT[a]} +${s[a]}`).join(', ');
/** Four stat nodes, then the two choices of tier 2 and of tier 3. */
function tree(kind: string, ones: [string, string, Stats][], twos: [Pick, Pick], threes: [Pick, Pick]): TalentTree {
  const nodes: TalentNode[] = [];
  ones.forEach(([name, icon, stats], i) => {
    // (a health node is CON +2 and an attack node the blow ability +2, the ids and names kept; the rest stay shares until the batches that
    // give DEX its crit and Armour Class and INT its cooldowns)
    const scores = nodeScores(kind, stats);
    const rest: Stats = { ...stats };
    if (scores) {
      delete rest.hp;
      delete rest.atk;
    }
    const left = Object.keys(rest).length ? rest : undefined;
    const text = [scores ? scoreText(scores) : '', left ? statText(left) : ''].filter(Boolean).join(', ');
    nodes.push({ id: `${kind}:1${LETTERS[i]}`, tier: 1, name, text, icon, ...(left ? { stats: left } : {}), ...(scores ? { scores } : {}) });
  });
  twos.forEach((p, i) => nodes.push({ id: `${kind}:2${LETTERS[i]}`, tier: 2, ...p }));
  threes.forEach((p, i) => nodes.push({ id: `${kind}:3${LETTERS[i]}`, tier: 3, ...p }));
  return { kind, nodes };
}
const HP = 0.05;
const ATK = 0.05;

export const TREES: Readonly<Record<string, TalentTree>> = {
  knight: tree(
    'knight',
    [['Tempered Steel', 'plate', { hp: HP }], ['Drill Sergeant', 'sword', { atk: ATK }], ['Sturdy Greaves', 'boots', { def: 1 }], ['Second Wind', 'elixir', { regen: 0.004 }]],
    [
      { name: 'Bulwark', icon: 'bastion', text: 'Shield Wall lasts half as long again (6s).', tal: { dur: 0.5 } },
      { name: 'Wide Guard', icon: 'aegis', text: 'Shield Wall draws foes from 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: 'Unbreakable', icon: 'amulet', text: 'Once a fight, when he would fall he rises at 30% health.', abilities: [ab('tl_knight_revive', 'Unbreakable', 'death', 'revive', { v: 0.3 })] },
      { name: "Captain's Shout", icon: 'drum', text: 'Every 10s, allies within 3 tiles hit a quarter harder for 4s.', abilities: [ab('tl_knight_shout', "Captain's Shout", 'tick', 'rally', { n: 10, w: 4, show: true })] },
    ],
  ),
  samurai: tree(
    'samurai',
    [['Whetstone', 'katana', { atk: ATK }], ['Calm Mind', 'pendant', { crit: 0.03 }], ['Footwork', 'boots', { moveSpeed: 0.06 }], ['Hardened Robes', 'gi', { hp: 0.04 }]],
    [
      { name: 'Longer Draw', icon: 'longbow', text: 'Iaido dashes one tile further (5).', tal: { reach: 1 } },
      { name: 'Twin Cuts', icon: 'blade', text: 'Iaido cuts {pow} deeper.', tal: { pow: 0.35 } },
    ],
    [
      { name: 'Death Blossom', icon: 'ruby', text: 'Each kill gives back a quarter of the pool.', abilities: [ab('tl_samurai_blossom', 'Death Blossom', 'kill', 'charge', { v: 50 })] },
      { name: "Master's Focus", icon: 'scroll', text: '+12% attack speed and +8% crit chance.', stats: { atkSpeed: 0.12, crit: 0.08 } },
    ],
  ),
  kunoichi: tree(
    'kunoichi',
    [['Light Foot', 'boots', { moveSpeed: 0.06 }], ['Poisoned Edge', 'dagger', { atk: ATK }], ['Dancer', 'silk', { dodge: 0.03 }], ['Keen Eyes', 'spectacles', { crit: 0.03 }]],
    [
      { name: 'Lingering Shadow', icon: 'shadowcloak', text: 'After her skill 2 or her ultimate she is hasted for 3s.', tal: { castHaste: 3000 } },
      { name: 'Deadly Backstab', icon: 'dagger', text: 'Sneak Attack stabs {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Smoke Bomb', icon: 'vial', text: 'Every 9s she cannot be targeted for 2s.', abilities: [ab('tl_kunoichi_smoke', 'Smoke Bomb', 'tick', 'stealth', { n: 9, w: 2, show: true })] },
      { name: 'Venom Blades', icon: 'elixir', text: '30% of her blows make the foe bleed.', abilities: [ab('tl_kunoichi_venom', 'Venom Blades', 'hit', 'bleed', { p: 0.3, v: 0.25 })] },
    ],
  ),
  archer: tree(
    'archer',
    [['Fletcher', 'bow', { atk: ATK }], ['Steady Hands', 'ring', { crit: 0.03 }], ['Light Quiver', 'hide', { atkSpeed: 0.04 }], ['Hunter\'s Cloak', 'cloak', { hp: 0.04 }]],
    [
      { name: 'Extra Arrow', icon: 'longbow', text: 'Volley is followed by a second, smaller one a moment later.', tal: { extra: 1 } },
      { name: 'Barbed Heads', icon: 'crossbow', text: 'Foes struck by Volley are slowed for 2s.', tal: { skillSlow: 2000 } },
    ],
    [
      { name: 'Marksman', icon: 'spectacles', text: 'Every 4th arrow hits twice as hard.', abilities: [ab('tl_archer_marksman', 'Marksman', 'nth', 'smite', { n: 4, v: 1 })] },
      { name: 'Ghillie Cloak', icon: 'shadowcloak', text: 'Hidden for 3s at the start and again every 12s.', abilities: [ab('tl_archer_ghillie', 'Ghillie Cloak', 'start', 'stealth', { w: 3 }), ab('tl_archer_ghillie2', 'Ghillie Cloak', 'tick', 'stealth', { n: 12, w: 3, show: true })] },
    ],
  ),
  wizard: tree(
    'wizard',
    [['Ember Focus', 'wand', { atk: ATK }], ['Warded Robes', 'robe', { hp: 0.04 }], ['Quick Chant', 'scroll', { charge: 0.1 }], ['Cinder Ring', 'ring', { def: 1 }]],
    [
      { name: 'Twin Fireball', icon: 'orb', text: 'A second, smaller fireball follows the first.', tal: { extra: 1 } },
      { name: 'Searing Ground', icon: 'ruby', text: 'The burning ground lasts nearly twice as long (7s).', tal: { dur: 0.75 } },
    ],
    [
      { name: 'Wildfire', icon: 'emberrobe', text: '40% of his blows burst into flame: half again on the foes beside the target.', abilities: [ab('tl_wizard_wildfire', 'Wildfire', 'hit', 'splash', { p: 0.4, v: 0.5 })] },
      { name: 'Mana Siphon', icon: 'sapphire', text: 'Each kill feeds the king 8 mana and gives back 20% of the pool.', abilities: [ab('tl_wizard_siphon', 'Mana Siphon', 'kill', 'mana', { v: 8 }), ab('tl_wizard_siphon2', 'Mana Siphon', 'kill', 'charge', { v: 40 })] },
    ],
  ),
  ninjaMonk: tree(
    'ninjaMonk',
    [['Iron Knuckles', 'fist', { atk: ATK }], ['Lotus Stance', 'gi', { dodge: 0.03 }], ['Swift Hands', 'ring', { atkSpeed: 0.04 }], ['Hard Body', 'plate', { hp: HP }]],
    [
      { name: 'Pressure Points', icon: 'bone', text: 'Flurry of Blows holds the foe for 2.4s.', tal: { dur: 0.6 } },
      { name: 'Fourth Fist', icon: 'fist', text: 'Flurry of Blows lands a fourth strike.', tal: { extra: 1 } },
    ],
    [
      { name: 'Stunning Palm', icon: 'idol', text: 'Every 3rd blow stuns the foe for 0.8s.', abilities: [ab('tl_ninjaMonk_palm', 'Stunning Palm', 'nth', 'stun', { n: 3, w: 0.8 })] },
      { name: 'Inner Calm', icon: 'bell', text: 'Mends 3% of his health every 2s.', abilities: [ab('tl_ninjaMonk_calm', 'Inner Calm', 'tick', 'heal', { n: 2, v: 0.03 })] },
    ],
  ),
  peasant: tree(
    'peasant',
    [['Hardy Stock', 'jerkin', { hp: HP }], ['Sharpened Spear', 'spear', { atk: ATK }], ['Thick Boots', 'boots', { def: 1 }], ['Bread for the March', 'vial', { regen: 0.004 }]],
    [
      { name: 'Shields Up', icon: 'aegis', text: 'Phalanx lasts half as long again (4.5s).', tal: { dur: 0.5 } },
      { name: 'Pitchfork Wall', icon: 'spear', text: 'Phalanx covers allies 1 tile further.', tal: { reach: 1 } },
    ],
    [
      { name: 'Rabble Rouser', icon: 'drum', text: 'Every 10s, allies within 3 tiles hit a quarter harder for 4s.', abilities: [ab('tl_peasant_rouser', 'Rabble Rouser', 'tick', 'rally', { n: 10, w: 4, show: true })] },
      { name: 'Militia Pride', icon: 'charm', text: 'Takes 6% less from each ally beside him (up to 3), and +5% hp.', tal: { huddle: 0.06 }, stats: { hp: 0.05 } },
    ],
  ),
  lightningMage: tree(
    'lightningMage',
    [['Storm Focus', 'stormstaff', { atk: ATK }], ['Grounded Boots', 'boots', { def: 1 }], ['Conductor', 'ring', { charge: 0.1 }], ['Static Cloak', 'cloak', { hp: 0.04 }]],
    [
      { name: 'Forked Bolt', icon: 'stormstaff', text: 'Chain Lightning jumps through two more foes.', tal: { extra: 2 } },
      { name: 'Overcharge', icon: 'sapphire', text: 'Chain Lightning hits {pow} harder.', tal: { pow: 0.35 } },
    ],
    [
      { name: 'Storm Conduit', icon: 'orb', text: '30% of her blows leap on to a second foe.', abilities: [ab('tl_lightningMage_conduit', 'Storm Conduit', 'hit', 'chain', { p: 0.3, v: 0.6 })] },
      { name: 'Thunderclap', icon: 'bell', text: 'Foes struck by Chain Lightning are held for 0.7s.', tal: { skillStun: 700 } },
    ],
  ),
  wanderer: tree(
    'wanderer',
    [['Kind Heart', 'amulet', { hp: HP }], ['Travelling Light', 'boots', { moveSpeed: 0.06 }], ['Quiet Prayer', 'scroll', { charge: 0.1 }], ['Road-worn Cloak', 'cloak', { def: 1 }]],
    [
      { name: 'Lasting Light', icon: 'lyre', text: 'Healing Mist guards for 3.5s and hangs longer.', tal: { dur: 0.75 } },
      { name: 'Radiant Wave', icon: 'emerald', text: 'Healing Mist heals {pow} more.', tal: { pow: 0.5 } },
    ],
    [
      { name: 'Second Chance', icon: 'feather', text: 'Once a fight, when she would fall she rises at 30% health.', abilities: [ab('tl_wanderer_chance', 'Second Chance', 'death', 'revive', { v: 0.3 })] },
      { name: "Shepherd's Flame", icon: 'vial', text: 'Every 8s the weakest ally is healed 18% of its health.', abilities: [ab('tl_wanderer_flame', "Shepherd's Flame", 'tick', 'healAlly', { n: 8, v: 0.18, show: true })] },
    ],
  ),
  kitsune: tree(
    'kitsune',
    [['Fox Cunning', 'spectacles', { crit: 0.03 }], ['Soft Paws', 'boots', { moveSpeed: 0.06 }], ['Spirit Fur', 'silk', { hp: HP }], ['Bright Tails', 'charm', { atk: ATK }]],
    [
      { name: 'Lingering Charm', icon: 'pendant', text: 'Charm Monster and Mass Polymorph last half as long again.', tal: { dur: 0.5 } },
      { name: 'Far-sighted', icon: 'spectacles', text: 'Charm Monster reaches 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: 'Nine Tails Unbound', icon: 'orb', text: 'Mass Polymorph charges 40% faster, and +10% pool refill.', tal: { ultRate: 0.4 }, stats: { charge: 0.1 } },
      { name: 'Foxfire', icon: 'ruby', text: '35% of her blows set the foe alight.', abilities: [ab('tl_kitsune_foxfire', 'Foxfire', 'hit', 'burn', { p: 0.35, v: 0.3 })] },
    ],
  ),
  karasu: tree(
    'karasu',
    [['Black Feathers', 'feather', { atk: ATK }], ['Hollow Bones', 'bone', { moveSpeed: 0.06 }], ['Sharp Talons', 'dagger', { crit: 0.03 }], ['Wing Muscle', 'harness', { hp: 0.04 }]],
    [
      { name: 'Talon Strike', icon: 'scythe', text: 'Swoop strikes {pow} harder.', tal: { pow: 0.4 } },
      { name: 'Wind Rider', icon: 'feather', text: 'After his skill 2 or his ultimate he is hasted for 3s.', tal: { castHaste: 3000 } },
    ],
    [
      { name: 'Storm Caller', icon: 'stormstaff', text: 'Cloud of Daggers hits 40% harder and charges 40% faster.', tal: { ultPow: 0.4, ultRate: 0.4 } },
      { name: 'Rending Talons', icon: 'axe', text: '35% of his blows make the foe bleed.', abilities: [ab('tl_karasu_rend', 'Rending Talons', 'hit', 'bleed', { p: 0.35, v: 0.25 })] },
    ],
  ),
  yamabushi: tree(
    'yamabushi',
    [['Mountain Stance', 'plate', { hp: 0.03 }], ['Staff Drill', 'spear', { atk: 0.03 }], ['Iron Sandals', 'boots', { def: 1 }], ['Deep Breath', 'elixir', { regen: 0.002 }]],
    [
      { name: 'Gale Force', icon: 'feather', text: 'Gust of Wind reaches 1 tile further.', tal: { reach: 1 } },
      { name: 'Hurricane', icon: 'stormstaff', text: 'Gust of Wind hits {pow} harder, and Tempest {pow:ult} harder.', tal: { pow: 0.2 } },
    ],
    [
      { name: 'Eye of the Storm', icon: 'orb', text: 'Tempest hits a quarter harder, stuns 30% longer and charges 20% faster.', tal: { ultPow: 0.25, dur: 0.3, ultRate: 0.2 } },
      { name: 'Mountain Spirit', icon: 'idol', text: 'Once, when low, he takes half damage for 3s and mends 12% of his health.', abilities: [ab('tl_yamabushi_spirit', 'Mountain Spirit', 'low', 'guard', { w: 3 }), ab('tl_yamabushi_spirit2', 'Mountain Spirit', 'low', 'heal', { v: 0.12 })] },
    ],
  ),
  werewolf: tree(
    'werewolf',
    [['Thick Pelt', 'hide', { hp: HP }], ['Sharp Fangs', 'bone', { atk: ATK }], ['Night Hunter', 'boots', { moveSpeed: 0.06 }], ['Wild Eyes', 'spectacles', { crit: 0.03 }]],
    [
      { name: 'Bloodthirst', icon: 'scythe', text: 'Pounce bites {pow} harder, and heals him for that much more.', tal: { pow: 0.3 } },
      { name: 'Savage Pace', icon: 'boots', text: 'His kill frenzy stacks two higher (five).', tal: { frenzyMax: 2 } },
    ],
    [
      { name: "Hunter's Instinct", icon: 'ruby', text: 'Each kill heals him a tenth of his health.', abilities: [ab('tl_werewolf_instinct', "Hunter's Instinct", 'kill', 'heal', { v: 0.1 })] },
      { name: 'Undying Beast', icon: 'amulet', text: 'Once a fight, when he would fall he rises at a fifth of his health.', abilities: [ab('tl_werewolf_undying', 'Undying Beast', 'death', 'revive', { v: 0.2 })] },
    ],
  ),
  minotaur: tree(
    'minotaur',
    [['Bull Neck', 'plate', { hp: HP }], ['Heavy Horns', 'maul', { atk: ATK }], ['Hide Plates', 'scale', { def: 1 }], ['Thundering Hooves', 'boots', { moveSpeed: 0.06 }]],
    [
      { name: 'Longer Charge', icon: 'boots', text: 'Gore Charge runs 2 tiles further.', tal: { reach: 2 } },
      { name: 'Skull Crusher', icon: 'maul', text: 'The foe he hits is stunned for 2.7s.', tal: { dur: 0.8 } },
    ],
    [
      { name: 'Rampage', icon: 'axe', text: 'Each kill gives back 30% of the pool.', abilities: [ab('tl_minotaur_rampage', 'Rampage', 'kill', 'charge', { v: 60 })] },
      { name: 'Thick Hide', icon: 'bastion', text: 'Blows from the front lose 15%, and +1 defence.', tal: { block: 0.15 }, stats: { def: 1 } },
    ],
  ),
  satyr: tree(
    'satyr',
    [['Goat Legs', 'boots', { moveSpeed: 0.06 }], ['Wild Dance', 'lyre', { atkSpeed: 0.04 }], ['Shaggy Coat', 'hide', { hp: HP }], ['Horned Brow', 'circlet', { atk: ATK }]],
    [
      { name: 'Endless Tune', icon: 'lyre', text: 'Pipes of Pan last 60% longer.', tal: { dur: 0.6 } },
      { name: 'Wide Melody', icon: 'bell', text: 'The pipes carry 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: 'Healing Notes', icon: 'emerald', text: 'Every 6s the weakest ally is healed 15% of its health.', abilities: [ab('tl_satyr_notes', 'Healing Notes', 'tick', 'healAlly', { n: 6, v: 0.15, show: true })] },
      { name: 'Fleet Hooves', icon: 'feather', text: '+12% move speed and +8% dodge.', stats: { moveSpeed: 0.12, dodge: 0.08 } },
    ],
  ),
  gorgon: tree(
    'gorgon',
    [['Scale Plates', 'scale', { def: 1 }], ['Baleful Eye', 'spectacles', { atk: ATK }], ['Stone Heart', 'idol', { hp: HP }], ['Slow Coil', 'charm', { charge: 0.1 }]],
    [
      { name: 'Longer Stare', icon: 'emerald', text: 'The foes she stiffens stay stone 60% longer.', tal: { dur: 0.6 } },
      { name: 'Wide Gaze', icon: 'spectacles', text: 'Her gaze and the Gaze of Medusa reach 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: 'Stone Mastery', icon: 'sapphire', text: 'The Gaze of Medusa hits 50% harder and charges 50% faster.', tal: { ultPow: 0.5, ultRate: 0.5 } },
      { name: 'Basilisk Venom', icon: 'vial', text: '35% of her shots curse the foe.', abilities: [ab('tl_gorgon_venom', 'Basilisk Venom', 'hit', 'curse', { p: 0.35, v: 0.2 })] },
    ],
  ),
  samuraiCommander: tree(
    'samuraiCommander',
    [['Lacquered Armour', 'lamellar', { hp: HP }], ['Commander\'s Blade', 'katana', { atk: ATK }], ['War Paint', 'charm', { crit: 0.03 }], ['Marching Drill', 'boots', { moveSpeed: 0.06 }]],
    [
      { name: 'Lasting Banner', icon: 'drum', text: 'War Banner and Rallying Cry last 60% longer.', tal: { dur: 0.6 } },
      { name: 'Far Banner', icon: 'bell', text: 'War Banner covers allies 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: 'Inspiring Presence', icon: 'circlet', text: 'Rallying Cry charges 60% faster, and +10% pool refill.', tal: { ultRate: 0.6 }, stats: { charge: 0.1 } },
      { name: "Warlord's Stride", icon: 'harness', text: 'Every 8s he is hasted for 3s, and he hits 5% harder.', stats: { atk: 0.05 }, abilities: [ab('tl_samuraiCommander_stride', "Warlord's Stride", 'tick', 'haste', { n: 8, w: 3, show: true })] },
    ],
  ),
  paladin: tree(
    'paladin',
    [['Blessed Plate', 'plate', { hp: HP }], ['Holy Mace', 'mace', { atk: ATK }], ['Oath of Steel', 'aegis', { def: 1 }], ['Prayer', 'scroll', { regen: 0.004 }]],
    [
      { name: 'Righteous Anger', icon: 'bell', text: 'Divine Smite holds foes on him 70% longer.', tal: { dur: 0.7 } },
      { name: 'Lay on Hands', icon: 'emerald', text: 'Divine Smite heals and strikes {pow} harder.', tal: { pow: 0.45 } },
    ],
    [
      { name: 'Aegis of Light', icon: 'bastion', text: 'His skill 2 and his ultimate give him a shield of 15% of his health for 3s.', tal: { castShield: 0.15 } },
      { name: 'Retribution', icon: 'thornplate', text: '30% of melee blows taken are answered with half the blow.', abilities: [ab('tl_paladin_retribution', 'Retribution', 'struck', 'reflect', { p: 0.3, v: 0.5 })] },
    ],
  ),
  cleric: tree(
    'cleric',
    [['Devout', 'amulet', { hp: HP }], ['Censer', 'bell', { charge: 0.1 }], ['Pilgrim Boots', 'boots', { moveSpeed: 0.06 }], ['Plain Robes', 'vestments', { def: 1 }]],
    [
      { name: 'Prolonged Blessing', icon: 'lyre', text: 'Prayer of Healing heals for 8s.', tal: { dur: 0.6 } },
      { name: 'Empowered Prayer', icon: 'tome', text: 'Each second, Prayer of Healing heals {pow} more.', tal: { pow: 0.5 } },
    ],
    [
      { name: 'Healing Hands', icon: 'emerald', text: 'Every 7s the weakest ally is healed 15% of its health.', abilities: [ab('tl_cleric_hands', 'Healing Hands', 'tick', 'healAlly', { n: 7, v: 0.15, show: true })] },
      { name: 'Divine Grace', icon: 'circlet', text: 'Every 6s the allies beside her heal 8% of their health.', abilities: [ab('tl_cleric_grace', 'Divine Grace', 'tick', 'aura', { n: 6, v: 0.08, show: true })] },
    ],
  ),
  druid: tree(
    'druid',
    [['Bark Skin', 'hide', { hp: HP }], ['Thorn Staff', 'wand', { atk: ATK }], ['Forest Boots', 'boots', { moveSpeed: 0.06 }], ['Green Thumb', 'emerald', { regen: 0.004 }]],
    [
      { name: 'Heartwood', icon: 'idol', text: 'The treant she calls hits {pow} harder.', tal: { pow: 0.4 } },
      { name: 'Twin Saplings', icon: 'tome', text: 'She can keep a second treant standing.', tal: { extra: 1 } },
    ],
    [
      { name: 'Briar Cloak', icon: 'thornplate', text: 'Sends back a further quarter of a melee blow.', tal: { thorns: 0.25 } },
      { name: 'Verdant Touch', icon: 'vial', text: 'Every 5s the weakest ally is healed 15% of its health.', abilities: [ab('tl_druid_touch', 'Verdant Touch', 'tick', 'healAlly', { n: 5, v: 0.15, show: true })] },
    ],
  ),
  barbarian: tree(
    'barbarian',
    [['Thick Skull', 'plate', { hp: HP }], ['Notched Axe', 'axe', { atk: ATK }], ['War Cry', 'drum', { charge: 0.1 }], ['Hide Kilt', 'hide', { def: 1 }]],
    [
      { name: 'Cleaving Fury', icon: 'battleaxe', text: 'Whirlwind cuts {pow} deeper.', tal: { pow: 0.4 } },
      { name: 'Wide Swing', icon: 'axe', text: 'Whirlwind reaches a tile further, a 5x5 of tiles.', tal: { reach: 1 } },
    ],
    [
      { name: 'Bloodbath', icon: 'ruby', text: 'Each kill heals him 15% of his health.', abilities: [ab('tl_barbarian_bath', 'Bloodbath', 'kill', 'heal', { v: 0.15 })] },
      { name: 'Berserker', icon: 'scythe', text: 'His rage grows: up to 50% more attack as his health falls.', tal: { rage: 0.5 } },
    ],
  ),
  ranger: tree(
    'ranger',
    [['Keen Sight', 'spectacles', { crit: 0.03 }], ['Hunting Bow', 'bow', { atk: ATK }], ['Forest Stride', 'boots', { moveSpeed: 0.06 }], ['Camouflage', 'hide', { hp: 0.04 }]],
    [
      { name: 'Third Snare', icon: 'crossbow', text: 'Snare lays a third trap.', tal: { extra: 1 } },
      { name: 'Iron Jaws', icon: 'mace', text: 'The foe in a trap is held 75% longer (3.5s).', tal: { dur: 0.75 } },
    ],
    [
      { name: "Hunter's Mark", icon: 'ring', text: '40% of her shots slow the foe for 1.5s.', abilities: [ab('tl_ranger_mark', "Hunter's Mark", 'hit', 'slow', { p: 0.4, w: 1.5 })] },
      { name: 'Poisoned Tips', icon: 'elixir', text: '30% of her shots poison the foe.', abilities: [ab('tl_ranger_poison', 'Poisoned Tips', 'hit', 'bleed', { p: 0.3, v: 0.2 })] },
    ],
  ),
  warlock: tree(
    'warlock',
    [['Dark Focus', 'tome', { atk: 0.03 }], ['Shadow Weave', 'silk', { hp: 0.03 }], ['Whispers', 'scroll', { charge: 0.06 }], ['Bone Charm', 'bone', { def: 1 }]],
    [
      { name: 'Lingering Curse', icon: 'orb', text: 'Eldritch Blast\'s hex burns for 7s.', tal: { dur: 0.4 } },
      { name: 'Soul Feast', icon: 'shard', text: 'Casting his skill 2 or his ultimate heals him 15% of his health.', tal: { castHeal: 0.15 } },
    ],
    [
      { name: 'Blood Pact', icon: 'ruby', text: 'Heals for a further 10% of the damage his blows deal.', tal: { leech: 0.1 } },
      { name: 'Dread Harvest', icon: 'scythe', text: 'The slain burst for his full attack on the foes beside them.', abilities: [ab('tl_warlock_harvest', 'Dread Harvest', 'kill', 'burst', { v: 1 })] },
    ],
  ),
  illusionist: tree(
    'illusionist',
    [['Nimble Fingers', 'ring', { atkSpeed: 0.04 }], ['Silk Sleeves', 'silk', { dodge: 0.03 }], ['Trickster\'s Edge', 'dagger', { atk: ATK }], ['Quick Feet', 'boots', { moveSpeed: 0.06 }]],
    [
      { name: 'Lasting Mirage', icon: 'orb', text: 'The decoys draw the foes 80% longer (5.4s).', tal: { dur: 0.8 } },
      { name: 'Cloak of Mirrors', icon: 'shadowcloak', text: 'Her skill 2 and her ultimate give her a shield of 12% of her health for 3s.', tal: { castShield: 0.12 } },
    ],
    [
      { name: 'Trickster', icon: 'charm', text: '+8% dodge, and 20% of melee blows taken are answered with a strike.', stats: { dodge: 0.08 }, abilities: [ab('tl_illusionist_trick', 'Trickster', 'struck', 'counter', { p: 0.2, v: 0.8 })] },
      { name: 'Vanishing Act', icon: 'vial', text: 'Hidden for 2s at the start and again every 14s.', abilities: [ab('tl_illusionist_vanish', 'Vanishing Act', 'start', 'stealth', { w: 2 }), ab('tl_illusionist_vanish2', 'Vanishing Act', 'tick', 'stealth', { n: 14, w: 2, show: true })] },
    ],
  ),
  gunslinger: tree(
    'gunslinger',
    [['Steady Aim', 'spectacles', { crit: 0.03 }], ['Hot Powder', 'blunderbuss', { atk: ATK }], ['Duster Coat', 'cloak', { hp: 0.04 }], ['Light Trigger', 'ring', { atkSpeed: 0.04 }]],
    [
      { name: 'Longer Barrel', icon: 'longbow', text: 'Piercing Shot reaches 2 tiles further down the line.', tal: { reach: 2 } },
      { name: 'Hollow Points', icon: 'shard', text: 'Piercing Shot hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Trick Shot', icon: 'charm', text: 'Every 3rd shot hits nearly twice as hard.', abilities: [ab('tl_gunslinger_trick', 'Trick Shot', 'nth', 'smite', { n: 3, v: 0.9 })] },
      { name: 'Quick Draw', icon: 'ring', text: 'Piercing Shot gives back 40% of its cost, and +8% attack speed.', tal: { refund: 40 }, stats: { atkSpeed: 0.08 } },
    ],
  ),

  // ---- the second wave of heroes ----
  shambler: tree(
    'shambler',
    [['Grave Soil', 'hide', { hp: HP }], ['Rusted Nails', 'bone', { atk: ATK }], ['Thick Skin', 'scale', { def: 1 }], ['Festering Wounds', 'vial', { regen: 0.004 }]],
    [
      { name: 'Lingering Rot', icon: 'elixir', text: 'Contagion festers half as long again.', tal: { dur: 0.5 } },
      { name: 'Wider Stench', icon: 'bell', text: 'Contagion reaches 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: 'Plague Carrier', icon: 'vial', text: '35% of his blows make the foe bleed.', abilities: [ab('tl_shambler_plague', 'Plague Carrier', 'hit', 'bleed', { p: 0.35, v: 0.25 })] },
      { name: 'Rise Again', icon: 'amulet', text: 'Once a fight, when he would fall he rises at 30% health.', abilities: [ab('tl_shambler_rise', 'Rise Again', 'death', 'revive', { v: 0.3 })] },
    ],
  ),
  rifleBot: tree(
    'rifleBot',
    [['Scope Upgrade', 'spectacles', { crit: 0.03 }], ['Overclocked Barrel', 'blunderbuss', { atk: ATK }], ['Plated Casing', 'plate', { hp: 0.04 }], ['Servo Joints', 'ring', { atkSpeed: 0.04 }]],
    [
      { name: 'Extended Magazine', icon: 'crossbow', text: 'Rapid Shot shoots a fourth round.', tal: { extra: 1 } },
      { name: 'Armour-piercing Rounds', icon: 'shard', text: 'Rapid Shot hits {pow} harder.', tal: { pow: 0.35 } },
    ],
    [
      { name: 'Suppressing Fire', icon: 'bell', text: '40% of its shots slow the foe for 1.5s.', abilities: [ab('tl_rifleBot_suppress', 'Suppressing Fire', 'hit', 'slow', { p: 0.4, w: 1.5 })] },
      { name: 'Target Lock', icon: 'ring', text: 'Rapid Shot gives back 40% of its cost, and +8% attack speed.', tal: { refund: 40 }, stats: { atkSpeed: 0.08 } },
    ],
  ),
  mercenary: tree(
    'mercenary',
    [['Veteran Grit', 'jerkin', { hp: HP }], ['Notched Sabre', 'sword', { atk: ATK }], ['Coin Purse', 'pendant', { crit: 0.03 }], ['Marching Boots', 'boots', { moveSpeed: 0.06 }]],
    [
      { name: 'Bigger Bounty', icon: 'dagger', text: 'Ambush cuts {pow} deeper.', tal: { pow: 0.4 } },
      { name: 'Quick Contract', icon: 'ring', text: 'After his skill 2 or his ultimate he is hasted for 3s.', tal: { castHaste: 3000 } },
    ],
    [
      { name: 'Dirty Fighter', icon: 'axe', text: 'Every 3rd blow hits nearly twice as hard.', abilities: [ab('tl_mercenary_dirty', 'Dirty Fighter', 'nth', 'smite', { n: 3, v: 0.9 })] },
      { name: 'Hired Protection', icon: 'bastion', text: 'His skill 2 and his ultimate give him a shield of 12% of his health for 3s, and +8% hp.', tal: { castShield: 0.12 }, stats: { hp: 0.08 } },
    ],
  ),
  mummy: tree(
    'mummy',
    [['Linen Layers', 'silk', { hp: HP }], ['Dusty Fists', 'fist', { atk: ATK }], ['Ancient Amulet', 'amulet', { def: 1 }], ['Embalmed', 'elixir', { regen: 0.004 }]],
    [
      { name: 'Tight Bindings', icon: 'bone', text: 'Hold Person slows for 5s.', tal: { dur: 0.65 } },
      { name: 'Long Wraps', icon: 'bell', text: 'Hold Person reaches 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: "Pharaoh's Curse", icon: 'ruby', text: '35% of his blows curse the foe.', abilities: [ab('tl_mummy_curse', "Pharaoh's Curse", 'hit', 'curse', { p: 0.35, v: 0.2 })] },
      { name: 'Sarcophagus', icon: 'bastion', text: 'Blows from the front lose a further 15%, and +1 defence.', tal: { block: 0.15 }, stats: { def: 1 } },
    ],
  ),
  buccaneer: tree(
    'buccaneer',
    [['Salt Air', 'jerkin', { hp: HP }], ['Sharp Cutlass', 'sword', { atk: ATK }], ['Steady Legs', 'boots', { moveSpeed: 0.06 }], ['Lucky Coin', 'charm', { crit: 0.03 }]],
    [
      { name: 'Long Chain', icon: 'crossbow', text: 'Grappling Hook reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Barbed Hook', icon: 'dagger', text: 'Grappling Hook cuts {pow} deeper.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Plunder', icon: 'ruby', text: 'Each kill gives back 30% of the pool.', abilities: [ab('tl_buccaneer_plunder', 'Plunder', 'kill', 'charge', { v: 60 })] },
      { name: 'Rum Ration', icon: 'vial', text: 'Mends 8% of his health every 6s.', abilities: [ab('tl_buccaneer_rum', 'Rum Ration', 'tick', 'heal', { n: 6, v: 0.08 })] },
    ],
  ),
  wolfBard: tree(
    'wolfBard',
    [['Fine Fur', 'hide', { hp: HP }], ['Sharp Notes', 'lyre', { atk: ATK }], ['Quick Fingers', 'ring', { atkSpeed: 0.04 }], ['Travelling Cloak', 'cloak', { def: 1 }]],
    [
      { name: 'Long Verse', icon: 'scroll', text: 'Vicious Mockery lasts 60% longer.', tal: { dur: 0.6 } },
      { name: 'Loud Chorus', icon: 'bell', text: 'Vicious Mockery reaches 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: 'Encore', icon: 'drum', text: 'Vicious Mockery gives back 40% of its cost, and +10% pool refill.', tal: { refund: 40 }, stats: { charge: 0.1 } },
      { name: 'Rousing Ballad', icon: 'emerald', text: 'Every 8s the weakest ally is healed 15% of its health.', abilities: [ab('tl_wolfBard_ballad', 'Rousing Ballad', 'tick', 'healAlly', { n: 8, v: 0.15, show: true })] },
    ],
  ),
  beastmaster: tree(
    'beastmaster',
    [['Leather Gloves', 'jerkin', { hp: HP }], ['Hooked Whip', 'dagger', { atk: ATK }], ['Animal Lore', 'scroll', { charge: 0.1 }], ['Sure Footing', 'boots', { moveSpeed: 0.06 }]],
    [
      { name: 'Third Wolf', icon: 'bone', text: 'She can keep a third wolf at her side.', tal: { extra: 1 } },
      { name: "Alpha's Howl", icon: 'bell', text: 'The wolves she calls hit {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Pack Hunter', icon: 'charm', text: 'Takes 6% less from each ally beside her (the wolves count), and +5% hp.', tal: { huddle: 0.06 }, stats: { hp: 0.05 } },
      { name: 'Wild Bond', icon: 'emerald', text: 'Every 6s the weakest ally is healed 15% of its health.', abilities: [ab('tl_beastmaster_bond', 'Wild Bond', 'tick', 'healAlly', { n: 6, v: 0.15, show: true })] },
    ],
  ),
  kraken: tree(
    'kraken',
    [['Barnacle Plates', 'scale', { def: 1 }], ['Hooked Claws', 'dagger', { atk: ATK }], ['Deep Lungs', 'amulet', { hp: HP }], ['Brine-soaked', 'vial', { regen: 0.004 }]],
    [
      { name: 'Riptide', icon: 'bell', text: 'Grasping Tentacles reach 2 tiles further.', tal: { reach: 2 } },
      { name: 'Crushing Depths', icon: 'maul', text: 'Grasping Tentacles hit {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: "Kraken's Grasp", icon: 'idol', text: 'Foes struck by Grasping Tentacles are held for 0.7s.', tal: { skillStun: 700 } },
      { name: 'Ink Screen', icon: 'shadowcloak', text: 'Hidden for 2s at the start and again every 14s.', abilities: [ab('tl_kraken_ink', 'Ink Screen', 'start', 'stealth', { w: 2 }), ab('tl_kraken_ink2', 'Ink Screen', 'tick', 'stealth', { n: 14, w: 2, show: true })] },
    ],
  ),
  lancer: tree(
    'lancer',
    [['Barding', 'plate', { hp: HP }], ['Steel Lance', 'spear', { atk: ATK }], ['Spurs', 'boots', { moveSpeed: 0.06 }], ['Pennon', 'charm', { crit: 0.03 }]],
    [
      { name: 'Longer Run-up', icon: 'longbow', text: 'Charge runs 2 tiles further.', tal: { reach: 2 } },
      { name: 'Hard Charge', icon: 'maul', text: 'Charge hits {pow} harder.', tal: { pow: 0.35 } },
    ],
    [
      { name: 'Onward', icon: 'ruby', text: 'Each kill gives back 30% of the pool.', abilities: [ab('tl_lancer_lap', 'Onward', 'kill', 'charge', { v: 60 })] },
      { name: 'Shock Impact', icon: 'idol', text: 'Foes struck by Charge are held for 0.8s.', tal: { skillStun: 800 } },
    ],
  ),
  reaper: tree(
    'reaper',
    [['Pale Mist', 'silk', { dodge: 0.03 }], ['Honed Scythe', 'scythe', { atk: ATK }], ['Hollow Form', 'hide', { hp: HP }], ['Grim Patience', 'spectacles', { crit: 0.03 }]],
    [
      { name: 'Wider Sweep', icon: 'blade', text: 'Reap reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Soul Harvest', icon: 'ruby', text: 'Reap cuts {pow} deeper.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Collector', icon: 'idol', text: 'Each kill heals him a tenth of his health and gives back 20% of the pool.', abilities: [ab('tl_reaper_collector', 'Collector', 'kill', 'heal', { v: 0.1 }), ab('tl_reaper_collector2', 'Collector', 'kill', 'charge', { v: 40 })] },
      { name: 'Cold Touch', icon: 'shard', text: '35% of his blows slow the foe for 1.5s.', abilities: [ab('tl_reaper_cold', 'Cold Touch', 'hit', 'slow', { p: 0.35, w: 1.5 })] },
    ],
  ),
  timeWitch: tree(
    'timeWitch',
    [['Hourglass Sand', 'orb', { charge: 0.1 }], ['Chrono Focus', 'wand', { atk: ATK }], ['Silk Sleeves', 'silk', { hp: 0.04 }], ['Pocket Watch', 'pendant', { dodge: 0.03 }]],
    [
      { name: 'Stretched Seconds', icon: 'scroll', text: 'Slow lasts 60% longer.', tal: { dur: 0.6 } },
      { name: 'Wider Field', icon: 'bell', text: 'Slow reaches 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: 'Time Loop', icon: 'sapphire', text: 'Once a fight, when she would fall she rises at 30% health.', abilities: [ab('tl_timeWitch_loop', 'Time Loop', 'death', 'revive', { v: 0.3 })] },
      { name: 'Borrowed Time', icon: 'ring', text: 'Slow gives back 40% of its cost, and +8% attack speed.', tal: { refund: 40 }, stats: { atkSpeed: 0.08 } },
    ],
  ),
  arcBlade: tree(
    'arcBlade',
    [['Capacitors', 'ring', { charge: 0.1 }], ['Plasma Edge', 'blade', { atk: ATK }], ['Hardened Chassis', 'plate', { hp: HP }], ['Servo Boots', 'boots', { moveSpeed: 0.06 }]],
    [
      { name: 'Bigger Discharge', icon: 'stormstaff', text: 'Thunder Step hits {pow} harder.', tal: { pow: 0.4 } },
      { name: 'Longer Arc', icon: 'bell', text: 'Thunder Step jumps 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: 'Overload', icon: 'orb', text: '30% of his blows leap on to a second foe.', abilities: [ab('tl_arcBlade_overload', 'Overload', 'hit', 'chain', { p: 0.3, v: 0.6 })] },
      { name: 'Shock Plating', icon: 'thornplate', text: 'Sends back a quarter of a melee blow.', tal: { thorns: 0.25 } },
    ],
  ),
  dreadPirate: tree(
    'dreadPirate',
    [['Barnacled Bones', 'bone', { hp: HP }], ['Rusty Cutlass', 'sword', { atk: ATK }], ['Sea Boots', 'boots', { def: 1 }], ['Ghostly Grog', 'vial', { regen: 0.004 }]],
    [
      { name: 'Double Charge', icon: 'ruby', text: 'A second, smaller broadside follows the first.', tal: { extra: 1 } },
      { name: 'Heavy Shot', icon: 'maul', text: 'Cannonade hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Ghost Crew', icon: 'drum', text: 'Every 10s, allies within 3 tiles hit a quarter harder for 4s.', abilities: [ab('tl_dreadPirate_crew', 'Ghost Crew', 'tick', 'rally', { n: 10, w: 4, show: true })] },
      { name: 'Dead Men Tell No Tales', icon: 'scythe', text: 'Each kill heals him 12% of his health.', abilities: [ab('tl_dreadPirate_tales', 'Dead Men Tell No Tales', 'kill', 'heal', { v: 0.12 })] },
    ],
  ),
  siegeBot: tree(
    'siegeBot',
    [['Heavy Armour', 'plate', { hp: HP }], ['High-yield Shells', 'blunderbuss', { atk: ATK }], ['Targeting Scope', 'spectacles', { crit: 0.03 }], ['Auto-loader', 'ring', { atkSpeed: 0.04 }]],
    [
      { name: 'Twin Shells', icon: 'crossbow', text: 'A second, smaller shell follows the first.', tal: { extra: 1 } },
      { name: 'Longer Barrel', icon: 'longbow', text: 'Bombard reaches 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: 'Cluster Rounds', icon: 'orb', text: '40% of its shots burst: half again on the foes beside the target.', abilities: [ab('tl_siegeBot_cluster', 'Cluster Rounds', 'hit', 'splash', { p: 0.4, v: 0.5 })] },
      { name: 'Fortress Mode', icon: 'bastion', text: 'Blows from the front lose a further 15%, and +1 defence.', tal: { block: 0.15 }, stats: { def: 1 } },
    ],
  ),
  priestess: tree(
    'priestess',
    [['Holy Vestments', 'vestments', { hp: HP }], ['Radiant Focus', 'tome', { atk: ATK }], ['Prayer Beads', 'amulet', { charge: 0.1 }], ['Pilgrim Sandals', 'boots', { moveSpeed: 0.06 }]],
    [
      { name: 'Overflowing Light', icon: 'emerald', text: 'Cure Wounds heals {pow} more.', tal: { pow: 0.5 } },
      { name: 'Healing Rain', icon: 'bell', text: 'Cure Wounds reaches the allies 2 tiles further round its target.', tal: { reach: 2 } },
    ],
    [
      { name: 'Divine Intervention', icon: 'feather', text: 'Once a fight, when she would fall she rises at 40% health.', abilities: [ab('tl_priestess_divine', 'Divine Intervention', 'death', 'revive', { v: 0.4 })] },
      { name: 'Sanctified Ground', icon: 'circlet', text: 'Every 6s the allies beside her heal 8% of their health.', abilities: [ab('tl_priestess_ground', 'Sanctified Ground', 'tick', 'aura', { n: 6, v: 0.08, show: true })] },
    ],
  ),
  dragoon: tree(
    'dragoon',
    [['Dragonscale Mail', 'dragonscale', { hp: HP }], ['Wyvern Spear', 'spear', { atk: ATK }], ['Wing Muscles', 'feather', { moveSpeed: 0.06 }], ['Royal Poise', 'circlet', { crit: 0.03 }]],
    [
      { name: 'Longer Breath', icon: 'longbow', text: 'Dragon Breath reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Searing Flame', icon: 'emberrobe', text: 'Dragon Breath hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Dragon Blood', icon: 'ruby', text: 'Heals for 10% of the damage her blows deal.', tal: { leech: 0.1 } },
      { name: 'Wyvern Rider', icon: 'feather', text: 'Every 8s she is hasted for 3s, and hits 6% harder.', stats: { atk: 0.06 }, abilities: [ab('tl_dragoon_rider', 'Wyvern Rider', 'tick', 'haste', { n: 8, w: 3, show: true })] },
    ],
  ),
  juggernaut: tree(
    'juggernaut',
    [['Reinforced Plating', 'plate', { hp: HP }], ['Piston Fists', 'fist', { atk: ATK }], ['Heavy Treads', 'boots', { def: 1 }], ['Coolant Leak', 'vial', { regen: 0.004 }]],
    [
      { name: 'Deeper Fault', icon: 'idol', text: 'Seismic Slam holds foes 60% longer.', tal: { dur: 0.6 } },
      { name: 'Wider Quake', icon: 'bell', text: 'Seismic Slam reaches 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: 'Unstoppable', icon: 'bastion', text: 'Blows from the front lose a further 15%, and +1 defence.', tal: { block: 0.15 }, stats: { def: 1 } },
      { name: 'Seismic Counter', icon: 'thornplate', text: 'Sends back a third of a melee blow.', tal: { thorns: 0.33 } },
    ],
  ),
  sage: tree(
    'sage',
    [['Ancient Tomes', 'tome', { atk: ATK }], ['Wide Hat', 'circlet', { hp: HP }], ["Sage's Sandals", 'boots', { moveSpeed: 0.06 }], ['Quiet Mind', 'scroll', { charge: 0.1 }]],
    [
      { name: 'Fourth Missile', icon: 'orb', text: 'Magic Missile looses a fourth dart.', tal: { extra: 1 } },
      { name: 'Brighter Missiles', icon: 'sapphire', text: 'Magic Missile hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Cosmic Wisdom', icon: 'ring', text: 'Arcane Surge charges 50% faster, and its shields last 40% longer.', tal: { ultRate: 0.5, dur: 0.4 } },
      { name: 'Eternal Study', icon: 'spectacles', text: '+8% attack and +10% faster pool refill.', stats: { atk: 0.08, charge: 0.1 } },
    ],
  ),
  demonSwordsman: tree(
    'demonSwordsman',
    [['Infernal Plate', 'plate', { hp: HP }], ['Demonblade', 'blade', { atk: ATK }], ['Dark Reflexes', 'shadowcloak', { dodge: 0.03 }], ['Hellfire Veins', 'ruby', { regen: 0.004 }]],
    [
      { name: 'Wider Sweep', icon: 'scythe', text: 'Cleave reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Hellish Edge', icon: 'claymore', text: 'Cleave cuts {pow} deeper.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Demon Ascendant', icon: 'idol', text: 'Metamorphosis charges 40% faster and lasts 30% longer.', tal: { ultRate: 0.4, dur: 0.3 } },
      { name: 'Soul Eater', icon: 'amulet', text: 'Each kill heals him 12% of his health.', abilities: [ab('tl_demonSwordsman_eater', 'Soul Eater', 'kill', 'heal', { v: 0.12 })] },
    ],
  ),
  tyrant: tree(
    'tyrant',
    [['Iron Crown', 'circlet', { hp: HP }], ['Spiked Staff', 'mace', { atk: ATK }], ['Black Cuirass', 'plate', { def: 1 }], ['Dread Aura', 'bell', { charge: 0.1 }]],
    [
      { name: 'Twin Verdicts', icon: 'scroll', text: 'A second, smaller judgement follows the first.', tal: { extra: 1 } },
      { name: 'Harsher Law', icon: 'maul', text: 'Judgement hits {pow} harder.', tal: { pow: 0.3 } },
    ],
    [
      { name: 'Absolute Rule', icon: 'drum', text: 'Reign of Terror charges 50% faster and lasts 40% longer.', tal: { ultRate: 0.5, dur: 0.4 } },
      { name: "Tyrant's Due", icon: 'ruby', text: 'Each kill gives back 20% of the pool, and +5% attack speed.', stats: { atkSpeed: 0.05 }, abilities: [ab('tl_tyrant_due', "Tyrant's Due", 'kill', 'charge', { v: 40 })] },
    ],
  ),
  vampireLord: tree(
    'vampireLord',
    [['Noble Rapier', 'blade', { atk: ATK }], ['Velvet Mantle', 'shadowcloak', { dodge: 0.03 }], ['Ancient Blood', 'ruby', { hp: HP }], ['Courtly Poise', 'ring', { crit: 0.03 }]],
    [
      { name: 'Extended Lunge', icon: 'sword', text: 'Crimson Lunge dashes 2 tiles further.', tal: { reach: 2 } },
      { name: 'Ravenous Bite', icon: 'ruby', text: 'Crimson Lunge cuts {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Sanguine Sovereign', icon: 'circlet', text: 'Heals for a further 12% of the damage his blows deal.', tal: { leech: 0.12 } },
      { name: 'Immortal Aristocrat', icon: 'feather', text: 'Once a fight, when he would fall he rises at 35% health.', abilities: [ab('tl_vampireLord_rise', 'Immortal Aristocrat', 'death', 'revive', { v: 0.35 })] },
    ],
  ),
  hemomancer: tree(
    'hemomancer',
    [['Ruby Chalice', 'vial', { atk: ATK }], ['Silk Cassock', 'silk', { hp: 0.04 }], ['Pulse Chant', 'scroll', { charge: 0.1 }], ['Garnet Band', 'ring', { crit: 0.03 }]],
    [
      { name: 'Arterial Reach', icon: 'spear', text: 'Sanguine Lash reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Boiling Vein', icon: 'ruby', text: 'Sanguine Lash hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Vital Transfusion', icon: 'vial', text: 'Every 7s the weakest ally is healed 16% of its health.', abilities: [ab('tl_hemomancer_transfuse', 'Vital Transfusion', 'tick', 'healAlly', { n: 7, v: 0.16, show: true })] },
      { name: 'Gorged Chalice', icon: 'amulet', text: 'Each kill heals her 12% of her health.', abilities: [ab('tl_hemomancer_tithe', 'Gorged Chalice', 'kill', 'heal', { v: 0.12 })] },
    ],
  ),
  nightstalker: tree(
    'nightstalker',
    [['Silent Wing', 'boots', { moveSpeed: 0.06 }], ['Curved Talons', 'dagger', { atk: ATK }], ['Dusk Hide', 'shadowcloak', { dodge: 0.03 }], ['Slit Pupils', 'spectacles', { crit: 0.03 }]],
    [
      { name: 'Dusk Dash', icon: 'boots', text: 'After his skill 2 or his ultimate he is hasted for 2.5s.', tal: { castHaste: 2500 } },
      { name: 'Jugular Rip', icon: 'dagger', text: 'Dusk Dive hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Vesper Shroud', icon: 'shadowcloak', text: 'Every 9s he cannot be targeted for 2s.', abilities: [ab('tl_nightstalker_shroud', 'Vesper Shroud', 'tick', 'stealth', { n: 9, w: 2, show: true })] },
      { name: 'Serrated Fangs', icon: 'ruby', text: '35% of his blows make the foe bleed.', abilities: [ab('tl_nightstalker_fangs', 'Serrated Fangs', 'hit', 'bleed', { p: 0.35, v: 0.28 })] },
    ],
  ),
  bloodGargoyle: tree(
    'bloodGargoyle',
    [['Carved Basalt', 'plate', { hp: HP }], ['Granite Claws', 'fist', { atk: ATK }], ['Buttressed Wing', 'bastion', { def: 1 }], ['Mineral Marrow', 'vial', { regen: 0.004 }]],
    [
      { name: 'Cathedral Leap', icon: 'boots', text: 'Gargoyle Crash reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Petrified Hold', icon: 'idol', text: 'Gargoyle Crash holds foes 60% longer.', tal: { dur: 0.6 } },
    ],
    [
      { name: 'Gargoyle Carapace', icon: 'bastion', text: 'Blows from the front lose a further 15%, and +1 defence.', tal: { block: 0.15 }, stats: { def: 1 } },
      { name: 'Jagged Masonry', icon: 'thornplate', text: 'Sends back a third of a melee blow.', tal: { thorns: 0.33 } },
    ],
  ),
  dhampir: tree(
    'dhampir',
    [['Silver Quarrels', 'crossbow', { atk: ATK }], ['Half-Blood Grit', 'jerkin', { hp: 0.04 }], ['Quick Trigger', 'ring', { atkSpeed: 0.04 }], ['Hunter Sight', 'spectacles', { crit: 0.03 }]],
    [
      { name: 'Quick Reload', icon: 'crossbow', text: 'After her skill 2 or her ultimate she is hasted for 2.5s.', tal: { castHaste: 2500 } },
      { name: 'Blessed Tip', icon: 'spear', text: 'Silver Stake hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Daywalker Focus', icon: 'spectacles', text: 'Every 4th shot hits twice as hard.', abilities: [ab('tl_dhampir_focus', 'Daywalker Focus', 'nth', 'smite', { n: 4, v: 1 })] },
      { name: 'Twilight Cloak', icon: 'shadowcloak', text: 'Every 8s she is hasted for 3s, and +6% attack.', stats: { atk: 0.06 }, abilities: [ab('tl_dhampir_cloak', 'Twilight Cloak', 'tick', 'haste', { n: 8, w: 3, show: true })] },
    ],
  ),
  warDrummer: tree(
    'warDrummer',
    [['Taut Oxhide', 'drum', { hp: HP }], ['Heavy Mallets', 'mace', { atk: ATK }], ['Iron Studs', 'plate', { def: 1 }], ['Steady Cadence', 'ring', { charge: 0.1 }]],
    [
      { name: 'Resonant Skin', icon: 'drum', text: 'The haste from Thunder Beat lasts 50% longer.', tal: { dur: 0.5 } },
      { name: 'Crashing Cadence', icon: 'maul', text: 'Thunder Beat hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Warband Rhythm', icon: 'drum', text: 'Every 10s, allies within 3 tiles hit a quarter harder for 4s.', abilities: [ab('tl_warDrummer_rhythm', 'Warband Rhythm', 'tick', 'rally', { n: 10, w: 4, show: true })] },
      { name: 'Thunderous Echo', icon: 'bell', text: 'His skill 2 and his ultimate shield him for 10% of max hp for 3s.', tal: { castShield: 0.1 } },
    ],
  ),
  geomancer: tree(
    'geomancer',
    [['Lodestone Staff', 'stormstaff', { atk: ATK }], ['Shale Mantle', 'robe', { def: 1 }], ['Deep Pulse', 'orb', { charge: 0.1 }], ['Crystal Core', 'emerald', { hp: HP }]],
    [
      { name: 'Tectonic Reach', icon: 'stormstaff', text: 'Tectonic Shove reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Shattering Spire', icon: 'maul', text: 'Tectonic Shove hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Bedrock Ward', icon: 'bastion', text: 'Her skill 2 and her ultimate shield her for 10% of max hp for 3s.', tal: { castShield: 0.1 } },
      { name: 'Fault Line', icon: 'idol', text: '35% of her blows splash half again onto foes beside the target.', abilities: [ab('tl_geomancer_fault', 'Fault Line', 'hit', 'splash', { p: 0.35, v: 0.5 })] },
    ],
  ),
  bellWarden: tree(
    'bellWarden',
    [['Bronze Yoke', 'plate', { hp: HP }], ['Heavy Clapper', 'maul', { atk: ATK }], ['Sanctuary Greaves', 'boots', { def: 1 }], ['Incense Burner', 'bell', { regen: 0.004 }]],
    [
      { name: 'Far Vesper', icon: 'bell', text: 'Bronze Peal reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Deafening Chime', icon: 'idol', text: 'Bronze Peal silences 60% longer.', tal: { dur: 0.6 } },
    ],
    [
      { name: 'Belfry Aegis', icon: 'aegis', text: 'Blows from the front lose 15%, and +1 defence.', tal: { block: 0.15 }, stats: { def: 1 } },
      { name: 'Ringing Retort', icon: 'bell', text: 'Every 3rd blow rings the foe still for 0.8s.', abilities: [ab('tl_bellWarden_ringing', 'Ringing Retort', 'nth', 'stun', { n: 3, w: 0.8 })] },
    ],
  ),
  falconer: tree(
    'falconer',
    [['Hawking Glove', 'hide', { atk: ATK }], ['Wind Fletching', 'bow', { atkSpeed: 0.04 }], ['Keen Hood', 'spectacles', { crit: 0.03 }], ['Highland Cloak', 'cloak', { moveSpeed: 0.06 }]],
    [
      { name: 'Sky Stoop', icon: 'feather', text: 'Falcon Stoop reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Raptor Talons', icon: 'dagger', text: 'Falcon Stoop hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Circling Gyrfalcon', icon: 'feather', text: '30% of her shots make the foe bleed.', abilities: [ab('tl_falconer_bleed', 'Circling Gyrfalcon', 'hit', 'bleed', { p: 0.3, v: 0.25 })] },
      { name: 'Tailwind', icon: 'boots', text: 'After her skill 2 or her ultimate she is hasted for 2.5s.', tal: { castHaste: 2500 } },
    ],
  ),
  banneret: tree(
    'banneret',
    [['Gilded Lance', 'spear', { atk: ATK }], ['Heraldic Mail', 'plate', { hp: HP }], ['Spurred Boots', 'boots', { moveSpeed: 0.06 }], ['Silk Guidon', 'charm', { charge: 0.1 }]],
    [
      { name: 'High Standard', icon: 'spear', text: 'Standard Charge reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Unfurled Colours', icon: 'scroll', text: 'The rally of Standard Charge lasts 50% longer.', tal: { dur: 0.5 } },
    ],
    [
      { name: 'Knightly Accord', icon: 'aegis', text: 'Takes 6% less from each ally beside her (up to 3), and +5% hp.', tal: { huddle: 0.06 }, stats: { hp: 0.05 } },
      { name: 'Trumpet Call', icon: 'drum', text: 'Every 9s the allies beside her heal 8% of their health.', abilities: [ab('tl_banneret_trumpet', 'Trumpet Call', 'tick', 'aura', { n: 9, v: 0.08, show: true })] },
    ],
  ),
  astralSphinx: tree(
    'astralSphinx',
    [['Starlight Mane', 'circlet', { hp: HP }], ['Gilded Paws', 'fist', { atk: ATK }], ['Basalt Haunches', 'plate', { def: 1 }], ['Cosmic Breath', 'orb', { charge: 0.1 }]],
    [
      { name: 'Vault of Stars', icon: 'orb', text: 'Rift Pounce reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Solar Weight', icon: 'idol', text: 'Rift Pounce hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Aegis of the Riddle', icon: 'aegis', text: 'Her skill 2 and her ultimate shield her for 10% of max hp for 3s.', tal: { castShield: 0.1 } },
      { name: 'Starlit Conduit', icon: 'sapphire', text: 'Every 8s allies within 3 tiles hit a quarter harder for 4s.', abilities: [ab('tl_astralSphinx_conduit', 'Starlit Conduit', 'tick', 'rally', { n: 8, w: 4, show: true })] },
    ],
  ),
  mirageDancer: tree(
    'mirageDancer',
    [['Curved Scimitars', 'blade', { atk: ATK }], ['Desert Silk', 'silk', { dodge: 0.03 }], ['Dune Step', 'boots', { moveSpeed: 0.06 }], ['Gold Anklet', 'ring', { crit: 0.03 }]],
    [
      { name: 'Whirling Step', icon: 'boots', text: 'After her skill 2 or her ultimate she is hasted for 2.5s.', tal: { castHaste: 2500 } },
      { name: 'Flashing Twinblades', icon: 'katana', text: 'Whirling Veils cuts {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Shimmering Veil', icon: 'shadowcloak', text: 'Every 9s she cannot be targeted for 2s.', abilities: [ab('tl_mirageDancer_veil', 'Shimmering Veil', 'tick', 'stealth', { n: 9, w: 2, show: true })] },
      { name: 'Sirocco Tempo', icon: 'ring', text: '+12% attack speed and +8% crit chance.', stats: { atkSpeed: 0.12, crit: 0.08 } },
    ],
  ),
  plagueDoctor: tree(
    'plagueDoctor',
    [['Beaked Mask', 'spectacles', { hp: HP }], ['Acrid Satchel', 'vial', { atk: ATK }], ['Waxed Coat', 'cloak', { def: 1 }], ['Measured Dose', 'scroll', { charge: 0.1 }]],
    [
      { name: 'Fuming Flask', icon: 'vial', text: 'His skill 2 and his ultimate heal him for 10% of max hp.', tal: { castHeal: 0.1 } },
      { name: 'Wide Vapours', icon: 'orb', text: 'Censer Swing reaches 2 tiles further.', tal: { reach: 2 } },
    ],
    [
      { name: 'Corrosive Tincture', icon: 'elixir', text: '35% of his blows lay a curse that eats at the foe.', abilities: [ab('tl_plagueDoctor_tincture', 'Corrosive Tincture', 'hit', 'curse', { p: 0.35, v: 0.28 })] },
      { name: 'Physic Ward', icon: 'amulet', text: 'Every 7s the weakest ally is healed 16% of its health.', abilities: [ab('tl_plagueDoctor_physic', 'Physic Ward', 'tick', 'healAlly', { n: 7, v: 0.16, show: true })] },
    ],
  ),
  bombardier: tree(
    'bombardier',
    [['Black Powder Keg', 'blunderbuss', { atk: ATK }], ['Blast Apron', 'hide', { hp: HP }], ['Quick Fuse', 'ring', { atkSpeed: 0.04 }], ['Brass Goggles', 'spectacles', { crit: 0.03 }]],
    [
      { name: 'Recoil Hop', icon: 'boots', text: 'After his skill 2 or his ultimate he is hasted for 2.5s.', tal: { castHaste: 2500 } },
      { name: 'Packed Powder', icon: 'blunderbuss', text: 'Concussion Mortar hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Shrapnel Scatter', icon: 'ruby', text: '40% of his shots burst: half again on the foes beside the target.', abilities: [ab('tl_bombardier_shrapnel', 'Shrapnel Scatter', 'hit', 'splash', { p: 0.4, v: 0.5 })] },
      { name: 'Scorched Fuse', icon: 'emberrobe', text: '35% of his shots set the foe alight.', abilities: [ab('tl_bombardier_fuse', 'Scorched Fuse', 'hit', 'burn', { p: 0.35, v: 0.28 })] },
    ],
  ),
  astrologer: tree(
    'astrologer',
    [['Brass Astrolabe', 'orb', { atk: ATK }], ['Star Chart', 'scroll', { charge: 0.1 }], ['Velvet Mantle', 'vestments', { hp: 0.04 }], ['Lens of Truth', 'spectacles', { crit: 0.03 }]],
    [
      { name: 'Wider Orbit', icon: 'orb', text: 'Gravity Well reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Zenith Alignment', icon: 'sapphire', text: 'Gravity Well hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Celestial Tide', icon: 'pendant', text: 'Each kill feeds the king 8 mana and gives back 20% of the pool.', abilities: [ab('tl_astrologer_tide', 'Celestial Tide', 'kill', 'mana', { v: 8 }), ab('tl_astrologer_tide2', 'Celestial Tide', 'kill', 'charge', { v: 40 })] },
      { name: 'Stargazer Ward', icon: 'circlet', text: 'Every 6s the allies beside her heal 8% of their health.', abilities: [ab('tl_astrologer_ward', 'Stargazer Ward', 'tick', 'aura', { n: 6, v: 0.08, show: true })] },
    ],
  ),
  inquisitor: tree(
    'inquisitor',
    [['Sanctified Arbalester', 'crossbow', { atk: ATK }], ['Witchfinder Coat', 'cloak', { hp: 0.04 }], ['Silver Sights', 'spectacles', { crit: 0.03 }], ['Inquisitorial Seal', 'scroll', { charge: 0.1 }]],
    [
      { name: 'Binding Stake', icon: 'crossbow', text: 'Chains of Judgement holds foes 60% longer.', tal: { dur: 0.6 } },
      { name: 'Righteous Verdict', icon: 'tome', text: 'Chains of Judgement hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Purging Bolt', icon: 'ruby', text: 'Every 4th shot hits twice as hard.', abilities: [ab('tl_inquisitor_purge', 'Purging Bolt', 'nth', 'smite', { n: 4, v: 1 })] },
      { name: 'Iron Writ', icon: 'bell', text: 'Her skill 2 and her ultimate shield her for 10% of max hp for 3s.', tal: { castShield: 0.1 } },
    ],
  ),
  seraph: tree(
    'seraph',
    [['Sunforged Halberd', 'spear', { atk: ATK }], ['Golden Pinions', 'feather', { moveSpeed: 0.06 }], ['Celestial Plate', 'aegis', { hp: HP }], ['Choir Halo', 'circlet', { charge: 0.1 }]],
    [
      { name: 'Soaring Grace', icon: 'feather', text: 'Halo Dive reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Solar Blaze', icon: 'emerald', text: 'Halo Dive hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Immortal Chorus', icon: 'feather', text: 'Once a fight, when she would fall she rises at 40% health.', abilities: [ab('tl_seraph_chorus', 'Immortal Chorus', 'death', 'revive', { v: 0.4 })] },
      { name: 'Choir of Wings', icon: 'aegis', text: 'Every 6s the allies beside her heal 8% of their health.', abilities: [ab('tl_seraph_wings', 'Choir of Wings', 'tick', 'aura', { n: 6, v: 0.08, show: true })] },
    ],
  ),
  corsairSurgeon: tree(
    'corsairSurgeon',
    [['Bone Saw', 'dagger', { atk: ATK }], ['Rum Flask', 'vial', { hp: HP }], ['Tarred Apron', 'jerkin', { def: 1 }], ['Quick Stitch', 'ring', { charge: 0.1 }]],
    [
      { name: 'Stronger Spirits', icon: 'vial', text: 'Boarding Swing mends and strikes {pow} harder.', tal: { pow: 0.5 } },
      { name: 'Brisk Physic', icon: 'elixir', text: 'After his skill 2 or his ultimate he is hasted for 2.5s.', tal: { castHaste: 2500 } },
    ],
    [
      { name: 'Combat Triage', icon: 'emerald', text: 'Every 7s the weakest ally is healed 18% of its health.', abilities: [ab('tl_corsairSurgeon_triage', 'Combat Triage', 'tick', 'healAlly', { n: 7, v: 0.18, show: true })] },
      { name: 'Steady Nerves', icon: 'drum', text: 'Every 10s, allies within 3 tiles hit a quarter harder for 4s.', abilities: [ab('tl_corsairSurgeon_courage', 'Steady Nerves', 'tick', 'rally', { n: 10, w: 4, show: true })] },
    ],
  ),
  harpooner: tree(
    'harpooner',
    [['Barbed Iron', 'spear', { atk: ATK }], ['Coiled Hemp', 'ring', { atkSpeed: 0.04 }], ['Oilskin Coat', 'cloak', { hp: HP }], ['Whaler\'s Eye', 'spectacles', { crit: 0.03 }]],
    [
      { name: 'Longer Towline', icon: 'spear', text: 'Barbed Harpoon reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Heavy Barb', icon: 'crossbow', text: 'Barbed Harpoon hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Gaffed Quarry', icon: 'dagger', text: '35% of his throws make the foe bleed.', abilities: [ab('tl_harpooner_gaff', 'Gaffed Quarry', 'hit', 'bleed', { p: 0.35, v: 0.28 })] },
      { name: 'Reel Them In', icon: 'boots', text: 'After his skill 2 or his ultimate he is hasted for 2.5s.', tal: { castHaste: 2500 } },
    ],
  ),
  seaReaver: tree(
    'seaReaver',
    [['Barnacled Fluke', 'maul', { atk: ATK }], ['Salt-Cured Hide', 'plate', { hp: HP }], ['Heavy Chain', 'boots', { def: 1 }], ['Bilge Draught', 'vial', { regen: 0.004 }]],
    [
      { name: 'Longer Chain', icon: 'maul', text: 'Breaker Rush reaches 2 tiles further.', tal: { reach: 2 } },
      { name: 'Crushing Iron', icon: 'battleaxe', text: 'Breaker Rush hits {pow} harder.', tal: { pow: 0.4 } },
    ],
    [
      { name: 'Drowned Grit', icon: 'ruby', text: 'Heals for 12% of the damage his blows deal.', tal: { leech: 0.12 } },
      { name: 'Hull Breaker', icon: 'idol', text: 'Every 4th blow stuns the foe for 0.8s.', abilities: [ab('tl_seaReaver_breaker', 'Hull Breaker', 'nth', 'stun', { n: 4, w: 0.8 })] },
    ],
  ),
};

// Mythics retain the same talent progression and gear rules as the other heroes.
for (const kind of MYTHIC_KINDS) {
  (TREES as Record<string, TalentTree>)[kind] = tree(kind,
    [['Ancient Heart', 'emerald', { hp: HP }], ['Mythic Might', 'sword', { atk: ATK }], ['Timeless Ward', 'plate', { def: 1 }], ['Deep Resolve', 'orb', { charge: 0.1 }]],
    [{ name: 'Gathering Power', icon: 'orb', text: 'Skills hit and heal {pow} harder.', tal: { pow: 0.3 } }, { name: 'Unbroken Will', icon: 'aegis', text: 'After skill 2 or the ultimate, gain a shield worth 10% of maximum health for 3s.', tal: { castShield: 0.1 } }],
    [{ name: 'Legend Unbound', icon: 'circlet', text: 'Ultimates are 25% stronger.', tal: { ultPow: 0.25 } }, { name: 'Deathless Memory', icon: 'emerald', text: 'Gain 12% health and 8% resistance to burning and bleeding.', stats: { hp: 0.12, resist: 0.08 } }]);
}

// ---- the deep rows (tiers 4 to 7), added to every tree ----
for (const [kind, t] of Object.entries(TREES)) t.nodes.push(...deepNodes(kind, t.nodes.filter((n) => n.tier === 2), ALL_HEROES.indexOf(kind), ab, statText));
// A remembered health value is exact; Nyxara improves the frequency of Rewrite
// rather than claiming a strength increase that cannot change that memory.
for (const node of TREES.nyxara.nodes) if (node.tal?.ultPow) {
  node.tal.ultRate = (node.tal.ultRate ?? 0) + node.tal.ultPow;
  delete node.tal.ultPow;
  node.text = `Rewrite Fate charges ${Math.round(node.tal.ultRate * 100)}% faster.`;
}


/** The twenty coming heroes' trees (docs/notes/twenty-heroes.md: they wait for their battle sheets; each row moves into the table above when its hero joins `ALL_HEROES`), with their deep rows as theirs will be once they join (each one's place after the 45). */
export const COMING_TREES: Readonly<Record<string, TalentTree>> = {
};
for (const [kind, t] of Object.entries(COMING_TREES)) t.nodes.push(...deepNodes(kind, t.nodes.filter((n) => n.tier === 2), ALL_HEROES.length + COMING_HEROES.indexOf(kind), ab, statText));

// ---- the `pow` nodes' words (FIX-RULES) ----
// A node's `pow` is added to the strength a skill is cast at (`powered` in `abilities.ts`: the skill's `tune` plus the hero's `pow`), so how
// much harder a skill hits is the `pow` over that skill's own tune: a different share for every skill (a light skill gains far more than a
// heavy one). The words are built from the two, so a retune cannot leave them false. In a node's text `{pow}` is the share for the skill the
// hero's tree names (`DEEP_KITS`: its own skill) and `{pow:ult}` the share for its ultimate (over its `tuned.power`). The share is counted
// in the hero's own kit at skill level 1, and the words say so: a skill's levels raise its tune, so the same `pow` is a smaller share later.
// (The `pow` reaches the hero's other skills too, each by its own tune.) Filled in on first reading, as the kits are built after this file.
export const POW_NOTE = ' (at skill level 1)';
/** How much stronger `pow` makes a hero kind's named skill (or its ultimate), as a share of it: 0.4 over a tune of 0.5 is 0.8. */
export function powShare(kind: string, pow: number, of: 'skill' | 'ult' = 'skill'): number {
  // (FIX-PAID 3: multiplied, a `pow` is the same share of every skill at every level)
  if (POW_SHARE.on) return pow;
  if (of === 'ult') return pow / (KITS[kind]?.ultimate?.tuned?.power ?? 1);
  const hk = HERO_KITS()[kind];
  const slot = hk?.slots.find((s) => s.skill.name === DEEP_KITS[kind]?.skill) ?? hk?.s1;
  return pow / (slot?.tune ?? 1);
}
/** A `pow` node's words with its numbers in: "Iaido cuts 87% deeper (at skill level 1)." */
export function powWords(kind: string, raw: string, pow: number): string {
  const pct = (of: 'skill' | 'ult') => `${Math.round(powShare(kind, pow, of) * 100)}%`;
  // (the note follows the skill's own number and its word: "88% deeper (at skill level 1)")
  return raw.replace(/\{pow\} (\w+)/, (_m, word: string) => `${pct('skill')} ${word}${POW_SHARE.on ? '' : POW_NOTE}`).replace(/\{pow:ult\}/g, () => pct('ult'));
}
/** FIX-PAID 3: a talent's own figure while `POW_SHARE` is on, for the heroes who lived on it being added: raised until the hero stands with
 *  its fellows again (docs/notes/fix-paid-pow.md has each before and after). Every other talent keeps its figure. */
export const POW_FIGURES: Readonly<Record<string, number>> = {
  'warlock:5a': 0.45, 'warlock:7b': 0.5,
  'sage:2b': 0.7, 'sage:5a': 0.5, 'sage:7b': 0.6,
};
for (const [id, on] of Object.entries(POW_FIGURES)) {
  const tal = TREES[id.split(':')[0]]?.nodes.find((n) => n.id === id)?.tal;
  if (!tal?.pow) throw new Error(`POW_FIGURES: ${id} has no skill power`);
  const off = tal.pow;
  Object.defineProperty(tal, 'pow', { enumerable: true, configurable: true, get: () => (POW_SHARE.on ? on : off), set: (v: number) => Object.defineProperty(tal, 'pow', { value: v, enumerable: true, configurable: true, writable: true }) });
}
for (const [kind, t] of [...Object.entries(TREES), ...Object.entries(COMING_TREES)]) {
  for (const node of t.nodes) {
    const raw = node.text;
    if (!raw.includes('{pow')) continue;
    // (made once for each way the switch may stand)
    const made: Record<string, string> = {};
    Object.defineProperty(node, 'text', { enumerable: true, configurable: true, get: () => (made[String(POW_SHARE.on)] ??= powWords(kind, raw, node.tal?.pow ?? 0)) });
  }
}

// ---- lookups ----
export const treeOf = (kind: string): TalentTree | undefined => TREES[kind];
export const nodeOf = (kind: string, id: string): TalentNode | undefined => TREES[kind]?.nodes.find((n) => n.id === id);
/** A node's cost in points. */
const ROW_NAMES = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
export const costOf = (n: TalentNode): number => TIER_COST[n.tier];
/** The nodes of a tier, in order. */
export const tierNodes = (kind: string, tier: TalentNode['tier']): TalentNode[] => TREES[kind]?.nodes.filter((n) => n.tier === tier) ?? [];

// ---- a kind's talents in the meta ----
export interface KindTalents {
  /** The node ids taken. */
  picks: string[];
  /** Points bought with shards (`SHARD_POINT_COST` shards each). */
  bought: number;
}

const own = (m: Meta, kind: string): KindTalents | undefined => m.talents?.[kind];
export const picksOf = (m: Meta, kind: string): string[] => own(m, kind)?.picks ?? [];
export const levelPoints = (level: number): number => Math.floor(level / LEVEL_POINT_EVERY) + milestonePoints(level);
export const boughtOf = (m: Meta, kind: string): number => own(m, kind)?.bought ?? 0;
/** Every point a kind has earned: from its level, plus those bought with shards. */
export const pointsEarned = (m: Meta, kind: string): number => levelPoints(levelOfKind(m, kind)) + boughtOf(m, kind);
/** The points the taken nodes cost. */
export const pointsSpent = (m: Meta, kind: string): number => picksOf(m, kind).reduce((n, id) => n + (nodeOf(kind, id) ? costOf(nodeOf(kind, id)!) : 0), 0);
export const pointsFree = (m: Meta, kind: string): number => pointsEarned(m, kind) - pointsSpent(m, kind);
/** Shards of a kind not yet turned into points. */
export const shardsToSpend = (m: Meta, kind: string): number => (m.shards[kind] ?? 0) - boughtOf(m, kind) * SHARD_POINT_COST - awakenSpent(m.awakened?.[kind] ?? 0);
/** Whether the points a kind has already (its level's and those bought) pay for its whole tree, so one more could buy nothing: at level 100
 *  the levels alone give more than a whole tree takes. */
export const treePaid = (m: Meta, kind: string): boolean => pointsEarned(m, kind) >= FULL_TREE_POINTS + DEEP_TREE_POINTS;
/** Whether shards can buy another point now. (FIX-PAID 2: never a point no talent is left to take; it took the oaths and gave nothing.) */
export const canBuyPoint = (m: Meta, kind: string): boolean =>
  m.unlocked.includes(kind) && !!TREES[kind] && boughtOf(m, kind) < MAX_SHARD_POINTS && shardsToSpend(m, kind) >= SHARD_POINT_COST && !treePaid(m, kind);
export function buyPoint(m: Meta, kind: string): boolean {
  if (!canBuyPoint(m, kind)) return false;
  const t = ((m.talents ??= {})[kind] ??= { picks: [], bought: 0 });
  t.bought++;
  return true;
}

/** Why a node cannot be learned now (null when it can). */
export function whyNot(m: Meta, kind: string, id: string): string | null {
  const node = nodeOf(kind, id);
  if (!node || !m.unlocked.includes(kind)) return 'Not available';
  const picks = picksOf(m, kind);
  if (picks.includes(id)) return 'Already learned';
  const taken = (tier: number) => picks.filter((p) => nodeOf(kind, p)?.tier === tier);
  if (node.tier > 1 && taken(node.tier).length) return 'You chose the other one of this pair';
  if (levelOfKind(m, kind) < TIER_LEVEL[node.tier]) return `Opens at level ${TIER_LEVEL[node.tier]}`;
  if (node.tier === 2 && taken(1).length < TIER2_NEEDS) return `Learn ${TIER2_NEEDS} of the first row first`;
  if (node.tier >= 3 && !taken(node.tier - 1).length) return `Learn a node of the ${ROW_NAMES[node.tier - 1]} row first`;
  if (pointsFree(m, kind) < costOf(node)) return `Needs ${costOf(node)} point${costOf(node) > 1 ? 's' : ''}`;
  return null;
}
export const canLearn = (m: Meta, kind: string, id: string): boolean => whyNot(m, kind, id) === null;
export function learn(m: Meta, kind: string, id: string): boolean {
  if (!canLearn(m, kind, id)) return false;
  ((m.talents ??= {})[kind] ??= { picks: [], bought: 0 }).picks.push(id);
  return true;
}

/** Crowns a respec of a kind costs (0 when nothing is learned). */
export const respecCost = (m: Meta, kind: string): number => (picksOf(m, kind).length ? RESPEC_BASE + RESPEC_PER_POINT * pointsSpent(m, kind) : 0);
/** Give every point of a kind back, for crowns. False (and nothing changes) when nothing is learned or the crowns are short. */
export function respec(m: Meta, kind: string): boolean {
  const cost = respecCost(m, kind);
  if (!cost || m.crowns < cost) return false;
  m.crowns -= cost;
  own(m, kind)!.picks = [];
  return true;
}

// ---- in a fight ----
/** What a kind's taken talents add in a fight; undefined when it has none (so the fight is exactly as before). */
export function talentStats(m: Meta, kind: string): EquipStats | undefined {
  const picks = picksOf(m, kind).map((id) => nodeOf(kind, id)).filter((n): n is TalentNode => !!n);
  if (!picks.length) return undefined;
  const out = emptyStats();
  const tal: Record<string, number> = {};
  for (const n of picks) {
    for (const k of STAT_KEYS) out[k] += n.stats?.[k] ?? 0;
    if (n.scores) addStats(out, { ...emptyStats(), scores: n.scores });
    for (const [k, v] of Object.entries(n.tal ?? {})) tal[k] = (tal[k] ?? 0) + v;
    for (const id of n.abilities ?? []) out.abilities.push({ id, name: TALENT_ABILITIES[id]?.name ?? id, s: 1 });
  }
  if (Object.keys(tal).length) out.tal = tal;
  return out;
}

/** Everything a hero kind brings to a fight beyond its stats: its talents and an awakened hero's passive together (undefined when it has
 *  none). (Its worn equipment was added here too, until KEPT-RELICS took the gear away.) */
export function heroStats(m: Meta, kind: string): EquipStats | undefined {
  const talents = talentStats(m, kind);
  const awake = awakenStats(m, kind);
  let total: EquipStats | undefined = talents ? capStats(talents) : undefined;
  // (an awakened hero's passive; a talent that already runs the same ability keeps its own)
  if (awake) {
    if (!total) total = awake;
    else for (const a of awake.abilities) if (!total.abilities.some((x) => x.id === a.id)) total.abilities.push(a);
  }
  // (the two skills the kind has chosen for its slots, when not its own two: `books.ts`; nothing else changes)
  const book = fightLoadout(m, kind);
  if (book) (total ??= emptyStats()).book = book;
  // (and the levels its skills have reached by use, `skillLevels.ts`; a run whose heroes start bare never reads this)
  const lv = fightLevels(m, kind);
  if (lv) (total ??= emptyStats()).skillLv = lv;
  // (HALL-OF-HEROES: the Hall's share of every hero's strength, by the ranks of the heroes owned, `hall.ts`)
  return withHall(m, total, emptyStats);
}

/** Saved talents that are sane: a kind with a tree, nodes of it that exist, each once, a legal order (the rules of `whyNot`) and no more than the points allow. */
export function readTalents(raw: unknown, m: Meta): Record<string, KindTalents> {
  const out: Record<string, KindTalents> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [kind, v] of Object.entries(raw as Record<string, unknown>)) {
    const t = v as Partial<KindTalents> | null;
    if (!ALL_HEROES.includes(kind) || !TREES[kind] || !t || typeof t !== 'object') continue;
    const bought = Math.max(0, Math.min(MAX_SHARD_POINTS, Math.floor(Number(t.bought) || 0), Math.floor(Math.max(0, (m.shards[kind] ?? 0) - awakenSpent(m.awakened?.[kind] ?? 0)) / SHARD_POINT_COST)));
    const entry: KindTalents = { picks: [], bought };
    (out[kind] = entry);
    // (replay the picks through the rules; whatever does not fit is dropped)
    const hold = m.talents;
    m.talents = out;
    for (const id of Array.isArray(t.picks) ? t.picks : []) if (typeof id === 'string') learn(m, kind, id);
    m.talents = hold;
    if (!entry.picks.length && !entry.bought) delete out[kind];
  }
  return out;
}

/** The points a full tree takes: all four first-row nodes, and one each of the two pairs. */
export const FULL_TREE_POINTS = 4 * TIER_COST[1] + TIER_COST[2] + TIER_COST[3];
/** The points the four deep rows take: one node of each. */
export const DEEP_TREE_POINTS = TIER_COST[4] + TIER_COST[5] + TIER_COST[6] + TIER_COST[7];

/** FIX-LATE-GAME: whether a kind's tree is full: every row has its talent, so no point has anything left to buy. */
export const treeFull = (m: Meta, kind: string): boolean => pointsSpent(m, kind) >= FULL_TREE_POINTS + DEEP_TREE_POINTS;
/** FIX-LATE-GAME: the points a kind can still spend: its free points, or none once its tree is full (a hero at the top level earns a few
 *  more points than the tree takes, and they are not "to spend"). */
export const pointsToSpend = (m: Meta, kind: string): number => (treeFull(m, kind) ? 0 : pointsFree(m, kind));
/** The talents panel's line: the points to spend, the talents learned and the points used; a full tree says so in place of spare points. */
export function talentSummary(m: Meta, kind: string): string {
  const free = pointsToSpend(m, kind);
  const head = treeFull(m, kind) ? 'Every row taken' : `${free} point${free === 1 ? '' : 's'} to spend`;
  return `${head} · ${picksOf(m, kind).filter((id) => nodeOf(kind, id)).length} learned · ${pointsSpent(m, kind)} of ${FULL_TREE_POINTS + DEEP_TREE_POINTS} points used`;
}
