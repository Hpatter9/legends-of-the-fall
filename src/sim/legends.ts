// The named legends a save was given (SEVEN-SLOT GEAR batch 2, docs/notes/gear-runes-design.md section 3; the pieces themselves are in
// `legendBases.ts`). Each was found once, as a Legendary piece in the stash, and remembered (`Meta.legends`). With the gear gone
// (KEPT-RELICS 4 and 5) none is found any more: a save's record is read as it loads, untouched, and paid back once (`gearGone.ts`);
// their verses stay in the codex as story (`codexLegends`). Pure rules: no Pixi, no DOM, no randomness.

import { EQUIP_BASES, LEGEND_LIST } from './equipBases';
import { legendShown } from './hiddenModes';
import type { Meta } from './meta';

/** Saved legends held that are sane: a known legend id and a piece id. */
export function readLegends(raw: unknown): Record<string, number> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Record<string, number> = {};
  for (const [id, n] of Object.entries(raw as Record<string, unknown>)) if (EQUIP_BASES[id]?.legend && typeof n === 'number' && Number.isFinite(n)) out[id] = n;
  return Object.keys(out).length ? out : undefined;
}

/** A legend as the codex tells it: its name and its story, every verse. */
export interface LegendStory {
  id: string;
  name: string;
  verses: readonly string[];
}

/** The codex's Legends tab (KEPT-RELICS 5, the owner's wish that the legends' verses stay as story with the gear gone): every named legend,
 *  its name and all four verses, none waiting on renown or a source. A legend of a hidden mode is not listed until the mode is back
 *  (FIRST-HOUR 2, `legendShown`), unless the save was given it while the gear was kept. */
export const codexLegends = (m: Pick<Meta, 'legends'>): LegendStory[] =>
  LEGEND_LIST.filter((l) => legendShown(l.id, m.legends?.[l.id] !== undefined)).map((l) => ({ id: l.id, name: l.name, verses: l.legend!.verses }));
