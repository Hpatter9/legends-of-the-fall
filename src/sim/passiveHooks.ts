// KING-FIRST 9, the spell passives: what a passive leaves on a fighter, and the hooks the fight's blows call (`battle.ts` `hurt`). The hooks
// are filled by `spellPassiveFx.ts` as it loads (as `spellHook` is by the trait perks), so the blow's code needs no import of the spells'.
// Every hook is called only once a passive has been cast in the fight (`Battle.spells.pv`): a fight without one plays as it always has.

import type { Battle, BattleEvent, Unit } from './battle';

/** What a spell passive leaves on a fighter (each until its time). */
export interface UnitPv {
  /** Shatter Guard: the shield bursts when it breaks, for this much. */
  burst?: number;
  /** Shared Shield: the pool this hero draws on. */
  pool?: number;
  /** Bulwark Reflex: the first blow taken is blocked and struck back. */
  block?: number;
  /** Iron Statue: no harm, no action. */
  statue?: number;
  /** Thorned Iron: half of the harm taken is dealt back. */
  reflect?: number;
  /** Shared Burden: a blow is spread over every hero. */
  burden?: number;
  /** Second Wind: the harm taken while it lasts, healed by half at its end. */
  wind?: { until: number; took: number };
  /** Defiance: held at 1, its blows land twice as hard. */
  defy?: number;
  /** Phoenix Bond: falling, it rises at once with half its health. */
  bond?: number;
  /** Cauterise: its blows set their foes burning. */
  cauter?: number;
  /** Mirage Haze: the foes' blows on it miss every other time (the count). */
  haze?: { until: number; n: number };
  /** Scorching Haze: the foes that strike it burn. */
  scorch?: number;
  /** Haze Trail: it takes a quarter less. */
  trail?: number;
  /** Lifeline: the link it shares harm through. */
  link?: { id: number; until: number };
  /** On a foe: Smoke and Blinding Radiance: its blows miss every `every`th (the count). */
  daze?: { until: number; every: number; n: number };
  /** On a foe: Kindled Weakness (while it burns) and Open Wound: it takes this much more from the heroes. */
  frail?: { until: number; mult: number; burning?: true };
  /** On a foe: Martyr's Light: when it falls, every hero heals. */
  martyr?: true;
  /** On a foe: Spreading Ember: its burn leaps on (when it falls, or at this time). */
  ember?: number;
  /** On a foe: Spreading Venom: its poison leaps on when it falls. */
  venom?: true;
  /** On a foe: Shed Skin: the king has a mana back if it falls by this time. */
  shed?: number;
}

/** A passive's work to come: what, when, where, how strong (read by `tickPassives`). */
export interface Later {
  at: number;
  what: string;
  u?: number;
  v?: number;
  /** A count (the echo's turn, the ring's step...). */
  n?: number;
  /** A fighter it follows or acts on. */
  to?: number;
  pow?: number;
  until?: number;
}
/** Tiles a passive watches: a hedge, a wall to burst, cracked or burning ground (tiles as `v * w + u`). */
export interface Zone {
  kind: 'hedge' | 'backdraft' | 'crack' | 'burn';
  tiles: number[];
  until: number;
  pow: number;
  /** The next time it bites (burning and cracked ground bite once a second). */
  next?: number;
  /** Which tile each foe stood on last tick (a crossing is a step onto it), and how often each has crossed. */
  on?: Record<number, number>;
  count?: Record<number, number>;
}
/** What the passives keep through a fight (`Battle.spells.pv`), made by the first cast with one. */
export interface PassiveState {
  later: Later[];
  pools: { id: number; hp: number; until: number }[];
  zones: Zone[];
  /** Rolling Rally: who holds it, until when. */
  rolling?: { to: number; until: number };
  nextId: number;
}

export interface PassiveHooks {
  /** A blow about to land (after the strikers' and the struck's own changes): what is left of it, 0 for none. */
  taken?: (b: Battle, by: Unit, to: Unit, dmg: number, src: string, splash: boolean, out: BattleEvent[]) => number;
  /** A blow reaching a hero who draws on a shared shield: what is left of it after the pool. */
  pool?: (b: Battle, to: Unit, dmg: number) => number;
  /** A shield broke (Shatter Guard). */
  broke?: (b: Battle, to: Unit, held: number, out: BattleEvent[]) => void;
  /** A blow has landed for this much. */
  landed?: (b: Battle, by: Unit, to: Unit, dmg: number, out: BattleEvent[]) => void;
  /** It would fall: true if a passive holds it up. */
  spare?: (b: Battle, to: Unit, out: BattleEvent[]) => boolean;
  /** It fell, to this striker. */
  fell?: (b: Battle, by: Unit, to: Unit, out: BattleEvent[]) => void;
}
export const passiveHooks: PassiveHooks = {};
