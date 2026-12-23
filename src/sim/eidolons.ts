// The Eidolons in a fight (EIDOLONS batch 3, docs/notes/eidolons.md; the design is docs/notes/quests-summons-design.md, its last sections
// "The owner's decisions", "Making the Eidolons feel epic" and "The six Eidolons chosen"). Six great beings the keep may call once its War
// Horn is full (`warHorn.ts`): Askel the Cinderhound, Nivra the Rime Wyrm, Aurelan the Lion of Dawn, Voltara the Copper Goddess, Gorm the
// Quarry Titan and Vaelkhar the Dragon King. Called, an Eidolon strikes the whole board at once. The shares are of full health: an
// ordinary foe all of it, an elite or a mid-boss 65%, a last boss 45%, a great being in its own trial 25%; each Eidolon's shape
// (`eidolonShapes.ts`) then takes a multiple of that share by where a foe stands, so an ordinary foe at full health outside the shape
// may be left standing (FIX-PAID measured it: docs/notes/fix-paid-eidolons.md). Then its effect, the thing that makes the choice matter (EIDOLON-RIDERS, docs/notes/eidolon-riders.md: the foes burnt and
// weakened, blinded while the heroes heal, frozen, stunned then slowed; the heroes guarded and shielded; or, Vaelkhar's, the hardest strike).
//
// The page arms a fight with the Eidolon chosen (`armEidolon`) when the horn is full and one is bound; the player's tap is an order
// (`orderEidolon`, through `orders.ts`), applied at the start of the next tick and kept in the fight's log, so a fight still replays from its
// seed, its placing and its orders. Once a fight. Nothing here draws from the fight's streams (`b.rng`, `b.skillRng`) but the effects'
// ailments' saves, as every ailment's: the strike is fixed shares, and every fight without a call plays out exactly as before. Auto never calls it: no bot, auto-replay or balance
// tool touches it unless told to (`tools/balance.ts --eidolon <wave>`).
//
// Pure rules: no Pixi, no DOM, no randomness.

import { nemStrike } from './nemesisTraits';
import type { Battle, BattleEvent, Unit } from './battle';
import { SEVENTH } from './seventh';
import { isBoss } from './foes';
import { ELITE_FOES } from './eliteFoes';
import { UNITS } from './units';
import { blindFor, burnFor, chillFor, cleanse, freezeFor, stunFor, weakFor } from './ailments';
import { atkOf } from './battle';
import { riderLong } from './relicFight';
import { fallenHeroes, raiseFree } from './lives';
import { heraldOf } from './statRest';
import { coneGround, EIDOLON_SHAPES, burnCentres, strikeShape, type EidolonAim, type ShapeHit } from './eidolonShapes';

export { SEVENTH };

/** An Eidolon's element (the names the page's effects use: `fxRules.ts` `Element`). */
export type EidolonElement = 'fire' | 'ice' | 'light' | 'lightning' | 'earth' | 'dark' | 'spirit';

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
  /** DUCHESS-EIDOLON: it does not speak: its lines are what is heard, told and never quoted. */
  told?: true;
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
    rider: 'Every foe left burns for 6s and is weakened, 45% less attack, for 10s (a boss for half)',
    line: 'Little keep. You blew, and I ran. Point me at them.',
    lines: ['Point. I run. They burn.', 'The horn. I was listening for it.', 'Stay behind me, little ones.'],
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
    rider: 'Every foe left is blinded for 7s (a boss for half), its attacks missing; every hero is healed half its health, up to full',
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
    rider: 'Every foe left is stunned for 2.5s, then slowed for 6s (a boss for half)',
    line: 'You left the door open for me. I am coming down.',
    lines: ['Tick. Tock. Strike.', 'The storm is in my hand. Look away.', 'Stand close to me. It will not touch you.'],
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
    lines: ['You stand on me. You always have.', 'Slow to wake. Hard to stop.', 'Hold on to me. The hill is moving.'],
  },
  {
    id: 'vaelkhar',
    name: 'Vaelkhar',
    title: 'the Dragon King',
    element: 'dark',
    attack: 'Crown of Night',
    beats: ['The sun goes dark', 'He descends', 'A torrent of black fire', 'The void collapses'],
    rider: 'His strike falls the hardest of the six: a fifth harder on elites and bosses',
    line: 'Kneel, little king. Then stand, and watch.',
    lines: ['The sun bows. So will they.', 'You called for a king. You have one.', 'Darkness is only a crown I wear.'],
  },
];

/** The seventh: Duchess, the goat of the keep, who carried its dead and its grief over the hill before there were walls. She only bleats. */
export const DUCHESS_EIDOLON: Eidolon = {
  id: 'duchess',
  name: 'Duchess',
  title: 'the Burden-Bearer',
  element: 'spirit',
  attack: 'The Long Carry',
  beats: ['The bells stop', 'She takes it from them', 'She lowers her head', 'All of it, at once'],
  rider: 'Lifts every ailment from your heroes, raises one who is down for no life, and gives back 40% of the health they have lost. What she takes falls on the foes: the worse things are, the harder she strikes',
  told: true,
  line: 'Every bell in the keep has stopped.',
  lines: ['A low bleat. The windows hum.', 'It smells of thyme.', 'She has come up beside them.'],
};
const ALL_SEVEN: readonly Eidolon[] = [...EIDOLONS, DUCHESS_EIDOLON];

/** The Eidolons the game has now: the six, and Duchess while her switch is on. */
export const eidolons = (): readonly Eidolon[] => (SEVENTH.on ? ALL_SEVEN : EIDOLONS);
export const eidolonIds = (): readonly string[] => eidolons().map((e) => e.id);
/** The six's ids (what a keep could hold before the seventh). */
export const EIDOLON_IDS: readonly string[] = EIDOLONS.map((e) => e.id);
export const eidolonById = (id: string | undefined): Eidolon | undefined => eidolons().find((e) => e.id === id);
/** "Askel, the Cinderhound". */
export const eidolonFullName = (e: Eidolon): string => `${e.name}, ${e.title}`;

/** The strike's shares of full health (the owner's numbers). */
export const STRIKE = {
  /** An ordinary foe: all of it (it falls). */
  FIELD: 1,
  /** An elite (the Nemesis War's named elites) or a mid-boss. */
  ELITE: 0.65,
  /** A last boss (an army's, the daily's boss of the day, a quest battle's). */
  BOSS: 0.45,
  /** A great being in its own trial (they are of a kind). */
  BEING: 0.25,
};
/** EIDOLON-RIDERS (docs/notes/eidolon-riders.md): the owner's effect for each Eidolon, left after its strike, in the game's own statuses
 *  (they replaced the first riders: the warmth, the rising, the charge, stone skin and the drain). */
export const EFFECT = {
  /** Askel: every foe left burns (a tick every half second, this share of the strongest hero's attack) and is weakened (its attack cut to
   *  this share) a while. */
  BURN_MS: 6000,
  BURN_SHARE: 0.14,
  WEAK_MS: 10000,
  WEAK_MULT: 0.55,
  /** Aurelan: every foe left blinded (every `BLIND_EVERY`th blow or skill it aims at a hero misses: 1, every one) a while; every hero healed this share of its health, up
   *  to full (the director's reading of "halfway": up to half its max HP, not half of what it is missing). */
  BLIND_MS: 7000,
  BLIND_EVERY: 1,
  HEAL: 0.5,
  /** Nivra: every foe left frozen (a boss's hold goes through the boss rules, as every hold does). */
  FREEZE_MS: 5000,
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
  /** Duchess, before her strike: every hero standing gets back this share of the health it has lost, and the hero longest down stands up at this
   *  share of its health, for no life. (Every ailment on the heroes is lifted too.) */
  CARRY_HEAL: 0.4,
  CARRY_RISE: 0.5,
};

/** The multiple on an Eidolon's strike shares: Vaelkhar's might (a tenth more with the Heart's gift, VAELKHAR-HEART), else 1. */
export const mightOf = (b: Battle, id: string): number => (id === 'vaelkhar' ? EFFECT.MIGHT * (1 + (b.eidolon?.gift ?? 0)) : 1);

/** How a struck foe is counted. */
export type Struck = 'field' | 'elite' | 'boss' | 'being';
export const SHARE: Record<Struck, number> = { field: STRIKE.FIELD, elite: STRIKE.ELITE, boss: STRIKE.BOSS, being: STRIKE.BEING };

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
  /** VAELKHAR-HEART: the gift for returning his Heart (`vaelkharHeart.ts`): his strike's might is this share the larger. */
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

/** Whether this fight's horn has been blown: an Eidolon called, or its call given and its strike still to come (its film playing). */
export const hornBlown = (b: Battle): boolean => !!b.eidolon && (b.eidolon.called !== undefined || !!b.orders?.some((o) => o.kind === 'eidolon'));

/** How a foe is struck: a great being in its own trial, a boss (a mid-boss counts as an elite), an elite, or ordinary. */
export function struckAs(b: Battle, u: Unit): Struck {
  const boss = isBoss(u.def);
  if (boss && b.eidolon?.trial) return 'being';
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
  // (DUCHESS-EIDOLON: what the heroes have lost is weighed first, then taken off them; her strike lands on the next tick, `strikeShape`)
  const lost = e.id === 'duchess' ? lostShare(b) : 0;
  if (e.id === 'duchess') carry(b, out);
  // (the foes on the board now, in a fixed order; those still to come (a queue, a wave's later spawns) are not touched)
  const foes = b.units.filter((x) => x.alive && x.side === 'foe').sort((x, y) => x.id - y.id);
  if (EIDOLON_SHAPES.on) {
    // (EIDOLON-EPIC: the strike's own shape: the first hit now, any more one a tick after another, the rider after the last)
    const shape = strikeShape(b, e.id, aim, lost);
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
  effect(b, e, foes, out);
  out.push({ kind: 'eidolon', id: e.id, phase: 'done' });
  return true;
}

/** Duchess: the share of its health the party has lost, 0 (whole) to 1 (nearly beaten): a fallen hero has lost all of it. */
export function lostShare(b: Battle): number {
  const party = [...heroesOf(b).filter((h) => h.owner === undefined && !UNITS[h.def]?.summon), ...fallenHeroes(b)];
  const max = party.reduce((a, h) => a + h.maxHp, 0);
  return max > 0 ? 1 - party.reduce((a, h) => a + (h.alive ? Math.min(h.hp, h.maxHp) : 0), 0) / max : 0;
}

/** Duchess takes the heroes' burdens: every ailment lifted, a share of the health lost given back, and the hero longest down on its feet. */
function carry(b: Battle, out: BattleEvent[]): void {
  const down = fallenHeroes(b).sort((x, y) => (x.diedAt ?? 0) - (y.diedAt ?? 0) || x.id - y.id)[0];
  for (const h of heroesOf(b)) {
    cleanse(b, h);
    const amount = Math.round((h.maxHp - h.hp) * EFFECT.CARRY_HEAL);
    if (amount <= 0) continue;
    h.hp += amount;
    out.push({ kind: 'heal', to: h.id, amount, by: EIDOLON_BY });
  }
  if (down) raiseFree(b, down, EFFECT.CARRY_RISE, out);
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
  // (FIX-PAID: Vaelkhar's rider is his strike, which has no time for his hoard's bound echo to lengthen; it lengthens what his strike
  //  does leave, the chains that pin each foe left standing. Gorm's launch is his strike's, not his rider's: his guard is lengthened below)
  const long = e.id === 'vaelkhar' ? riderLong(b) : 1;
  for (const h of st.holds ?? []) {
    const f = b.units.find((x) => x.id === h.id);
    if (f?.alive) stunFor(b, f, Math.round(h.ms * long));
  }
  st.next = st.as = st.holds = st.hitsDone = undefined;
  effect(b, e, struck, out);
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

/** The heroes the riders help: placed heroes and their summons alike, never a decoy. */
const heroesOf = (b: Battle, alive = true) => b.units.filter((x) => x.side === 'hero' && x.alive === alive && x.def !== 'decoy');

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
      for (const h of heroes) {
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
        // (FIX-PAID: `own`, so an aura of the same share that ticks after does not cut the ten seconds to its own second, `toolkit/auras.ts`)
        h.auraGuard = { share: Math.max(EFFECT.GUARD, had?.share ?? 0), until: Math.max(until, had?.until ?? 0), own: true };
        const hp = Math.round(h.maxHp * EFFECT.SHIELD);
        if (!h.shield || h.shield.until <= b.t || h.shield.hp < hp) h.shield = { hp, until: b.t + ms(EFFECT.SHIELD_MS) };
        out.push({ kind: 'mark', to: h.id, by: EIDOLON_BY, what: 'eidolonSkin', ms: ms(EFFECT.GUARD_MS) });
      }
      break;
    case 'duchess':
      // (hers is done before the strike, `carry`)
      break;
    case 'vaelkhar':
      // (no rider of his own: his might is in the strike, `mightOf`, and his chains' hold is laid in `finishStrike`; each foe he burnt
      //  trails a purple wisp a while, a look)
      if (EIDOLON_SHAPES.on) for (const f of left) out.push({ kind: 'mark', to: f.id, by: EIDOLON_BY, what: 'eidolonWisp', ms: ms(6000) });
      break;
  }
}

/** Every tick after a call (from `stepBattle`): a shaped strike's next hit, and after the last of them the effect. */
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
}
