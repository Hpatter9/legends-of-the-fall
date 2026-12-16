// The named legends a save was given (SEVEN-SLOT GEAR batch 2, docs/notes/gear-runes-design.md section 3; the pieces themselves are in
// `legendBases.ts`). Each was found once, as a Legendary piece in the stash, and remembered (`Meta.legends`). With the gear gone
// (KEPT-RELICS 4 and 5) none is found any more: a save's record is read as it loads, untouched, and paid back once (`gearGone.ts`);
// their verses stay in the codex as story (`codexLegends`). Pure rules: no Pixi, no DOM, no randomness.

import { LONG_ROAD } from './roadSave';
import { EQUIP_BASES, LEGEND_LIST } from './equipBases';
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

/** The named pieces whose only source left the game with the Calamity (the old spire's act guardians', the Calamity's, Vaelkhar's heart, his
 *  chain having opened with the Calamity cleared, and the Unwritten Book, whose quest needed it: CALAMITY-GONE). LONG-ROAD 4 gave each a
 *  source again, a waystone of the Long Road (`roadPrizes.ts`), so they have none only with the road off. */
export const SOURCELESS_LEGENDS: readonly string[] = ['helmSevenWinters', 'ferrymansCoat', 'wyrmhideVaelkhar', 'unwrittenBook', 'sevenLeagueBoots', 'ashwalkerSabatons'];

/** Every piece with no source just now: none while the Long Road is on, whose waystones give them all (LONG-ROAD 2 and 4, `roadPrizes.ts`);
 *  with it off, Gravesong (found only at a wave of the old endless mode, STAND-GONE) and those above. */
export const sourcelessLegends = (): readonly string[] => (LONG_ROAD.on ? [] : ['gravesong', ...SOURCELESS_LEGENDS]);

/** Whether a legend is listed in the codex: one with no source left is not, unless the save found it. */
export const legendShown = (id: string, found: boolean): boolean => found || !sourcelessLegends().includes(id);

/** The codex's Legends tab (KEPT-RELICS 5, the owner's wish that the legends' verses stay as story with the gear gone): every named legend,
 *  its name and all four verses, none waiting on renown or a source; one with no source left only for a save given it while the gear was
 *  kept (`legendShown`). */
export const codexLegends = (m: Pick<Meta, 'legends'>): LegendStory[] =>
  LEGEND_LIST.filter((l) => legendShown(l.id, m.legends?.[l.id] !== undefined)).map((l) => ({ id: l.id, name: l.name, verses: l.legend!.verses }));
