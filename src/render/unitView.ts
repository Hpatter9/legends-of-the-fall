// The fighters drawn: an animated sprite from the unit's sheet, mirrored to face the way it's going, a shadow under it
// and a health bar over its head. A step is drawn as a glide between the two tiles with a hop (higher for a climb).

import { AIM_HOW_COLOUR, AIM_HOW_SHAPE, type AimHow } from '../spellAimRules';
import { flairFrame, type FlairPose } from '../mergeFlairRules';
import { markFrame, perkMark, perkTint, type PerkMark } from './perkLookRules';
import { ColorMatrixFilter, Container, Graphics, Rectangle, Sprite, Text, Texture } from 'pixi.js';
import crownMarkUrl from '../art/fx/marks/crown.png';
import wantedMarkUrl from '../art/fx/marks/wanted.png';
import { tileAt, type Board } from '../sim/board';
import { defOf, type Unit } from '../sim/battle';
import { formOf, UNITS } from '../sim/units';
import { REVIVE_MS } from '../sim/lives';
import { RANK_BADGE } from '../expansionArt';
import { AwakenAura } from './awakenAura';
import { auraOf, gradeParts, guardParts, levelParts, markParts, STATUS_NEST, statusParts, type StatusAura } from './auraStyles';
import { awakenedSheet, battleSheet, combatAuraStep } from './awakenLook';
import { summonLook, summonMark, summonSheet } from './summonArt';
import { attackTexture, facesRightOf, framesOf, figureOf, hasSheet, type Anim } from './sheets';

/** The scale a borrowed sheet is drawn at: that of a kind whose own sheet (or form) it is, else the fighter's own. */
const lookScales = new Map<string, number>();
function lookScale(sheet: string, own: number): number {
  if (!lookScales.has(sheet)) {
    const def = Object.values(UNITS).find((d) => d.sheet === sheet || d.forms?.includes(sheet));
    lookScales.set(sheet, def?.scale ?? own);
  }
  return lookScales.get(sheet)!;
}
import { CHARGE_MAX, hasSkill, kitOf, ultimateOf } from '../sim/abilities';
import { poolOf } from '../sim/heroKits';
import { RENEW_AT, timerOf } from '../sim/carry';
import { at, depth, facesRight, facesAway, HH } from './iso';
import { heroLook, rearView, formScale } from './heroFacing';
import { breathes, emitOffset, emitWorld, reachOffset, ultEmitOffset } from './emitRules';
import { VFX } from './vfxArt';
import { paintSprite } from './cinematicArt';
import { FALL_MS, FLASH_MS, fallPose, flashAt, HOP_MS, hop, SQUASH_MS, squash, type Fell } from './feelRules';
import { deathKind, maxStatuses, statusesOf } from './fxRules';
import { saverOn } from '../settings';
import { badgeOf } from '../sim/levels';
import { AURA_COLOURS, auraHalo, auraRings } from './levelLook';
import { attackMotion } from './motionRules';
import { idleFrame } from './enemyMotion';
import { breath, idleFrameAt, steadyFrames } from './calmIdleRules';
import { eyesOf } from './statusStyles';
import { AilmentFx, ailmentTint } from './ailmentLayer';
import { gearTexture } from './gearTex';
import { sweepSprite, sweepTexture } from './sweepTextures';

/** The sheet rows beyond `Anim`: the skills' casts (a sheet without one plays its plain attack). */
type Row = Anim | 'attack2' | 'defend';
const rowFrames = framesOf as (sheet: string, row: Row) => Texture[];
const hasRow = (sheet: string, row: Row) => rowFrames(sheet, row) !== framesOf(sheet, 'idle');

const BAR_W = 30;
/** How long a hurt flinch shows. */
const HURT_MS = 240;
/** The fallen fade out over this long, after lying still a while. */
const FADE_FROM = 1600;
const FADE_MS = 900;
/** A grade 3 hero is drawn this much bigger, and a grade 4 (rank 4, the top since MERGE-TWO) bigger again. */
const GRADE3_SIZE = 1.08;
const GRADE4_SIZE = 1.14;
/** Rank 4's colours: a violet halo and rim, and violet sparks (grade 3's are gold). */
const GRADE4_HALO = 0xb06aff;
const GRADE4_RIM = 0xd49aff;
/** The ultimate's meter under the skill's: violet while it fills, gold when ready. */
const ULT_FILL = 0xb06aff;
const ULT_READY = 0xffd24a;
/** How long the evolve burst lasts (ms). */
const BURST_MS = 800;
/** How long a fallen hero takes to get up when a life raises it (its dead row played backwards, FIGHT-FIXES). */
export const RISE_MS = 720;

/** The colour grade of a hero above the first: richer tones; grade 3 lifts red and green together and trims blue, so
 *  highlights go warm gold without turning grey armour pink. Built once per sprite. */
function gradeFilter(grade: number): ColorMatrixFilter {
  const f = new ColorMatrixFilter();
  f.saturate(grade > 2 ? 0.2 : 0.4, false);
  if (grade > 2) {
    const m = f.matrix;
    for (const r of [0, 1, 2]) {
      m[r] *= 1.07;
      m[5 + r] *= 1.07;
      m[10 + r] *= 0.84;
    }
    m[4] += 0.03;
    m[9] += 0.025;
  }
  return f;
}

/** EASY-MERGE: the gold of the outline round a merge target (the bench's merge gold). */
const MERGE_RIM = 0xffcf4a;
/** SPELL-AIM: how long a cast's flash on a fighter lasts (ms). */
export const AIM_FLASH_MS = 650;

/** A flat-colour filter for the rim copies of the sprite. */
function flatFilter(color: number): ColorMatrixFilter {
  const f = new ColorMatrixFilter();
  // prettier-ignore
  f.matrix = [0, 0, 0, 0, ((color >> 16) & 255) / 255, 0, 0, 0, 0, ((color >> 8) & 255) / 255, 0, 0, 0, 0, (color & 255) / 255, 0, 0, 0, 1, 0];
  return f;
}

/** BATTLE-SENSE: a body lit up is its own shape in one flat colour laid over it, a filter for each, so only so many are lit so at once; the
 *  rest of a crowd have their picture added over themselves, which costs nothing and shows less. */
const LIT_MOST = 4;
let litNow = 0;
const LIT = new Map<number, ColorMatrixFilter>();
const litFilter = (tint: number): ColorMatrixFilter => LIT.get(tint) ?? LIT.set(tint, flatFilter(tint)).get(tint)!;

/** The Nemesis War (`sim/nemesis.ts`): each rank's colour, for its name plate and the rim round its body (a steady tint, never a pulse). */
export const NEM_COLOURS: Readonly<Record<string, number>> = { lieutenant: 0xc0443a, captain: 0x9a55d0, warchief: 0xe0a830 };
/** A nemesis's body: a little darker and redder than its kind, so it stands out from its escorts without a sheet of its own. */
function nemFilter(): ColorMatrixFilter {
  const f = new ColorMatrixFilter();
  f.saturate(0.15, false);
  const m = f.matrix;
  m[0] *= 1.08;
  m[6] *= 0.9;
  m[12] *= 0.92;
  return f;
}

/** A colour between two (k from 0 to 1). */
function mixTint(a: number, b: number, k: number): number {
  const ch = (shift: number) => Math.round(((a >> shift) & 255) * (1 - k) + ((b >> shift) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** PIXELLAB-ART: the painted marks over a crowned hero and a Wanted foe, each two 64 px frames side by side, loaded once. */
const MARK_URLS: Record<PerkMark, string> = { crown: crownMarkUrl, wanted: wantedMarkUrl };
const markTextures = new Map<PerkMark, Texture[] | null>();
function markTexturesOf(m: PerkMark): Texture[] | undefined {
  if (!markTextures.has(m)) {
    markTextures.set(m, null);
    const img = new Image();
    img.onload = () => {
      const base = Texture.from(img);
      const w = img.width / 2;
      markTextures.set(m, [0, 1].map((i) => new Texture({ source: base.source, frame: new Rectangle(i * w, 0, w, img.height) })));
    };
    img.src = MARK_URLS[m];
  }
  return markTextures.get(m) ?? undefined;
}

/** The dead on the Old Road (DUCHESS-EIDOLON): one cold grey over them all. */
const ASHEN = 0x93a39c;

/** Reduced motion, asked of the browser once for every fighter (WAVE-START: each asked for itself as it was made). */
const REDUCED = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

export class UnitSprite {
  readonly root = new Container();
  private body = new Sprite();
  private shadow = new Graphics();
  private bar = new Graphics();
  /** SUMMON-TIMERS: a small ring by the health bar of a summon or a shifted hero, emptying as its timer runs out (`timerOf`, carry.ts). */
  private clock = new Graphics();
  private clockKey = '';
  /** The shield's ring round a raised guard, the status icon over the head, and the light pillar of an evolve. */
  /** AURAS-BLENDER: a raised guard's light (`guardParts`): hoops at the feet and a shell behind the body, shown while the guard is up. */
  private guardAura = new AwakenAura(guardParts());
  private badge = new Sprite();
  private pillar = new Sprite();
  /** AURA-REFRESH: the status auras on it (`drawStatuses`), behind the body; each made the first time its status shows, then kept. */
  private statusLayer = new Container();
  private statusAuras = new Map<string, AwakenAura>();
  private stars = new Graphics();
  /** The Nemesis War: a nemesis's name plate over its health bar (its rank's colour, its name, its scars, a skull while its Dread hero is on the field). */
  private plate: Container | null = null;
  private plateSkull: Sprite | null = null;
  /** Its ailments' look: body parts behind and in front of it, and the chips over its head (STATUS-FX). */
  private ail = new AilmentFx();
  /** A knock from a blow, in px (it eases back to nothing). */
  private kx = 0;
  private ky = 0;
  private flash = 0;
  /** Four flat-coloured copies of the body, a pixel out each way: a rim behind the sprite. */
  private rim = new Container();
  private sparks = new Graphics();
  /** EASY-MERGE: eight gold copies of the body, a little further out than the rim: lit round a match while a hero is held over the board. */
  private mergeRim = new Container();
  /** EASY-MERGE: how this fighter is lit as a merge target while a hero is held (the page sets it): 0 not, 1 a match, 2 the one the held
   *  hero would merge into if let go now. Looks only. */
  mergeLit: 0 | 1 | 2 = 0;
  /** HERO-LIVE-STATS: this hero is the one the stats panel shows (the page sets it): a gold ring under its feet, turning slowly. Looks only. */
  picked = false;
  /** HERO-LIFT (`heroLiftRules.ts`): lifted out of the board to be inspected (the page sets it, and lifts the root itself): no ring,
   *  chevron or bar over it then, only the hero, its aura, its runes and its glow. Looks only. */
  lifted = false;
  /** BOSS-ENTRANCE: a boss's entrance is on (the page sets it): no health bar over anyone, a scene and not yet a fight. Looks only. */
  cine = false;
  private pickRing = new Graphics();
  /** ULT-BAR: this hero's ultimate is full (the page sets it): a gold glow at its feet, matching its row's lit gauge. Looks only. */
  ultFull = false;
  private ultGlow = new Graphics();
  /** SPELL-AIM (`spellAimRules.ts`): a king's spell being aimed would strike this fighter (the page sets it as the finger moves): a ring at
   *  its feet and a touch of tint, red for a foe it harms, green for a hero it heals, gold for one it bolsters. Looks only. */
  aim: AimHow | null = null;
  private aimRing = new Graphics();
  private aimDrawn: AimHow | null = null;
  /** SPELL-AIM: the coloured edge round the body (copies of its frame, tinted and added behind it, a little out each way: no filter) and the
   *  chevron bobbing over its head, so a foe half hidden behind another still reads. */
  private aimRim = new Container();
  private aimMark = new Graphics();
  private aimMarkDrawn: AimHow | null = null;
  /** SPELL-AIM: the spell has landed on it: the ring flares and fades, the tint with it (`flashAim`). */
  private aimFlash: { how: AimHow; at: number } | null = null;
  /** HERO-LIVE-STATS: a gold chevron over the picked hero's bar: the ring under its feet is hidden when foes stand in front of it. */
  private pickMark = new Container();
  /** (ART-SWEEP: the old gold chevron, drawn until the owner's painted one has loaded) */
  private pickShape = new Graphics();
  private pickPainted = false;
  /** PIXELLAB-ART: the crown or bounty mark over the head (`perkMark`). */
  private perkMark = new Sprite();
  /** An awakened hero's class aura (null for the rest). */
  private awakenAura: AwakenAura | null;
  /** The plain strips round it (a level's rings, a summon's ring, a higher grade's glow), or none. */
  private plainAura: AwakenAura | null = null;
  private burstAt = -1;
  /** When a life raised this fighter (Date.now ms; -1 when it is not getting up), and how it fell (for its tint going back). */
  private riseAt = -1;
  private readonly grade: number;
  private sheet: string;
  /** Its own sheet, and the scale it is drawn at, when no kit lends it another look (`Unit.look`: a form, a guise, a wraith's shape). */
  private readonly ownSheet: string;
  private readonly ownScale: number;
  /** How solid its body is drawn (a summon's spirit or mirage is a little see-through). */
  private readonly solid: number;
  private scaleNow = 1;
  private sizeNow = 1;
  /** What its root is scaled to when it stands still, and when and how big (0.25 steps) its promotion's pop began. */
  private baseSize = 1;
  private popAt = -1;
  private popBy = 0;
  private reduced = REDUCED;
  /** Where it was last drawn (world pixels): for effects to aim at. */
  x = 0;
  y = 0;
  /** How tall it's drawn. */
  tall = 40;
  /** ULT-SHOW (`ultShow.ts`): a pose the page stages over what the sim says while an ultimate's showcase plays (world px, its depth, how
   *  solid, a row and how far through it, the way it faces on the screen); null: drawn as the sim says. */
  stage: { x: number; y: number; z: number; alpha: number; row: Row; p: number; face: 1 | -1; art?: Texture } | null = null;
  /** MERGE-FLAIR: the reaction a merge plays on this hero now (its pose, when it began by `Date.now()`, how long), or none. */
  flair: { pose: FlairPose; at: number; ms: number } | null = null;
  /** TEN-LIVES (`sim/lives.ts`): how long until a life raises this fallen hero, in ms of the fight's time (null: none will); the page
   *  sets it each frame, and a countdown is drawn over where it lies. */
  reviveIn: number | null = null;
  private lifeRing = new Graphics();
  private lifeText: Text | null = null;
  private lifeKey = '';
  /** DUEL-SHOW (`duelShow.ts`): a bystander watching a duel from outside the ring: no health bar over it, it takes no part. */
  bystander = false;
  /** EIDOLON-EPIC: thrown up into the air by an Eidolon's blow (Gorm's pillars), px over its own ground; the page's call sets it (looks only). */
  toss = 0;
  /** EIDOLON-RESTAGE: how the blow after a call's film poses it (its own px, radians): thrown along the ground and up, turned; one
   *  felled falls on the scene's own clock (`fall`), the fight's being held. `hid`: a
   *  copy of its body stands over the fire in its place. Looks only; null: as it stands. */
  thrown: { x: number; lift: number; rot: number; fall: number; hid: boolean } | null = null;
  /** How far the scene's clock had carried its fall as it let go (ms): it lies on from there. */
  private fell = 0;

  constructor(public unit: Unit, private readonly equipmentStep = unit.awaken ?? 0) {
    const def = defOf(unit);
    this.grade = unit.side === 'hero' ? (unit.grade ?? 1) : 1;
    const awake = unit.side === 'hero' ? this.equipmentStep : 0;
    // (a summon wears its own sheet, at its own scale: summonArt.ts)
    const summon = unit.side === 'hero' ? summonLook(unit.def) : undefined;
    this.sheet = summon ? summonSheet(unit.def, this.grade)! : unit.side === 'hero' ? battleSheet(unit.def, awake, this.grade) : formOf(def, this.grade);
    this.ownScale = summon?.scale ?? def.scale;
    this.solid = summon?.alpha ?? 1;
    // (a summon wears no class aura: its caller's ring under it says whose it is)
    const auraStep = unit.side === 'hero' && !summon ? combatAuraStep(this.grade) : 0;
    this.awakenAura = auraStep ? new AwakenAura(unit.def, auraStep, saverOn()) : null;
    const size = (unit.size ?? 1) * (this.grade > 3 ? GRADE4_SIZE : this.grade > 2 ? GRADE3_SIZE : 1);
    this.tall = figureOf(this.sheet) * this.ownScale * size;
    this.ownSheet = this.sheet;
    this.scaleNow = this.ownScale;
    this.sizeNow = size;
    this.root.scale.set(size);
    this.baseSize = size;
    if (this.grade > 1) {
      // a rim of the body's own shape (the glow behind it is its aura's: `AwakenAura`, or `gradeParts` for a summon)
      const col = this.grade > 3 ? GRADE4_HALO : auraOf(unit.def).colour;
      for (const [dx, dy] of [[-1.6, 0], [1.6, 0], [0, -1.6], [0, 1.6]]) {
        const r = new Sprite();
        r.anchor.set(0.5, 1);
        r.position.set(dx, dy);
        this.rim.addChild(r);
      }
      this.rim.filters = [flatFilter(this.grade > 3 ? GRADE4_RIM : col)];
      const tone = this.grade > 1 ? [gradeFilter(this.grade)] : [];
      if (tone.length) this.body.filters = tone;
    }
    this.shadow.ellipse(0, 0, 13, 5).fill({ color: 0x000000, alpha: 0.32 });
    // (AURAS-BLENDER: what was drawn in code round a fighter is rendered now, from the aura atlas's plain strips, each in its colour:
    // the ring under a summon that says whose it is, the rings (and from the Gold badge a faint glow) a hero past a deep milestone
    // stands in, and the glow and rising motes of a summon of a higher combat grade. All of it under the feet or behind the body:
    // the stars a higher grade rose in were in front of it. Reduced motion holds each on one frame)
    const markColour = summon ? summonMark(unit.def) : undefined;
    const tier = unit.side === 'hero' ? badgeOf(unit.level ?? 1) : 0;
    const plainParts = [
      ...(markColour !== undefined ? markParts(markColour) : []),
      ...levelParts(auraRings(tier), auraHalo(tier), AURA_COLOURS[tier] ?? 0),
      ...(this.awakenAura ? [] : gradeParts(this.grade, this.grade > 3 ? GRADE4_HALO : auraOf(unit.def).colour, saverOn())),
    ];
    this.plainAura = plainParts.length ? new AwakenAura(plainParts) : null;
    this.body.anchor.set(0.5, 1);
    this.guardAura.back.visible = false;
    this.badge.anchor.set(0.5);
    this.badge.visible = false;
    this.pillar.anchor.set(0.5, 1);
    this.pillar.visible = false;
    this.pillar.blendMode = 'add';
    if (unit.nem) this.dressNemesis(unit.nem.rank, unit.nem.name, unit.nem.scars ?? 0, unit.nem.trophies ?? []);
    for (let i = 0; i < 8; i++) {
      const r = new Sprite();
      r.anchor.set(0.5, 1);
      this.mergeRim.addChild(r);
    }
    this.mergeRim.filters = [flatFilter(MERGE_RIM)];
    this.mergeRim.visible = false;
    this.drawPickRing();
    this.drawUltGlow();
    this.aimRing.visible = false;
    for (let i = 0; i < 8; i++) {
      const r = new Sprite();
      r.anchor.set(0.5, 1);
      r.blendMode = 'add';
      this.aimRim.addChild(r);
    }
    this.aimRim.visible = false;
    this.aimMark.visible = false;
    this.root.addChild(this.shadow, this.aimRing, this.ultGlow, this.pickRing, ...(this.plainAura ? [this.plainAura.back] : []), ...(this.awakenAura ? [this.awakenAura.back] : []), this.pillar, this.guardAura.back, this.statusLayer, this.ail.back, this.mergeRim, this.aimRim, this.rim, this.body, ...(this.awakenAura ? [this.awakenAura.front] : []), this.sparks, this.stars, this.bar, this.clock, this.badge, this.ail.front, ...(this.plate ? [this.plate] : []), this.perkMark, this.pickMark, this.aimMark);
  }

  /** A nemesis's look (`sim/nemesis.ts`): its rank's rim round the body, a darker tone, and its name plate. Drawn once; nothing in it moves. */
  private dressNemesis(rank: string, name: string, scars: number, trophies: readonly { base: string; rarity: number }[]): void {
    const col = NEM_COLOURS[rank] ?? NEM_COLOURS.lieutenant;
    if (!this.rim.children.length)
      for (const [dx, dy] of [[-1.4, 0], [1.4, 0], [0, -1.4], [0, 1.4]]) {
        const r = new Sprite();
        r.anchor.set(0.5, 1);
        r.position.set(dx, dy);
        this.rim.addChild(r);
      }
    this.rim.filters = [flatFilter(col)];
    this.body.filters = [...(this.body.filters ?? []), nemFilter()];
    const plate = new Container();
    const words = new Text({ text: name, style: { fontFamily: "'Alegreya Sans', 'Trebuchet MS', sans-serif", fontWeight: 'bold', fontSize: 8, fill: 0xfbe9d0, stroke: { color: 0x1a1008, width: 2 } }, resolution: 3 });
    words.anchor.set(0.5, 1);
    // (ART-SWEEP: its scars are the owner's painted claw slashes after its name, up to three, and the Dread skull the painted skull)
    const scarN = Math.min(3, Math.max(0, scars));
    const scarW = scarN ? scarN * 7 + 2 : 0;
    const skull = sweepSprite('skull', 10);
    skull.anchor.set(0, 1);
    skull.visible = false;
    const w = words.width + 8 + scarW;
    words.x = -scarW / 2;
    const back = new Graphics();
    back.roundRect(-w / 2, -words.height - 1, w, words.height + 2, 2).fill({ color: 0x1a1008, alpha: 0.78 }).stroke({ color: col, width: 1, alpha: 0.95 });
    skull.position.set(w / 2 + 1, 1);
    plate.addChild(back, words, skull);
    for (let i = 0; i < scarN; i++) {
      const sc = sweepSprite('scar', 8);
      sc.anchor.set(0, 1);
      sc.position.set(words.x + words.width / 2 + 1 + i * 7, 0);
      plate.addChild(sc);
    }
    // (the rank's commissioned badge above the plate, once its picture has loaded)
    const badgeUrl = RANK_BADGE[rank];
    if (badgeUrl) {
      const badge = new Sprite();
      badge.anchor.set(0.5, 1);
      badge.position.set(0, -words.height - 2);
      plate.addChild(badge);
      const img = new Image();
      img.onload = () => {
        // (the plate may be gone by the time the picture loads, a boss slain or the fight left: then there is nothing to dress)
        if (badge.destroyed || !badge.parent) return;
        badge.texture = Texture.from(img);
        badge.height = 15;
        badge.scale.x = badge.scale.y;
      };
      img.src = badgeUrl;
    }
    // (phase 3: the trophies it carries, each drawn small with the piece's own gear icon, left of the plate; added once the atlas is in)
    this.plateTrophies = trophies.length ? { list: trophies, x: -w / 2 - 1, size: words.height + 2 } : null;
    this.hangTrophies();
    plate.position.set(0, -this.tall - 11);
    plate.scale.set(1 / this.baseSize);
    this.plate = plate;
    this.plateSkull = skull;
  }

  /** A nemesis's trophies still to be hung by its plate (the gear atlas loads by URL). */
  private plateTrophies: { list: readonly { base: string; rarity: number }[]; x: number; size: number } | null = null;
  private hangTrophies(): void {
    const t = this.plateTrophies;
    if (!t || !this.plate) return;
    const tex = t.list.map((x) => gearTexture(x.base, x.rarity));
    if (tex.some((x) => !x)) return;
    tex.forEach((x, i) => {
      const ic = new Sprite(x!);
      ic.anchor.set(1, 1);
      ic.width = ic.height = t.size;
      ic.position.set(t.x - i * (t.size + 1), 1);
      this.plate!.addChild(ic);
    });
    this.plateTrophies = null;
  }

  /** EIDOLON-SMOOTH: the sheet this fighter is drawn from as itself (the page keeps it, and its view from behind, ready for the fight). */
  get own(): string {
    return this.ownSheet;
  }

  /** Whether the hero this nemesis dreads is on the field (the plate's skull shows it). */
  setDread(on: boolean): void {
    if (this.plateSkull) this.plateSkull.visible = on;
  }

  /** Draw it at the time `t` of the fight (ms), on the board. */
  update(b: Board, t: number, fighting: boolean, victory = false, victoryMs = 0): void {
    const u = this.unit;
    if (this.thrown) this.fell = this.thrown.fall;
    if (!u.alive) t += this.fell;
    else if (!this.thrown) this.fell = 0;
    if (this.plateTrophies) this.hangTrophies();
    const def = defOf(u);
    // (a kit lends it another look for a while: a werewolf's form, a treant, a foe's guise, a wraith's shape; drawn at that shape's own scale)
    // (a summon keeps its own look: the wraith is a spirit, not the foe it was)
    const borrowed = u.look && !(u.side === 'hero' && summonLook(u.def)) ? awakenedSheet(heroLook(u.def, u.look), u.side === 'hero' ? this.equipmentStep : 0) : undefined;
    const base = borrowed && hasSheet(borrowed) ? borrowed : this.ownSheet;
    const facing = facesAway(u.facing) ? rearView(base) : base;
    const want = hasSheet(facing) ? facing : base;
    if (want !== this.sheet) {
      this.sheet = want;
      this.scaleNow = base === this.ownSheet ? this.ownScale : formScale(base) ?? lookScale(base, def.scale);
      this.tall = figureOf(want) * this.scaleNow * this.sizeNow;
    }
    const tile = tileAt(b, u.u, u.v)!;
    let [x, y] = at(u.u, u.v, tile.h);
    let z = depth(u.u, u.v) + 5;
    let anim: Anim = 'idle';
    let row: Row | undefined;
    let attackProgress: number | undefined;
    // (CALM-IDLES: a hero's idle at the cast's one tempo, a restless one on its steady frames; the foes keep their own clock)
    let attackMs = 650;
    let frame = u.side === 'hero'
      ? idleFrameAt(this.sheet, framesOf(this.sheet, 'idle').length, t, u.id, !!this.reduced?.matches)
      : idleFrame(this.sheet, t, u.id, !!this.reduced?.matches);
    const step = u.step;
    let arcLift = 0;
    if (fighting && u.alive && step && t < step.at + step.ms) {
      const f = Math.max(0, (t - step.at) / step.ms);
      const [fx, fy] = at(step.u, step.v, step.h);
      const heightChange = Math.abs(tile.h - step.h);
      // (a launch or a leap, RPG-SPELLS: the step carries its arc's peak in levels, and the fighter flies over it)
      const hop = Math.sin(Math.PI * f) * (step.arc ? step.arc * HH * 2 : heightChange ? 5 + heightChange * HH * 0.6 : 1.5);
      x = fx + (x - fx) * f;
      y = fy + (y - fy) * f - hop;
      if (step.arc) arcLift = hop;
      z = Math.max(depth(step.u, step.v), z - 5) + 5;
      anim = 'walk';
      // One complete alternating stride per tile. A slow fighter walks the same
      // distance with slower footfalls instead of cycling its legs in place.
      const n = framesOf(this.sheet, 'walk').length;
      frame = Math.min(n - 1, Math.floor(f * n));
    }
    const swing = u.swing;
    if (fighting && u.alive && swing && t >= swing.at && t < swing.at + swing.ms) {
      anim = 'attack';
      attackProgress = (t - swing.at) / swing.ms;
      attackMs = swing.ms;
      frame = Math.floor(attackProgress * framesOf(this.sheet, 'attack').length);
    }
    const cast = u.cast;
    let lift = 0;
    const guarded = u.alive && u.guardUntil !== undefined && t < u.guardUntil;
    if (fighting && u.alive && cast && t >= cast.at && t < cast.at + cast.ms) {
      const own = hasRow(this.sheet, cast.anim);
      row = own ? cast.anim : 'attack';
      const p = Math.min(1, (t - cast.at) / cast.ms);
      // (a sheet with no cast row of its own gathers itself on the first frames, rising a little, and strikes the rest as the skill goes off)
      const pose = own ? p : p < 0.7 ? (p / 0.7) * 0.35 : 0.35 + ((p - 0.7) / 0.3) * 0.65;
      attackProgress = row === 'defend' ? undefined : pose;
      attackMs = cast.ms;
      frame = Math.floor(pose * rowFrames(this.sheet, row).length);
      lift = own ? 0 : Math.sin(Math.PI * Math.min(1, p / 0.8)) * 3;
    } else if (guarded && anim === 'idle' && hasRow(this.sheet, 'defend')) {
      // (a raised guard holds the last frame of the defend row)
      row = 'defend';
      frame = 99;
    } else if (u.alive && anim === 'idle' && u.hurtAt !== undefined && t - u.hurtAt < HURT_MS) {
      anim = 'hurt';
      frame = Math.floor((t - u.hurtAt) / 80);
    }
    let rot = 0;
    if (victory && u.alive && u.side === 'hero' && anim === 'idle') {
      const heroName = def.name.toLowerCase();
      if (heroName.includes('knight')) {
        // Knight salutes / plants shield firmly
        if (hasRow(this.sheet, 'defend')) {
          row = 'defend';
          frame = 99;
        } else lift = -2;
      } else if (heroName.includes('peasant')) {
        // Peasant collapses in exhausted relief
        if (hasRow(this.sheet, 'hurt')) {
          row = 'hurt';
          frame = 1;
        }
        lift = -7 + (this.reduced?.matches ? 0 : Math.sin(victoryMs / 250) * 1.5);
      } else if (heroName.includes('wizard')) {
        // Wizard adjusts hat with a confident flourish and slight tilt
        rot = (facesRight(u.facing) ? 1 : -1) * (this.reduced?.matches ? 0.04 : 0.08);
        lift = -1;
      } else if (heroName.includes('samurai') || heroName.includes('commander')) {
        // Samurai sheathes blade with a formal victory bow
        rot = (facesRight(u.facing) ? 1 : -1) * -0.06;
        lift = -3;
      } else if (heroName.includes('archer') || heroName.includes('ranger')) {
        // Archer raises weapon high in triumph
        if (hasRow(this.sheet, 'attack')) {
          row = 'attack';
          attackProgress = undefined;
          frame = 1;
        }
        lift = this.reduced?.matches ? 2 : Math.sin(victoryMs / 200) * 3;
      } else if (heroName.includes('cleric') || heroName.includes('priestess')) {
        // Cleric offers thanksgiving prayer
        lift = -2;
      } else if (heroName.includes('kunoichi')) {
        // Kunoichi shadow stance
        lift = -3;
        rot = (facesRight(u.facing) ? 1 : -1) * 0.05;
      } else {
        // Other heroes strike a lively victory bounce
        lift = this.reduced?.matches ? 2 : Math.max(0, Math.sin((victoryMs + u.id * 120) / 160)) * 5;
      }
    }
    if (!u.alive) {
      anim = 'dead';
      frame = Math.floor((t - (u.diedAt ?? 0)) / 120);
    }
    // (raised by a life: it gets up off the ground where it lay, its dead row backwards, then stands; at once with reduced motion)
    // (MERGE-FLAIR: a merge's reaction, about a second of the hero's own rows and a move of its body: `mergeFlairRules.ts`)
    let flairDx = 0;
    let flairScale = 1;
    let flairAlpha = 1;
    const fl = this.flair;
    if (fl && u.alive) {
      const el = Date.now() - fl.at;
      if (el >= fl.ms) this.flair = null;
      else if (el >= 0) {
        const fr = flairFrame(fl.pose, el / fl.ms, Math.floor(el / 45));
        if (fr.row) {
          // (a sheet with no guard row salutes with its weapon raised: the attack row's second frame)
          const r: Row = fr.row === 'defend' && !hasRow(this.sheet, 'defend') ? 'attack' : fr.row;
          const n = rowFrames(this.sheet, r).length;
          row = r;
          frame = r !== fr.row ? Math.min(1, n - 1) : Math.min(n - 1, Math.floor(fr.at * n));
        }
        lift += fr.lift;
        rot += fr.tilt * (facesRight(u.facing) ? 1 : -1);
        flairDx = fr.dx;
        flairScale = fr.scale;
        flairAlpha = fr.alpha;
      }
    }
    const rising = this.rising();
    if (u.alive && rising < 1) {
      anim = 'dead';
      row = undefined;
      attackProgress = undefined;
      lift = 0;
      rot = 0;
      const n = framesOf(this.sheet, 'dead').length;
      frame = n - 1 - Math.floor(rising * n);
    }
    if (this.toss) lift += this.toss;
    if (this.thrown) {
      lift += this.thrown.lift;
      rot += this.thrown.rot;
    }
    // (BATTLE-SENSE: felled by fire, ice and the rest: some fall standing, their last picture held)
    this.clockT = t;
    if (u.alive) this.felled = null;
    const fallen = this.felled ? fallPose(this.felled.how, Date.now() - this.felled.real, !!this.reduced?.matches) : null;
    if (fallen?.stands) {
      anim = 'hurt';
      frame = 0;
    } else if (fallen && this.felled?.how === 'jolt') frame = Math.floor((Date.now() - this.felled.real - 0.42 * FALL_MS.jolt) / 90);
    const list = rowFrames(this.sheet, row ?? anim);
    const action = row ?? anim;
    if (attackProgress !== undefined && (action === 'attack' || action === 'attack2') && hasRow(this.sheet, action)) {
      this.body.texture = attackTexture(list, attackProgress, !!this.reduced?.matches, attackMs);
    } else {
      this.body.texture = row || anim === 'dead' || anim === 'attack' || anim === 'hurt'
        ? list[Math.min(list.length - 1, Math.max(0, frame))] : list[frame % list.length];
    }
    // a raised guard stands in hoops of pale gold with a shell of that light behind it (rendered: `guardParts`), held still for
    // reduced motion; a status shows as a small icon over the left shoulder
    this.guardAura.back.visible = guarded;
    if (guarded) this.guardAura.update(t, this.tall / this.sizeNow, 1, !!this.reduced?.matches);
    this.drawBadge(u, t);
    // (most sheets face right, the forest and boss ones left; the board's +u runs down to the right, +v down to the left)
    const dx = (facesRight(u.facing) ? 1 : -1) * (facesRightOf(this.sheet) ? 1 : -1);
    this.body.scale.set(this.scaleNow * dx, this.scaleNow);
    // (CALM-IDLES: a calmed hero standing at its idle breathes about its feet, the body's anchor)
    if (u.side === 'hero' && u.alive && anim === 'idle' && !row) {
      const br = breath(this.sheet, t, u.id, !!this.reduced?.matches);
      this.body.scale.x *= br.sx;
      this.body.scale.y *= br.sy;
    }
    this.body.rotation = rot;
    // a flyer hovers: its body bobs above a smaller shadow on the ground
    const bob = def.flies && u.alive ? Math.sin(t / 260) * 2 - 12 : 0;
    this.body.y = bob - lift;
    // Keep the feet planted while the torso draws back, strikes and settles.
    const motion = fighting && u.alive && !(cast && t < cast.at + cast.ms) && swing && t >= swing.at && t < swing.at + swing.ms && !this.reduced?.matches
      ? attackMotion((t - swing.at) / swing.ms) : { offset: 0, stretch: 0 };
    this.body.x = (facesRight(u.facing) ? 1 : -1) * motion.offset;
    this.body.scale.x *= 1 + motion.stretch;
    this.body.scale.y *= 1 - motion.stretch * 0.5;
    if (flairDx || flairScale !== 1) {
      this.body.x += flairDx;
      this.body.scale.x *= flairScale;
      this.body.scale.y *= flairScale;
    }
    const since = u.alive ? this.sinceHit(t) : 1e9;
    if (this.hit && since < SQUASH_MS && !this.reduced?.matches) {
      const sq = squash(since, this.hit.f);
      this.body.scale.x *= sq.x;
      this.body.scale.y *= sq.y;
      this.body.rotation += sq.lean * this.hit.way;
    }
    if (fallen) {
      this.body.scale.x *= fallen.sx;
      this.body.scale.y *= fallen.sy;
      this.body.x += fallen.dx * this.felled!.way;
      this.body.y -= fallen.lift;
      this.body.rotation += fallen.rot * this.felled!.way;
    }
    if (this.thrownUp) {
      const ms = Date.now() - this.thrownUp.real;
      if (ms >= HOP_MS) this.thrownUp = null;
      else this.body.y -= this.thrownUp.high * hop(ms);
    }
    if (this.thrown) this.body.x += this.thrown.x;
    this.body.visible = !this.thrown?.hid;
    if (this.plainAura) {
      this.plainAura.back.visible = u.alive;
      if (u.alive) this.plainAura.update(t, this.tall / this.sizeNow, dx, !!this.reduced?.matches);
    }
    if (this.awakenAura) {
      this.awakenAura.back.visible = this.awakenAura.front.visible = u.alive;
      if (u.alive) this.awakenAura.update(t, this.tall / this.sizeNow, dx, !!this.reduced?.matches);
    }
    this.rim.x = this.body.x;
    this.rim.y = bob - lift;
    this.rim.rotation = rot;
    this.shadow.scale.set(def.flies ? 0.6 : 1);
    this.shadow.alpha = def.flies ? 0.5 : 1;
    // (in a launch's arc the shadow stays on the ground)
    this.shadow.y = arcLift;
    this.pickRing.visible = this.picked && !this.lifted;
    this.pickMark.visible = this.picked && u.alive && !this.lifted;
    // (ULT-BAR: a full ultimate glows gold at the hero's feet, breathing with its row's pulse; steady for reduced motion)
    this.ultGlow.visible = this.ultFull && u.alive;
    if (this.ultGlow.visible) {
      this.ultGlow.y = arcLift;
      this.ultGlow.alpha = this.reduced?.matches ? 0.95 : 0.7 + 0.3 * Math.sin(Date.now() / 210);
      this.ultGlow.scale.set(Math.max(1, (u.size ?? 1) * 0.9) * (def.flies ? 0.8 : 1));
    }
    if (this.picked) {
      this.pickMark.alpha = 1;
      // (ART-SWEEP: the painted gold chevron takes the drawn one's place once it has loaded)
      if (!this.pickPainted) {
        const tex = sweepTexture('pick');
        if (tex) {
          const sp = new Sprite(tex);
          sp.anchor.set(0.5, 0.75);
          sp.width = sp.height = 22;
          this.pickMark.removeChildren();
          this.pickShape.destroy();
          this.pickMark.addChild(sp);
          this.pickPainted = true;
        }
      }
      this.pickMark.y = -this.tall - 16 + bob - lift + (this.reduced?.matches ? 0 : Math.sin(Date.now() / 260) * 1.5);
      // (a slow breath of the ring's light, and a turn of its marks; still for reduced motion)
      const still = !!this.reduced?.matches;
      this.pickRing.alpha = still ? 1 : 0.75 + 0.25 * Math.sin(Date.now() / 300);
      this.pickRing.y = arcLift;
      this.pickRing.scale.set(Math.max(1, (u.size ?? 1) * 0.9) * (def.flies ? 0.8 : 1));
    }
    for (const r of this.rim.children as Sprite[]) {
      r.texture = this.body.texture;
      r.scale.copyFrom(this.body.scale);
    }
    this.drawMergeRim(bob - lift, rot);
    this.drawAimRim(u.alive, bob - lift, rot);
    // a blink of white when struck
    // (BATTLE-SENSE: a blow's own light, `lightUp` below, is instead of this one)
    if (u.hurtAt !== undefined && t - u.hurtAt < 90 && u.alive && since >= FLASH_MS) this.flash = 1;
    // (its ailments: their parts and chips, and the tint of the latest that has one (burning orange, frozen ice blue...); a flash wins over it)
    this.ail.update(u, this.tall, t, this.reduced?.matches ?? false, saverOn(), this.sizeNow, eyesOf(this.sheet), this.body.y);
    this.body.tint = this.flash > 0 ? 0xffb0b0 : ailmentTint(this.ail.shown) ?? (u.ashen ? ASHEN : 0xffffff);
    // (a foe turned to stone is grey)
    if (u.alive && u.kx?.stone !== undefined && t < u.kx.stone) this.body.tint = 0x9a9a92;
    // (TRAIT-PERKS: what a perk raised shows what it is: a thrall's blood red, an image's or a twin's spirit light, a risen skeleton's
    // grave green; a crowned hero is a touch gold; a Wanted foe a touch amber)
    if (u.alive && this.flash <= 0 && u.pk) {
      const tint = perkTint(u.pk);
      if (tint !== undefined) this.body.tint = tint;
    }
    this.drawPerkMark(u.alive ? perkMark(u.pk) : undefined, t, bob - lift);
    this.drawAim(u.alive, arcLift, Math.max(1, (u.size ?? 1) * 0.9) * (def.flies ? 0.8 : 1));
    // (the fallen go dark as they burn away, or grey as they turn to stone)
    if (fallen) this.body.tint = mixTint(0xffffff, fallen.tint, fallen.k);
    else if (!u.alive || rising < 1) {
      const kind = deathKind(def.name, u.side);
      // (a burnt or stony fallen hero's colour comes back as it gets up, not all at once)
      const k = u.alive ? 1 - rising : Math.max(0, Math.min(1, (t - (u.diedAt ?? 0)) / 700));
      if (kind === 'burn') this.body.tint = mixTint(0xffffff, 0x2a1008, k);
      else if (kind === 'stone') this.body.tint = mixTint(0xffffff, 0x8e9488, k);
    }
    const flash = fallen ? fallen.glow : this.hit && !this.reduced?.matches ? flashAt(since, this.hit.f) : 0;
    // (a spell going off near it: its own picture added over itself in that colour, no filter)
    if (flash <= 0.12 && this.shine > 0.02) this.lightUp(this.shine, this.shineTint, true);
    else this.lightUp(flash, fallen ? fallen.glowTint : this.hit?.tint ?? 0xffffff);
    this.flash = Math.max(0, this.flash - 0.2);
    this.drawStatuses(u, t, dx);
    this.kx *= 0.8;
    this.ky *= 0.8;
    if (Math.abs(this.kx) + Math.abs(this.ky) < 0.1) this.kx = this.ky = 0;
    this.root.position.set(x + this.kx, y + this.ky);
    this.root.zIndex = z;
    this.x = x;
    this.y = y;
    // Fallen heroes stay where they fell so a life can raise them; foes fade away.
    const dead = u.alive || (u.side === 'hero' && !def.summon) ? 0 : t - (u.diedAt ?? 0);
    this.root.alpha = (dead > FADE_FROM ? Math.max(0, 1 - (dead - FADE_FROM) / FADE_MS) : this.solid) * (u.pk?.raised === 'image' || u.pk?.raised === 'twin' ? 0.7 : 1);
    if (fallen) this.root.alpha = Math.min(this.root.alpha, fallen.alpha);
    // (a burrower underground is not seen: the page draws its mound instead, RPG-SPELLS)
    if (u.under) this.root.alpha = 0;
    // (MERGE-FLAIR: a ninja gone in its smoke for a moment)
    if (flairAlpha < 1) this.root.alpha *= flairAlpha;
    this.root.visible = this.root.alpha > 0;
    if (this.stage) this.drawStaged(this.stage);
    this.drawBar(u.alive, t);
    this.bar.visible = !this.lifted && !this.cine;
    if (this.plate) this.plate.visible = u.alive;
    this.drawClock(fighting ? t : -1);
    this.drawRevive(fighting);
    this.drawSparks(u.alive);
    this.drawPillar(u.alive);
    if (this.popAt >= 0) this.root.scale.set(this.baseSize * this.popScale());
    else if (this.root.scale.x !== this.baseSize) this.root.scale.set(this.baseSize);
  }

  /** ULT-BAR: the full ultimate's glow, drawn once: soft gold pools on the ground under the feet, brightest at the middle. */
  private drawUltGlow(): void {
    const g = this.ultGlow;
    for (const [rx, ry, a] of [[24, 9.4, 0.22], [19, 7.4, 0.3], [14.5, 5.6, 0.42], [9.5, 3.7, 0.55]] as const) g.ellipse(0, 0, rx, ry).fill({ color: 0xffc83a, alpha: a });
    g.ellipse(0, 0, 19, 7.4).stroke({ color: 0xfff0a8, width: 1.8, alpha: 1 });
    g.blendMode = 'add';
    g.visible = false;
  }

  /** HERO-LIVE-STATS: the picked hero's ring, drawn once: a gold ellipse in a darker rim with four brass marks at its points, flat on the
   *  ground under the feet. */
  /** SPELL-AIM: the spell landed on this fighter: its mark flares for a beat (`AIM_FLASH_MS`). `now` is `performance.now()`. */
  flashAim(how: AimHow, now: number): void {
    this.aimFlash = { how, at: now };
  }

  /** SPELL-AIM: the ring at the feet and the tint of a fighter the spell being aimed would strike, breathing (steady for reduced motion), and
   *  the cast's flash: the ring swelling and fading, the tint with it (held, then gone, for reduced motion). Drawn again only when its kind
   *  changes; the rest is the ring's alpha and scale and the body's tint, nothing redrawn a frame. */
  private drawAim(alive: boolean, y: number, size: number): void {
    const now = performance.now();
    const fl = this.aimFlash && now - this.aimFlash.at < AIM_FLASH_MS ? this.aimFlash : null;
    if (!fl) this.aimFlash = null;
    const how = alive ? (fl?.how ?? this.aim) : null;
    this.aimRing.visible = !!how;
    this.aimMark.visible = !!how;
    if (!how) return;
    if (how !== this.aimDrawn) {
      // (as wide as the tile's diamond it stands on, thick and bright over a dark outline)
      const g = this.aimRing;
      const col = AIM_HOW_COLOUR[how];
      g.clear();
      g.ellipse(0, 0, 29, 13).fill({ color: col, alpha: 0.3 }).stroke({ color: 0x0c0406, width: 6.5, alpha: 0.75 });
      g.ellipse(0, 0, 29, 13).stroke({ color: col, width: 3.6, alpha: 1 });
      g.ellipse(0, 0, 22, 9.6).stroke({ color: 0xffffff, width: 1.2, alpha: 0.7 });
      this.aimDrawn = how;
    }
    // (the mark over the head, its shape by what the spell does to it, bobbing; steady for reduced motion)
    if (how !== this.aimMarkDrawn) {
      const m = this.aimMark;
      const col = AIM_HOW_COLOUR[how];
      m.clear();
      const shape = AIM_HOW_SHAPE[how];
      m.poly([...shape]).fill({ color: col }).stroke({ color: 0x0c0406, width: 2.4, alpha: 0.95 });
      // (its pale heart: the same shape at half its size, about its own middle)
      const mid = how === 'harm' ? -5.4 : how === 'buff' ? 0.4 : -2.5;
      m.poly(shape.map((n, i) => (i % 2 ? mid + (n - mid) * 0.45 : n * 0.45))).fill({ color: 0xffffff, alpha: 0.65 });
      this.aimMarkDrawn = how;
    }
    const still = !!this.reduced?.matches;
    const k = fl ? (now - fl.at) / AIM_FLASH_MS : 0;
    this.aimRing.y = y;
    this.aimRing.scale.set(size * (fl && !still ? 1 + 0.6 * k : 1));
    this.aimRing.alpha = fl ? (still ? 1 : 1 - k * k) : still ? 1 : 0.72 + 0.28 * Math.sin(now / 190);
    if (this.flash <= 0) this.body.tint = mixTint(this.body.tint as number, AIM_HOW_COLOUR[how], fl ? 0.6 * (still ? 1 : 1 - k) : 0.32);
    // (over the health bar and anything else over the head)
    this.aimMark.y = -this.tall - 24 + (still ? 0 : Math.sin(now / 170) * 3);
    this.aimMark.alpha = this.aimRing.alpha;
  }

  /** SPELL-AIM: the coloured edge round the body of a fighter the aimed spell would strike: eight copies of its frame, tinted to the mark's
   *  colour and added behind it, a little out each way, so the body is ringed in coloured light (its dark outline adds nothing; its colours
   *  add the light). No filter. */
  private drawAimRim(alive: boolean, y: number, rot: number): void {
    const now = performance.now();
    const fl = this.aimFlash && now - this.aimFlash.at < AIM_FLASH_MS ? this.aimFlash : null;
    const how = alive ? (fl?.how ?? this.aim) : null;
    this.aimRim.visible = !!how;
    if (!how) return;
    this.aimRim.x = this.body.x;
    this.aimRim.y = y;
    this.aimRim.rotation = rot;
    const still = !!this.reduced?.matches;
    this.aimRim.alpha = fl ? (still ? 1 : 1 - ((now - fl.at) / AIM_FLASH_MS) ** 2) : still ? 1 : 0.8 + 0.2 * Math.sin(now / 190);
    const out = 2.6 / this.sizeNow;
    const col = AIM_HOW_COLOUR[how];
    (this.aimRim.children as Sprite[]).forEach((r, i) => {
      r.texture = this.body.texture;
      r.scale.copyFrom(this.body.scale);
      r.tint = col;
      r.position.set(Math.cos((i * Math.PI) / 4) * out, Math.sin((i * Math.PI) / 4) * out);
    });
  }

  private drawPickRing(): void {
    const g = this.pickRing;
    g.ellipse(0, 0, 17, 6.6).stroke({ color: 0x2a1a06, width: 3.6, alpha: 0.7 });
    g.ellipse(0, 0, 17, 6.6).fill({ color: 0xffd36a, alpha: 0.14 }).stroke({ color: 0xffd36a, width: 1.8, alpha: 1 });
    g.ellipse(0, 0, 12.5, 4.8).stroke({ color: 0xfff1c0, width: 0.8, alpha: 0.7 });
    for (const [x, y] of [[0, -6.6], [17, 0], [0, 6.6], [-17, 0]] as const) g.circle(x, y, 1.8).fill({ color: 0xfff1c0 }).stroke({ color: 0x5a3a10, width: 0.8 });
    g.visible = false;
    // (the chevron: pointing down at the head, a dark edge so it reads on a pale sky)
    const m = this.pickShape;
    this.pickMark.addChild(m);
    m.poly([-9, -8, 9, -8, 0, 4]).fill({ color: 0xffd36a }).stroke({ color: 0x2a1a06, width: 1.8, alpha: 0.95 });
    m.poly([-4.5, -6.5, 4.5, -6.5, 0, -1]).fill({ color: 0xfff1c0, alpha: 0.85 });
    this.pickMark.visible = false;
  }

  /** EASY-MERGE: the gold outline of the body while it is a merge target: a slow pulse round every match, steady and bright round the one
   *  a drop would merge into (steady for reduced motion too). */
  private drawMergeRim(y: number, rot: number): void {
    const lit = this.mergeLit;
    this.mergeRim.visible = lit > 0 && this.unit.alive;
    if (!this.mergeRim.visible) return;
    this.mergeRim.x = this.body.x;
    this.mergeRim.y = y;
    this.mergeRim.rotation = rot;
    const still = !!this.reduced?.matches;
    const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(Date.now() / 260);
    this.mergeRim.alpha = lit === 2 ? 1 : 0.45 + 0.4 * pulse;
    // (the one a drop would merge into wears a thicker outline, its copies further out)
    const out = (lit === 2 ? 3.8 : 2.4) / this.sizeNow;
    (this.mergeRim.children as Sprite[]).forEach((r, i) => {
      r.texture = this.body.texture;
      r.scale.copyFrom(this.body.scale);
      r.position.set(Math.cos((i * Math.PI) / 4) * out, Math.sin((i * Math.PI) / 4) * out);
    });
  }

  /** ULT-SHOW: drawn in the pose the showcase stages (its place, its row's frame, its facing, how solid), over the sim's. */
  private drawStaged(st: NonNullable<UnitSprite['stage']>): void {
    const row: Row = hasRow(this.sheet, st.row) ? st.row : st.row === 'attack2' ? 'attack' : st.row;
    if (st.art) {
      // (a painted pose: drawn a little taller than the fighter so it reads, facing as staged; every pose faces right)
      this.body.texture = st.art;
      const k = (this.tall * 1.35) / this.sizeNow / Math.max(1, st.art.height);
      this.body.scale.set(k * st.face, k);
    } else {
      const list = rowFrames(this.sheet, row);
      // (CALM-IDLES: a staged idle (a duel's watchers) plays a restless idle's steady frames only)
      const steady = row === 'idle' ? steadyFrames(this.sheet, list.length) : null;
      this.body.texture = (row === 'attack' || row === 'attack2') && hasRow(this.sheet, row)
        ? attackTexture(list, st.p, !!this.reduced?.matches)
        : steady
          ? list[steady[Math.min(steady.length - 1, Math.max(0, Math.floor(st.p * steady.length)))]]
          : list[Math.min(list.length - 1, Math.max(0, Math.floor(st.p * list.length)))];
      const dx = st.face * (facesRightOf(this.sheet) ? 1 : -1);
      this.body.scale.set(this.scaleNow * dx, this.scaleNow);
    }
    this.body.x = 0;
    this.body.rotation = 0;
    this.rim.x = 0;
    this.rim.rotation = 0;
    for (const r of this.rim.children as Sprite[]) {
      r.texture = this.body.texture;
      r.scale.copyFrom(this.body.scale);
    }
    // (a flinch flashes, as a blow does)
    if (row === 'hurt' && st.p < 0.4) this.body.tint = 0xffb0b0;
    else if (this.unit.alive) this.body.tint = ailmentTint(this.ail.shown) ?? (this.unit.ashen ? ASHEN : 0xffffff);
    else this.body.tint = 0xffffff;
    this.root.position.set(st.x, st.y);
    this.root.zIndex = st.z;
    this.x = st.x;
    this.y = st.y;
    this.lightUp(0, 0xffffff);
    this.root.alpha = st.alpha * this.solid;
    this.root.visible = st.alpha > 0;
  }

  /** Use this sprite for another fighter of the same kind and size (a crowd's foes are drawn from a pool, so a wave of fifty makes no new sprites). */
  rebind(unit: Unit): void {
    this.unit = unit;
    this.barKey = '';
    this.kx = this.ky = this.flash = 0;
    this.popAt = this.burstAt = -1;
    this.hit = this.felled = this.thrownUp = null;
    this.shine = 0;
    this.lightUp(0, 0xffffff);
    this.root.alpha = 1;
    this.root.visible = true;
    this.bar.clear();
    this.clockKey = '';
    this.clock.clear();
  }

  /** A blow pushes it a little way along (dx, dy), and it eases back. */
  /** BATTLE-SENSE: an ultimate has struck it: lit, pressed, and thrown `high` px off its feet (by the page's clock: the fight is held). */
  hurlUp(high: number, tint: number, way: number): void {
    this.struck(1, tint, way);
    this.thrownUp = { high, real: Date.now() };
  }
  private thrownUp: { high: number; real: number } | null = null;

  /** BATTLE-SENSE: a blow has landed: how hard (0 to 1), the colour it lights the body in, and the way it came (1 rightward, -1 left). */
  struck(f: number, tint: number, way: number): void {
    // (a small blow does not cut a great one's short)
    if (this.hit && Date.now() - this.hit.real < 110 && this.hit.f > f) return;
    this.hit = { f, tint, way, t: this.clockT, real: Date.now() };
  }
  private hit: { f: number; tint: number; way: number; t: number; real: number } | null = null;
  /** The fight's clock as it was last drawn. */
  private clockT = 0;
  /** Its flash: its own picture again, added over it. */
  private lit?: Sprite;

  /** Ms since the blow, by the fight's clock (a held beat keeps the body at its height), or by the page's once the fight's has stopped. */
  private sinceHit(t: number): number {
    return this.hit ? Math.max(t - this.hit.t, Date.now() - this.hit.real - 160) : 1e9;
  }

  /** It is felled so (`fallPose`), thrown `way`. */
  fallTo(how: Fell, way: number): void {
    this.felled = { how, way, real: Date.now() };
  }
  private felled: { how: Fell; way: number; real: number } | null = null;
  /** How far a great blow has thrown its body from where it stood, px. */
  get thrownBy(): number {
    return this.felled?.how === 'hurl' ? this.felled.way * 26 : 0;
  }

  /** The light laid over the body: a blow's, or its fall's. */
  /** BATTLE-SENSE: how strongly a spell nearby lights it now, and in what colour (`Fx.stepLights`, each frame; 0: not at all). */
  shine = 0;
  shineTint = 0xffffff;

  private lightUp(strength: number, tint: number, soft = false): void {
    if (strength <= 0.01) {
      if (this.lit) this.lit.visible = false;
      this.unlight();
      return;
    }
    if (!this.lit) {
      this.lit = new Sprite();
      this.root.addChildAt(this.lit, this.root.getChildIndex(this.body) + 1);
      this.root.once('destroyed', () => this.unlight());
    }
    const l = this.lit;
    l.visible = this.body.visible;
    l.texture = this.body.texture;
    l.anchor.copyFrom(this.body.anchor);
    l.position.copyFrom(this.body.position);
    l.scale.copyFrom(this.body.scale);
    l.rotation = this.body.rotation;
    if (soft) this.unlight();
    else if (!this.litFlat && litNow < (saverOn() ? 1 : LIT_MOST)) {
      litNow++;
      this.litFlat = true;
    }
    const key = this.litFlat ? tint : -1 - tint;
    if (key !== this.litKey) {
      this.litKey = key;
      l.filters = this.litFlat ? [litFilter(tint)] : [];
      l.blendMode = this.litFlat ? 'normal' : 'add';
      l.tint = this.litFlat ? 0xffffff : tint;
    }
    l.alpha = strength;
  }
  private litFlat = false;
  private litKey?: number;
  private unlight(): void {
    if (!this.litFlat) return;
    this.litFlat = false;
    litNow--;
  }

  nudge(dx: number, dy: number): void {
    this.kx = dx;
    this.ky = dy;
  }

  /** Copy the current pose for a short-lived dash silhouette; shares the loaded texture. */
  afterimage(): Sprite {
    const sp = new Sprite(this.body.texture);
    sp.anchor.copyFrom(this.body.anchor);
    sp.scale.set(this.body.scale.x * this.root.scale.x, this.body.scale.y * this.root.scale.y);
    sp.tint = 0x82d9ed;
    return sp;
  }

  /** EMIT-POINTS: where what this fighter looses leaves from, in the world (the muzzle, the bow hand, the staff's head: `emitRules.ts`),
   *  mirrored with the body and at its size; null where its sheet has no point or it wears another look. */
  emitPoint(): [number, number] | null {
    const at = emitOffset(this.ownSheet, this.sheet, rearView(this.ownSheet));
    if (!at) return null;
    const k = this.root.scale;
    return emitWorld(this.root.x + this.body.x * k.x, this.root.y + this.body.y * k.y, at, this.body.scale.x * k.x, this.body.scale.y * k.y);
  }

  /** EMIT-POINTS: where this fighter's weapon reaches as its blow lands, in the world (`reachOffset`), mirrored with the body and at
   *  its size; null where its sheet has none or it wears another look. */
  reachPoint(): [number, number] | null {
    const at = reachOffset(this.ownSheet, this.sheet, rearView(this.ownSheet) === this.ownSheet ? undefined : rearView(this.ownSheet));
    if (!at) return null;
    const k = this.root.scale;
    return emitWorld(this.root.x + this.body.x * k.x, this.root.y + this.body.y * k.y, at, this.body.scale.x * k.x, this.body.scale.y * k.y);
  }

  /** EMIT-POINTS: where this fighter's ultimate leaves it, in the world (`ultEmitOffset`: the Dragoon's mouth); null where it has
   *  no such point or wears another look. */
  /** EMIT-POINTS: that point where it is a mouth (`breathes`), for a breath; null for a hero whose ultimate leaves its eyes or its staff. */
  mouthPoint(): [number, number] | null {
    return breathes(this.ownSheet) ? this.ultPoint() : null;
  }

  ultPoint(): [number, number] | null {
    const at = ultEmitOffset(this.ownSheet, this.sheet, rearView(this.ownSheet));
    if (!at) return null;
    const k = this.root.scale;
    return emitWorld(this.root.x + this.body.x * k.x, this.root.y + this.body.y * k.y, at, this.body.scale.x * k.x, this.body.scale.y * k.y);
  }

  /** SHOW-THROUGH: pose `sp` as this fighter's body is posed now, in the world's space (its picture, where it stands, its size, tint
   *  and filters): a copy of the body to be drawn over an effect that stands over the fighter, so the fighter is seen through it. */
  mirrorBody(sp: Sprite): void {
    const k = this.root.scale;
    sp.texture = this.body.texture;
    sp.anchor.copyFrom(this.body.anchor);
    sp.scale.set(this.body.scale.x * k.x, this.body.scale.y * k.y);
    sp.position.set(this.root.x + this.body.x * k.x, this.root.y + this.body.y * k.y);
    sp.tint = this.body.tint;
    sp.filters = this.body.filters ? [...this.body.filters] : null;
    sp.zIndex = this.root.zIndex;
    sp.visible = this.root.visible && this.body.visible;
  }

  /** ON-FIGHTER: a layer inside the fighter, just under its body (made when first asked for), in the fighter's own space: its feet at
   *  the origin, `root.scale` its size. An effect played on the fighter is drawn here at full strength, so the body stands in front of it. */
  private underFx: Container | null = null;
  underLayer(): Container {
    if (!this.underFx || this.underFx.destroyed) {
      this.underFx = new Container();
      this.root.addChildAt(this.underFx, this.root.getChildIndex(this.body));
    }
    return this.underFx;
  }

  /** What stays on it while a buff lasts, and while it is slowed (AURA-REFRESH, docs/notes/aura-refresh.md): a small aura of the
   *  status at its feet, rendered with the class auras (`statusParts` in `auraStyles.ts`): a ring on the ground and a piece rising
   *  behind the body, nothing in front of it. Up to three at once (two on battery saver), each a little smaller than the last so their
   *  rings sit one inside the next; on battery saver without their extras, and for reduced motion only the ring, held still. (Before:
   *  wisps of smoke circling the fighter, passing in front of it, over a pool.) Its ailments are `ailmentLayer.ts`'s. */
  private drawStatuses(u: Unit, t: number, dir: number): void {
    const saver = saverOn();
    const calm = this.reduced?.matches ?? false;
    const on: StatusAura[] = statusesOf(u, t);
    if (u.alive && u.slowUntil !== undefined && t < u.slowUntil) on.push('slow');
    const shown = on.slice(0, maxStatuses(saver));
    for (const a of this.statusAuras.values()) a.back.visible = false;
    shown.forEach((k, i) => {
      const id = `${k}${saver ? ':s' : ''}${calm ? ':c' : ''}`;
      let a = this.statusAuras.get(id);
      if (!a) {
        a = new AwakenAura(statusParts(k, saver, calm));
        this.statusAuras.set(id, a);
        this.statusLayer.addChild(a.back);
      }
      a.back.visible = true;
      a.back.scale.set(STATUS_NEST ** i);
      a.update(t, this.tall / this.sizeNow, dir, calm);
    });
  }

  /** A charmed fighter's heart beside its bar (the ailments' chips took the old badge's other icons, STATUS-FX; a haste keeps its wind loop). */
  private drawBadge(u: Unit, t: number): void {
    const on = u.alive && u.charmUntil !== undefined && t < u.charmUntil;
    this.badge.visible = on;
    if (!on) return;
    const frames = VFX.pinkHeart;
    this.badge.texture = frames[Math.floor(t / 90) % frames.length];
    this.badge.scale.set(0.5);
    this.badge.position.set(-BAR_W / 2 - 8, -this.tall - 6);
    paintSprite(this.badge, 500, 1000, 0.5, 0, 1, true, true);
  }

  /** The evolve's light pillar: it rises over the fighter on the burst, then thins out. */
  private drawPillar(alive: boolean): void {
    const burst = this.burstAt >= 0 ? (Date.now() - this.burstAt) / BURST_MS : 2;
    this.pillar.visible = alive && burst <= 1;
    if (!this.pillar.visible) return;
    const frames = VFX.pillarLight;
    this.pillar.texture = frames[Math.min(frames.length - 1, Math.floor(burst * frames.length))];
    this.pillar.scale.set(this.tall / 26, (this.tall / 26) * 2.4);
    this.pillar.alpha = 1 - burst * 0.6;
    paintSprite(this.pillar, burst * BURST_MS, BURST_MS, this.tall / 26, 0, 0.65, false, this.reduced?.matches ?? false);
  }

  /** A life (or a healer) has raised this fallen hero: it gets up from where it lay (`RISE_MS`), with no burst or light; at once with reduced motion. */
  getUp(): void {
    this.riseAt = this.reduced?.matches ? -1 : Date.now();
  }

  /** How far through getting up it is, 0 to 1 (1 when it is not getting up). */
  private rising(): number {
    if (this.riseAt < 0) return 1;
    const p = (Date.now() - this.riseAt) / RISE_MS;
    if (p >= 1) this.riseAt = -1;
    return Math.max(0, Math.min(1, p));
  }

  /** The evolve flash and burst (called when a merge makes this hero). */
  evolve(): void {
    this.burstAt = Date.now();
  }

  /** The grade this sprite is drawn as (a promotion to a higher one needs a new sprite). */
  get shownGrade(): number {
    return this.grade;
  }

  /** A promotion's beat: the hero scales up and settles back over about half a second (in quarter steps, so its pixels stay even), and the evolve burst plays. Tier 3 rises higher. */
  promote(grade: number): void {
    this.burstAt = this.popAt = Date.now();
    this.popBy = grade > 2 ? 0.5 : 0.25;
  }

  /** The pop's scale now: up fast over 120 ms, held a beat, then back in steps over the next 400. */
  private popScale(): number {
    if (this.popAt < 0) return 1;
    const el = Date.now() - this.popAt;
    if (el > 560) return (this.popAt = -1), 1;
    const k = el < 120 ? el / 120 : el < 240 ? 1 : 1 - (el - 240) / 320;
    return 1 + Math.round(this.popBy * k * 4) / 4;
  }

  /** Grade 3's rising sparkles, and the evolve burst's ring and flare. All cheap strokes, redrawn only while shown. */
  private drawSparks(alive: boolean): void {
    const g = this.sparks;
    const burst = this.burstAt >= 0 ? (Date.now() - this.burstAt) / BURST_MS : 2;
    // (AURAS-BLENDER: the sparkles a grade 3 fighter rose in were drawn here, over its body, and took no notice of reduced motion.
    // They are the aura's own motes now, behind the body: a hero's from its class aura, a summon's from `gradeParts`.)
    if (!alive || burst > 1) {
      if (g.visible) g.clear();
      g.visible = false;
      return;
    }
    g.visible = true;
    g.clear();
    if (burst <= 1) {
      g.ellipse(0, -this.tall * 0.4, 8 + burst * 34, 4 + burst * 20).stroke({ color: 0xfff2b0, width: 3 * (1 - burst) + 0.5, alpha: 1 - burst });
      g.ellipse(0, -this.tall * 0.45, 12 + burst * 10, this.tall * 0.6).fill({ color: 0xffffff, alpha: 0.55 * (1 - burst) });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = burst * 38;
        g.star(Math.cos(a) * r, -this.tall * 0.4 + Math.sin(a) * r * 0.6, 4, 3, 1).fill({ color: 0xffe27a, alpha: 1 - burst });
      }
    }
  }

  /** The timer's ring (SUMMON-TIMERS): left of the health bar, a dark disc with an arc that empties clockwise from the top; teal on a summon,
   *  gold on a shape, and ember once a quarter or less is left (the time at which a call may renew it). Redrawn only when its step changes. */
  private drawClock(t: number): void {
    const timer = t >= 0 ? timerOf(this.unit, t) : null;
    const share = timer ? Math.max(0, Math.min(1, timer.left / timer.full)) : 0;
    const low = share <= RENEW_AT;
    const key = timer && share > 0 ? `${Math.ceil(share * 32)}${timer.shape ? 's' : 'c'}${low ? 'l' : ''}${Math.round(this.tall)}` : '';
    if (key === this.clockKey) return;
    this.clockKey = key;
    const g = this.clock;
    g.clear();
    if (!key) return;
    const r = 3.6;
    const x = -BAR_W / 2 - r - 2.5;
    const y = -this.tall - 8 + 1.5;
    g.circle(x, y, r + 1.4).fill({ color: 0x1a1410, alpha: 0.85 });
    g.circle(x, y, r).stroke({ color: 0xffffff, width: 1.6, alpha: 0.18 });
    const from = -Math.PI / 2;
    const to = from + Math.PI * 2 * share;
    g.moveTo(x + Math.cos(from) * r, y + Math.sin(from) * r)
      .arc(x, y, r, from, to)
      .stroke({ color: low ? 0xff7a4a : timer!.shape ? 0xffc861 : 0x6fd8c8, width: 1.8, cap: 'round' });
  }

  /** TEN-LIVES: the countdown over a fallen hero a life will raise: a dark disc, a gold ring emptying as the seconds go, and the
   *  seconds left in it. Redrawn only when its step changes; gone once the hero stands, or when no life is left for it. */
  private drawRevive(fighting: boolean): void {
    const ms = fighting && !this.unit.alive ? this.reviveIn : null;
    const secs = ms === null ? 0 : Math.max(1, Math.ceil(ms / 1000));
    const key = ms === null ? '' : `${secs}:${Math.ceil((ms / REVIVE_MS) * 30)}`;
    if (key === this.lifeKey) return;
    this.lifeKey = key;
    const g = this.lifeRing;
    g.clear();
    if (this.lifeText) this.lifeText.visible = !!key;
    if (!key) return;
    if (!this.lifeText) {
      this.lifeText = new Text({ text: '', style: { fontFamily: "'Alegreya Sans', 'Trebuchet MS', sans-serif", fontWeight: 'bold', fontSize: 17, fill: 0xfff2c0, stroke: { color: 0x1a1008, width: 2 } }, resolution: 3 });
      this.lifeText.anchor.set(0.5);
      this.root.addChild(this.lifeRing, this.lifeText);
    }
    const r = 15;
    const y = -30;
    const share = Math.max(0, Math.min(1, ms! / REVIVE_MS));
    g.circle(0, y, r + 1.5).fill({ color: 0x1a1008, alpha: 0.82 });
    g.circle(0, y, r).stroke({ color: 0xffffff, width: 2, alpha: 0.16 });
    const from = -Math.PI / 2;
    g.moveTo(Math.cos(from) * r, y + Math.sin(from) * r)
      .arc(0, y, r, from, from + Math.PI * 2 * share)
      .stroke({ color: 0xffc861, width: 2.8, cap: 'round' });
    this.lifeText.text = String(secs);
    this.lifeText.position.set(0, y);
  }

  /** What the health bar last showed (a fighter with no skill meter, which is most of a crowd's foes, redraws it only when this changes). */
  private barKey = '';

  /** PIXELLAB-ART: the Royal crown over the crowned hero, the bounty notice over the Wanted foe, above the bar (above a nemesis's plate),
   *  its two frames glinting slowly (still for reduced motion). */
  private drawPerkMark(m: PerkMark | undefined, t: number, lift: number): void {
    const frames = m ? markTexturesOf(m) : undefined;
    this.perkMark.visible = !!frames;
    if (!frames) return;
    this.perkMark.texture = frames[markFrame(t, !!this.reduced?.matches)];
    this.perkMark.anchor.set(0.5, 1);
    this.perkMark.scale.set(22 / this.sizeNow / frames[0].height);
    this.perkMark.position.set(0, -this.tall - (this.plate ? 30 : 11) + lift);
  }

  private drawBar(alive: boolean, t: number): void {
    const u = this.unit;
    const g = this.bar;
    if (this.bystander) {
      if (this.barKey !== 'bystander') g.clear();
      this.barKey = 'bystander';
      return;
    }
    const share = u.hp / u.maxHp;
    if (!hasSkill(kitOf(u)) && !poolOf(u)) {
      const key = alive ? `${Math.round(share * BAR_W)}${u.side === 'hero' && share <= 0.35 ? 'l' : ''}` : '';
      if (key === this.barKey) return;
      this.barKey = key;
    }
    g.clear();
    if (!alive) return;
    const top = -this.tall - 8;
    // COMBAT-HUD: a hero's meters (health, its pool and its ultimate's sliver) used to sit on a dark plate 12 px deep and wider than the
    // fighter, which read from afar as a little flag over each head (the owner: "Why are there flags on the characters?"). The rows below
    // show every number, so over the head they are now one slim strip: health 3 px, the pool 1 px, the ultimate 1 px, on a faint plate
    // the width of the bar. A foe keeps its plain red bar.
    const pool = poolOf(u);
    if (pool && u.side === 'hero') {
      const ult = ultimateOf(u);
      g.rect(-BAR_W / 2, top - 1, BAR_W, ult ? 7 : 6).fill({ color: 0x1a1410, alpha: 0.5 });
      g.rect(-BAR_W / 2, top, BAR_W * share, 3).fill(share > 0.35 ? 0x5fd35f : 0xe0c040);
      g.rect(-BAR_W / 2, top + 3, BAR_W * Math.min(1, u.charge / CHARGE_MAX), 1).fill(pool === 'mana' ? 0x4a90e8 : 0xf0b83a);
      if (ult) g.rect(-BAR_W / 2, top + 4, BAR_W * Math.min(1, (u.charge2 ?? 0) / CHARGE_MAX), 1).fill((u.charge2 ?? 0) >= ult.need ? ULT_READY : ULT_FILL);
      return;
    }
    g.rect(-BAR_W / 2 - 1, top - 1, BAR_W + 2, 5).fill({ color: 0x1a1410, alpha: 0.85 });
    g.rect(-BAR_W / 2, top, BAR_W * share, 3).fill(u.side === 'hero' ? (share > 0.35 ? 0x5fd35f : 0xe0c040) : 0xe04a3a);

    // a pool on any other fighter (COMBAT-002): blue for mana, gold for stamina, and its ultimate's violet sliver (gold, steady, when ready)
    if (pool) {
      const c = Math.min(1, u.charge / CHARGE_MAX);
      g.rect(-BAR_W / 2 - 1, top + 5, BAR_W + 2, 4).fill({ color: 0x1a1410, alpha: 0.85 });
      g.rect(-BAR_W / 2, top + 6, BAR_W * c, 2).fill(pool === 'mana' ? 0x4a90e8 : 0xf0b83a);
      const ult = ultimateOf(u);
      if (ult) {
        const ready = (u.charge2 ?? 0) >= ult.need;
        g.rect(-BAR_W / 2 - 1, top + 9, BAR_W + 2, 3).fill({ color: 0x1a1410, alpha: 0.85 });
        g.rect(-BAR_W / 2, top + 10, BAR_W * Math.min(1, (u.charge2 ?? 0) / CHARGE_MAX), 1).fill(ready ? ULT_READY : ULT_FILL);
      }
      return;
    }
    // the skill's charge, a thin bar under it (gold and pulsing when full)
    const kit = kitOf(u);
    // (a common foe's kit has no skill, only its passive and its way of moving: no charge to show, FOE-STYLES)
    if (kit && hasSkill(kit)) {
      const full = u.charge >= kit.skill.need;
      const c = Math.min(1, u.charge / CHARGE_MAX);
      g.rect(-BAR_W / 2 - 1, top + 5, BAR_W + 2, 4).fill({ color: 0x1a1410, alpha: 0.85 });
      g.rect(-BAR_W / 2, top + 6, BAR_W * c, 2).fill(full ? (Math.floor(t / 150) % 2 ? 0xffe27a : 0xffb030) : 0x4a90e8);
      // an ultimate (once the hero has reached its level), a violet sliver under it
      const ult = ultimateOf(u);
      if (ult) {
        const ready = (u.charge2 ?? 0) >= ult.need;
        g.rect(-BAR_W / 2 - 1, top + 9, BAR_W + 2, 3).fill({ color: 0x1a1410, alpha: 0.85 });
        g.rect(-BAR_W / 2, top + 10, BAR_W * Math.min(1, (u.charge2 ?? 0) / CHARGE_MAX), 1).fill(ready ? (Math.floor(t / 120) % 2 ? 0xffffff : ULT_READY) : ULT_FILL);
      }
    }
  }
}
