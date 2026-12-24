// The painted magic's rows, and the beat of a chain of lightning.

export const MAGIC_ROWS = ['bolt', 'leaves', 'sun', 'venom', 'flame'] as const;

/** Follow the order of actual contacts: the fork leaves just before the next spark, with no stagger for reduced motion. */
export function chainStep(index: number, still: boolean) {
  const delay = still ? 0 : Math.min(index, 5) * 80;
  return { delay, arcDelay: Math.max(0, delay - 42) };
}
