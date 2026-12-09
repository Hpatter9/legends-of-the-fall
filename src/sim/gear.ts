// Gear: one weapon, one armour and one charm for a hero, each a few percent of hp or attack. It drops from boss
// stages (always), chests and the merchant, sits in the run's pack until a hero is given it, and stays with that hero
// for the run (a hero lost in a merge hands it back to the pack). Pure rules: no Pixi, no DOM.
//
// SEVEN-SLOT GEAR batch 4 (docs/notes/run-gear.md): a run started since then finds runes instead (`runGear.ts`). The same `Gear`
// carries such a find through the events, shops and prizes, with the rune on it (`rune`) and no hp or attack of its own, so every
// source hands it out at the same moment as before. The simple gear here stays only for the runs saved before the runes, which
// finish on the old rules.

import type { Boost } from './battle';
import type { Rng } from './rng';
import { runeName, runeText, type Rune } from './runes';

export type Slot = 'weapon' | 'armour' | 'charm';
export const SLOTS: readonly Slot[] = ['weapon', 'armour', 'charm'];
export const MAX_TIER = 3;

export interface Gear {
  /** Never reused in a run. */
  id: number;
  slot: Slot;
  /** 1 to 3; also picks the icon. */
  tier: number;
  name: string;
  /** Multipliers added to a hero's: +0.08 is +8%. */
  hp: number;
  atk: number;
  /** SEVEN-SLOT GEAR batch 4: a rune, in a run that finds runes (its name is the rune's; `hp` and `atk` are then 0: `runes.ts`). */
  rune?: Rune;
}

const NAMES: Record<Slot, readonly string[]> = {
  weapon: ['Iron Blade', 'Steel Blade', 'Dark Edge'],
  armour: ['Leather Coat', 'Mail Coat', 'Silver Plate'],
  charm: ['Jade Charm', 'Sun Charm', 'Prism Charm'],
};

/** A piece of gear: weapons give attack, armour hp, charms a little of both. */
export function makeGear(id: number, slot: Slot, tier: number): Gear {
  const t = Math.max(1, Math.min(MAX_TIER, Math.floor(tier)));
  return {
    id,
    slot,
    tier: t,
    name: NAMES[slot][t - 1],
    hp: slot === 'armour' ? 0.08 * t : slot === 'charm' ? 0.03 * t : 0,
    atk: slot === 'weapon' ? 0.08 * t : slot === 'charm' ? 0.03 * t : 0,
  };
}

/** A random piece for a stage: the slot from the stream, the tier rising with the stage (one more for a boss drop). */
export function dropGear(rng: Rng, id: number, stage: number, bonusTier = 0): Gear {
  return makeGear(id, SLOTS[rng.int(0, SLOTS.length - 1)], 1 + Math.floor((stage - 1) / 8) + bonusTier);
}

export const gearText = (g: Gear) => (g.rune ? runeText(g.rune) : [g.atk ? `+${Math.round(g.atk * 100)}% attack` : '', g.hp ? `+${Math.round(g.hp * 100)}% hp` : ''].filter(Boolean).join(', '));

/** A rune carried as run gear (`rune`): its id is the rune's, the slot the one its source drew, its tier its level (at most `MAX_TIER`). */
export const runeGear = (r: Rune, slot: Slot): Gear => ({ id: r.id, slot, tier: Math.max(1, Math.min(MAX_TIER, r.lv)), name: runeName(r), hp: 0, atk: 0, rune: r });

/** What a hero's gear (a slot map, maybe absent) multiplies its hp and attack by. */
export function gearBoost(gear?: Partial<Record<Slot, Gear>>): Boost {
  let hp = 1;
  let atk = 1;
  for (const s of SLOTS) {
    hp += gear?.[s]?.hp ?? 0;
    atk += gear?.[s]?.atk ?? 0;
  }
  return { hp, atk };
}
