// The painted magic's rows, the two of the king's spells that keep theirs, and the beat of a chain of lightning.

import type { SpellId } from '../sim/spells';
import { BODY } from './onFighterRules';

export const MAGIC_ROWS = ['bolt', 'leaves', 'rift', 'sun', 'venom', 'flame'] as const;

export interface MagicHit {
  shape: typeof MAGIC_ROWS[number];
  width: number;
  ms: number;
}
/** Hex's rift behind the hexed and Smite's pillar out of the sky. Widths are world pixels. */
export const MAGIC_SPELL = {
  hex: { shape: 'rift', width: 95, ms: 690 },
  smite: { shape: 'sun', width: 130, ms: 530 },
} as const satisfies Partial<Record<SpellId, MagicHit>>;

/** Only the first two poses may cross the fighter, for at most the usual flash. Once it ends the third and fourth break up at their own rate. */
export function magicTiming(ms: number, still: boolean) {
  const flash = still ? 0 : Math.min(BODY.FLASH_MS, ms / 2);
  return { flash, tail: still ? Math.min(ms, 360) : ms - flash };
}

/** Follow the order of actual contacts: the fork leaves just before the next spark, with no stagger for reduced motion. */
export function chainStep(index: number, still: boolean) {
  const delay = still ? 0 : Math.min(index, 5) * 80;
  return { delay, arcDelay: Math.max(0, delay - 42) };
}
