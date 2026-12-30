import type { Reach } from './spellShapes';
import { fallEnd, fallHurt, tickFall, type FallState } from './theFall';
import { LAND_TERRAIN, layLandTerrain } from './landTerrain';
import { LAND_SENSE, senseLand } from './landSense';
import { passiveHooks, type UnitPv } from './passiveHooks';
import { isMythic } from './mythicRules';
import { mythicBlow, mythicDamage, mythicSpare, mythicWound, tickMythics, type MythicState } from './mythicCombat';
// One fight, King God Castle style: the heroes are placed on the near rows while the foes wait on the far ones, then
// both sides fight on their own in real time. Time moves in fixed ticks (`TICK_MS`), so the same board and the same
// placing always play out the same. Each fighter, when free, strikes the weakest foe it can reach from where it
// stands, or else walks one tile toward the nearest it can get at. High ground and blows from the side or behind hit
// harder, and shooters reach further from high ground (Chronos's `blowMult` and `shotReach`).
//
// Pure rules: no Pixi, no DOM. The renderer reads the battle and the events each tick returns.

import { tickHazards } from './hazards';
import { layFieldHazards, rooted, tipBrazier, totemStep, trapScore, trapSecond, trapStep, trapsTick } from './fieldTraps';
import { BARREL_BLAST, boardOk, canStep, CLIMB_COST, COALS_BURN, COALS_STAND, D, DEPLOY_ROWS, DROP_EXTRA, FLY_JUMP, GROUND_COST, LAVA_BURN, LAVA_STAND, makeBoard, SHRINE_HEAL, sightClear, standable, tileAt, type Area, type At, type Board, type HazardKind, type Tile, type Trap as FieldTrap, TRAP_SLOW } from './board';
import { cloneBoard } from './chain';
import { weatherOf } from './weather';
import type { LayoutId } from './layouts';
import { twistBoard, type TwistFx } from './twists';
import { firstStep, walkFrom, type Walk } from './path';
import { mixSeed, Rng } from './rng';
import { duchessDue, joinDuchess, type DuchessWish } from './duchessFight';
import { climbOn, type Climb, type ClimbBeat } from './climb';
import { applyRules, endBy, joinGuest, ruleEnd, spareIds, type QuestRules } from './questRules';
import { FOE_BANDS, isBoss } from './foes';
import { arenaSpots } from './arenaDeploy';
import { FOUR, killXp } from './levels';
import { enterPhase, PHASE2, PHASE_AT } from './bossPhases';
import { tickWeakness, weakHurt } from './weakness';
import { AVENGER_CHARGE, FLEE, nemFlees, nemHunt, nemHurt, nemJump, nemMove, nemPrey, nemSpare, nemStart, type UnitNem } from './nemesisTraits';
import type { NemPlace } from './nemesis';
import { VAIN_DUEL } from './nemesisTraits';
import type { DuelRing } from './duelRing';
import { duelEnd, fenceRing, inRing } from './duelRing';
import { MARCH } from './march';
import { bondCover, bondFall, startBonds, tickBonds, type BondPair } from './bonds';
import { dangerFor, dodgeStep, sigHp, tickSignatures, trySignature, type BossWarning, type SigElement, type SigState } from './bossAttacks';
import { ailCtx, AILMENT_SWITCH, blindMiss, fleeTile, groundSecond, groundStep, isFeared, shatterOf, tagged, type Ailment, type AilmentKey } from './ailments';
import { chargeOf, noteStep, preyOrder, walkOrder, moveOf } from './foeStyles';
import { afterBlow, gangOf, kitOf, CHARGE_MAX, echoSkill, mendUnit, undying, farOf, finishOf, frenzyOf, landArea, onKill, pierceOf, preyOf, onStrike, rageOf, critOf, onDodged, sureFooted, tickStatus, tryCast, type Dot, type Kit, type KitRef, type Hot, type Trap, type Zone } from './abilities';
import { fillMana, freshSpells, settleFalls, speedOf, type SpellId, type SpellState } from './spells';
import { autoCast } from './autoCast';
import type { SetHooks } from './relicSets';
import { kindsOf, legacyFeatured, traitsOf, traitEffects, TRAIT_PERKS, type TraitEffects } from './traits';
import { fightMatch, matchMult, type Match } from './armyWeakness';
import { perkAt, perkBlow, perkCrit, perkDamage, perkDeath, perkFoot, perkGuard, perkSpare, perkStruck, startPerks, tickPerks, type PerkEvent, type PerkState, type PerkUnit } from './traitPerks';
import { fxHurt, fxKill, fxRevive, fxStart, hidden } from './equipFx';
import { mergeEffects, type RelicHooks } from './relics';
import { relicBlow, relicFall, relicHurt, relicRose, relicSpeed, relicStart } from './relicFight';
import { featuredOf, isShade, keptDamage, keptFell, keptSpare, keptStart, keptSummon, keptTick, keptTraits, type KeptState } from './keptFight';
import type { KeptId, KeptLoadout } from './keptRelics';
import { landCombo, startCombo, tickCombo, type ComboState } from './combos';
import { duoBlow, startDuoCombos, type DuoState } from './duoCombos';
import type { EquipStats } from './equipment';
import { heroKitOf, startPool, startUlt, ultOnDamage, type KitState } from './heroKits';
import { applyOrders, type LogEntry, type Order } from './orders';
import { formationBlow, formationFacing, formationMelee, formationMove, formationSplash, startFormation, type Formation, type FormationState } from './formations';
import { chargeBlow, chargeMove, castGate, heldBy, heldStep, startTactic, TACTICS, tickTactic, type Tactic, type TacticState } from './tactics';
import { tickEidolon, type EidolonFight } from './eidolons';
import { settleJump } from './kits/blades';
import { endShapes, shapesOf, startKept, type Kept } from './carry';
import { settleKeg } from './kits/shooters';
import { blowFit, blowStatsOf, GLANCE_SHARE, matchOf, rollBlow, rollInitiative, BLOW_SCALE, type BlowMatch } from './blow';
import { athleticsOf, heroDerived, REST } from './statRest';
import type { BlowResult } from './stats';
import { kitBlow, kitDeath, kitDef, kitDefence, kitQuick, kitSpare, kitStill, realHero, type KitFx, type TerrainFx } from './kits/effects';
import { SPLASH_SHARE, UNITS, type Shot, type Side, type UnitDef } from './units';
import { statMults, type StatMults } from './statPower';
import { blastThrows, type Throws } from './kits/ranged';
import { swapPlaces } from './toolkit/blink';
import { FEEL } from './feel';
import { tellTire, tickTire } from './foesTire';
import { fightLives, LIVES_RULE, outOfTime, partyFell, tickLives, type FightLives } from './lives';
import type { VigilId } from './chapelRooms';
import { airborne, erupt, shotWall, tickToolkit, WALL, type Aura, type Burrowing, type Wall, type WallKind } from './toolkit';

export const TICK_MS = 100;
/** The chance a walker who steps onto ice slides a tile further. */
export const ICE_SLIDE = 0.5;
/** The usual board gained two rows between the armies (a gap of 5 where 3 was); everyone's steps take this share of their time on it, so the two sides still meet about as soon as they did. */
export const USUAL_WALK = 0.75;
/** FIX-PAID: the castle's Stable counted evenly over a walk (`stepTo`): each level is its 4% of the steps a hero takes, not lost to the
 *  tick. Off: a step is cut short only when that crosses a tick, as it was (most heroes then gain nothing from the first levels). */
export const STABLE_EVEN = { on: true };
/** FIX-PAID 2: the same evening-out for everything else that quickens a hero's step (a talent's, glyph's, rune's or Boon's move speed, a
 *  haste, a trait's or perk's speed, a formation's, a tactic's, a kit's shape, a passive's march): a few per cent shortened the step by a
 *  few ms and it still ended on the same tick (`node tools/fix-paid/moves.mjs` counts it: a +4% glyph moves 65 heroes of 70 no faster, a +6% talent 33).
 *  On, a hero's quickened step is what it takes on the tick with nothing quickening it, less the whole share, and the tick's wait is owed
 *  to its next step (`Unit.stepOwed`), as the Stable's is. The heroes' side only: a foe's pace is no promise made to the player, and the
 *  foes walk as they did. A step that nothing quickens is as it always was. On since the owner's yes (docs/notes/fix-paid-moves.md); off for the recorded fights. */
export const MOVE_EVEN = { on: true };
/** FIX-PAID: faster blows a player collected, counted evenly over a fight (`swing`). A fighter acts on the tick, so a blow a few ms shorter
 *  ended on the same tick: a knight's Gale rune II swung exactly as often as its Gale I, and Gale V gave +57% for the +80% on its card.
 *  On: for a hero whose blows are quickened (or slowed) by a rune (the Loupe's share with it) or a Boon, the blow is what it takes on the
 *  tick without those, less their share, and what the tick still makes the hero wait is owed to its next blow (`Unit.blowOwed`). A
 *  fighter with none of them swings exactly as it always did. Off: every blow as it was. */
export const BLOW_EVEN = { on: true };
/** How many tiles fog takes off every shooter's range. */
export const FOG_RANGE = 1;
/** A fight still going after this long is lost (the foes held). */
export const TIME_LIMIT_MS = 120_000;
/** How long a fighter with nothing it can do waits before looking again. */
export const WAIT_MS = 300;

export interface Cabbage {
  u: number;
  v: number;
  healPercent: number;
}

export type Phase = 'deploy' | 'fight' | 'won' | 'lost';

export interface Unit {
  id: number;
  def: string;
  side: Side;
  u: number;
  v: number;
  hp: number;
  maxHp: number;
  /** 0 = +u, 1 = +v, 2 = -u, 3 = -v. */
  facing: number;
  alive: boolean;
  /** Free to act again from this time. */
  busyUntil: number;
  /** The step being walked: the tile it left, and when and for how long. */
  step?: { u: number; v: number; h: number; at: number; ms: number; arc?: number };
  /** FIX-PAID: the time the tick made this hero wait over its last step's length with the castle's Stable (under a tick), taken off
   *  its next step (`STABLE_EVEN`; with `MOVE_EVEN` on, any quickened step's). Unset without a Stable. */
  stepOwed?: number;
  /** FIX-PAID: the time the tick made this hero wait over its last blow's length with a rune's or a Boon's faster blows (under a tick),
   *  taken off its next blow (`BLOW_EVEN`). Unset without them. */
  blowOwed?: number;
  /** The blow being swung, from when and for how long. */
  swing?: { at: number; ms: number; to: number };
  /** When a quick shooter last stepped back from a brute, and a quick blade last stepped round a foe (STATS batch 6, `kiteStep`, `flankStep`). */
  kiteAt?: number;
  /** A charging foe's steps in a row since its last blow (FOE-STYLES, `foeStyles.ts`). */
  run?: number;
  flankAt?: number;
  /** When it last stepped (`stepTo`), and last changed places with a friend to get past it (BATTLE-FEEL round 2, `unjam`). */
  movedAt?: number;
  swapAt?: number;
  hurtAt?: number;
  /** Skill charge, 0 to `CHARGE_MAX` (heroes only). */
  charge: number;
  /** An ultimate's charge, 0 to `CHARGE_MAX` (only the heroes with an ultimate fill it). */
  charge2?: number;
  /** How fast this hero's ultimate meter fills, as a multiple (absent is x1; a relic's hook raises it). */
  ultPace?: number;
  /** The skill being cast, from when and for how long. */
  cast?: { at: number; ms: number; anim: 'attack' | 'attack2' | 'defend' };
  /** Takes half damage until then (Shield Wall). */
  guardUntil?: number;
  /** Must go for this fighter until then (Shield Wall's draw). */
  taunt?: { to: number; until: number };
  /** Bleeding or burning: the old single damage over time. Only an old caller (or a test) sets it now; the ailment model folds it into `ail`
   *  when it next reads the fighter (`ailments.ts`). */
  dot?: Dot & { by: number; next: number; until: number };
  /** Its ailments (STATUS-FX, `ailments.ts`): burning, poisoned, frozen, bleeding, chilled, shocked, stunned, weakened, cursed, silenced, feared. */
  ail?: Ailment[];
  /** A boss's hard-control ladder (`ailments.ts`): how many in the window, when the last ends, and until when it is immune. */
  cc?: { n: number; end: number; immune?: number };
  /** No new ailment takes hold until then (a cleanse's ward). */
  wardUntil?: number;
  /** When its recent frost chills landed (three close together freeze it). */
  frost?: number[];
  /** Hasted (the king's spell) until then. */
  hasteUntil?: number;
  /** DEPTH-BUILD (`bonds.ts`): a bond's attack and charge for where the hero stands now, and a rival's fury once the other has fallen. */
  bondAtk?: number;
  bondCd?: number;
  /** DEPTH-BUILD: a comrade near: blows on this hero land this much lighter (`bonds.ts`). */
  bondGuard?: number;
  bondFury?: number;
  /** Soaks this much damage until then (the king's Shield). */
  shield?: { hp: number; until: number; burst?: number };
  /** Stunned, held or frozen until then (only the look reads it; `busyUntil` is what holds the fighter). */
  stunUntil?: number;
  /** LIVING-FIELDS (`fieldTraps.ts`): a snare holds its feet until then (it takes no step; it still strikes what is in reach). */
  rootUntil?: number;
  /** LIVING-FIELDS: it stands on a totem: its attack is multiplied by this while it does. */
  totem?: number;
  /** Fighters a skill has called up so far this fight (a Lich King raises only so many). */
  raised?: number;
  /** Slowed (Frost Nova) until then. */
  slowUntil?: number;
  /** A frost set's first-blow chill has been dealt to it. */
  chilled?: boolean;
  /** Attack raised (Rally) until then. */
  rallyUntil?: number;
  /** Attack cut (Hex) until then (reverted when it fades). */
  weakUntil?: number;
  /** What the weakening multiplied its attack by, when not the Hex's (`weakFor` with its own share: Askel's): what its end undoes. */
  weakMult?: number;
  /** Takes extra from every blow until then (Deep Freeze). */
  brittleUntil?: number;
  /** Charmed (Kitsune) until then: fights its own side. */
  charmUntil?: number;
  /** Quickened by its kills (Werewolf): how many stack, and until when. */
  frenzy?: { n: number; until: number };
  /** Its attack raised by a war banner (Samurai Commander) until then. */
  banner?: { until: number };
  /** Healing over time (the Cleric's blessing). */
  hot?: Hot;
  /** The next time a healer's passive mends an ally. */
  mendAt?: number;
  /** The next time a bard's tune charges a friend. */
  tuneAt?: number;
  /** Its attack raised by a demon form until then (reverted when it fades). */
  form?: { until: number; ms?: number };
  /** Its once-a-fight rising from death has been spent. */
  undyingUsed?: boolean;
  diedAt?: number;
  /** The Nemesis War (`nemesis.ts`): this foe is a named nemesis, with its traits and weaknesses (fixed from the run's snapshot); none for every other fighter. */
  nem?: UnitNem;
  /** The Nemesis War, phase 3: a nemesis that fled the board (it is gone from the fight, not slain). */
  fled?: true;
  /** Phase 3: an Avenger's skills come round quicker while the nemesis that slew its partner stands (that nemesis's unit id, and the cut). */
  avenge?: { of: number; cd: number };
  /** Multiplies the kind's attack (grade, stage); absent is x1. */
  power?: number;
  /** What a hero's six scores multiply (STATS batch 2, `statPower.ts`): its health and blows are already in `maxHp` and `power`; a skill's
   *  share of its own ability is read from here as it is cast (`skillShare`). Absent when all are 1 (level 1, rank 1, nothing extra). */
  stats?: StatMults;
  /** Which of the player's roster this hero is, so two of a kind can fight side by side. */
  tag?: number;
  /** How much bigger than its kind it is drawn (a boss); absent is x1. */
  size?: number;
  /** A hero's grade above the first (2 or 3); absent is 1. Only the look reads it. */
  grade?: number;
  /** The level the hero fights at; absent is 1. An ultimate with an `unlock` level waits for it. */
  level?: number;
  /** The steps a hero has awakened (1 or 2); absent is none. Only the look reads it (the passive runs through `equip`). */
  awaken?: number;
  /** Its whole rank (as `Boost.rank`), for its scores in the blow's roll (STATS batch 4, `blow.ts`); unset is rank 0. */
  rank?: number;
  /** What the hero's permanent equipment adds (`equipment.ts`); absent when it wears none. */
  eq?: EquipStats;
  /** The share of its hp the hero starts the fight with (a wound carried over from the last wave, `wounds.ts`); absent is whole. */
  carry?: number;
  /** The equipment abilities' counters and spent once-a-fight triggers (`equipFx.ts`). */
  fx?: Record<string, number>;
  /** Cannot be targeted until then (a Shadowcloak). */
  hideUntil?: number;
  /** KING-FIRST: Unbroken: no blow takes this hero below 1 health until then. */
  undyingUntil?: number;
  /** KING-FIRST 9: what a spell passive left on it (`passiveHooks.ts`). */
  pv?: UnitPv;
  /** KING-FIRST 9: a rally's own multiplier, when a passive's is not the usual (`RALLY_MULT`). */
  rallyMult?: number;
  /** DUCHESS-EIDOLON, looks only: one of the dead on the Old Road, drawn grey (`questRules.ts` `ashen`). */
  ashen?: true;
  /** TEN-LIVES: a hero a life has just raised takes no hurt until this time (`lives.ts`). */
  safeUntil?: number;
  /** TEN-LIVES: how many times a life has raised this hero in this fight (it fell each time, for the tallies and a flawless wave). */
  lifeRises?: number;
  /** What this fighter did, for its XP (`levels.ts`): damage dealt, healing done, kills made, and the XP its kills are worth. */
  dealt?: number;
  healed?: number;
  kills?: number;
  slain?: number;
  /** For a fighter a skill called up (a decoy, a treant, an imp), the unit id of the one that called it: what it does counts for its caller. */
  owner?: number;
  /** All healing it receives is multiplied by this (a holy-ground twist); absent is x1. */
  healMult?: number;
  /** FOES-TIRE: the share of its healing a foe has left in a long fight (`foesTire.ts`; none: all of it). */
  tired?: number;
  /** RELICS-3 (`relicFight.ts`): kills this fight (Ash-Tooth), blows struck (Tempest Ring), where it stood at the start (Quarry Gauntlet), and
   *  until when a foe is slowed by the Rime Pearl. */
  relicKills?: number;
  relicBlows?: number;
  relicU0?: number;
  relicV0?: number;
  rimeUntil?: number;
  /** A boss that changes form (`bossPhases.ts`): the share of its health it does so at, and whether it has. */
  phase?: { at: number; done: boolean; surge?: number };
  /** The kit it fights with after changing form (instead of its kind's). */
  kit?: Kit;
  /** The same as plain data (`KitRef` in `abilities.ts`): which kits its skill and its ultimate come from, and its passive. A boss's second
   *  form and a Sure-footed nemesis are given this, never `kit`, whose skills are functions: a battle with a function in it cannot be
   *  cloned whole. `kitOf` reads it. */
  kitRef?: KitRef;
  /** A hero's chosen skills for its slots, when not its own (`books.ts`; from `Boost.equip.book`). */
  book?: string[];
  /** Its skills' levels by use in slot order, when any is above 1 (`skillLevels.ts`; from `Boost.skillLv`); what a levelled skill adds to its
   *  talents while it is being cast; and the use points its casts have earned this fight (by slot), counted when the wave settles. */
  skillLv?: number[];
  castMods?: Record<string, number>;
  usePts?: number[];
  /** The player's tap on this hero's portrait has queued its ultimate (the time it was applied, `orders.ts`): it fires the first time the hero is free, or lapses after `ORDER_WAIT_MS`. */
  ultOrder?: number;
  /** A hero kit's pool bookkeeping (`heroKits.ts`): when each skill was last cast, focus, winded. */
  ks?: KitState;
  /** Mythic meters and memories, local to this battle. */
  mythic?: MythicState;
  /** What the hero kits leave on a fighter (`kits/effects.ts`): parries, marks, forms, stances. */
  kx?: KitFx;
  /** A sheet the fighter is drawn with instead of its own for a while (a form, a guise, a wraith's borrowed shape). Only the look reads it. */
  look?: string;
  /** A fighter a skill called up for a while: it fades at this time. */
  expires?: number;
  /** The full length of a summon's timer (SUMMON-TIMERS, `carry.ts`): the page's ring shows `expires` against it. Absent for a decoy. */
  life?: number;
  /** The summons and shapes a run's hero brings from its last wave, put on the field as the fight begins (`startKept`, `carry.ts`). */
  kept?: Kept;
  /** KEPT-RELICS: a shade of the Phylactery until this time (it cannot be hurt; Infinity with Undead 4), and whether it has been one. */
  shadeUntil?: number;
  shadeDone?: boolean;
  /** Electrified arrows active until then (Archer + Lightning Mage duo). */
  electrifiedUntil?: number;
  /** Trickster substitution log spent once per fight. */
  tricksterLogUsed?: boolean;
  /** TRAIT-PERKS (`traitPerks.ts`): what the trait perks keep on this fighter. */
  pk?: PerkUnit;
  /** Guardian emergency aegis shield spent once per fight. */
  guardianShieldUsed?: boolean;
  /** The Vampires' bat swarm spent, once a fight. */
  vampireSwarmUsed?: boolean;
  /** The movement toolkit (`toolkit/`, RPG-SPELLS): in the air after a launch until then (melee cannot reach it); underground while it
   *  burrows (it cannot act, be targeted or be struck, and its tile is free); an aura's guard (a share less damage taken) and attack lift. */
  air?: number;
  under?: Burrowing;
  auraGuard?: { share: number; until: number; /** An Eidolon's own (Gorm's): an aura as strong does not take its place while it lasts. */ own?: true };
  auraAtk?: { mult: number; until: number };
}

/** Something that lands a moment after it was started (a shot in flight, a salvo, a meteor, an echo, a leap...), settled by `settle` when its time comes. */
export interface Pending {
  at: number;
  kind: 'release' | 'land' | 'rain' | 'meteor' | 'echo' | 'combo' | 'keg' | 'jump' | 'erupt';
  /** A salvo that sets off the powder barrels where it lands (the Dread Pirate's Ghost Fleet). */
  barrels?: boolean;
  by: number;
  to: number;
  dmg: number;
  heavy: boolean;
  /** A blow that crit. */
  crit?: boolean;
  /** What an ordinary blow's d20 made of it (STATS batch 4, `blow.ts`): a glance lands for half, a miss not at all; and whether a miss
   *  was its target's dodge or cover's doing. */
  res?: BlowResult;
  turned?: boolean;
  /** Where a volley or meteor falls. */
  u?: number;
  v?: number;
  /** How many tiles wider than a 3x3 a volley or judgement falls (a tier skill's reach; none for most). */
  r?: number;
  /** What the blast throws when it lands (RPG-SPELLS batch 5: the Siege Bot's shells; `kits/ranged.ts`). */
  throws?: Throws;
}

/** What hurt: a blow, a skill's strike, or burning or bleeding. */
export type HitSrc = 'blow' | 'skill' | 'dot';

export type BattleEvent =
  | { kind: 'swing'; by: number; to: number }
  /** DEPTH-BUILD: a boss's weakness was used (`weakness.ts`): the page's "Weakness!" over it. */
  | { kind: 'weakness'; by: number; def: string }
  | { kind: 'shot'; by: number; to: number; shot: Shot; ms: number }
  | { kind: 'hit'; by: number; to: number; dmg: number; heavy: boolean; splash: boolean; killed: boolean; src: HitSrc; high?: boolean; /** The actual critical roll. Heavy also includes height and charge bonuses. */ crit?: true; /** A glancing blow (STATS batch 4): the page shows its number smaller and grey. */ glance?: true; ail?: AilmentKey | 'shatter'; /** The Eidolon's strike (`eidolons.ts`; `by` is 0). */ eidolon?: true; /** ARMY-WEAKNESS: a blow on the army's weakness or its resistance (`armyWeakness.ts`): the page shows "Weak!" or "Resisted". */ match?: Match }
  /** An Eidolon answers the War Horn (`eidolons.ts`): its strike begins (`call`), a later hit of it lands (`hit`, EIDOLON-EPIC: Nivra's
   *  shatter) and it has struck, the rider laid (`done`). */
  | { kind: 'eidolon'; id: string; phase: 'call' | 'hit' | 'done'; hit?: number }
  /** An ailment shrugged off (resisted, a boss's ladder, a ward): the page shows "Immune". */
  | { kind: 'immune'; to: number; what: AilmentKey }
  /** STATS batch 5: a saving throw halved an ailment, a charm, a shove or a blast on it (`saves.ts`). */
  | { kind: 'saved'; to: number; what: AilmentKey | 'charm' | 'shove' | 'blast' }
  /** A frozen fighter's ice shattered under a heavy blow (the extra hit follows, tagged `shatter`). */
  | { kind: 'shatter'; to: number }
  /** A skill is cast: `name` is the skill's fixed key (`keyOf`), what the page looks its look and sound up by; the words it shows are `skillShown`. */
  | { kind: 'skill'; by: number; name: string; ms: number }
  | { kind: 'dash'; by: number; from: At; to: At }
  | { kind: 'blink'; by: number; from: At; to: At }
  /** The line has met the foe (or the player called the charge): the held heroes go (`tactics.ts`). */
  | { kind: 'lineMet'; how: 'met' | 'charge' }
  | { kind: 'area'; by: number; id: 'volley' | 'meteor'; u: number; v: number; ms: number; r?: number; /** OWNER-LIST C: a king's spell's own shape (`spellShapes.ts`; the 3x3 when unset) */ reach?: Reach }
  | { kind: 'arc'; from: number; to: number; ail?: 'shock' }
  | { kind: 'zone'; u: number; v: number; ms: number; what?: 'spikes' | 'smoulder' }
  | { kind: 'trap'; u: number; v: number; ms: number }
  | { kind: 'dodge'; to: number }
  /** A powder barrel goes off at this tile (the barrel is gone after). */
  | { kind: 'boom'; u: number; v: number }
  | { kind: 'spell'; id: SpellId; u: number; v: number }
  /** A spell touches this fighter (the renderer plays the spell's sheet on it). */
  | { kind: 'spellfx'; id: SpellId; to: number }
  | { kind: 'heal'; to: number; amount: number; by?: number }
  /** A kill quickens the fighter's blows (Werewolf); `n` stacks now. */
  | { kind: 'frenzy'; by: number; n: number }
  /** A foe's way of fighting showed (FOE-STYLES): a charge's blow ("Charge!"). */
  | { kind: 'style'; by: number; what: string }
  /** A stare stiffens a foe (Gorgon). */
  | { kind: 'gaze'; by: number; to: number }
  /** A song hastens the allies near the singer (Satyr), for `ms`. */
  | { kind: 'song'; by: number; ms: number }
  /** A war banner goes up (Samurai Commander), for `ms`. */
  | { kind: 'banner'; by: number; ms: number }
  | { kind: 'haste'; to: number; ms: number }
  /** A ring of force goes out from a fighter (a tier skill's rider, a combo's blast), `reach` tiles wide. */
  | { kind: 'burst'; by: number; reach: number; tone: 'tier' | 'combo' }
  /** A combo's five begin their move (`combos.ts`): it lands `landMs` later. */
  | { kind: 'comboCast'; id: string; name: string; ms: number; landMs: number; by: number[] }
  /** The combo's move lands. */
  | { kind: 'comboLand'; id: string }
  /** A duo combo triggers between complementary heroes (`duoCombos.ts`). */
  | { kind: 'duoCombo'; id: string; name: string; heroA: number; heroB: number; title: string; harmonic: boolean; banner: string }
  /** Trickster substitution decoy log. */
  | { kind: 'decoyLog'; by: number; from: At; to: At }
  /** Yokai spirit wisp trap placed upon dodging. */
  | { kind: 'wisp'; by: number; u: number; v: number; ms: number }
  /** A relic's rule has fired on this hero (RELICS-2: the Phoenix's rise, the Warden's Medal, the Harness): the page shows its icon over it. */
  | { kind: 'relic'; to: number; id: string }
  /** KEPT-RELICS: one of the king's relics acted (`keptFight.ts`): the page pulses its medallion by the king's disc (`to`: on that hero). */
  | { kind: 'kept'; id: KeptId; to?: number }
  /** A hero is promoted (merged up to `grade`): the page plays it (`promote` in the page's fx). */
  | { kind: 'promote'; to: number; grade: number }
  /** A boss changes form (`bossPhases.ts`): the fight is held for `ms` while the page plays it. */
  | { kind: 'phase'; by: number; phase: 2; line: string; ms: number }
  /** The player's tap queued a hero's ultimate (`orderUltimate`), or the order lapsed unfired (the meter stays full). */
  | { kind: 'ultQueued'; by: number }
  /** Duchess the goat has wandered on to fight for the heroes (`duchessFight.ts`). */
  | { kind: 'duchess'; by: number }
  /** DUCHESS-EIDOLON: a moment of the walk up the hill (`climb.ts`), each once a wave. */
  | { kind: 'climb'; by: number; what: ClimbBeat }
  | { kind: 'ultLapse'; by: number }
  /** A fighter is drawn with another sheet (a form, a guise), or its own again (null). */
  | { kind: 'look'; by: number; sheet: string | null }
  /** Timed terrain from a kit is laid on a tile for `ms` (0: it is gone again). */
  /** TRAIT-PERKS: a trait perk's beat for the page to draw (`traitPerks.ts`). */
  | PerkEvent
  | { kind: 'terrain'; u: number; v: number; what: TerrainFx['kind'] | WallKind; ms: number; side?: Side }
  /** The movement toolkit (RPG-SPELLS): a fighter shoved or dragged along `path` (its landing last); thrown in an arc from `from` to
   *  `land` (`peak` in levels); slammed into something; fallen `levels`; an ice wall shattered; a burrower going down (with its tunnel's
   *  `path`) or coming up; two fighters swapped; an aura raised (`at` null: round its caster). */
  | { kind: 'shove'; to: number; path: At[]; ms: number; how: 'shove' | 'drag' | 'launch' }
  | { kind: 'launch'; to: number; from: At; land: At; ms: number; peak: number }
  | { kind: 'slam'; to: number; at: At; what: 'wall' | 'unit' | 'edge' | 'barrel' | 'cliff' }
  | { kind: 'fall'; to: number; levels: number }
  | { kind: 'wallBreak'; u: number; v: number }
  | { kind: 'burrow'; by: number; phase: 'down' | 'up'; u: number; v: number; ms: number; path: At[] }
  | { kind: 'swap'; a: number; b: number }
  | { kind: 'aura'; by: number; at: At | null; reach: number; what: string; ms: number }
  /** A healer raised a fallen hero (RPG-SPELLS batch 2): the page plays its getting up. */
  | { kind: 'revive'; by: number; to: number; hp: number }
  /** FOES-TIRE: the foes' healing has begun to fade (`foesTire.ts`), said once, as one of them first heals after it. */
  | { kind: 'tire' }
  /** TEN-LIVES: lives were spent: the heroes they raised (none for a clock bought back), the lives left, and why (a fallen hero's
   *  timer, the whole party down at once, or the time run out). */
  | { kind: 'life'; to: number[]; left: number; why: 'timer' | 'all' | 'time'; /** LAST RITES: the hero among them who cost no life. */ rite?: number }
  /** A fighter a skill called up fades away (a wraith, a standard). */
  | { kind: 'fade'; to: number }
  /** A kit marks a fighter (a bounty, a condemnation, a charge, a pin, a stance) for `ms`. */
  | { kind: 'mark'; to: number; by: number; what: string; ms: number }
  /** The land acts (`hazards.ts`): a strike is told (`tell`, `ms` before it comes) or goes off, a spring wells up, the current carries walkers (`tiles` where they now stand). `id` is the hazard's place in the board's list. */
  | { kind: 'hazard'; id: number; what: HazardKind; phase: 'tell' | 'go'; tiles: number[]; ms: number }
  /** LIVING-FIELDS (`fieldTraps.ts`): a trap has sprung on fighter `to` (or thin ice cracked under it, or it walked into brambles or a bog);
   *  `gone`: the trap is no longer there; a brazier's `tiles` are where its coals now lie. */
  | { kind: 'fieldTrap'; what: FieldTrap | 'brazier'; u: number; v: number; to?: number; gone?: boolean; tiles?: number[] }
  /** A boss's signature attack (BOSS-BIG, `bossAttacks.ts`): its windup begins with its tiles marked for `ms` (`warn`), it lands (`land`; the
   *  hits follow), or it fizzles, its boss fallen first. `n` ties the three together. */
  | { kind: 'bossSig'; phase: 'warn' | 'land' | 'fizzle'; by: number; n: number; key: string; name: string; el: SigElement; tiles: number[]; ms: number; rage: boolean }
  | { kind: 'end'; won: boolean };

export interface Battle {
  seed: number;
  board: Board;
  units: Unit[];
  phase: Phase;
  /** Time into the fight (ms). */
  t: number;
  /** A heart grants more time when a fight has timed out, without rewinding its clock. */
  timeLimit?: number;
  /** The fight's own random stream (its state). */
  rng: number;
  pending: Pending[];
  /** The skills' own random stream (its state). */
  skillRng: number;
  /** Burning ground. */
  zones: Zone[];
  /** Snares laid by rangers (none until one is laid). */
  traps?: Trap[];
  /** Cabbages kicked onto tiles by Duchess's Lucky Bleat. */
  cabbages?: Cabbage[];
  nextId: number;
  /** The king's mana, spell cooldowns and meteors falling. */
  spells: SpellState;
  /** The castle's boost for every hero placed. */
  heroBoost?: Boost;
  /** PARTY-FOUR: the run began with five heroes (`Stage.oldFive`). */
  oldFive?: boolean;
  /** How much faster every hero walks (the castle's Stable); 1 when unset. */
  heroMove?: number;
  /** The boost the foes of this fight were made with (the fighters a foe calls up take it too). */
  foeBoost?: Boost;
  /** The foes' speed multiplier (a harder army tier). */
  foeSpeed?: number;
  /** The team bonus of the placed heroes' traits, fixed when the fight starts. */
  traits?: TraitEffects;
  /** The run's relics, beyond hp and attack (in the heroes' boost): a team bonus, how long the foes wait, a revive, the relics' own rules. */
  relics?: { team: TraitEffects; first?: number; revive?: boolean; set?: SetHooks; hooks?: RelicHooks };
  /** Whether the relic's revive has been spent this fight. */
  revived?: boolean;
  /** TEN-LIVES: the run's lives, as this fight has them (`lives.ts`); a fight without them plays as it always did. */
  lives?: FightLives;
  /** DEPTH-BUILD (`bonds.ts`): the bonded and rival pairs on the board, fixed as the fight starts, and the snapshot they came from. */
  bonds?: BondPair[];
  bondSnap?: Record<string, number>;
  /** RELICS-2 (`relicFight.ts`): when this fight began, whether a hero has fallen in it, the Warden's Medal's last
   *  hero standing, the Harness's haste (until when, one a fall), and the tally the run adds to its own (rises, heroes fallen, elites felled). */
  relicT0?: number;
  relicFell?: boolean;
  lastStood?: number;
  grief?: number[];
  relicTally?: { rises?: number; fell?: number; elites?: number };
  /** RELICS-3: the Mane-Gold Thread's rescue and the Wyrm's Breath Vial's freeze, each once a fight. */
  relicRescued?: boolean;
  relicFroze?: boolean;
  /** The floor's twist (`twists.ts`), when it has one. */
  twist?: TwistFx;
  /** A themed daily's featured trait (`Stage.featured`). */
  featured?: string;
  /** TRAIT-PERKS (`traitPerks.ts`): the perks the placed heroes woke, and what their rules count; absent with none awake. */
  perk?: PerkState;
  /** ARMY-WEAKNESS: the army this wave is of (an army run's), whose weaknesses and resistances its foes keep (`armyWeakness.ts`). */
  foeArmy?: string;
  /** How long a fallen hero lies before a life raises it, when not `REVIVE_MS` (Support III's Rallying Cry). */
  reviveMs?: number;
  /** KEPT-RELICS: the share of its health a hero a life raises rises with, when not `REVIVE_HP` (the Mourning Bell). */
  reviveHp?: number;
  /** KEPT-RELICS: the king's relics this fight carries (`Stage.keptRelics`), and what they count (`keptFight.ts`); absent with none. */
  keptRelics?: KeptLoadout;
  kr?: KeptState;
  /** Time still to hold the fight for a boss changing form (ms); nothing moves while it runs down. */
  pause?: number;
  /** Every hero's healing is multiplied by this (a march's orders). */
  heroHeal?: number;
  /** DEPTH-BUILD: the foes' heals' multiplier (a night march halves them) and the night itself (shots below height 2 reach a tile less). */
  foeHeal?: number;
  /** FOES-TIRE: the page has been told that the foes' healing fades. */
  tireTold?: boolean;
  night?: boolean;
  /** The five-hero combo this fight has, when the placed heroes make one (`combos.ts`). */
  combo?: ComboState;
  /** Active duo-combos tracked this fight (`duoCombos.ts`). */
  duoCombos?: DuoState[];
  /** How long a step takes, as a share of its usual time: the usual board is bigger than the old one, so a stride is quicker (`USUAL_WALK`); unset is 1. */
  walk?: number;
  /** The tiles (by index) where a powder barrel still stands. */
  barrels?: number[];
  /** LIVING-FIELDS: the tiles where a brazier still stands, and whether a bog or a totem acts each second (`fieldTraps.ts`). */
  braziers?: number[];
  trapFx?: boolean;
  /** Whether the board has ground that acts each second (a shrine, lava). */
  groundFx?: boolean;
  /** How many tiles the weather takes off every shooter's range (fog; `weatherOf(board)`). */
  fog?: number;
  /** Whether the heroes' ultimates fire on their own (`heroKits.ts`): unset means yes, so every headless fight (tests, the balance tools, the bots) fires them; the page sets it from the player's Auto switch (and on for auto-replay). */
  autoUlt?: boolean;
  /** AUTO-CAST (`autoCast.ts`): the king's spells to cast on their own. KING-FIRST 6: set only by the tools' bots, a hand-casting player's
   *  stand-in (the page never sets it: the spells are cast by hand). Unset casts nothing. */
  autoSpells?: SpellId[];
  /** KING-FIRST 6, the hand-casting bot (`tools/autoplay.ts`, `BOT_REACT`): a spell is cast only once the chooser has wanted it this long (ms),
   *  a human's delay. Unset: at once, as before. */
  autoReact?: number;
  /** KING-FIRST 6, the hand-casting bot (`BOT_CASTS`): at most this many of the king's spells cast a fight (a wave). Unset: no cap. */
  autoCasts?: number;
  /** The player's orders waiting for the next tick (`orders.ts`), and every order applied so far, with the king's spells: with the seed and the placing, a fight replays from it. */
  orders?: Order[];
/** THE FALL (`theFall.ts`): the script of a new save's first fight; unset in every other. */
  fall?: FallState;
  log?: LogEntry[];
  /** The party's tactic picked before the fight (`setTactic`), and the fight's own once it begins (`tactics.ts`). */
  tacticPick?: Tactic;
  tactic?: TacticState;
  /** Whether the formations count in this fight (`setFormations`), and the shape the heroes stood in as it began (`formations.ts`). */
  formationsOn?: boolean;
  /** The shape the player picked, read first (FORMATIONS-FIT, `setFormations`). */
  formationPick?: Formation;
  formation?: FormationState;
  /** What the hero kits keep for the whole fight (set when the fight starts with a hero kit on the field): which auras are about, the bodies waiting to rise. */
  kits?: { standards?: boolean; songs?: boolean; vows?: boolean; rewind?: boolean; raise?: { by: number; foe: number }[] };
  /** Timed terrain the kits laid (a flood, a rampart, a statue), put back when it runs out. */
  terrain?: TerrainFx[];
  /** The healers' revives this wave (RPG-SPELLS batch 2, `kits/revive.ts`): the heroes raised so far (each at most once a wave, by a revive
   *  or Mass Resurrection), and how many skill revives have been cast (at most two). */
  risen?: number[];
  revives?: number;
  /** The movement toolkit's walls and auras (`toolkit/walls.ts`, `toolkit/auras.ts`; RPG-SPELLS): none until a skill raises one. */
  walls?: Wall[];
  auras?: Aura[];
  /** Duchess the goat joins this fight as it begins (`duchessFight.ts`): set when the fight is made; unset in almost every fight. */
  duchess?: true;
  /** QUESTS-3 (Q5): a quest battle's own rules (`questRules.ts`) and the id of the guest it asks the heroes to protect; unset in every other fight. */
  rules?: QuestRules;
  guard?: number;
  /** DUCHESS-EIDOLON: that guest walks up the field and must reach the top (`climb.ts`). */
  climb?: Climb;
  /** The units a quest battle's spare rule asks to leave standing (their ids, found as the fight begins). */
  spared?: number[];
  /** BOSS-BIG (`bossAttacks.ts`): the bosses' signature attacks winding up (their tiles marked), each boss's own clock for them, and how
   *  many have begun this fight. None until a boss with one acts. */
  warnings?: BossWarning[];
  sigs?: Record<number, SigState>;
  sigN?: number;
  /** DEPTH-BUILD (`weakness.ts`): the uses of each boss's weakness this fight, by fighter id, and the blows counted towards a crack. */
  exploited?: Record<string, number>;
  weakState?: Record<number, { blows: number }>;
  /** EIDOLONS: the Eidolon this fight may call when the War Horn is full, and its call once made (`eidolons.ts`). Unset in almost every fight. */
  eidolon?: EidolonFight;
  /** STATS batch 4 (`blow.ts`): how much the placed heroes' to hit and AC have grown since level 1, fixed when the fight starts; the foes
   *  answer it. */
  blowMatch?: BlowMatch;
  /** The Nemesis War, phase 4 (`duel.ts`): a duel wave, one hero against one nemesis in the board's middle 5x5 (its ring): who, where, and
   *  how it ended. Unset in every other fight, so every hook it adds is a no-op there. */
  duel?: DuelRing;
}

export const defOf = (u: Unit): UnitDef => (u.nem ? nemDef(u) : UNITS[u.def]);
/** A nemesis's own def: its kind's, with a Hill-king's extra jump (`nemesisTraits.ts`). */
const nemDefs = new Map<string, UnitDef>();
function nemDef(u: Unit): UnitDef {
  const def = UNITS[u.def];
  const jump = nemJump(u, def.jump);
  if (jump === def.jump) return def;
  const key = `${u.def}:${jump}`;
  let d = nemDefs.get(key);
  if (!d) nemDefs.set(key, (d = { ...def, jump }));
  return d;
}
/** A fighter's attack: its kind's, times its own multiplier. */
export const atkOf = (u: Unit): number => UNITS[u.def].atk * (u.power ?? 1) * rageOf(u) * (u.bondAtk ?? 1) * (u.bondFury ?? 1) * (u.totem ?? 1);
/** A fighter's defence: its kind's, plus what its equipment adds. */
export const defenceOf = (u: Unit): number => UNITS[u.def].def + (u.eq?.def ?? 0) + (u.kx?.tree ? kitDefence(u) : 0);
/** Per-fighter stat multipliers: hp and attack, and how much bigger it is drawn. */
export interface Boost {
  hp?: number;
  atk?: number;
  size?: number;
  /** A hero's grade (1 to 3), for how it is drawn. */
  grade?: number;
  /** The level the hero fights at (a kind's lasting level): it unlocks the hero's ultimate (`abilities.ts`). Unset is level 1. */
  level?: number;
  /** A hero's whole rank (0 to 4, and 5 and 6 for its awakened steps, as `heroRank`): its score steps (`statPower.ts`). Unset is rank 0. */
  rank?: number;
  /** A hero's awakened steps (1 or 2), for how it is drawn. */
  awaken?: number;
  /** The hero's permanent equipment (`equipment.ts`): hp and attack go into its stats, the rest are read by the fight's hooks. */
  equip?: EquipStats;
  /** How much faster the foes act and walk (a harder army tier); only the foes' boost reads it. */
  speed?: number;
  /** The foes' proficiency in this fight (their to hit, AC, DC and saves; the joint rebalance, `blow.ts`): the army
   *  tier's. Only the foes' boost reads it; unset is the Normal tier's +2. */
  prof?: number;
  /** Skill charge carried over from the run's last wave (and an ultimate's charge). */
  charge?: number;
  charge2?: number;
  /** The share of its hp a hero starts the fight with (a run's wounds carry over); whole when unset. */
  carry?: number;
  /** A boss that changes form at this share of its health (`bossPhases.ts`); none when unset. */
  phase?: number;
  /** A run's hero's summons and shapes kept from the last wave (SUMMON-TIMERS, `carry.ts`). */
  kept?: Kept;
  /** A boss's second form hits this much harder again (a harder army tier). */
  surge?: number;
  /** A boss starts the fight behind a shield of this share of its health. */
  shield?: number;
  /** A hero's skill levels by use, in slot order (`skillLevels.ts`); unset (or `equip.skillLv` unset) is Level 1 for all. */
  skillLv?: number[];
}
/** Boosts for a fight's foes: all of them by `foes`, and the first one more by `boss` (a boss stage). */
export interface Stage {
  foes?: Boost;
  boss?: Boost;
  /** Every hero's boost (the castle's), multiplied into the hero's own; and how fast the king's mana fills. */
  heroes?: Boost;
  /** PARTY-FOUR: a run begun with five heroes: each fights without the strength four were given (`FOUR` in `levels.ts`). */
  oldFive?: boolean;
  mana?: number;
  /** KING-FIRST 1: mana the king starts the fight with over `MANA_START` (the Mage Tower's top levels, `towerMana`); unset is none. */
  manaStart?: number;
  /** How much faster every hero walks (the castle's Stable); steps only, not swings. */
  move?: number;
  /** The relics' hooks (`relics.ts`), read when the fight starts. */
  relics?: { team: TraitEffects; first?: number; revive?: boolean; set?: SetHooks; hooks?: RelicHooks };
  /** KEPT-RELICS: the king's relics a run carries (`keptRelics.ts`); none when unset, so a fight made outside a run has none. */
  keptRelics?: KeptLoadout;
  /** The land the fight is on (`areaFor` in run.ts); the highlands when unset. */
  area?: Area;
  /** The board to fight on, ready made (an army's section of its long map, `chain.ts`); the seed's own when unset. It is copied. */
  board?: Board;
  /** The fight's twist (`twists.ts`); none when unset. */
  twist?: TwistFx;
  /** Every hero's healing is multiplied by this (a march's orders). */
  heal?: number;
  /** DEPTH-BUILD (`march.ts`): every foe's healing is multiplied by this, and a night march's reach rule. */
  foeHeal?: number;
  night?: boolean;
  /** LAST RITES (`chapelRooms.ts`): the Chapel's third room is ready in this fight: the first hero a life would raise costs none. */
  rites?: boolean;
  /** TEN-LIVES: the lives the run has left for this fight, and the Chapel's Vigil its orders chose (`lives.ts`). */
  lives?: number;
  vigil?: VigilId;
  /** DEPTH-BUILD (`bonds.ts`): the run's snapshot of the bonds (each pair's level, -1 rivals), read as the fight starts. */
  bonds?: Record<string, number>;
  /** ARMY-WEAKNESS: the army an army run's wave is of, whose weaknesses and resistances the fight keeps (`armyWeakness.ts`). */
  foeArmy?: string;
  /** Whether Duchess the goat may join (`duchessFight.ts`): rolled on the seed, always, or never (the default, so a fight made outside a run never has her). */
  duchess?: DuchessWish;
  /** A layout to lay the land in (`layouts.ts`), instead of the seed's own pick; ignored when `board` is given. */
  layout?: LayoutId;
  /** LIVING-FIELDS: how thickly the land's traps and hazards are laid (`fieldTraps.ts`: 0 none, to 3); none when unset, so a fight made
   *  outside a run has none. `startStage` sets it by the wave and the tier. */
  hazards?: number;
  /** A themed daily's featured trait: it counts one hero more than it has (`dailyThemes.ts`, TRAIT-PERKS). */
  featured?: string;
  /** QUESTS-3 (Q5): a quest battle's own rules (`questRules.ts`). */
  rules?: QuestRules;
  /** The Nemesis War (`nemesis.ts`): the nemeses in this wave, by their place in the band, with their hp and attack on top of the wave's. */
  nemesis?: readonly NemPlace[];
}
export const apart = (a: At, b: At) => Math.abs(a.u - b.u) + Math.abs(a.v - b.v);
export const tileOf = (b: Battle, a: At) => tileAt(b.board, a.u, a.v)!;
export const unitAt = (b: Battle, u: number, v: number): Unit | undefined => b.units.find((x) => x.alive && x.u === u && x.v === v && !x.under);
/** Whether a tile is on the heroes' rows. */
export const isDeployTile = (v: number, depth = D) => v >= depth - DEPLOY_ROWS;

/** The way from one tile toward another, as a facing (the longer axis; along v when even). */
export function wayTo(a: At, b: At): number {
  const du = b.u - a.u;
  const dv = b.v - a.v;
  if (Math.abs(du) > Math.abs(dv)) return du > 0 ? 0 : 2;
  return dv > 0 ? 1 : 3;
}

/** What each level of height is worth to a blow: +15% a level above the target, -15% a level below (to three either way). */
export const HEIGHT_BLOW = 0.15;
/** How many extra tiles of reach a shooter gets per level above its target (a hero's own `heightReach` replaces it). */
export const HIGH_REACH = 0.9;

/** A blow's multiplier from height and angle: +15% a level above (to three), and from behind x1.5, the side x1.25. */
export function blowMult(hFrom: number, hTo: number, way: number, toFacing: number): number {
  const angle = way === toFacing ? 1.5 : (way + 2) % 4 === toFacing ? 1 : 1.25;
  return angle * (1 + HEIGHT_BLOW * Math.max(-3, Math.min(3, hFrom - hTo)));
}


/** How far a shooter reaches: its range, and more from high ground. */
export const shotReach = (range: number, hFrom: number, hTo: number, perStep = HIGH_REACH) => range + Math.floor(Math.max(0, hFrom - hTo) * perStep);

/** Whether a fighter of kind `def` standing at `from` can strike a foe at `to`. A blade reaches up as far as the fighter
 *  jumps, and down as far as it could drop. */
export function canStrike(board: Board, def: UnitDef, from: At, to: At): boolean {
  const d = apart(from, to);
  if (d < 1) return false;
  const hf = tileAt(board, from.u, from.v)!.h;
  const ht = tileAt(board, to.u, to.v)!.h;
  if (def.shot) return d <= shotReach(def.range, hf, ht, def.heightReach) && sightClear(board, from, to);
  return d <= def.range && ht - hf <= def.jump && hf - ht <= def.jump + DROP_EXTRA;
}

/** A fresh fight on the seed's board: the foes of `band` (a band's name in `FOE_BANDS`, or the foes' ids themselves) in their rows, no heroes placed yet. */
export function startBattle(seed: number, band: string | readonly string[] = 'skeletons', stage: Stage = {}): Battle {
  const board = stage.board ? cloneBoard(stage.board) : makeBoard(seed, stage.area, undefined, undefined, stage.layout);
  // (LAND-IDENTITY: a land's own terrain laid thicker, behind its own switch and from its own side stream; off, nothing is laid)
  if (LAND_TERRAIN.on && !stage.board) layLandTerrain(board, seed);
  // (MAP-SENSE: the ground put in order, `landSense.ts`: a rule behind its own switch, drawing from no stream)
  if (LAND_SENSE.on && !stage.board) senseLand(board);
  const tw = stage.twist;
  // (a twist's own ground is laid last, on the land as it then is)
  if (tw) twistBoard(board, tw, seed);
  // (LIVING-FIELDS: the land's traps and hazards, by their own side stream of the seed: nothing else of the fight moves with them)
  if (stage.hazards) layFieldHazards(board, seed, stage.hazards);
  const b: Battle = { seed, board, units: [], phase: 'deploy', t: 0, rng: mixSeed(seed, 0xf167), pending: [], skillRng: mixSeed(seed, 0x5c111), zones: [], nextId: 1, spells: freshSpells(tw?.mana ? (stage.mana ?? 1) * tw.mana : stage.mana, stage.manaStart) };
  if (tw) b.twist = tw;
  noteTerrain(b);
  b.walk = USUAL_WALK;
  // (a foggy fight: every shooter sees a tile less far; the weather is data of the board, `weather.ts`)
  if (weatherOf(board) === 'fog') b.fog = FOG_RANGE;
  if (stage.heroes) b.heroBoost = stage.heroes;
  if (stage.oldFive) b.oldFive = true;
  if (tw?.heroAtk) b.heroBoost = { ...b.heroBoost, atk: (b.heroBoost?.atk ?? 1) * tw.heroAtk };
  // (the foes' boost with the twist's share in it)
  const foes: Boost | undefined = tw?.foeAtk || tw?.foeHp ? { ...stage.foes, hp: (stage.foes?.hp ?? 1) * (tw.foeHp ?? 1), atk: (stage.foes?.atk ?? 1) * (tw.foeAtk ?? 1) } : stage.foes;
  if (stage.move && stage.move !== 1) b.heroMove = stage.move;
  if (foes) b.foeBoost = foes;
  if (stage.foes?.speed && stage.foes.speed !== 1) b.foeSpeed = stage.foes.speed;
  if (stage.relics) b.relics = stage.relics;
  if (stage.featured) b.featured = stage.featured;
  if (stage.keptRelics?.length) b.keptRelics = stage.keptRelics;
  if (stage.heal && stage.heal !== 1) b.heroHeal = stage.heal;
  if (stage.foeHeal && stage.foeHeal !== 1) b.foeHeal = stage.foeHeal;
  if (stage.night) b.night = true;
  if (stage.lives !== undefined && LIVES_RULE.on) b.lives = fightLives(stage.lives, stage.vigil);
  // (LAST RITES: the first hero a life would raise costs none)
  if (stage.rites && b.lives) b.lives.rite = true;
  if (stage.bonds && Object.keys(stage.bonds).length) b.bondSnap = stage.bonds;
  if (stage.foeArmy) b.foeArmy = stage.foeArmy;
  // the foes: fighters in the front row (v = DEPLOY_ROWS - 1), shooters at the back, by a side stream of the seed; each takes the
  // higher ground its row offers, and a shooter will take a perch in a row nearer the front for it
  const rng = new Rng(mixSeed(seed, 0xf0e5));
  // (an army's boss arena: the boss starts in its middle and its band round it, `arenaDeploy.ts`; the usual rows when nothing fits)
  const ids = typeof band === 'string' ? FOE_BANDS[band] : band;
  const mid = board.arenaMid && isBoss(ids[0] ?? '') ? board.arenaMid : null;
  let bossAt: At | null = null;
  // (the Nemesis War: a nemesis's place in the band is made a nemesis as it is added; a band with none adds as it always did)
  const named = stage.nemesis?.length ? stage.nemesis : undefined;
  const put = (id: string, n: number, u: number, v: number, boost: Boost): void => {
    const unit = addUnit(b, id, u, v, boost);
    const p = named?.find((x) => x.at === n);
    if (p) makeNemesis(unit, p);
  };
  ids.forEach((id, n) => {
    const def = UNITS[id];
    const boss = n === 0 ? stage.boss : undefined;
    // (the foes' answer to the party's tactics, `TACTICS.answer`)
    const boost = () => ({ hp: (foes?.hp ?? 1) * (boss?.hp ?? 1), atk: (foes?.atk ?? 1) * (boss?.atk ?? 1) * TACTICS.answer, size: boss?.size, phase: boss?.phase, surge: boss?.surge, shield: boss?.shield });
    if (mid) {
      const near = arenaSpots(board, (u, v) => !!unitAt(b, u, v), mid, !!def.shot, n === 0 ? null : bossAt);
      if (near.length) {
        const at = rng.pick(near);
        if (n === 0) bossAt = at;
        put(id, n, at.u, at.v, boost());
        return;
      }
    }
    const rows = def.shot ? [0, 1, 2] : [DEPLOY_ROWS - 1, DEPLOY_ROWS - 2, 0];
    const spots: { u: number; v: number; score: number }[] = [];
    for (const v of rows) {
      for (let u = 0; u < board.w; u++) {
        const t = tileAt(board, u, v);
        if (!standable(t) || unitAt(b, u, v)) continue;
        // (a shooter weighs a level of height over a row; a fighter keeps to its front row, and takes its highest tile)
        spots.push({ u, v, score: def.shot ? t.h * 1.3 + [3, 1.5, 0][v] : (rows.length - rows.indexOf(v)) * 10 + t.h });
      }
      if (!def.shot && spots.length) break;
    }
    // (LONG-ROAD 5: a crowd too big for the three rows (a road wave of up to 30) stands in the next free row behind them, short of the board's
    // middle; a band that fits never reaches this, so every other fight deploys as it always did)
    for (let v = DEPLOY_ROWS; !spots.length && v < Math.floor(board.d / 2) - 1; v++)
      for (let u = 0; u < board.w; u++) {
        const t = tileAt(board, u, v);
        if (t && standable(t) && !unitAt(b, u, v)) spots.push({ u, v, score: t.h });
      }
    if (!spots.length) return;
    const top = Math.max(...spots.map((x) => x.score));
    const at = rng.pick(spots.filter((x) => x.score === top));
    if (n === 0) bossAt = at;
    put(id, n, at.u, at.v, boost());
  });
  if (tw?.ambush) ambush(b);
  if (stage.duchess && duchessDue(seed, stage.duchess)) b.duchess = true;
  if (stage.rules) applyRules(b, stage.rules);
  return b;
}

/** Make a foe a nemesis (`nemesis.ts`): its hp and attack on top of the wave's, and what the fight knows of its traits. */
export function makeNemesis(unit: Unit, p: NemPlace): void {
  unit.hp = unit.maxHp = Math.max(1, Math.round(unit.maxHp * p.hp));
  unit.power = (unit.power ?? 1) * p.atk;
  unit.nem = { ...p.nem, traits: [...p.nem.traits], weak: [...p.nem.weak] };
  // (a warchief standing as the Muster's last boss changes form at half health, whatever his kind: `CHIEF_PHASE`)
  if (p.chief && !unit.phase) unit.phase = { at: PHASE_AT, done: false };
  nemStart(unit, kitOf(unit));
}

/** Note what the board holds that acts during the fight: the powder barrels standing, and ground that acts each second (a shrine, lava). Called when a fight starts; a test that changes the board's tiles calls it again. */
export function noteTerrain(b: Battle): void {
  const barrels: number[] = [];
  b.board.tiles.forEach((t, i) => t.barrel && barrels.push(i));
  if (barrels.length) b.barrels = barrels;
  else delete b.barrels;
  const braziers: number[] = [];
  b.board.tiles.forEach((t, i) => t.brazier && braziers.push(i));
  if (braziers.length) b.braziers = braziers;
  else delete b.braziers;
  if (trapsTick(b.board)) b.trapFx = true;
  else delete b.trapFx;
  // (with the ailments on, standing still on ice chills, once a second: STATUS-FX)
  if (b.board.tiles.some((t) => t.ground === 'shrine' || t.ground === 'lava' || t.ground === 'coals' || (AILMENT_SWITCH.on && t.ground === 'ice'))) b.groundFx = true;
  else delete b.groundFx;
}

/** An ambush: the band's last plain fighter (not the leader) stands among the heroes' back row instead. */
function ambush(b: Battle): void {
  const foes = b.units.filter((x) => x.side === 'foe');
  const who = [...foes.slice(1)].reverse().find((x) => !UNITS[x.def].shot) ?? foes[foes.length - 1];
  if (!who || foes.length < 2) return;
  const free: number[] = [];
  for (let u = 0; u < b.board.w; u++) if (standable(tileAt(b.board, u, b.board.d - 1)) && !unitAt(b, u, b.board.d - 1)) free.push(u);
  if (!free.length) return;
  who.u = free[new Rng(mixSeed(b.seed, 0xa3b5)).int(0, free.length - 1)];
  who.v = b.board.d - 1;
  who.facing = 3;
}

export function addUnit(b: Battle, defId: string, u: number, v: number, boost: Boost = {}, tag?: number): Unit {
  const def = UNITS[defId];
  const castle = def.side === 'hero' ? b.heroBoost : undefined;
  // (PARTY-FOUR: a run begun with five: the lift the level now carries is taken back out)
  if (b.oldFive && def.side === 'hero' && !def.summon) {
    const k = FOUR.lift(boost.level ?? 1);
    boost = { ...boost, hp: (boost.hp ?? 1) / k, atk: (boost.atk ?? 1) / k };
  }
  const eq = def.side === 'hero' ? boost.equip : undefined;
  // (a hero's six scores: health by CON, blows by its blow ability, from its level, rank, grade, talents and gear; STATS batch 2)
  const st = def.side === 'hero' && !def.summon ? statMults(defId, boost) : undefined;
  // (a boss with signature attacks has a little less health, BOSS-BIG's re-tune: `sigHp`)
  const hp = Math.round(def.hp * (boost.hp ?? 1) * (castle?.hp ?? 1) * (1 + (eq?.hp ?? 0)) * (st?.hp ?? 1) * (def.side === 'foe' ? sigHp(defId) : 1));
  const unit: Unit = { id: b.nextId++, def: defId, side: def.side, u, v, hp, maxHp: hp, facing: def.side === 'hero' ? 3 : 1, alive: true, busyUntil: 0, charge: 0 };
  const power = (boost.atk ?? 1) * (castle?.atk ?? 1) * (1 + (eq?.atk ?? 0)) * (st?.blow ?? 1);
  if (power !== 1) unit.power = power;
  if (st && (st.hp !== 1 || st.blow !== 1 || st.cast !== 1 || st.con !== 1)) unit.stats = st;
  if (eq) unit.eq = eq;
  // (a hero that learned skills from books fights with the two it chose: `heroKitOf` builds its kit from them)
  if (eq?.book && !def.summon) unit.book = eq.book;
  // (and its skills at the levels earned by use: `heroKitOf` builds its slots at them)
  const lv = def.side === 'hero' && !def.summon ? boost.skillLv ?? eq?.skillLv : undefined;
  if (lv?.some((x) => x > 1)) unit.skillLv = [...lv];
  if (def.side === 'hero' && boost.carry !== undefined && boost.carry < 1) {
    unit.carry = Math.max(0.01, boost.carry);
    unit.hp = Math.max(1, Math.round(hp * unit.carry));
  }
  const heal = (b.twist?.heal ?? 1) * (def.side === 'hero' ? b.heroHeal ?? 1 : b.foeHeal ?? 1);
  if (heal !== 1) unit.healMult = heal;
  if (boost.phase && PHASE2[defId]) unit.phase = { at: boost.phase, done: false, ...(boost.surge ? { surge: boost.surge } : {}) };
  if (boost.shield) unit.shield = { hp: Math.round(hp * boost.shield), until: 1e9 };
  if (boost.size && boost.size !== 1) unit.size = boost.size;
  if (boost.grade && boost.grade > 1) {
    unit.grade = boost.grade;
  }
  if (boost.level && boost.level > 1) unit.level = boost.level;
  if (boost.awaken) unit.awaken = boost.awaken;
  if (def.side === 'hero' && boost.rank) unit.rank = boost.rank;
  if (tag !== undefined) unit.tag = tag;
  // (a hero's skill keeps the charge it built up in the run's last wave)
  if (boost.charge) unit.charge = Math.min(CHARGE_MAX, boost.charge);
  if (boost.charge2) unit.charge2 = Math.min(CHARGE_MAX, boost.charge2);
  // (and its summons and shapes kept from that wave, put back as the fight begins: SUMMON-TIMERS)
  if (def.side === 'hero' && boost.kept) unit.kept = boost.kept;
  // (a hero with a kit starts with its pool: stamina full, mana a part, or what it carried from the run's last wave)
  if (def.side === 'hero' && !def.summon && heroKitOf(unit)) startPool(unit, boost.charge);
  // (KEPT-RELICS: the Gravecaller's Bell: what the heroes call up is stronger)
  if (def.side === 'hero' && def.summon && b.kr) keptSummon(b, unit);
  b.units.push(unit);
  return unit;
}

/** Why a hero may not be put on a tile, or null when it may: the fight has begun (`phase`), it is not a hero (`side`), the tile is off
 *  the heroes' rows or not ground (`tile`), another stands there (`taken`), or another of its kind is on the field already (`twin`:
 *  ONE-OF-EACH, `docs/notes/one-of-each.md`). */
export type PlaceBlock = 'phase' | 'side' | 'tile' | 'taken' | 'twin' | 'mythic';
export function placeBlock(b: Battle, defId: string, u: number, v: number, tag?: number): PlaceBlock | null {
  if (b.phase !== 'deploy' || b.duel) return 'phase';
  if (UNITS[defId]?.side !== 'hero') return 'side';
  if (!isDeployTile(v, b.board.d) || !standable(tileAt(b.board, u, v))) return 'tile';
  const there = unitAt(b, u, v);
  if (there && !(tag === undefined ? there.def === defId : there.tag === tag)) return 'taken';
  if (isMythic(defId) && b.units.some(x => x.alive && x.side === 'hero' && isMythic(x.def) && (tag === undefined ? x.def !== defId : x.tag !== tag))) return 'mythic';
  return twinOf(b, defId, tag) ? 'twin' : null;
}

/** Whether a hero may be put on a tile: the fight hasn't begun, it's on the heroes' rows, it's free ground, and no other of its kind is on the field. */
export function canPlace(b: Battle, defId: string, u: number, v: number, tag?: number): boolean {
  return placeBlock(b, defId, u, v, tag) === null;
}

/** ONE-OF-EACH (the owner's rule: one unit of a hero on the battlefield at a time): another hero of kind `defId` on the field, placed or
 *  standing, that is not the one tagged `tag` (a run's hero moved to another tile is not its own twin). The same kind is the same hero
 *  whatever its grade, rank or awakened form (they all fight as `def`). A unit a skill called up (`owner`) and a summon kind (a wolf, a
 *  treant) are not heroes for the rule, and neither are the fallen. An untagged hero has no twin: `place` moves the one there is. */
export function twinOf(b: Battle, defId: string, tag?: number): Unit | undefined {
  if (tag === undefined || UNITS[defId]?.summon) return undefined;
  return b.units.find((x) => x.side === 'hero' && x.def === defId && x.tag !== tag && x.owner === undefined && x.alive);
}

/** Put a hero on a tile (or move it there, if it's already placed). A run's hero has a `tag` and a `boost` (its grade). */
export function place(b: Battle, defId: string, u: number, v: number, tag?: number, boost?: Boost): boolean {
  if (!canPlace(b, defId, u, v, tag)) return false;
  const placed = b.units.find((x) => x.side === 'hero' && (tag === undefined ? x.def === defId : x.tag === tag));
  if (placed) {
    placed.u = u;
    placed.v = v;
  } else addUnit(b, defId, u, v, boost, tag);
  return true;
}

/** Take a placed hero back to the bench. */
export function unplace(b: Battle, defId: string, tag?: number): boolean {
  if (b.phase !== 'deploy') return false;
  const i = b.units.findIndex((x) => x.side === 'hero' && (tag === undefined ? x.def === defId : x.tag === tag));
  if (i < 0) return false;
  b.units.splice(i, 1);
  return true;
}

export const heroesPlaced = (b: Battle) => b.units.filter((x) => x.side === 'hero' && !UNITS[x.def].summon).length;
/** Who a fighter's deeds count for: its caller, for one a skill called up; itself otherwise. */
export const creditOf = (b: Battle, u: Unit): Unit => (u.owner !== undefined ? b.units.find((x) => x.id === u.owner) ?? u : u);

/** Start the fight, if at least one hero is placed. */
export function fight(b: Battle): boolean {
  if (b.phase !== 'deploy' || !heroesPlaced(b) || !boardOk(b.board)) return false;
  b.phase = 'fight';
  applyTraits(b);
  // (DEPTH-BUILD: the bonded and rival pairs placed, from the run's snapshot)
  startBonds(b, b.bondSnap);
  // (the Nemesis War, phase 3: an Avenger on the field against its partner's slayer)
  if (b.units.some((x) => x.nem?.avengers)) startAvengers(b);
  startCombo(b);
  startDuoCombos(b);
  startKits(b);
  // (a hero's summons and shapes kept from the last wave stand up again: SUMMON-TIMERS, `carry.ts`)
  startKept(b);
  // (TRAIT-PERKS: the perks the placed heroes wake, and the first wave's start: skeletons, turrets, the standard...)
  startPerks(b);
  // (the party's tactic: who is held until the line meets the foe, `tactics.ts`)
  startTactic(b);
  // (the shape the heroes stand in, if the fight has the formations on)
  startFormation(b);
  // (Duchess wanders on as the fight begins, in the rare fight that brings her)
  if (b.duchess) joinDuchess(b);
  // (a quest battle that asks the heroes to protect a guest: it stands beside them as the fight begins)
  if (b.rules?.protect) joinGuest(b);
  if (b.rules?.spare) b.spared = spareIds(b);
  // (STATS batch 4: the foes answer the heroes' growth, and every fighter rolls initiative)
  matchOf(b);
  rollInitiative(b);
  return true;
}

/** Phase 3: each hero that is an Avenger of a nemesis on the field takes its quicker skills while that nemesis stands. */
function startAvengers(b: Battle): void {
  for (const n of b.units) {
    if (!n.nem?.avengers) continue;
    for (const h of b.units) if (h.side === 'hero' && h.owner === undefined && !h.avenge && n.nem.avengers.includes(h.def)) h.avenge = { of: n.id, cd: 1 / (1 + AVENGER_CHARGE) };
  }
}
/** A nemesis has left the fight (slain or fled): its Avengers' skills come round as usual again. */
function endAvengers(b: Battle, n: Unit): void {
  for (const h of b.units) if (h.avenge?.of === n.id) h.avenge = undefined;
}

/** The hero kits' fight-long state: set when a hero with a kit is on the field (a fight without one reads as before). */
function startKits(b: Battle): void {
  const kitted = b.units.filter((x) => heroKitOf(x));
  if (!kitted.length) return;
  b.kits = {};
  for (const x of kitted) {
    // (the ultimate's meter starts the fight part full: ULT-CHARGE)
    startUlt(x);
    if (x.def === 'lancer') x.kx ??= {};
    if (x.def === 'wolfBard' && (x.level ?? 1) >= 10) {
      (x.kx ??= {}).tune = 'dirge';
      b.kits.songs = true;
    }
    if (x.def === 'timeWitch' && (x.level ?? 1) >= 10) b.kits.rewind = true;
  }
}

/** Fix the placed heroes' trait bonuses: attack and health now, the rest read by the hooks as the fight goes. */
function applyTraits(b: Battle): void {
  // (TRAIT-PERKS: the daily's featured trait counts one hero more, in place of its old doubled bonus; with the perks off, as it was)
  // (KEPT-RELICS: the Kinship Cord's traits count one hero more too, `keptTraits`)
  keptTraits(b);
  let fx = mergeEffects(traitEffects(kindsOf(b.units), featuredOf(b)), b.relics?.team ?? {});
  if (b.featured && !TRAIT_PERKS.on) for (const e of legacyFeatured(b.featured, kindsOf(b.units))) fx = mergeEffects(fx, e);
  b.traits = fx;
  // (a war drum: the foes stand a while before they act)
  if (b.relics?.first) for (const x of b.units) if (x.side === 'foe') x.busyUntil = b.relics.first;
  if (fx.mana) b.spells.rate *= fx.mana;
  for (const x of b.units) {
    if (x.side !== 'hero') continue;
    fxStart(b, x);
    if (fx.atk) x.power = (x.power ?? 1) * fx.atk;
    if (fx.hp) {
      x.maxHp = Math.round(x.maxHp * fx.hp);
      x.hp = x.maxHp;
    }
    if (x.carry !== undefined) x.hp = Math.max(1, Math.round(x.maxHp * x.carry));
    // (a cursed floor: the heroes start the fight wounded)
    if (b.twist?.wound) x.hp = Math.max(1, Math.round(x.hp * (1 - b.twist.wound)));
  }
  // (RELICS-2: the relics' start-of-fight rules: the king's first mana, the prices on the heroes and foes, the back row's cloak)
  relicStart(b);
  // (KEPT-RELICS: the king's relics' start: their numbers on the heroes, the first mana, the lives' rules; nothing without relics)
  if (b.keptRelics) keptStart(b, b.spells.events);
}

/** The kind's stats as this fighter uses them: a team's reach bonus lengthens its shots from height. */
export function strikeDef(b: Battle, me: Unit): UnitDef {
  const def = me.kx ? kitDef(b, me, defOf(me)) : defOf(me);
  const reach = me.side === 'hero' ? b.traits?.reach : undefined;
  const extra = me.eq?.range ?? 0;
  // (twists: fog shortens a shooter's range, a gale lifts every jump)
  // (DEPTH-BUILD: a night march: a shooter below height 2 reaches a tile less)
  const night = def.shot && b.night && (tileAt(b.board, me.u, me.v)?.h ?? 0) < MARCH.NIGHT_HEIGHT ? 1 : 0;
  const fog = def.shot ? (b.twist?.fog ?? 0) + (b.fog ?? 0) + night : 0;
  // (STATS batch 6: Athletics, a hero of STR +4 or more climbs a step higher, `athleticsOf`)
  // (SEVEN-SLOT GEAR: and a hero's gear, at most a step: `EquipStats.jump`)
  const jump = (b.twist?.jump ?? 0) + (me.side === 'hero' ? athleticsOf(me) + Math.min(1, me.eq?.jump ?? 0) : 0);
  if (!extra && !fog && !jump && !(reach && def.shot)) return def;
  return { ...def, range: Math.max(1, def.range + extra - fog), ...(jump ? { jump: def.jump + jump } : {}), ...(reach && def.shot ? { heightReach: (def.heightReach ?? HIGH_REACH) + reach } : {}) };
}

/** One tick of the fight. Returns what happened, for the renderer to show. */
/** A listener on every tick's events (tools and tests only: `tools/status-fx/logs.ts` fingerprints whole fights with it). The game never sets it. */
export const battleTap: { fn?: (b: Battle, events: BattleEvent[]) => void } = {};

export function stepBattle(b: Battle): BattleEvent[] {
  const out = stepOnce(b);
  // (AUTO-CAST: with Auto on, a spell worth casting is cast now, between this tick and the next, where a tap would land)
  if (b.autoSpells) autoCast(b);
  battleTap.fn?.(b, out);
  return out;
}

function stepOnce(b: Battle): BattleEvent[] {
  const out: BattleEvent[] = [];
  ailCtx.b = b;
  if (b.phase !== 'fight') return out;
  // (a boss changing form holds the whole fight)
  if (b.pause) {
    b.pause = Math.max(0, b.pause - TICK_MS);
    return out;
  }
  b.t += TICK_MS;
  tickTire(b);
  const rng = new Rng(b.rng);
  out.push(...b.spells.events.splice(0));
  // (the player's taps since the last tick are applied now, so each is tied to a tick and the fight replays)
  if (b.orders?.length || b.units.some((x) => x.ultOrder !== undefined)) applyOrders(b, out);
  // (an Eidolon's riders run on after its call: the warmth wears off, the drain heals; EIDOLONS)
  if (b.eidolon?.called !== undefined) tickEidolon(b, out);
  fillMana(b);
  settleFalls(b, out);
  // blows and shots that land now
  b.pending.sort((x, y) => x.at - y.at);
  while (b.pending.length && b.pending[0].at <= b.t) settle(b, b.pending.shift()!, out);
  tickStatus(b, out);
  if (b.perk) tickPerks(b, out);
  tickMythics(b, out);
  // (TEN-LIVES: a fallen hero whose five seconds are up rises, a life spent)
  if (b.lives) tickLives(b, out);
  // (THE FALL: a new save's first fight, held to its script: `theFall.ts`)
  if (b.fall) tickFall(b, out);
  if (b.kr) keptTick(b, out);
  if (b.bonds) tickBonds(b);
  if (b.warnings) tickWeakness(b, out);
  if (b.warnings) tickSignatures(b, out);
  if (b.walls?.length || b.auras) tickToolkit(b, out);
  if (b.groundFx && b.t % 1000 === 0) groundTick(b, out);
  if (b.trapFx && b.t % 1000 === 0) trapSecond(b, out);
  if (b.board.hazards) tickHazards(b, out);
  if (b.tactic) tickTactic(b, out);
  for (const me of b.units) {
    if (!me.alive || me.busyUntil > b.t) continue;
    decide(b, me, rng, out);
  }
  b.rng = rng.state;
  tickCombo(b, out);
  tellTire(b, out);
  for (const u of b.units) if (u.alive && u.phase && !u.phase.done && u.hp <= u.maxHp * u.phase.at) enterPhase(b, u, out);
  // (the Nemesis War, phase 4: a duel ends with the champion's fall, the nemesis's, or its sixty seconds, `duelRing.ts`)
  if (b.duel) {
    if (duelEnd(b)) out.push({ kind: 'end', won: (b.phase as Phase) === 'won' });
    return out;
  }
  // (THE FALL: its own end: won, won, lost)
  if (b.fall) {
    const end = fallEnd(b);
    if (end) {
      b.phase = end;
      b.pending = [];
      out.push({ kind: 'end', won: end === 'won' });
    }
    return out;
  }
  let heroes = b.units.some((x) => x.alive && realHero(x));
  // (TEN-LIVES: every hero down at once: they all rise now, a life each, and the fight goes on; with no life left it is lost below)
  if (!heroes && b.lives && partyFell(b, out)) heroes = true;
  // (QUESTS-3, Q5: a quest battle's rules may end the fight: a guest fallen, a clock run out, a spared foe felled)
  if (b.rules) {
    const end = ruleEnd(b, heroes);
    if (end) {
      endBy(b, end, out);
      return out;
    }
  }
  const foes = b.units.some((x) => x.alive && x.side === 'foe' && !b.spared?.includes(x.id));
  // (TEN-LIVES: the clock run out with both sides standing: lives buy another allowance of time, as a heart did)
  if (heroes && foes && b.t >= (b.timeLimit ?? TIME_LIMIT_MS) && b.lives && outOfTime(b, TIME_LIMIT_MS, out)) return out;
  if (!heroes || !foes || b.t >= (b.timeLimit ?? TIME_LIMIT_MS)) {
    b.phase = heroes && !foes ? 'won' : 'lost';
    b.pending = [];
    out.push({ kind: 'end', won: b.phase === 'won' });
  }
  return out;
}

function settle(b: Battle, p: Pending, out: BattleEvent[]): void {
  const by = b.units.find((x) => x.id === p.by)!;
  const to = b.units.find((x) => x.id === p.to)!;
  const def = defOf(by);
  if (p.kind === 'keg') return settleKeg(b, p, out);
  if (p.kind === 'jump') return settleJump(b, p, out);
  if (p.kind === 'erupt') return erupt(b, p, out);
  if (p.kind === 'rain' || p.kind === 'meteor') {
    landArea(b, p.kind, by, p.u!, p.v!, p.dmg, out, p.r);
    if (p.throws) blastThrows(b, by, { u: p.u!, v: p.v! }, p.throws, out);
    if (p.barrels && b.barrels) for (const i of b.barrels.filter((i) => Math.max(Math.abs((i % b.board.w) - p.u!), Math.abs(Math.floor(i / b.board.w) - p.v!)) <= 1)) blast(b, i, out);
    return;
  }
  if (p.kind === 'combo') return landCombo(b, out);
  if (p.kind === 'echo') return by.alive ? echoSkill(b, by, p.dmg, out) : undefined;
  if (p.kind === 'release') {
    // the shot leaves the bow (or the hand); it lands a moment later wherever the target is
    if (!by.alive) return;
    const ms = 120 + apart(by, to) * 110;
    out.push({ kind: 'shot', by: by.id, to: to.id, shot: def.shot!, ms });
    b.pending.push({ ...p, kind: 'land', at: b.t + ms });
    return;
  }
  // (a sword falls with its wielder; a shot already flying still lands)
  if (!def.shot && !by.alive) return;
  let target = to;
  if (def.shot && b.twist?.gales) {
    const du = ((mixSeed(b.seed, 0x9a1e, p.at, by.id) >>> 0) % 2 === 0 ? 1 : -1) * b.twist.gales;
    const nu = Math.max(0, Math.min(b.board.w - 1, to.u + du));
    if (nu !== to.u) {
      const shifted = unitAt(b, nu, to.v);
      if (shifted) {
        target = shifted;
      } else {
        out.push({ kind: 'dodge', to: to.id });
        return;
      }
    }
  }
  // (the movement toolkit, RPG-SPELLS: a blow cannot reach a fighter in the air, or one underground; a Wall of Light stops the other
  // side's shots, and a Wind Wall turns them back on the shooter)
  if ((!def.shot && airborne(b, target)) || target.under) {
    out.push({ kind: 'dodge', to: target.id });
    return;
  }
  if (def.shot && b.walls?.length) {
    const wall = shotWall(b, by, target);
    if (wall === 'block') {
      out.push({ kind: 'dodge', to: target.id });
      return;
    }
    if (wall === 'back') {
      out.push({ kind: 'dodge', to: target.id });
      if (by.alive) hurt(b, by, by, Math.max(1, Math.round(p.dmg * WALL.WIND_BACK)), false, false, out, 'skill');
      return;
    }
  }
  // (the blow's d20 missed: STATS batch 4, `blow.ts`; tall grass and the dodges are Armour Class now)
  if (p.res === 'miss') return onDodged(b, by, target, !!p.turned, out);
  // (only a blow that reached health counts for leech, equipment and the hero kits: SIM-001)
  const from = out.length;
  const reached = hurt(b, by, target, p.dmg, p.heavy, false, out);
  if (p.res === 'glance' || p.crit) {
    const e = out.slice(from).find((x) => x.kind === 'hit' && x.to === target.id && x.by === by.id && x.src === 'blow');
    if (e?.kind === 'hit') {
      if (p.res === 'glance') e.glance = true;
      // Presentation metadata for the live renderer only. Keep the recorded hit event's
      // serialised keys unchanged. Replaying a fight derives the cue from the same roll.
      if (p.crit) Object.defineProperty(e, 'crit', { value: true });
    }
  }
  if (reached) {
    afterBlow(b, by, target, !!p.crit, p.dmg, out);
    if (b.perk) perkBlow(b, by, target, !!p.crit, p.dmg, out);
    kitBlow(b, by, target, !!p.crit, p.dmg, out);
    if (isMythic(by.def)) mythicBlow(b, by, out);
    // (FIX-RULES: a duo's bleeding blade and splash rounds, `duoCombos.ts`)
    if (by.kx) duoBlow(b, by, target, p.dmg, out);
    if (by.electrifiedUntil && by.electrifiedUntil > b.t) {
      const chainTargets = b.units
        .filter((u) => u.alive && u.side === target.side && u.id !== target.id && apart(target, u) <= 2)
        .sort((x, y) => apart(target, x) - apart(target, y) || x.id - y.id)
        .slice(0, 2);
      for (const ct of chainTargets) {
        out.push({ kind: 'arc', from: target.id, to: ct.id });
        hurt(b, by, ct, Math.max(1, Math.round(p.dmg * 0.5)), false, true, out, 'skill');
      }
    }
  }
  if (def.splash)
    for (const n of b.units)
      if (n.alive && n.side === target.side && n !== target && apart(n, target) === 1) hurt(b, by, n, Math.max(1, Math.round(p.dmg * SPLASH_SHARE)), false, true, out);
}

/** Apply a hit; return whether it reached health, including a lethal hit or revival. */
export function hurt(b: Battle, by: Unit, to: Unit, dmg: number, heavy: boolean, splash: boolean, out: BattleEvent[], src: HitSrc = 'blow'): boolean {
  if (!to.alive) return false;
  // (TEN-LIVES: a hero a life has just raised is safe for a moment)
  if (to.safeUntil !== undefined && to.safeUntil > b.t) return false;
  // (KEPT-RELICS: a shade of the Phylactery cannot be hurt)
  if (to.shadeUntil !== undefined && isShade(to, b.t)) return false;
  // (a burrower underground is struck by nothing but its own ailments, RPG-SPELLS)
  if (to.under && src !== 'dot') return false;
  // (EIDOLON-RIDERS: a blinded fighter's blows and skills miss the other side, `blindMiss`; its burns and poisons still bite)
  if (src !== 'dot' && by !== to && by.side !== to.side && by.ail && blindMiss(b, by)) {
    out.push({ kind: 'dodge', to: to.id });
    return false;
  }
  // (TRAIT-PERKS: a death poem or Death's Door holds every blow off; Sleight turns the first; a knight steps in front)
  if (b.perk && perkGuard(b, by, to, dmg, src, splash, out)) return false;
  const left = onStrike(b, by, to, dmg, src, splash, out);
  if (left === null) return false;
  dmg = left;
  const mythicMult = mythicDamage(b, by, to);
  if (mythicMult !== 1) dmg = Math.max(1, Math.round(dmg * mythicMult));
  // (DEPTH-BUILD: a boss whose guard cracks to one calling's blows, `weakness.ts`)
  if (to.side === 'foe' && by !== to) dmg = weakHurt(b, by, to, dmg, src === 'dot', out);
  // (ARMY-WEAKNESS: the army's foes take more from a class it is weak to, less from one it resists; never in a duel, `armyWeakness.ts`)
  const match = b.foeArmy && by !== to ? fightMatch(b, creditOf(b, by), to) : undefined;
  if (match) dmg = Math.max(1, Math.round(dmg * matchMult(match)));
  // (KEPT-RELICS: the king's relics' share of a blow: the weakness's, the Lantern's, the Whetstone's, the Crown's, a shade's)
  if (b.kr) dmg = keptDamage(b, by, creditOf(b, by), to, dmg, match);
  // (the Nemesis War: a nemesis's traits and weaknesses, on a blow it deals or takes, `nemesisTraits.ts`)
  if ((to.nem || by.nem) && by !== to) {
    dmg = nemHurt(b, by, to, creditOf(b, by), dmg, src, splash, out);
    if (dmg <= 0) return false;
    // (phase 4: a Vain nemesis takes a tenth more in a duel)
    if (b.duel && (to.nem?.weak.includes('vain') || to.nem?.temper === 'glory')) dmg = Math.max(1, Math.round(dmg * (1 + VAIN_DUEL)));
  }
  // (DUEL-SHOW: a duel's blows land softer, so it lasts longer, `DUEL_LENGTH`)
  if (b.duel?.soften && by !== to) dmg = Math.max(1, Math.round(dmg / b.duel.soften));
  // (TRAIT-PERKS: what the perks of the striker's side and the struck's side make of it)
  if (b.perk) dmg = perkDamage(b, by, to, dmg, src, splash);
  // (KING-FIRST 9: a spell passive on the striker or the struck: a miss, a block, a statue, harm shared or spread, a blow made harder)
  if (b.spells.pv && passiveHooks.taken && by !== to) {
    dmg = passiveHooks.taken(b, by, to, dmg, src, splash, out);
    if (dmg <= 0) return false;
  }
  // (an aura's guard takes its share off, RPG-SPELLS)
  if (to.auraGuard && to.auraGuard.until > b.t) dmg = Math.max(1, Math.round(dmg * (1 - to.auraGuard.share)));
  // (a formation takes splash differently, a skirmisher less, a square packed together more, and a skirmisher the foes' skills less, `formations.ts`)
  if (b.formation && src === 'blow' && !splash && by.side !== to.side && !UNITS[by.def]?.shot) dmg = Math.max(1, Math.round(dmg * formationMelee(b, to)));
  if (b.formation && (splash || (src === 'skill' && by.side !== to.side))) dmg = Math.max(1, Math.round(dmg * formationSplash(b, to, !splash)));
  // (a heavy blow on a frozen fighter shatters the ice: the extra lands after the blow, STATUS-FX)
  const shatter = shatterOf(b, by, to, dmg, heavy, src);
  if (to.shield) {
    if (to.shield.until <= b.t) to.shield = undefined;
    else {
      const sh = to.shield;
      const soaked = Math.min(dmg, sh.hp);
      sh.hp -= soaked;
      dmg -= soaked;
      if (sh.hp <= 0) {
        to.shield = undefined;
        // (KING-FIRST 9: Shatter Guard: a shield that breaks bursts)
        if (sh.burst && passiveHooks.broke) passiveHooks.broke(b, to, sh.burst, out);
      }
      if (dmg <= 0) return false;
    }
  }
  // (KING-FIRST 9: Shared Shield: a pool the 3x3's heroes draw on)
  if (to.pv?.pool !== undefined && passiveHooks.pool) {
    dmg = passiveHooks.pool(b, to, dmg);
    if (dmg <= 0) return false;
  }
  // Terrain uses the victim as its source; it earns no combat contribution (SIM-001).
  const credit = by !== to;
  const landed = Math.min(dmg, to.hp);
  if (credit) by.dealt = (by.dealt ?? 0) + landed;
  if (credit && by.kx?.lifestealUntil && by.kx.lifestealUntil > b.t && landed > 0) {
    mendUnit(by, Math.max(1, Math.round(landed * 0.3)), out, by);
  }
  // (the ultimate's meter fills from the fight: what a hero deals, its summons' share counting for it, and what it takes)
  if (by !== to) {
    if (by.side !== to.side) ultOnDamage(by.owner !== undefined ? creditOf(b, by) : by, landed, false);
    ultOnDamage(to, landed, true);
  }
  // (DEPTH-BUILD: a sworn partner's guard takes a share of a blow that would fell it, once a wave)
  if (b.bonds && to.side === 'hero' && to.bondGuard !== undefined && to.bondGuard < 1 && by !== to) dmg = Math.max(1, Math.round(dmg * to.bondGuard));
  if (b.bonds && to.side === 'hero' && dmg >= to.hp) dmg = bondCover(b, to, dmg);
  // (KING-FIRST: Unbroken holds a hero at 1 health)
  if (to.undyingUntil !== undefined && to.undyingUntil > b.t && dmg >= to.hp) dmg = Math.max(0, to.hp - 1);
  if (b.fall) dmg = fallHurt(b, by, to, dmg);
  mythicWound(to, Math.min(to.hp, dmg));
  to.hp = Math.max(0, to.hp - dmg);
  to.hurtAt = b.t;
  if (b.spells.pv && passiveHooks.landed && by !== to) passiveHooks.landed(b, by, to, dmg, out);
  let killed = to.hp <= 0;
  // (RELICS-3: the Mane-Gold Thread rescues the first hero to fall low)
  if (!killed && to.side === 'hero' && b.relics?.hooks?.rescue) relicHurt(b, to, out);

  // Guardian trait milestone (three Guardians): an emergency Aegis shield the first time a hero drops below 30% health
  if (b.traits?.guardianShield && to.side === 'hero' && !to.guardianShieldUsed && to.hp < to.maxHp * 0.3 && !killed) {
    to.guardianShieldUsed = true;
    to.shield = { hp: Math.round(to.maxHp * 0.15), until: b.t + 5000 };
    out.push({ kind: 'heal', to: to.id, amount: 0 });
  }

  // Trickster trait milestone (three Tricksters): a blow that leaves a Trickster under 25% health (not a fatal one) leaves a decoy log
  // where it stood while it slips to the safest tile beside it (once a fight; no healing, so it is a dodge, not a second life)
  if (b.traits?.tricksterLog && traitsOf(to.def).includes('trickster') && !to.tricksterLogUsed && !killed && to.hp < to.maxHp * 0.25) {
    to.tricksterLogUsed = true;
    const oldU = to.u;
    const oldV = to.v;
    const adjacent = [
      { u: oldU + 1, v: oldV },
      { u: oldU - 1, v: oldV },
      { u: oldU, v: oldV + 1 },
      { u: oldU, v: oldV - 1 },
      { u: oldU + 1, v: oldV + 1 },
      { u: oldU - 1, v: oldV - 1 },
      { u: oldU + 1, v: oldV - 1 },
      { u: oldU - 1, v: oldV + 1 },
    ].filter((at) => {
      const t = tileAt(b.board, at.u, at.v);
      return t && standable(t) && !unitAt(b, at.u, at.v);
    });

    if (adjacent.length > 0) {
      const foes = b.units.filter((u) => u.alive && u.side !== to.side);
      const best = adjacent.sort((a, bPos) => {
        const distA = foes.length ? Math.min(...foes.map((f) => apart(a, f))) : 0;
        const distB = foes.length ? Math.min(...foes.map((f) => apart(bPos, f))) : 0;
        return distB - distA || a.v - bPos.v || a.u - bPos.u;
      })[0];

      to.u = best.u;
      to.v = best.v;
      to.step = undefined;

      const decoy = addUnit(b, 'decoy', oldU, oldV);
      decoy.hp = decoy.maxHp = Math.max(1, Math.round(to.maxHp * 0.3));
      decoy.expires = b.t + 3000;
      decoy.owner = to.id;

      for (const f of foes.filter((x) => apart({ u: oldU, v: oldV }, x) <= 2)) {
        f.taunt = { to: decoy.id, until: b.t + 2000 };
      }

      out.push({ kind: 'decoyLog', by: to.id, from: { u: oldU, v: oldV }, to: { u: to.u, v: to.v } });
      out.push({ kind: 'blink', by: to.id, from: { u: oldU, v: oldV }, to: { u: to.u, v: to.v } });
    }
  }

  // Vampire trait milestone (the Swarm, three Vampires; five before the perks): a blow that leaves a Vampire under 30% health (not a fatal one) bursts it into a swarm of bats:
  // it comes together on the free tile within 2 farthest from the foes (once a wave; no stream is drawn). The old bonus,
  // perks off, also mended 15% of its health
  if (b.traits?.vampireSwarm && traitsOf(to.def).includes('vampire') && !to.vampireSwarmUsed && !killed && to.hp < to.maxHp * 0.3) {
    to.vampireSwarmUsed = true;
    if (!perkAt(b, 'vampire', 1)) mendUnit(to, Math.round(to.maxHp * 0.15), out, to);
    const from = { u: to.u, v: to.v };
    const foes = b.units.filter((u) => u.alive && u.side !== to.side);
    const far = (at: { u: number; v: number }) => (foes.length ? Math.min(...foes.map((f) => apart(at, f))) : 0);
    const spots: { u: number; v: number }[] = [];
    for (let dv = -2; dv <= 2; dv++)
      for (let du = -2; du <= 2; du++) {
        const at = { u: from.u + du, v: from.v + dv };
        if ((du || dv) && apart(from, at) <= 2 && standable(tileAt(b.board, at.u, at.v)) && !unitAt(b, at.u, at.v)) spots.push(at);
      }
    const best = spots.sort((x, y) => far(y) - far(x) || x.v - y.v || x.u - y.u)[0];
    if (best && far(best) > far(from)) {
      to.u = best.u;
      to.v = best.v;
      to.step = undefined;
      out.push({ kind: 'blink', by: to.id, from, to: { ...best } });
    }
  }
  // (a kit holds it up: Blood Fury, a guardian angel)
  // (KING-FIRST 9: Phoenix Bond holds a hero up)
  if (killed && b.spells.pv && passiveHooks.spare?.(b, to, out)) killed = false;
  if (killed && mythicSpare(b, to)) killed = false;
  if (killed && to.kx && kitSpare(b, to, out)) killed = false;
  // (a phoenix feather: the first hero to fall rises at a third of its health, RELICS-2)
  if (killed && to.side === 'hero' && b.relics?.revive && !b.revived) {
    b.revived = true;
    killed = false;
    to.hp = Math.max(1, Math.round(to.maxHp / 3));
    out.push({ kind: 'heal', to: to.id, amount: to.hp });
    relicRose(b, to, out);
  }
  // (a rising feather: the wearer comes back once a fight)
  if (killed && to.eq && fxRevive(to, out)) killed = false;
  // (a deathless pirate: the same, from its own passive)
  if (killed && undying(to, out)) killed = false;
  // (a nemesis that is a Survivor stands again once a fight)
  if (killed && to.nem && nemSpare(to, out)) killed = false;
  // (TRAIT-PERKS: Death's Door, the Death Poem, the Resurrection)
  if (killed && b.perk && perkSpare(b, to, out)) killed = false;
  // (KEPT-RELICS: the Phoenix Feather, Karnok's Hourglass, the Phylactery's shade)
  if (killed && b.kr && to.side === 'hero' && keptSpare(b, to, out)) killed = false;
  if (!killed && to.eq) fxHurt(b, to, out);
  if (killed) {
    if (b.bonds && to.side === 'hero') bondFall(b, to);
    if (b.spells.pv && passiveHooks.fell) passiveHooks.fell(b, by, to, out);
    if (credit) {
      by.kills = (by.kills ?? 0) + 1;
      by.slain = (by.slain ?? 0) + killXp(to);
    }
    to.alive = false;
    to.diedAt = b.t;
    to.step = undefined;
    to.swing = undefined;
    if (to.nem?.avengers) endAvengers(b, to);
    // (RELICS-2: the run's tally, the Harness's haste and the Warden's Medal)
    relicFall(b, to, out, credit ? by : undefined);
    if (b.kr) keptFell(b, to, out, credit ? by : undefined);
    // (a hero's shape ends as it falls, so a hero raised again rises in its own: SUMMON-TIMERS)
    if (realHero(to) && shapesOf(to, b.t).length) endShapes(to);
  }
  // (a blow struck from higher ground than its target's is tagged, for the page to mark)
  const high = src === 'blow' && !splash && tileOf(b, by).h > tileOf(b, to).h;
  out.push({ kind: 'hit', by: by.id, to: to.id, dmg, heavy, splash, killed, src, ...(high ? { high } : {}), ...(match ? { match } : {}) });
  if (shatter && to.alive) {
    out.push({ kind: 'shatter', to: to.id });
    tagged(out, 'shatter', () => hurt(b, by, to, shatter, true, true, out, 'skill'));
  }
  if (killed && credit) {
    onKill(b, by, out);
    fxKill(b, by, to, out);
    kitDeath(b, to, by, out);
  }
  // (TRAIT-PERKS: what a blow that reached health wakes, and what a fall does)
  if (b.perk && landed > 0) perkStruck(b, by, to, landed, src, splash, out);
  if (killed && b.perk) perkDeath(b, by, to, credit, out);
  // (a blow beside a powder barrel sets it off)
  // (LIVING-FIELDS: and tips a brazier over)
  if (b.braziers && src !== 'dot') for (const i of b.braziers.filter((i) => Math.max(Math.abs((i % b.board.w) - to.u), Math.abs(Math.floor(i / b.board.w) - to.v)) <= 1)) tipBrazier(b, i, out);
  if (b.barrels && src !== 'dot') for (const i of b.barrels.filter((i) => Math.max(Math.abs((i % b.board.w) - to.u), Math.abs(Math.floor(i / b.board.w) - to.v)) <= 1)) blast(b, i, out);
  return true;
}

/** A powder barrel goes off: it is gone, whoever is within a tile of it loses `BARREL_BLAST` of their hp, and a barrel beside it goes too. */
export function blast(b: Battle, i: number, out: BattleEvent[]): void {
  const at = b.barrels?.indexOf(i) ?? -1;
  if (at < 0) return;
  b.barrels!.splice(at, 1);
  const w = b.board.w;
  const u = i % w;
  const v = Math.floor(i / w);
  delete b.board.tiles[i].barrel;
  out.push({ kind: 'boom', u, v });
  for (const x of b.units) if (x.alive && Math.max(Math.abs(x.u - u), Math.abs(x.v - v)) <= 1) hurt(b, x, x, Math.max(1, Math.round(x.maxHp * BARREL_BLAST)), false, true, out, 'dot');
  for (const j of [...(b.barrels ?? [])]) if (Math.max(Math.abs((j % w) - u), Math.abs(Math.floor(j / w) - v)) <= 1) blast(b, j, out);
}

/** Once a second: a shrine mends whoever stands on it, lava burns whoever stands in it (a flier above passes unharmed). */
function groundTick(b: Battle, out: BattleEvent[]): void {
  for (const x of b.units) {
    if (!x.alive) continue;
    const g = tileOf(b, x).ground;
    groundSecond(b, x);
    if (!x.alive) continue;
    if (g === 'shrine') mendUnit(x, x.maxHp * SHRINE_HEAL, out);
    else if (g === 'lava' && !defOf(x).flies) hurt(b, x, x, Math.max(1, Math.round(x.maxHp * LAVA_STAND)), false, false, out, 'dot');
    else if (g === 'coals' && !defOf(x).flies) hurt(b, x, x, Math.max(1, Math.round(x.maxHp * COALS_STAND)), false, false, out, 'dot');
  }
}

/** What a level of height over the foe is worth to a fighter, in steps of walking: a shooter's blows and reach both grow with it. */
const PERCH_SHOOTER = 1.6;
const PERCH_MELEE = 1.2;
/** The most extra walking a fighter does, past the nearest tile it could strike from, for the sake of better footing. */
const PERCH_DETOUR = 4;
/** The walks open to a fighter: its own, and for a winged one set down over ground nobody stands on (lava, the rocks and trees beside the
 *  road) with no step to take from there, those of its wings, back in. FIX-LATE-GAME: a demon is spared lava and falls (`flies`) but walks
 *  with an ordinary jump, so a knock-back (`toolkit/move.ts`) could leave it out there, where no blade could reach it: the fight stood
 *  still to the end of its time, ten minutes, and was lost with the party in good health. */
function walksOf(b: Battle, me: Unit, blocked: ReadonlySet<number>): Walk {
  const def = defOf(me);
  // (no step at all, were every other fighter away: one hemmed in for a moment waits, as ever)
  const stuck = !!def.flies && def.jump < FLY_JUMP && !standable(tileOf(b, me)) && !walkFrom(b.board, me, def.jump, new Set(), me.side).cost.some((c) => c > 0 && c < Infinity);
  return walkFrom(b.board, me, stuck ? FLY_JUMP : def.jump, blocked, me.side);
}

/** The most further a fighter walks (cost) to strike the foe nearest it as the crow flies, past the foe it could strike soonest
 *  (BATTLE-FEEL, docs/notes/battle-feel.md): a foe further than that by walking is passed over for one nearer by walking. */
export const FAR_WALK = 4;
/** What a shooter adds to a tile's cost for each brute that could reach it in two steps. */
const MENACE_COST = 0.6;
/** The most a hurt fighter walks (cost) to reach a shrine. */
const SHRINE_RUN = 5;
/** The most a fighter walks (cost) to step up to higher ground when it could already strike. */
const PERCH_HOP = 3;

/** What standing at height `h` is worth against a foe at `hf`, in steps of walking (the blow's bonus is felt to three levels either way). */
const perchValue = (def: UnitDef, h: number, hf: number): number => (def.shot ? PERCH_SHOOTER : PERCH_MELEE) * Math.max(-3, Math.min(3, h - hf));

/** The tile a fighter that could already strike `target` first steps to, to strike from higher ground: one a step or two
 *  away that stands over where it is and still holds the target (a fighter never goes down, so it comes to rest). The tile's
 *  index, or -1 to stay and strike. */
/** What the ground under a tile is worth to a fighter standing on it, in steps of walking (below zero is good): lava burns a walker, tall growth hides a shooter, a shrine mends a hurt fighter, ice may slide it off. */
/** LIVING-FIELDS: the same for a trap or a strike's tile (`fieldTraps.ts`); nothing for a tile with neither. */
const trapOf = (def: UnitDef, t: Tile): number => (t.trap || t.risk ? trapScore(!!def.flies, !!def.shot, t) : 0);
function groundScore(def: UnitDef, wound: number, g: Tile['ground']): number {
  if (g === 'lava') return def.flies ? 0 : 3;
  if (g === 'coals') return def.flies ? 0 : 2;
  if (g === 'tall') return def.shot ? -0.6 : -0.2;
  if (g === 'shrine') return wound > 0.4 ? -2 : -0.3;
  if (g === 'ice') return def.flies ? 0 : 0.3;
  return 0;
}

function perchFor(b: Battle, me: Unit, def: UnitDef, target: Unit): number {
  const board = b.board;
  const here = tileOf(b, me).h;
  // (a quick look first: nothing higher within two steps, nothing to do)
  let higher = false;
  for (let dv = -2; dv <= 2 && !higher; dv++)
    for (let du = -2; du <= 2; du++) {
      if (Math.abs(du) + Math.abs(dv) > 2) continue;
      const t = tileAt(board, me.u + du, me.v + dv);
      if (t && standable(t) && t.h > here) higher = true;
    }
  if (!higher) return -1;
  const blocked = new Set<number>();
  for (const x of b.units) if (x.alive && x !== me) blocked.add(x.v * board.w + x.u);
  if (b.duel) fenceRing(b, blocked);
  const walk = walkFrom(board, me, def.jump, blocked, me.side);
  const ht = tileOf(b, target).h;
  const wound = 1 - me.hp / me.maxHp;
  const now = perchValue(def, here, ht) + groundScore(def, wound, tileOf(b, me).ground) + trapOf(def, tileOf(b, me));
  let goal = -1;
  let best = 0;
  for (let i = 0; i < walk.cost.length; i++) {
    const cost = walk.cost[i];
    if (cost === 0 || cost > PERCH_HOP || board.tiles[i].h <= here) continue;
    const gain = perchValue(def, board.tiles[i].h, ht) + groundScore(def, wound, board.tiles[i].ground) + trapOf(def, board.tiles[i]) - now - cost;
    if (gain <= best || !canStrike(board, def, { u: i % board.w, v: Math.floor(i / board.w) }, target)) continue;
    best = gain;
    goal = i;
  }
  return goal >= 0 ? firstStep(walk, goal)! : -1;
}

// ---- STATS batch 6: the AI reads the scores (the design's section 7, "How the AI uses the scores"). Fixed orders over the fight's state, ties
// broken by tile; no new randomness. Heroes only: the foes' families are evened until the joint rebalance. ----

/** The DEX modifier a hero needs to flank (melee) or kite (a shooter). */
export const QUICK_DEX = 3;
/** What a tile at a foe's back, or its side, is worth to a flanking hero, in steps of walking (the blow's x1.5 and x1.25): enough to go round a
 *  foe that faces it (its side is two steps further than its front, its back four). */
export const FLANK_BACK = 4.5;
export const FLANK_SIDE = 2.5;
/** A quick shooter steps back from a brute (a quick blade round a foe) at most this often. */
export const KITE_MS = 3000;
/** The most a quick blade walks (cost) to step round a foe it could already strike. */
export const FLANK_HOP = 2;

/** Whether a fighter is a hero quick enough to flank or kite (DEX +3 or more). */
const quickHero = (me: Unit): boolean => me.side === 'hero' && (heroDerived(me)?.mods.dex ?? -9) >= QUICK_DEX;
/** What striking `f` from `at` is worth for its angle: its back, its side, or nothing (its front). */
export function flankValue(at: At, f: Unit): number {
  const way = wayTo(at, f);
  return way === f.facing ? FLANK_BACK : (way + 2) % 4 === f.facing ? 0 : FLANK_SIDE;
}

/** A quick melee hero's step round (flanking), when it could already strike `target` from its front: a free tile a step or two away at the
 *  target's side or back that still holds it, while the target is busy with someone else (one fighting it turns to face it anyway); at most
 *  once in `KITE_MS`. The first step's index, or -1 to stand and strike. */
export function flankStep(b: Battle, me: Unit, def: UnitDef, target: Unit, styled = false): number {
  if (def.shot || !(styled || (REST.flank && quickHero(me)))) return -1;
  if (flankValue(me, target) > 0 || target.swing?.to === me.id) return -1;
  if (me.flankAt !== undefined && b.t - me.flankAt < KITE_MS) return -1;
  const blocked = new Set<number>();
  for (const x of b.units) if (x.alive && x !== me) blocked.add(x.v * b.board.w + x.u);
  if (b.duel) fenceRing(b, blocked);
  const walk = walkFrom(b.board, me, def.jump, blocked, me.side);
  let goal = -1;
  let best = 0;
  for (let i = 0; i < walk.cost.length; i++) {
    const at = { u: i % b.board.w, v: Math.floor(i / b.board.w) };
    if (walk.cost[i] === 0 || walk.cost[i] > FLANK_HOP || blocked.has(i) || !canStrike(b.board, def, at, target)) continue;
    const g = b.board.tiles[i].ground;
    if (g === 'lava' || g === 'coals') continue;
    const gain = flankValue(at, target) - walk.cost[i];
    if (gain > best) {
      best = gain;
      goal = i;
    }
  }
  if (goal < 0) return -1;
  me.flankAt = b.t;
  return firstStep(walk, goal)!;
}

/** A quick shooter's step back (kiting): with a melee foe beside it striking it, a free tile a step away out of every such foe's reach, from which it can
 *  still shoot a foe; at most once in `KITE_MS`. The tile's index, or -1 to stand and shoot. */
export function kiteStep(b: Battle, me: Unit, def: UnitDef, foes: readonly Unit[], styled = false): number {
  if (!(styled || (REST.kite && quickHero(me)))) return -1;
  if (me.kiteAt !== undefined && b.t - me.kiteAt < KITE_MS) return -1;
  // (a brute beside it that is striking it: one busy with a friend is better left to that friend)
  const brutes = foes.filter((f) => !defOf(f).shot && apart(me, f) <= defOf(f).range && f.side !== me.side && f.swing?.to === me.id);
  if (!brutes.length) return -1;
  const blocked = new Set<number>();
  for (const x of b.units) if (x.alive && x !== me) blocked.add(x.v * b.board.w + x.u);
  if (b.duel) fenceRing(b, blocked);
  const walk = walkFrom(b.board, me, def.jump, blocked, me.side);
  let goal = -1;
  let best = -Infinity;
  for (let i = 0; i < walk.cost.length; i++) {
    const at = { u: i % b.board.w, v: Math.floor(i / b.board.w) };
    if (apart(me, at) !== 1 || walk.cost[i] === Infinity || walk.cost[i] === 0 || blocked.has(i)) continue;
    const g = b.board.tiles[i].ground;
    if (g === 'lava' || g === 'coals') continue;
    if (brutes.some((f) => apart(at, f) <= defOf(f).range)) continue;
    if (!foes.some((f) => canStrike(b.board, def, at, f))) continue;
    const room = Math.min(...brutes.map((f) => apart(at, f)));
    const score = room * 10 - walk.cost[i];
    if (score > best) {
      best = score;
      goal = i;
    }
  }
  if (goal >= 0) me.kiteAt = b.t;
  return goal;
}

function decide(b: Battle, me: Unit, rng: Rng, out: BattleEvent[]): void {
  // (DUCHESS-EIDOLON: the one who climbs walks, and never fights: `climb.ts`)
  if (b.climb && me.id === b.guard) return climbOn(b, me, out);
  // (the Nemesis War, phase 3: a nemesis under a fifth of its health may break off and run for its own back row, `nemFlees`)
  // (never in a duel: its timeout is the nemesis's escape, phase 4)
  if (me.nem && !b.duel && nemFlees(b, me)) return runOff(b, me, out);
  // (a feared fighter runs from the nearest foe and strikes nobody, STATUS-FX)
  if (isFeared(b, me)) return flee(b, me, out);
  // (BOSS-BIG: a boss's great attack is marked on the ground before it lands; a fighter standing in it steps out first, and walks round it)
  const danger = b.warnings ? dangerFor(b, me) : null;
  if (danger) {
    const off = dodgeStep(b, me, danger);
    if (off >= 0) return stepTo(b, me, off, out);
  }
  // (and a boss lets its own go when one is due, `bossAttacks.ts`)
  if (me.side === 'foe' && trySignature(b, me, out)) return;
  const def = strikeDef(b, me);
  me.step = undefined;
  let foes = b.units.filter((x) => x.alive && x.side !== me.side && !hidden(b, x));
  // (QUESTS-3, Q5: a foe the battle asks to be spared is not struck by the heroes' own mind: they go for the others)
  if (b.spared?.length && me.side === 'hero') {
    const rest = foes.filter((x) => !b.spared!.includes(x.id));
    if (rest.length) foes = rest;
  }
  // (the Nemesis War, phase 3: a nemesis running for the edge is let go; the heroes turn to the foes still fighting, while any are)
  if (me.side === 'hero' && foes.some((x) => x.nem?.fleeing !== undefined)) {
    const rest = foes.filter((x) => x.nem?.fleeing === undefined);
    if (rest.length) foes = rest;
  }
  // (a hero wearing a foe's guise is picked last: the foes go for any other first)
  if (b.kits && me.side !== 'hero' && foes.some((x) => x.kx?.guise)) {
    const plain = foes.filter((x) => !(x.kx?.guise && x.kx.guise.until > b.t));
    if (plain.length) foes = plain;
  }
  // a charmed fighter turns on its own side (if it has anyone left to turn on)
  if (me.charmUntil !== undefined && me.charmUntil > b.t) {
    const friends = b.units.filter((x) => x.alive && x !== me && x.side === me.side);
    if (friends.length) foes = friends;
  }
  if (!foes.length) return;
  // a taunted fighter goes for whoever drew it
  if (me.taunt) {
    const drawn = me.taunt.until > b.t ? foes.find((x) => x.id === me.taunt!.to) : undefined;
    if (drawn) foes = [drawn];
    else me.taunt = undefined;
  }
  me.cast = undefined;
  // (the party's tactic: a held hero saves its openers, and walks no further than the line, `tactics.ts`)
  const held = b.tactic ? heldBy(b, me) : false;
  castGate.held = held;
  const cast = tryCast(b, me, out);
  castGate.held = false;
  if (cast) return;
  // (FOE-STYLES: a foe's own way of moving and picking its prey, `foeStyles.ts`)
  const mv = moveOf(me);
  // strike the weakest foe in reach (first stepping up to higher ground a step or two away, if it holds the target too)
  let inReach = foes.filter((f) => canStrike(b.board, def, me, f) && !(f.air !== undefined && !def.shot && airborne(b, f))).sort((x, y) => x.hp - y.hp || apart(me, x) - apart(me, y) || x.id - y.id);
  // (a foe the Tyrant condemned is every hero's first target, when it can be reached)
  if (b.kits && me.side === 'hero') {
    const doomed = inReach.find((f) => f.kx?.condemned && f.kx.condemned.until > b.t);
    if (doomed) inReach.unshift(doomed);
  }
  // (a standard stands where it was planted, and an anchored Siege Bot does not walk)
  if (b.kits && !inReach.length && kitStill(b, me)) {
    me.busyUntil = b.t + WAIT_MS;
    return;
  }
  if (inReach.length) {
    if (mv) inReach = preyOrder(b, me, mv, inReach);
    if (me.nem) inReach = nemPrey(me, inReach);
    // (STATS batch 6: a quick shooter steps back from a brute beside it, when it can still shoot from there; FOE-STYLES: so does a kiting foe, a
    // spear too)
    const back = def.shot || mv === 'kite' ? kiteStep(b, me, def, foes, mv === 'kite') : -1;
    if (back >= 0) return stepTo(b, me, back, out);
    // (and a quick blade steps round to the side of a foe busy with someone else; a flanking foe too)
    const round = def.shot ? -1 : flankStep(b, me, def, inReach[0], mv === 'flank');
    if (round >= 0) return stepTo(b, me, round, out);
    const up = perchFor(b, me, def, inReach[0]);
    return up >= 0 ? stepTo(b, me, up, out) : swing(b, me, inReach[0], rng, out);
  }
  if (held) {
    const step = heldStep(b, me, def.jump);
    if (step >= 0) return stepTo(b, me, step, out);
    me.busyUntil = b.t + WAIT_MS;
    return;
  }
  // else walk toward the nearest foe it can get a blow at
  const blocked = new Set<number>();
  for (const x of b.units) if (x.alive && x !== me) blocked.add(x.v * b.board.w + x.u);
  // (round a boss's marked ground, BOSS-BIG)
  if (danger) for (const i of danger) blocked.add(i);
  // (a duel's two keep to its ring, phase 4)
  if (b.duel) fenceRing(b, blocked);
  const walk = walksOf(b, me, blocked);
  const wound = 1 - me.hp / me.maxHp;
  // a badly hurt fighter with nobody to strike makes for a shrine close by
  if (wound > 0.4 && b.groundFx) {
    let shrine = -1;
    for (let i = 0; i < walk.cost.length; i++) if (b.board.tiles[i].ground === 'shrine' && walk.cost[i] > 0 && walk.cost[i] <= SHRINE_RUN && (shrine < 0 || walk.cost[i] < walk.cost[shrine])) shrine = i;
    if (shrine >= 0) return stepTo(b, me, firstStep(walk, shrine)!, out);
  }
  let byDistance = walkOrder(b, me, mv, [...foes].sort((x, y) => apart(me, x) - apart(me, y) || x.id - y.id));
  // (a Vengeful nemesis closes on its hero first while that hero is within six tiles, phase 3)
  if (me.nem?.veng) byDistance = nemHunt(me, byDistance);
  const menace = def.shot ? foes.filter((x) => !defOf(x).shot && defOf(x).range <= 2) : [];
  // (STATS batch 6: a quick melee hero, DEX +3 or more, goes round to a foe's side or back)
  const flank = !def.shot && ((REST.flank && quickHero(me)) || mv === 'flank');
  // (each foe's tiles to strike it from, and the nearest of them by walking)
  const reach = byDistance.map((f) => {
    const spots: number[] = [];
    let nearest = Infinity;
    for (let i = 0; i < walk.cost.length; i++) {
      if (walk.cost[i] === Infinity || walk.cost[i] === 0 || !canStrike(b.board, def, { u: i % b.board.w, v: Math.floor(i / b.board.w) }, f)) continue;
      spots.push(i);
      nearest = Math.min(nearest, walk.cost[i]);
    }
    return { spots, nearest };
  });
  // (BATTLE-FEEL: a foe that is near as the crow flies but a long walk round is passed over for one that can be struck sooner, `FAR_WALK`;
  // it was the nearest by air that had any free tile at all, and as friends filled and freed its tiles a fighter paced back and forth.
  // Melee heroes only: a shooter has tiles enough to choose from, and the foes keep their minds, as with `unjam` (on the foes too it cost the
  // heroes two points of the sweep, and on the shooters it left the Gorgon behind, docs/notes/battle-feel.md).)
  const soonest = me.side !== 'hero' || def.shot || !FEEL.on || !FEEL.walk ? Infinity : Math.min(...reach.map((r) => r.nearest));
  for (let k = 0; k < byDistance.length; k++) {
    const f = byDistance[k];
    const hf = tileOf(b, f).h;
    // (the way costs steps; high ground over the foe takes off the cost of getting there, a shooter's tile under a brute's club adds to it)
    const { spots, nearest } = reach[k];
    if (nearest > soonest + FAR_WALK) continue;
    let goal = -1;
    let best = Infinity;
    for (const i of spots) {
      if (walk.cost[i] > nearest + PERCH_DETOUR) continue;
      let score = walk.cost[i] - perchValue(def, b.board.tiles[i].h, hf) + groundScore(def, wound, b.board.tiles[i].ground) + trapOf(def, b.board.tiles[i]);
      for (const m of menace) if (apart({ u: i % b.board.w, v: Math.floor(i / b.board.w) }, m) <= 2) score += MENACE_COST;
      if (flank) score -= flankValue({ u: i % b.board.w, v: Math.floor(i / b.board.w) }, f);
      if (score < best) {
        best = score;
        goal = i;
      }
    }
    if (goal >= 0) return stepTo(b, me, firstStep(walk, goal)!, out);
  }
  // nobody can be got at from here: close in on the nearest anyway, round the others if the way is free
  const near = byDistance[0];
  const open = walksOf(b, me, new Set());
  const next = firstStep(open, near.v * b.board.w + near.u);
  if (next !== null && !blocked.has(next)) return stepTo(b, me, next, out);
  // (BATTLE-FEEL round 2: a melee hero with a still shooter or caster of its own in the way, in a gap in a wall say, changes places with it)
  if (next !== null && unjam(b, me, def, unitAt(b, next % b.board.w, Math.floor(next / b.board.w)), out)) return;
  me.busyUntil = b.t + WAIT_MS;
}

/** BATTLE-FEEL round 2: how long a friend must have stood (ms) before a blocked melee hero changes places with it, and how long before either
 *  changes places that way again. */
export const STILL_MS = 1000;
export const UNJAM_MS = 4000;

/** A melee hero that can get at no foe, its way blocked by a friend that strikes from afar (a shooter or a caster) and has stood still for
 *  `STILL_MS`, changes places with that friend (the toolkit's `swap`), at most once in `UNJAM_MS` for either. Not in a duel, and never onto lava or coals. True when it did. */
export function unjam(b: Battle, me: Unit, def: UnitDef, f: Unit | undefined, out: BattleEvent[]): boolean {
  if (!FEEL.on || !FEEL.swap || !f || f.side !== me.side || me.side !== 'hero' || def.shot || b.duel) return false;
  if (!strikeDef(b, f).shot || f.busyUntil > b.t + WAIT_MS || (b.kits && kitStill(b, f))) return false;
  if (b.t - (f.movedAt ?? 0) < STILL_MS) return false;
  if ((me.swapAt !== undefined && b.t - me.swapAt < UNJAM_MS) || (f.swapAt !== undefined && b.t - f.swapAt < UNJAM_MS)) return false;
  const hot = (g: Tile['ground']) => g === 'lava' || g === 'coals';
  if (hot(tileOf(b, me).ground) || hot(tileOf(b, f).ground)) return false;
  if (canStep(tileOf(b, me), tileOf(b, f), def.jump, me.side) === null || canStep(tileOf(b, f), tileOf(b, me), defOf(f).jump, f.side) === null) return false;
  if (!swapPlaces(b, me, f, out)) return false;
  me.swapAt = f.swapAt = b.t;
  me.movedAt = f.movedAt = b.t;
  me.facing = wayTo(f, me);
  me.busyUntil = b.t + def.moveMs;
  return true;
}

/** FIX-PAID: the share of a hero's quicker blows that it collected: its worn runes' attack speed (`EquipStats.runeQuick`, the Loupe's
 *  share in it) and the run's Boons' (their team speed, and the Huntmaster's Harness while it lasts). 1 for a hero with none and for
 *  every foe (what a hero calls up shares the Boons' speed, as it always did). Read by `swing` (`BLOW_EVEN`). */
export function paidQuick(b: Battle, me: Unit): number {
  if (me.side !== 'hero') return 1;
  const all = 1 + (me.eq?.atkSpeed ?? 0);
  const rune = me.eq?.runeQuick ? all / (all - me.eq.runeQuick) : 1;
  return rune * (b.relics?.team?.speed ?? 1) * relicSpeed(b, me);
}

export function swing(b: Battle, me: Unit, to: Unit, rng: Rng, out: BattleEvent[]): void {
  const def = me.kx ? kitDef(b, me, defOf(me)) : defOf(me);
  const way = wayTo(me, to);
  me.facing = way;
  const hMe = tileOf(b, me).h;
  const hTo = tileOf(b, to).h;
  // (a formation's ends and its square weigh where a blow comes from, `formations.ts`)
  const mult = blowMult(hMe, hTo, way, b.formation ? formationFacing(b, me, to, way) : to.facing);
  // (STATS batch 4: a d20 + to hit against the target's Armour Class, with its cover; a natural 20 crits, a hit may crit from DEX and the
  // kit, a glance lands for half, and `BLOW_SCALE` puts the average blow back where it was)
  const c = critOf(b, me);
  const r = rollBlow(b, me, to, hMe, hTo, tileOf(b, to).ground === 'tall', c.chance, c.mult);
  // (TRAIT-PERKS: Iaijutsu's first cut, a Shadow Step's sure crit)
  const crit = b.perk && r.res !== 'miss' ? perkCrit(b, me, r.crit, c.mult) : r.crit;
  // (FOE-STYLES: a charger's blow at the end of its run, a pack's bite with friends round the prey)
  const rush = chargeOf(me);
  if (rush > 1) out.push({ kind: 'style', by: me.id, what: 'Charge!' });
  const dmg = Math.max(1, Math.round(Math.max(1, atkOf(me) - Math.max(0, defenceOf(to) - pierceOf(me))) * mult * rush * gangOf(b, me, to) * crit * preyOf(me, to) * farOf(me, to) * finishOf(me, to) * relicBlow(b, me, to, crit, !!def.shot && hMe > hTo) * rng.range(0.9, 1.1) * BLOW_SCALE * blowFit(b, me, to) * (r.res === 'glance' ? GLANCE_SHARE : 1) * (b.formation && r.res !== 'miss' ? formationBlow(b, me) : 1) * (b.tactic?.edgeAt !== undefined && r.res !== 'miss' ? chargeBlow(b, me, to) : 1)));
  const quick = speedOf(b, me) * frenzyOf(b, me) * (1 + (me.eq?.atkSpeed ?? 0)) * (me.kx ? kitQuick(b, me) : 1) * blowStatsOf(b, me).quick;
  let atkMs = Math.round(def.atkMs / quick);
  // (the blow's own length, for its wind-up; what is owed below shortens only the wait after it)
  let whole = atkMs;
  // (FIX-PAID: as the Stable's steps in `stepTo`. With a rune's or a Boon's share, the blow is what it takes on the tick without them,
  //  less their share; what the tick still makes the hero wait over that is owed to its next blow, so over a fight it swings as much
  //  oftener as its cards say. Without them: as it always was)
  const paid = BLOW_EVEN.on ? paidQuick(b, me) : 1;
  if (paid !== 1) {
    const plain = Math.ceil(Math.round(def.atkMs / (quick / paid)) / TICK_MS) * TICK_MS;
    // (in whole ms, so no fraction drifts over a fight)
    whole = Math.max(1, Math.round(plain / paid));
    atkMs = Math.max(1, whole - (me.blowOwed ?? 0));
    me.blowOwed = Math.ceil(atkMs / TICK_MS) * TICK_MS - atkMs;
  }
  const windup = Math.min(def.shot ? 500 : 400, Math.round(whole * 0.4));
  me.swing = { at: b.t, ms: windup + 250, to: to.id };
  me.busyUntil = b.t + atkMs;
  b.pending.push({ at: b.t + windup, kind: def.shot ? 'release' : 'land', by: me.id, to: to.id, dmg, heavy: mult * crit * rush >= 1.4, crit: crit > 1, res: r.res, ...(r.turned ? { turned: true } : {}) });
  out.push({ kind: 'swing', by: me.id, to: to.id });
}

export function stepTo(b: Battle, me: Unit, i: number, out: BattleEvent[]): void {
  const def = defOf(me);
  let next = { u: i % b.board.w, v: Math.floor(i / b.board.w) };
  // (phase 4: no step leaves a duel's ring, whatever chose it)
  if (b.duel && inRing(b.duel, me) && !inRing(b.duel, next)) {
    me.busyUntil = b.t + WAIT_MS;
    return;
  }
  // (LIVING-FIELDS: a snare holds its feet: it waits where it is)
  if (me.rootUntil && rooted(b, me)) {
    me.busyUntil = b.t + WAIT_MS;
    return;
  }
  const from = tileOf(b, me);
  let to = tileOf(b, next);
  // (a sure-footed fighter climbs at no extra cost)
  let cost = def.flies ? 1 : 1 + (sureFooted(me) ? 0 : Math.max(0, to.h - from.h) * CLIMB_COST) + (to.ground && !(b.perk && perkFoot(b, me, to.ground)) ? GROUND_COST[to.ground] : 0) + (to.trap && !(b.perk && perkFoot(b, me, 'snare')) ? TRAP_SLOW[to.trap] ?? 0 : 0);
  // (ice: a walker who steps onto it may slide one tile on, if that tile is free and no higher, and not lava; a hash of the moment says, so no stream moves)
  if (to.ground === 'ice' && !def.flies && !b.duel && (mixSeed(b.seed, 0x1ce, b.t, me.id) >>> 0) / 4294967296 < ICE_SLIDE) {
    const on = { u: next.u + next.u - me.u, v: next.v + next.v - me.v };
    const t2 = tileAt(b.board, on.u, on.v);
    if (standable(t2) && !unitAt(b, on.u, on.v) && t2.h <= to.h && t2.ground !== 'lava') {
      next = on;
      to = t2;
      cost += 0.5;
    }
  }
  // (a lancer riding straight builds momentum: a tenth more on his next blow for each tile, to five)
  if (me.kx && me.def === 'lancer' && (me.level ?? 1) >= 10) {
    const way = wayTo(me, next);
    me.kx.momentum = me.kx.lastWay === way ? Math.min(5, (me.kx.momentum ?? 0) + 1) : 1;
    me.kx.lastWay = way;
  }
  // (everything that quickens the step but the castle's Stable)
  const quick = speedOf(b, me) * (me.kx ? kitQuick(b, me, true) : 1) * (1 + (me.eq?.moveSpeed ?? 0)) * (b.twist?.chill ?? 1) * (b.formation ? formationMove(b, me) : 1) * (b.tactic?.edgeAt !== undefined ? chargeMove(b, me) : 1) * (me.nem ? nemMove(me) : 1) * (me.pv?.march !== undefined && me.pv.march > b.t ? 2.5 : 1);
  const stable = me.side === 'hero' ? b.heroMove ?? 1 : 1;
  let ms = Math.round((def.moveMs * cost) / (quick * stable) * (b.walk ?? 1));
  // (FIX-PAID: a fighter acts on the tick, so a step a few ms shorter ended on the same tick and the Stable's first levels moved hardly
  //  anyone. With the Stable, the step is what it takes on the tick without it, less the Stable's share; what the tick still makes the
  //  hero wait over that is owed to its next step, so over a walk it is as much faster as the Stable says. No Stable: as it always was)
  if (MOVE_EVEN.on && me.side === 'hero' && quick * stable > 1) {
    // (FIX-PAID 2: every quickening counted whole, the Stable's among them; with the Stable alone this is the rule below, to the ms)
    const plain = Math.ceil(Math.round(def.moveMs * cost * (b.walk ?? 1)) / TICK_MS) * TICK_MS;
    ms = Math.max(1, Math.round(plain / (quick * stable)) - (me.stepOwed ?? 0));
    me.stepOwed = Math.ceil(ms / TICK_MS) * TICK_MS - ms;
  } else if (stable !== 1 && STABLE_EVEN.on) {
    const plain = Math.ceil(Math.round((def.moveMs * cost) / quick * (b.walk ?? 1)) / TICK_MS) * TICK_MS;
    // (in whole ms, so no fraction drifts over a walk)
    ms = Math.max(1, Math.round(plain / stable) - (me.stepOwed ?? 0));
    me.stepOwed = Math.ceil(ms / TICK_MS) * TICK_MS - ms;
  }
  me.step = { u: me.u, v: me.v, h: from.h, at: b.t, ms };
  me.facing = wayTo(me, next);
  me.u = next.u;
  me.v = next.v;
  me.busyUntil = b.t + ms;
  me.movedAt = b.t;
  noteStep(me);
  // lava and hot coals burn whoever ends a step on them (fliers pass over)
  // (with the ailments on, lava's sear is half what it was and it sets the walker burning, `groundStep`)
  if (to.ground === 'lava' && !def.flies) hurt(b, me, me, Math.max(1, Math.round(me.maxHp * LAVA_BURN * (AILMENT_SWITCH.on ? 0.5 : 1))), false, false, out, 'dot');
  else if (to.ground === 'coals' && !def.flies) hurt(b, me, me, Math.max(1, Math.round(me.maxHp * COALS_BURN)), false, false, out, 'dot');
  if (me.alive) groundStep(b, me);
  // (LIVING-FIELDS: a trap under the step springs; a totem's strength is held only while standing on it)
  if (me.alive && to.trap && !(b.perk && to.trap === 'snare' && perkFoot(b, me, 'snare'))) trapStep(b, me, out);
  if (me.totem || to.trap === 'totem') totemStep(b, me);
}

/** A feared fighter's step: a free tile next to it, further from the foes (none: it cowers where it is). */
function flee(b: Battle, me: Unit, out: BattleEvent[]): void {
  me.step = undefined;
  const blocked = new Set<number>();
  for (const x of b.units) if (x.alive && x !== me) blocked.add(x.v * b.board.w + x.u);
  if (b.duel) fenceRing(b, blocked);
  const walk = walksOf(b, me, blocked);
  const steps: { i: number; u: number; v: number }[] = [];
  for (let i = 0; i < walk.cost.length; i++) {
    const t = b.board.tiles[i];
    if (walk.cost[i] > 0 && walk.cost[i] <= 2 && !blocked.has(i) && t.ground !== 'lava' && t.ground !== 'coals') {
      const u = i % b.board.w;
      const v = Math.floor(i / b.board.w);
      if (Math.abs(u - me.u) + Math.abs(v - me.v) === 1) steps.push({ i, u, v });
    }
  }
  const i = fleeTile(b, me, steps);
  if (i >= 0) return stepTo(b, me, i, out);
  me.busyUntil = b.t + WAIT_MS;
}

/** A fleeing nemesis (phase 3, `nemFlees`): it walks for its own back row by the cheapest way round the others, and leaves the board when it
 *  gets there (or once it has run `FLEE.ms`), with the summons' own `fade`. It is not slain: the War reads it as escaped (`Unit.fled`). */
function runOff(b: Battle, me: Unit, out: BattleEvent[]): void {
  me.step = undefined;
  me.swing = undefined;
  const since = me.nem!.fleeing!;
  if (since === b.t) out.push({ kind: 'style', by: me.id, what: 'Flees!' });
  if (me.v <= 0 || b.t - since >= FLEE.ms) {
    me.alive = false;
    me.fled = true;
    me.diedAt = b.t;
    if (me.nem?.avengers) endAvengers(b, me);
    // (it left no body: nothing raises it or feeds on it)
    (me.kx ??= {}).spent = true;
    (b.spells.risen ??= []).push(me.id);
    out.push({ kind: 'fade', to: me.id });
    return;
  }
  const blocked = new Set<number>();
  for (const x of b.units) if (x.alive && x !== me) blocked.add(x.v * b.board.w + x.u);
  if (b.duel) fenceRing(b, blocked);
  const walk = walksOf(b, me, blocked);
  let goal = -1;
  // (row 0's tiles are the first `w` of the board)
  for (let i = 0; i < b.board.w; i++) {
    if (walk.cost[i] === Infinity || walk.cost[i] === 0 || blocked.has(i)) continue;
    if (goal < 0 || walk.cost[i] < walk.cost[goal]) goal = i;
  }
  const next = goal >= 0 ? firstStep(walk, goal) : null;
  if (next !== null && !blocked.has(next)) return stepTo(b, me, next, out);
  me.busyUntil = b.t + WAIT_MS;
}

/** Play a fight to its end (for tests and quick checks). */
export function playOut(b: Battle): Battle {
  while (b.phase === 'fight') stepBattle(b);
  return b;
}
