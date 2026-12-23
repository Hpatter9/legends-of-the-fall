// STAMINA on the page, its pure words (docs/notes/stamina.md): no DOM, so the tests can read it. The rules are `src/sim/stamina.ts`'s.

import { STAMINA, type RefillKind } from './sim/stamina';
import type { Product } from './iapRules';

/** A wait in words: "4 m 05 s" under an hour, "2 h 15 m" from there. */
export function waitWords(ms: number): string {
  const s = Math.max(1, Math.ceil(ms / 1000));
  if (s < 3600) return `${Math.floor(s / 60)} m ${String(s % 60).padStart(2, '0')} s`;
  const m = Math.ceil(s / 60);
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} m`;
}
/** The card's two lines on what comes back: when the next, when a full bar. */
export const waitLines = (n: number, w: { next: number; full: number }): string[] =>
  n > STAMINA.CAP ? [`Above a full bar. It comes back again below ${STAMINA.CAP}.`] : n === STAMINA.CAP ? ['The bar is full.'] : [`Next in ${waitWords(w.next)}`, `Full in ${waitWords(w.full)}`];
/** What the run asked for, when the card opens because there is too little. */
export const shortLine = (cost: number, have: number): string => `This run needs ${cost} stamina to begin. You have ${have}.`;
/** A refill's lines: what is left today, or what the purse still wants. */
export function refillLine(kind: RefillKind, left: number, stock: number, short: number | null): string {
  if (short === null) return 'None left today';
  if (short > 0) return `Need ${short.toLocaleString('en-GB')} more ${kind === 'crowns' ? (short === 1 ? 'crown' : 'crowns') : short === 1 ? 'raven' : 'ravens'}`;
  return `${left} of ${stock} left today`;
}

/** The refill for real money: written ready, NOT on sale. The paid Shop is held, so it stands outside its list (`PRODUCTS` in `iapRules.ts`),
 *  where nothing shows or sells it. To sell it: a `stamina` kind and grant there (`giveStamina`), its price and art, and this line in the list. */
export const STAMINA_PACK: Omit<Product, 'kind'> & { kind: 'stamina'; stamina: number } = {
  id: 'stamina_draught', kind: 'stamina', name: 'Stamina refill', stamina: 120, consumable: true, usd: 0.99, art: 'shop_stamina', ready: false,
};
