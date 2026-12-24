import type { BattleEvent } from '../sim/battle';

type Slide = Extract<BattleEvent, { kind: 'shove' }>;

/** Gale announces everyone in range before moving them in distance order.
 * Keep individual events as keys so a second cast in one tick gets a fresh trail. */
export function galeLinks(events: readonly BattleEvent[]) {
  if (!events.some(e => e.kind === 'spell' && e.id === 'gale')) return;
  const slides = new Map<BattleEvent, Slide>(), claimed = new Set<Slide>();
  const pending = new Map<number, BattleEvent>();
  let gale = false;
  for (const e of events) {
    if (e.kind === 'spell') {
      pending.clear();
      gale = e.id === 'gale';
    } else if (gale && e.kind === 'spellfx' && e.id === 'gale') {
      pending.set(e.to, e);
    } else if (gale && e.kind === 'shove' && e.how === 'shove') {
      const contact = pending.get(e.to);
      if (contact && e.path.length) {
        slides.set(contact, e);
        claimed.add(e);
        pending.delete(e.to);
      }
    } else if (gale && e.kind === 'slam') {
      pending.delete(e.to);
    } else if (gale && !['saved', 'hit', 'fall', 'wallBreak', 'death', 'stun'].includes(e.kind)) {
      gale = false;
    }
  }
  return { slides, claimed };
}

export const fraction = (t: number) => Math.min(1, Math.max(0, t));
