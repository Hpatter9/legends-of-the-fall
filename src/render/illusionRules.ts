// Presentation only. Distinguish the king's teleport from another hero's blink in the same tick.
import type { BattleEvent } from '../sim/battle';

export function royalBlink(events: readonly BattleEvent[], i: number): boolean {
  const before = events[i - 1], move = events[i], after = events[i + 1];
  return move?.kind === 'blink' && before?.kind === 'spell' && before.id === 'blink' &&
    after?.kind === 'spellfx' && after.id === 'blink' && after.to === move.by;
}
