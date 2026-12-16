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

export function quakePose(t: number, still: boolean) {
  const spread = still ? 1 : 1 - (1 - fraction(t / 165)) ** 3;
  return {
    spread,
    crack: fraction(t / 55) * fraction((1370 - t) / 800),
    burst: fraction((t - 42) / 72) * fraction((545 - t) / 340),
    done: t >= 1370,
  };
}

export function galePose(t: number, ms: number, still: boolean) {
  const head = ms && !still ? fraction(t / ms) : 1;
  const tail = ms && !still ? fraction((t - 235) / ms) : 1;
  return {
    head, tail,
    curl: fraction(t / 80) * fraction((ms + 370 - t) / 370),
    ring: fraction(t / 110) * fraction((ms + 590 - t) / 465),
    done: t >= ms + 790,
  };
}
