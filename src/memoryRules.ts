// IPHONE-MEMORY (docs/notes/iphone-memory.md): whether the game runs on a device short of memory, and what it loads there. Safari on an
// iPhone throws a tab away in the background, or stops it mid-fight, well before Chrome on a phone would (a tab is allowed roughly 1 to
// 1.5 GB on a recent iPhone, less on an older one); the game held over a gigabyte. On such a device the painted spell atlases load at
// half size (a quarter of the memory, on the graphics card and as a decoded picture) and the foes draw from their 1x sheets, not the ones
// painted again at twice the density.
// Pure rules: no Pixi, no DOM.
import { isIOS } from './storageRules';

/** What the page knows of the device. */
export interface DeviceFlags {
  ua: string;
  /** `navigator.maxTouchPoints` (an iPad on iPadOS says "Macintosh"). */
  touchPoints?: number;
  /** `navigator.deviceMemory` (GB, rounded down to a power of two; Chrome only), where the browser gives it. */
  deviceMemory?: number;
}

/** A device reporting this much memory or less (GB) is short of it. */
export const LOW_MEMORY_GB = 4;

/** Whether the device is short of memory: every iPhone and iPad (Safari's limit per tab, whatever the phone), and any device reporting
 *  `LOW_MEMORY_GB` or less. */
export function lowMemory(f: DeviceFlags): boolean {
  return isIOS(f) || (typeof f.deviceMemory === 'number' && f.deviceMemory > 0 && f.deviceMemory <= LOW_MEMORY_GB);
}

/** A painted spell atlas's address: its half-size copy on a device short of memory (`tools/iphone-memory/half.py`). */
export const spellAtlasUrl = (session: string, low: boolean): string => (low ? `fx/spells/half/${session}.webp` : `fx/spells/${session}.webp`);
/** The painted battle effects' sheet, the same way (BATTLE-FX; `tools/battle-fx/paint.py` writes both). */
export const brushSheetUrl = (low: boolean): string => (low ? 'fx/brush/half.webp' : 'fx/brush/brush.webp');
/** The great shots' sheet (HEAVY-SHOTS; `tools/battle-fx/heavy.py` writes both). */
export const heavySheetUrl = (low: boolean): string => (low ? 'fx/brush/heavy-half.webp' : 'fx/brush/heavy.webp');
/** The resolution a spell atlas is loaded at: 0.5 for the half copy, so its parts' frames keep the full atlas's places. */
export const spellAtlasRes = (low: boolean): number => (low ? 0.5 : 1);
/** Whether the foes painted again at twice the density draw from those sheets (FOE-HIRES-WIRE): not on a device short of memory. */
export const hiresFoes = (low: boolean): boolean => !low;
