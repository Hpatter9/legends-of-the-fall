// ROAD-BOONS (docs/notes/road-boons.md): the codex's Boons tab as rows (pure): the Long Road's Boons grouped by the Eidolon's hoard they
// belong to, then the Storied ones, each found or not.

import { relicText, RELICS } from './sim/relics';
import { SET_IDS, SETS } from './sim/relicSets';
import { ROAD_BOON_IDS } from './sim/roadBoons';

export interface BoonRow {
  id: string;
  name: string;
  text: string;
  found: boolean;
}

/** The tab's groups: each hoard's three, then the Storied Boons. */
export function boonRows(found: readonly string[]): { head: string; rows: BoonRow[] }[] {
  const row = (id: string): BoonRow => ({ id, name: RELICS[id]?.name ?? id, text: relicText(id), found: found.includes(id) });
  const hoards = SET_IDS.filter((s) => SETS[s].eidolon).map((s) => ({ head: SETS[s].name, rows: SETS[s].relics.filter((id) => ROAD_BOON_IDS.includes(id)).map(row) }));
  const storied = ROAD_BOON_IDS.filter((id) => RELICS[id]?.rarity === 'storied');
  return [...hoards, { head: 'The Storied Boons', rows: storied.map(row) }];
}
