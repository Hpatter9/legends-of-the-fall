// CASTLE-GATES (docs/notes/castle-gates.md): the king's seal in a run, as rules (pure: no DOM). The relics stay hidden in the fight (the
// owner's call); one seal in the top bar stands for them, on the deploy and in the fight. A tap shows the three the fight carries and what
// each has done this fight, read from the fight's own `{ kind: 'kept' }` events.
// RELIC-PULSE (docs/notes/relic-pulse.md): nothing shows on the board when a relic acts (the owner: "it doesn't need to appear over the
// units heads. Just have it pulse once up top and the number count goes up"). The seal pulses once a tick that holds a relic's trigger, and
// its badge counts every trigger this fight, the three together (`procsIn`); a relic that acts once as the fight starts, its numbers set
// for the whole fight ("Since the start"), is no trigger and neither pulses nor counts.

import type { BattleEvent } from './sim/battle';
import { KEPT, type KeptId } from './sim/keptRelics';

/** What each relic has done this fight: how many times it acted. */
export type SealTally = Partial<Record<KeptId, number>>;

/** Count the relics' acts in a tick's events. */
export function tallyKept(t: SealTally, events: readonly BattleEvent[]): SealTally {
  for (const e of events) if (e.kind === 'kept') t[e.id] = (t[e.id] ?? 0) + 1;
  return t;
}

/** The relics that act once, as a fight starts (`keptStart` in `sim/keptFight.ts`): their work is done for the whole fight. */
export const AT_START: ReadonlySet<KeptId> = new Set<KeptId>(['squireSignet', 'barracksQuilt', 'greatEmber', 'scribeInkwell', 'kinshipCord']);

/** What the seal's card says a relic has done this fight: "Since the start", "Once", "×4", or "Not yet" (a relic waits for its moment:
 *  a fall, a kill, the Decree). On the deploy, before the fight, "Ready". */
export function sealLine(id: KeptId, n: number, fighting: boolean): string {
  if (!fighting) return 'Ready';
  if (!n) return 'Not yet';
  if (AT_START.has(id)) return 'Since the start';
  return n === 1 ? 'Once' : `×${n}`;
}

/** The seal's words for a screen reader and its title: "The king's relics: Squire's Signet, Barracks Quilt, Blooded Whetstone · 4 acted
 *  this fight" (the badge's number is the triggers; the three carried are named here and on the card). */
export const sealLabel = (ids: readonly KeptId[], procs = 0): string =>
  `${ids.length ? `The king's relics: ${ids.map((id) => KEPT[id].name).join(', ')}` : "The king's relics"} · ${procs === 1 ? '1 acted' : `${procs} acted`} this fight`;

// ---- the pulse

/** A tick's relic triggers: how many (the badge rises by them), and the first that fired (the pulse wears its rarity's colour). A relic
 *  that acts as the fight starts (`AT_START`: its numbers set for the whole fight) is not counted. Many in one tick are one pulse. */
export function procsIn(events: readonly BattleEvent[]): { n: number; first: KeptId | null } {
  let n = 0;
  let first: KeptId | null = null;
  for (const e of events) {
    if (e.kind !== 'kept' || AT_START.has(e.id)) continue;
    n++;
    first ??= e.id;
  }
  return { n, first };
}

/** The badge's number: every trigger this fight, the three together (the start relics' acts are not triggers). */
export const procTotal = (t: SealTally): number => (Object.entries(t) as [KeptId, number][]).reduce((n, [id, k]) => n + (AT_START.has(id) ? 0 : k), 0);

/** How long the seal's pulse lasts (`krSealPulse` in keptRelics.css): a quick glow and swell, done before the next tick's could matter. */
export const PULSE_MS = 420;
