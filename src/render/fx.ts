// The fight's effects: arrows and fire flying, sparks where a blow lands, numbers popping off the struck, and the
// screen's shake (the rules for these are Chronos's battle/juiceRules.ts). Everything runs on the fight's own clock,
// so a faster fight is faster here too.

import { FLAIR_MS, FLAIR_SCALE, type MergeFlair } from '../mergeFlairRules';
import { loadMergeFlairArt, MERGE_FX, mergeFlairStrip } from './mergeFlairArt';
import { Container, Graphics, Sprite, Text, TextStyle, Texture, type TextStyleOptions } from 'pixi.js';
import { GroundPaint, GroundSet, patchRims, patchTile, reachOfWidth } from './groundMarks';
import { AREA_REACH, areaSkill, areaTiles, auraTiles, spellTiles, tilesWithin } from './fxPlace';
import { ALIVE, stripFrame, tileLook, tilePhase } from './fxAlive';
import { TERRAIN_URLS } from './terrainArt';
import { loadImage } from './loadImage';
import { sweepTexture, warmSweep } from './sweepTextures';
import { tileAt, type Board } from '../sim/board';
import { defOf, wayTo, type Battle, type BattleEvent, type Unit } from '../sim/battle';
import { isBoss } from '../sim/foes';
import { diagMark } from '../diag';
import { RELICS } from '../sim/relics';
import { isPainted, relicIcon } from './items';
/** The relics' icons as textures, kept once loaded (the 16x16 tiles are scaled up crisp with nearest-neighbour, the paintings smooth). */
const relicTextures = new Map<string, Promise<Texture>>();
const relicTexture = (src: string): Promise<Texture> => {
  let p = relicTextures.get(src);
  if (!p) {
    p = loadImage(src).then((img) => {
      const t = Texture.from(img);
      t.source.scaleMode = isPainted(src) ? 'linear' : 'nearest';
      return t;
    });
    relicTextures.set(src, p);
  }
  return p;
};
import { keyOfKit, ultKeyOf } from '../sim/abilities';
import { skillShown } from '../sim/heroKits';
import { abilityHeading } from './abilityLooks';
import { abilityFrames, loadAbilityArt } from './abilityArt';
import { SPELL_SIGNATURES } from './spellSignatures';
import { rankOf, SPELLS, type SpellId } from '../sim/spells';
import type { Shot } from '../sim/units';
import { settings, saverOn } from '../settings';
import { at, depth, facesRight, getFrame, FOOT, HH, TH, TW, type Frame } from './iso';
import { breathes, strokeLands, strokeLay } from './emitRules';
import { fadeTrauma, popScale, screenShakes, shakeBy, shakeOf, traumaFor } from './juiceRules';
import { BIG_FOE_HP, SPELL_GLOW, SPELL_WORD, type MagicKey } from './skillFx';
import type { UnitSprite } from './unitView';
import { Particles } from './particles';
import { loadVfxArt, VFX } from './vfxArt';
import { loadAuraArt } from './awakenAura';
import { loadStatusArt, statusFrames, STATUS_CELL } from './statusArt';
import { IMMUNE_COLOUR, SHATTER_COLOUR, STATUS_STYLES, statusKey, type AilmentKey } from './statusStyles';
import { ailmentChip } from './ailmentLayer';

/** An ailment's damage colour (none for a plain blow: it keeps the usual white, gold or red). */
const numberColour = (ail?: AilmentKey | 'shatter'): number | undefined => (ail === 'shatter' ? SHATTER_COLOUR : ail ? STATUS_STYLES[ail].number : undefined);
/** FX-ALIVE: a living patch's handle (`alivePatch`): its strength the caller sets as it lasts. */
interface AlivePatch {
  strength: number;
  readonly destroyed: boolean;
  destroy(): void;
}
import { loadPackArt, PACK } from './fxSheets';
import { boneBits, bossEntrance, deathBurst, impactBurst, play, setBoneArt, windUp } from './combatFx';
import { showDuoToast } from '../duoToast';
import { comboGather, comboStrike, promoteBurst, ringOut, toneColour, type Spot } from './spectacle';
import { comboById, COMBO_NAME } from '../sim/combos';
import { tierRing } from './signatures';
import { kitSignature } from './kitLooks';
import { isMythic } from '../sim/mythicRules';
import { loadProps, playSteps, setSignatureSprite, type Pt, type Scene } from './signatureFx';
import { arcStyle, bits, fallSlowMs, ultCastBeat, FLASH_MAX, FLASH_MS, GLOW, HealPool, SPELL_ELEMENT, numberShown, towards, WALL_DIM, ULT_TINT, deathKind, hitStopMs, impactElement, isBackstab, missileOf, nudgeOf, packKey, skillElement, SPELL_CAST, type Missile } from './fxRules';
import { HYMN_WORDS, PERK_LOOKS, perkClips, TRAIT_BEATS } from './perkFxRules';
import { particleBudget, slashOf } from './vfxRules';
import { placeLabel } from './labelRules';
import { HAZARD_LOOKS } from './hazardLooks';
import { TRAP_LOOKS } from './trapLooks';
import type { PackKey } from './fxRules';
import { loadShowArt, showArt, type ShowArt } from './showArt';
import { MOVE_LOOKS, PAINT, WALL_LOOKS, auraLook, type Look } from './toolkitLooks';
import { KING_SHEET, KING_WALL } from './kingArt';
import { lookOf } from '../sim/spellSounds';
import { AREA_PAINT, SNARE, type AreaPaint, AURA_ALPHA, AURA_ALPHA_OF, AURA_MOTES, DIRGE_TINT, HANG_MULT, MOVE_PAINT, RIPOSTE, SONG_REACH, SONG_SHEET, SPIKES_SHEET, TRAVEL_MS, type StandState } from './movePaints';
import { SLASH_HOP_MS, type WallKind } from '../sim/toolkit';
import { loadSpellArt, spellFrames } from './spellArt';
import { loadWiredStrips, wiredFrames } from './wiredStrips';
import { GROUND_FIRE, GUARDIAN, groundFireFrame, guardianFrame } from './wiredStripRules';
import { bfxFrames, bfxGlows, loadBlenderFx, warmBfx } from './blenderFxArt';
import { ENTRANCE } from '../bossEntranceRules';
import { hitSpark, mouthRun, MOUTH_RUN, streamSpot, lineLight, ULT_LINE, tailShare, blinkCut, swingClip, deathClip, GUN, shotClip, SHOT_ORB_SIZE, ARC_STRAND, strandLay, type HitKind, BFX_FADE_MS, BFX_FLY_MS, BFX_GLOW_ALPHA, BFX_GLOW_SCALE, BFX_SCALE, BFX_WALL_SPELL, ULT_BFX, ZONE_BFX, bfxAlpha, bfxCentre, BEAT_OWN, ultPlace, ultSpots, ultLinked, ultLinkClip, ULT_LASTS, lineRun, ULT_EXTRA, ULT_EXTRA_AT, touchDelay, ULT_LINK_MS, beatBfx, beatLine, BEAT_LINE, type BeatClip, ultBfx, type UltStageName, bfxBox, bfxBudget, bfxClip, bfxFrame, bfxLife, groundBfx, spellBfx, standPhase, type SpellPartName } from './blenderFxRules';
import { boostedScale, burstPart, epicEvent, KIT, ultScale, ULT_EPIC } from '../ultEpicRules';
import { hasUltimatePaint, paintedBeat, paintedUltimate } from './paintedUltimate';
import { paintBounds } from './ultimatePaintRules';
import { ultWeight } from '../ultStageRules';
import { royalBlink } from './illusionRules';
import { drainLinks, isCommand, royalFlight, STORM_LIFT } from './commandRules';
import { drainFlight, loadPaintedCommand, paintedCommand, spiritGuardians, stormCloud } from './paintedCommand';
import { galeLinks } from './elementRules';
import { paintedQuake, paintedGale } from './paintedElements';
import { paintedBlink, paintedMirage } from './paintedIllusions';
import { loadPaintedFields, paintedHazard, paintedWard, paintedWall, paintedRising, rayFlight, rayStar } from './paintedFields';
import { rayPaths, rayArrival, wallOffset, type RisingSpell } from './paintedFieldRules';
import { magicArc, magicFrames, magicHit, loadPaintedMagic } from './paintedMagic';
import { loadRoyalPaint, royalPiece, royalReady, royalRoll, royalWall, type RoyalPlace } from './royalPaint';
import { isRoyal, LEAD, lineAt, ROYAL_LOOKS, RUN_MS, type Royal } from './royalPaintRules';
import { chainStep, frostWave, MAGIC_SPELL, orbHit } from './paintedMagicRules';
import { coolingRock, criticalCut, fallingRock, loadBattlePaint, meteorBurst, skyRock } from './battlePaint';
/** How far round the Meteor Swarm's landing the show's dim lifts, in widths of its burst. */
const METEOR_LIGHT = 1.8;
import { SHOW, SHOWCASES } from '../ultShowRules';
import { spellAnchorY, spellPart, spellScale } from './spellLooks';
import { lazyStrips, loadPaintedArt, paintedStrip, paintSprite, paintHeld } from './cinematicArt';
import { flicker } from './cinematicRules';
import { coverAlpha, overFighter } from './overFighter';
import { TrialFx } from './trialFx';
import { TRIAL_CELLS } from './trialFxData';
import { boltCut, TRIAL_BURN, TRIAL_SCALE, TRIAL_TIME, trialBlow, trialBurst, trialFall, trialFrame, trialIce, trialLanding, trialMissile, type TrialClip } from './trialFxRules';
import { BODY_COVER } from './bodyCover';
import { overAlpha, PAINT_OVER, UNDER, rowsUnder, behindRow, rowCut, ROW_PAINT, ROW_CLIP, amongPicture, throughAlpha } from './onFighterRules';
import { BossFx } from './bossFx';
import type { Element, Family } from './fxRules';
import { hitLabel, MATCH_LABEL_MS } from '../armyWeaknessRules';

/** Shapes for the legacy named skill cues; their scale and release timing remain the skill's own. */
const MAGIC: Record<MagicKey, readonly [Element, Family]> = {
  bloodExplosion: ['blood', 'explosion'], darkCircle: ['dark', 'circle'], darkSlash: ['dark', 'slash'],
  earthBurst: ['earth', 'hit'], earthExplosion: ['earth', 'explosion'], earthShield: ['light', 'shield'], earthWave: ['earth', 'wave'],
  fireCircle: ['fire', 'circle'], fireExplosion: ['fire', 'explosion'], goldBurst: ['light', 'nova'],
  iceShield: ['ice', 'shield'], lightCircle: ['light', 'circle'], lightGather: ['forest', 'gather'],
  lightNova: ['light', 'nova'], lightningBurst: ['lightning', 'hit'], lightningStrike: ['lightning', 'strike'],
  moonSlash: ['wind', 'slash'], pinkHeart: ['light', 'gather'], whiteBurst: ['wind', 'hit'],
  windBurst: ['wind', 'hit'], windVortex: ['wind', 'vortex'], windWave: ['wind', 'wave'],
};

interface Strip {
  frames: Texture[];
}

let impact: Strip;
let fire: Strip;
let arrow: Texture;
let bone: Texture;
let magic: Record<MagicKey, Strip>;

export async function loadFx(): Promise<void> {
  await loadPaintedArt();
  impact = { frames: paintedStrip('light', 'hit') };
  fire = { frames: paintedStrip('fire', 'flame') };
  arrow = paintedStrip('wind', 'orb', 'arrow')[0];
  bone = paintedStrip('earth', 'orb', 'bone')[0];
  setBoneArt(bone);
  setSignatureSprite('arrow', arrow);
  const keys = Object.keys(MAGIC) as MagicKey[];
  // (FIX-SPEED: each strip made when first read, or in an idle moment: `lazyStrips`)
  magic = {} as Record<MagicKey, Strip>;
  lazyStrips(magic, Object.fromEntries(keys.map((k) => [k, () => ({ frames: k === 'pinkHeart' ? VFX.pinkHeart : paintedStrip(...MAGIC[k]) })])) as Record<MagicKey, () => Strip>);
  await loadVfxArt();
  await loadPackArt();
  await Promise.all([loadBattlePaint(), loadPaintedMagic(), loadPaintedFields(), loadPaintedCommand(), loadRoyalPaint(), loadProps(), loadAbilityArt(), loadAuraArt(), loadStatusArt()]);
  // (MERGE-FLAIR: the merge reactions' strips, behind the game: they are wanted only when a merge first happens)
  void loadMergeFlairArt();
  // (RPG-SPELLS: the painted spell effects load by URL behind the game; until they have, the placeholders show)
  void loadSpellArt();
  // (BLENDER-FX: the Blender-rendered effect sheets, behind the game too; until they have loaded the older looks play)
  void loadBlenderFx();
  // (ULT-SHOW: the showcases' painted poses and props, behind the game too)
  void loadShowArt();
  // (ART-WIRE-SMALL: the owner's ground fire and Ilyra's guardian, behind the game too)
  void loadWiredStrips();
  // (the hero kits' terrain: a rampart's ruined walls, a statue's stone, a keg's barrel; the pack's own props, as the board draws them)
  const tex = async (url: string) => Texture.from(await loadImage(url));
  kitArt = { walls: await Promise.all(TERRAIN_URLS.walls.map(tex)), barrel: await tex(TERRAIN_URLS.barrel) };
}

/** The healers' painted spells by skill key (`healerPaint`): where each plays and its part. */
const HEALER_PAINT: Record<string, { on: 'caster' | 'targets'; part: string }> = {
  Smite: { on: 'targets', part: 'guiding-bolt.impact' },
  Benediction: { on: 'caster', part: 'prayer.ground' },
  'Holy Light': { on: 'targets', part: 'cure-wounds.impact' },
  'Guardian Angel': { on: 'targets', part: 'death-ward.impact' },
  'Flask Toss': { on: 'targets', part: 'healing-draught.impact' },
  Resurrection: { on: 'caster', part: 'mass-resurrection.ground' },
};
/** Each healer's painted revive (the brief's session C sheets), by the healer's kind; the High Priestess's for anyone else. */
const REVIVE_SHEET: Record<string, string> = { cleric: 'revivify', priestess: 'resurrection', wanderer: 'elixir', druid: 'reincarnate' };

/** The props the hero kits' terrain is drawn with (`loadFx`). */
let kitArt: { walls: Texture[]; barrel: Texture } | null = null;
/** The words a kit's mark shows over the fighter it is on. */
const MARK_WORDS: Record<string, string> = {
  parry: 'Parry', smoke: 'Smoke', pinned: 'Pinned', charged: 'Charged', vow: "Martyr's Vow", hunter: 'Hunter', brute: 'Brute', dance: 'Dancing',
  stone: 'Stone', puppet: 'Puppet', siege: 'Anchored', angel: 'Warded', rewind: 'Rewound', prey: 'Prey', suppressed: 'Pinned down',
  dirge: 'Dirge', anthem: 'Anthem', bounty: 'Bounty', condemned: 'Bane',
  // (the Eidolons' riders on the heroes: Askel's warmth, Gorm's stone skin, Vaelkhar's drain)
  eidolonWarm: 'Kindled', eidolonSkin: 'Stone skin', eidolonDrain: 'Life drain',
};

const MARK_ON_FOE = 0xffb070, MARK_ON_HERO = 0xa8e0ff, MARK_SIZE = 12;
/** FIX-SPEED 3: the styles the fight writes in, one of each kept. The renderer draws a text once for every text alike in words and in style, but by
 *  the style itself, not what it says: with a new one for every number and word, each was drawn afresh and left its name in the renderer's list
 *  for good. Never changed once made. */
const styles = new Map<string, TextStyle>();
function styleOf(o: TextStyleOptions & { fontFamily: string; fontWeight: 'normal' | 'bold'; fontSize: number; fill: number }): TextStyle {
  const key = `${o.fontFamily}|${o.fontWeight}|${o.fontSize}|${o.fill}`;
  let s = styles.get(key);
  if (!s) styles.set(key, (s = new TextStyle({ ...o, stroke: { color: 0x1a1008, width: 3 } })));
  return s;
}
const labelText = (text: string, fill: number, size: number, plain: boolean): Text => new Text({ text, style: styleOf({ fontFamily: "'Alegreya Sans', 'Trebuchet MS', sans-serif", fontWeight: plain ? 'normal' : 'bold', fontSize: plain ? size : size + 2, fill }), resolution: 3 });
/** The word an Eidolon's strike shows over the heroes, by the Eidolon. */
const RIDER_WORDS: Record<string, string> = { askel: 'eidolonWarm', gorm: 'eidolonSkin', vaelkhar: 'eidolonDrain' };
/** FIX-SPEED 3: that word drawn before the strike asks for it. The renderer keeps one picture for every text alike in words and style (`styleOf`)
 *  for as long as one of them lives, so this one, kept until the strike has drawn its own, spares the strike's frame the drawing. */
export const riderWord = (id: string): Text | null => (RIDER_WORDS[id] ? labelText(MARK_WORDS[RIDER_WORDS[id]], MARK_ON_HERO, MARK_SIZE, true) : null);

/** A small random offset (the renderer's own, not the sim's). */
/** ULT-SHOW: the beats a showcase plays (`ultShowRules.ts`). */
export type ShowBeat = 'vanish' | 'appear' | 'cut' | 'gather' | 'mark' | 'sky' | 'call' | 'land' | 'finish' | 'dash' | 'crash' | 'blow' | 'hook' | 'shot' | 'cloud' | 'burn' | 'snare' | 'stone' | 'smite' | 'taunt' | 'rise' | 'tunnel' | 'bless' | 'transform';
const jitter = (n: number) => (Math.random() * 2 - 1) * n;

interface BodyCopy {
  id: number;
  sp: Sprite;
  t: number;
  life: number;
  noFlash: boolean;
}

interface Item {
  /** Advance by `dt` ms; false when done. */
  step(dt: number): boolean;
  /** What it shows: a view on the effects' layer, or pieces on the tiles' ground (`groundMarks.ts`). */
  view: { destroyed: boolean; destroy(o?: { children: boolean }): void };
}

export class Fx {
  readonly root = new Container();
  /** BATTLE-FX: the trial's looks for the everyday effects, off (`now`) unless a tool turns them on (docs/notes/battle-fx-trial.md). */
  readonly trial = new TrialFx();
  /** BATTLE-FX: the casters whose skill the trial draws by what it does (its hits, bolts and heals), not by its old cast. */
  private trialCast = new Set<number>();
  /** ARMY-WEAKNESS: when each foe last showed "Weak!" or "Resisted" (the battle's clock). */
  private matchShown = new Map<number, number>();
  /** FIXES-4: a tile's ground layer (over its top, under its props and every fighter: `BoardView.groundAt`), where the tile marks are laid
   *  so the fighters standing in them show; null off the board. Unset, marks go on `ground`. */
  groundAt: (u: number, v: number) => Container | null = () => null;
  /** The layer just over a diagonal row of tiles (`BoardView.groundRow`), for the painted ground loops; null where there are no rows. */
  groundRow: (depth: number) => Container | null = () => null;
  /** The marks' layer where there are no tile layers: the page that owns this Fx puts it under its fighters. */
  readonly ground = new Container();
  private items: Item[] = [];
  // Spell contacts arrive before syncSprites creates the wraiths, wolves or decoys.
  private spellArrivals = new WeakMap<Unit, { id: 'raisedead' | 'mirage' | 'wolves'; index: number }>();
  /** MERGE-FLAIR: the merge reactions playing, stepped on their own (`stepFlairs`): a merge is between waves, when the rest is still. */
  private flairs: Item[] = [];
  /** The auras drawn now (by caster and name), so a refreshed aura is not drawn twice (RPG-SPELLS). */
  private auraShown = new Set<string>();
  private trauma = 0;
  shakeX = 0;
  shakeY = 0;
  thudX = 0;
  thudY = 0;
  private thudLeft = 0;
  private thudDuration = 0;
  private thudPeakX = 0;
  private thudPeakY = 0;
  /** No screen shake at all from this Fx (for a page that makes its own nudge). */
  still = false;
  /** A white flash over the whole screen (on the stage, above the board), for a crit or a big kill. */
  readonly flashLayer = new Graphics();
  private flashLeft = 0;
  private flashMs = 1;
  private flashPeak = 0;
  /** The fight's own clock in ms, and the text labels still on the screen (fading ones too), so a new one never lands on them. */
  private clock = 0;
  private shownLabels: Text[] = [];
  /** RELEASE-FIXES-2: the labels that have their chip beside them (an "Immune"). */
  private chipped = new WeakSet<Text>();
  /** The room (in world px) the labels may use: the board's area on the screen, set by the page each frame. */
  view = { x0: -1e6, x1: 1e6, y0: -1e6, y1: 1e6 };
  /** The skill names showing, oldest first, each with a way to fade it out early (at most three at a time). */
  private skillStack: { txt: Text; cut: () => void }[] = [];
  /** The skill each caster last cast (its blows' hits read it: a skill or its ultimate). */
  private casting = new Map<number, string>();
  private castOnce = new Set<string>();
  /** The small heals waiting to be shown (BATTLE-FEEL, `HealPool`). */
  private heals = new HealPool();
  /** The skills cast this tick, by caster (`show`). */
  private tickCasts = new Map<number, string>();
  /** BLENDER-FX: the battles whose heroes' ultimates have been asked for (`warmBfx`). */
  private bfxWarmed = new WeakSet<Battle>();
  /** TRAIT-PERKS: the battles whose perks' beat clips have been asked for. */
  private perkWarmed = new WeakSet<Battle>();
  /** BLENDER-FX: how many of a spell's touches have been drawn this tick (the battery saver draws fewer: `bfxBudget`). */
  private bfxTouches = 0;
  /** The painted loops held over fighters (`movePaint`'s stands), so a state shown once is not shown twice. */
  private standShown = new Set<string>();
  /** The small puffs, sparks and trails (pooled, capped). */
  readonly particles = new Particles();
  /** The world dimmed behind the effects for an ultimate (a layer under `root`, sized by `dim`'s peak and time). */
  readonly dimLayer = new Graphics();
  private dimLeft = 0;
  private dimMs = 1;
  private dimPeak = 0;
  /** ULT-EPIC: the casters whose ultimates are playing their full moment now (the page sets it each tick, `ultMoment.ts`): their events'
   *  effects are drawn at the ultimate's scale (`boost`, `ultScale`). And the moment's own layer (the gathering on the hero, the huge
   *  bursts), stepped by the moment itself so it runs while the fight's effects are held, and freezes on the blow. */
  epic: ReadonlySet<number> = new Set();
  private boost = 1;
  readonly moment = new Particles();
  private momentPaint: Item[] = [];
  private momentBodies = new Container();
  /** ON-FIGHTER: the moment's layers UNDER the fighters' bodies, one in each fighter that has needed one (`underAt`): where a clip
   *  played on a fighter is drawn at full strength, behind it. They run with the moment's layer and are thrown away with it. */
  private unders = new Map<Container, Particles>();
  /** (the same for the fight's own effects, the painted bits: they run on the fight's clock, with `particles`) */
  private lows = new Map<Container, Particles>();
  /** ROW-UNDER: an ultimate's copy under a fighter, a layer over each diagonal row of tiles (cut to that row's tile tops) and one
   *  behind the whole board (`rowUnder`); `rowBoxes` are the cut layers by row, each made for the board it was cut to. */
  private rowLows = new Map<Container, Particles>();
  /** SHOW-THROUGH: the fighters drawn again over a strike that stands over them (`showThrough`), on a layer over the moment's. */
  private throughLayer = new Container();
  private throughs: BodyCopy[] = [];
  /** (the same for a picture of the ordinary fight, a fall: these go on the fight's clock, the others on a show's) */
  private fightThroughs: BodyCopy[] = [];
  private rowBoxes = new Map<number, { box: Container; board: Board }>();
  /** Ms of a slow-motion beat left (a boss falls); `timeScale` slows the fight while it lasts. */
  private slowLeft = 0;
  /** Ms of hit-stop left (a crit or a killing blow freezes the fight for a moment). */
  private stopLeft = 0;
  /** A camera push the page is asked to make (an ultimate, a combo, a tier 3 promotion): where, how much closer, and for how long; `takePush` hands it over once. */
  private pushReq: { x: number; y: number; zoom: number; ms: number } | null = null;
  /** Reduced motion asked for by the device: no shake, flash, dim or hit-stop. */
  private reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Battles whose bosses have made their entrance. */
  private entered = new WeakSet<Battle>();
  /** The steps already shown (each step is a new object), when each flyer last gusted, and the board's lava and water. */
  private seenSteps = new WeakSet<object>();
  private gusts = new Map<number, number>();
  private lastBoard: Board | null = null;
  private lava: [number, number][] = [];
  private water: [number, number][] = [];

  /** BOSS-BIG: a boss's signature attack's marks and blow (`bossFx.ts`). */
  private bossFx: BossFx;

  constructor(private sprites: Map<number, UnitSprite>) {
    // (ART-SWEEP: the board's painted marks asked for as the effects are made, so the first blow from the heights has its arrow)
    warmSweep('high-ground', 'pick', 'skull', 'scar');
    this.bossFx = new BossFx({
      root: this.root,
      groundOf: (u, v) => this.groundOf(u, v),
      particles: this.particles,
      calm: () => this.calm(),
      label: (text, x, y, fill, size, life) => void this.label(text, x, y, fill, size, life),
      impact: (b, el, spots) => this.ultImpact(b, el, spots),
      stop: (ms) => (this.stopLeft = Math.max(this.stopLeft, ms)),
      shake: (level) => (this.trauma = Math.max(this.trauma, level)),
    });
    this.root.zIndex = 1e7;
    this.flashLayer.visible = false;
    this.dimLayer.rect(-3000, -3000, 6000, 6000).fill(0x07040f);
    this.dimLayer.zIndex = 1e7 - 1;
    this.dimLayer.visible = false;
    this.root.addChild(this.particles.root, this.moment.root);
    this.throughLayer.sortableChildren = true;
    this.momentBodies.sortableChildren = true;
    this.root.addChild(this.throughLayer, this.momentBodies);
    // (FX-CLEAR: the puffs, rings and signature steps laid over a fighter are thinned too)
    // (ON-FIGHTER: thinned to the rule's ceiling, and drawn again at full strength under the body it lies over)
    this.particles.cover = (x, y, half) => (this.overBody(x, y, half) ? PAINT_OVER : 1);
    this.particles.under = (x, y, half, flat) => {
      const s = this.bodyAt(x, y, half);
      if (!s) return null;
      // (ROW-UNDER: a bit that lies FLAT on the ground (a ring, a disc) goes on the ground of every row it covers, so it is under
      // every fighter. A bit that rises (a flame, a pillar, sparks) does not: laid on a row it stands up the screen over the fighters
      // of the rows behind and buries them. It stays in the one fighter's own layer, as does everything where a board gives no rows)
      const rows = flat ? this.rowUnder([x - half, y - half, x + half, y + half]) : [];
      if (rows.length) return rows.map((to) => ({ to, ox: 0, oy: 0, k: 1, a: ROW_PAINT }));
      return [{ to: this.underAt(s.underLayer(), this.lows), ox: s.root.x, oy: s.root.y, k: s.root.scale.x || 1 }];
    };
    if (typeof matchMedia === 'function') matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (e) => (this.reduced = e.matches));
  }

  clear(): void {
    this.spellArrivals = new WeakMap();
    this.auraShown.clear();
    for (const it of [...this.items, ...this.flairs]) it.view.destroy({ children: true });
    this.items = [];
    this.flairs = [];
    this.shownLabels = [];
    this.skillStack = [];
    this.trauma = 0;
    this.flashLeft = 0;
    this.slowLeft = 0;
    this.stopLeft = 0;
    this.pushReq = null;
    this.dimLeft = 0;
    this.dimLayer.visible = false;
    this.gusts.clear();
    this.particles.clear();
    this.moment.clear();
    for (const it of this.momentPaint) it.view.destroy({ children: true });
    this.momentPaint = [];
    this.swarmRocks = [];
    this.bfxLit = [];
    for (const p of [...this.unders.values(), ...this.lows.values(), ...this.rowLows.values()]) if (!p.root.destroyed) p.root.destroy({ children: true });
    this.unders.clear();
    this.lows.clear();
    this.rowLows.clear();
    for (const h of [...this.throughs, ...this.fightThroughs]) if (!h.sp.destroyed) h.sp.destroy();
    this.throughs = [];
    this.fightThroughs = [];
    this.bossFx.clear();
    this.heals.clear();
    this.epic = new Set();
    this.setEpic(false);
  }

  /** How fast the fight runs right now: 1, or a slow-motion beat's share of it. */
  timeScale(): number {
    return this.stopLeft > 0 ? 0.02 : this.slowLeft > 0 ? 0.35 : 1;
  }

  /** Whether the screen is to stay still: shake off in the settings, or reduced motion on the device. */
  calm(): boolean {
    return this.reduced || !settings().shake;
  }

  /** The page's next camera push, if one was asked for (and it takes it: the request is made once). */
  takePush(): { x: number; y: number; zoom: number; ms: number } | null {
    const p = this.pushReq;
    this.pushReq = null;
    return p;
  }

  /** Ask for a short camera push on a point (a share closer for `ms`), unless the screen is to stay still. */
  private push(x: number, y: number, zoom: number, ms: number): void {
    if (!this.calm()) this.pushReq = { x, y, zoom, ms };
  }

  /** A brief slow-motion beat, unless the screen is to stay still. */
  private slowMo(ms: number): void {
    if (!this.calm()) this.slowLeft = Math.max(this.slowLeft, ms);
  }

  /** The world dims for `ms` behind the effects (an ultimate's cast), unless the screen is to stay still. */
  private dim(peak: number, ms: number): void {
    if (this.calm()) return;
    this.dimPeak = peak;
    this.dimMs = ms;
    this.dimLeft = ms;
  }

  /** DARK-WAVE: lift any dim at once (a wave starting again after a heart burns: the fight's clock, which fades a dim out, is
   *  held through the burn, so an ultimate's dim from the fall would otherwise stay on over it). */
  undim(): void {
    this.dimLeft = 0;
    this.dimLayer.visible = false;
  }

  /** Run `fn` after `ms` of the fight's own time. */
  private later(ms: number, fn: () => void): void {
    const view = new Container();
    this.root.addChild(view);
    let t = 0;
    // (an ultimate's effect played later keeps the ultimate's scale, ULT-EPIC)
    const epic = this.boost !== 1;
    this.items.push({
      view,
      step: (dt) => {
        t += dt;
        if (t < ms) return true;
        const was = this.boost !== 1;
        this.setEpic(epic);
        fn();
        this.setEpic(was);
        return false;
      },
    });
  }

  /** The flash covers a screen of this size (set when the page lays out). */
  fitScreen(w: number, h: number): void {
    this.flashLayer.clear().rect(0, 0, w, h).fill(0xffffff);
  }

  /** A white flash that fades over `ms` (not when screen shake is off in the settings). */
  private flash(peak: number, ms: number): void {
    // (BATTLE-FX: in the trial's looks a blow is told where it lands, and the whole screen is never washed white for it)
    if (this.calm() || this.trial.on) return;
    // (a flash is a blink: never more than a third of the screen's brightness, never longer than a tenth of a second)
    peak = Math.min(FLASH_MAX, peak);
    ms = Math.min(FLASH_MS, ms);
    this.flashPeak = Math.max(peak, this.flashLeft > 0 ? this.flashPeak : 0);
    this.flashMs = ms;
    this.flashLeft = ms;
  }

  /** Show what a tick of the fight did. */
  show(b: Battle, events: BattleEvent[]): void {
    const budget = particleBudget(saverOn());
    this.particles.density = budget.density;
    this.particles.cap = budget.cap;
    this.particles.calm = this.calm();
    this.enter(b);
    this.bfxTouches = 0;
    const gusts = galeLinks(events);
    const drains = drainLinks(events);
    // (TRAIT-PERKS: the small beat clips of the perks the party woke, once the fight has begun and woken them, so the first skeleton's rising shows)
    if (b.perk && !this.perkWarmed.has(b)) {
      this.perkWarmed.add(b);
      warmBfx(perkClips(Object.keys(b.perk.tier).flatMap((t) => TRAIT_BEATS[t] ?? [])).map(([clip, el]) => beatBfx(clip, el)));
    }
    // Only request large fallback pages for heroes whose paintings are unavailable.
    if (!this.bfxWarmed.has(b)) {
      this.bfxWarmed.add(b);
      const kinds = new Set(b.units.filter((x) => x.side === 'hero').map((x) => x.def));
      void warmBfx([...kinds].filter(kind => !hasUltimatePaint(kind)).flatMap((kind) => {
        const stages: UltStageName[] = kind === 'wizard' ? ['windup'] : ['windup', 'strike', 'aftermath'];
        return stages.map((stage) => ultBfx(kind, stage, ultWeight(kind)));
      }));
      // (ULT-AUDIT: but the one small clip a healer's light or the Gorgon's gaze runs out in is: it must be there the first time)
      warmBfx([...kinds].filter((kind) => ultLinked(kind) && SHOWCASES[kind]).map((kind) => beatBfx(ultLinkClip(kind), SHOWCASES[kind].el)));
      // (and the small clips a strike adds: a ring on each foe, foam down a line, spray where the caster lands)
      // (ON-FIGHTER: the ring that lands at a struck fighter's feet is NOT asked for here: it lies with its element's showcase beats,
      // which the caster's showcase has just played when the strike lands. Asking for every hero's at a fight's start took the
      // atlases over their budget, and a strike's own atlas was given up to make room: Vael's sweep and his black sun went missing)
      warmBfx([...kinds].filter((kind) => ULT_EXTRA[kind] && SHOWCASES[kind]).flatMap((kind) => Object.values(ULT_EXTRA[kind]).map((clip) => beatBfx(clip, SHOWCASES[kind].el))));
      // (EMIT-POINTS: and the small flame a breath runs out of its caster's mouth in, for a hero whose ultimate has a mouth point. It
      // lies with the fire showcase's beats, one atlas of about 4 MB decoded, asked for only when such a hero is in the fight)
      if (!magicFrames('flame')) warmBfx(b.units.filter((x) => x.side === 'hero' && breathes(defOf(x).sheet)).map(() => beatBfx(MOUTH_RUN.clip, 'fire')));
      // (the beats of their showcases are not asked for here: each loads the first time it is played, the older parts playing that once,
      // so a fight begins with as little held as it can)
    }
    let royalSky: 'meteor' | 'starfall' | 'inferno' | 'fallingStar' | undefined;
    this.royalAt.clear();
    const slashes = slashesOf(events);
    this.healerPaint(events);
    // (the small heals pooled a second ago, or grown big, show now as one quieter number each)
    for (const h of this.heals.due(this.clock, (id) => this.sprites.get(id)?.unit.maxHp)) {
      const to = this.sprites.get(h.id)!;
      if (!to.unit.alive) continue;
      this.label(`+${h.sum}`, to.x, to.y - to.tall - 10, 0x7dff8a, 10, 700);
      this.sparkles(to.x, to.y - to.tall * 0.4, 0x7dff8a);
    }
    // (the tick's casts, by caster: a cast's own events come before its `skill` event, so a ball it throws looks its caster's skill up here)
    this.tickCasts.clear();
    for (const e of events) if (e.kind === 'skill') this.tickCasts.set(e.by, e.name);
    // Count each chain independently. An intervening skill can change the caster's last skill
    // while a storm is still sending its own timed arcs.
    let royalJump = 0, arrival = 0;
    let royalCast: SpellId | undefined;
    let lastRoyalTarget: number | undefined;
    const jumps = new Map<number, number>();
    for (const [by, name] of this.tickCasts) if (name === 'Chain Lightning') jumps.set(by, 0);
    if (this.trial.on) this.trialMarks(b, events);
    this.movePaint(b, events);
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      this.setEpic(epicEvent(e, this.epic));
      if (e.kind === 'shot') this.shot(e.by, e.to, e.shot, e.ms);
      else if (e.kind === 'skill') this.skillName(e.by, e.name, e.ms);
      // (EMIT-POINTS: a melee stroke is not played as the swing begins any more: it plays as the blow lands, below, `strokeLands`)
      else if (e.kind === 'dodge') {
        const to = this.sprites.get(e.to);
        if (to) {
          // (the word only with the numbers on, as Glance and Immune: BATTLE-FEEL round 2; the whoosh shows either way)
          if (settings().numbers) this.label('Miss', to.x, to.y - to.tall - 10, 0xcfe8ff, 12);
          // (a whoosh of wind across the one that dodged)
          this.particles.spawn({ frames: VFX.dashWhite, x: to.x, y: to.y - to.tall * 0.5, scale: 1.1, frameMs: 40, alpha: 0.8, add: true, stretchX: facesRight(to.unit.facing) ? 1 : -1 });
        }
      } else if (e.kind === 'relic') this.relicMark(e.to, e.id);
      else if (e.kind === 'boom') this.boom(b, e.u, e.v);
      else if (e.kind === 'hazard') this.hazard(b, e);
      else if (e.kind === 'fieldTrap') this.fieldTrap(b, e);
      else if (e.kind === 'bossSig') this.bossFx.show(b, e);
      else if (e.kind === 'blink' && royalBlink(events, i)) {
        const host = this.sprites.get(e.by);
        if (host) {
          const from = this.tilePos(b, e.from.u, e.from.v), to = this.tilePos(b, e.to.u, e.to.v);
          this.items.push(...paintedBlink(host, from, to, this.root, this.groundOf(e.to.u, e.to.v), this.reduced, saverOn()));
          this.label('Blink', to[0], to[1] - host.tall - 35, SPELL_GLOW.blink.color, 12, 900);
        }
      }
      else if (e.kind === 'dash' || e.kind === 'blink') this.streak(b, e, slashes.get(e));
      else if (e.kind === 'phase') this.phaseShock(e.by);
      else if (e.kind === 'comboCast') this.comboCast(e);
      else if (e.kind === 'comboLand') this.comboLand(b, e);
      else if (e.kind === 'burst') this.burst(e);
      else if (e.kind === 'area') this.area(b, e, royalSky);
      else if (e.kind === 'spell') {
        royalJump = 0;
        arrival = 0;
        lastRoyalTarget = undefined;
        if (e.id === 'meteor' || e.id === 'starfall' || e.id === 'inferno' || e.id === 'fallingStar') royalSky = e.id;
        royalCast = e.id;
        const recipients = new Set(events.filter((touch): touch is Extract<BattleEvent, { kind: 'spellfx' }> => touch.kind === 'spellfx' && touch.id === e.id).map(touch => touch.to));
        this.spell(b, e, recipients);
      }
      else if (e.kind === 'spellfx') {
        if (e.id === 'chain') lastRoyalTarget = e.to;
        if (e.id === 'gale') {
          const slide = gusts?.slides.get(e);
          const target = this.sprites.get(e.to)?.unit ?? b.units.find(x => x.id === e.to);
          if (target) {
            const from = slide && target.step ? target.step : target;
            const to = slide?.path.at(-1) ?? target;
            // UnitSprite draws a sliding fighter over the nearer row until it lands.
            const row = !this.reduced && depth(from.u, from.v) > depth(to.u, to.v) ? from : to;
            this.items.push(paintedGale(this.groundOf(row.u, row.v), this.tilePos(b, from.u, from.v), this.tilePos(b, to.u, to.v),
              slide?.ms ?? 0, this.reduced, saverOn(), this.groundOf(to.u, to.v)));
          }
        } else if (isRoyal(e.id) && royalReady(e.id)) this.royalTouch(b, e.id, e.to, royalCast === e.id);
        else this.spellFx(b, e, e.id === 'chain' ? royalJump++ : e.id === 'raisedead' || e.id === 'mirage' || isCommand(e.id) ? arrival++ : 0);
      }
      else if (e.kind === 'heal') {
        const to = this.sprites.get(e.to);
        const source = drains?.get(e);
        const victim = source === undefined ? undefined : this.sprites.get(source);
        if (victim && to) this.items.push(drainFlight(this.root, victim, to, this.reduced, saverOn()));
        // (BATTLE-FEEL: a small heal, an aura's tick or a drain, waits to be shown with the fighter's other small heals, `HealPool`)
        if (to && e.amount > 0 && this.heals.add(e.to, e.amount, to.unit.maxHp, this.clock)) {
          this.label(`+${e.amount}`, to.x, to.y - to.tall - 10, 0x7dff8a, 13);
          // Drain's blossom opens as the thread reaches the recipient. Other dedicated touches stand alone.
          if (victim || !events.some(t => t.kind === 'spellfx' && t.to === e.to &&
            (t.id === 'cleanse' || (e.by === undefined && (t.id === 'heal' || t.id === 'resurrect' || (isRoyal(t.id) && ROYAL_LOOKS[t.id].lay === 'guard'))))))
            if (!this.trialPlay('heal', to.x, to.y, { size: Math.min(1, to.tall / 46), delay: victim && !this.reduced ? 410 : 0 })) magicHit(this.particles, to.x, to.y, { shape: 'leaves', width: Math.min(78, to.tall * 1.25), ms: 610 },
              this.reduced, victim && !this.reduced ? 410 : 0);
          const healer = e.by !== undefined && e.by !== e.to ? this.sprites.get(e.by) : undefined;
          if (healer && !this.trial.on) this.thread(...this.emitOf(healer, 0.5), to.x, to.y - to.tall * 0.5, 'light-sparkle');
        }
      } else if (e.kind === 'arc') {
        const royal = e.from === lastRoyalTarget && !e.ail;
        const mage = this.sprites.get(e.from), target = this.sprites.get(e.to);
        if (!royal && !e.ail && mage?.unit.kx?.storm && target && !jumps.has(e.from)) {
          if (!this.trialBolt(mage.x, mage.y - STORM_LIFT + 19, target.x, target.y - target.tall * 0.5)) magicArc(this.particles, mage.x, mage.y - STORM_LIFT + 19, target.x, target.y - target.tall * 0.5, this.reduced);
        } else this.arc(e.from, e.to, royal || e.ail === 'shock', royal ? chainStep(royalJump, this.reduced).arcDelay : 0);
        if (royal) lastRoyalTarget = undefined;
      }
      // (STATUS-FX: an ailment shrugged off, and a frozen fighter's ice shattering)
      else if (e.kind === 'immune') this.immune(e.to, e.what);
      // (DEPTH-BUILD: a boss's weakness used: a gold "Weakness!" over it, once a second and a half at most)
      else if (e.kind === 'weakness') this.weakness(e.by);
      // (STATS batch 5: a saving throw halved it)
      else if (e.kind === 'saved') this.saved(e.to, e.what);
      else if (e.kind === 'shatter') this.shatter(e.to);
      else if (e.kind === 'frenzy') {
        const by = this.sprites.get(e.by);
        if (by) this.label(`Frenzy x${e.n}`, by.x, by.y - by.tall - 20, 0xff6b4a, 12, 700);
      } else if (e.kind === 'style') {
        // (FOE-STYLES: a foe's way of fighting showing, a charge's blow)
        const by = this.sprites.get(e.by);
        if (by) this.label(e.what, by.x, by.y - by.tall - 20, 0xffb070, 12, 700);
      } else if (e.kind === 'gaze') {
        const to = this.sprites.get(e.to);
        if (to) {
          // (a stare: a dark ring on the foe, and the word as it stiffens)
          this.anim(magic.darkCircle, to.x, to.y - to.tall * 0.45, 1.2, 60);
          this.label('Petrified', to.x, to.y - to.tall - 10, 0xc8f0a0, 12, 1000);
        }
      } else if (e.kind === 'song') {
        const by = this.sprites.get(e.by);
        if (by) {
          this.label('Song', by.x, by.y - by.tall - 20, 0xffd27a, 13, 1000);
          this.sparkles(by.x, by.y - by.tall * 0.4, 0xffd27a);
        }
      } else if (e.kind === 'banner') {
        const by = this.sprites.get(e.by);
        if (by) {
          this.label('War Banner', by.x, by.y - by.tall - 20, 0xffe27a, 13, 1200);
          this.anim(magic.goldBurst, by.x, by.y - by.tall * 0.45, 1.2, 60);
        }
      } else if (e.kind === 'zone') {
        if (e.what === 'spikes') this.spikes(b, e.u, e.v, e.ms);
        else if (e.what === 'smoulder') this.smoulder(b, e.u, e.v, e.ms);
        else this.zone(b, e.u, e.v, e.ms);
      }
      else if (e.kind === 'trap') this.trap(b, e.u, e.v, e.ms);
      // (TRAIT-PERKS: a trait perk's beat)
      else if (e.kind === 'perk') this.perk(b, e);
      else if (e.kind === 'duoCombo') this.duoCombo(e);
      else if (e.kind === 'decoyLog') {
        const by = this.sprites.get(e.by);
        if (by) this.label('Substitution Log!', by.x, by.y - by.tall - 20, 0x85e3a8, 13, 1400, true);
      }
      else if (e.kind === 'wisp') {
        this.trap(b, e.u, e.v, e.ms);
        const [wx, wy] = this.tilePos(b, e.u, e.v);
        this.label('Spirit Wisp', wx, wy - 12, 0x9be5ff, 11, 1200);
        this.sparkles(wx, wy, 0x9be5ff);
      }
      else if (e.kind === 'terrain') this.kitTerrain(b, e);
      // (the movement toolkit, RPG-SPELLS batch 1: placeholder looks from the pack until the painted effects arrive)
      else if (e.kind === 'revive') this.revive(e);
      else if (e.kind === 'shove' && gusts?.claimed.has(e)) continue;
      else if (e.kind === 'shove' || e.kind === 'launch' || e.kind === 'slam' || e.kind === 'fall' || e.kind === 'burrow' || e.kind === 'swap' || e.kind === 'aura' || e.kind === 'wallBreak') this.toolkit(b, e);
      else if (e.kind === 'mark') this.kitMark(e);
      else if (e.kind === 'hit') {
        const to = this.sprites.get(e.to);
        const by = b.units.find((x) => x.id === e.by);
        const target = b.units.find((x) => x.id === e.to);
        if (!to || !target) continue;
        // Royal hits already have an individual spellfx or meteor landing. Poison ticks keep their own toxic motif.
        if (!by) {
          if (e.src === 'dot') {
            const frames = abilityFrames('spell:poison', 'puff');
            if (frames) this.particles.spawn({ frames, art: 'spell:poison', x: to.x, y: to.y - to.tall * 0.45, scale: 0.9, life: 300, alpha: 0.65 });
          }
          const shown = (): void => {
            if (!(e.eidolon && this.strikeQuiet)) this.number(e.dmg, to.x, to.y - to.tall - 10, e.heavy, false, false, e.ail);
            if (e.killed && !(e.eidolon && this.strikeQuiet)) this.death(target, to.x, to.y - to.tall * 0.3, to.y);
          };
          // (KF-SPELLS: a painted spell's number comes up as its picture strikes, not before)
          const wait = e.src === 'skill' ? this.royalAt.get(e.to) : undefined;
          if (wait) this.later(wait, shown);
          else shown();
          continue;
        }
        if (e.src === 'dot') {
          // (the tick of an ailment: its own puff, and its number in its colour; an untagged tick is burning ground)
          const burn = e.ail === 'burn' || e.ail === undefined;
          if (e.ail === 'curse') this.particles.spawn({ frames: VFX.puffFire, x: to.x, y: to.y - to.tall * 0.45, scale: 0.8, life: 260, alpha: 0.8, add: true, tint: 0xb06aff });
          else if (e.ail === 'poison') this.particles.spawn({ frames: PACK['poison-puff'], x: to.x, y: to.y - to.tall * 0.45, scale: 0.7, life: 300, alpha: 0.8 });
          else if (e.ail !== 'shock') this.anim(burn ? fire : impact, to.x, to.y - to.tall * 0.45, burn ? 0.7 : 0.6, 60);
          this.number(e.dmg, to.x, to.y - to.tall - 10, false, target.side === 'hero', false, e.ail);
          if (e.killed && !(e.eidolon && this.strikeQuiet)) this.death(target, to.x, to.y - to.tall * 0.3, to.y);
          continue;
        }
        // (EMIT-POINTS: the weapon's stroke, as the blow lands: with the spark, on the strike frame, where the weapon is)
        const melee = strokeLands(e, !!defOf(by).shot);
        const cut = melee && !!e.crit && this.sprites.has(e.by);
        if (melee && !cut && !this.trialSlash(e.by, e.to, trialBlow(e.dmg / target.maxHp, e.heavy), false)) this.slash(b, e.by, e.to, false);
        // (a skill's blow has its own sheet; a crit or a big kill adds a burst, a white flash and a harder shake)
        // (a cast's own hits come before its `skill` event in the tick: this tick's cast first, so a hero's second skill or ultimate is not
        // drawn as the skill it cast before)
        const castName = e.src === 'skill' ? this.tickCasts.get(e.by) ?? this.casting.get(e.by) ?? keyOfKit(by) : '';
        const signature = kitSignature(castName)?.hit;
        // (the spark grows with the blow: a scratch is small, a half-health blow fills the struck)
        const spark = Math.min(2, 0.6 + (e.dmg / target.maxHp) * 3);
        // (a raised guard turns the blow aside: a bright block, and the word)
        if (e.src === 'blow' && target.guardUntil !== undefined && target.guardUntil > b.t) {
          this.label('Block', to.x, to.y - to.tall - 10, 0xbfe3ff, 12);
          if (!this.bfxHit('block', 'ice', to.x, to.y - to.tall * 0.5, 0)) this.anim({ frames: VFX.hitLight }, to.x, to.y - to.tall * 0.5, 1.2, 50);
        }
        const hx = to.x;
        const hy = to.y - to.tall * 0.45;
        // The cut carries its own contact spark. Keep the normal hit and heavy cross off it.
        // (BATTLE-FX: the trial's landing in place of the old one)
        const told = this.trial.on && this.trialHit(e, by, to, target, castName, cut, melee, jumps);
        if (told) {
          // (nothing of the old landing with it)
        } else if (cut) {
          this.slash(b, e.by, e.to, true);
        } else if (e.src === 'skill' && (jumps.has(e.by) || (by.kx?.storm && events.some(a => a.kind === 'arc' && a.from === e.by && a.to === e.to)))) {
          const index = jumps.get(e.by);
          if (index === undefined) {
            // The cloud over the mage is the source. Only its contact spark belongs on the victim.
            magicHit(this.particles, hx, hy, { shape: 'spark', width: 102, ms: 390 }, this.reduced);
          } else {
            const step = chainStep(index, this.reduced);
            magicHit(this.particles, hx, index ? hy : to.y, step.hit, this.reduced, step.delay);
            jumps.set(e.by, index + 1);
          }
        } else if (signature) {
          // (a hero's skill has a look of its own: no shared burst on top)
          const spot = { x: hx, y: to.y, tall: to.tall };
          playSteps(signature, { p: this.particles, self: spot, foes: [spot], allies: [spot], dir: { x: 0, y: 1 }, ms: 0, size: ultKeyOf(by) === castName ? 1.25 : 1 });
        } else if (defOf(by).shot) {
          // (a shot lands in its own element: fire bursts, frost shatters, lightning cracks, poison lingers, an arrow bites)
          const m = missileOf(defOf(by).shot!, defOf(by).name);
          // Keep the physical shots' own sparks, even where they share an element with a spell.
          const orb = e.src === 'blow' ? orbHit(m, e.dmg / target.maxHp, e.splash) : undefined;
          if (orb) {
            magicHit(this.particles, hx, orb.shape === 'spark' ? hy : hy + orb.width * 0.35, orb, this.reduced);
          } else if (!this.bfxHit('burst', impactElement(m), hx, hy, e.dmg / target.maxHp)) {
            impactBurst(this.particles, impactElement(m), hx, hy, Math.min(1.8, 0.7 + spark * 0.5), e.splash);
            if (m.look !== 'orb') this.anim(impact, hx, hy, 0.9 * spark, 45);
          }
        } else if (!this.bfxHit('blow', 'light', hx, hy, e.dmg / target.maxHp)) this.anim(impact, hx, hy, 0.9 * spark, 45);
        if (!told && this.particles.rate(0.7)) this.puffAt(to.x, to.y - to.tall * 0.3, target.side === 'hero' ? 'white' : 'blood', 0.8 + spark * 0.2);
        if (!told) this.flesh(target, hx, hy, e.dmg / target.maxHp);
        // (a glancing blow, STATS batch 4: the word, and a smaller grey number)
        if (e.glance && settings().numbers) this.label('Glance', to.x, to.y - to.tall - 22, 0xb4b4b4, 10, 600);
        // (ARMY-WEAKNESS: a blow on the army's weakness says "Weak!", on its resistance "Resisted": once in a while for each foe struck, so a
        // crowd of blows stays readable on the phone)
        const ml = hitLabel(e.match);
        if (ml && settings().numbers && b.t - (this.matchShown.get(e.to) ?? -1e9) >= MATCH_LABEL_MS) {
          this.matchShown.set(e.to, b.t);
          this.label(ml.text, to.x, to.y - to.tall - (e.glance ? 34 : 22), ml.colour, e.match === 'weak' ? 12 : 10, 700);
        }
        // (a quiet utility skill's tiny blow shows no number, `numberShown`)
        // (EIDOLON-RESTAGE: a film's blow shows its strike's numbers itself)
        if (numberShown(castName, e.dmg) && !(e.eidolon && this.strikeQuiet)) this.number(e.dmg, to.x, to.y - to.tall - 10, e.heavy, target.side === 'hero', e.high, e.ail, e.glance);
        this.trauma = Math.min(1, this.trauma + traumaFor(e.dmg / target.maxHp, e.killed) * 0.5);
        // (the struck is knocked a little away along the blow, and a crit or a killing blow stops the fight for a moment)
        const share = e.dmg / target.maxHp;
        const byS = this.sprites.get(e.by);
        let wayAngle = 0;
        if (byS && !e.splash) {
          const way = Math.atan2((to.y - to.tall * 0.45) - (byS.y - byS.tall * 0.45), to.x - byS.x);
          wayAngle = way;
          // A brief fan carries the blow's direction without covering the target.
          if (melee && !cut && !told) {
            const count = bits(e.heavy ? 7 : 3, this.particles.density);
            for (let i = 0; i < count; i++) {
              const a = way + (i / Math.max(1, count - 1) - 0.5) * 1.7;
              this.particles.spawn({ frames: PACK['light-sparkle'], x: hx, y: hy, scale: e.heavy ? 0.5 : 0.3, life: 200 + i * 20, vx: Math.cos(a) * 0.13, vy: Math.sin(a) * 0.09 - 0.025, gravity: 0.00025, grow: -0.0006, tint: e.heavy ? 0xffd474 : 0xbce8f1, alpha: 0.75, add: true });
            }
          }
          const n = nudgeOf(share);
          to.nudge(Math.cos(way) * n, Math.sin(way) * n * 0.5);
        }
        const backstab = by && target ? isBackstab(by.facing, target.facing, byS ? wayTo(by, target) : undefined) : false;
        const lethalBackstab = backstab && e.killed;
        const isCrit = e.heavy && e.src === 'blow';
        this.stopLeft = Math.max(this.stopLeft, hitStopMs(e.heavy, share, e.killed, this.calm(), backstab, isCrit));
        if (lethalBackstab) {
          this.microThud(to.x, to.y, 1.25, Math.cos(wayAngle), Math.sin(wayAngle) * 0.6);
          if (!this.bfxHit('backstab', 'dark', to.x, to.y - to.tall * 0.45, share)) play(this.particles, 'dark-strike', to.x, to.y - to.tall * 0.45, { scale: 1.5, frameMs: 40 });
        } else if (isCrit) {
          this.microThud(to.x, to.y, 1.0, Math.cos(wayAngle), Math.sin(wayAngle) * 0.6);
        }
        if (e.killed && !(e.eidolon && this.strikeQuiet)) this.death(target, to.x, to.y - to.tall * 0.3, to.y);
        if (e.heavy && e.src === 'blow') {
          // (a crit, or a blow from height: a gold burst; a big one, a third of the target's health or more, also blinks the screen)
          if (!cut && !told) {
            if (!this.bfxHit('crit', 'light', to.x, to.y - to.tall * 0.45, share)) {
              this.anim(magic.goldBurst, to.x, to.y - to.tall * 0.45, 1.3, 60);
              play(this.particles, 'light-cross', to.x, to.y - to.tall * 0.45, { scale: 1.6, frameMs: 50 });
            }
          }
          if (share >= 0.3) this.flash(0.3, 100);
          this.trauma = Math.min(1, this.trauma + 0.25);
        }
        if (e.killed && target.side === 'foe' && target.maxHp >= BIG_FOE_HP) {
          if (!this.trial.on) this.anim(magic.bloodExplosion, to.x, to.y - to.tall * 0.45, 2.2, 60);
          // (a big foe's own beat: a fire burst on it, smoke; and for a boss a slow moment for the fall)
          if (!this.trial.on) this.anim(magic.fireExplosion, to.x, to.y - to.tall * 0.45, 3.2, 70);
          if (!this.trial.on) for (let i = 0; i < 3; i++) this.particles.spawn({ frames: VFX.smokeDark, x: to.x + jitter(18), y: to.y - to.tall * 0.4 + jitter(10), scale: 1.6, life: 900, vy: -0.03, grow: 0.0006, alpha: 0.8 });
          // (WAVE-DELAY: the slow moment is a boss's alone; any other big foe keeps its burst, its flash and its shake)
          this.slowLeft = Math.max(this.slowLeft, fallSlowMs(isBoss(target.def), this.calm()));
          this.flash(0.35, 120);
          this.trauma = Math.min(1, this.trauma + 0.4);
        }
      }
    }
    this.setEpic(false);
    this.scan(b);
  }

  /** ULT-EPIC: the effects made from now on are an ultimate's (drawn at its scale) or not. */
  private setEpic(on: boolean): void {
    this.boost = ultScale('once', on);
    this.particles.boost = this.boost;
  }

  /** ULT-EPIC: move the moment's own layer on (the moment calls it each frame it runs; it stands still through the freeze on the blow). */
  stepMoment(dt: number): void {
    this.moment.calm = this.calm();
    this.moment.step(dt);
    if (this.momentPaint.length) this.momentPaint = this.momentPaint.filter(it => {
      if (it.view.destroyed) return false;
      if (it.step(dt)) return true;
      it.view.destroy({ children: true });
      return false;
    });
    this.stepUnder(this.unders, dt);
    this.stepUnder(this.rowLows, dt, true);
    this.throughs = this.stepThrough(this.throughs, dt);
    for (const l of this.bfxLit) l.left -= dt;
    this.bfxLit = this.bfxLit.filter((l) => l.left > 0);
  }

  /** BLENDER-FX: where an ultimate's rendered wind-up or strike is playing on the moment's layer now, each a circle in world px. The
   *  moment's dim (`ultMoment.ts`, a layer over the board) leaves these lit, so the sheet shows above the dim at full strength. */
  momentLights(): { x: number; y: number; r: number }[] {
    // (and round each of the Meteor Swarm's rocks while it is in the sky, so it is seen coming)
    this.swarmRocks = this.swarmRocks.filter((rock) => !rock.view.destroyed);
    return [...this.bfxLit.map(({ x, y, r }) => ({ x, y, r })), ...this.swarmRocks.map((rock) => ({ x: rock.view.x, y: rock.view.y, r: 110 }))];
  }
  private bfxLit: { x: number; y: number; r: number; left: number }[] = [];
  /** PAINTED-MAGIC merge: the Meteor Swarm's rocks in the sky, waiting for the strike to land them (`skyRock`). */
  private swarmRocks: ReturnType<typeof skyRock>[] = [];

  /** A painted part on the moment's layer, `tiles` across, its foot (`foot`) or its middle at (x, y). False when no atlas has it. */
  private paintMoment(key: string, x: number, y: number, tiles: number, o: { frameMs?: number; foot?: boolean; alpha?: number } = {}): boolean {
    const frames = spellFrames(key);
    const p = spellPart(key);
    if (!frames.length || !p) return false;
    const scale = spellScale(key, tiles / p.size);
    const drawn = p.cell * scale;
    this.moment.spawn({ frames, x, y: o.foot ? y + (0.5 - p.foot) * drawn : y, scale, frameMs: o.frameMs ?? 70, prio: true, alpha: o.alpha ?? 1, half: drawn * 0.42 });
    return true;
  }

  /** The opening of an ultimate's moment (ULT-EPIC): power gathers on the hero while the slash and the name are up (the painted kit's
   *  gathering when it is there, else the element's wind-up from the pack), so the board under the band is alive. */
  ultGather(unit: number, el: Element, ms: number, again = false): void {
    const by = this.sprites.get(unit);
    if (!by) return;
    const budget = particleBudget(saverOn());
    this.moment.density = budget.density;
    this.moment.cap = budget.cap;
    // The painted wind-up uses the caster's own skill art. Keep the old sheet as a fallback.
    // (ON-FIGHTER: a long wind-up gathers twice, and the second gathering (`again`) does not flash whole over the hero a second time)
    if (this.bfxUlt(by.unit.def, 'windup', by.x, by.y, ms, 1, 0, by.unit, !again)) return;
    this.paintMoment(KIT.gather, by.x, by.y, 2.5, { frameMs: ms / 8, foot: true, alpha: 0.9 });
    windUp(this.moment, el, by.x, by.y, ms, by.tall, true);
  }

  /* ------------------------------------------------------------------ BATTLE-FX: the trial's looks (docs/notes/battle-fx-trial.md) */

  /** Which of this tick's casts the trial draws by what they do: those of fire, ice and lightning, a blade's, and a healer's. */
  private trialMarks(b: Battle, events: readonly BattleEvent[]): void {
    this.trialCast.clear();
    for (const [id, name] of this.tickCasts) {
      const by = b.units.find((u) => u.id === id);
      const mends = events.some((e) => e.kind === 'heal' && e.by === id && e.amount > 0);
      const strikes = events.some((e) => e.kind === 'hit' && e.by === id && e.src === 'skill');
      if (by && (trialBurst(skillElement(name)) || mends || (strikes && !defOf(by).shot))) this.trialCast.add(id);
    }
  }

  /** One of the trial's clips, its anchor at (x, y): for the rule's brief flash over a body as it is, then thin over it and whole
   *  behind it (ON-FIGHTER), as the hit sparks are. False while the trial is off. */
  private trialPlay(clip: TrialClip, x: number, y: number, o: { size?: number; turn?: number; mirror?: boolean; delay?: number; whole?: boolean } = {}): boolean {
    const frames = this.trial.frames(clip);
    if (!this.trial.on || !frames.length) return false;
    const { ms, hold } = TRIAL_TIME[clip];
    const c = TRIAL_CELLS[clip];
    const scale = TRIAL_SCALE * (o.size ?? 1);
    const per = ms / frames.length;
    const at = { x: x + (0.5 - c.ax) * c.w * scale, y: y + (0.5 - c.ay) * c.h * scale };
    const pose = { ...at, scale, half: c.h * scale * 0.4, prio: true, ...(o.turn ? { rotation: o.turn } : {}), ...(o.mirror ? { stretchX: -1 } : {}) };
    if (this.reduced) {
      this.particles.spawn({ ...pose, frames: [frames[hold]], frameMs: ms, life: ms, delay: o.delay, bare: true });
      return true;
    }
    // (a clip whose middle is open, or one where the fighter has fallen, stays whole; the rest thin over a body after the flash)
    const first = o.whole || clip === 'heal' ? frames.length : Math.max(2, Math.min(frames.length - 1, Math.round(UNDER.FLASH_MS / per)));
    this.particles.spawn({ ...pose, frames: frames.slice(0, first), frameMs: per, life: first * per, delay: o.delay, solid: true, bare: true });
    if (first < frames.length) this.particles.spawn({ ...pose, frames: frames.slice(first), frameMs: per, life: (frames.length - first) * per, delay: (o.delay ?? 0) + first * per, solid: true });
    return true;
  }

  /** A blade's stroke across the one struck, turned along the blow. */
  private trialSlash(byId: number, toId: number, size: number, crit: boolean): boolean {
    const by = this.sprites.get(byId);
    const to = this.sprites.get(toId);
    if (!this.trial.on || !to) return false;
    const [sx, sy] = [to.x, to.y - to.tall * 0.5];
    const dx = by ? to.x - by.x : 1;
    const dy = by ? sy - (by.y - by.tall * 0.5) : 0;
    const left = dx < 0;
    return this.trialPlay(crit ? 'crit' : 'slash', sx, sy, { size, turn: left ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx), mirror: left });
  }

  /** What a hit looks like where it lands. False: it keeps its old look (an element the trial has not drawn). */
  private trialHit(e: Extract<BattleEvent, { kind: 'hit' }>, by: Unit, to: UnitSprite, target: Unit, cast: string, cut: boolean, melee: boolean, jumps: ReadonlyMap<number, number>): boolean {
    const share = e.dmg / target.maxHp;
    const middle = to.y - to.tall * 0.45;
    if (cut) return this.trialSlash(e.by, e.to, 0.82, true);
    if (melee) return true;
    if (e.src === 'skill') {
      const el = trialBurst(skillElement(cast));
      if (el === 'spark') return this.trialPlay('spark', to.x, middle, { delay: chainStep(jumps.get(e.by) ?? 0, this.reduced).delay });
      if (el) return this.trialPlay(el, to.x, to.y, { size: 0.85 });
      return !defOf(by).shot && this.trialSlash(e.by, e.to, 0.85, e.heavy || share > 0.3);
    }
    const shot = defOf(by).shot;
    const land = shot ? trialLanding(missileOf(shot, defOf(by).name)) : undefined;
    if (!land) return false;
    const from = this.sprites.get(e.by);
    const size = land.size * (e.crit ? 1.3 : 1);
    if (land.clip === 'bite') return this.trialPlay('bite', to.x, middle, { size, turn: from ? Math.atan2(middle - (from.y - from.tall * 0.5), to.x - from.x) : 0 });
    return this.trialPlay(land.clip, to.x, land.clip === 'fire' ? to.y - 4 : middle, { size });
  }

  /** The trial's lightning from one point to another: a strip cut to about its length, turned along it. */
  private trialBolt(x0: number, y0: number, x1: number, y1: number, delay = 0): boolean {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const cut = boltCut(len);
    const frames = this.trial.bolt(cut);
    if (!this.trial.on || !frames.length) return false;
    const sp = new Sprite(frames[0]);
    sp.anchor.set(0, 0.5);
    sp.position.set(x0, y0);
    sp.rotation = Math.atan2(y1 - y0, x1 - x0);
    sp.scale.set(len / cut, TRIAL_SCALE);
    sp.visible = false;
    this.root.addChild(sp);
    let t = -delay;
    this.items.push({
      view: sp,
      step: (dt) => {
        t += dt;
        const f = t < 0 ? null : trialFrame('bolt', t, this.reduced);
        sp.visible = f !== null;
        if (f !== null) sp.texture = frames[f];
        return t < 0 || f !== null;
      },
    });
    return true;
  }

  /** A missile of the trial's: along its arc, its tail no longer than the way it has come. */
  private trialShot(clip: TrialClip, frames: Texture[], to: UnitSprite, x0: number, y0: number, m: Missile, ms: number): void {
    const c = TRIAL_CELLS[clip];
    const sp = new Sprite(frames[0]);
    sp.anchor.set(c.ax, c.ay);
    this.root.addChild(sp);
    const scale = TRIAL_SCALE * (clip === 'arrow' ? 0.8 : 0.72);
    const place = (f: number): [number, number] => {
      const [x1, y1] = [to.x, to.y - to.tall * 0.45];
      return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f - Math.sin(Math.PI * f) * (m.arc.min + Math.hypot(x1 - x0, y1 - y0) * m.arc.share)];
    };
    let t = 0;
    this.items.push({
      view: sp,
      step: (dt) => {
        t += dt;
        const f = Math.min(1, t / ms);
        const [x, y] = place(f);
        const [px, py] = place(Math.max(0, f - 0.05));
        const [nx, ny] = place(Math.min(1, f + 0.05));
        sp.position.set(x, y);
        sp.rotation = Math.atan2(ny - py, nx - px);
        sp.scale.set(scale * tailShare(Math.hypot(x - x0, y - y0), c.ax * c.w * scale), scale);
        sp.texture = frames[this.reduced ? 0 : Math.floor((t / TRIAL_TIME[clip].ms) * frames.length) % frames.length];
        return f < 1;
      },
    });
  }

  /** The trial's fire from the sky: its ball down on to the middle of the marked tiles as the count runs out, a great burst there and a
   *  smaller one on each corner's ground, under whoever stands nearer. */
  private trialMeteor(b: Battle, e: Extract<BattleEvent, { kind: 'area' }>, tiles: readonly { u: number; v: number }[], color: number, shower: boolean): void {
    const [cx, cy] = this.tilePos(b, e.u, e.v);
    const patch = this.alivePatch(b, tiles, color, 'fire');
    const frames = this.trial.frames('ball');
    const c = TRIAL_CELLS.ball;
    const sp = new Sprite(frames[0]);
    sp.anchor.set(c.ax, c.ay);
    this.root.addChild(sp);
    const fly = Math.min(e.ms, 520);
    const size = shower ? 0.8 : 1.35;
    sp.rotation = Math.atan2(230, -120);
    let t = 0;
    this.items.push({
      view: sp,
      step: (dt) => {
        t += dt;
        patch.strength = this.calm() ? 0.8 : 0.55 + 0.45 * Math.min(1, t / e.ms);
        const f = Math.max(0, 1 - (e.ms - t) / fly);
        sp.visible = f > 0 && f < 1 && !this.reduced;
        sp.position.set(cx + 120 * (1 - f), cy - 8 - 230 * (1 - f));
        sp.scale.set(TRIAL_SCALE * size);
        sp.texture = frames[Math.floor(t / 70) % frames.length];
        if (t < e.ms) return true;
        patch.destroy();
        const wide = shower ? 1 : 1.55;
        this.trialPlay('fire', cx, cy + 6, { size: wide, whole: true });
        // (whole, with whoever stands in it drawn again over it once the flash is past: SHOW-THROUGH)
        this.showThrough([cx - 50 * wide, cy - 84 * wide, cx + 50 * wide, cy + 12], TRIAL_TIME.fire.ms, 0, true);
        for (const q of tiles) if (Math.abs(q.u - e.u) === 1 && Math.abs(q.v - e.v) === 1) this.trialStand(b, 'fire', q.u, q.v, { size: 0.6, delay: this.reduced ? 0 : 60 });
        if (!this.calm()) this.stopLeft = Math.max(this.stopLeft, 34);
        this.trauma = Math.min(1, this.trauma + (shower ? 0.35 : 0.6));
        return false;
      },
    });
  }

  /** One of the trial's clips standing on a tile's own ground, under whoever stands there and nearer: ice breaking out of it, or
   *  (`live`) fire that burns on. */
  private trialStand(b: Battle, clip: 'frost' | 'fire', u: number, v: number, o: { size: number; delay: number; live?: () => boolean }): void {
    const frames = this.trial.frames(clip);
    if (!tileAt(b.board, u, v) || !frames.length) return;
    const c = TRIAL_CELLS[clip];
    const [x, y] = this.tilePos(b, u, v);
    const sp = new Sprite(frames[0]);
    sp.anchor.set(c.ax, c.ay);
    // (turned about on every other tile, so a patch is not one picture stamped nine times)
    sp.scale.set(TRIAL_SCALE * o.size * ((u + v) % 2 ? -1 : 1) * (1 + ((u * 7 + v * 3) % 5) * 0.04), TRIAL_SCALE * o.size * (1 + ((u * 5 + v * 11) % 5) * 0.05));
    sp.position.set(x, y + 3);
    sp.visible = false;
    this.groundOf(u, v).addChild(sp);
    let t = -o.delay;
    let out = 0;
    this.items.push({
      view: sp,
      step: (dt) => {
        t += dt;
        if (t < 0) return true;
        if (!o.live) {
          const f = trialFrame(clip, t, this.reduced);
          if (f === null) return false;
          sp.visible = true;
          sp.texture = frames[f];
          return true;
        }
        if (out || !o.live()) out += dt;
        const { frames: round, ms } = TRIAL_BURN;
        const step = Math.floor(t / ms) + u * 3 + v;
        sp.visible = true;
        sp.texture = frames[this.reduced ? round[1] : t < ms ? 0 : out ? Math.min(8, 5 + Math.floor(out / 90)) : round[step % round.length]];
        // (lower under a fighter standing in it)
        sp.alpha = b.units.some((f) => f.alive && f.u === u && f.v === v) ? 0.6 : 0.95;
        return out < 330;
      },
    });
  }

  /** HIT-SPARKS: the rendered spark of a landing at (x, y) on a fighter (`hitSpark`): for the rule's brief flash it is over the body
   *  as it is, then it goes on under the ON-FIGHTER rule (thin over the body, whole behind it). False when its clip is not held:
   *  the caller plays the painted spark. */
  private bfxHit(kind: HitKind, el: Element, x: number, y: number, share: number): boolean {
    const h = hitSpark(kind, el, share);
    return !!h && this.bfxFlash(h.key, x, y, h.size, h.ms);
  }

  /** A small quick clip on a fighter, its middle at (x, y) (a hit's spark, a swing's stroke): for the rule's brief flash it is over the
   *  body as it is, then it goes on under the ON-FIGHTER rule. `turn` turns it and `mirror` flips it (a stroke to the left); `stretch`
   *  lengthens it along its own line, and it waits `delay` ms. False when the clip is not held. */
  private bfxFlash(key: string, x: number, y: number, size: number, ms: number, turn = 0, mirror = false, stretch = 1, delay = 0): boolean {
    const c = bfxClip(key);
    const frames = bfxFrames(key);
    if (!c || !frames.length) return false;
    const scale = BFX_SCALE * size;
    const per = ms / frames.length;
    const pose = { x, y, scale, ...(turn ? { rotation: turn } : {}), ...(mirror || stretch !== 1 ? { stretchX: (mirror ? -1 : 1) * stretch } : {}), ...(delay ? { delay } : {}) };
    if (this.reduced) {
      this.particles.spawn({ ...pose, frames: [frames[c.hold]], frameMs: ms, life: ms, prio: true, bare: true });
      return true;
    }
    const first = Math.max(1, Math.min(frames.length - 1, Math.round(UNDER.FLASH_MS / per)));
    this.particles.spawn({ ...pose, frames: frames.slice(0, first), frameMs: per, life: first * per, prio: true, solid: true, bare: true });
    this.particles.spawn({ ...pose, frames: frames.slice(first), frameMs: per, life: (frames.length - first) * per, delay: delay + first * per, prio: true });
    return true;
  }

  /** SHOW-THROUGH (`onFighterRules.ts`): a picture covering the world box `box` for `life` ms, after `delay`, stands over whoever is
   *  among it: each such living fighter is drawn again over it, so it is seen through the picture. One copy a fighter: a second
   *  picture over the same fighter only lengthens its copy's stay. */
  private showThrough(box: readonly [number, number, number, number], life: number, delay = 0, fight = false, noFlash = false): void {
    const list = fight ? this.fightThroughs : this.throughs;
    for (const s of this.sprites.values()) {
      if (!s.unit.alive || !amongPicture(s.x, s.y, s.tall, box)) continue;
      const had = list.find((h) => h.id === s.unit.id);
      if (had) {
        // (it stays to the later end; if it has not begun, it begins with the earlier picture)
        const end = Math.max(had.life - had.t, delay + life);
        if (had.t < 0) had.t = Math.max(had.t, -delay);
        had.life = had.t + end;
        had.noFlash ||= noFlash;
        continue;
      }
      const sp = new Sprite();
      sp.alpha = 0;
      (fight ? this.throughLayer : this.momentBodies).addChild(sp);
      list.push({ id: s.unit.id, sp, t: -delay, life, noFlash });
    }
  }

  private stepThrough(list: BodyCopy[], dt: number): typeof list {
    return list.filter((h) => {
      h.t += dt;
      const s = this.sprites.get(h.id);
      if (h.t >= h.life || !s || !s.unit.alive || h.sp.destroyed) {
        if (!h.sp.destroyed) h.sp.destroy();
        return false;
      }
      s.mirrorBody(h.sp);
      h.sp.alpha = throughAlpha(h.t, h.life, this.reduced || h.noFlash);
      return true;
    });
  }

  /** ON-FIGHTER: move the layers under the fighters' bodies on; one whose fighter has gone (its view destroyed, and the layer with
   *  it) is dropped. */
  private stepUnder(among: Map<Container, Particles>, dt: number, rest = false): void {
    for (const [layer, p] of among) {
      if (layer.destroyed || p.root.destroyed) among.delete(layer);
      else {
        p.step(dt);
        // (`rest`: a layer with nothing playing or lying on it is not drawn, so its cut costs nothing while it is empty)
        if (rest) layer.visible = p.busy || layer.children.length > (layer.mask ? 2 : 1);
      }
    }
  }

  /** ROW-UNDER: the layers an ultimate's copy under a fighter is laid on, for a picture covering the world box `box`: one over each
   *  diagonal row of tiles the box touches, cut to that row's tile tops (so the row's fighters and the rows' behind are over it and
   *  every tile is under it), and one behind the whole board for what stands above its far edge. Empty where the board gives no
   *  rows: the caller keeps to the fighter's own layer. */
  private rowUnder(box: readonly [number, number, number, number]): Particles[] {
    return this.rowLayers(box).map((layer) => this.underAt(layer, this.rowLows));
  }

  /** The board's tiles for the rows' cuts (each one's row, its top's middle and its height), kept for the board and the frame it
   *  lies in: a bit is laid on the rows many times a frame. */
  private rowTiles: { board: Board; frame: Frame; tiles: { depth: number; x: number; y: number; h: number }[]; low: number; far: number } | null = null;

  /** ROW-UNDER: the layers themselves, for a picture covering the world box `box`: the one behind the whole board first, then one
   *  over each row the box touches, each cut to its row's columns. Empty where the board gives no rows. */
  private rowLayers(box: readonly [number, number, number, number]): Container[] {
    const board = this.lastBoard;
    if (!board) return [];
    let had = this.rowTiles;
    if (!had || had.board !== board || had.frame !== getFrame()) {
      const tiles: { depth: number; x: number; y: number; h: number }[] = [];
      for (let v = 0; v < board.d; v++)
        for (let u = 0; u < board.w; u++) {
          const t = tileAt(board, u, v);
          if (!t) continue;
          const [x, y] = at(u, v, t.h);
          tiles.push({ depth: depth(u, v), x, y, h: t.h });
        }
      had = this.rowTiles = { board, frame: getFrame(), tiles, low: Math.min(...tiles.map((t) => t.h)), far: Math.min(...tiles.map((t) => t.depth)) };
    }
    const { tiles, low, far } = had;
    if (!tiles.length) return [];
    const back = this.groundRow(behindRow(far));
    if (!back) return [];
    const out: Container[] = [back];
    for (const d of rowsUnder(tiles, box, TW, TH)) {
      const layer = this.groundRow(d);
      if (!layer) continue;
      let cut = this.rowBoxes.get(d);
      if (!cut || cut.box.destroyed || cut.box.parent !== layer || cut.board !== board) {
        if (cut && !cut.box.destroyed) cut.box.destroy({ children: true });
        const box = new Container();
        const mask = new Graphics();
        // (each column's top and its near sides down to the lowest ground, `rowCut`)
        for (const t of tiles) if (t.depth === d) mask.poly(rowCut(t.x, t.y, (t.h - low) * HH + FOOT, TW, TH));
        mask.fill(0xffffff);
        box.addChild(mask);
        box.mask = mask;
        layer.addChild(box);
        cut = { box, board };
        this.rowBoxes.set(d, cut);
      }
      out.push(cut.box);
    }
    return out;
  }

  /** ON-FIGHTER: the moment's layer in a fighter's own layer under its body (`UnitView.underLayer`). */
  private underAt(layer: Container, among: Map<Container, Particles> = this.unders): Particles {
    let p = among.get(layer);
    if (!p || p.root.destroyed) {
      p = new Particles();
      p.cap = 40;
      layer.addChild(p.root);
      among.set(layer, p);
    }
    return p;
  }

  private ultimateReady(kind: string, stage: UltStageName): boolean {
    if (hasUltimatePaint(kind)) return true;
    const key = ultBfx(kind, stage, ultWeight(kind));
    return !!key && !!bfxFrames(key).length;
  }

  /** A hero's painted stage or its fallback sheet on the moment's layer (which runs while the fight is held), the
   *  middle of its tile at (x, y), played once across `ms` (the stage's length; a strike plays at its own pace when none is given). A light's
   *  soft glow goes under it. Reduced motion holds its one readable frame. False when the kind has no sheet or it has not loaded. */
  private bfxUlt(kind: string, stage: UltStageName, x: number, y: number, ms?: number, size = 1, delay = 0, on?: { id: number }, flash = true): boolean {
    const key = ultBfx(kind, stage, ultWeight(kind));
    const c = key ? bfxClip(key) : undefined;
    const life = ms ?? c?.ms ?? 1300;
    const paint = paintedUltimate(kind, stage, life, size, delay, this.reduced, saverOn(), !flash);
    if (paint) {
      const { side, top, bottom } = paintBounds(paint.width);
      paint.view.position.set(x, y);
      this.moment.root.addChild(paint.view);
      this.momentPaint.push(paint);
      this.showThrough([x - side, y - top, x + side, y + bottom], life, delay, false, !flash);
      if (stage !== 'aftermath') this.bfxLit.push({ x, y: y - top * 0.4, r: side, left: life + delay });
      return true;
    }
    const frames = key ? bfxFrames(key) : [];
    if (!key || !c || !frames.length) return false;
    const held = this.reduced ? [frames[c.hold]] : frames;
    const [cx, cy] = bfxCentre(c, x, y, size);
    // (ON-FIGHTER: a clip played on a fighter (`on`) must leave its body readable. It is drawn at its full strength
    // UNDER the fighter's body, in the fighter's own layer, and over the fighter only as thinly as its measured cover of a body allows
    // (`overAlpha`): so it is seen all round the body and behind it, and the body through it)
    const cover = on ? BODY_COVER[key] : undefined;
    const thin = cover === undefined ? 1 : overAlpha(cover);
    const glows = bfxBudget(saverOn()).glow ? bfxGlows(key) : [];
    if (c.g && glows.length) {
      const k = BFX_GLOW_SCALE * size;
      this.moment.spawn({ frames: this.reduced ? [glows[c.hold]] : glows, x: x + (c.g.w / 2 - c.g.ax) * k, y: y + (c.g.h / 2 - c.g.ay) * k, scale: k, frameMs: life / held.length, life, add: true, alpha: BFX_GLOW_ALPHA * thin, prio: true, half: 1, ...(delay ? { delay } : {}) });
    }
    // (the aftermath lies over those it struck for a second or two, so it is drawn thinner: they show through it)
    const base = stage === 'aftermath' ? ULT_BFX.AFTER_ALPHA : 1;
    const bit = { frames: held, x: cx, y: cy, scale: BFX_SCALE * size, frameMs: life / held.length, life, prio: true, solid: stage !== 'aftermath', half: Math.min(c.w, c.h) * BFX_SCALE * size * 0.42, ...(delay ? { delay } : {}) };
    // (the fighter's own layer under its body, in the fighter's space: its feet the origin, its size the scale)
    const host = on && thin < 1 ? this.sprites.get(on.id) : undefined;
    if (host) {
      const ring = stage === 'strike' && SHOWCASES[kind] ? beatBfx('ring', SHOWCASES[kind].el) : undefined;
      const rc = ring ? bfxClip(ring) : undefined;
      const rf = ring ? bfxFrames(ring) : [];
      // (ROW-UNDER, the flat-only rule: the strike's own clip rises (flames, pillars), and on the ground's rows a rising picture
      // stands up the screen over the fighters of the rows behind. So the clip and its glow are in this fighter's own layer under
      // its body, and only what lies flat goes on the rows: the ring at the feet, and a clip made to lie on the ground)
      const k = host.root.scale.x || 1;
      const own = this.underAt(host.underLayer());
      const lies = c.layer === 'ground' ? this.rowUnder(bfxBox(c, x, y, size * UNDER.SIZE)) : [];
      // (behind the body it is a little larger than itself and keeps its glow: strength there costs the body nothing, `UNDER`)
      const grown = (UNDER.SIZE * BFX_SCALE * size) / k;
      const [ux, uy] = bfxCentre(c, x, y, size * UNDER.SIZE);
      for (const under of lies.length ? lies : [own]) {
        const [ok, ox, oy] = lies.length ? [1, 0, 0] : [k, host.root.x, host.root.y];
        if (c.g && glows.length) {
          const gk = (BFX_GLOW_SCALE * size * UNDER.SIZE) / ok;
          under.spawn({ frames: this.reduced ? [glows[c.hold]] : glows, x: (x - ox) / ok + (c.g.w / 2 - c.g.ax) * gk, y: (y - oy) / ok + (c.g.h / 2 - c.g.ay) * gk, scale: gk, frameMs: life / held.length, life, add: true, alpha: BFX_GLOW_ALPHA, prio: true, half: 1, ...(delay ? { delay } : {}) });
        }
        under.spawn({ ...bit, x: (ux - ox) / ok, y: (uy - oy) / ok, scale: lies.length ? grown * k : grown, half: bit.half / ok, alpha: base });
      }
      // (a strike lands with a bright ring of its element on the ground at the fighter's feet: flat, so on the ground's rows, under
      // every fighter and whole; in the fighter's own layer where the board gives no rows)
      if (rc && rf.length) {
        const reach = (Math.max(rc.w, rc.h) * UNDER.RING * BFX_SCALE) / 2;
        const rows = this.rowUnder([host.root.x - reach, host.root.y - reach, host.root.x + reach, host.root.y + reach]);
        for (const under of rows.length ? rows : [own]) {
          const rs = (UNDER.RING * BFX_SCALE) / (rows.length ? 1 : k);
          const [fx, fy] = rows.length ? [host.root.x, host.root.y] : [0, 0];
          under.spawn({ frames: this.reduced ? [rf[rc.hold]] : rf, x: fx + (rc.w / 2 - rc.ax) * rs, y: fy + (rc.h / 2 - rc.ay) * rs, scale: rs, frameMs: rc.ms / rf.length, life: rc.ms, prio: true, solid: true, half: 1, alpha: 1, ...(delay ? { delay } : {}) });
        }
      }
      // (and for its first moment the clip is over the body at full strength: the rule's brief flash, `UNDER.FLASH_MS`)
      // (once: a long wind-up gathers twice and a showcase plays its hero's wind-up on the caster again, and each playing began
      // with the flash, so a tall wind-up hid its caster whole two or three times in a show. Only the first beginning flashes: `flash`)
      if (!this.reduced && flash) {
        const n = Math.max(1, Math.ceil(UNDER.FLASH_MS / (life / held.length)));
        this.moment.spawn({ ...bit, frames: held.slice(0, n), frameMs: UNDER.FLASH_MS / n, life: UNDER.FLASH_MS, alpha: base, solid: true });
      }
    }
    this.moment.spawn({ ...bit, alpha: base * thin });
    // (SHOW-THROUGH: a strike not played on one fighter is a picture in the midst, standing over whoever is among it: they are drawn
    // again over it, so none is hidden)
    if (stage === 'strike' && !host) this.showThrough(bfxBox(c, x, y, size), life, delay);
    // (the moment's dim is lifted over a wind-up and a strike while they play, so they are seen at full strength and not through it: `momentLights`)
    if (stage !== 'aftermath') this.bfxLit.push({ x: cx, y: cy, r: Math.max(c.w, c.h) * BFX_SCALE * size * ULT_BFX.LIGHT, left: life + delay });
    return true;
  }

  /** Echoes can address a fighter directly. A repeated aim on the same tile needs only one burst. */
  private swarmSpots(b: Battle, spots: readonly ({ unit: number } | { u: number; v: number })[]): [number, number][] {
    const centres: [number, number][] = [];
    for (const s of spots) {
      const at = 'unit' in s ? this.sprites.get(s.unit) : undefined;
      if ('unit' in s && !at) continue;
      const [x, y] = 'unit' in s ? [at!.x, at!.y] : this.tilePos(b, s.u, s.v);
      if (!centres.some(([px, py]) => x === px && y === py)) centres.push([x, y]);
    }
    return centres;
  }

  /** The blow lands (ULT-EPIC): a huge burst of the element on each spot (the kit's painted burst when there, else the strongest painted
   *  burst of the element the game has, or the pack's, drawn big), a shock ring along the ground, and a hard shake once the freeze lets go
   *  (none with the screen kept still). Spots are fighters (by id) or tiles. */
  ultImpact(b: Battle, el: Element, spots: readonly ({ unit: number } | { u: number; v: number })[], size = 1, kind?: string, touched?: { struck: readonly number[]; helped: readonly number[]; tiles: readonly { u: number; v: number }[] }): void {
    if (kind === 'wizard') {
      const width = 152 * size;
      // (the rocks the sky beat left coming down land now, each into its burst)
      for (const rock of this.swarmRocks) rock.land();
      this.swarmRocks = [];
      for (const [x, y] of this.swarmSpots(b, spots)) {
        meteorBurst(this.moment, x, y, width, this.reduced, saverOn());
        this.showThrough([x - width / 2, y - width, x + width / 2, y + 10], 640);
        // (PAINTED-MAGIC merge: the dim lifts wide round the swarm's landing, as it does round a rendered strike sheet)
        this.bfxLit.push({ x, y: y - width / 3, r: width * METEOR_LIGHT, left: 900 });
      }
      this.trauma = Math.max(this.trauma, ULT_EPIC.SHAKE * size);
      return;
    }
    // All three stage sources use the existing hit, ally, tile and line placement rules.
    if (kind && this.ultimateReady(kind, 'strike')) {
      const place = ultPlace(kind);
      const me = b.units.find((u) => u.side === 'hero' && u.def === kind && u.alive);
      const caster = me ? this.sprites.get(me.id) : undefined;
      // (ULT-AUDIT: a strike on each one the ability touched has its own spots: the friends it helped, the tiles it took, `ultSpots`)
      // (what the cast's events do not say, the fight does: a blessing with no heal in it (a shield, a filled pool) is on every living
      // friend; a wall's tiles are the ones the caster's wall stands on now)
      const friends = () => b.units.filter((u) => u.side === 'hero' && u.alive && u.owner === undefined && u.id !== me?.id).map((u) => u.id);
      const walled = () => (b.walls ?? []).filter((w) => w.by === me?.id && w.until > b.t).map((w) => ({ u: w.i % b.board.w, v: Math.floor(w.i / b.board.w) }));
      // (and what the caster called up arrives where each of them stands: a beast for each wolf)
      const called = () => b.units.filter((u) => u.owner === me?.id && u.alive).map((u) => u.id);
      const all = touched && {
        struck: place === 'each' && !touched.struck.length ? called() : touched.struck,
        helped: (place === 'friends' || place === 'tiles') && !touched.helped.length ? friends() : touched.helped,
        tiles: place === 'tiles' && !touched.tiles.length ? walled() : touched.tiles,
      };
      const own = place !== 'one' && place !== 'self' && all && me && size >= 1 ? ultSpots(place, all, me.id, saverOn() ? ULT_BFX.SPOTS_SAVER : ULT_BFX.SPOTS) : spots;
      const at: [number, number][] = [];
      const tileOf = new Map<string, { id: number }>();
      for (const s of own) {
        const sp = 'unit' in s ? this.sprites.get(s.unit) : undefined;
        // (one that has fallen and gone from the board is struck where it fell: the blow that ended the fight lands on the fallen)
        const fell = 'unit' in s && !sp ? b.units.find((u) => u.id === s.unit) : undefined;
        if ('unit' in s && !sp && !fell) continue;
        at.push(sp ? [sp.x, sp.y] : fell ? this.tilePos(b, fell.u, fell.v) : this.tilePos(b, (s as { u: number; v: number }).u, (s as { u: number; v: number }).v));
        // (ON-FIGHTER: the fighter each spot is, for the layer under its body)
        const [px, py] = at[at.length - 1];
        if (sp) tileOf.set(`${px},${py}`, sp.unit);
      }
      // (ULT-AUDIT: what the ability leaves hanging over its caster for as long as it lasts: the black sun of Vael's totality)
      const lasts = ULT_LASTS[kind];
      if (lasts && caster && me && size >= 1) {
        const until = b.t + lasts.ms;
        const over = (): [number, number] => {
          const sp = this.sprites.get(me.id);
          return sp ? [sp.x, sp.y] : [caster.x, caster.y];
        };
        this.bfxRound(lasts.clip, this.sprites.get(me.id), over, () => b.t < until && me.alive && b.phase === 'fight');
      }
      if (place === 'self') {
        // (ULT-AUDIT: an aura, a ward, a transformation, a pull: it plays round the caster, once; its further bursts add nothing there)
        if (caster && size >= 1) this.bfxUlt(kind, 'strike', caster.x, caster.y, undefined, 1, 0, caster.unit);
        // (and each foe it struck is shaken by a small ring as the strike's own ring reaches it: `ULT_EXTRA.touch`)
        const touch = ULT_EXTRA[kind]?.touch;
        if (touch && caster && size >= 1) for (const [x, y] of at) this.bfxBeat(touch, el, x, y, { delay: touchDelay(Math.hypot(x - caster.x, y - caster.y)) });
      } else if (place !== 'one') {
        // (ULT-AUDIT: a heal on each friend healed, a mark on each foe marked, a flurry's cut on each foe cut, a wall's slab on each tile
        // it blocks: a strike on every one the ability touched, not one great one in their midst. Where the ability is carried from the
        // caster (a healer's light, the Gorgon's gaze), a line runs out to each first and the strike lands as it arrives)
        const linked = ultLinked(kind) && caster && size >= 1;
        const shown = at.slice(0, saverOn() ? ULT_BFX.SPOTS_SAVER : ULT_BFX.SPOTS);
        if (place === 'line' && caster && size >= 1) {
          // (a breath or a cut down a line runs out from the caster: the nearest spot first, each a little later and larger)
          const run = lineRun(shown, caster.x, caster.y);
          // (`ULT_EXTRA`: foam along the ground down the whole line ahead of the strike, and a burst of spray where the caster lands)
          const extra = ULT_EXTRA[kind];
          if (extra?.wake && run.length) {
            const a1 = shown[run[run.length - 1].i];
            beatLine(caster.x, caster.y, a1[0], a1[1]).forEach(([px, py], i) => this.bfxBeat(extra.wake!, el, px, py, { delay: i * BEAT_LINE.LAG, mult: ULT_EXTRA_AT.WAKE_SIZE }));
          }
          if (extra?.land) this.bfxBeat(extra.land, el, caster.x, caster.y, { mult: ULT_EXTRA_AT.LAND_SIZE });
          // (EMIT-POINTS: a breath leaves the mouth. Small flames are blown outwards from the caster's mouth along the line, growing, each
          // turned the way the breath goes, and the line's own flames follow them; `mouthRun`)
          const mouth = caster.mouthPoint();
          // (at the mouth's own height all the way, reaching over the line's third spot or its last: `streamSpot`)
          const reach = streamSpot(run.length);
          const far = run.length ? shown[run[reach].i] : undefined;
          const wait = mouth && far ? this.breathRun(mouth, far[0], far[1] - (caster.y - mouth[1]), el) : null;
          if (wait !== null) {
            // (each spot of the line lights as the stream passes over it, and those beyond it one after another: `lineLight`)
            run.forEach((r, n) => this.bfxUlt(kind, 'strike', shown[r.i][0], shown[r.i][1], undefined, r.size, lineLight(n, reach, wait, ULT_LINE.LAG)));
          } else for (const r of run) this.bfxUlt(kind, 'strike', shown[r.i][0], shown[r.i][1], undefined, r.size, r.delay);
        } else for (const [x, y] of shown) {
          const far = linked && Math.hypot(x - caster.x, y - caster.y) > 8;
          // (EMIT-POINTS: the line runs out from where the ability leaves the caster: its ultimate's own point (the Gorgon's eyes), else
          // its shot's or cast's (a healer's hand or staff, the Gunslinger's muzzle); from its feet where it has neither, as before)
          if (far) beatLine(...this.ultFrom(caster), x, y).forEach(([px, py], i) => this.bfxBeat(ultLinkClip(kind), el, px, py, { delay: i * BEAT_LINE.LAG }));
          this.bfxUlt(kind, 'strike', x, y, undefined, size >= 1 ? 1 : 0.7, far ? ULT_LINK_MS : 0, tileOf.get(`${x},${y}`));
          // (ART-WIRE-SMALL: Death Denied's guardian of light catches each friend it holds, as its light arrives)
          const friend = kind === 'ilyra' && size >= 1 ? tileOf.get(`${x},${y}`) : undefined;
          const held = friend && this.sprites.get(friend.id);
          if (held) this.guardianOver(held, far ? ULT_LINK_MS : 0);
        }
      } else if (at.length && size >= 1) {
        // (the blow itself is one great strike, four tiles and more across, at the middle of what it struck: it covers them all, where a
        // strike on each would be five of them piled on one another)
        this.bfxUlt(kind, 'strike', at.reduce((n, p) => n + p[0], 0) / at.length, at.reduce((n, p) => n + p[1], 0) / at.length);
      } else {
        // (a further burst of a flurry or a storm: the same strike, smaller, on each of the next few it struck)
        for (const [x, y] of at.slice(0, saverOn() ? 1 : ULT_BFX.SPOTS)) this.bfxUlt(kind, 'strike', x, y, undefined, ULT_BFX.ECHO);
      }
      this.trauma = Math.max(this.trauma, ULT_EPIC.SHAKE * size);
      return;
    }
    const tint = ULT_TINT[el];
    const has = (key: string) => spellFrames(key).length > 0;
    const part = burstPart(el, has);
    for (const s of spots) {
      let x: number;
      let y: number;
      let lift: number;
      if ('unit' in s) {
        const sp = this.sprites.get(s.unit);
        if (!sp) continue;
        [x, y, lift] = [sp.x, sp.y, sp.tall * 0.45];
      } else {
        [x, y] = this.tilePos(b, s.u, s.v);
        lift = 18;
      }
      // (the painted burst, about four tiles across, standing on the ground when it is painted that way)
      // (`size`: a further burst of a flurry or a storm is drawn smaller, ULT-EPIC 2)
      if (part) this.paintMoment(part, x, part.startsWith('ult-burst') ? y - lift : y - (spellAnchorY(part) > 0.8 ? 0 : lift), (part.startsWith('ult-burst') ? 4 : 3.2) * size, { foot: spellAnchorY(part) > 0.8, frameMs: 65 });
      else impactBurst(this.moment, el, x, y - lift, 3.2 * size, true);
      // (the pack's nova and its ring on the ground under it, in the element's colour)
      play(this.moment, packKey(el, 'nova'), x, y - lift, { scale: 3.4 * size, frameMs: 70, alpha: 0.75, tint });
      play(this.moment, packKey(el, 'wave'), x, y, { scale: 5 * size, frameMs: 80, add: false, alpha: 0.7, tint });
    }
    this.trauma = Math.max(this.trauma, ULT_EPIC.SHAKE * size);
  }

  /** ULT-EPIC 2: the aftermath of an ultimate's blow, on the moment's layer: dust rolling off each spot along the ground and motes of the
   *  element drifting up from it for `ms`, so the board settles rather than snapping back. Still with the screen kept calm: a single
   *  soft puff at each spot. */
  ultAfter(b: Battle, el: Element, spots: readonly ({ unit: number } | { u: number; v: number })[], ms: number, kind?: string): void {
    if (kind === 'wizard') {
      for (const [x, y] of this.swarmSpots(b, spots)) {
        for (const layer of this.rowUnder([x - 56, y - 22, x + 56, y + 22]))
          coolingRock(layer, x, y, 112, ms, this.reduced);
      }
      return;
    }
    // Apply remnants on the same moment clock, including a delayed landing.
    if (kind && this.ultimateReady(kind, 'aftermath')) {
      for (const s of spots.slice(0, saverOn() ? ULT_BFX.SPOTS_SAVER : ULT_BFX.SPOTS)) {
        const at = 'unit' in s ? this.sprites.get(s.unit) : undefined;
        if ('unit' in s && !at) continue;
        const [x, y] = at ? [at.x, at.y] : this.tilePos(b, (s as { u: number; v: number }).u, (s as { u: number; v: number }).v);
        this.bfxUlt(kind, 'aftermath', x, y, ms, 1, 0, at?.unit);
      }
      return;
    }
    const tint = ULT_TINT[el];
    const calm = this.calm();
    for (const s of spots) {
      let x: number;
      let y: number;
      if ('unit' in s) {
        const sp = this.sprites.get(s.unit);
        if (!sp) continue;
        [x, y] = [sp.x, sp.y];
      } else [x, y] = this.tilePos(b, s.u, s.v);
      this.moment.spawn({ frames: VFX.dustWhite, x, y: y - 4, scale: 1.5, life: ms * 0.7, vy: -0.008, grow: calm ? 0 : 0.0006, alpha: 0.5 });
      if (calm) continue;
      for (const dir of [-1, 1]) this.moment.spawn({ frames: VFX.dustWhite, x: x + dir * 10, y: y - 2, scale: 1.1, life: ms * 0.6, vx: dir * 0.03, vy: -0.004, grow: 0.0008, alpha: 0.45 });
      for (let i = 0; i < 5; i++)
        this.moment.spawn({ frames: VFX.sparkleLight, x: x + jitter(26), y: y - 6 + jitter(8), scale: 0.6, delay: (i * ms) / 8, life: ms * 0.45, vy: -0.035, tint, add: true, alpha: 0.85 });
    }
  }

  /** ULT-SHOW (`ultShow.ts`): one beat of an ultimate's showcase, drawn on the moment's layer (it runs while the fight is held), in the
   *  colours of its element (`el`). (x, y) is a fighter's feet or a tile's ground, `tall` its height; `to` a foe (a cut, a blow) or the far
   *  end (a dash, a hook). The painted toolkit's parts when they are there, else the pack's. */
  showBeat(kind: ShowBeat, x: number, y: number, o: { tall?: number; to?: { x: number; y: number; tall: number }; el?: Element; how?: 'bolt' | 'flame' | 'bullet'; hero?: string; prop?: boolean } = {}): void {
    const m = this.moment;
    const el = o.el ?? 'dark';
    const tint = ULT_TINT[el];
    const lift = (o.tall ?? 40) * 0.45;
    const budget = particleBudget(saverOn());
    m.density = budget.density;
    m.cap = budget.cap;
    if (o.hero === 'wizard' && kind === 'sky') {
      // (PAINTED-MAGIC merge: the rock stays in the sky, coming down, until the strike lands it: `ultImpact`)
      if (!this.reduced) {
        const rock = skyRock(x, y, y - this.view.y0, this.view.x1 - x);
        this.moment.root.addChild(rock.view);
        this.momentPaint.push(rock);
        this.swarmRocks.push(rock);
      }
      this.bfxLit.push({ x: x + 60, y: y - 120, r: 184, left: SHOW.SKY_TAIL });
      return;
    }
    const cue = o.hero && paintedBeat(m, o.hero, kind, x, y, o.to, this.reduced, saverOn(),
      SHOW.SKY_TAIL, (o.to?.y ?? y) - this.view.y0, Math.min(x - this.view.x0, this.view.x1 - x), o.prop);
    if (cue) {
      this.showThrough(cue.box, cue.life, cue.delay);
      this.trauma = Math.min(1, this.trauma + cue.shake);
      if (cue.shake || kind === 'sky') this.bfxLit.push({ x: cue.x, y: cue.y, r: cue.width * 0.72, left: cue.life + cue.delay });
      return;
    }
    // (BLENDER-FX: the beat as rendered clips, when its element's are loaded; else the painted parts and the pack's, below)
    if (this.bfxShowBeat(kind, x, y, el, o.to, o.how, o.hero)) return;
    const smoke = (n: number, s: number) => {
      for (let i = 0; i < n; i++) m.spawn({ frames: VFX.smokeDark, x: x + jitter(14), y: y - lift + jitter(10), scale: s, life: 650, vy: -0.035, grow: 0.0009, alpha: 0.85, delay: i * 25 });
    };
    const to = o.to;
    switch (kind) {
      case 'vanish':
        // (a puff of smoke where she stood and the painted swirl she goes out in; a bolt's flash for lightning)
        if (el === 'dark' || el === 'blood') {
          if (!this.paintOnce(PAINT.blinkOut, x, y - lift, { layer: m })) play(m, packKey('dark', 'smoke'), x, y - lift, { scale: 1.6, frameMs: 55 });
          smoke(4, 1.5);
        } else {
          play(m, packKey(el, 'nova'), x, y - lift, { scale: 1.8, frameMs: 50 });
          play(m, packKey(el, 'puff'), x, y - lift, { scale: 1.6, frameMs: 55 });
        }
        return;
      case 'appear':
        if (el === 'dark' || el === 'blood') {
          if (!this.paintOnce(PAINT.blinkIn, x, y - lift, { layer: m })) play(m, packKey('dark', 'puff'), x, y - lift, { scale: 1.6, frameMs: 55 });
          smoke(2, 1.1);
        } else play(m, packKey(el, 'strike'), x, y - lift, { scale: 1.8, frameMs: 50 });
        return;
      case 'cut': {
        if (!to) return;
        const ty = to.y - to.tall * 0.5;
        // (the cut across the foe: the painted slash streak through it and the crossed slash on it, a spray, a jolt of the screen)
        const dx = to.x - x || 1;
        if (!this.paintAlong(PAINT.slash, to.x - dx * 0.7, ty - 6, to.x + dx * 0.5, ty + 6, { layer: m })) play(m, packKey(el, 'slash'), to.x, ty, { scale: 2.2, frameMs: 40 });
        this.paintOnce(PAINT.slashHit, to.x, ty, { layer: m, delay: 50 });
        play(m, packKey(el, 'hit'), to.x, ty, { scale: 1.8, frameMs: 45, delay: 40, tint });
        for (let i = 0; i < 3; i++) m.spawn({ frames: VFX.puffBlood, x: to.x + jitter(8), y: ty + jitter(8), scale: 0.9, life: 380, vx: Math.sign(dx) * 0.06, vy: -0.03, delay: 40 + i * 30 });
        this.trauma = Math.min(1, this.trauma + 0.22);
        return;
      }
      case 'blow': {
        if (!to) return;
        const ty = to.y - to.tall * 0.5;
        play(m, packKey(el, 'hit'), to.x + jitter(6), ty + jitter(6), { scale: 1.3, frameMs: 40, tint });
        this.puffAtOn(m, to.x + jitter(6), ty + jitter(6), 0.7);
        this.trauma = Math.min(1, this.trauma + 0.06);
        return;
      }
      case 'dash': {
        // (a streak of speed along the run, after-images and the dust it kicks up)
        if (!to) return;
        if (!this.paintAlong(PAINT.dash, x, y - lift, to.x, to.y - lift, { layer: m })) play(m, packKey(el, 'slash'), (x + to.x) / 2, (y + to.y) / 2 - lift, { scale: 2.6, frameMs: 40 });
        for (let i = 0; i <= 4; i++) this.puffAtOn(m, x + ((to.x - x) * i) / 4, y + ((to.y - y) * i) / 4, 0.9);
        return;
      }
      case 'crash':
        // (a landing that cracks the ground: the element's explosion, the wave along the ground, dust, a hard shake)
        play(m, packKey(el, 'explosion'), x, y - lift, { scale: 3.2, frameMs: 60 });
        play(m, packKey('earth', 'wave'), x, y, { scale: 5.5, frameMs: 80, add: false, alpha: 0.8 });
        for (let i = 0; i < 6; i++) this.puffAtOn(m, x + jitter(34), y + jitter(14), 1.3);
        this.trauma = Math.min(1, this.trauma + 0.5);
        return;
      case 'hook': {
        // (the hook's line thrown out to the foe, and its grip)
        if (!to) return;
        if (!this.paintAlong(PAINT.tether, x, y - lift, to.x, to.y - lift, { layer: m })) play(m, packKey('dark', 'slash'), (x + to.x) / 2, (y + to.y) / 2 - lift, { scale: 2, frameMs: 40 });
        this.paintOnce(PAINT.grip, to.x, to.y - lift, { layer: m, delay: 180 });
        return;
      }
      case 'shot': {
        // (a shot at a foe: a bolt down out of the cloud, a stream of flame along the line, or a muzzle's flash and a bullet's spark)
        if (!to) return;
        const ty = to.y - to.tall * 0.5;
        if (o.how === 'bolt') {
          play(m, packKey('lightning', 'strike'), to.x, to.y - 40, { scale: 3, frameMs: 45 });
          play(m, packKey('lightning', 'hit'), to.x, ty, { scale: 2, frameMs: 45, delay: 60 });
          this.trauma = Math.min(1, this.trauma + 0.2);
        } else if (o.how === 'flame') {
          for (let i = 1; i <= 6; i++) play(m, packKey('fire', 'flame'), x + ((to.x - x) * i) / 6, y - lift + ((ty - y + lift) * i) / 6, { scale: 1.6 + i * 0.12, frameMs: 55, delay: i * 35 });
          play(m, packKey('fire', 'explosion'), to.x, ty, { scale: 1.8, frameMs: 55, delay: 220 });
        } else {
          play(m, packKey('fire', 'hit'), x + Math.sign(to.x - x || 1) * 10, y - lift, { scale: 1, frameMs: 35 });
          play(m, packKey(el, 'hit'), to.x, ty, { scale: 1.5, frameMs: 40, delay: 70, tint });
          this.puffAtOn(m, to.x, ty, 0.6);
          this.trauma = Math.min(1, this.trauma + 0.1);
        }
        return;
      }
      case 'cloud':
        // (a storm cloud gathers over the caster and flickers)
        for (let i = 0; i < 6; i++) m.spawn({ frames: VFX.smokeDark, x: x + jitter(40), y: y - 110 + jitter(12), scale: 2.4, life: 2600, grow: 0.0003, alpha: 0.9, delay: i * 90 });
        play(m, packKey(el, 'vortex'), x, y - 110, { scale: 3.2, frameMs: 80, life: 2400, loop: true, alpha: 0.8 });
        play(m, packKey(el, 'strike'), x + 18, y - 70, { scale: 2, frameMs: 45, delay: 500 });
        return;
      case 'burn':
        // (a tile catching alight, burning on through the showcase)
        play(m, packKey('fire', 'flame'), x, y - 8, { scale: 1.8, frameMs: 70, life: 2200, loop: true });
        return;
      case 'snare': {
        // (vines snap tight round a foe)
        if (!to) return;
        play(m, packKey(el, 'spikes'), to.x, to.y - 4, { scale: 2, frameMs: 60 });
        play(m, packKey(el, 'hit'), to.x, to.y - to.tall * 0.5, { scale: 1.4, frameMs: 45, delay: 60, tint });
        return;
      }
      case 'stone': {
        // (stone creeps up a foe: grey dust rising round it and a crack of earth at its feet)
        if (!to) return;
        play(m, packKey('earth', 'spikes'), to.x, to.y - 2, { scale: 1.6, frameMs: 70, tint: 0x9a9a92 });
        for (let i = 0; i < 3; i++) m.spawn({ frames: VFX.puffSand, x: to.x + jitter(8), y: to.y - i * 10, scale: 1, life: 600, vy: -0.03, delay: i * 90, tint: 0xb8b8ae });
        play(m, packKey(el, 'hit'), to.x, to.y - to.tall * 0.5, { scale: 1.3, frameMs: 50, delay: 150 });
        return;
      }
      case 'smite': {
        // (the element strikes a foe: a pillar of it and a burst)
        if (!to) return;
        play(m, packKey(el, 'pillar'), to.x, to.y - 10, { scale: 1.6, frameMs: 55 });
        play(m, packKey(el, 'hit'), to.x, to.y - to.tall * 0.5, { scale: 1.8, frameMs: 45, delay: 40, tint });
        this.trauma = Math.min(1, this.trauma + 0.07);
        return;
      }
      case 'taunt': {
        // (a foe dragged round to face him: a line of light from it to him, and a ring on it)
        if (!to) return;
        if (!this.paintAlong(PAINT.tether, to.x, to.y - to.tall * 0.5, x, y - lift, { layer: m })) play(m, packKey(el, 'slash'), (x + to.x) / 2, (y + to.y) / 2 - lift, { scale: 1.6, frameMs: 45 });
        play(m, packKey(el, 'circle'), to.x, to.y - 2, { scale: 1.3, frameMs: 60, alpha: 0.85 });
        return;
      }
      case 'bless': {
        // (the blessing runs from the caster to an ally: a ribbon of the element, and sparkles rising off the ally)
        if (!to) return;
        if (!this.paintAlong(PAINT.swapLink, x, y - lift, to.x, to.y - to.tall * 0.5, { layer: m })) play(m, packKey(el, 'slash'), (x + to.x) / 2, (y + to.y) / 2 - lift, { scale: 1.6, frameMs: 45 });
        play(m, packKey(el, 'sparkle'), to.x, to.y - to.tall * 0.5, { scale: 1.8, frameMs: 60, delay: 120 });
        play(m, packKey(el, 'circle'), to.x, to.y - 2, { scale: 1.4, frameMs: 70, alpha: 0.8, delay: 120 });
        return;
      }
      case 'transform':
        // (the change bursts out of him: the element's nova and explosion, smoke rolling off, a hard jolt)
        play(m, packKey(el, 'explosion'), x, y - lift, { scale: 2.8, frameMs: 55 });
        play(m, packKey(el, 'nova'), x, y - lift, { scale: 3, frameMs: 60, delay: 60 });
        smoke(6, 1.8);
        this.trauma = Math.min(1, this.trauma + 0.35);
        return;
      case 'rise':
        // (a rock spire rising out of the ground)
        play(m, packKey('earth', 'spikes'), x, y - 4, { scale: 2.2, frameMs: 70 });
        this.puffAtOn(m, x, y, 1.1);
        this.trauma = Math.min(1, this.trauma + 0.05);
        return;
      case 'tunnel':
        // (the ground heaving where he goes under it)
        for (let i = 0; i < 3; i++) m.spawn({ frames: VFX.puffSand, x: x + jitter(10), y: y + jitter(4), scale: 1.2, life: 520, vy: -0.025, delay: i * 50 });
        play(m, packKey(el, 'puff'), x, y - 4, { scale: 1.2, frameMs: 60, alpha: 0.8 });
        this.trauma = Math.min(1, this.trauma + 0.04);
        return;
      case 'gather':
        // (power gathers at the caster's feet: a circle of the element and its gathering)
        play(m, packKey(el, 'circle'), x, y - 2, { scale: 2.6, frameMs: 80, life: 2400, loop: true, alpha: 0.9 });
        play(m, packKey(el, 'gather'), x, y - lift, { scale: 2.2, frameMs: 70, life: 1400, loop: true });
        return;
      case 'mark':
        // (a crowd marked: a circle of the element on its ground until the blow falls, and the ground rumbling)
        play(m, packKey(el, 'circle'), x, y - 2, { scale: 4.4, frameMs: 90, life: 2600, loop: true });
        play(m, packKey(el, 'rune'), x, y - 4, { scale: 3, frameMs: 90, life: 2600, loop: true });
        play(m, packKey(el, 'pillar'), x, y - 10, { scale: 2.2, frameMs: 70 });
        this.trauma = Math.min(1, this.trauma + 0.12);
        return;
      case 'sky':
        // (what falls seen high in the clouds over each mark, burning as it comes down; the sim's own fall takes over as the fight runs)
        play(m, packKey(el, 'orb'), x + 60, y - 170, { scale: 4.2, frameMs: 60, life: 900, loop: true, vx: -0.045, vy: 0.12 });
        for (let i = 0; i < 6; i++) m.spawn({ frames: VFX.puffFire, x: x + 60 + jitter(10), y: y - 170 + jitter(10), scale: 1.5, life: 700, vx: -0.03, vy: 0.07, delay: i * 120 });
        return;
      case 'call':
        // (the call goes out: a ring of the element from where he stands)
        play(m, packKey(el, 'wave'), x, y, { scale: 5, frameMs: 80, add: false, alpha: 0.7 });
        play(m, packKey(el, 'nova'), x, y - lift, { scale: 2.4, frameMs: 70 });
        return;
      case 'land':
        // (one called up lands at its place: dust, and a ring)
        this.puffAtOn(m, x, y, 1.4);
        play(m, packKey(el, 'circle'), x, y - 2, { scale: 1.6, frameMs: 70, alpha: 0.8 });
        this.trauma = Math.min(1, this.trauma + 0.08);
        return;
      case 'finish':
        // (the last cut lands, or the last one called: a burst of the element on the caster)
        play(m, packKey(el, 'nova'), x, y - lift, { scale: 2.2, frameMs: 60, alpha: 0.8 });
        if (el === 'dark') smoke(5, 1.6);
        return;
    }
  }

  /** BOSS-ENTRANCE: the boss's landing blow's rendered clip (the earth's crash: cracks, thrown rocks, a ring of dust) asked for ahead,
   *  so it is there when the blow lands; and whether it is. */
  warmBossImpact(): void {
    warmBfx([beatBfx('crash', 'earth')]);
  }
  bossImpactReady(): boolean {
    const key = beatBfx('crash', 'earth');
    return !!key && !!bfxClip(key) && bfxFrames(key).length > 0;
  }
  /** BOSS-ENTRANCE: the landing blow at a boss's feet: the rendered crash where it is loaded; else dust thrown out round the feet, never the
   *  painted packs' wave (drawn solid and five times over, it read as a bowl standing on the ground). No shake: the entrance makes its own. */
  bossImpact(x: number, y: number): void {
    // (the crash clip's first two frames are its dust gathering into a dome, solid and beige: under a boss's feet, held on a still, it
    // read as a bowl standing on the ground. The blow starts at the burst: the ring, the crack and the rocks thrown out)
    const key = beatBfx('crash', 'earth');
    const c = key ? bfxClip(key) : undefined;
    const frames = key ? bfxFrames(key) : [];
    if (c && frames.length > ENTRANCE.IMPACT_FROM) {
      const left = frames.slice(this.reduced ? c.hold : ENTRANCE.IMPACT_FROM);
      const per = c.ms / c.n;
      const life = this.reduced ? c.ms : per * left.length;
      const [cx, cy] = bfxCentre(c, x, y, 1);
      this.moment.spawn({ frames: this.reduced ? [frames[c.hold]] : left, x: cx, y: cy, scale: BFX_SCALE, frameMs: this.reduced ? life : per, life, prio: true, solid: true, half: Math.min(c.w, c.h) * BFX_SCALE * 0.42 });
      this.showThrough(bfxBox(c, x, y, 1), life, 0);
      return;
    }
    const m = this.moment;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this.puffAtOn(m, x + Math.cos(a) * 22, y + Math.sin(a) * 9, 1.2);
    }
  }

  /** BLENDER-FX: one of a showcase's clips on the moment's layer, the middle of its tile at (x, y). `life` plays it for longer than one
   *  pass (a loop goes round; another holds), `lit` lifts the moment's dim over it. False when its sheet is not loaded. */
  private bfxBeat(clip: BeatClip, el: Element, x: number, y: number, o: { delay?: number; mult?: number; life?: number; loop?: boolean; vx?: number; vy?: number; lit?: boolean } = {}): boolean {
    const key = beatBfx(clip, el);
    const c = key ? bfxClip(key) : undefined;
    const frames = key ? bfxFrames(key) : [];
    if (!c || !frames.length) return false;
    const size = o.mult ?? 1;
    const loop = (o.loop ?? c.loop) && !this.reduced;
    const life = o.life ?? c.ms;
    const [cx, cy] = bfxCentre(c, x, y, size);
    this.moment.spawn({ frames: this.reduced ? [frames[c.hold]] : frames, x: cx, y: cy, scale: BFX_SCALE * size, frameMs: this.reduced ? life : (loop ? c.ms : life) / c.n, life, loop, prio: true, solid: true, half: Math.min(c.w, c.h) * BFX_SCALE * size * 0.42, ...(o.delay ? { delay: o.delay } : {}), ...(o.vx ? { vx: o.vx } : {}), ...(o.vy ? { vy: o.vy } : {}) });
    // (SHOW-THROUGH: a showcase's clip stands over whoever is among it, as a strike does: they are drawn again over it)
    this.showThrough(bfxBox(c, x, y, size), life, o.delay ?? 0);
    if (o.lit) this.bfxLit.push({ x: cx, y: cy, r: Math.max(c.w, c.h) * BFX_SCALE * size * ULT_BFX.LIGHT, left: life + (o.delay ?? 0) });
    return true;
  }

  /** Both the showcase and the strike use the same mouth point and arrival delays.
   *  Turn the painted flame along the breath and overlap its bright poses from base to tip. */
  private breathRun(mouth: readonly [number, number], x1: number, y1: number, el: Element): number | null {
    const key = beatBfx(MOUTH_RUN.clip, el);
    const fc = key ? bfxClip(key) : undefined;
    const flame = magicFrames('flame');
    const frames = el === 'fire' && flame ? [flame[1], flame[1], flame[2], flame[3]] : key ? bfxFrames(key) : [];
    if (!fc || !frames.length) return null;
    const breath = mouthRun(mouth[0], mouth[1], x1, y1);
    const width = el === 'fire' ? 92 : fc.h * BFX_SCALE;
    for (const p of breath.at) {
      this.moment.spawn({ frames: this.reduced ? [frames[0]] : frames, x: p.x, y: p.y,
        scale: width * p.size / frames[0].height, rotation: breath.turn, stretchY: 1.45,
        frameMs: fc.ms / frames.length, life: fc.ms, delay: p.delay, prio: true, half: 1 });
    }
    const half = width * MOUTH_RUN.TO * 0.73;
    const end = breath.at[breath.at.length - 1];
    this.showThrough([Math.min(mouth[0], end.x) - half, Math.min(mouth[1], end.y) - half, Math.max(mouth[0], end.x) + half, Math.max(mouth[1], end.y) + half], breath.wait + fc.ms);
    return breath.wait;
  }

  /** BLENDER-FX: a beat of a showcase as rendered clips (`beat-*`, `tools/blender-fx/effects.py`), in the showcase's element. A clip
   *  stands on its tile's ground, so it is put at the feet. A line (a dash, a hook, a blessing) is a row of small clips. False when the
   *  beat's first clip is not loaded: the older parts play then. The shakes are the beats' own, as they were. */
  private bfxShowBeat(kind: ShowBeat, x: number, y: number, el: Element, to?: { x: number; y: number; tall: number }, how?: 'bolt' | 'flame' | 'bullet', hero?: string): boolean {
    // (ULT-AUDIT: on the caster, a showcase's gathering, its call and its finish were one circle, one ring and one burst for every hero
    // in its colour. A hero with a wind-up of its own gathers with THAT (its ability beginning, played again through the showcase); its
    // call is only the dust it kicks up and its finish a small flare, so nothing shared stands in front of what the ability is)
    const own = hero && ultBfx(hero, 'windup', ultWeight(hero)) === `ult-${hero}-windup` ? hero : undefined;
    const B = (clip: BeatClip, px: number, py: number, o: Parameters<Fx['bfxBeat']>[4] = {}, e: Element = el) => this.bfxBeat(clip, e, px, py, o);
    const line = (clip: BeatClip, x0: number, y0: number, x1: number, y1: number, lag: number = BEAT_LINE.LAG) => {
      let any = false;
      beatLine(x0, y0, x1, y1).forEach(([px, py], i) => (any = B(clip, px, py, { delay: i * lag }) || any));
      return any;
    };
    const shake = (by: number) => (this.trauma = Math.min(1, this.trauma + by));
    switch (kind) {
      case 'vanish':
        return B('puff', x, y);
      case 'appear':
        return B('appear', x, y);
      case 'cut':
        if (!to || !B('cut', to.x, to.y, { lit: true })) return false;
        B('blow', to.x, to.y, { delay: 40 });
        shake(0.22);
        return true;
      case 'blow':
        if (!to || !B('blow', to.x + jitter(6), to.y + jitter(6))) return false;
        shake(0.06);
        return true;
      case 'dash':
        return !!to && line('dust', x, y, to.x, to.y);
      case 'crash':
        if (!B('crash', x, y, { lit: true })) return false;
        shake(0.5);
        return true;
      case 'hook':
        if (!to || !line('link', x, y, to.x, to.y)) return false;
        B('ring', to.x, to.y, { delay: 180 });
        return true;
      case 'shot':
        if (!to) return false;
        if (how === 'bolt') {
          if (!B('bolt', to.x, to.y, { lit: true })) return false;
          B('blow', to.x, to.y, { delay: 60 }, 'lightning');
          shake(0.2);
        } else if (how === 'flame') {
          // (EMIT-POINTS: a breath leaves the mouth here too. Where the caster has a mouth point the stream is blown from it to the
          // foe's middle, growing, each flame turned the way it goes, and its ball bursts on the foe as it arrives: the same breath as
          // the strike's, `mouthRun`. A caster without one keeps the row of flames along the ground from its feet)
          const mouth = this.bodyAt(x, y - 10, 8)?.mouthPoint();
          const wait = mouth ? this.breathRun(mouth, to.x, to.y - to.tall * 0.5, el) : null;
          if (wait !== null) {
            B('nova', to.x, to.y, { delay: wait, mult: 0.7 }, 'fire');
            return true;
          }
          if (!line('flame', x, y, to.x, to.y, 35)) return false;
          B('nova', to.x, to.y, { delay: 220, mult: 0.7 }, 'fire');
        } else {
          if (!B('blow', to.x, to.y, { delay: 70 })) return false;
          B('blow', x + Math.sign(to.x - x || 1) * 10, y, { mult: 0.6 }, 'fire');
          shake(0.1);
        }
        return true;
      case 'cloud':
        if (!B('cloud', x, y - 110, { life: 2400 })) return false;
        B('smite', x + 18, y, { delay: 500, mult: 0.8 });
        return true;
      case 'burn':
        return B('flame', x, y, { life: 2200, loop: true });
      case 'snare':
        return !!to && B('snare', to.x, to.y);
      case 'stone':
        if (!to || !B('rise', to.x, to.y)) return false;
        B('puff', to.x, to.y, { delay: 150, mult: 0.7 });
        return true;
      case 'smite':
        if (!to || !B('smite', to.x, to.y, { lit: true })) return false;
        shake(0.07);
        return true;
      case 'taunt':
        if (!to || !line('link', to.x, to.y, x, y)) return false;
        B('ring', to.x, to.y);
        return true;
      case 'bless':
        if (!to || !line('link', x, y, to.x, to.y)) return false;
        B('ring', to.x, to.y, { delay: 120 });
        B('appear', to.x, to.y, { delay: 120, mult: 0.7 });
        return true;
      case 'transform':
        if (!B('nova', x, y, { mult: 1.4, lit: true })) return false;
        B('puff', x, y, { mult: 1.4, delay: 60 });
        shake(0.35);
        return true;
      case 'rise':
        if (!B('rise', x, y)) return false;
        shake(0.05);
        return true;
      case 'tunnel':
        if (!B('tunnel', x, y)) return false;
        shake(0.04);
        return true;
      case 'gather':
        // (ON-FIGHTER: on the caster, so under its body and thin over it, as the wind-up itself is)
        if (own && this.bfxUlt(own, 'windup', x, y, BEAT_OWN.GATHER_MS, 1, 0, this.bodyAt(x, y - 10, 8)?.unit, false)) return true;
        return B('gather', x, y, { lit: true });
      case 'mark':
        if (!B('mark', x, y, { lit: true })) return false;
        shake(0.12);
        return true;
      case 'sky':
        // (what falls, seen high over the mark and coming down the slant its sheet was rendered at)
        return B('sky', x + 80, y - 200, { life: 900, mult: 1.3, vx: -0.07, vy: 0.078 });
      case 'call':
        if (own) return B('dust', x, y);
        if (!B('call', x, y)) return false;
        B('nova', x, y, { delay: 60 });
        return true;
      case 'land':
        if (!B('ring', x, y)) return false;
        B('dust', x, y);
        shake(0.08);
        return true;
      case 'finish':
        return own ? B('appear', x, y, { mult: BEAT_OWN.FINISH }) : B('nova', x, y);
    }
  }

  /** ULT-SHOW: a painted prop (`showArt.ts`) on the moment's layer, `h` px tall at (x, y), drifting, turning and lasting as asked. False
   *  when it has not loaded (the pack's effect plays alone then). */
  showProp(art: ShowArt, x: number, y: number, o: { h: number; life: number; vx?: number; vy?: number; spin?: number; rotation?: number; delay?: number; alpha?: number; add?: boolean }): boolean {
    const t = showArt(art);
    if (!t) return false;
    this.moment.spawn({ frames: [t], x, y, scale: o.h / Math.max(1, t.height), frameMs: o.life, life: o.life, prio: true, ...(o.vx ? { vx: o.vx } : {}), ...(o.vy ? { vy: o.vy } : {}), ...(o.spin ? { spin: o.spin } : {}), ...(o.rotation ? { rotation: o.rotation } : {}), ...(o.delay ? { delay: o.delay } : {}), alpha: o.alpha ?? 1, add: o.add ?? false });
    return true;
  }

  /** ULT-SHOW: the ordinary effects hidden while a showcase plays its own on the moment's layer (what the cast left, its numbers and its cuts,
   *  shows as the showcase ends: the foes it cut all reel at once); then shown again as they were. */
  hush(on: boolean): void {
    if (on === this.hushOn) return;
    this.hushOn = on;
    if (on) {
      for (const c of this.root.children) if (c !== this.moment.root && c !== this.momentBodies && c.visible) this.hushed.push(c);
      for (const c of this.hushed) c.visible = false;
    } else {
      for (const c of this.hushed) if (!c.destroyed) c.visible = true;
      this.hushed = [];
    }
  }
  private hushed: Container[] = [];
  private hushOn = false;

  private puffAtOn(p: Particles, x: number, y: number, scale: number): void {
    p.spawn({ frames: VFX.puffWhite, x, y, scale, life: 420, vy: -0.02, grow: 0.0008, alpha: 0.9 });
  }

  /** A blow is swung: a slash of the attacker's weapon across the one it aims at. */
  private slash(b: Battle, byId: number, toId: number, cut: boolean): void {
    const by = this.sprites.get(byId);
    const to = this.sprites.get(toId);
    const attacker = b.units.find((x) => x.id === byId);
    if (!by || !to || !attacker) return;
    // (a long weapon thrusts out at the foe)
    if (defOf(attacker).range === 2 && !defOf(attacker).shot) this.thrust(by, to);
    // (EMIT-POINTS: the stroke lies across the weapon's reach, half way from the weapon's end to the struck fighter's middle; where
    // the attacker's sheet has no reach it is on the struck fighter's middle, as before)
    const reach = by.reachPoint();
    const [ax, ay] = reach ?? [by.x, by.y - by.tall * 0.5];
    const [sx, sy] = [to.x, to.y - to.tall * 0.5];
    const lay = reach ? strokeLay(ax, ay, sx, sy) : { x: sx, y: sy };
    // (it is turned along the line from body to body, as it was: from the weapon's end to the one struck is too short a line to
    // take a direction from, and turned strokes almost upright)
    const dx = to.x - by.x;
    const dy = sy - (by.y - by.tall * 0.5);
    const left = dx < 0;
    const turn = left ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx);
    if (cut) return criticalCut(this.particles, lay.x, lay.y, sx, sy, turn, left, this.reduced);
    // (SWINGS: the weapon's rendered stroke, turned to the blow; the painted slash where its clip is not held)
    const swing = swingClip(slashOf(defOf(attacker).name));
    if (swing && this.bfxFlash(swing.key, lay.x, lay.y, swing.size, swing.ms, turn, left)) return;
    this.particles.spawn({
      frames: VFX[slashOf(defOf(attacker).name)],
      x: lay.x,
      y: lay.y,
      scale: 2,
      frameMs: 45,
      rotation: turn,
      ...(left ? { stretchX: -1 } : {}),
      add: true,
    });
  }

  /** Green sparkles rising off a healed fighter (a few, a moment apart). */
  private sparkles(x: number, y: number, tint: number): void {
    for (let i = 0; i < 4; i++)
      this.particles.spawn({ frames: VFX.sparkleLight, x: x + jitter(12), y: y + jitter(6), scale: 0.7, delay: i * 90, life: 650, vy: -0.05, tint, add: true });
  }

  /** A puff of dust, blood, fire, sand or ice at a point (a hit's, a landing's, a shot's). */
  puffAt(x: number, y: number, kind: 'white' | 'blood' | 'fire' | 'sand' | 'ice', scale = 1): void {
    const frames = { white: VFX.puffWhite, blood: VFX.puffBlood, fire: VFX.puffFire, sand: VFX.puffSand, ice: VFX.puffIce }[kind];
    this.particles.spawn({ frames, x, y, scale, life: 380, vy: -0.02, grow: 0.0008, alpha: 0.9 });
  }

  /** A fighter is called up mid-fight (a treant, imps, a decoy): a circle and a pillar of its element under it, a nova and motes. */
  summoned(b: Battle, u: Unit): void {
    const arrival = this.spellArrivals.get(u);
    if (arrival) {
      this.spellArrivals.delete(u);
      const sprite = this.sprites.get(u.id);
      if (sprite) return this.rise(b, arrival.id, sprite, arrival.index);
    }
    const [x, y] = this.tilePos(b, u.u, u.v);
    const el = u.def === 'treant' ? 'forest' : u.def === 'decoy' ? 'dark' : 'fire';
    play(this.particles, packKey(el, 'circle'), x, y - 2, { scale: 1.8, frameMs: 70 });
    play(this.particles, packKey(el, 'pillar'), x, y - 14, { scale: 1.5, frameMs: 70 });
    play(this.particles, packKey(el, 'nova'), x, y - 12, { scale: 1.6, frameMs: 60 });
    this.puffAt(x, y, 'white', 1.1);
  }

  /** A hero is set down on a tile: its puff of dust. */
  landing(b: Battle, u: number, v: number): void {
    const [x, y] = this.tilePos(b, u, v);
    this.puffAt(x, y, 'white', 1.1);
  }

  /** A fighter falls, by its kind (`deathKind`): bones, a burning away, a thud of dust, stone chips, blood or motes of light. */
  private death(target: Unit, x: number, y: number, feet: number): void {
    const kind = deathKind(defOf(target).name, target.side);
    if (trialFall(kind) && this.trialPlay('death', x, feet, { size: Math.min(1.5, target.size ?? 1) * 0.95, whole: true })) {
      if (kind === 'thud') this.trauma = Math.min(1, this.trauma + 0.2);
      return;
    }
    // (the rendered fall of its kind, standing on the ground at its feet; a skeleton's bones stay painted sprites over its dust. The
    // painted burst where the clip is not held)
    const key = deathClip(kind);
    const c = key ? bfxClip(key) : undefined;
    const frames = key ? bfxFrames(key) : [];
    if (c && frames.length) {
      const size = Math.min(1.6, target.size ?? 1);
      const [cx, cy] = bfxCentre(c, x, feet, size);
      // (SHOW-THROUGH: a fall is whole where the fighter fell, not thinned and tucked under a neighbour (in a melee it could not be
      // seen at all); the living fighters it stands over are drawn again over it once the rule's brief flash is over)
      this.particles.spawn({ frames: this.reduced ? [frames[c.hold]] : frames, x: cx, y: cy, scale: BFX_SCALE * size, frameMs: this.reduced ? c.ms : c.ms / frames.length, life: c.ms, prio: true, solid: true, bare: true });
      this.showThrough(bfxBox(c, x, feet, size), c.ms, 0, true);
      if (kind === 'bones') boneBits(this.particles, x, y);
    } else deathBurst(this.particles, kind, x, y, target.size ?? 1);
    if (kind === 'thud') this.trauma = Math.min(1, this.trauma + 0.2);
  }

  /** What a blow knocks off the struck: bone chips off a skeleton, drops of blood off flesh. */
  private flesh(target: Unit, x: number, y: number, share: number): void {
    if (share < 0.05 || !this.particles.rate(0.8)) return;
    const bony = /skeleton/i.test(defOf(target).name);
    for (let i = 0; i < bits(bony ? 2 : 3, this.particles.density); i++)
      this.particles.spawn({
        frames: bony ? [bone] : VFX.puffBlood,
        x: x + jitter(5),
        y: y + jitter(4),
        scale: bony ? 0.35 : 0.25,
        life: 500,
        vx: jitter(0.07),
        vy: -0.08 - Math.random() * 0.06,
        gravity: 0.0005,
        spin: bony ? jitter(0.015) : 0,
        tint: bony ? 0xf4ecd8 : undefined,
      });
  }

  /** The bosses step onto the board on the fight's first tick: a dark rune, a shock ring, a pillar, smoke and a rumble. */
  private enter(b: Battle): void {
    if (b.t > 300 || this.entered.has(b)) return;
    this.entered.add(b);
    for (const u of b.units) {
      const s = this.sprites.get(u.id);
      if (!s || u.side !== 'foe' || !isBoss(u.def)) continue;
      bossEntrance(this.particles, s.x, s.y, s.tall);
      this.trauma = Math.max(this.trauma, 0.6);
    }
  }

  /** Motes of light running along a line from one point to another (a healer's thread of light). */
  private thread(x0: number, y0: number, x1: number, y1: number, key: 'light-sparkle' | 'dark-puff' | 'forest-sparkle'): void {
    const life = 420;
    for (let i = 0; i < bits(5, this.particles.density); i++)
      this.particles.spawn({ frames: PACK[key], x: x0 + jitter(4), y: y0 + jitter(4), scale: 0.6, life, delay: i * 50, vx: (x1 - x0) / life, vy: (y1 - y0) / life, add: true });
  }

  /** Walks, flyers' gusts and the terrain's bits; looked at once per tick. */
  private scan(b: Battle): void {
    if (b.board !== this.lastBoard) {
      this.lastBoard = b.board;
      this.lava = [];
      this.water = [];
      for (let u = 0; u < b.board.w; u++)
        for (let v = 0; v < b.board.d; v++) {
          const g = tileAt(b.board, u, v)?.ground;
          if (g === 'lava') this.lava.push([u, v]);
          else if (g === 'water') this.water.push([u, v]);
        }
    }
    for (const u of b.units) {
      const s = this.sprites.get(u.id);
      if (!s || !u.alive) continue;
      if (u.step && !this.seenSteps.has(u.step)) {
        this.seenSteps.add(u.step);
        this.walk(b, u, u.step);
      }
      // (AURA-REFRESH: a hasted fighter's gold dust and a slowed one's ice puffs are gone: each wears its status's aura now, `unitView.ts`)
      if (defOf(u).flies && b.t - (this.gusts.get(u.id) ?? -1e9) > 900) {
        this.gusts.set(u.id, b.t);
        this.gust(s);
      }
    }
    this.terrain(b);
  }

  /** A step begins: dust at the foot, the ground it lands on has its own bit, and a drop of two steps lands with a puff. */
  private walk(b: Battle, u: Unit, st: NonNullable<Unit['step']>): void {
    const [x, y] = this.tilePos(b, u.u, u.v);
    const tile = tileAt(b.board, u.u, u.v);
    if (!tile) return;
    if (!defOf(u).flies) {
      if (this.particles.rate(0.8)) this.particles.spawn({ frames: VFX.dustWhite, x, y, scale: 0.55, life: 420, vy: -0.02, grow: 0.0008, alpha: 0.7 });
      const ground = tile.ground;
      if (ground === 'water') {
        this.particles.spawn({ frames: VFX.rippleWater, x, y, scale: 0.9, life: 600, grow: 0.0006, alpha: 0.9 });
        this.particles.spawn({ frames: VFX.splashWater, x, y, scale: 0.8, life: 400, vy: -0.03 });
      } else if (ground === 'lava') {
        this.puffAt(x, y, 'fire', 0.9);
      } else if (ground === 'ice') {
        this.puffAt(x, y, 'ice', 0.7);
      } else if (b.board.area === 'snow' && this.particles.rate(0.5)) {
        this.puffAt(x, y, 'ice', 0.6);
      } else if (b.board.area === 'desert' && this.particles.rate(0.5)) {
        this.puffAt(x, y, 'sand', 0.6);
      }
    }
    if (st.h - tile.h >= 2) this.particles.spawn({ frames: VFX.puffWhite, x, y, scale: 1.1, delay: st.ms, life: 380, vy: -0.02, alpha: 0.9 });
  }

  /** A flyer's wings beat: a gust off each side of its body. */
  private gust(s: UnitSprite): void {
    for (const dx of [-9, 9])
      this.particles.spawn({ frames: VFX.puffWind, x: s.x + dx, y: s.y - s.tall * 0.5, scale: 0.8, life: 420, vx: dx * 0.01, alpha: 0.7 });
  }

  /** The terrain's own bits, a few at a time: ripples on the shallows, embers and glow over the lava, dust drifting on the snow and sand. */
  private terrain(b: Battle): void {
    const p = this.particles;
    const pick = (list: [number, number][]) => list[Math.floor(Math.random() * list.length)];
    if (this.water.length && p.rate(0.2)) {
      const [u, v] = pick(this.water);
      const [x, y] = this.tilePos(b, u, v);
      p.spawn({ frames: VFX.rippleWater, x, y, scale: 0.8, life: 650, grow: 0.0005, alpha: 0.7 });
    }
    if (this.lava.length && p.rate(0.5)) {
      const [u, v] = pick(this.lava);
      const [x, y] = this.tilePos(b, u, v);
      p.spawn({ frames: VFX.sparkleFire, x: x + jitter(10), y: y + jitter(4), scale: 0.6, life: 700, vy: -0.035, add: true });
    }
    if (this.lava.length && p.rate(0.15)) {
      const [u, v] = pick(this.lava);
      const [x, y] = this.tilePos(b, u, v);
      p.spawn({ frames: VFX.puffFire, x, y, scale: 1.1, life: 500, alpha: 0.4, add: true });
    }
    if ((b.board.area === 'snow' || b.board.area === 'desert') && p.rate(0.12)) {
      const u = Math.floor(Math.random() * b.board.w);
      const v = Math.floor(Math.random() * b.board.d);
      if (!tileAt(b.board, u, v)) return;
      const [x, y] = this.tilePos(b, u, v);
      if (b.board.area === 'snow') p.spawn({ frames: VFX.dustWhite, x, y: y - 30, scale: 0.6, life: 1200, vx: 0.01, vy: 0.02, alpha: 0.7 });
      else p.spawn({ frames: VFX.dustGold, x, y: y - 14, scale: 0.7, life: 900, vx: 0.025, alpha: 0.5 });
    }
  }

  /** A boss changes form: one shockwave rolls out of it (once, no loops), the screen shakes and blinks white (a short, soft flash). */
  private phaseShock(id: number): void {
    const s = this.sprites.get(id);
    if (!s) return;
    play(this.particles, 'dark-wave', s.x, s.y + 2, { scale: 5, frameMs: 90 });
    play(this.particles, 'blood-circle', s.x, s.y - 2, { scale: 4, life: 700, frameMs: 90, alpha: 0.8 });
    this.trauma = Math.max(this.trauma, 0.8);
    this.flash(0.35, 110);
  }

  /** EIDOLONS: a freeze on a blow (real ms) for a moment the page plays (an Eidolon's strike); none with the screen kept still. */
  hitStop(ms: number): void {
    if (!this.calm()) this.stopLeft = Math.max(this.stopLeft, ms);
  }

  /** Shake at least this hard for now (a boss walking in); it fades as usual once the rumble stops. */
  rumble(level: number): void {
    this.trauma = Math.max(this.trauma, level);
  }

  /** A localized camera micro-thud on lethal backstabs, critical hits, and King's Meteor impact.
   *  Applies a snappy directional micro-offset that springs back over 2-3 frames (~50ms). */
  microThud(x: number, y: number, strength = 1.0, dirX = 0, dirY = 0): void {
    if (this.calm()) return;
    let dx = dirX;
    let dy = dirY;
    if (dx === 0 && dy === 0) {
      if (this.view) {
        const vcx = (this.view.x0 + this.view.x1) / 2;
        const vcy = (this.view.y0 + this.view.y1) / 2;
        const dist = Math.hypot(x - vcx, y - vcy);
        if (dist > 1) {
          dx = ((x - vcx) / dist) * 0.7;
          dy = ((y - vcy) / dist) * 0.7;
        }
      }
      if (dx === 0 && dy === 0) dy = 1;
    }
    const amp = 4.2 * strength;
    this.thudPeakX = dx * amp;
    this.thudPeakY = dy * amp;
    this.thudDuration = 55;
    this.thudLeft = this.thudDuration;
  }

  /** Advance the effects by `dt` ms of the fight. */
  /** MERGE-FLAIR: advance the merge reactions by `dt` ms (every frame, whatever the phase: the page calls it). */
  stepFlairs(dt: number): void {
    if (!this.flairs.length) return;
    this.flairs = this.flairs.filter((it) => {
      if (it.view.destroyed) return false;
      if (it.step(dt)) return true;
      it.view.destroy({ children: true });
      return false;
    });
  }

  step(dt: number): void {
    // (an item may add more while it steps, so they go to a fresh list)
    const was = this.items;
    this.items = [];
    for (const it of was) {
      // (a mark on a board rebuilt under it went with its tiles)
      if (it.view.destroyed) continue;
      if (it.step(dt)) this.items.push(it);
      else it.view.destroy({ children: true });
    }
    this.clock += dt;
    this.bossFx.step(dt);
    this.trauma = fadeTrauma(this.trauma, dt / 1000);
    // (OWNER-LIST D: every shake of the board goes through the one switch, `SCREEN_SHAKE`; the trauma is counted and fades as ever)
    const s = this.still ? 0 : shakeBy(shakeOf(this.trauma), this.calm());
    if (this.thudLeft > 0 && !this.still && screenShakes(this.calm())) {
      this.thudLeft = Math.max(0, this.thudLeft - dt);
      const p = this.thudLeft / this.thudDuration;
      const k = Math.sin(p * Math.PI);
      this.thudX = this.thudPeakX * k;
      this.thudY = this.thudPeakY * k;
    } else {
      this.thudX = 0;
      this.thudY = 0;
    }
    this.shakeX = (s ? (Math.random() * 2 - 1) * s : 0) + this.thudX;
    this.shakeY = (s ? (Math.random() * 2 - 1) * s : 0) + this.thudY;
    this.particles.calm = this.calm();
    this.particles.step(dt);
    this.stepUnder(this.lows, dt);
    this.fightThroughs = this.stepThrough(this.fightThroughs, dt);
    this.slowLeft = Math.max(0, this.slowLeft - dt);
    this.stopLeft = Math.max(0, this.stopLeft - dt);
    this.dimLeft = Math.max(0, this.dimLeft - dt);
    this.dimLayer.visible = this.dimLeft > 0;
    if (this.dimLeft > 0) {
      // (in over a moment, held, out over the last 400 ms)
      const el = this.dimMs - this.dimLeft;
      this.dimLayer.alpha = this.dimPeak * Math.min(1, el / 200, this.dimLeft / 400);
    }
    this.flashLeft = Math.max(0, this.flashLeft - dt);
    this.flashLayer.visible = this.flashLeft > 0;
    this.flashLayer.alpha = (this.flashPeak * this.flashLeft) / this.flashMs;
  }

  /** FX-CLEAR: whether an effect centred on (x, y), `half` px across from its centre, lies over a living fighter's body. */
  private overBody(x: number, y: number, half: number): boolean {
    return !!this.bodyAt(x, y, half);
  }

  /** ON-FIGHTER: the living fighter whose body an effect centred on (x, y), `half` px across from its centre, lies over; when it lies
   *  over several, the one standing farthest BACK (drawn first), so that what is put under its body is behind every one of them and
   *  covers none; none: undefined. */
  private bodyAt(x: number, y: number, half: number): UnitSprite | undefined {
    let best: UnitSprite | undefined;
    for (const s of this.sprites.values()) {
      if (!s.unit.alive || !overFighter(x, y, half, [s])) continue;
      if (!best || s.root.zIndex < best.root.zIndex) best = s;
    }
    return best;
  }

  private anim(s: Strip, x: number, y: number, scale: number, frameMs: number): Sprite {
    scale = boostedScale(scale, this.boost, s.frames[0].frame.width);
    const sp = new Sprite(s.frames[0]);
    sp.anchor.set(0.5);
    sp.scale.set(scale);
    sp.position.set(x, y);
    sp.blendMode = 'add';
    // (ON-FIGHTER: a strip laid over a fighter's body is drawn under that body, in the fighter's own layer, at its full strength: it
    // was drawn over it at six tenths)
    const host = this.bodyAt(x, y, 16 * scale);
    // (a strip rises as often as it lies, and cannot be told apart: it stays in the fighter's own layer, never on the ground's rows)
    if (host) {
      const k = host.root.scale.x || 1;
      scale /= k;
      sp.scale.set(scale);
      sp.position.set((x - host.root.x) / k, (y - host.root.y) / k);
      host.underLayer().addChild(sp);
    } else this.root.addChild(sp);
    let t = 0;
    let peak: number | undefined;
    let own: number | undefined;
    this.items.push({
      view: sp,
      step: (dt) => {
        t += dt;
        // (it keeps the alpha it was given: over a fighter it is under the body, above)
        own ??= sp.alpha;
        peak ??= own * 0.9;
        const f = Math.floor(t / frameMs);
        if (f >= s.frames.length) return false;
        sp.texture = s.frames[f];
        if (!paintSprite(sp, t, s.frames.length * frameMs, scale, 0, peak, false, this.calm())) sp.alpha = own;
        return true;
      },
    });
    return sp;
  }

  /** A line of text that rises and fades. */
  private label(text: string, x: number, y: number, fill: number, size: number, life = 900, plain = false): { txt: Text; cut: () => void } {
    // (a `plain` label is the new banners': the exact size given, a multiple of 12, in the regular weight)
    const txt = labelText(text, fill, size, plain);
    txt.anchor.set(0.5, 1);
    // (lifted above every label still showing, the fading ones too, so two never overprint)
    this.shownLabels = this.shownLabels.filter((o) => !o.destroyed);
    // (the same word over the same fighter while the last is still up, a run of blocks say, shows once rather than as a tower)
    const twin = this.shownLabels.find((o) => o.text === text && o.alpha > 0.5 && Math.abs(o.x - x) < 40);
    if (twin) {
      txt.destroy();
      return { txt: twin, cut: () => {} };
    }
    const spot = placeLabel(this.shownLabels.map((o) => ({ x: o.x, y: o.y, w: o.width, h: o.height })), { x, y, w: txt.width, h: txt.height }, this.view);
    // (a banner is wide: it stays inside the room the board has on the screen)
    if (plain) spot.x = Math.max(this.view.x0 + txt.width / 2 + 4, Math.min(this.view.x1 - txt.width / 2 - 4, spot.x));
    txt.position.set(spot.x, spot.y);
    this.root.addChild(txt);
    this.shownLabels.push(txt);
    let t = 0;
    let cutFor = -1;
    this.items.push({
      view: txt,
      step: (dt) => {
        t += dt;
        txt.y -= dt * 0.02;
        txt.alpha = t > life * 0.6 ? 1 - (t - life * 0.6) / (life * 0.4) : 1;
        if (cutFor >= 0) {
          cutFor += dt;
          txt.alpha = Math.min(txt.alpha, 1 - cutFor / 200);
          return cutFor < 200 && t < life;
        }
        return t < life;
      },
    });
    // (a way to fade it out early: its fade starts now and takes 200 ms)
    return { txt, cut: () => void (cutFor = Math.max(cutFor, 0)) };
  }

  /** A skill goes off: its name over the caster, a wind-up circle and motes for the length of the cast, and its own effect at
   *  the caster's feet. An ultimate dims the world, flashes and ends in a nova; a boss's skill rumbles. */
  private skillName(byId: number, name: string, ms: number): void {
    const by = this.sprites.get(byId);
    if (!by) return;
    const ultimate = ultKeyOf(by.unit) === name;
    const boss = by.unit.side === 'foe' && isBoss(by.unit.def);
    const el = skillElement(name);
    // (three skill names at most: the oldest fades out early when a fourth comes). A hero's skill is named by the hero rows' banner at
    // the screen's edge instead, so only a foe's name rises over it (the owner: the names hid too much of the fight).
    if (by.unit.side !== 'hero') {
      this.skillStack = this.skillStack.filter((l) => !l.txt.destroyed);
      while (this.skillStack.length >= 3) this.skillStack.shift()!.cut();
      this.skillStack.push(this.label(skillShown(by.unit, name), by.x, by.y - by.tall - 20, ultimate ? 0xfff2a0 : boss ? 0xff9a8a : 0xffe27a, ultimate || boss ? 15 : 13, 1200));
    }
    // (WAVE-DELAY: a skill's first use of the visit is said to the stops' log: its art may be handed to the graphics card on this frame)
    if (!this.castOnce.has(name)) {
      this.castOnce.add(name);
      diagMark(`the first use of ${name}`);
    }
    this.casting.set(byId, name);
    const signature = kitSignature(name);
    // (a Mythic's skills and ultimate are drawn a size larger than any other hero's: docs/notes/mythics-finish.md)
    const size = (ultimate ? 1.45 : 1.15) * (by.unit.side === 'hero' && isMythic(by.unit.def) ? 1.2 : 1);
    // Auto and short casts share the wind-up behind the caster. Keep the actual skill contacts,
    // including delayed salvos, on their original cues. A full show has its own clock below.
    const short = ultimate && this.boost === 1 && by.unit.side === 'hero'
      ? paintedUltimate(by.unit.def, 'windup', Math.max(320, ms), 0.72 / (by.root.scale.x || 1), 0, this.reduced, saverOn())
      : undefined;
    if (short) {
      by.underLayer().addChild(short.view);
      this.items.push(short);
    } else if (signature && !this.trialCast.has(byId)) playSteps(signature.wind, this.sceneOf(by, ms, size));
    else windUp(this.particles, el, by.x, by.y, ms, by.tall, ultimate || boss);
    // Each rock or bolt now lands on its own cue. Generic rain would cover their real targets.
    if (signature && !this.trialCast.has(byId) && name !== 'Armageddon' && name !== 'Thunderstorm' && name !== 'Chain Lightning') this.later(ms, () => playSteps(signature.cast, this.sceneOf(this.sprites.get(byId) ?? by, ms, size)));
    if (ultimate) {
      this.trauma = Math.max(this.trauma, 0.5);
      this.flash(0.3, 100);
      // (the full moment (ULT-EPIC) has its own dim, lifted over the whole effect, and its own camera: these are the short version's)
      const epic = this.boost !== 1;
      if (!epic) this.dim(0.45, ms + 900);
      // (the camera leans in on the caster for the cast, and the moment of the nova lands in a beat of slow motion and a freeze frame)
      if (!epic) this.push(by.x, by.y - by.tall * 0.5, 1.2, ms + 600);
      // (the wind-up ends in a nova and a ring of the element, with a second flash and a hard shake)
      const [x, y] = [by.x, by.y];
      this.later(ms, () => {
        // (thin layers in the element's colour, so the nova reads as a nova and does not saturate; a hero with a look of its own plays that instead)
        const tint = ULT_TINT[el];
        if (!signature) {
          play(this.particles, packKey(el, 'nova'), x, y - by.tall * 0.4, { scale: 3, frameMs: 80, alpha: 0.6, tint });
          play(this.particles, packKey(el, 'wave'), x, y, { scale: 4, frameMs: 90, add: false, alpha: 0.7, tint });
          // (a storm of wind has lightning in it: bolts crack down round the caster)
          if (el === 'wind')
            for (let i = 0; i < bits(5, this.particles.density); i++)
              play(this.particles, 'lightning-strike', x + jitter(46), y - 4 + jitter(16), { scale: 1.6, frameMs: 55, delay: i * 90, tint: 0xa8e4ff, alpha: 0.85 });
        }
        this.flash(0.35, 110);
        this.trauma = Math.min(1, this.trauma + 0.45);
        if (!signature) play(this.particles, packKey(el, 'pillar'), x, y - by.tall * 0.6, { scale: 3.2, frameMs: 80, alpha: 0.7, tint });
        // (WAVE-DELAY: the slow beat and the freeze are the full moment's; the short version never slows the fight)
        const beat = ultCastBeat(epic);
        if (beat.slow) this.slowMo(beat.slow);
        if (beat.stop && !this.calm()) this.stopLeft = Math.max(this.stopLeft, beat.stop);
      });
    } else if (by.unit.side === 'hero' && !signature) {
      // (an ordinary hero skill ends in a ring of its element, a little bigger than the cast's circle)
      this.later(ms, () => play(this.particles, packKey(el, 'wave'), by.x, by.y, { scale: 2.4, frameMs: 70, alpha: 0.55 }));
    } else if (boss) {
      this.trauma = Math.max(this.trauma, 0.4);
      if (!signature) this.later(ms, () => play(this.particles, packKey(el, 'wave'), by.x, by.y, { scale: 3, frameMs: 90 }));
    }
    if (!signature) this.anim(impact, by.x, by.y - 4, 1.6, 40);
  }

  /** Where the caster, the foes nearest it and its friends are drawn, for a signature to be played against. */
  private sceneOf(by: UnitSprite, ms: number, size = 1.15): Scene {
    const near: Pt[] = [];
    const friends: Pt[] = [];
    for (const s of this.sprites.values()) {
      if (s === by || !s.unit.alive) continue;
      (s.unit.side === by.unit.side ? friends : near).push({ x: s.x, y: s.y, tall: s.tall });
    }
    const dist = (a: Pt) => (a.x - by.x) ** 2 + (a.y - by.y) ** 2;
    near.sort((a, b) => dist(a) - dist(b));
    friends.sort((a, b) => dist(a) - dist(b));
    near.length = Math.min(near.length, 6);
    friends.length = Math.min(friends.length, 6);
    let dx = facesRight(by.unit.facing) ? 1 : -1;
    let dy = 0.25;
    if (near.length) {
      const [vx, vy] = [near[0].x - by.x, (near[0].y - near[0].tall * 0.5) - (by.y - by.tall * 0.5)];
      const len = Math.hypot(vx, vy) || 1;
      [dx, dy] = [vx / len, vy / len];
    }
    return { p: this.particles, self: { x: by.x, y: by.y, tall: by.tall }, foes: near, allies: friends, dir: { x: dx, y: dy }, ms, size };
  }

  /** A tier skill's ring goes out from its caster, in the element of its skill. */
  private burst(e: Extract<BattleEvent, { kind: 'burst' }>): void {
    if (e.tone !== 'tier') return;
    const by = this.sprites.get(e.by);
    if (!by) return;
    const skillName = keyOfKit(by.unit);
    // (a hero's tier ring is its skill's own look again; a foe's is the element's wave)
    if (kitSignature(skillName)) playSteps(tierRing(skillName, e.reach * 64, (by.unit.grade ?? 1) > 2), this.sceneOf(by, 600, 1));
    else ringOut(this.particles, skillElement(skillName), by.x, by.y, e.reach);
    this.trauma = Math.max(this.trauma, 0.15);
  }

  /** Where the fighters of these ids are drawn (those with a sprite). */
  private spotsOf(ids: readonly number[]): Spot[] {
    return ids.flatMap((id) => this.sprites.get(id) ?? []).map((s) => ({ x: s.x, y: s.y, tall: s.tall }));
  }

  /** A combo's five begin their move: the world dims, the camera leans in on the five, they gather in a ring of runes and motes, and the move's name is written over them. */
  private comboCast(e: Extract<BattleEvent, { kind: 'comboCast' }>): void {
    const combo = comboById(e.id);
    const spots = this.spotsOf(e.by);
    if (!combo || !spots.length) return;
    const cx = spots.reduce((n, s) => n + s.x, 0) / spots.length;
    const cy = spots.reduce((n, s) => n + s.y, 0) / spots.length;
    comboGather(this.particles, combo.tone, spots, e.ms);
    this.dim(0.55, e.ms + 700);
    this.push(cx, cy - 20, 1.25, e.ms + 500);
    this.trauma = Math.max(this.trauma, 0.3);
    const colour = toneColour(combo.tone);
    this.label(COMBO_NAME, cx, cy - 96, colour, 12, e.landMs + 100, true);
    this.label(combo.move, cx, cy - 72, 0xfff2a0, 24, e.landMs + 200, true);
  }

  /** The move lands: a nova and rings from the middle of the five, a strike on every foe, a white blink, a hard shake, a beat of slow motion and a freeze frame. */
  private comboLand(b: Battle, e: Extract<BattleEvent, { kind: 'comboLand' }>): void {
    const combo = comboById(e.id);
    const s = b.combo;
    if (!combo || !s) return;
    const five = this.spotsOf(s.ids);
    const foes = this.spotsOf(b.units.filter((u) => u.side === 'foe' && u.alive).map((u) => u.id));
    if (!five.length) return;
    const centre = { x: five.reduce((n, p) => n + p.x, 0) / five.length, y: five.reduce((n, p) => n + p.y, 0) / five.length };
    comboStrike(this.particles, combo.tone, centre, foes);
    this.flash(0.35, 110);
    this.trauma = Math.min(1, this.trauma + 0.6);
    this.slowMo(550);
    if (!this.calm()) this.stopLeft = Math.max(this.stopLeft, 90);
  }

  /** A duo-combo triggers between complementary heroes: floating text, sparkles and battle toast. */
  private duoCombo(e: Extract<BattleEvent, { kind: 'duoCombo' }>): void {
    const sA = this.sprites.get(e.heroA);
    const sB = this.sprites.get(e.heroB);
    const col = e.harmonic ? 0xffd700 : 0xffe27a;
    if (sA && sB) {
      const cx = (sA.x + sB.x) / 2;
      const cy = (sA.y + sB.y) / 2;
      this.label(e.harmonic ? 'Harmonic Resonance!' : 'Duo-Combo!', cx, cy - 80, col, 14, 2000, true);
      this.label(e.title, cx, cy - 60, 0xfff2a0, 16, 2200, true);
      this.label(e.name, sA.x, sA.y - sA.tall - 20, col, 12, 1600, true);
      this.label(e.name, sB.x, sB.y - sB.tall - 20, col, 12, 1600, true);
      this.sparkles(sA.x, sA.y - sA.tall * 0.5, col);
      this.sparkles(sB.x, sB.y - sB.tall * 0.5, col);
    } else if (sA) {
      this.label(e.title, sA.x, sA.y - sA.tall - 25, col, 14, 1800, true);
      this.sparkles(sA.x, sA.y - sA.tall * 0.5, col);
    } else if (sB) {
      this.label(e.title, sB.x, sB.y - sB.tall - 25, col, 14, 1800, true);
      this.sparkles(sB.x, sB.y - sB.tall * 0.5, col);
    }
    showDuoToast(e.banner, e.harmonic);
  }

  /** A hero is promoted to `grade` (2 to 4; rank 4 is violet, MERGE-TWO): the one call both ways in take, the page's merge after a hire and a sim `promote` event. The hero rises in light and scales up a beat; tier 3 adds a pillar of light, a nova, a flash, a short slow-motion, a camera push and a banner with its name and the step the rank brings. */
  promote(unitId: number, grade: number, quiet = false): void {
    const sp = this.sprites.get(unitId);
    if (!sp || grade < 2) return;
    sp.promote(grade);
    promoteBurst(this.particles, grade, sp.x, sp.y, sp.tall);
    const def = defOf(sp.unit);
    // (the banner: the name and the step the rank brings small, the rank big over them; since the skills overhaul's batch 3 a rank gives
    // health and attack only, so the banner names that, not a skill)
    const life = grade > 2 ? 2200 : 1500;
    this.label(`${def.name} · more health and attack`, sp.x, sp.y - sp.tall - 8, 0xfff2a0, 12, life, true);
    this.label(`Grade ${grade}`, sp.x, sp.y - sp.tall - 22, grade > 3 ? 0xd49aff : grade > 2 ? 0xffe27a : 0xdce8ff, grade > 3 ? 28 : grade > 2 ? 24 : 12, life, true);
    this.trauma = Math.max(this.trauma, grade > 2 ? 0.35 : 0.12);
    if (grade < 3) return;
    this.flash(0.35, 110);
    this.dim(0.35, 1000);
    // (between fights the clock and the camera are not the fight's: a quiet promotion leaves them be)
    if (quiet) return;
    this.slowMo(500);
    this.push(sp.x, sp.y - sp.tall * 0.5, 1.3, 1100);
  }

  /** MERGE-FLAIR: a merged hero's reaction (`mergeFlairRules.ts`), `delay` ms on (Auto merge spaces several out): its pose on the hero's own
   *  sheet for `FLAIR_MS`, its Blender strip played at its feet (`mergeFlairArt.ts`), and `start` told as it begins (the page plays its
   *  sound). Nothing waits on it. Reduced motion has neither the pose nor the strip: the grade-up burst alone (`promote`). The hero is
   *  followed by its roster id (`tag`): a merged hero is set down afresh after a merge, a new fighter on the same tile, and the reaction
   *  carries on with it. */
  mergeFlair(tag: number, flair: MergeFlair, delay: number, start: () => void): void {
    if (this.reduced) return void setTimeout(start, delay);
    void loadMergeFlairArt();
    const view = new Sprite();
    view.anchor.set(0.5, MERGE_FX.feet);
    view.visible = false;
    this.root.addChild(view);
    let t = -delay;
    let begun = false;
    this.flairs.push({
      view,
      step: (dt) => {
        t += dt;
        let sp: UnitSprite | undefined;
        for (const s of this.sprites.values()) if (s.unit.side === 'hero' && s.unit.tag === tag && s.unit.alive && !s.root.destroyed) sp = s;
        if (!sp) return t < FLAIR_MS;
        if (t < 0) return true;
        if (!begun) {
          begun = true;
          start();
        }
        // (the pose, on whichever fighter stands for the hero now, timed from the reaction's start)
        if (t < FLAIR_MS && sp.flair?.pose !== flair.pose) sp.flair = { pose: flair.pose, at: Date.now() - t, ms: FLAIR_MS };
        const frames = mergeFlairStrip(flair.fx);
        const i = Math.floor(t / MERGE_FX.ms);
        if (!frames.length) return t < FLAIR_MS;
        if (i >= frames.length) return false;
        view.texture = frames[i];
        view.visible = true;
        // (the strip was drawn round a standard hero: scaled to this one's height (and a little larger), at its feet; painted over the
        // board, not added as light, so it reads on a pale snowfield as on a dark cave)
        view.scale.set((sp.tall * FLAIR_SCALE) / (MERGE_FX.hero * MERGE_FX.cell));
        view.position.set(sp.x, sp.y);
        return true;
      },
    });
  }

  /** A relic's rule has fired on a hero (RELICS-2: the Phoenix's rise, the Warden's Medal, the Harness): its icon rises over the hero for a
   *  moment, with its name, then fades. The relics are not on the fight's screen otherwise (the owner's ask). */
  relicMark(unitId: number, id: string): void {
    const sp = this.sprites.get(unitId);
    const src = relicIcon(id);
    if (!sp) return;
    this.label(RELICS[id]?.name ?? '', sp.x, sp.y - sp.tall - 8, 0xffe9b0, 11, 1400, true);
    if (!src) return;
    const icon = new Sprite();
    // (the icon's image is loaded once and kept; it is a small data URL, so it is there at once after the first time)
    void relicTexture(src).then((tex) => {
      if (!icon.destroyed) icon.texture = tex;
    });
    icon.anchor.set(0.5, 1);
    icon.scale.set(isPainted(src) ? 0.19 : 1.5);
    icon.position.set(sp.x, sp.y - sp.tall - 24);
    this.root.addChild(icon);
    let t = 0;
    const life = 1400;
    this.items.push({
      view: icon,
      step: (dt) => {
        t += dt;
        if (!this.calm()) icon.y -= dt * 0.015;
        icon.alpha = t > life * 0.6 ? 1 - (t - life * 0.6) / (life * 0.4) : 1;
        return t < life;
      },
    });
  }

  /** A hero gains a level in the middle of a fight: a one-shot burst of light round it, a small pop, and "Lv N" over its head. */
  levelUp(unitId: number, level: number): void {
    const sp = this.sprites.get(unitId);
    if (!sp) return;
    sp.promote(2);
    promoteBurst(this.particles, 2, sp.x, sp.y, sp.tall);
    play(this.particles, 'light-pillar', sp.x, sp.y - sp.tall * 0.6, { scale: sp.tall / 24, frameMs: 65, alpha: 0.4, add: false, tint: 0xffdc88 });
    play(this.particles, 'light-wave', sp.x, sp.y, { scale: 2.2, frameMs: 55, alpha: 0.65, tint: 0xffdc88, delay: 100 });
    this.label(`Lv ${level}`, sp.x, sp.y - sp.tall - 14, 0xfff2a0, 12, 1300, true);
  }

  // ---- the movement toolkit (RPG-SPELLS batch 1): placeholders from the pack (`toolkitLooks.ts`) until the painted effects arrive ----

  // ---- BLENDER-FX (docs/notes/blender-fx.md): the Blender-rendered, pixelated frame sheets. Each helper plays a clip when its atlas has
  // loaded and says so; false means it has not (or the pipeline has not made it), and the caller plays its older look. A clip's frames
  // carry its own motion, so nothing here poses or tweens them: reduced motion holds a clip's one readable frame (`bfxFrame`), the battery
  // saver drops the soft glow and steps the loops at half their rate (`bfxBudget`). ----

  /** A clip's sprite, anchored where the middle of its tile sits in its frames, and its soft glow when it is a light (not on the battery saver). */
  private bfxSprites(key: string, mult = 1, flip = false): { sp: Sprite; glow: Sprite | null } | null {
    const c = bfxClip(key);
    const frames = bfxFrames(key);
    if (!c || !frames.length) return null;
    const dir = flip ? -1 : 1;
    const sp = new Sprite(frames[0]);
    sp.anchor.set(c.ax / c.w, c.ay / c.h);
    sp.scale.set(BFX_SCALE * mult * dir, BFX_SCALE * mult);
    const glows = bfxBudget(saverOn()).glow ? bfxGlows(key) : [];
    let glow: Sprite | null = null;
    if (c.g && glows.length) {
      glow = new Sprite(glows[0]);
      glow.anchor.set(c.g.ax / c.g.w, c.g.ay / c.g.h);
      glow.scale.set(BFX_GLOW_SCALE * mult * dir, BFX_GLOW_SCALE * mult);
      glow.blendMode = 'add';
    }
    return { sp, glow };
  }

  /** A clip played once with the middle of its tile at (x, y). A clip that lies on the ground (a ring, a circle, a crack) is laid on the
   *  tiles' tops under the fighters when `lie` says which tile it is on; any other stands in the effects' layer, thinned where it would
   *  hide a fighter (FX-CLEAR). `stretch` slows it; `glow` is the share of its glow it keeps. */
  private bfxOnce(key: string, x: number, y: number, o: { delay?: number; flip?: boolean; mult?: number; stretch?: number; glow?: number; lie?: { b: Battle; u: number; v: number } } = {}): boolean {
    const c = bfxClip(key);
    const made = this.bfxSprites(key, (o.mult ?? 1) * (this.boost !== 1 ? Math.min(this.boost, 1.5) : 1), o.flip);
    if (!c || !made) return false;
    const { sp, glow } = made;
    const frames = bfxFrames(key);
    const glows = bfxGlows(key);
    const life = bfxLife(c, o.stretch);
    const paint = c.layer === 'ground' && o.lie ? this.groundPaint(o.lie.b, (copy) => (copy.anchor.copyFrom(sp.anchor), copy.scale.copyFrom(sp.scale))) : null;
    const view = new Container();
    if (glow) view.addChild(glow);
    if (!paint) view.addChild(sp);
    view.position.set(x, y);
    view.visible = false;
    this.root.addChild(view);
    const reach = reachOfWidth(c.w * Math.abs(sp.scale.x));
    let own = -1;
    let ghost: Sprite | null = null;
    let thin = 1;
    const under: { box: Container; sp: Sprite; glow: Sprite | null }[] = [];
    // (how strongly the copy on the ground's rows is drawn, `ROW_CLIP`; 1 in a fighter's own layer and over no one)
    let low = 1;
    let t = -(o.delay ?? 0);
    this.items.push({
      view: {
        get destroyed() {
          return view.destroyed;
        },
        destroy: (opt) => {
          if (!view.destroyed) view.destroy(opt);
          for (const u of under) if (!u.box.destroyed) u.box.destroy({ children: true });
          if (ghost && !ghost.destroyed) ghost.destroy();
          paint?.destroy();
          if (paint) sp.destroy();
        },
      },
      step: (dt) => {
        t += dt;
        if (t < 0) return true;
        if (t >= life) return false;
        // (FX-CLEAR: thinned over a fighter, fixed when it first shows; a clip lying on the ground is under them already)
        if (own < 0) {
          const [l, top, r, bot] = bfxBox(c, x, y, Math.abs(sp.scale.y) / BFX_SCALE);
          const half = Math.min(r - l, bot - top) * 0.42;
          // (ON-FIGHTER: a clip over a fighter's body (a king's spell on a unit) goes under that body, in the fighter's own layer, at
          // its full strength; it was drawn over it at six tenths)
          const host = paint ? undefined : this.bodyAt((l + r) / 2, Math.min(y, bot) - half, half);
          if (host) {
            // (the view, glow and all, goes under the body a little larger than itself, `UNDER.SIZE`; and a second copy of the clip
            // stays over the fighter as thin as its measured cover of a body allows, so the spell is still seen to land on them:
            // under the body alone a heal was all but hidden by whom it healed)
            // (ROW-UNDER: a clip that lies flat on the ground (`layer: 'ground'`: rings, a disc of light) goes on the ground of every
            // row it covers, a copy on each, so it is under every fighter it lies over. A clip that rises (flames, a pillar) stays in
            // the one fighter's own layer: on a row it would stand up the screen over the fighters of the rows behind)
            const rows = c.layer === 'ground' ? this.rowLayers(bfxBox(c, x, y, (Math.abs(sp.scale.y) / BFX_SCALE) * UNDER.SIZE)) : [];
            if (rows.length) {
              view.scale.set(UNDER.SIZE);
              low = c.w * BFX_SCALE > TW * 1.5 ? ROW_CLIP.WIDE : ROW_CLIP.ONE;
              rows[0].addChild(view);
              for (const layer of rows.slice(1)) {
                const copy = this.bfxSprites(key, (o.mult ?? 1) * (this.boost !== 1 ? Math.min(this.boost, 1.5) : 1), o.flip);
                if (!copy) continue;
                const box = new Container();
                if (copy.glow) box.addChild(copy.glow);
                box.addChild(copy.sp);
                box.position.set(x, y);
                box.scale.set(UNDER.SIZE);
                layer.addChild(box);
                under.push({ box, sp: copy.sp, glow: copy.glow });
              }
            } else {
              const k = host.root.scale.x || 1;
              view.scale.set(UNDER.SIZE / k);
              view.position.set((x - host.root.x) / k, (y - host.root.y) / k);
              host.underLayer().addChild(view);
            }
            const top = this.bfxSprites(key, (o.mult ?? 1) * (this.boost !== 1 ? Math.min(this.boost, 1.5) : 1), o.flip);
            if (top) {
              ghost = top.sp;
              top.glow?.destroy();
              ghost.position.set(x + sp.x, y + sp.y);
              // (a clip wider than a tile and a half lies over more fighters than the one it was measured on, a dome over a party: over
              // them it is at the ceiling itself)
              thin = c.w * BFX_SCALE > TW * 1.5 ? PAINT_OVER : overAlpha(BODY_COVER[key] ?? 1);
              this.root.addChild(ghost);
            }
          }
          own = 1;
        }
        const f = bfxFrame(c, t, this.reduced, false, o.stretch);
        const a = bfxAlpha(t, life, this.reduced);
        view.visible = true;
        if (paint && o.lie) {
          paint.alpha = a;
          paint.place(o.lie.u, o.lie.v, reach, x, y, frames[f]);
        } else {
          sp.texture = frames[f];
          sp.alpha = a * own * low;
          if (ghost && !ghost.destroyed) {
            ghost.texture = frames[f];
            ghost.alpha = a * thin;
          }
        }
        if (glow) {
          glow.texture = glows[f] ?? glows[0];
          glow.alpha = a * BFX_GLOW_ALPHA * (o.glow ?? 1) * (own < 1 ? own : 1) * low;
        }
        for (const u of under) {
          if (u.box.destroyed) continue;
          u.sp.texture = sp.texture;
          u.sp.alpha = sp.alpha;
          if (u.glow && glow) {
            u.glow.texture = glow.texture;
            u.glow.alpha = glow.alpha;
          }
        }
        return true;
      },
    });
    return true;
  }

  /** ON-FIGHTER: a looping clip that stays ROUND a fighter (spirits circling it, a black sun over it): whole under the fighter's body,
   *  inside the fighter, and over the fighter only as thinly as its measured cover of a body allows (`overAlpha`). Without the fighter's
   *  view it is over the fighters, thinned. */
  private bfxRound(key: string, host: UnitSprite | undefined, where: () => [number, number], live: () => boolean): boolean {
    const thin = overAlpha(BODY_COVER[key] ?? 1);
    if (host && thin < 1) this.bfxStand(key, this.root, ...where(), live, { rise: true, follow: where, host });
    return this.bfxStand(key, this.root, ...where(), live, { rise: true, follow: where, over: true, alpha: thin });
  }

  /** A looping clip that stays while `live` holds, then fades: on `layer` (a tile's own ground, so it sorts with the fighters by depth:
   *  whoever stands on the tile is drawn over it) with the middle of its tile at (x, y). `rise` grows it from the ground as it comes (a wall);
   *  `dim` thins it (a fighter standing in it). */
  private bfxStand(key: string, layer: Container, x: number, y: number, live: () => boolean, o: { phase?: number; dim?: () => number; rise?: boolean; flip?: boolean; follow?: () => [number, number]; over?: boolean; host?: UnitSprite; alpha?: number } = {}): boolean {
    const c = bfxClip(key);
    const made = this.bfxSprites(key, 1, o.flip);
    if (!c || !made) return false;
    const { sp, glow } = made;
    const frames = bfxFrames(key);
    const glows = bfxGlows(key);
    const view = new Container();
    if (glow) view.addChild(glow);
    view.addChild(sp);
    view.position.set(x, y);
    view.alpha = 0;
    if (o.over) view.zIndex = 9999;
    // (ON-FIGHTER, `host`: it is drawn inside that fighter, under its body, in the fighter's own space, and goes with the fighter)
    const inside = (px: number, py: number): [number, number] => {
      const k = o.host!.root.scale.x || 1;
      view.scale.set(1 / k);
      return [(px - o.host!.root.x) / k, (py - o.host!.root.y) / k];
    };
    if (o.host) {
      view.position.set(...inside(x, y));
      o.host.underLayer().addChild(view);
    } else layer.addChild(view);
    const per = c.ms / c.n;
    const tall = sp.scale.y;
    let t = 0;
    let shown = 0;
    this.items.push({
      view,
      step: (dt) => {
        t += dt;
        const on = live() || t < BFX_FADE_MS;
        if (o.follow) view.position.set(...(o.host ? inside(...o.follow()) : o.follow()));
        shown = Math.max(0, Math.min(1, shown + (on ? dt : -dt) / (on ? BFX_FADE_MS : 300)));
        if (!on && shown <= 0) return false;
        const f = bfxFrame(c, t + (o.phase ?? 0) * per, this.reduced, saverOn());
        sp.texture = frames[f];
        if (o.rise && !this.reduced) sp.scale.y = tall * (0.35 + 0.65 * Math.min(1, t / 220));
        view.alpha = shown * (o.dim?.() ?? 1) * (o.alpha ?? 1);
        if (glow) {
          glow.texture = glows[f] ?? glows[0];
          glow.alpha = BFX_GLOW_ALPHA;
        }
        return true;
      },
    });
    return true;
  }

  /** Whether a king's spell has its Blender-rendered sheets loaded: then they play in place of its older painted layers. */
  private bfxSpellReady(id: SpellId): boolean {
    return (['cast', 'hit', 'fly', 'land', 'stand'] as SpellPartName[]).some((part) => {
      const key = spellBfx(id, part);
      return !!key && bfxFrames(key).length > 0;
    });
  }

  /** A cloud's expiry comes from this cast, including the longer third rank. */
  private cloudUntil(b: Battle, u: number, v: number): number {
    return b.spells.clouds.findLast(c => c.u === u && c.v === v)?.until ?? b.t + SPELL_GLOW.poison.ms;
  }

  /** The king's casts. Contacts and wall tiles have their own events. */
  private bfxSpell(b: Battle, e: Extract<BattleEvent, { kind: 'spell' }>, centre: { x: number; y: number }): boolean {
    if (MAGIC_SPELL[e.id]) {
      // The wave travels from the chosen tile over the legal footprint, even at a board edge.
      // All other new spells follow their actual recipients in spellFx.
      if (e.id === 'frost') {
        if (this.trial.on) {
          for (const t of spellTiles(b.board, e.id, e.u, e.v, rankOf(b, e.id))) this.trialStand(b, 'frost', t.u, t.v, trialIce(Math.abs(t.u - e.u) + Math.abs(t.v - e.v), this.reduced));
          return true;
        }
        for (const t of spellTiles(b.board, e.id, e.u, e.v, rankOf(b, e.id))) {
          const wave = frostWave(Math.abs(t.u - e.u) + Math.abs(t.v - e.v), this.reduced, saverOn());
          if (wave) magicHit(this.particles, ...this.tilePos(b, t.u, t.v), wave, this.reduced, wave.delay);
        }
      }
      return true;
    }
    if (e.id === 'quake' || e.id === 'gale' || isCommand(e.id)) return true;
    if (e.id === 'resurrect' || e.id === 'raisedead' || e.id === 'blink' || e.id === 'mirage') return true;
    if (e.id === 'shield' || e.id === 'bulwark' || e.id === 'firewall' || e.id === 'icewall' || e.id === 'bonewall') return true;
    if (e.id === 'sunbeam' || e.id === 'lance') {
      const paths = rayPaths(e.id, spellTiles(b.board, e.id, e.u, e.v, rankOf(b, e.id)));
      for (const path of paths) {
        const points = path.map(({ u, v }): [number, number] => {
          const [x, y] = this.tilePos(b, u, v);
          return [x, y - 22];
        });
        const flight = rayFlight(e.id, path, points, this.particles, this.reduced, paths.length > 1);
        if (flight) {
          this.root.addChild(flight.view);
          this.items.push(flight);
        }
      }
      return true;
    }
    if (e.id === 'poison') return true; // Lay the mist above the tile tint in spell().
    if (!this.bfxSpellReady(e.id)) return false;
    const cast = spellBfx(e.id, 'cast');
    if (cast) this.bfxOnce(cast, centre.x, centre.y, SPELLS[e.id].target === 'all' ? {} : { lie: { b, u: e.u, v: e.v } });
    return true;
  }

  // RPG-SPELLS painted effects (docs/notes/spell-art.md): each helper draws a painted part when its atlas has loaded and says so;
  // false means none is painted, and the caller draws its placeholder. Normal blending (the brief's rule), and a painting laid over
  // a fighter's body is thinned (FX-CLEAR, `overFighter.ts`). Loops never fade to nothing until they end; reduced motion holds a
  // loop's first frame.

  /** A painted part played once at (x, y): its foot there when it stands on the ground, else its middle. */
  private paintOnce(key: string, x: number, y: number, o: { mult?: number; delay?: number; rotation?: number; stretchX?: number; stretchY?: number; layer?: Particles } = {}): boolean {
    const frames = spellFrames(key);
    const p = spellPart(key);
    if (!frames.length || !p) return false;
    const scale = spellScale(key, o.mult);
    const drawn = p.cell * scale;
    (o.layer ?? this.particles).spawn({
      frames,
      x,
      y: y + (0.5 - spellAnchorY(key)) * drawn,
      scale,
      frameMs: 70,
      prio: true,
      half: drawn * 0.42 * Math.max(1, Math.abs(o.stretchX ?? 1)),
      ...(o.delay ? { delay: o.delay } : {}),
      ...(o.rotation ? { rotation: o.rotation } : {}),
      ...(o.stretchX ? { stretchX: o.stretchX } : {}),
      ...(o.stretchY ? { stretchY: o.stretchY } : {}),
    });
    return true;
  }

  /** A painted streak (painted pointing right) laid along the line from (x0, y0) to (x1, y1), stretched to reach. */
  private paintAlong(key: string, x0: number, y0: number, x1: number, y1: number, o: { delay?: number; layer?: Particles } = {}): boolean {
    const p = spellPart(key);
    if (!p || !spellFrames(key).length) return false;
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 4) return true;
    const drawn = p.cell * spellScale(key);
    return this.paintOnce(key, (x0 + x1) / 2, (y0 + y1) / 2, {
      ...o,
      rotation: Math.atan2(y1 - y0, x1 - x0),
      stretchX: Math.max(0.4, Math.min(2.5, len / (drawn * 0.84))),
      // (a streak going left is turned half round: flipped, so its painting stays the right way up)
      ...(x1 < x0 ? { stretchY: -1 } : {}),
    });
  }

  /** A painted loop following `where` while `live` holds, then fading out. */
  private paintLoop(key: string, where: () => [number, number], live: () => boolean, o: { mult?: number; depthOf?: () => number; alpha?: number; dim?: () => number; onGone?: () => void; tint?: number; ground?: { b: Battle; tile: () => { u: number; v: number } | null } } = {}): boolean {
    const frames = spellFrames(key);
    if (!frames.length) return false;
    if (o.ground && this.paintGround(key, frames, where, live, o, o.ground)) return true;
    const sp = new Sprite(frames[0]);
    if (o.tint !== undefined) sp.tint = o.tint;
    sp.anchor.set(0.5, spellAnchorY(key));
    sp.scale.set(spellScale(key, o.mult));
    const full = o.alpha ?? 1;
    sp.alpha = 0;
    this.root.addChild(sp);
    let t = 0;
    let gone = false;
    this.items.push({
      view: sp,
      step: (dt) => {
        t += dt;
        const [x, y] = where();
        sp.position.set(x, y);
        if (o.depthOf) sp.zIndex = o.depthOf();
        if (!this.reduced) sp.texture = frames[Math.floor(t / 90) % frames.length];
        if (!gone && !live()) gone = true;
        if (gone) {
          sp.alpha = Math.max(0, sp.alpha - dt / 300);
          if (sp.alpha <= 0) o.onGone?.();
          return sp.alpha > 0;
        }
        // (in over 150 ms, so it does not pop; down to its `dim` while a fighter stands in it, BATTLE-FEEL round 2)
        sp.alpha = towards(sp.alpha, full * (o.dim?.() ?? 1), dt);
        return true;
      },
    });
    return true;
  }

  /** FIXES-4: `paintLoop` lying on the ground (`GroundPaint`): a copy on each tile it covers, under the fighters standing in it. */
  private paintGround(key: string, frames: Texture[], where: () => [number, number], live: () => boolean, o: { mult?: number; alpha?: number; onGone?: () => void; tint?: number }, g: { b: Battle; tile: () => { u: number; v: number } | null }): boolean {
    const scale = spellScale(key, o.mult);
    const p = spellPart(key);
    const look = (sp: Sprite) => {
      sp.anchor.set(0.5, spellAnchorY(key));
      sp.scale.set(scale);
      if (o.tint !== undefined) sp.tint = o.tint;
    };
    const paint = this.groundPaint(g.b, look);
    if (!paint || !p) return false;
    const reach = reachOfWidth(p.cell * scale);
    const full = o.alpha ?? 1;
    let t = 0;
    let gone = false;
    let tile = g.tile();
    this.items.push({
      view: paint,
      step: (dt) => {
        t += dt;
        tile = g.tile() ?? tile;
        const [x, y] = where();
        if (tile) paint.place(tile.u, tile.v, reach, x, y, this.reduced ? frames[0] : frames[Math.floor(t / 90) % frames.length]);
        if (!gone && !live()) gone = true;
        if (gone) {
          paint.alpha = Math.max(0, paint.alpha - dt / 300);
          if (paint.alpha <= 0) o.onGone?.();
          return paint.alpha > 0;
        }
        paint.alpha = Math.min(full, paint.alpha + (full * dt) / 150);
        return true;
      },
    });
    return true;
  }

  /** A painted beam (seamless at its ends) tiled from `a` to `z` for `ms`: as many whole segments as reach, squeezed to fit. */
  private paintBeam(key: string, a: () => [number, number], z: () => [number, number], ms: number): boolean {
    const frames = spellFrames(key);
    const p = spellPart(key);
    if (!frames.length || !p) return false;
    const scale = spellScale(key) * ultScale('beam', this.boost !== 1);
    const seg = p.cell * spellScale(key);
    const view = new Container();
    this.root.addChild(view);
    const parts: Sprite[] = [];
    let t = 0;
    this.items.push({
      view,
      step: (dt) => {
        t += dt;
        if (t >= ms) return false;
        const [ax, ay] = a();
        const [zx, zy] = z();
        const len = Math.max(1, Math.hypot(zx - ax, zy - ay));
        const n = Math.max(1, Math.round(len / seg));
        while (parts.length < n) {
          const sp = new Sprite(frames[0]);
          sp.anchor.set(0, 0.5);
          view.addChild(sp);
          parts.push(sp);
        }
        const ang = Math.atan2(zy - ay, zx - ax);
        const piece = len / n;
        const tex = frames[this.reduced ? 0 : Math.floor(t / 90) % frames.length];
        const fade = Math.min(1, t / 120, (ms - t) / 200);
        parts.forEach((sp, i) => {
          sp.visible = i < n;
          if (i >= n) return;
          const mx = ax + Math.cos(ang) * piece * (i + 0.5);
          const my = ay + Math.sin(ang) * piece * (i + 0.5);
          sp.texture = tex;
          sp.position.set(ax + Math.cos(ang) * piece * i, ay + Math.sin(ang) * piece * i);
          sp.rotation = ang;
          sp.scale.set(piece / p.cell, scale);
          sp.alpha = coverAlpha(fade, this.overBody(mx, my, seg * 0.2));
        });
        return true;
      },
    });
    return true;
  }

  /** ART-WIRE-SMALL: the painted low fire (`GROUND_FIRE`) burning on the tile (u, v) whose middle is (x, y), on that tile's ground (so
   *  it sorts with the fighters by depth, under one standing in it), in over 150 ms and out over 300 ms. False before the strip has loaded. */
  private groundFire(u: number, v: number, x: number, y: number, live: () => boolean): boolean {
    const frames = wiredFrames('groundFire');
    if (!frames.length) return false;
    const sp = new Sprite(frames[0]);
    sp.anchor.set(0.5, GROUND_FIRE.anchorY);
    sp.scale.set(GROUND_FIRE.scale);
    sp.position.set(x, y);
    sp.alpha = 0;
    this.groundOf(u, v).addChild(sp);
    let t = 0;
    let gone = false;
    this.items.push({
      view: sp,
      step: (dt) => {
        t += dt;
        sp.texture = frames[groundFireFrame(t, this.reduced)];
        if (!gone && t > 200 && !live()) gone = true;
        if (gone) {
          sp.alpha = Math.max(0, sp.alpha - dt / 300);
          return sp.alpha > 0;
        }
        sp.alpha = towards(sp.alpha, 1, dt);
        return true;
      },
    });
    return true;
  }

  /** ART-WIRE-SMALL: Ilyra's guardian of light (`GUARDIAN`) over a friend Death Denied holds: it comes down behind them, spreads its wings
   *  to catch them and fades, drawn in the fighter's own layer under the body, so the friend is seen in front of it. */
  private guardianOver(sp: UnitSprite, delay = 0): void {
    const frames = wiredFrames('guardian');
    if (!frames.length) return;
    const g = new Sprite(frames[0]);
    const k = sp.root.scale.x || 1;
    g.anchor.set(0.5, GUARDIAN.anchorY);
    g.scale.set(GUARDIAN.scale / k);
    g.alpha = 0;
    sp.underLayer().addChild(g);
    let t = -delay;
    this.items.push({
      view: g,
      step: (dt) => {
        t += dt;
        if (t < 0) return true;
        const f = guardianFrame(t, this.reduced);
        if (f < 0) return false;
        g.texture = frames[f];
        g.alpha = GUARDIAN.alpha;
        return true;
      },
    });
  }

  /** A painted wall tile at its foot (x, y): it rises, stands (a gentle loop) while `live` holds, then breaks down to nothing, all in
   *  the one sprite, so nothing blinks between the parts. A wall with no rise (the wind) comes in over 200 ms, and with no break
   *  fades out. */
  private paintWall(sheet: string, x: number, y: number, live: () => boolean, dim?: () => number): boolean {
    const stand = spellFrames(`${sheet}.stand`);
    if (!stand.length) return false;
    const rise = spellFrames(`${sheet}.rise`);
    const fall = spellFrames(`${sheet}.break`);
    const sp = new Sprite(rise[0] ?? stand[0]);
    sp.anchor.set(0.5, spellAnchorY(`${sheet}.stand`));
    sp.scale.set(spellScale(`${sheet}.stand`));
    sp.position.set(x, y);
    sp.zIndex = 0;
    sp.alpha = rise.length ? 1 : 0;
    this.root.addChild(sp);
    const riseMs = rise.length * 70;
    let t = 0;
    let end = -1;
    this.items.push({
      view: sp,
      step: (dt) => {
        t += dt;
        if (end < 0 && t >= Math.min(riseMs, 200) && !live()) end = t;
        if (end >= 0) {
          const f = Math.floor((t - end) / 70);
          if (!fall.length) {
            sp.alpha = Math.max(0, sp.alpha - dt / 300);
            return sp.alpha > 0;
          }
          if (f >= fall.length) return false;
          sp.texture = fall[f];
          // (the last frames thin out, so the rubble goes softly)
          sp.alpha = Math.min(1, (fall.length - (t - end) / 70) / 2);
          return true;
        }
        if (!rise.length || t >= riseMs) sp.alpha = towards(sp.alpha, dim?.() ?? 1, dt);
        if (t < riseMs) sp.texture = rise[Math.floor(t / 70)];
        else sp.texture = this.reduced ? stand[0] : stand[Math.floor((t - riseMs) / 110) % stand.length];
        return true;
      },
    });
    return true;
  }

  /** A painted shove (a burst of air and a skid along the ground) or pull (a tether from the one dragged to the puller's side, and a
   *  grip as it yanks). A launch's own event draws the throw. */
  private paintShove(b: Battle, e: Extract<BattleEvent, { kind: 'shove' }>): boolean {
    const to = this.sprites.get(e.to);
    const last = e.path[e.path.length - 1];
    if (!to || !last || e.how === 'launch') return false;
    const [lx, ly] = this.tilePos(b, last.u, last.v);
    if (e.how === 'drag') {
      if (!spellFrames(PAINT.tether).length) return false;
      // (the puller stands one tile on from where the drag stops, the way it came: the sprite is still where it was dragged from)
      const d = Math.max(1, Math.hypot(lx - to.x, ly - to.y));
      const step = Math.hypot(TW / 2, TH / 2);
      const [px, py] = [lx + ((lx - to.x) / d) * step, ly + ((ly - to.y) / d) * step];
      const lift = to.tall * 0.45;
      this.paintBeam(PAINT.tether, () => [to.x, to.y - lift], () => [px, py - lift], e.ms + 250);
      this.paintOnce(PAINT.grip, to.x, to.y - lift);
      return true;
    }
    if (!spellFrames(PAINT.shove).length) return false;
    const left = lx < to.x;
    this.paintOnce(PAINT.shove, to.x, to.y - to.tall * 0.45, left ? { stretchX: -1 } : {});
    if (!saverOn() || e.path.length > 2) this.paintAlong(PAINT.skid, to.x, to.y - 2, lx, ly - 2, { delay: 40 });
    return true;
  }

  /** A painted aura (session B): its ground loop, sized to the reach's diamond, and a few motes circling it; a sheet with a strike in
   *  place of motes (the storm cloud's bolt, the spikes' jab, the circle of death's flare) strikes a spot in its reach now and then.
   *  `hang`: the painting hangs over the centre at its own size (the storm cloud) and its bolts fall from it. `tint`: the Dirge's notes. */
  private paintAura(sheet: string, reach: number, centre: () => [number, number], live: () => boolean, onGone: () => void, o: { groundOnly?: boolean; hang?: boolean; tint?: number; ground?: { b: Battle; tile: () => { u: number; v: number } | null } } = {}): boolean {
    const ground = spellPart(`${sheet}.ground`);
    if (!ground || !spellFrames(`${sheet}.ground`).length) return false;
    const lift = o.hang ? TW * 1.6 : 0;
    const shown = this.paintLoop(`${sheet}.ground`, () => {
      const [x, y] = centre();
      return [x, y - lift];
    }, live, { mult: o.hang ? HANG_MULT : ((reach + 0.5) * 2) / ground.size, depthOf: () => (o.hang ? 9999 : -1), alpha: o.groundOnly ? 0.3 : AURA_ALPHA_OF[sheet] ?? AURA_ALPHA, onGone, tint: o.tint, ground: o.hang ? undefined : o.ground });
    if (!shown) return false;
    if (o.groundOnly) return true;
    // Call Lightning sends its own targeted arc each second. Keep the cloud and omit the random bolts.
    if (sheet !== 'storm-cloud' && spellFrames(`${sheet}.impact`).length && !this.reduced) {
      // (a strike in the reach every so often while it lasts: from the cloud's belly when it hangs, else on the ground)
      const every = saverOn() ? 1600 : 900;
      let next = 300;
      let t = 0;
      this.items.push({
        view: new Container(),
        step: (dt) => {
          t += dt;
          if (!live()) return false;
          if (t < next) return true;
          next = t + every;
          const [x, y] = centre();
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * reach * TW * 0.4;
          this.paintOnce(`${sheet}.impact`, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.5 - (o.hang ? lift * 0.45 : 0));
          return true;
        },
      });
    }
    if (!spellFrames(`${sheet}.motes`).length) return true;
    // (what circles in it: three small motes close in, or the sheet's own (`AURA_MOTES`: Spirit Guardians' spirits, large and clear))
    const own = AURA_MOTES[sheet];
    // (BLENDER-FX: the rendered loop of what circles, following the caster, rising out of the ground as it comes, over the fighters)
    // (ON-FIGHTER: whole under the body of the fighter it circles, and over the fighters only thinly)
    if (own?.bfx) {
      const [hx, hy] = centre();
      if (this.bfxRound(own.bfx, this.bodyAt(hx, hy - 10, 8), centre, live)) return true;
    }
    // (AURAS-BLENDER: an aura's own small motes are in its ground's picture now, adrift just over the ground and under whoever
    // stands in it. Circling in the air here they passed in front of the fighters. Only a sheet with motes of its own to say
    // (`AURA_MOTES`: Spirit Guardians' spirits, when their rendered loop has not loaded) still circles them)
    if (!own) return true;
    const n = own ? (saverOn() ? own.saver : own.n) : saverOn() ? 1 : 3;
    const r = own ? own.r * TW : (reach + 0.5) * TW * 0.35;
    const born = performance.now();
    for (let i = 0; i < n; i++)
      this.paintLoop(`${sheet}.motes`, () => {
        const [x, y] = centre();
        const a = (this.reduced ? 0 : (performance.now() - born) / (own?.turn ?? 1400)) + (i * Math.PI * 2) / n;
        return [x + Math.cos(a) * r, y - (own?.lift ?? 14) + Math.sin(a) * r * 0.5];
      }, live, { tint: o.tint, ...(own ? { mult: own.mult, depthOf: () => 9999 } : {}) });
    return true;
  }

  /** A look's one-off strip at a point. */
  private lookOnce(l: Look, x: number, y: number, scale: number): void {
    if (l.paint && this.paintOnce(l.paint, x, y)) return;
    const frames = l.once ? PACK[l.once] : undefined;
    if (!frames?.length) return;
    this.particles.spawn({ frames, x, y, scale, frameMs: 60, add: true, prio: true, ...(l.tint ? { tint: l.tint } : {}), ...(l.alpha ? { alpha: l.alpha } : {}) });
  }

  /** A look's strip looped at a point while `live` holds (it may move, `where`); it fades out when `live` stops holding. Reduced motion
   *  holds its first frame. */
  private lookLoop(l: Look, where: () => [number, number], scale: number, live: () => boolean, depthOf?: () => number, dim?: () => number): void {
    if (l.paint && this.paintLoop(l.paint, where, live, { depthOf, dim })) return;
    const frames = l.loop ? PACK[l.loop] : undefined;
    if (!frames?.length) return;
    const sp = new Sprite(frames[0]);
    sp.anchor.set(0.5, 0.6);
    sp.scale.set(scale);
    if (l.tint) sp.tint = l.tint;
    sp.alpha = l.alpha ?? 0.9;
    sp.blendMode = 'add';
    this.root.addChild(sp);
    let t = 0;
    let gone = false;
    this.items.push({
      view: sp,
      step: (dt) => {
        t += dt;
        const [x, y] = where();
        sp.position.set(x, y);
        if (depthOf) sp.zIndex = depthOf();
        if (!this.reduced) sp.texture = frames[Math.floor(t / 90) % frames.length];
        if (!gone && !live()) gone = true;
        if (gone) {
          sp.alpha = Math.max(0, sp.alpha - dt / 300);
          return sp.alpha > 0;
        }
        // (a pack loop is one painted still, so it is posed: a flame leans and licks, a ward breathes and turns)
        const pose = paintHeld(sp, t, scale, 0, l.alpha ?? 0.9, this.reduced);
        if (pose) {
          sp.blendMode = 'add';
          sp.alpha = Math.min(1, t / 150) * (l.alpha ?? 0.9) * (dim?.() ?? 1);
          sp.position.set(x + pose.dx * 32 * scale, y + pose.dy * 32 * scale);
        }
        return true;
      },
    });
  }

  /** A raised wall's tile: it rises (a burst), stands (the ruined-wall prop for a solid one, and its loop) and goes when the sim no longer has it. */
  private wallTile(b: Battle, u: number, v: number, kind: WallKind): void {
    const look = WALL_LOOKS[kind];
    const [x, y] = this.tilePos(b, u, v);
    const i = v * b.board.w + u;
    const live = () => !!b.walls?.some((w) => w.i === i && w.kind === kind && w.until > b.t);
    if (kind === 'fire' && this.trial.on) return this.trialStand(b, 'fire', u, v, { size: TRIAL_BURN.size * 1.25, delay: 0, live });
    // (BATTLE-FEEL round 2: a wall's loop thins while a fighter stands in it, so it does not hide them, `WALL_DIM`)
    const dim = () => (b.units.some((x) => x.alive && x.u === u && x.v === v) ? WALL_DIM : 1);
    // (KING-SPELLS batch 5: a wall the king raised, `by` 0, stands as its spell's own painted loop)
    const walls = b.walls ?? [];
    const tile = walls.find(w => w.i === i && w.kind === kind && w.until > b.t);
    const king = tile?.by === 0 ? KING_WALL[kind] : undefined;
    if (tile?.by === 0 && kind === 'stone' && this.pikes && royalReady('pikeWall')) {
      this.items.push(royalWall(x, y, this.groundOf(u, v), () => tile.until > b.t && !!b.walls?.includes(tile), this.reduced, 45 * Math.abs(wallOffset(walls, tile, b.board.w))));
      return;
    }
    if (tile?.by === 0 && (kind === 'ice' || kind === 'stone')) {
      const segment = paintedWall(kind === 'ice' ? 'icewall' : 'bonewall', x, y,
        wallOffset(walls, tile, b.board.w), getFrame().rot % 2 !== 0,
        () => tile.until > b.t && !!b.walls?.includes(tile), this.reduced, saverOn());
      this.groundOf(u, v).addChild(segment.view);
      this.items.push(segment);
      return;
    }
    if (king && kind === 'fire') {
      const flame = paintedHazard('firewall', x, y, standPhase(u, v, 4), live, dim, this.reduced, saverOn());
      this.groundOf(u, v).addChild(flame.view);
      this.items.push(flame);
      return;
    }
    // (BLENDER-FX: the king's wall stands as its spell's rendered loop, on its own tile's ground, so it sorts with the fighters by depth)
    const stand = king ? spellBfx(BFX_WALL_SPELL[kind] ?? 'firewall', 'stand') : undefined;
    if (stand && BFX_WALL_SPELL[kind] && this.bfxStand(stand, this.groundOf(u, v), x, y, live, { phase: standPhase(u, v, bfxClip(stand)?.n ?? 1), dim, rise: true })) return;
    if (king && this.paintWall(king, x, y + 2, live, dim)) return;
    // (ART-WIRE-SMALL: a fire wall burns low on its tile's ground, the owner's painted loop, so a fighter standing in it is seen)
    if (kind === 'fire' && this.groundFire(u, v, x, y, live)) return;
    if (look.paint && this.paintWall(look.paint, x, y + 2, live, dim)) return;
    this.lookOnce(look, x, y - 8, 1.6);
    if (look.prop && kitArt) {
      const sp = new Sprite(kitArt.walls[(u + v) % 2]);
      sp.anchor.set(0.5, 0.85);
      sp.scale.set(TW / Math.max(1, sp.texture.width));
      if (look.tint) sp.tint = look.tint;
      sp.position.set(x, y);
      // (standing on its tile's ground, so it sorts with the fighters by depth)
      this.groundOf(u, v).addChild(sp);
      let t = 0;
      this.items.push({ view: sp, step: (dt) => ((t += dt), live() || t < 200 ? true : ((sp.alpha = Math.max(0, sp.alpha - dt / 300)), sp.alpha > 0)) });
    }
    this.lookLoop(look, () => [x, y - 10], kind === 'wind' ? 1.4 : 1.2, live, undefined, dim);
  }

  private toolkit(b: Battle, e: Extract<BattleEvent, { kind: 'shove' | 'launch' | 'slam' | 'fall' | 'burrow' | 'swap' | 'aura' | 'wallBreak' }>): void {
    const saver = saverOn();
    if (e.kind === 'shove') {
      if (this.paintShove(b, e)) return;
      // (dust kicked up along the slide)
      for (const at2 of saver ? e.path.slice(-1) : e.path) {
        const [x, y] = this.tilePos(b, at2.u, at2.v);
        this.particles.spawn({ frames: VFX.dustWhite, x: x + jitter(4), y: y - 4, scale: 1.1, life: 420, alpha: 0.75 });
      }
    } else if (e.kind === 'launch') {
      const [x0, y0] = this.tilePos(b, e.from.u, e.from.v);
      const [x1, y1] = this.tilePos(b, e.land.u, e.land.v);
      this.lookOnce(MOVE_LOOKS.lift, x0, y0 - 6, 1.4);
      // (painted: a chunk of rock or two spinning along with the one thrown)
      const flier = this.sprites.get(e.to);
      const until = b.t + e.ms;
      if (flier)
        for (const [dx, dy] of saver ? [[-10, 0]] : [[-12, -2], [10, -14]])
          this.paintLoop(PAINT.flight, () => [flier.x + dx, flier.y - flier.tall * 0.4 + dy], () => b.t < until);
      this.later(e.ms, () => {
        this.lookOnce(MOVE_LOOKS.land, x1, y1 - 4, 1.5);
        this.trauma = Math.min(1, this.trauma + 0.15);
      });
    } else if (e.kind === 'slam') {
      const to = this.sprites.get(e.to);
      if (to) this.lookOnce(MOVE_LOOKS.slam, to.x, to.y - to.tall * 0.4, 1.3);
      this.trauma = Math.min(1, this.trauma + 0.2);
    } else if (e.kind === 'fall') {
      const to = this.sprites.get(e.to);
      if (to) this.label('Fall!', to.x, to.y - to.tall - 10, 0xffd0a0, 12, 900);
    } else if (e.kind === 'burrow') {
      const [x, y] = this.tilePos(b, e.u, e.v);
      if (e.phase === 'up') {
        this.lookOnce(MOVE_LOOKS.erupt, x, y - 8, 2.2);
        this.trauma = Math.min(1, this.trauma + 0.3);
        return;
      }
      this.lookOnce(MOVE_LOOKS.dig, x, y - 6, 1.6);
      // (the mound runs along the tunnel under the ground for as long as the burrower is under)
      const path = [{ u: e.u, v: e.v }, ...e.path];
      const start = b.t;
      let near = path[0];
      const where = (): [number, number] => {
        const f = Math.max(0, Math.min(1, (b.t - start) / Math.max(1, e.ms)));
        const k = f * (path.length - 1);
        near = path[Math.round(k)];
        const a = path[Math.floor(k)];
        const z = path[Math.min(path.length - 1, Math.floor(k) + 1)];
        const [ax, ay] = this.tilePos(b, a.u, a.v);
        const [zx, zy] = this.tilePos(b, z.u, z.v);
        const r = k - Math.floor(k);
        return [ax + (zx - ax) * r, ay + (zy - ay) * r - 2];
      };
      const me = b.units.find((x) => x.id === e.by);
      const under = () => !!me?.under && me.alive;
      if (spellFrames(MOVE_LOOKS.mound.paint).length) {
        this.lookLoop(MOVE_LOOKS.mound, where, 1.4, under, () => depth(near.u, near.v) + 5);
        return;
      }
      // (a heaped ridge of earth over the tunnel, with the dust strip churning on it: drawn where the painted burrow is not loaded)
      const g = new Graphics();
      g.ellipse(0, 0, 22, 9).fill({ color: 0x4a3426, alpha: 0.95 });
      g.ellipse(0, -4, 16, 7).fill({ color: 0x7a5a40, alpha: 0.95 });
      g.ellipse(-4, -7, 8, 3).fill({ color: 0xa88660, alpha: 0.9 });
      for (const [x, y] of [[-14, 1], [12, -1], [3, 4]]) g.circle(x, y, 2.2).fill({ color: 0x8a8070 });
      this.root.addChild(g);
      let t = 0;
      this.items.push({
        view: g,
        step: (dt) => {
          t += dt;
          const [x, y] = where();
          g.position.set(x, y + 2);
          g.zIndex = depth(near.u, near.v) + 4;
          if (!this.reduced) g.scale.set(1 + 0.08 * Math.sin(t / 90), 1);
          if (!under()) {
            g.alpha = Math.max(0, g.alpha - dt / 200);
            return g.alpha > 0;
          }
          return true;
        },
      });
      this.lookLoop(MOVE_LOOKS.mound, where, 1.4, under, () => depth(near.u, near.v) + 5);
    } else if (e.kind === 'swap') {
      for (const id of [e.a, e.b]) {
        const s = this.sprites.get(id);
        if (s) this.lookOnce(MOVE_LOOKS.swap, s.x, s.y - s.tall * 0.45, 1.4);
      }
      // (painted: a ribbon of light linking the two as they trade places)
      const sa = this.sprites.get(e.a);
      const sb = this.sprites.get(e.b);
      if (sa && sb) this.paintBeam(PAINT.swapLink, () => [sa.x, sa.y - sa.tall * 0.45], () => [sb.x, sb.y - sb.tall * 0.45], 500);
    } else if (e.kind === 'aura') {
      this.aura(b, e);
    } else {
      // (a painted ice wall plays its own break as the sim lets it go: `paintWall`)
      if (spellFrames('wall-ice.stand').length) return;
      const [x, y] = this.tilePos(b, e.u, e.v);
      this.lookOnce(MOVE_LOOKS.shatter, x, y - 10, 1.6);
    }
  }

  /** An aura: a ring over the ground of its reach (a diamond of tiles, as the grid counts reach), turning at its heart, round its caster
   *  or on its tile, for as long as the sim keeps it. */
  private aura(b: Battle, e: Extract<BattleEvent, { kind: 'aura' }>): void {
    const look = auraLook(e.what);
    const me = b.units.find((x) => x.id === e.by);
    const live = () => !!b.auras?.some((a) => a.by === e.by && a.what === e.what && a.until > b.t);
    if (b.auras?.some((a) => a.by === e.by && a.what === e.what) && this.auraShown.has(`${e.by}:${e.what}`)) return;
    this.auraShown.add(`${e.by}:${e.what}`);
    const centre = (): [number, number] => {
      const c = e.at ?? me ?? { u: 0, v: 0 };
      return this.tilePos(b, c.u, c.v);
    };
    const tile = () => e.at ?? (me ? { u: me.u, v: me.v } : null);
    const onGone = () => this.auraShown.delete(`${e.by}:${e.what}`);
    const host = this.sprites.get(e.by);
    if (look.paint === 'storm-cloud' && host && !e.at) {
      this.items.push(stormCloud(this.root, () => [host.x, host.y], live, onGone, this.reduced, saverOn()));
      return;
    }
    const guardians = look.paint === 'spirit-guardians' && host && !e.at;
    if (guardians) this.items.push(spiritGuardians(this.root, host, live, onGone, this.reduced, saverOn()));
    if (look.paint && this.paintAura(look.paint, e.reach, centre, live, guardians ? () => undefined : onGone,
      { hang: look.hang, ground: { b, tile }, groundOnly: guardians, tint: guardians ? 0xffe3a2 : undefined })) return;
    // (FIXES-4: the reach's tiles tinted, a rim round them, each on its tile's ground under whoever stands in it; laid again as it moves.
    // FX-ALIVE: a living patch, its rim bright and its fill faint, each tile breathing on its own beat)
    const el = skillElement(e.what);
    let g = this.alivePatch(b, [], look.ring);
    let at = '';
    const lay = (c: { u: number; v: number }) => {
      g.destroy();
      // (FX-PLACE: the diamond of its reach, as the sim counts it (Manhattan); it was the square round it, half again as many tiles)
      g = this.alivePatch(b, auraTiles(b.board, c, e.reach), look.ring, el);
    };
    const view = { get destroyed() { return g.destroyed; }, destroy: () => g.destroy() };
    let t = 0;
    let gone = false;
    let alpha = 1;
    this.items.push({
      view,
      step: (dt) => {
        t += dt;
        const c = tile() ?? { u: 0, v: 0 };
        if (`${c.u},${c.v}` !== at) {
          at = `${c.u},${c.v}`;
          lay(c);
        }
        if (!gone && !live()) gone = true;
        // (it breathes while it lasts, then fades out)
        if (!gone && !this.reduced) alpha = 0.8 + 0.2 * Math.sin(t / 350);
        if (gone) {
          alpha = Math.max(0, alpha - dt / 300);
          if (alpha <= 0) this.auraShown.delete(`${e.by}:${e.what}`);
        }
        g.strength = alpha;
        if (alpha <= 0) g.destroy();
        return alpha > 0;
      },
    });
    if (guardians) return;
    // (FX-ALIVE: the loop at its heart thins while a fighter stands there, its caster most often)
    this.lookLoop(look, () => {
      const [x, y] = centre();
      return [x, y - 4];
    }, 1.3, live, undefined, () => {
      const c = tile();
      return c && b.units.some((x) => x.alive && x.u === c.u && x.v === c.v) ? ALIVE.OCCUPIED + 0.1 : 1;
    });
  }

  /** The healers' painted spells (RPG-SPELLS batch 2, session C), over the looks their skills already play: by the skill's key, a part
   *  played at the caster, or at each fighter the cast healed, struck or marked in the same tick. */
  private healerPaint(events: BattleEvent[]): void {
    for (const e of events) {
      if (e.kind !== 'skill') continue;
      this.setEpic(epicEvent(e, this.epic));
      const look = HEALER_PAINT[e.name];
      if (!look) continue;
      const by = this.sprites.get(e.by);
      if (!by) continue;
      if (look.on === 'caster') {
        this.paintOnce(look.part, by.x, by.y, { delay: e.ms * 0.6 });
        continue;
      }
      const to = new Set<number>();
      for (const x of events) {
        if ((x.kind === 'heal' && x.by === e.by && x.amount > 0) || (x.kind === 'hit' && x.by === e.by) || (x.kind === 'mark' && x.by === e.by)) to.add(x.to);
      }
      for (const id of to) {
        const s = this.sprites.get(id);
        if (s) this.paintOnce(look.part, s.x, s.y - (spellAnchorY(look.part) > 0.8 ? 0 : s.tall * 0.45), { delay: e.ms * 0.6 });
      }
    }
  }

  /** The hero moves' painted parts (RPG-SPELLS sessions D and E, and session B's slowing field; `movePaints.ts`), over the looks their
   *  skills already play: at the caster, flying or held from it to each fighter the cast struck in the same tick, on each of them, where
   *  it lands after a leap, and loops held over a fighter while the state they show lasts. Nothing here changes the fight. */
  private movePaint(b: Battle, events: BattleEvent[]): void {
    for (const e of events) {
      this.setEpic(epicEvent(e, this.epic));
      // (a blow the Samurai answers while his parry stance is up: the parry spark on the one he cuts)
      if (e.kind === 'hit' && e.src === 'blow') {
        const by = b.units.find((u) => u.id === e.by);
        const to = this.sprites.get(e.to);
        if (by && to && (by.kx?.parry ?? 0) > b.t) this.paintOnce(RIPOSTE, to.x, to.y - to.tall * 0.5);
        continue;
      }
      // (the Wolf Bard's standing song turned loud: the ring of staff lines round him and its notes, gold for the Anthem, violet for the Dirge)
      if (e.kind === 'mark' && e.to === e.by && (e.what === 'anthem' || e.what === 'dirge')) {
        const by = this.sprites.get(e.by);
        const until = b.t + e.ms;
        const key = `song:${e.by}`;
        if (by && !this.standShown.has(key)) {
          this.standShown.add(key);
          this.paintAura(SONG_SHEET, SONG_REACH, () => [by.x, by.y], () => b.t < until && by.unit.alive, () => this.standShown.delete(key), { tint: e.what === 'dirge' ? DIRGE_TINT : undefined, ground: { b, tile: () => by.unit } });
        }
        continue;
      }
      if (e.kind !== 'skill') continue;
      // The actual arc and hit events carry the new paint, including jumps after the first.
      if (e.name === 'Chain Lightning' || this.trialCast.has(e.by)) continue;
      const m = MOVE_PAINT[e.name];
      const by = this.sprites.get(e.by);
      if (!m || !by) continue;
      const delay = e.ms * 0.6;
      const struck: number[] = [];
      for (const x of events) {
        const id = (x.kind === 'hit' && x.by === e.by && x.src === 'skill') || (x.kind === 'mark' && x.by === e.by) || (x.kind === 'heal' && x.by === e.by && x.amount > 0) ? x.to : x.kind === 'arc' && x.from === e.by ? x.to : undefined;
        if (id !== undefined && id !== e.by && !struck.includes(id)) struck.push(id);
      }
      const body = (key: string, s: UnitSprite): [number, number] => [s.x, s.y - (spellAnchorY(key) > 0.8 ? 0 : s.tall * 0.45)];
      if (m.cast) this.paintOnce(m.cast, ...body(m.cast, by));
      if (m.self) this.paintOnce(m.self, by.x, by.y, { delay: delay * 0.5 });
      if (m.flare) this.paintOnce(m.flare, ...body(m.flare, by), { delay: e.ms });
      if (m.trail) {
        const run = events.find((x): x is Extract<BattleEvent, { kind: 'dash' | 'blink' }> => (x.kind === 'dash' || x.kind === 'blink') && x.by === e.by);
        if (run) {
          const lift = by.tall * 0.45;
          const [x0, y0] = this.tilePos(b, run.from.u, run.from.v);
          const [x1, y1] = this.tilePos(b, run.to.u, run.to.v);
          this.paintAlong(m.trail, x0, y0 - lift, x1, y1 - lift, { delay: 40 });
        }
      }
      if (m.land) {
        const me = b.units.find((u) => u.id === e.by);
        if (me) {
          const [lx, ly] = this.tilePos(b, me.u, me.v);
          this.paintOnce(m.land, lx, ly, { delay: e.ms });
        }
      }
      if (m.field) {
        const f = m.field;
        const until = b.t + f.ms;
        const key = `field:${e.by}`;
        if (!this.standShown.has(key)) {
          this.standShown.add(key);
          this.paintAura(f.sheet, f.reach, () => [by.x, by.y], () => b.t < until && by.unit.alive, () => this.standShown.delete(key), { ground: { b, tile: () => by.unit } });
        }
      }
      const targets = struck.map((id) => this.sprites.get(id)).filter((s): s is UnitSprite => !!s);
      if (m.ground) {
        // (a ground loop at its brief size for a moment: round the caster, or under those it struck, four at most)
        const gr = m.ground;
        const until = b.t + gr.ms;
        const on = gr.at === 'self' ? [by] : gr.at === 'first' ? targets.slice(0, 1) : targets.slice(0, 4);
        for (const s of on) this.paintLoop(gr.part, () => [s.x, s.y], () => b.t < until, { depthOf: () => -1, alpha: AURA_ALPHA, ground: { b, tile: () => s.unit } });
      }
      if (m.streak) for (const to of targets) this.paintAlong(m.streak, ...this.emitOf(by, 0.45), to.x, to.y - to.tall * 0.45, { delay: 40 });
      if (m.chain && m.beam) {
        // (the bolt forks along each arc of the cast: from the caster, then from each it struck on to the next)
        const linked = new Set([e.by, ...struck]);
        for (const x of events) {
          if (x.kind !== 'arc' || !linked.has(x.from)) continue;
          const a = this.sprites.get(x.from);
          const z = this.sprites.get(x.to);
          if (a && z) this.paintBeam(m.beam, () => [a.x, a.y - a.tall * 0.45], () => [z.x, z.y - z.tall * 0.45], Math.max(450, e.ms * 0.8));
        }
      }
      // (a wave rolls once, out to the farthest it strikes, and breaks on each as it goes)
      const reach = (s: UnitSprite) => Math.hypot(s.x - by.x, s.y - by.y);
      const farthest = m.roll ? [...targets].sort((p, q) => reach(q) - reach(p))[0] : undefined;
      const lift = (s: UnitSprite) => s.tall * 0.45;
      targets.forEach((to, i) => {
        if (m.one && i > 0) return;
        const hit = (wait = 0) => {
          if (m.impact) this.paintOnce(m.impact, ...body(m.impact, to), { delay: wait });
          if (m.then) this.paintOnce(m.then, ...body(m.then, to), { delay: wait + 280 });
        };
        if (m.beam && !m.chain) {
          // (a hook flies first and the rope holds after it; a blast or a drain holds from the start)
          const ms = Math.max(500, e.ms);
          this.later(m.travel ? TRAVEL_MS : 0, () => this.paintBeam(m.beam!, () => [by.x, by.y - lift(by)], () => [to.x, to.y - lift(to)], ms));
        }
        if (!m.travel) this.later(delay, () => hit());
        else if (!m.roll) this.paintFly(m.travel, by.x, by.y - lift(by), to.x, to.y - lift(to), TRAVEL_MS, () => hit());
        else if (to === farthest) this.paintFly(m.travel, by.x, by.y - 6, to.x, to.y - 6, TRAVEL_MS * 2, () => undefined);
        if (m.roll) hit(Math.round((reach(to) / Math.max(1, reach(farthest!))) * TRAVEL_MS * 2));
      });
      if (m.stand) {
        const st = m.stand;
        const on = st.on === 'self' ? [e.by] : struck;
        for (const id of on) this.paintStand(b, st.part, id, st.state);
      }
    }
  }

  /** A painted loop held over a fighter (or at its feet, when it stands on the ground) while `state` lasts on it. */
  private paintStand(b: Battle, key: string, id: number, state: StandState): void {
    const s = this.sprites.get(id);
    const u = b.units.find((x) => x.id === id);
    const tag = `${key}:${id}`;
    if (!s || !u || this.standShown.has(tag)) return;
    const live = (): boolean => {
      if (!u.alive) return false;
      if (state === 'stun') return (u.stunUntil ?? 0) > b.t;
      if (state === 'bounty') return (u.kx?.bounty?.until ?? 0) > b.t;
      if (state === 'condemned') return (u.kx?.condemned?.until ?? 0) > b.t;
      if (state === 'siege') return (u.kx?.siege ?? 0) > b.t;
      return (u.kx?.fury ?? 0) > b.t;
    };
    if (!live()) return;
    this.standShown.add(tag);
    const footedPart = spellAnchorY(key) > 0.8;
    this.paintLoop(key, () => [s.x, footedPart ? s.y : s.y - s.tall - 12], live, { alpha: footedPart ? 0.8 : 1, onGone: () => this.standShown.delete(tag) });
  }

  /** A painted bolt (painted pointing right) flying from (x0, y0) to (x1, y1) over `ms`, turned along its way (flipped going left, so it
   *  stays the right way up), then `land`. */
  private paintFly(key: string, x0: number, y0: number, x1: number, y1: number, ms: number, land: () => void, heading = 0): boolean {
    const frames = spellFrames(key);
    if (!frames.length) {
      land();
      return false;
    }
    const sp = new Sprite(frames[0]);
    sp.anchor.set(0.5);
    const scale = spellScale(key);
    const left = x1 < x0;
    sp.rotation = Math.atan2(y1 - y0, x1 - x0) - (left ? -heading : heading);
    sp.scale.set(scale, left ? -scale : scale);
    sp.alpha = 0;
    this.root.addChild(sp);
    let t = 0;
    this.items.push({
      view: sp,
      step: (dt) => {
        t += dt;
        const f = Math.min(1, t / ms);
        sp.position.set(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f);
        if (!this.reduced) sp.texture = frames[Math.floor(t / 70) % frames.length];
        sp.alpha = Math.min(1, t / 60);
        if (f >= 1) {
          land();
          return false;
        }
        return true;
      },
    });
    return true;
  }

  /** A painted throw of the `area` kind (`AREA_PAINT`): the ball flies from the sky (slanting down from the upper right, as the old meteor
   *  fell) or from its caster for the throw's own `ms`, and its burst plays where it lands, with the old landing's thud. */
  private paintArea(b: Battle, e: Extract<BattleEvent, { kind: 'area' }>, p: AreaPaint): boolean {
    const [cx, cy] = this.tilePos(b, e.u, e.v);
    const by = this.sprites.get(e.by);
    const land = () => {
      this.paintOnce(p.impact, cx, cy - 10);
      if (!this.calm()) this.stopLeft = Math.max(this.stopLeft, 34);
      this.microThud(cx, cy, 1.2, 0, 1);
      if (p.scorch) this.scorch(cx, cy);
    };
    if (!p.travel) {
      // (no ball: its mark plays on the spot as it is aimed, then the burst as it lands)
      if (!p.mark || !this.paintOnce(p.mark, cx, cy - 10)) return false;
      this.later(Math.max(200, e.ms), land);
      return true;
    }
    // (the volley's arrows come down from the upper left, the way they are painted pointing; the rest slant in from the upper right)
    const sky: [number, number] = p.heading ? [cx - 150, cy - 360] : [cx + 150, cy - 360];
    const [x0, y0] = p.from === 'caster' && by ? this.emitOf(by, 0.45) : sky;
    // (a thrown ball comes down on the foes' middles; a keg rolls along the ground)
    const ground = p.travel.startsWith('keg');
    const ty = ground ? cy - 6 : cy - 14;
    return this.paintFly(p.travel, x0, ground && by ? by.y - 6 : y0, cx, ty, Math.max(200, e.ms), land, p.heading);
  }


  /** A healer raised a fallen hero (RPG-SPELLS batch 2): it gets up where it lay (the heart revive's `getUp`), with its healer's painted
   *  revive (the Cleric's ankh, the Priestess's wings, the Wanderer's elixir, the Druid's leaves: session C) at its feet, or a column of
   *  light from the pack where none is painted, and a thread of light runs to it from its healer. */
  private revive(e: Extract<BattleEvent, { kind: 'revive' }>): void {
    const to = this.sprites.get(e.to);
    if (!to) return;
    to.getUp();
    const x = to.x;
    const y = to.y;
    const by = this.sprites.get(e.by);
    const sheet = REVIVE_SHEET[by?.unit.def ?? ''] ?? 'resurrection';
    const painted = this.paintOnce(`${sheet}.cast`, x, y) && (this.paintOnce(`${sheet}.impact`, x, y, { delay: 280 }) || true);
    if (!painted) {
      this.lookOnce({ once: 'light-pillar', tint: 0xfff0b0 }, x, y - to.tall * 0.6, 2.2);
      this.lookOnce({ once: 'light-nova' }, x, y - 4, 1.8);
    }
    this.label('Revived!', x, y - to.tall - 14, 0xfff2a0, 14, 1400, true);
    if (by && by !== to) this.thread(...this.emitOf(by, 0.5), x, y - to.tall * 0.5, 'light-sparkle');
    this.trauma = Math.min(1, this.trauma + 0.15);
  }

  /** The world position of a tile's top. */
  private tilePos(b: Battle, u: number, v: number): [number, number] {
    return at(u, v, tileAt(b.board, u, v)?.h ?? 0);
  }

  /** FX-PLACE, FX-ALIVE: a living patch on `tiles` (`fxAlive.ts`), each piece on its own tile's top and ground (so it sits on raised and sunken
   *  tiles alike, under whoever stands in it): a faint fill, a bright rim round the patch, and the element's rendered ground loop standing on
   *  each tile (BLENDER-FX: `ground-<element>`; not on the battery saver), each tile breathing and turning its frames on its own beat, its fill
   *  and its loop thinned under a fighter. The caller sets its `strength` (0 to 1) as it lasts and destroys it when done. */
  private alivePatch(b: Battle, tiles: readonly { u: number; v: number }[], colour: number, el?: Element): AlivePatch {
    const set = new GroundSet();
    const withH = tiles.map((t) => ({ u: t.u, v: t.v, h: tileAt(b.board, t.u, t.v)?.h ?? 0 }));
    const rimOf = patchRims(withH);
    const key = el && !saverOn() ? groundBfx(el) : undefined;
    const frames = key ? bfxFrames(key) : [];
    const glows = key ? bfxGlows(key) : [];
    const pieces = withH.map((t) => {
      const [x, y] = this.tilePos(b, t.u, t.v);
      const layer = this.groundOf(t.u, t.v);
      const rims = rimOf(t.u, t.v);
      const fill = set.add(patchTile(new Graphics(), x, y, [], { colour, fill: 1, edge: 0, inset: 0 }), layer);
      const rim = set.add(patchTile(new Graphics(), x, y, rims, { colour, fill: 0, edge: 1, width: 2.5, inset: 0 }), layer);
      // (the element's ground loop stands on the tile over its fill and rim, under whoever stands there; a light's keeps its soft glow)
      const made = key && frames.length ? this.bfxSprites(key) : null;
      if (made?.glow) set.add(made.glow, layer).position.set(x, y);
      if (made) set.add(made.sp, layer).position.set(x, y);
      return { u: t.u, v: t.v, phase: tilePhase(t.u, t.v), fill, rim, loop: made?.sp ?? null, glow: made?.glow ?? null };
    });
    const patch: AlivePatch = {
      strength: 1,
      get destroyed() {
        return set.destroyed;
      },
      destroy: () => set.destroy(),
    };
    let t = 0;
    this.items.push({
      // Register the actual ground pieces so clear() also removes interrupted warnings.
      view: patch,
      step: (dt) => {
        t += dt;
        const calm = this.calm();
        for (const p of pieces) {
          if (p.fill.destroyed) continue;
          const occupied = b.units.some((x) => x.alive && x.u === p.u && x.v === p.v);
          const look = tileLook(t, p.phase, occupied, calm, patch.strength);
          p.fill.alpha = look.fill;
          p.rim.alpha = look.rim;
          if (!p.loop) continue;
          // (each tile a few frames on from its neighbours; held on its first frame with reduced motion, thinned under a fighter)
          const f = stripFrame(t, p.phase, frames.length, calm);
          p.loop.texture = frames[f];
          p.loop.alpha = Math.min(1, look.strip * ALIVE.RENDERED);
          if (p.glow) {
            p.glow.texture = glows[f] ?? glows[0];
            p.glow.alpha = Math.min(1, look.strip * ALIVE.RENDERED) * BFX_GLOW_ALPHA * ALIVE.RENDERED_GLOW;
          }
        }
        return true;
      },
    });
    return patch;
  }

  /** FIXES-4: the layer a mark on tile (u, v) goes on: the tile's own ground, else `ground` when its page shows it, else the effects' own. */
  groundOf(u: number, v: number): Container {
    return this.groundAt(u, v) ?? (this.ground.parent ? this.ground : this.root);
  }

  /** A painted ground loop lying on the tiles round (u, v) (`GroundPaint`), when the board gives rows to lay it on; null where it has none. */
  private groundPaint(b: Battle, look: (sp: Sprite) => void): GroundPaint | null {
    if (!this.groundAt(0, 0)) return null;
    return new GroundPaint((u, v) => {
      if (!tileAt(b.board, u, v)) return null;
      const [x, y] = this.tilePos(b, u, v);
      return { depth: depth(u, v), x, y };
    }, (d) => this.groundRow(d), look);
  }

  /** A blink that strikes, rendered (`BLINK_CUT`): the blade's streak from (x0, y0) to (x1, y1), fitted to the hop, and the crossed
   *  cut on the foe at (fx, fy) a moment after, both after `delay`. False when the clips are not held: the painted ones play. */
  private bfxBlinkCut(x0: number, y0: number, x1: number, y1: number, fx: number, fy: number, delay: number): boolean {
    const look = blinkCut();
    const c = look ? bfxClip(look.streak) : undefined;
    if (!look || !c || !bfxFrames(look.streak).length || !bfxFrames(look.cut).length) return false;
    const lay = strandLay(x0, y0, x1, y1, c.w * BFX_SCALE, look.STRETCH);
    // (a streak to the left is mirrored and turned the other way about, so its sparks still fall downwards)
    const left = x1 < x0;
    for (const p of lay.at) this.bfxFlash(look.streak, p.x, p.y, 1, look.ms, left ? lay.turn - Math.PI : lay.turn, left, lay.stretch, delay);
    this.bfxFlash(look.cut, fx, fy, look.CUT_SIZE, look.CUT_MS, 0, false, 1, delay + look.CUT_LAG);
    return true;
  }

  /** A dash leaves a streak between the tiles; a blink a puff of smoke at each end. */
  private streak(b: Battle, e: Extract<BattleEvent, { kind: 'dash' | 'blink' }>, slash?: Slash): void {
    const by = this.sprites.get(e.by);
    const lift = (by?.tall ?? 40) * 0.45;
    const [x0, y0] = this.tilePos(b, e.from.u, e.from.v);
    const [x1, y1] = this.tilePos(b, e.to.u, e.to.v);
    if (e.kind === 'blink' && spellFrames(PAINT.blinkOut).length) {
      // (painted: vanishing in a swirl, appearing out of a point; a blink that strikes leaves a slash streak and a crossed cut on the
      // foe, each hop of a teleport slash in turn)
      const delay = slash ? slash.hop * SLASH_HOP_MS : 0;
      this.paintOnce(PAINT.blinkOut, x0, y0 - lift, { delay });
      this.paintOnce(PAINT.blinkIn, x1, y1 - lift, { delay: delay + 60 });
      const foe = slash && this.sprites.get(slash.struck);
      if (foe && !this.bfxBlinkCut(x0, y0 - lift, x1, y1 - lift, foe.x, foe.y - foe.tall * 0.5, delay)) {
        this.paintAlong(PAINT.slash, x0, y0 - lift, x1, y1 - lift, { delay });
        this.paintOnce(PAINT.slashHit, foe.x, foe.y - foe.tall * 0.5, { delay: delay + 80 });
      }
      return;
    }
    if (e.kind === 'dash' && spellFrames(PAINT.dash).length) {
      // (painted: a long smear of speed along the run, after-images, and dust kicked up where it stops)
      if (by && !this.reduced) this.afterimages(by, x0, y0, x1, y1);
      this.paintAlong(PAINT.dash, x0, y0 - lift, x1, y1 - lift);
      this.paintOnce(PAINT.dashStop, x1, y1 - 6, { delay: 60 });
      return;
    }
    if (e.kind === 'blink') {
      for (const [x, y] of [[x0, y0], [x1, y1]]) {
        const sp = new Sprite(impact.frames[0]);
        sp.anchor.set(0.5);
        sp.scale.set(1.4);
        sp.tint = 0x6a4a8a;
        sp.position.set(x, y - lift);
        this.root.addChild(sp);
        let t = 0;
        this.items.push({
          view: sp,
          step: (dt) => {
            t += dt;
            const f = Math.floor(t / 45);
            if (f >= impact.frames.length) return false;
            sp.texture = impact.frames[f];
            return true;
          },
        });
      }
      return;
    }
    // (dust kicked up along the run, and a wind slash at its end)
    if (by && !this.reduced) this.afterimages(by, x0, y0, x1, y1);
    for (let i = 0; i <= 5; i++)
      this.particles.spawn({ frames: VFX.dustWhite, x: x0 + ((x1 - x0) * i) / 5, y: y0 + ((y1 - y0) * i) / 5, scale: 0.7, life: 420, delay: i * 25, vy: -0.02, grow: 0.0008, alpha: 0.8 });
    const left = x1 < x0;
    play(this.particles, 'wind-slash', x1, y1 - lift, {
      scale: 1.6,
      frameMs: 45,
      rotation: left ? Math.atan2(-(y1 - y0), -(x1 - x0)) : Math.atan2(y1 - y0, x1 - x0),
      ...(left ? { stretchX: -1 } : {}),
    });
    const g = new Graphics();
    g.moveTo(x0, y0 - lift).lineTo(x1, y1 - lift).stroke({ color: 0xffffff, width: 5, alpha: 0.9, cap: 'round' });
    g.blendMode = 'add';
    this.root.addChild(g);
    let t = 0;
    this.items.push({
      view: g,
      step: (dt) => {
        t += dt;
        g.alpha = 1 - t / 350;
        return t < 350;
      },
    });
  }

  /** A dash's after-images, fading along the run. */
  private afterimages(by: UnitSprite, x0: number, y0: number, x1: number, y1: number): void {
    const count = saverOn() ? 2 : 4;
    for (let i = 0; i < count; i++) {
      const f = (i + 1) / (count + 1);
      const ghost = by.afterimage();
      ghost.position.set(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f);
      ghost.alpha = 0;
      this.root.addChild(ghost);
      let age = -i * 30;
      this.items.push({ view: ghost, step: (dt) => {
        age += dt;
        ghost.alpha = age < 0 ? 0 : 0.32 * Math.max(0, 1 - age / 240);
        return age < 240;
      } });
    }
  }

  /** A 3x3 of tiles marked as a volley or meteor comes down on it after `ms`. */
  private area(b: Battle, e: Extract<BattleEvent, { kind: 'area' }>, royalSky?: 'meteor' | 'starfall' | 'inferno' | 'fallingStar'): void {
    // (KF-SPELLS: the two of the king's that fall and are not a meteor: known by their cast, or, for a passive's, by the shape they land in)
    const fall = e.by !== 0 || e.id !== 'meteor' ? undefined : royalSky === 'inferno' || royalSky === 'fallingStar' ? royalSky : royalSky ? undefined : e.reach === 'square5' ? 'inferno' : e.reach === 'cross' ? 'fallingStar' : undefined;
    if (fall && royalReady(fall)) return this.royalFall(b, e, fall);
    if (royalSky === 'inferno' || royalSky === 'fallingStar') royalSky = undefined;
    const meteor = e.id === 'meteor';
    const color = meteor ? 0xff5a2a : 0xffe27a;
    // (FX-PLACE: the tiles the sim strikes there, `areaTiles`: a 3x3, wider by its `r`, or a Mythic's diamond round it)
    const by = e.by === 0 ? undefined : b.units.find((x) => x.id === e.by);
    const skill = e.by === 0 ? undefined : areaSkill(this.tickCasts.get(e.by), this.casting.get(e.by), by, e);
    const reach = e.by === 0 ? { tiles: tilesWithin(b.board, e.u, e.v, 1 + (e.r ?? 0), 'square'), help: false } : areaTiles(b.board, e, skill);
    if (skill && AREA_REACH[skill]) return this.reachBurst(b, e, skill, reach);
    if (meteor && skill === 'Armageddon') {
      const [x, y] = this.tilePos(b, e.u, e.v);
      const rock = fallingRock(x, y, e.ms, this.reduced, () => {
        const width = 115;
        coolingRock(this.underAt(this.groundOf(e.u, e.v), this.lows), x, y, 94, 1700, this.reduced);
        meteorBurst(this.particles, x, y, width, this.reduced, saverOn());
        this.showThrough([x - width / 2, y - width, x + width / 2, y + 10], 640, 0, true);
        if (!this.calm()) this.stopLeft = Math.max(this.stopLeft, 34);
        this.microThud(x, y, 1.2, 0, 1);
      });
      this.root.addChild(rock.view);
      this.items.push(rock);
      return;
    }
    if (meteor && this.trial.on) return this.trialMeteor(b, e, reach.tiles, color, royalSky === 'starfall');
    const view = new Container();
    const g = new Graphics();
    view.addChild(g);
    this.root.addChild(view);
    // (the marked tiles lie on their own tiles' ground, under the fighters standing in them; the arrows and the ball fall over them)
    const patch = this.alivePatch(b, reach.tiles, color, meteor ? 'fire' : 'wind');
    const tiles: [number, number][] = reach.tiles.map((t) => this.tilePos(b, t.u, t.v));
    const [cx, cy] = this.tilePos(b, e.u, e.v);
    // volley: a dozen arrows, each falling in its own moment; meteor: one fireball from the sky
    const arrows = meteor
      ? []
      : Array.from({ length: 12 }, (_, i) => {
          const [tx, ty] = tiles[i % tiles.length];
          const drawn = this.trial.on ? this.trial.frames('arrow')[0] : undefined;
          const sp = new Sprite(drawn ?? arrow);
          sp.anchor.set(0.5);
          sp.scale.set(drawn ? TRIAL_SCALE * 0.8 : 0.55);
          sp.rotation = Math.PI / 2;
          sp.visible = false;
          view.addChild(sp);
          return { sp, x: tx + (Math.random() * 30 - 15), y: ty + (Math.random() * 12 - 6), at: Math.random() * Math.max(1, e.ms - 260), landed: false };
        });
    const skyArt = e.by === 0 ? `spell:${royalSky ?? 'meteor'}` : `skill:${this.tickCasts.get(e.by) ?? this.casting.get(e.by) ?? 'Meteor'}`;
    // (RPG-SPELLS sessions D and E: a painted ball and burst for the moves that have them, `AREA_PAINT`)
    const paint = e.by === 0 ? undefined : AREA_PAINT[this.tickCasts.get(e.by) ?? this.casting.get(e.by) ?? ''];
    if (paint && spellFrames(paint.travel ?? paint.mark ?? '').length && this.paintArea(b, e, paint)) {
      this.root.removeChild(view);
      view.destroy({ children: true });
      patch.destroy();
      return;
    }
    const orbFrames = abilityFrames(skyArt, 'orb') ?? PACK['fire-orb'];
    const ball = new Sprite(orbFrames[0]);
    ball.anchor.set(0.5);
    ball.scale.set(3);
    ball.blendMode = 'normal';
    ball.rotation = Math.atan2(360, -150) - abilityHeading(skyArt);
    let landed = false;
    let trailAt = 0;
    ball.visible = false;
    view.addChild(ball);
    // Keep the warning patch for the entire countdown. Each shower fragment enters
    // separately, with room above and to the right for its entire painted tail.
    const sky = e.by === 0 && meteor ? royalSky ?? 'meteor' : undefined;
    if (sky) {
      const shower = sky === 'starfall';
      const flight = royalFlight(shower, cy - this.view.y0, this.view.x1 - cx, BFX_FLY_MS);
      const rock = fallingRock(cx, cy, e.ms, this.reduced || flight.height === 0, () => {
        const width = shower ? 93 : 157;
        if (!this.calm()) this.stopLeft = Math.max(this.stopLeft, 34);
        this.microThud(cx, cy, 1.5, 0, 1.2);
        this.trauma = Math.min(1, this.trauma + (shower ? 0.35 : 0.6));
        coolingRock(this.underAt(this.groundOf(e.u, e.v), this.lows), cx, cy, width * 0.94, shower ? 1120 : 1610, this.reduced);
        meteorBurst(this.particles, cx, cy, width, this.reduced, saverOn());
        this.showThrough([cx - width / 2, cy - width, cx + width / 2, cy + 10], 640, 0, true);
      }, flight);
      this.root.addChild(rock.view);
      this.items.push(rock);
    }
    let t = 0;
    this.items.push({
      view,
      step: (dt) => {
        t += dt;
        g.clear();
        // (the marked tiles breathe, quicker as it nears; never fading right out, and steady with reduced motion)
        const k = Math.min(1, t / e.ms);
        // (it grows surer as the blow nears)
        patch.strength = this.calm() ? 0.8 : 0.55 + 0.45 * k;
        for (const a of arrows) {
          const f = (t - a.at) / 260;
          a.sp.visible = f >= 0 && f < 1;
          if (a.sp.visible) a.sp.position.set(a.x, a.y - 170 * (1 - f));
          // (each arrow lands in a little burst of dust and a spark)
          if (f >= 1 && !a.landed) {
            a.landed = true;
              if (this.trialPlay('bite', a.x, a.y - 4, { size: 0.7, turn: Math.PI / 2 })) continue;
            play(this.particles, 'wind-hit', a.x, a.y - 4, { scale: 0.9, frameMs: 45 });
            this.puffAt(a.x, a.y, 'white', 0.5);
          }
        }
        if (sky) {
          // (its shadow on the ground swells as it comes)
          const f = Math.min(1, t / e.ms);
          g.ellipse(cx, cy, 10 + 34 * f, 5 + 17 * f).fill({ color: 0x000000, alpha: 0.35 * f });
        } else if (meteor) {
          const f = Math.min(1, t / e.ms);
          ball.visible = f < 1;
          ball.position.set(cx + 150 * (1 - f), cy - 360 * (1 - f));
          ball.texture = orbFrames[Math.floor(t / 60) % orbFrames.length];
          // (it swells as it comes down, sputters as it burns, and its tail lashes either side of the fall)
          if (!this.calm()) {
            const fl = flicker(t);
            ball.scale.set(1.5 + 1.7 * f * f + 0.18 * fl, 1.5 + 1.7 * f * f - 0.12 * fl);
            ball.rotation = Math.atan2(360, -150) - abilityHeading(skyArt) + 0.08 * flicker(t, 2.3);
          }
          // (its shadow on the ground swells as it comes, and a tail of flame and smoke streams behind it)
          g.ellipse(cx, cy, 10 + 34 * f, 5 + 17 * f).fill({ color: 0x000000, alpha: 0.35 * f });
          if (f < 1 && t - trailAt >= 35) {
            trailAt = t;
            this.particles.spawn({ frames: PACK['fire-puff'], x: ball.x + jitter(5), y: ball.y + jitter(5), scale: 1.1, life: 380, vy: -0.01, alpha: 0.9, add: true });
            this.particles.spawn({ frames: PACK['fire-smoke'], x: ball.x + 8 + jitter(4), y: ball.y - 6, scale: 0.9, life: 500, vx: 0.02, vy: -0.01, grow: 0.0008, alpha: 0.5 });
          }
          if (f >= 1 && !landed) {
            landed = true;
            this.meteorLanding(cx, cy, skyArt);
          }
        }
        if (t >= e.ms) patch.destroy();
        return t < e.ms;
      },
    });
  }

  /** FX-PLACE: a Mythic's great move (`AREA_REACH`): its diamond of tiles lit in its element (a ward in the healers' gold), a burst of the element
   *  where it goes off, the patch fading over the move's time; Heavenfall's constellations burn their 3x3 for as long as the sim keeps them. No
   *  meteor falls: the sim strikes, heals or shields the fighters in the diamond at once. */
  private reachBurst(b: Battle, e: Extract<BattleEvent, { kind: 'area' }>, skill: string, reach: { tiles: { u: number; v: number }[]; help: boolean; burns?: number }): void {
    const el = skillElement(skill);
    const colour = reach.help ? 0xffe9a0 : GLOW[el];
    const patch = this.alivePatch(b, reach.tiles, colour, reach.help ? 'light' : el);
    const [cx, cy] = this.tilePos(b, e.u, e.v);
    impactBurst(this.particles, el, cx, cy - 12, 1.4 + 0.3 * (AREA_REACH[skill]?.reach ?? 0), true);
    if (reach.burns) this.zone(b, e.u, e.v, reach.burns);
    let t = 0;
    const ms = Math.max(500, e.ms);
    this.items.push({
      view: patch,
      step: (dt) => {
        t += dt;
        patch.strength = t < ms * 0.5 ? 1 : Math.max(0, 1 - (t - ms * 0.5) / (ms * 0.5));
        return t < ms;
      },
    });
  }

  /** The land acts (`sim/hazards.ts`). Told: its tiles are marked in its colour, the mark swelling as it comes (steady with reduced motion), and
   *  its word shown once over them; it goes off: its strips play on each tile. */
  private hazard(b: Battle, e: Extract<BattleEvent, { kind: 'hazard' }>): void {
    const look = HAZARD_LOOKS[e.what];
    const w = b.board.w;
    const spots = e.tiles.map((i) => this.tilePos(b, i % w, Math.floor(i / w)));
    if (!spots.length) return;
    if (e.phase === 'tell') {
      // (FIXES-4: tinted tiles with a rim round the patch, each on its tile's ground, so those standing in it show over it. FX-ALIVE: a living
      // patch, the rim carrying the warning and the fill faint)
      const view = this.alivePatch(b, e.tiles.map((i) => ({ u: i % w, v: Math.floor(i / w) })), look.colour);
      if (look.word) {
        const mx = spots.reduce((a, s) => a + s[0], 0) / spots.length;
        const my = Math.min(...spots.map((s) => s[1]));
        // (the word in its colour lifted halfway to white, so it reads over dark ground too)
        const c = look.colour;
        const pale = (((((c >> 16) & 255) + 255) >> 1) << 16) | (((((c >> 8) & 255) + 255) >> 1) << 8) | (((c & 255) + 255) >> 1);
        this.label(look.word, mx, my - 26, pale, 14, Math.min(1600, e.ms + 300));
      }
      const calm = this.calm();
      let t = 0;
      this.items.push({
        view,
        step: (dt) => {
          t += dt;
          // (it grows surer as it comes: the mark breathes faster and brighter, and never blinks out)
          const k = Math.min(1, t / e.ms);
          view.strength = calm ? 0.9 : 0.65 + 0.25 * k + 0.1 * Math.sin((t / (260 - 160 * k)) * Math.PI);
          return t < e.ms;
        },
      });
      return;
    }
    for (const [x, y] of spots) for (const fx of look.go) play(this.particles, fx.key, x, y - 6, { scale: fx.scale, frameMs: 70, add: e.what !== 'rockfall' && e.what !== 'stampede' });
    if (e.what === 'rockfall' || e.what === 'stampede') this.trauma = Math.min(1, this.trauma + 0.2);
  }

  /** LIVING-FIELDS, step 4 (`boardLife.ts`): one small strip played at a world point, under the cap like any other bit: dust under a step,
   *  a splash, smoke off a fire. Nothing on a battery saver's thinned layer is forced through (it is not `prio`). */
  puff(key: PackKey, x: number, y: number, o: { scale?: number; alpha?: number; tint?: number; life?: number; vy?: number; grow?: number } = {}): void {
    const frames = PACK[key];
    if (frames?.length) this.particles.spawn({ frames, x, y, scale: 1, frameMs: 70, ...o });
  }

  /** LIVING-FIELDS: a trap springs (`sim/fieldTraps.ts`): its word once over the tile, and its strips. */
  private fieldTrap(b: Battle, e: Extract<BattleEvent, { kind: 'fieldTrap' }>): void {
    const look = TRAP_LOOKS[e.what];
    const [x, y] = this.tilePos(b, e.u, e.v);
    if (look.word) {
      const c = look.colour;
      const pale = (((((c >> 16) & 255) + 255) >> 1) << 16) | (((((c >> 8) & 255) + 255) >> 1) << 8) | (((c & 255) + 255) >> 1);
      this.label(look.word, x, y - 30, pale, 14, 1100);
    }
    for (const fx of look.go) play(this.particles, fx.key, x, y - 6, { scale: fx.scale, frameMs: 70, add: e.what === 'ward' });
    if (e.what === 'brazier' || e.what === 'thin') this.trauma = Math.min(1, this.trauma + 0.2);
  }

  /** A powder barrel goes off: a burst of fire and a ring of smoke on its tile, a shake (once, no loop). */
  private boom(b: Battle, u: number, v: number): void {
    const p = this.particles;
    const [cx, cy] = this.tilePos(b, u, v);
    if (this.trialPlay('fire', cx, cy, { size: 1.2 })) return void (this.trauma = Math.min(1, this.trauma + 0.35));
    this.anim(magic.fireExplosion, cx, cy - 10, 2, 60).alpha = 0.85;
    play(p, 'fire-wave', cx, cy, { scale: 2.6, frameMs: 70, add: false, alpha: 0.6 });
    for (let i = 0; i < bits(3, p.density); i++) p.spawn({ frames: PACK['fire-smoke'], x: cx + jitter(14), y: cy - 8 + jitter(6), scale: 1.2, life: 900, delay: i * 60, vy: -0.03, grow: 0.0006, alpha: 0.6 });
    this.trauma = Math.min(1, this.trauma + 0.35);
  }

  /** The meteor lands: a big explosion with a flash, a ring of fire, rubble and smoke, a crater that stays and cools, and a hard shake with a 2-frame hit-stop and micro-thud. */
  private meteorLanding(cx: number, cy: number, art: string): void {
    if (!this.calm()) this.stopLeft = Math.max(this.stopLeft, 34); // subtle 2-frame hit-stop
    this.microThud(cx, cy, 1.5, 0, 1.2); // localized downward camera micro-thud
    const p = this.particles;
    // (layers kept apart and thinned so the blast stays orange instead of clipping to white)
    const frames = abilityFrames(art, 'explosion');
    if (frames) this.particles.spawn({ frames, art, x: cx, y: cy - 12, scale: 3.5, frameMs: 70, alpha: 0.9, prio: true });
    play(p, 'fire-wave', cx, cy, { scale: 4.5, frameMs: 80, add: false, alpha: 0.7 });
    for (let i = 0; i < bits(8, p.density); i++)
      p.spawn({ frames: PACK['earth-puff'], x: cx + jitter(14), y: cy - 6, scale: 0.6, life: 800, vx: jitter(0.12), vy: -0.16 - Math.random() * 0.1, gravity: 0.0006, spin: jitter(0.014), prio: true });
    for (let i = 0; i < bits(4, p.density); i++)
      p.spawn({ frames: PACK['fire-smoke'], x: cx + jitter(22), y: cy - 10 + jitter(8), scale: 1.6, life: 1200, delay: i * 80, vy: -0.03, grow: 0.0006, alpha: 0.7 });
    this.scorch(cx, cy);
    this.trauma = Math.min(1, this.trauma + 0.6);
  }

  /** The crater a fiery landing leaves: a scorched ellipse whose embers glow and flicker, shedding sparks and smoke, then cools and fades. */
  private scorch(cx: number, cy: number): void {
    const crater = new Graphics();
    this.root.addChildAt(crater, 0);
    let t = 0;
    let sparkAt = 0;
    const calm = this.calm();
    this.items.push({
      view: crater,
      step: (dt) => {
        t += dt;
        // (the glow cools over the first second or so; until then it wavers like embers)
        const heat = Math.max(0.25, 1 - t / 1800);
        const fl = calm ? 0 : flicker(t);
        crater.clear();
        crater.ellipse(cx, cy, 36, 18).fill({ color: 0x1a0c06, alpha: 0.7 });
        crater.ellipse(cx, cy, 24 + 3 * fl, 12 + 1.5 * fl).fill({ color: 0xff7a2a, alpha: 0.6 * heat + 0.08 * fl * heat });
        crater.ellipse(cx + 3 * flicker(t, 1.1), cy, 12 + 3 * flicker(t, 2.2), 6 + 1.5 * fl).fill({ color: 0xffc060, alpha: 0.5 * heat });
        crater.alpha = Math.min(1, (2200 - t) / 1200);
        if (!calm && t - sparkAt >= 140 && t < 1700) {
          sparkAt = t;
          this.particles.spawn({ frames: PACK['fire-sparkle'], x: cx + jitter(24), y: cy + jitter(6), scale: 0.45, life: 650, vy: -0.05, vx: jitter(0.02), alpha: 0.9, add: true });
          if (Math.random() < 0.5) this.particles.spawn({ frames: PACK['fire-smoke'], x: cx + jitter(20), y: cy - 6, scale: 0.8, life: 1000, vy: -0.03, grow: 0.0004, alpha: 0.35 });
        }
        return t < 2200;
      },
    });
  }

  /** A spell goes off: the 3x3 lit for a moment (a poison cloud's for as long as it lingers), and, for the ones that go everywhere, nothing here (the `spellfx` events light each fighter). */
  private spell(b: Battle, e: Extract<BattleEvent, { kind: 'spell' }>, recipients?: ReadonlySet<number>): void {
    // (a meteor, and the shower of them, are drawn by their own `area` events)
    if (e.id === 'meteor' || e.id === 'starfall') return;
    if (isRoyal(e.id) && royalReady(e.id)) return this.royalSpell(b, e.id, e.u, e.v, recipients);
    // The individual release leads the spell. The tactical tile fill and small elemental supports stay underneath.
    const [px, py] = this.tilePos(b, e.u, e.v);
    const near = [...this.sprites.values()].filter(s => recipients?.size ? recipients.has(s.unit.id) : s.unit.alive && (SPELLS[e.id].target === 'all' || (Math.abs(s.unit.u - e.u) <= 1 && Math.abs(s.unit.v - e.v) <= 1)));
    const points = (side: 'hero' | 'foe') => near.filter(s => s.unit.side === side).slice(0, 6).map(s => ({ x: s.x, y: s.y, tall: s.tall }));
    const allies = points('hero'), foes = points('foe');
    const centre = SPELLS[e.id].target === 'all' && near.length
      ? { x: near.reduce((n, s) => n + s.x, 0) / near.length, y: near.reduce((n, s) => n + s.y, 0) / near.length }
      : { x: px, y: py };
    const targetPt = foes[0] ?? (SPELLS[e.id].target === 'all' ? allies[0] : undefined);
    const [svx, svy] = targetPt ? [targetPt.x - centre.x, (targetPt.y - targetPt.tall * 0.5) - (centre.y - 20)] : [0, -1];
    const slen = Math.hypot(svx, svy) || 1;
    // The painted and rendered spells both keep the tactical marks underneath.
    if (e.id === 'gale' && !recipients?.size) {
      this.items.push(paintedGale(this.root, [px, py], [px, py], 0, this.reduced, saverOn()));
    }
    const rendered = this.bfxSpell(b, e, centre);
    if (!rendered) {
      playSteps(SPELL_SIGNATURES[e.id].cast, { p: this.particles, self: { ...centre, tall: 40 }, foes, allies, dir: { x: svx / slen, y: svy / slen }, ms: 700, size: 1 });
      // (KING-SPELLS batch 5: the schools' fourteen spells' painted cast, where the spell lands)
      const sheet = KING_SHEET[lookOf(e.id)];
      if (sheet) this.paintOnce(`${sheet}.cast`, centre.x, centre.y);
    }
    if (e.id === 'quake') this.trauma = Math.max(this.trauma, 0.7);
    if (SPELLS[e.id].target === 'all') return;
    const [cx, cy] = this.tilePos(b, e.u, e.v);
    if (!rendered) for (const c of SPELL_CAST[e.id]) play(this.particles, c.key, cx, cy - 2, { scale: c.scale, frameMs: 70 });
    // (frost ices the ground: spikes of ice rise on each tile of the 3x3)
    if (e.id === 'frost' && !rendered)
      for (let du = -1; du <= 1; du++)
        for (let dv = -1; dv <= 1; dv++)
          if (tileAt(b.board, e.u + du, e.v + dv)) {
            const [tx, ty] = this.tilePos(b, e.u + du, e.v + dv);
            play(this.particles, 'ice-spikes', tx, ty, { scale: 1.2, frameMs: 80, add: false, delay: (Math.abs(du) + Math.abs(dv)) * 60 });
          }
    // (a lance runs the whole column: a pillar of light on every other tile of it, from the far end in)
    if (e.id === 'lance' && !rendered)
      for (let dv = 0, row = 0; dv < b.board.d; dv++)
        if (tileAt(b.board, e.u, dv)) {
          const [tx, ty] = this.tilePos(b, e.u, dv);
          play(this.particles, 'light-pillar', tx, ty, { scale: 2, frameMs: 70, delay: row++ * 40 });
        }
    if (e.id === 'smite' || e.id === 'chain' || e.id === 'lance') this.trauma = Math.max(this.trauma, 0.45);
    const { color, ms } = SPELL_GLOW[e.id];
    const until = e.id === 'poison' ? this.cloudUntil(b, e.u, e.v) : undefined;
    // (FX-PLACE: the tiles the spell touches, `spellTiles`: the Lance's column, the Sunbeam's row, a wall's row, else the 3x3; lying on their own
    // tiles' ground, under the fighters in them)
    const glow = this.alivePatch(b, spellTiles(b.board, e.id, e.u, e.v, rankOf(b, e.id)), color,
      e.id === 'poison' ? undefined : SPELL_ELEMENT[e.id]);
    // Keep the patch's footprint and rim. Its old ground loop would obscure the painted mist.
    if (until !== undefined) {
      for (const { u, v } of spellTiles(b.board, e.id, e.u, e.v, rankOf(b, e.id))) {
        const dim = () => b.units.some(x => x.alive && x.u === u && x.v === v) ? ALIVE.OCCUPIED + 0.15 : 0.98;
        const cloud = paintedHazard('poison', ...this.tilePos(b, u, v), standPhase(u, v, 4), () => b.t < until,
          dim, this.reduced, saverOn());
        this.groundOf(u, v).addChild(cloud.view);
        this.items.push(cloud);
      }
    }
    let t = 0;
    this.items.push({
      view: glow,
      step: (dt) => {
        t += dt;
        glow.strength = until !== undefined ? 0.85 : Math.max(0, 1 - t / ms);
        return until !== undefined ? b.t < until : t < ms;
      },
    });
  }

  private rise(b: Battle, id: RisingSpell | 'mirage' | 'wolves', host: UnitSprite, index: number): void {
    if (id === 'wolves') {
      this.items.push(paintedCommand(id, host, index, this.reduced, saverOn(), true));
      return;
    }
    if (id === 'mirage') {
      this.items.push(paintedMirage(host, index, this.reduced, saverOn()));
      return;
    }
    if (id === 'resurrect') host.getUp();
    const { u, v } = host.unit;
    const [x, y] = this.tilePos(b, u, v);
    this.items.push(...paintedRising(id, host, this.groundOf(u, v), x, y, index, this.reduced, saverOn()));
  }

  /** KF-SPELLS: when each fighter struck by a painted spell this tick sees its strike (ms from the cast): its number waits for it. */
  private royalAt = new Map<number, number>();
  /** Whether the stone wall being raised is of pikes (both walls are stone to the sim). */
  private pikes = false;

  /** The one round a fighter: whole behind its body, and over it as `overBody` allows. */
  private royalOn(id: Royal, s: UnitSprite, o: { delay?: number; size?: number; burst?: boolean } = {}): void {
    const front = ROYAL_LOOKS[id].front;
    const at: RoyalPlace = { x: s.x, y: s.y, host: s, over: this.root, under: s.underLayer(), ...(front ? { front } : {}) };
    this.items.push(royalPiece(id, at, { lead: LEAD[ROYAL_LOOKS[id].hit], still: this.reduced, ...o }));
  }

  /** One standing on a tile: on its row of the ground, so whoever stands nearer is drawn over it, and over them all for the flash of its strike. */
  private royalStand(b: Battle, id: Royal, u: number, v: number, o: { lead?: number; delay?: number; size?: number; mirror?: boolean; burst?: boolean } = {}): void {
    const look = ROYAL_LOOKS[id];
    const [x, y] = this.tilePos(b, u, v);
    const lead = o.lead ?? LEAD[look.hit];
    this.items.push(royalPiece(id, { x, y, under: this.groundRow(depth(u, v)) ?? this.groundOf(u, v), ...(look.lay === 'flat' ? {} : { over: this.root }) }, { still: this.reduced, ...o, lead }));
    if (look.lay === 'flat' || look.lay === 'line') return;
    const half = (look.w * TW * (o.size ?? 1)) / 2;
    this.showThrough([x - half * 0.8, y - half * 1.5, x + half * 0.8, y + 6], look.ms, (o.delay ?? 0) + lead + 150, true);
  }

  /** KF-SPELLS: a painted spell is cast. What stands on the ground, runs along a line or hangs over them all is laid here; what is laid on each
   *  fighter comes with its touch (`royalTouch`). */
  private royalSpell(b: Battle, id: Royal, u: number, v: number, recipients?: ReadonlySet<number>): void {
    const look = ROYAL_LOOKS[id];
    const lead = LEAD[look.hit];
    const units = b.units.filter((x) => recipients?.has(x.id));
    for (const x of units) this.royalAt.set(x.id, lead);
    const { color, ms } = SPELL_GLOW[id];
    const tiles = spellTiles(b.board, id, u, v, rankOf(b, id));
    // (a fall has its own countdown on its tiles, `royalFall`)
    if (tiles.length && id !== 'inferno' && id !== 'fallingStar') this.royalPatch(b, tiles, color, SPELL_ELEMENT[id], ms);
    this.pikes = id === 'pikeWall';
    switch (look.lay) {
      case 'ground':
      case 'flat': {
        if (id === 'inferno' || id === 'fallingStar') break;
        // (painted going right: turned round where up the board is to the left)
        const mirror = look.aimed && this.tilePos(b, u, v - 1)[0] < this.tilePos(b, u, v)[0];
        for (const [du, dv, size, late] of look.spots ?? [[0, 0, 1, 0]]) {
          const at = { u: Math.round(u + du), v: Math.round(v + dv) };
          if (tileAt(b.board, at.u, at.v)) this.royalStand(b, id, at.u, at.v, { size, delay: this.reduced ? 0 : late, ...(mirror ? { mirror } : {}) });
        }
        if (id === 'flameLeap') this.trauma = Math.max(this.trauma, 0.35);
        break;
      }
      case 'middle': {
        // (over the middle of all it reaches, on the ground of the tile nearest it)
        const n = Math.max(1, units.length);
        const mid = units.length ? { u: units.reduce((s, x) => s + x.u, 0) / n, v: units.reduce((s, x) => s + x.v, 0) / n } : { u, v };
        const at = { u: Math.round(mid.u), v: Math.round(mid.v) };
        if (tileAt(b.board, at.u, at.v)) this.royalStand(b, id, at.u, at.v);
        break;
      }
      case 'line': {
        const run = tiles.slice().reverse();
        const line = id === 'boneSpear' ? run : tiles;
        const on = new Set(units.map((x) => `${x.u}:${x.v}`));
        line.forEach((t, i) => {
          const at = this.reduced ? 0 : lineAt(i, line.length);
          for (const x of units) if (x.u === t.u && x.v === t.v) this.royalAt.set(x.id, at + lead);
          // (the battery saver leaves out every other tile with nobody on it)
          if (saverOn() && i % 2 && !on.has(`${t.u}:${t.v}`)) return;
          this.royalStand(b, id, t.u, t.v, { delay: at, size: on.has(`${t.u}:${t.v}`) ? 1.15 : 0.92 });
        });
        break;
      }
      case 'roll': {
        const line = id === 'ballLightning' ? tiles.slice().reverse() : tiles;
        line.forEach((t, i) => {
          for (const x of units) if (x.u === t.u && x.v === t.v) this.royalAt.set(x.id, this.reduced ? 0 : lineAt(i, line.length) + 1);
        });
        const roll = royalRoll(id, line.map((t) => this.tilePos(b, t.u, t.v)), 0, RUN_MS, this.root, { still: this.reduced, rise: 12, ...(id === 'comet' ? { head: [0.17, 0.76] as const } : {}) });
        if (roll) this.items.push(roll);
        break;
      }
      case 'throw': {
        // (from the near end of the column to the first it strikes, and on to the second)
        const near = this.tilePos(b, u, b.board.d - 1);
        const struck = units.slice().sort((x, y) => y.v - x.v);
        const far = struck.at(-1);
        const to = far ? this.tilePos(b, far.u, far.v) : this.tilePos(b, u, 0);
        struck.forEach((x, i) => this.royalAt.set(x.id, this.reduced ? 0 : (RUN_MS * 0.75 * (i + 1)) / struck.length));
        const roll = royalRoll(id, [near, to], 0, RUN_MS * 0.75, this.root, { still: this.reduced, rise: 20, turn: true, head: [0.92, 0.68] });
        if (roll) this.items.push(roll);
        break;
      }
      case 'bodies': {
        const fallen = b.units.filter((x) => !x.alive && x.side === 'foe' && Math.max(Math.abs(x.u - u), Math.abs(x.v - v)) <= 1);
        const seen = new Set<string>();
        for (const x of fallen) {
          if (seen.has(`${x.u}:${x.v}`)) continue;
          seen.add(`${x.u}:${x.v}`);
          this.royalStand(b, id, x.u, x.v, { size: seen.size > 1 ? 0.85 : 1 });
        }
        break;
      }
    }
  }

  /** KF-SPELLS: a painted spell reaches a fighter. `cast`: with its cast this tick; without (a passive's echo of it), one that is laid on the ground
   *  shows its burst on the fighter alone. */
  private royalTouch(b: Battle, id: Royal, to: number, cast: boolean): void {
    const look = ROYAL_LOOKS[id];
    const s = this.sprites.get(to);
    const word = SPELL_WORD[id];
    if (s && word) this.label(word, s.x, s.y - s.tall - 20, SPELL_GLOW[id].color, 12, 900);
    if (look.lay === 'rise') {
      const called = s?.unit ?? b.units.find((x) => x.id === to);
      if (called) this.royalStand(b, id, called.u, called.v);
      return;
    }
    if (!s) return;
    if (look.lay === 'guard') return this.royalOn(id, s);
    if (this.bfxTouches++ >= bfxBudget(saverOn()).hits) return;
    if (look.lay === 'touch') {
      if (!this.royalAt.has(to)) this.royalAt.set(to, LEAD[look.hit]);
      return this.royalOn(id, s);
    }
    if (look.lay === 'roll' || look.lay === 'throw') return this.royalOn(id, s, { burst: true, delay: (this.royalAt.get(to) ?? 0) - LEAD[look.hit], size: 1 });
    if (!cast || look.lay === 'wall') this.royalOn(id, s, { burst: true, size: Math.min(1, 1.7 / look.w) });
  }

  /** KF-SPELLS: Inferno's ground cracking and then erupting, a small star falling: their first stages the whole of the fall, their strike as it lands. */
  private royalFall(b: Battle, e: Extract<BattleEvent, { kind: 'area' }>, id: 'inferno' | 'fallingStar'): void {
    const { tiles } = areaTiles(b.board, e);
    // (when it lands by the fight's own clock: a cast is told of on the tick after it, a little of its fall gone)
    const fall = b.spells.falls.findLast((f) => f.u === e.u && f.v === e.v);
    const ms = fall ? Math.max(1, Math.min(e.ms, fall.at - b.t)) : e.ms;
    this.royalPatch(b, tiles, SPELL_GLOW[id].color, undefined, ms + 260, ms);
    for (const [du, dv, size, late] of ROYAL_LOOKS[id].spots ?? [[0, 0, 1, 0]]) {
      const at = { u: Math.round(e.u + du), v: Math.round(e.v + dv) };
      if (tileAt(b.board, at.u, at.v)) this.royalStand(b, id, at.u, at.v, { size, delay: this.reduced ? 0 : late, lead: ms });
    }
    const [x, y] = this.tilePos(b, e.u, e.v);
    this.later(ms, () => {
      if (!this.calm()) this.stopLeft = Math.max(this.stopLeft, 28);
      this.microThud(x, y, id === 'inferno' ? 1.4 : 1, 0, 1);
      this.trauma = Math.min(1, this.trauma + (id === 'inferno' ? 0.5 : 0.25));
    });
  }

  /** The tiles a painted spell touches, lit under it: for `ms`, dying away, or growing surer until `until` where something falls on them. */
  private royalPatch(b: Battle, tiles: readonly { u: number; v: number }[], colour: number, el: Element | undefined, ms: number, until = 0): void {
    const glow = this.alivePatch(b, tiles, colour, el);
    let t = 0;
    this.items.push({
      view: glow,
      step: (dt) => {
        t += dt;
        glow.strength = t < until ? (this.calm() ? 0.8 : 0.5 + (0.5 * t) / until) : Math.max(0, 1 - (t - until) / Math.max(1, ms - until));
        return t < ms;
      },
    });
  }

  /** A spell touches a fighter: its sheet plays on them (and Haste says so). */
  private spellFx(b: Battle, e: Extract<BattleEvent, { kind: 'spellfx' }>, jump: number): void {
    const s = this.sprites.get(e.to);
    if (e.id === 'meteor' || e.id === 'blink') return;
    if (e.id === 'quake') {
      const target = s?.unit ?? b.units.find(x => x.id === e.to);
      if (target) {
        const { u, v } = target, saver = saverOn();
        this.items.push(paintedQuake(this.groundOf(u, v), this.tilePos(b, u, v), u * 7 + v * 3,
          this.reduced, saver, this.bfxTouches++ < bfxBudget(saver).hits));
      }
      return;
    }
    if (e.id === 'resurrect' || e.id === 'raisedead' || e.id === 'mirage' || e.id === 'wolves') {
      if (s) return this.rise(b, e.id, s, jump);
      const called = b.units.find(u => u.id === e.to);
      if (called && e.id !== 'resurrect') this.spellArrivals.set(called, { id: e.id, index: jump });
      return;
    }
    if (!s) {
      // (BLENDER-FX: one the spell has only just called up, a wolf, a decoy or a wraith, has no sprite yet: its touch plays on its tile)
      const called = b.units.find((x) => x.id === e.to);
      const hit = spellBfx(e.id, 'hit');
      if (called && hit && this.bfxTouches++ < bfxBudget(saverOn()).hits) this.bfxOnce(hit, ...this.tilePos(b, called.u, called.v));
      return;
    }
    const spot = { x: s.x, y: s.y, tall: s.tall };
    const hitArt = MAGIC_SPELL[e.id];
    if (isCommand(e.id)) {
      const saver = saverOn();
      this.items.push(paintedCommand(e.id, s, jump, this.reduced, saver, this.bfxTouches++ < bfxBudget(saver).hits));
    } else if (e.id === 'shield' || e.id === 'bulwark') {
      const shield = s.unit.shield;
      if (shield) this.items.push(paintedWard(e.id, s,
        () => s.unit.alive && s.unit.shield === shield && shield.hp > 0 && b.t < shield.until, this.reduced));
    } else if (e.id === 'sunbeam' || e.id === 'lance') {
      if (this.bfxTouches++ < bfxBudget(saverOn()).hits)
        rayStar(this.particles, e.id, s.x, s.y - 22, rayArrival(e.id, s.unit, this.reduced), 65, this.reduced);
    } else if (hitArt) {
      if (e.id !== 'frost' && this.bfxTouches++ < bfxBudget(saverOn()).hits) {
        const step = e.id === 'chain' ? chainStep(jump, this.reduced) : undefined;
        const hit = step?.hit ?? hitArt;
        const drawn = e.id === 'heal' ? this.trialPlay('heal', s.x, s.y, { size: Math.min(1, s.tall / 46) }) : e.id === 'chain' && this.trialPlay('spark', s.x, s.y - s.tall * 0.45, { delay: step?.delay });
        if (!drawn) magicHit(this.particles, s.x, hit.shape === 'spark' ? s.y - s.tall * 0.45 : s.y, hit, this.reduced, step?.delay);
      }
    } else if (this.bfxSpellReady(e.id)) {
      // (BLENDER-FX: the spell's rendered touch, standing on the fighter's own tile; the battery saver draws the first few of a crowd)
      const hit = spellBfx(e.id, 'hit');
      if (hit && this.bfxTouches++ < bfxBudget(saverOn()).hits) this.bfxOnce(hit, s.x, s.y);
    } else {
      playSteps(SPELL_SIGNATURES[e.id].hit, { p: this.particles, self: spot, foes: [spot], allies: [spot], dir: { x: 0, y: -1 }, ms: 500, size: 1 });
      // (KING-SPELLS batch 5: the painted impact on each fighter the spell touches)
      const sheet = KING_SHEET[lookOf(e.id)];
      if (sheet) this.paintOnce(`${sheet}.impact`, s.x, s.y - s.tall * 0.4);
    }
    if (e.id === 'haste') this.label('Haste', s.x, s.y - s.tall - 20, SPELL_GLOW.haste.color, 12, 900);
    if (e.id === 'rally') this.label('Rally', s.x, s.y - s.tall - 20, SPELL_GLOW.rally.color, 12, 900);
    if (e.id === 'shield') this.label('Shield', s.x, s.y - s.tall - 20, SPELL_GLOW.shield.color, 12, 900);
    const word = SPELL_WORD[e.id];
    if (word) this.label(word, s.x, s.y - s.tall - 20, SPELL_GLOW[e.id].color, 12, 900);
  }

  /** Burning ground: flames over a 3x3 of tiles for `ms`. */
  /** EIDOLON-EPIC: Askel's burn on the ground his torrent scorched (the call lays the scorch itself): low flames licking at the patch's
   *  middle, not a field of tall fire. */
  private smoulder(b: Battle, u: number, v: number, ms: number): void {
    if (!bfxFrames('ground-fire').length || !tileAt(b.board, u, v)) return;
    const until = b.t + ms;
    const n = bfxClip('ground-fire')?.n ?? 1;
    const [x, y] = this.tilePos(b, u, v);
    const dim = () => (b.units.some((f) => f.alive && f.u === u && f.v === v) ? ALIVE.OCCUPIED + 0.1 : 0.9);
    this.bfxStand('ground-fire', this.groundOf(u, v), x, y, () => b.t < until, { phase: standPhase(u, v, n), dim, rise: true });
  }

  private zone(b: Battle, u: number, v: number, ms: number): void {
    if (this.trial.on) {
      const until = b.t + ms;
      for (const t of tilesWithin(b.board, u, v, 1, 'square')) this.trialStand(b, 'fire', t.u, t.v, { size: TRIAL_BURN.size, delay: this.reduced ? 0 : (Math.abs(t.u - u) + Math.abs(t.v - v)) * 45, live: () => b.t < until });
      return;
    }
    // (BLENDER-FX: the rendered tile of tall flames on each tile's own ground, each a few frames from its neighbours, lower under a fighter so
    // the one standing in the fire still shows; it carries its own sparks)
    if (bfxFrames(ZONE_BFX).length) {
      const until = b.t + ms;
      const n = bfxClip(ZONE_BFX)?.n ?? 1;
      for (let du = -1; du <= 1; du++)
        for (let dv = -1; dv <= 1; dv++) {
          const tu = u + du;
          const tv = v + dv;
          if (!tileAt(b.board, tu, tv)) continue;
          const [x, y] = this.tilePos(b, tu, tv);
          const dim = () => (b.units.some((f) => f.alive && f.u === tu && f.v === tv) ? ALIVE.OCCUPIED + 0.15 : 1);
          this.bfxStand(ZONE_BFX, this.groundOf(tu, tv), x, y, () => b.t < until, { phase: standPhase(tu, tv, n), dim, rise: true });
        }
      return;
    }
    // (each flame stands on its own tile's ground: under whoever stands in the fire, behind whoever stands in front of it)
    const view = new GroundSet();
    const flames: Sprite[] = [];
    const where: { u: number; v: number }[] = [];
    for (let du = -1; du <= 1; du++)
      for (let dv = -1; dv <= 1; dv++) {
        if (!tileAt(b.board, u + du, v + dv)) continue;
        const [x, y] = this.tilePos(b, u + du, v + dv);
        where.push({ u: u + du, v: v + dv });
        const sp = new Sprite(fire.frames[0]);
        sp.anchor.set(0.5, 0.8);
        sp.scale.set(1.1);
        sp.blendMode = 'add';
        sp.position.set(x, y);
        view.add(sp, this.groundOf(u + du, v + dv));
        flames.push(sp);
      }
    const bases = flames.map((sp) => [sp.x, sp.y] as const);
    let t = 0;
    let emberAt = 0;
    this.items.push({
      view,
      step: (dt) => {
        t += dt;
        // (every flame is the same painted still, so each leans, stretches and sways to its own beat: the fire flickers and licks instead of sitting)
        flames.forEach((sp, i) => {
          if (sp.destroyed) return;
          const pose = paintHeld(sp, t + i * 233, 1.1, 0, 1, this.calm());
          sp.blendMode = 'add';
          if (pose) sp.position.set(bases[i][0] + pose.dx * 35, bases[i][1] + pose.dy * 35);
        });
        // (FX-ALIVE: a flame under a fighter burns lower, so the one standing in the fire still shows)
        const fade = t > ms - 600 ? Math.max(0, (ms - t) / 600) : 1;
        flames.forEach((sp, i) => {
          if (sp.destroyed) return;
          sp.alpha = fade * (b.units.some((x) => x.alive && x.u === where[i].u && x.v === where[i].v) ? ALIVE.OCCUPIED + 0.15 : 1);
        });
        // (sparks and smoke lift off it)
        if (!this.calm() && t - emberAt >= 160 && t < ms - 400) {
          emberAt = t;
          const [bx, by] = bases[Math.floor(Math.random() * bases.length)];
          this.particles.spawn({ frames: PACK['fire-sparkle'], x: bx + jitter(14), y: by - 12, scale: 0.5, life: 700, vy: -0.05, vx: jitter(0.02), alpha: 0.9, add: true });
          if (Math.random() < 0.4) this.particles.spawn({ frames: PACK['fire-smoke'], x: bx + jitter(10), y: by - 22, scale: 0.7, life: 900, vy: -0.03, grow: 0.0004, alpha: 0.35 });
        }
        return t < ms;
      },
    });
  }

  /** Caltrops on a 3x3 (the Ranger's Spike Field): the snare's rune, small, on each tile, for `ms`. */
  private spikes(b: Battle, u: number, v: number, ms: number): void {
    // (painted, session B: the bristling patch over the 3x3, thorns jabbing up in it now and then)
    const [px, py] = this.tilePos(b, u, v);
    const until = b.t + ms;
    if (this.paintAura(SPIKES_SHEET, 1, () => [px, py], () => b.t < until, () => undefined, { ground: { b, tile: () => ({ u, v }) } })) return;
    // (each rune on its own tile's ground, under whoever stands on it)
    const view = new GroundSet();
    const rune = paintedStrip('earth', 'rune', 'snare')[0];
    const caltrops: Sprite[] = [];
    for (let du = -1; du <= 1; du++)
      for (let dv = -1; dv <= 1; dv++) {
        if (!tileAt(b.board, u + du, v + dv)) continue;
        const [x, y] = this.tilePos(b, u + du, v + dv);
        const sp = new Sprite(rune);
        sp.anchor.set(0.5);
        sp.scale.set((TW * 0.36) / 32);
        sp.tint = 0xd0b890;
        sp.alpha = 0.7;
        sp.position.set(x, y);
        view.add(sp, this.groundOf(u + du, v + dv));
        caltrops.push(sp);
      }
    let t = 0;
    this.items.push({
      view,
      step: (dt) => {
        t += dt;
        // (the patch bristles: each rune jabs up and settles on its own beat)
        if (!this.calm()) caltrops.forEach((sp, i) => sp.scale.set(((TW * 0.36) / 32) * (1 + 0.1 * Math.sin(t / 220 + i * 1.3)), ((TW * 0.36) / 32) * (1 + 0.1 * Math.sin(t / 220 + i * 1.3 + 2))));
        view.alpha = t > ms - 500 ? Math.max(0, (ms - t) / 500) : 1;
        return t < ms;
      },
    });
  }

  /** Timed terrain from a kit: a rampart's wall, a statue, a flood's water on a tile, until it goes back (a terrain event of 0 ms, or the battle no longer has it). */
  private kitTerrain(b: Battle, e: Extract<BattleEvent, { kind: 'terrain' }>): void {
    if (!e.ms) return;
    if (e.what in WALL_LOOKS) return this.wallTile(b, e.u, e.v, e.what as WallKind);
    const [x, y] = this.tilePos(b, e.u, e.v);
    const i = e.v * b.board.w + e.u;
    let view: Container;
    if (e.what === 'flood') {
      // (shallow water: a pale blue sheet on the tile's top, gently breathing; no pack has a loose water tile, so it is drawn)
      const g = new Graphics();
      g.poly([0, -TH / 2, TW / 2, 0, 0, TH / 2, -TW / 2, 0]).fill({ color: 0x4aa8e8, alpha: 0.45 }).stroke({ color: 0xbfe8ff, width: 1, alpha: 0.6 });
      g.position.set(x, y);
      view = g;
      this.anim(magic.windWave, x, y - 4, 0.8, 70).tint = 0x80c8ff;
    } else {
      const tex = kitArt ? (e.what === 'statue' ? kitArt.walls[2] : kitArt.walls[(e.u + e.v) % 2]) : undefined;
      const sp = new Sprite(tex ?? Texture.WHITE);
      sp.anchor.set(0.5, 0.85);
      sp.scale.set(tex ? TW / Math.max(1, tex.width) : 1);
      if (e.what === 'statue') sp.tint = 0xb8b8b0;
      sp.position.set(x, y);
      view = sp;
      this.anim(magic.earthBurst, x, y - 6, 1.1, 60);
    }
    // (the flood lies on the tile's top, the walls and statues stand on it: on its ground, so they sort with the fighters by depth)
    this.groundOf(e.u, e.v).addChild(view);
    let t = 0;
    this.items.push({
      view,
      step: (dt) => {
        t += dt;
        const live = !!b.terrain?.some((tf) => tf.i === i && tf.kind === e.what);
        if (e.what === 'flood' && !this.reduced) view.alpha = 0.85 + 0.15 * Math.sin(t / 400);
        if (!live && t > 200) {
          view.alpha = Math.max(0, view.alpha - dt / 300);
          return view.alpha > 0;
        }
        return true;
      },
    });
  }

  /** A kit's mark on a fighter: its word over it, and a small cue on it. */
  private kitMark(e: Extract<BattleEvent, { kind: 'mark' }>): void {
    const to = this.sprites.get(e.to);
    if (!to) return;
    if (e.what === 'eidolonWisp') return this.wisp(to, e.ms);
    const dice = e.what.startsWith('dice ') ? e.what.slice(5).split(' ').map(Number) : null;
    const word = dice ? `Dice ${dice[0]} + ${dice[1]}` : MARK_WORDS[e.what] ?? e.what;
    const foe = to.unit.side === 'foe';
    this.label(word, to.x, to.y - to.tall - 8, foe ? MARK_ON_FOE : MARK_ON_HERO, MARK_SIZE, 1000, true);
    const sheet: MagicKey = foe ? 'darkCircle' : e.what === 'angel' || e.what === 'vow' ? 'lightCircle' : 'whiteBurst';
    this.anim(magic[sheet], to.x, to.y - to.tall * 0.4, 0.8, 70);
  }

  /** EIDOLON-EPIC: a thin purple wisp trailing from a foe's shadow for `ms` of the fight (Vaelkhar's mark): a small violet curl of smoke
   *  rising off its feet every so often, following it. None with reduced motion. */
  private wisp(to: UnitSprite, ms: number): void {
    if (this.reduced) return;
    const view = new Container();
    this.root.addChild(view);
    let t = 0;
    let next = 0;
    this.items.push({
      view,
      step: (dt) => {
        t += dt;
        if (t >= ms || !to.unit.alive) return false;
        if (t >= next) {
          next = t + 260;
          this.particles.spawn({ frames: VFX.smokeDark, x: to.x + jitter(6), y: to.y - 4, scale: 0.55, life: 900, vy: -0.025, grow: 0.0005, alpha: 0.55, add: true, tint: 0xa060ff });
        }
        return true;
      },
    });
  }

  /** A snare on a tile: a dark ring that waits there (and goes out when it is sprung or runs down). */
  /** TRAIT-PERKS: a perk's beat (`perkFxRules.ts`): its word, and its beat clip on the fighter, the tile, each tile, a file or the party. */
  private perk(b: Battle, e: Extract<BattleEvent, { kind: 'perk' }>): void {
    const look = PERK_LOOKS[e.what];
    if (!look) return;
    const word = e.what === 'hymn' ? HYMN_WORDS[e.note ?? ''] : look.word;
    const beat = (x: number, y: number, delay = 0) => {
      const key = beatBfx(look.clip, look.el);
      if (!key || !this.bfxFlash(key, x, y, look.size, bfxClip(key)?.ms ?? 600, 0, false, 1, delay)) this.sparkles(x, y, look.tint);
    };
    const spots: [number, number][] = [];
    if (look.on === 'to' && e.to !== undefined) {
      const s = this.sprites.get(e.to);
      if (s) spots.push([s.x, s.y - s.tall * 0.4]);
    } else if (look.on === 'at' && e.at) spots.push(this.tilePos(b, e.at.u, e.at.v));
    else if (look.on === 'tiles') for (const t of e.tiles ?? []) spots.push(this.tilePos(b, t.u, t.v));
    else if (look.on === 'file') {
      for (const t of e.tiles ?? []) if (tileAt(b.board, t.u, t.v)) spots.push(this.tilePos(b, t.u, t.v));
    } else if (look.on === 'party') for (const s of this.sprites.values()) if (s.unit.alive && s.unit.side === 'hero' && !s.unit.pk?.raised) spots.push([s.x, s.y - s.tall * 0.4]);
    if (e.at && look.on === 'to' && !spots.length) spots.push(this.tilePos(b, e.at.u, e.at.v));
    // (a file's beats run down it from the far end, a party's together; a few tiles at most, so a stampede is not a wall of clips)
    const shown = look.on === 'file' ? spots.filter((_, i) => i % 2 === 0) : spots.slice(0, 8);
    shown.forEach(([x, y], i) => beat(x, y, look.on === 'file' ? i * 60 : 0));
    if (word && shown.length) {
      const [x, y] = look.on === 'party' || look.on === 'file' ? shown[Math.floor(shown.length / 2)] : shown[0];
      this.label(word, x, y - 26, look.tint, 13, 1200, true);
    }
    // (ROUND4-WIRE: the Broadside's ghost ship rides over the middle of the raked file, above its word (the file's far end can be off the
    // screen), at rest, then with every gun port flashing as the shot lands; it drifts a little, still for reduced motion)
    if (e.what === 'broadside' && shown.length) {
      const [x, y] = shown[Math.floor(shown.length / 2)];
      const still = this.reduced;
      this.showProp('pirate-ghost-ship', x, y - 120, { h: 110, life: 700, alpha: 0.82, ...(still ? {} : { vx: 0.012 }) });
      this.showProp('pirate-ghost-ship-fire', x + (still ? 0 : 6), y - 120, { h: 110, life: 1400, delay: 700, alpha: 0.85, ...(still ? {} : { vx: 0.012 }) });
    }
    if (e.what === 'stampede' || e.what === 'broadside' || e.what === 'onslaught' || e.what === 'kegBoom' || e.what === 'boom' || e.what === 'regicide') this.trauma = Math.min(1, this.trauma + 0.25);
    // (a keg stands where it was rolled until it goes off)
    if (e.what === 'keg' && e.at && spellFrames(SNARE.ground).length) {
      const { u, v } = e.at;
      const [x, y] = this.tilePos(b, u, v);
      this.paintLoop(SNARE.ground, () => [x, y], () => !!b.perk?.kegs.some((k) => k.u === u && k.v === v), { depthOf: () => -1, alpha: 0.95, tint: 0xffa040 });
    }
  }

  private trap(b: Battle, u: number, v: number, ms: number): void {
    // (painted, session F: the hidden ring of teeth and rope while it waits, and the snap when it is sprung)
    if (spellFrames(SNARE.ground).length) {
      const [x, y] = this.tilePos(b, u, v);
      const born = b.t;
      const live = () => b.t - born < ms && (b.t - born < 200 || !!b.traps?.some((tr) => tr.u === u && tr.v === v));
      this.paintLoop(SNARE.ground, () => [x, y], live, { depthOf: () => -1, alpha: 0.9, onGone: () => b.t - born < ms - 150 && this.paintOnce(SNARE.impact, x, y - 8), ground: { b, tile: () => ({ u, v }) } });
      return;
    }
    const view = new Sprite(paintedStrip('earth', 'rune', 'snare')[0]);
    view.anchor.set(0.5);
    view.scale.set(TW * 0.6 / 32);
    const [x, y] = this.tilePos(b, u, v);
    view.position.set(x, y);
    this.groundOf(u, v).addChild(view);
    this.anim(magic.earthBurst, x, y - 6, 0.9, 60);
    let t = 0;
    this.items.push({
      view,
      step: (dt) => {
        t += dt;
        const live = b.traps?.some((tr) => tr.u === u && tr.v === v);
        view.alpha = 0.75;
        if (!live && t > 200) this.anim(magic.earthBurst, x, y - 6, 1.3, 50);
        return live === true || t <= 200 ? t < ms : false;
      },
    });
  }

  /** A cabbage kicked onto a tile by Duchess: heals the first unit walking over it. */
  cabbage(b: Battle, u: number, v: number): void {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#2f741d';
    ctx.fillRect(4, 5, 8, 8);
    ctx.fillStyle = '#59b83b';
    ctx.fillRect(5, 4, 6, 8);
    ctx.fillRect(4, 6, 8, 5);
    ctx.fillStyle = '#a6eb86';
    ctx.fillRect(6, 6, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(7, 7, 2, 2);

    const view = Sprite.from(c);
    view.anchor.set(0.5);
    const [x, y] = this.tilePos(b, u, v);
    view.position.set(x, y - 6);
    this.root.addChild(view);
    this.items.push({
      view,
      step: () => {
        const live = b.cabbages?.some((item) => item.u === u && item.v === v);
        if (!live) {
          view.destroy();
          return false;
        }
        return true;
      },
    });
  }

  /** An ailment shrugged off (resisted, a boss's ladder, a ward): its chip crossed out, and the word, rising a little (STATUS-FX). */
  private immune(id: number, what: AilmentKey): void {
    const s = this.sprites.get(id);
    if (!s || !settings().numbers) return;
    const { txt } = this.label('Immune', s.x + 6, s.y - s.tall - 12, IMMUNE_COLOUR, 9, 800);
    if (this.chipped.has(txt)) return;
    this.chipped.add(txt);
    // (RELEASE-FIXES-2: the chip rides beside its word, just over it, rather than as the word's child: a Text with a child is deprecated in
    // Pixi 8 and warned of in the console. Where it sits and its fade are as they were, and the next labels are placed by the word alone,
    // as they were: a Text's width never counted its child)
    const chip = ailmentChip(what, undefined, true);
    const dx = -txt.width / 2 - 8;
    const dy = -txt.height / 2;
    const follow = () => {
      chip.position.set(txt.x + dx * txt.scale.x, txt.y + dy * txt.scale.y);
      chip.scale.copyFrom(txt.scale);
      chip.alpha = txt.alpha;
    };
    follow();
    this.root.addChildAt(chip, this.root.getChildIndex(txt) + 1);
    this.items.push({
      view: chip,
      step: () => {
        if (txt.destroyed) return false;
        follow();
        return true;
      },
    });
  }

  private weakAt = new Map<number, number>();
  /** A boss's weakness was used (DEPTH-BUILD, `weakness.ts`): the word "Weakness!" in gold over it and a gold sparkle; never more than one
   *  every 1.5 s for the same boss (a shelter that spares several heroes at once shows one). */
  private weakness(id: number): void {
    const s = this.sprites.get(id);
    if (!s) return;
    const now = performance.now();
    if (now - (this.weakAt.get(id) ?? -1e9) < 1500) return;
    this.weakAt.set(id, now);
    this.label('Weakness!', s.x, s.y - s.tall - 18, 0xffd24a, 14, 1100);
    this.sparkles(s.x, s.y - s.tall * 0.5, 0xffd24a);
  }

  /** A saving throw halved an ailment, a charm, a shove or a blast (STATS batch 5): the "Immune" pop's look, the word "Saved", with the
   *  ailment's chip (not crossed out: it still takes hold, for half as long). */
  private saved(id: number, what: AilmentKey | 'charm' | 'shove' | 'blast'): void {
    const s = this.sprites.get(id);
    // (BATTLE-FEEL round 2: no word, only the ailment's chip rising beside the fighter; a charm, shove or blast saved has no chip, so shows nothing)
    if (!s || !settings().numbers || what === 'charm' || what === 'shove' || what === 'blast') return;
    const chip = ailmentChip(what, undefined, false);
    chip.position.set(Math.round(s.x + 10), Math.round(s.y - s.tall - 16));
    this.root.addChild(chip);
    let t = 0;
    this.items.push({
      view: chip,
      step: (dt) => {
        t += dt;
        chip.y -= dt * 0.02;
        chip.alpha = t > 480 ? 1 - (t - 480) / 320 : 1;
        return t < 800;
      },
    });
  }

  /** A frozen fighter's ice shatters: the burst of shards, once, and the word (the extra blow's number follows, ice-white and big). */
  private shatter(id: number): void {
    const s = this.sprites.get(id);
    if (!s) return;
    const part = STATUS_STYLES.freeze.parts.burst!;
    const frames = statusFrames(statusKey('freeze', 'burst'));
    if (frames.length) {
      // (with reduced motion: one still frame of it, fading)
      const calm = matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const sp = this.anim({ frames: calm ? [frames[Math.floor(frames.length * 0.6)]] : frames }, s.x, s.y - s.tall * part.at, (s.tall * part.size) / STATUS_CELL, part.frameMs);
      sp.blendMode = 'normal';
    }
    this.label('SHATTER', s.x, s.y - s.tall - 44, SHATTER_COLOUR, 9, 900);
  }

  /** The damage numbers still rising over each spot, so a new one over the same fighter starts above the last, not on it. */
  private stacks = new Map<string, { at: number; n: number }>();

  /** A damage number: white (gold for a heavy blow, red on a hero), or an ailment's colour for its ticks and riders (STATUS-FX), and
   *  bigger and ice-white for a shatter. */
  /** EIDOLON-RESTAGE: a call told as a film is playing (the page sets it). */
  strikeQuiet = false;
  private number(n: number, x: number, y: number, heavy: boolean, onHero: boolean, high = false, ail?: AilmentKey | 'shatter', glance = false): void {
    if (!settings().numbers) return;
    // (numbers over the same fighter within half a second step up a row each, and to alternate sides, so they never sit on each other)
    const key = `${Math.round(x / 16)},${Math.round(y / 16)}`;
    const now = performance.now();
    const prev = this.stacks.get(key);
    const k = prev && now - prev.at < 500 ? (prev.n + 1) % 4 : 0;
    this.stacks.set(key, { at: now, n: k });
    if (this.stacks.size > 64) for (const [s, v] of this.stacks) if (now - v.at > 1000) this.stacks.delete(s);
    const txt = new Text({
      text: String(n),
      style: styleOf({ fontFamily: "'Press Start 2P', monospace", fontWeight: 'normal', fontSize: ail === 'shatter' ? 13 : glance ? 8 : heavy ? 12 : 9, fill: numberColour(ail) ?? (glance ? 0xa8a8a8 : onHero ? 0xff7a6a : heavy ? 0xffd34a : 0xffffff) }),
      resolution: 3,
    });
    txt.anchor.set(0.5, 1);
    // (RELEASE-AUDIT: the number and its arrow ride a container at the number's foot, as the arrow once rode the number itself: a Text
    //  with a child is deprecated in Pixi 8 and warned of in the console. The same place, scale and fade)
    const num = new Container();
    num.addChild(txt);
    // (a blow from higher ground carries a small arrow up beside its number: ART-SWEEP's painted gold arrow with its green glow, or the
    //  old green triangle for the moment before the picture has loaded)
    if (high) {
      const sz = heavy ? 5 : 4;
      const tex = sweepTexture('high-ground');
      if (tex) {
        const arrow = new Sprite(tex);
        arrow.anchor.set(0.5, 1);
        arrow.height = arrow.width = sz * 3.2;
        arrow.position.set(txt.width / 2 + sz + 2, -txt.height * 0.08);
        num.addChild(arrow);
      } else {
        const arrow = new Graphics();
        arrow.poly([0, -sz * 2, sz, 0, -sz, 0]).fill(0x9be37a).stroke({ color: 0x1a1008, width: 1 });
        arrow.position.set(txt.width / 2 + sz + 2, -txt.height / 2 + sz);
        num.addChild(arrow);
      }
    }
    num.position.set(Math.round(x + (k % 2 ? 9 : -9) * Math.sign(k)), Math.round(y - k * 13));
    this.root.addChild(num);
    let t = 0;
    const life = 800;
    this.items.push({
      view: num,
      step: (dt) => {
        t += dt;
        num.y -= dt * 0.03;
        num.scale.set(popScale(t / 1000));
        num.alpha = t > life * 0.6 ? 1 - (t - life * 0.6) / (life * 0.4) : 1;
        return t < life;
      },
    });
  }

  /** A line between two fighters: lightning jumping (jagged, a white core in a blue glow, a crack at each end), the Kitsune's
   *  charm (a wavy pink thread with hearts) or the Warlock's hex (a wavy violet thread with smoke). */
  private arc(fromId: number, toId: number, shock = false, delay = 0): void {
    const a = this.sprites.get(fromId);
    const c = this.sprites.get(toId);
    if (!a || !c) return;
    const style = shock ? 'lightning' : arcStyle(a.unit.def);
    // (EMIT-POINTS: a caster's own arc leaves its staff or hand; a shock's jump runs from body to body)
    const [x0, y0] = shock ? [a.x, a.y - a.tall * 0.5] : this.emitOf(a, 0.5);
    const [x1, y1] = [c.x, c.y - c.tall * 0.5];
    if (style === 'lightning') {
      if (x0 !== x1 || y0 !== y1) if (!this.trialBolt(x0, y0, x1, y1, delay)) magicArc(this.particles, x0, y0, x1, y1, this.reduced, delay);
      return;
    }
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = -(y1 - y0) / len;
    const ny = (x1 - x0) / len;
    const life = 520;
    const colour = style === 'charm' ? [0xff6aa8, 0xffd0e8] : [0x8a4aff, 0xe0c0ff];
    let t = 0;
    let drawn = -1;
    this.thread(x0, y0, x1, y1, style === 'charm' ? 'light-sparkle' : 'dark-puff');
    if (style === 'charm') for (let i = 0; i < 3; i++) this.particles.spawn({ frames: VFX.pinkHeart, x: x0, y: y0, scale: 0.6, life: 480, delay: i * 90, vx: (x1 - x0) / 480, vy: (y1 - y0) / 480 - 0.02, add: true });
    if (this.bfxStrand(ARC_STRAND[style], x0, y0, x1, y1, life)) return;
    // (the strand's clip is not held: the line drawn by hand)
    const g = new Graphics();
    g.blendMode = 'add';
    this.root.addChild(g);
    this.items.push({
      view: g,
      step: (dt) => {
        t += dt;
        const frame = Math.floor(t / 70);
        // (a thread sways)
        if (frame !== drawn) {
          drawn = frame;
          g.clear();
          const pts: [number, number][] = [[x0, y0]];
          const n = 8;
          for (let i = 1; i < n; i++) {
            const k = i / n;
            const off = Math.sin(k * Math.PI * 2 + t / 120) * 7;
            pts.push([x0 + (x1 - x0) * k + nx * off, y0 + (y1 - y0) * k + ny * off]);
          }
          pts.push([x1, y1]);
          for (const [w, col, al] of [[6, colour[0], 0.5], [2.5, colour[1], 1]] as const) {
            g.moveTo(pts[0][0], pts[0][1]);
            for (const [x, y] of pts.slice(1)) g.lineTo(x, y);
            g.stroke({ color: col, width: w, alpha: al, cap: 'round', join: 'round' });
          }
        }
        g.alpha = Math.min(1, (1 - t / life) * 1.6);
        return t < life;
      },
    });
  }

  /** EMIT-POINTS: where an ultimate's line to those it touches leaves its caster (`ULT_EMIT`, else its shot's or cast's point); its
   *  feet where it has none, as before. */
  private ultFrom(s: UnitSprite): [number, number] {
    return s.ultPoint() ?? s.emitPoint() ?? [s.x, s.y];
  }

  /** EMIT-POINTS: where an effect that leaves `s` starts: its measured point (`UnitView.emitPoint`), else `lift` of its height above
   *  its feet, as before. */
  private emitOf(s: UnitSprite, lift: number): [number, number] {
    return s.emitPoint() ?? [s.x, s.y - s.tall * lift];
  }

  /** SHOTS: a rendered strand laid from (x0, y0) to (x1, y1) for `life` ms (`strandLay`: turned to the line, stretched along it,
   *  more than one length end to end where it is long), its frames running and the whole fading at the end. False when its clip
   *  is not held. */
  private bfxStrand(key: string, x0: number, y0: number, x1: number, y1: number, life: number): boolean {
    const c = bfxClip(key);
    const frames = bfxFrames(key);
    if (!c || !frames.length) return false;
    const lay = strandLay(x0, y0, x1, y1, c.w * BFX_SCALE);
    const view = new Container();
    const parts = lay.at.map((p, i) => {
      const sp = new Sprite(frames[0]);
      sp.anchor.set(c.ax / c.w, c.ay / c.h);
      sp.position.set(p.x, p.y);
      sp.rotation = lay.turn;
      // (every other length is turned over, so two lengths side by side never show the same shape)
      sp.scale.set(BFX_SCALE * lay.stretch, BFX_SCALE * (i % 2 ? -1 : 1));
      view.addChild(sp);
      return sp;
    });
    this.root.addChild(view);
    let t = 0;
    this.items.push({
      view,
      step: (dt) => {
        t += dt;
        const f = this.reduced ? c.hold : Math.floor(t / (c.ms / c.n));
        parts.forEach((sp, i) => (sp.texture = frames[(f + i * 2) % frames.length]));
        view.alpha = Math.min(1, (1 - t / life) * 1.6);
        return t < life;
      },
    });
    return true;
  }

  /** A shot leaves its shooter and flies to the target along its arc, turned to its heading: an arrow or a bone, a glowing
   *  orb of the shooter's element (with a trail of its own), or a bullet's tracer. It leaves in a muzzle flash, and the
   *  shooter kicks back a little. Where it lands is the `hit` event's: the element's burst. */
  private shot(byId: number, toId: number, kind: Shot, ms: number): void {
    const by = this.sprites.get(byId);
    const to = this.sprites.get(toId);
    if (!by || !to) return;
    const m: Missile = missileOf(kind, defOf(by.unit).name);
    // (EMIT-POINTS: from the muzzle, the bow hand, the staff's head on the shooter's own picture; a share of its height where it has none)
    const [x0, y0] = this.emitOf(by, 0.55);
    const real = !!by.emitPoint();
    const x1 = to.x;
    const y1 = to.y - to.tall * 0.45;
    const aim = Math.atan2(y1 - y0, x1 - x0);
    // (a gun's flash is its rendered clip, thrown along the shot; the painted flash where it is not held, and for an orb's leaving)
    const flash = m.look === 'tracer' ? bfxClip(GUN.muzzle) : undefined;
    const flashes = flash ? bfxFrames(GUN.muzzle) : [];
    if (m.muzzle && flash && flashes.length) {
      const k = BFX_SCALE * GUN.muzzleSize;
      // (from a measured muzzle the flash begins at it; from the body's middle it was set a little ahead)
      const out = (real ? 0 : 8) + (flash.w / 2 - flash.ax) * k;
      this.particles.spawn({ frames: this.reduced ? [flashes[flash.hold]] : flashes, x: x0 + Math.cos(aim) * out, y: y0 + Math.sin(aim) * out, scale: k, rotation: aim, frameMs: flash.ms / flashes.length, life: flash.ms, prio: true, solid: true, bare: true });
    } else if (m.muzzle) {
      play(this.particles, packKey(m.el, 'hit'), x0 + Math.cos(aim) * 8, y0 + Math.sin(aim) * 4, { scale: m.look === 'tracer' ? 1.3 : 0.9, frameMs: 40 });
      if (m.look === 'tracer')
        for (let i = 0; i < bits(3, this.particles.density); i++) this.particles.spawn({ frames: VFX.puffWhite, x: x0 + Math.cos(aim) * 10, y: y0 + Math.sin(aim) * 5, scale: 0.4, life: 420, vx: Math.cos(aim) * 0.03 + jitter(0.01), vy: -0.02, grow: 0.0008, alpha: 0.8 });
    }
    by.nudge(-Math.cos(aim) * 2, -Math.sin(aim));
    // (an orb is the rendered one of its element and a bullet its rendered tracer, each with its tail in the clip, where the clip
    // is held; else the painted orb and its puffs, and the bullet's streak drawn by hand)
    const rkey = shotClip(m.look, m.el);
    const rc = rkey ? bfxClip(rkey) : undefined;
    const rf = rkey ? bfxFrames(rkey) : [];
    // (BATTLE-FX: the trial's arrow, ball of fire or dart of lightning, its tail in the clip)
    const own = this.trial.on ? trialMissile(m) : undefined;
    const tf = own ? this.trial.frames(own) : [];
    if (own && tf.length) return this.trialShot(own, tf, to, x0, y0, m, ms);
    const made = rc && rf.length ? rc : undefined;
    const orb = m.look === 'orb' && !made ? PACK[packKey(m.el, 'orb')] : undefined;
    const sp = new Sprite(made ? rf[0] : m.look === 'arrow' ? arrow : m.look === 'bone' ? bone : orb?.[0]);
    if (made) sp.anchor.set(made.ax / made.w, made.ay / made.h);
    else sp.anchor.set(0.5);
    sp.scale.set(made ? BFX_SCALE * (m.look === 'tracer' ? GUN.tracerSize : SHOT_ORB_SIZE) * m.scale : m.scale);
    if (orb) sp.blendMode = 'normal';
    const g = m.look === 'tracer' && !made ? new Graphics() : undefined;
    if (g) g.blendMode = 'add';
    const view: Container = g ?? sp;
    this.root.addChild(view);
    const place = (f: number) => {
      const x1 = to.x;
      const y1 = to.y - to.tall * 0.45;
      const arc = m.arc.min + Math.hypot(x1 - x0, y1 - y0) * m.arc.share;
      return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f - Math.sin(Math.PI * f) * arc] as const;
    };
    const trail = m.look === 'arrow' ? VFX.sparkleWhite : PACK[packKey(m.el, m.el === 'fire' || m.el === 'ice' || m.el === 'poison' ? 'puff' : m.el === 'dark' ? 'smoke' : 'sparkle')];
    let t = 0;
    let trailAt = 0;
    this.items.push({
      view,
      step: (dt) => {
        t += dt;
        const f = Math.min(1, t / ms);
        const [x, y] = place(f);
        const [nx, ny] = place(Math.min(1, f + 0.05));
        const heading = Math.atan2(ny - y, nx - x);
        if (g) {
          // a bullet: a bright streak behind a white head
          g.clear();
          g.moveTo(x - Math.cos(heading) * 16, y - Math.sin(heading) * 16).lineTo(x, y).stroke({ color: 0xffd27a, width: 2, alpha: 0.9, cap: 'round' });
          g.circle(x, y, 1.6).fill(0xffffff);
        } else {
          sp.position.set(x, y);
          if (made) {
            sp.texture = rf[this.reduced ? made.hold : Math.floor(t / (made.ms / made.n)) % rf.length];
            sp.rotation = heading;
            // (EMIT-POINTS: its tail is no longer than the way it has come, so it does not trail back through the shooter as it leaves)
            sp.scale.x = sp.scale.y * tailShare(Math.hypot(x - x0, y - y0), made.ax * sp.scale.y);
          } else if (orb) {
            sp.texture = orb[Math.floor(t / 70) % orb.length];
            paintSprite(sp, ms * 0.4, ms, m.scale, heading, 1, true, this.calm());
            if (m.spin && !this.calm()) sp.rotation += t * 0.004;
          } else sp.rotation = m.spin ? t * 0.02 : heading;
        }
        // a trail behind it: puffs of its element, a faint glint behind an arrow
        if (!made && t - trailAt >= m.trailMs && trail?.length && this.particles.rate(1)) {
          trailAt = t;
          this.particles.spawn({ frames: trail, x: x + jitter(3), y: y + jitter(3), scale: orb ? 0.5 : 0.3, life: orb ? 320 : 220, vy: -0.015, alpha: orb ? 0.85 : 0.6, add: true });
        }
        return f < 1;
      },
    });
  }

  /** A spear's thrust: the shaft runs out two thirds of the way to the foe and snaps back. */
  private thrust(by: UnitSprite, to: UnitSprite): void {
    // (EMIT-POINTS: the shaft runs out from the weapon's own height, not the body's middle)
    const reach = by.reachPoint();
    const [x0, y0, x1, y1] = [by.x, reach ? reach[1] : by.y - by.tall * 0.5, to.x, to.y - to.tall * 0.5];
    const sp = new Sprite(arrow);
    sp.anchor.set(0.5);
    sp.scale.set(1.1);
    sp.tint = 0xe8d8b8;
    sp.rotation = Math.atan2(y1 - y0, x1 - x0);
    this.root.addChild(sp);
    let t = 0;
    this.items.push({
      view: sp,
      step: (dt) => {
        t += dt;
        const f = t < 110 ? t / 110 : 1 - (t - 110) / 110;
        const k = 0.2 + 0.65 * Math.max(0, f);
        sp.position.set(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k);
        return t < 220;
      },
    });
  }
}

/** A blink that strikes (a teleport slash's hop, or any blink behind a foe and a blow): the foe struck and which hop of the caster's
 *  this is in the tick (for the page to stagger them, `SLASH_HOP_MS`). */
interface Slash {
  struck: number;
  hop: number;
}

/** The blinks in a tick's events that strike: each followed, before the caster's next blink, by its skill blow on a foe. */
function slashesOf(events: readonly BattleEvent[]): Map<BattleEvent, Slash> {
  const out = new Map<BattleEvent, Slash>();
  const hops = new Map<number, number>();
  events.forEach((e, i) => {
    if (e.kind !== 'blink') return;
    const hop = hops.get(e.by) ?? 0;
    hops.set(e.by, hop + 1);
    for (let j = i + 1; j < events.length; j++) {
      const n = events[j];
      if (n.kind === 'blink' && n.by === e.by) break;
      if (n.kind === 'hit' && n.by === e.by && n.to !== e.by && n.src === 'skill') {
        out.set(e, { struck: n.to, hop });
        break;
      }
    }
  });
  return out;
}
