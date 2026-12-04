// The Eidolons in a fight (EIDOLONS batch 3, docs/notes/eidolons.md; the design is docs/notes/quests-summons-design.md, its last sections
// "The owner's decisions", "Making the Eidolons feel epic" and "The six Eidolons chosen"). Six great beings the keep may call once its War
// Horn is full (`warHorn.ts`): Askel the Cinderhound, Nivra the Rime Wyrm, Aurelan the Lion of Dawn, Voltara the Copper Goddess, Gorm the
// Quarry Titan and Vaelkhar the Dragon King. Called, an Eidolon strikes the whole board at once with the same strength for all six: every
// ordinary foe falls, an elite or a mid-boss loses 65% of its full health, a last boss 45%, a Calamity guardian 40%, a great being in its
// own trial 25%. Then its rider, the thing that makes the choice matter (burning ground, a freeze, the fallen raised, ultimates charged,
// stone skin, a drain).
//
// The page arms a fight with the Eidolon chosen (`armEidolon`) when the horn is full and one is bound; the player's tap is an order
// (`orderEidolon`, through `orders.ts`), applied at the start of the next tick and kept in the fight's log, so a fight still replays from its
// seed, its placing and its orders. Once a fight. Nothing here draws from the fight's streams (`b.rng`, `b.skillRng`): the strike and the
// riders are fixed shares, so every fight without a call plays out exactly as before. Auto never calls it: no bot, auto-replay or balance
// tool touches it unless told to (`tools/balance.ts --eidolon <wave>`).
//
// Pure rules: no Pixi, no DOM, no randomness.

import { nemStrike } from './nemesisTraits';
import type { Battle, BattleEvent, Unit } from './battle';
import { isBoss } from './foes';
import { ELITE_FOES } from './eliteFoes';
import { UNITS } from './units';
import { CHARGE_MAX, ultimateOf } from './abilities';
import { heroKitOf } from './heroKits';
import { blindFor, burnFor, chillFor, cleanse, freezeFor, stunFor, weakFor } from './ailments';
import { atkOf } from './battle';
import { MANA_MAX } from './spells';
import { riderLong } from './relicFight';
import { heraldOf } from './statRest';
import { coneGround, EIDOLON_SHAPES, burnCentres, strikeShape, type EidolonAim, type ShapeHit } from './eidolonShapes';

/** An Eidolon's element (the names the page's effects use: `fxRules.ts` `Element`). */
export type EidolonElement = 'fire' | 'ice' | 'light' | 'lightning' | 'earth' | 'dark';

export interface Eidolon {
  id: string;
  name: string;
  title: string;
  element: EidolonElement;
  /** Its attack's name, stamped in the cinematic. */
  attack: string;
  /** The attack's beats, in words (the cinematic plays one after another). */
  beats: readonly string[];
  /** Its rider in one line, for the picker and the cards. */
  rider: string;
  /** The line it says the first time it answers, and the ones it says after (in turn), as it arrives. */
  line: string;
  lines: readonly string[];
}

/** The six, easiest to win first (the owner's picks). */
export const EIDOLONS: readonly Eidolon[] = [
  {
    id: 'askel',
    name: 'Askel',
    title: 'the Cinderhound',
    element: 'fire',
    attack: 'The Burning Run',
    beats: ['A howl', 'A ring of fire run round the field', 'The ring erupts inward', 'Embers rain'],
    rider: 'Every foe left burns for 6s and is weakened, 30% less attack, for 8s',
    line: 'Little keep. You blew, and I ran. Point me at them.',
    lines: ['Point. I run. They burn.', 'The horn again? Good. I was getting cold.', 'Stay behind me, little ones.'],
  },
  {
    id: 'nivra',
    name: 'Nivra',
    title: 'the Rime Wyrm',
    element: 'ice',
    attack: 'Frozen Deep',
    beats: ['Frost cracks the ground', 'She bursts up mid-field', 'A ring of frost breath', 'The ice shatters'],
    rider: 'Every foe left is frozen for 5s (a boss for less, as every hold)',
    line: 'The deep remembers your horn. So do I.',
    lines: ['Hold your breath. I hold mine for centuries.', 'Everything ends. Today, it ends cold.', 'The ice is listening. So am I.'],
  },
  {
    id: 'aurelan',
    name: 'Aurelan',
    title: 'the Lion of Dawn',
    element: 'light',
    attack: 'Dawnbreak Roar',
    beats: ['A pillar of sunlight', 'He leaps down', 'A crescent of light rolls across', 'Sunrise'],
    rider: 'Every foe left is blinded for 6s, its attacks missing; every hero is healed half its health, up to full',
    line: 'Night is long. It always ends.',
    lines: ['Look up. The sun is late, but it comes.', 'Stand in my light, and do not fall.', 'Every night I have outlasted. This one too.'],
  },
  {
    id: 'voltara',
    name: 'Voltara',
    title: 'the Copper Goddess',
    element: 'lightning',
    attack: 'Overload',
    beats: ['Her coils spin up', 'A lattice of lightning', 'One colossal bolt', 'Static'],
    rider: 'Every foe left is stunned for 2s, then slowed for 5s',
    line: 'Wound, sprung and ready. Shall we?',
    lines: ['Tick. Tock. Strike.', 'Charged, calibrated, and very cross.', 'Stand clear of the coils, darlings.'],
  },
  {
    id: 'gorm',
    name: 'Gorm',
    title: 'the Quarry Titan',
    element: 'earth',
    attack: 'Landslide',
    beats: ['He builds himself from stone', 'The hammer slams', 'Pillars burst up', 'Rubble rains'],
    rider: 'Your heroes take 30% less damage for 10s, behind a shield of 30% of their health',
    line: 'I was the hill under your walls. I am still.',
    lines: ['You stand on me. You always have.', 'Slow to wake. Hard to stop.', 'Mind your feet. The hill is moving.'],
  },
  {
    id: 'vaelkhar',
    name: 'Vaelkhar',
    title: 'the Dragon King',
    element: 'dark',
    attack: 'Crown of Night',
    beats: ['The sun goes dark', 'He descends', 'A torrent of black fire', 'The void collapses'],
    rider: 'No rider: his strike falls the hardest of the six, a third harder on elites and bosses',
    line: 'Kneel, little king. Then stand, and watch.',
    lines: ['The sun bows. So will they.', 'You call a king to swat flies? Very well.', 'Darkness is only a crown I wear.'],
  },
];

export const EIDOLON_IDS: readonly string[] = EIDOLONS.map((e) => e.id);
export const eidolonById = (id: string | undefined): Eidolon | undefined => EIDOLONS.find((e) => e.id === id);
/** "Askel, the Cinderhound". */
export const eidolonFullName = (e: Eidolon): string => `${e.name}, ${e.title}`;

/** The strike's shares of full health (the owner's numbers), and the riders' numbers. */
export const STRIKE = {
  /** An ordinary foe: all of it (it falls). */
  FIELD: 1,
  /** An elite (the tower's and Calamity's named elites) or a mid-boss. */
  ELITE: 0.65,
  /** A last boss (an army's, the daily's boss of the day, a Last Stand boss wave's, a quest battle's). */
  BOSS: 0.45,
  /** A Calamity guardian. */
  GUARDIAN: 0.4,
  /** A great being in its own trial (they are of a kind). */
  BEING: 0.25,
};
export const RIDER = {
  /** Askel (the old rider, `RIDERS.on` off): how long the foes' half burns, each tile's burn a second as a share of the strongest hero's
   *  attack, and the warmth. EIDOLON-RIDERS keeps `BURN_MS` for the foes' own burn. */
  BURN_MS: 6000,
  BURN_SHARE: 0.2,
  /** EIDOLON-EPIC: laid on the scorched cone, where the foes stand, the burn is the more often under them: each tick burns this share of
   *  the old, so the rider takes about what it did (`tools/eidolon-epic/power.mjs --burn --aimed`). */
  CONE_BURN: 0.47,
  WARM_MULT: 1.15,
  WARM_MS: 10000,
  /** Nivra: the freeze, and (the old rider) a boss's slow instead. */
  FREEZE_MS: 5000,
  BOSS_SLOW_MS: 6000,
  /** Aurelan (the old rider): the fallen rise at this share; the shield's share and time; the Last Stand's ruler is healed this share. */
  RISE: 0.6,
  SHIELD: 0.3,
  SHIELD_MS: 3000,
  KING_HEAL: 0.3,
  /** Voltara (the old rider): the meters' share and the king's mana. */
  CHARGE: 0.5,
  MANA: 5,
  /** Gorm (the old rider): stone skin's time, and the boss's stun. */
  SKIN_MS: 10000,
  BOSS_STUN_MS: 2000,
  /** Vaelkhar (the old rider): the drain's share and time. */
  DRAIN: 0.25,
  DRAIN_MS: 10000,
};

/** EIDOLON-RIDERS (docs/notes/eidolon-riders.md): the owner's new effects, one an Eidolon, in the game's own statuses. Off, the old riders
 *  (`RIDER`) for the measure (`tools/eidolon-epic/power.mjs --riders`). */
export const RIDERS = { on: true };
export const EFFECT = {
  /** Askel: every foe left burns (a tick every half second, this share of the strongest hero's attack) and is weakened (its attack cut to
   *  this share) a while. */
  BURN_MS: RIDER.BURN_MS,
  BURN_SHARE: 0.14,
  WEAK_MS: 10000,
  WEAK_MULT: 0.55,
  /** Aurelan: every foe left blinded (every `BLIND_EVERY`th blow or skill it aims at a hero misses: 1, every one) a while; every hero healed this share of its health, up
   *  to full (the director's reading of "halfway": up to half its max HP, not half of what it is missing); the Last Stand's ruler too. */
  BLIND_MS: 7000,
  BLIND_EVERY: 1,
  HEAL: 0.5,
  /** Nivra: every foe left frozen (a boss's hold goes through the boss rules, as every hold does). */
  FREEZE_MS: RIDER.FREEZE_MS,
  /** Voltara: every foe left stunned, then slowed (chilled) this long after. */
  STUN_MS: 2500,
  SLOW_MS: 6000,
  /** Gorm: the heroes' defence (an aura's guard: this share less damage taken) and a shield of this share of their health, both a while. */
  GUARD: 0.3,
  GUARD_MS: 10000,
  SHIELD: 0.3,
  SHIELD_MS: 10000,
  /** Vaelkhar: no rider; his strike's shares this much the larger (an ordinary foe falls to any), and the Heart's gift on top. */
  MIGHT: 1.2,
};

/** The multiple on an Eidolon's strike shares: Vaelkhar's might (a tenth more with the Heart's gift, VAELKHAR-HEART), else 1. */
export const mightOf = (b: Battle, id: string): number => (RIDERS.on && id === 'vaelkhar' ? EFFECT.MIGHT * (1 + (b.eidolon?.gift ?? 0)) : 1);

/** How a struck foe is counted. */
export type Struck = 'field' | 'elite' | 'boss' | 'guardian' | 'being';
export const SHARE: Record<Struck, number> = { field: STRIKE.FIELD, elite: STRIKE.ELITE, boss: STRIKE.BOSS, guardian: STRIKE.GUARDIAN, being: STRIKE.BEING };

/** What a fight carries for the Eidolons: the one that may answer, what its boss is (the page knows the wave), and the call once made. */
export interface EidolonFight {
  /** The Eidolon that answers: the one chosen at the camp until the call, then the one the horn's fan picked (EIDOLON-HORN). */
  id: string;
  /** EIDOLON-HORN: the other bound Eidolons the horn may call instead (the fan's nodes); the order names the one picked. */
  may?: string[];
  /** The wave's boss is a mid-boss (65%) rather than a last boss (45%); unset is a last boss. */
  mid?: boolean;
  /** A trial against a great being: its bosses take only 25%. */
  trial?: boolean;
  /** The call, once made (the battle time it struck). */
  called?: number;
  /** Riders running on: the warmth's end (Askel), the drain's end and each hero's damage seen so far (Vaelkhar). */
  warmUntil?: number;
  drainUntil?: number;
  dealt?: Record<number, number>;
  /** VAELKHAR-HEART: the gift for returning his Heart (`vaelkharHeart.ts`): with EIDOLON-RIDERS, his strike's might is this share the
   *  larger; with the old riders, half of it is added to the share his drain heals (30%, not 25%). */
  gift?: number;
  /** EIDOLON-EPIC: the strike's hits still to land (one a tick after the first), what each foe is struck as, the holds to lay after the
   *  last, and the tick the last landed on. */
  next?: ShapeHit[];
  as?: Record<number, Struck>;
  /** EIDOLON-EPIC: the tiles Askel's torrent scorched (where his burn is laid). */
  scorched?: { u: number; v: number }[];
  holds?: { id: number; ms: number }[];
  hitsDone?: number;
}

/** A pseudo-fighter for the strike's events (`by: 0`, as the king's spells are). Never in `b.units`. */
const EIDOLON_BY = 0;

/** Put the Eidolon chosen on a fight (the page does, when the horn is full and one is bound), before or during it. False when there is no
 *  such Eidolon or the fight has already had one. `mid` and `trial` say how its boss is counted. */
export function armEidolon(b: Battle, id: string, opts: { mid?: boolean; trial?: boolean; gift?: number; may?: readonly string[] } = {}): boolean {
  if (!eidolonById(id) || b.eidolon?.called !== undefined) return false;
  const may = [...new Set((opts.may ?? []).filter((x) => x !== id && eidolonById(x)))];
  b.eidolon = { id, ...(may.length ? { may } : {}), ...(opts.mid ? { mid: true } : {}), ...(opts.trial ? { trial: true } : {}), ...(opts.gift ? { gift: opts.gift } : {}) };
  return true;
}

/** EIDOLON-HORN: whether the armed fight's horn may call `id`: the one chosen, or another bound Eidolon it was armed with. */
export function mayAnswer(b: Battle, id: string): boolean {
  return !!b.eidolon && (b.eidolon.id === id || !!b.eidolon.may?.includes(id));
}

/** Whether the Eidolon could be called now: the fight is on, one is armed, none has been called this fight and none is waiting. */
export function canCallEidolon(b: Battle): boolean {
  return b.phase === 'fight' && !!b.eidolon && b.eidolon.called === undefined && !b.orders?.some((o) => o.kind === 'eidolon');
}

/** How a foe is struck: a great being in its own trial, a Calamity guardian, a boss (a mid-boss counts as an elite), an elite, or ordinary. */
export function struckAs(b: Battle, u: Unit): Struck {
  const boss = isBoss(u.def);
  if (boss && b.eidolon?.trial) return 'being';
  if (u.def.startsWith('calBoss')) return 'guardian';
  if (boss) return b.eidolon?.mid ? 'elite' : 'boss';
  if (ELITE_FOES[u.def]) return 'elite';
  return 'field';
}

/** Resolve the call (from `applyOrders`, at the start of a tick): the strike, then the rider. Returns false (nothing changes) when it
 *  cannot be called. */
export function strikeEidolon(b: Battle, out: BattleEvent[], aim?: EidolonAim, id?: string): boolean {
  // (EIDOLON-HORN: the order names the Eidolon the fan picked; from here it is the one that answers)
  if (id && b.eidolon && b.eidolon.called === undefined && b.eidolon.id !== id && mayAnswer(b, id)) {
    b.eidolon.id = id;
    b.eidolon.may = undefined;
  }
  const e = b.eidolon && eidolonById(b.eidolon.id);
  if (!e || b.phase !== 'fight' || b.eidolon!.called !== undefined) return false;
  b.eidolon!.called = b.t;
  out.push({ kind: 'eidolon', id: e.id, phase: 'call' });
  // (the foes on the board now, in a fixed order; those still to come (a queue, a wave's later spawns) are not touched)
  const foes = b.units.filter((x) => x.alive && x.side === 'foe').sort((x, y) => x.id - y.id);
  if (EIDOLON_SHAPES.on) {
    // (EIDOLON-EPIC: the strike's own shape: the first hit now, any more one a tick after another, the rider after the last)
    const shape = strikeShape(b, e.id, aim);
    b.eidolon!.as = Object.fromEntries(foes.map((f) => [f.id, struckAs(b, f)]));
    b.eidolon!.holds = shape.holds;
    if (shape.apex && shape.dir !== undefined) b.eidolon!.scorched = coneGround(b, shape.apex, shape.dir, shape.half ?? 30, foes);
    b.eidolon!.next = shape.hits.slice(1);
    landHit(b, shape.hits[0], 0, out);
    if (!b.eidolon!.next.length) finishStrike(b, e, foes, out);
    return true;
  }
  for (const f of foes) {
    const share = Math.min(1, SHARE[struckAs(b, f)] * mightOf(b, e.id));
    rend(b, f, Math.max(1, Math.round(f.maxHp * (f.nem ? nemStrike(f, share) : share))), out);
  }
  rider(b, e, foes, out);
  out.push({ kind: 'eidolon', id: e.id, phase: 'done' });
  return true;
}

/** EIDOLON-EPIC: one hit of a shaped strike: each foe named takes its multiplier on the share it is struck as (counted at the call). */
function landHit(b: Battle, hit: ShapeHit, i: number, out: BattleEvent[]): void {
  const st = b.eidolon!;
  if (i > 0) out.push({ kind: 'eidolon', id: st.id, phase: 'hit', hit: i });
  for (const { id, mult } of hit.foes) {
    const f = b.units.find((x) => x.id === id);
    if (!f?.alive) continue;
    const share = Math.min(1, SHARE[st.as?.[id] ?? struckAs(b, f)] * mightOf(b, st.id));
    rend(b, f, Math.max(1, Math.round(f.maxHp * (f.nem ? nemStrike(f, share) : share) * mult)), out);
  }
}

/** EIDOLON-EPIC: the last hit has landed: the holds (launched, chained) on those left standing, then the rider. */
function finishStrike(b: Battle, e: Eidolon, struck: readonly Unit[], out: BattleEvent[]): void {
  const st = b.eidolon!;
  for (const h of st.holds ?? []) {
    const f = b.units.find((x) => x.id === h.id);
    if (f?.alive) stunFor(b, f, h.ms);
  }
  st.next = st.as = st.holds = st.hitsDone = undefined;
  rider(b, e, struck, out);
  st.scorched = undefined;
  out.push({ kind: 'eidolon', id: e.id, phase: 'done' });
}

/** A set share, not a blow: it cannot be dodged or blocked, and ignores shields, guards and defence. A foe that falls to it falls (no
 *  kit spares it, no one is credited with the kill). */
function rend(b: Battle, to: Unit, dmg: number, out: BattleEvent[]): void {
  if (!to.alive) return;
  to.hp = Math.max(0, to.hp - dmg);
  to.hurtAt = b.t;
  const killed = to.hp <= 0;
  if (killed) {
    to.alive = false;
    to.diedAt = b.t;
    to.step = undefined;
    to.swing = undefined;
    to.under = undefined;
  }
  out.push({ kind: 'hit', by: EIDOLON_BY, to: to.id, dmg, heavy: true, splash: false, killed, src: 'skill', eidolon: true });
}

/** The heroes the riders help: placed heroes and their summons alike, never the Last Stand's ruler (he has his own line). */
const heroesOf = (b: Battle, alive = true) => b.units.filter((x) => x.side === 'hero' && x.alive === alive && x.id !== b.stand?.king && x.def !== 'decoy');

function rider(b: Battle, e: Eidolon, struck: readonly Unit[], out: BattleEvent[]): void {
  if (RIDERS.on) return effect(b, e, struck, out);
  legacyRider(b, e, struck, out);
}

/** EIDOLON-RIDERS: the effect left after the last hit, on the foes it struck that still stand, or on the heroes. Each is one of the game's
 *  own statuses (`ailments.ts`, the shield and the aura's guard), so the board shows it as it shows them, and its resists, saves and boss
 *  rules hold. The times are lengthened by the bound echo and the herald as the old riders' were. */
function effect(b: Battle, e: Eidolon, struck: readonly Unit[], out: BattleEvent[]): void {
  const left = struck.filter((f) => f.alive);
  const st = b.eidolon!;
  const herald = heraldOf(b.units);
  const long = riderLong(b);
  const ms = (n: number): number => Math.round(n * long * herald);
  const heroes = heroesOf(b);
  switch (e.id) {
    case 'askel': {
      // (the foes burn, laid by the strongest hero standing so a fall to it counts for someone; the scorched ground smoulders, a look)
      const by = heroes.reduce<Unit | undefined>((a, h) => (!a || atkOf(h) > atkOf(a) ? h : a), undefined);
      for (const f of left) {
        if (by) burnFor(b, by, f, ms(EFFECT.BURN_MS), EFFECT.BURN_SHARE);
        weakFor(b, f, ms(EFFECT.WEAK_MS), by, EFFECT.WEAK_MULT);
      }
      for (const { u, v } of burnCentres(st.scorched ?? [])) out.push({ kind: 'zone', u, v, ms: ms(EFFECT.BURN_MS), what: 'smoulder' });
      break;
    }
    case 'nivra':
      for (const f of left) freezeFor(b, f, ms(EFFECT.FREEZE_MS), true);
      break;
    case 'aurelan': {
      for (const f of left) blindFor(b, f, ms(EFFECT.BLIND_MS), undefined, EFFECT.BLIND_EVERY);
      const king = b.stand ? b.units.filter((x) => x.id === b.stand!.king && x.alive) : [];
      for (const h of [...heroes, ...king]) {
        const amount = Math.min(h.maxHp - h.hp, Math.round(h.maxHp * EFFECT.HEAL));
        if (amount <= 0) continue;
        h.hp += amount;
        out.push({ kind: 'heal', to: h.id, amount, by: EIDOLON_BY });
      }
      break;
    }
    case 'voltara':
      for (const f of left) {
        stunFor(b, f, ms(EFFECT.STUN_MS));
        chillFor(b, f, ms(EFFECT.STUN_MS + EFFECT.SLOW_MS));
      }
      break;
    case 'gorm':
      for (const h of heroes) {
        const until = b.t + ms(EFFECT.GUARD_MS);
        const had = h.auraGuard && h.auraGuard.until > b.t ? h.auraGuard : undefined;
        h.auraGuard = { share: Math.max(EFFECT.GUARD, had?.share ?? 0), until: Math.max(until, had?.until ?? 0) };
        const hp = Math.round(h.maxHp * EFFECT.SHIELD);
        if (!h.shield || h.shield.until <= b.t || h.shield.hp < hp) h.shield = { hp, until: b.t + ms(EFFECT.SHIELD_MS) };
        out.push({ kind: 'mark', to: h.id, by: EIDOLON_BY, what: 'eidolonSkin', ms: ms(EFFECT.GUARD_MS) });
      }
      break;
    case 'vaelkhar':
      // (no rider: his might is in the strike, `mightOf`; each foe he burnt trails a purple wisp a while, a look)
      if (EIDOLON_SHAPES.on) for (const f of left) out.push({ kind: 'mark', to: f.id, by: EIDOLON_BY, what: 'eidolonWisp', ms: ms(6000) });
      break;
  }
}

/** The old riders (EIDOLONS batch 3), kept for the measure behind `RIDERS`. */
function legacyRider(b: Battle, e: Eidolon, struck: readonly Unit[], out: BattleEvent[]): void {
  const left = struck.filter((f) => f.alive);
  const st = b.eidolon!;
  // (RELICS-3: the bound echo, a whole reliquary held: the rider lasts half as long again, and Voltara's gift is half as large again)
  const long = riderLong(b);
  // (STATS batch 6: the herald, the highest CHA among the heroes, makes what the rider leaves last 5% longer a point, `heraldOf`)
  const herald = heraldOf(b.units);
  const ms = (n: number): number => Math.round(n * long * herald);
  switch (e.element) {
    case 'fire': {
      // the foes' half of the board burns (3x3 zones laid edge to edge over it), and the heroes are warmed
      const strongest = Math.max(10, ...heroesOf(b).map((h) => UNITS[h.def].atk * (h.power ?? 1)));
      const dmg = Math.max(6, Math.round(strongest * RIDER.BURN_SHARE));
      const by = heroesOf(b)[0] ?? b.units.find((x) => x.side === 'hero');
      if (by && st.scorched) {
        // (EIDOLON-EPIC: the burn lies on the ground his torrent scorched, the foes' ground in the cone, as the page draws it)
        for (const { u, v } of burnCentres(st.scorched)) {
          b.zones.push({ u, v, side: 'hero', by: by.id, until: b.t + ms(RIDER.BURN_MS), next: b.t + 1000, dmg: Math.max(3, Math.round(dmg * RIDER.CONE_BURN)), eid: true });
          out.push({ kind: 'zone', u, v, ms: ms(RIDER.BURN_MS), what: 'smoulder' });
        }
      } else if (by) {
        const half = Math.ceil(b.board.d / 2);
        for (let v = 1; v < half + 1; v += 3)
          for (let u = 1; u < b.board.w + 1; u += 3) {
            b.zones.push({ u, v, side: 'hero', by: by.id, until: b.t + ms(RIDER.BURN_MS), next: b.t + 1000, dmg, eid: true });
            out.push({ kind: 'zone', u, v, ms: ms(RIDER.BURN_MS) });
          }
      }
      for (const h of heroesOf(b)) h.power = (h.power ?? 1) * RIDER.WARM_MULT;
      st.warmUntil = b.t + ms(RIDER.WARM_MS);
      for (const h of heroesOf(b)) out.push({ kind: 'mark', to: h.id, by: EIDOLON_BY, what: 'eidolonWarm', ms: ms(RIDER.WARM_MS) });
      break;
    }
    case 'ice':
      for (const f of left) {
        if (isBoss(f.def)) chillFor(b, f, ms(RIDER.BOSS_SLOW_MS));
        else freezeFor(b, f, ms(RIDER.FREEZE_MS), true);
      }
      break;
    case 'light': {
      for (const h of heroesOf(b, false)) {
        if (UNITS[h.def].summon || h.owner !== undefined) continue;
        h.alive = true;
        h.hp = Math.max(1, Math.round(h.maxHp * RIDER.RISE));
        h.diedAt = undefined;
        h.busyUntil = b.t + 500;
        cleanse(b, h);
        out.push({ kind: 'revive', by: EIDOLON_BY, to: h.id, hp: h.hp });
      }
      for (const h of heroesOf(b)) {
        const amount = h.maxHp - h.hp;
        h.hp = h.maxHp;
        cleanse(b, h);
        h.shield = { hp: Math.round(h.maxHp * RIDER.SHIELD), until: b.t + ms(RIDER.SHIELD_MS) };
        out.push({ kind: 'heal', to: h.id, amount, by: EIDOLON_BY });
      }
      const king = b.stand && b.units.find((x) => x.id === b.stand!.king && x.alive);
      if (king) {
        const amount = Math.min(king.maxHp - king.hp, Math.round(king.maxHp * RIDER.KING_HEAL));
        king.hp += amount;
        out.push({ kind: 'heal', to: king.id, amount, by: EIDOLON_BY });
      }
      break;
    }
    case 'lightning':
      for (const h of heroesOf(b)) {
        if (!heroKitOf(h)) continue;
        if (ultimateOf(h)) h.charge2 = Math.min(CHARGE_MAX, (h.charge2 ?? 0) + CHARGE_MAX * RIDER.CHARGE * long);
        else h.charge = Math.min(CHARGE_MAX, h.charge + CHARGE_MAX * RIDER.CHARGE * long);
      }
      b.spells.mana = Math.min(MANA_MAX, b.spells.mana + RIDER.MANA * long);
      break;
    case 'earth':
      for (const h of heroesOf(b)) {
        h.guardUntil = Math.max(h.guardUntil ?? 0, b.t + ms(RIDER.SKIN_MS));
        out.push({ kind: 'mark', to: h.id, by: EIDOLON_BY, what: 'eidolonSkin', ms: ms(RIDER.SKIN_MS) });
      }
      for (const f of left) if (isBoss(f.def)) stunFor(b, f, ms(RIDER.BOSS_STUN_MS));
      break;
    case 'dark':
      for (const f of left) {
        if (struckAs(b, f) === 'field') continue;
        f.shield = undefined;
        f.guardUntil = undefined;
        f.hasteUntil = undefined;
        f.auraGuard = undefined;
        f.wardUntil = undefined;
      }
      st.drainUntil = b.t + ms(RIDER.DRAIN_MS);
      // (EIDOLON-EPIC: each foe he burnt trails a thin purple wisp from its shadow for the rider's time; a look, nothing more)
      if (EIDOLON_SHAPES.on) for (const f of left) out.push({ kind: 'mark', to: f.id, by: EIDOLON_BY, what: 'eidolonWisp', ms: ms(RIDER.DRAIN_MS) });
      st.dealt = Object.fromEntries(heroesOf(b).map((h) => [h.id, h.dealt ?? 0]));
      for (const h of heroesOf(b)) out.push({ kind: 'mark', to: h.id, by: EIDOLON_BY, what: 'eidolonDrain', ms: ms(RIDER.DRAIN_MS) });
      break;
  }
}

/** Every tick after a call (from `stepBattle`): the warmth wears off; the drain heals each hero a share of what it dealt since the last tick. */
export function tickEidolon(b: Battle, out: BattleEvent[]): void {
  const st = b.eidolon;
  if (!st || st.called === undefined) return;
  // (EIDOLON-EPIC: a strike's next hit lands on the tick after the last: the page lets one tick through for each)
  if (st.next?.length && b.t > st.called) {
    const e = eidolonById(st.id)!;
    const struck = b.units.filter((x) => st.as?.[x.id] !== undefined).sort((x, y) => x.id - y.id);
    const i = st.hitsDone ?? 1;
    landHit(b, st.next.shift()!, i, out);
    st.hitsDone = i + 1;
    if (!st.next.length) finishStrike(b, e, struck, out);
  }
  if (st.warmUntil !== undefined && b.t >= st.warmUntil) {
    for (const h of b.units) if (h.side === 'hero' && h.id !== b.stand?.king && h.def !== 'decoy') h.power = (h.power ?? 1) / RIDER.WARM_MULT;
    st.warmUntil = undefined;
  }
  if (st.drainUntil !== undefined) {
    const seen = (st.dealt ??= {});
    for (const h of b.units) {
      if (h.side !== 'hero' || h.id === b.stand?.king) continue;
      const now = h.dealt ?? 0;
      const gain = now - (seen[h.id] ?? now);
      seen[h.id] = now;
      if (gain > 0 && h.alive && h.hp < h.maxHp) {
        const amount = Math.min(h.maxHp - h.hp, Math.max(1, Math.round(gain * (RIDER.DRAIN + (st.gift ?? 0) / 2))));
        h.hp += amount;
        out.push({ kind: 'heal', to: h.id, amount, by: EIDOLON_BY });
      }
    }
    if (b.t >= st.drainUntil) {
      st.drainUntil = undefined;
      st.dealt = undefined;
    }
  }
}
