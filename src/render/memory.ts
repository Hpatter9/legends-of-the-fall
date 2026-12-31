// IPHONE-MEMORY (docs/notes/iphone-memory.md): whether this device is short of memory, read once from the browser (the rules are
// `memoryRules.ts`).
import { lowMemory } from '../memoryRules';
import { leanAfterDeath } from '../pageDied';

let low: boolean | undefined;
/** Whether this device is short of memory (an iPhone or iPad, one reporting 4 GB or less, or one that has just closed the page: BEGIN-CRASH). */
export function memoryLow(): boolean {
  if (low === undefined) {
    try {
      low = leanAfterDeath() || lowMemory({ ua: navigator.userAgent, touchPoints: navigator.maxTouchPoints, deviceMemory: (navigator as { deviceMemory?: number }).deviceMemory });
    } catch {
      low = false;
    }
  }
  return low;
}
