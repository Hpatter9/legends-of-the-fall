// COUNCIL-SORT (docs/notes/council-sort.md): the War Council's "Sort by". The owner: "there needs to be a sort by button for the war
// council". One button in the Council's tools row, beside the role chips and the search, saying the sort in use; a tap opens a small menu
// of the sorts. The list is filtered first (the role chips, the search: HEROES-FILTER's `passes`), then sorted. Pure: no DOM.
//
// - Power: strongest first, the default and what the Council has always done (HEROES-FILTER's `power` sort).
// - Level, Rank: HEROES-FILTER's own sorts (Rank: the merge rank, then the shards toward the next).
// - Class: grouped in the hero cards' class order (`CLASS_ORDER`), strongest first within each.
// - Name: A to Z.
// - Best against this army: the heroes the army ahead is weak to first, those it resists last, strongest first within (ARMY-WEAKNESS's
//   own `matchScore`); offered only when the Council knows the army ahead and that army has weaknesses.
// Ties fall to the game's own order (HEROES-FILTER's `base`), so a list never shuffles between visits. The choice is kept in the settings
// (`councilSort`); a choice missing, unknown or not offered now (the army sort with no army ahead) is Power.

import { ARMY_MATCH, matchScore } from './sim/armyWeakness';
import { CLASS_ORDER, sortRows, viewRows, type RosterRow, type RosterSort, type RosterView } from './heroFilterRules';

export const COUNCIL_SORTS = ['power', 'level', 'rank', 'class', 'name', 'army'] as const;
export type CouncilSort = (typeof COUNCIL_SORTS)[number];

/** Each sort's words: its name in the menu, the short word on the button, and the menu's line under it. */
export const SORT_WORDS: Readonly<Record<CouncilSort, { name: string; short: string; line: string }>> = {
  power: { name: 'Power', short: 'Power', line: 'Strongest first' },
  level: { name: 'Level', short: 'Level', line: 'Highest level first' },
  rank: { name: 'Rank', short: 'Rank', line: 'Highest rank first' },
  class: { name: 'Class', short: 'Class', line: 'Grouped by class, strongest first in each' },
  name: { name: 'Name', short: 'Name', line: 'A to Z' },
  army: { name: 'Best against this army', short: 'Vs army', line: 'Heroes it is weak to first, those it resists last' },
};

/** Whether the army sort means anything: an army ahead that is weak to or resists a class. */
const armyKnown = (army: string | undefined): army is string => !!army && !!ARMY_MATCH[army];

/** The sorts the menu offers: every one, the army sort only with an army ahead. */
export const sortsFor = (army: string | undefined): CouncilSort[] => COUNCIL_SORTS.filter((s) => s !== 'army' || armyKnown(army));

/** The sort to use from what was kept: Power when it is missing, unknown, or not offered now. */
export function sortOf(kept: unknown, army: string | undefined): CouncilSort {
  return typeof kept === 'string' && (sortsFor(army) as string[]).includes(kept) ? (kept as CouncilSort) : 'power';
}

/** HEROES-FILTER's own sort behind each plain sort. */
const ROSTER: Readonly<Record<'power' | 'level' | 'rank' | 'name', RosterSort>> = { power: 'power', level: 'level', rank: 'rank', name: 'name' };

/** The heroes in the sort's order (a new list): strongest first, then (a stable sort) by the group, so strength orders each group. */
function grouped(rows: readonly RosterRow[], group: (r: RosterRow) => number): RosterRow[] {
  return sortRows(rows, { sort: 'power' }).sort((a, b) => group(a) - group(b));
}

/** The rows in a sort's order (a new list). */
export function sortCouncil(rows: readonly RosterRow[], sort: CouncilSort, army?: string): RosterRow[] {
  if (sort === 'class') return grouped(rows, (r) => CLASS_ORDER.indexOf(r.cls));
  if (sort === 'army') return armyKnown(army) ? grouped(rows, (r) => -matchScore(army, r.kind)) : sortRows(rows, { sort: 'power' });
  return sortRows(rows, { sort: ROSTER[sort] });
}

/** The Council's list: filtered by the role chosen and the search (HEROES-FILTER's rules), then sorted. */
export function councilRows(rows: readonly RosterRow[], sort: CouncilSort, role: string | undefined, search: string, army?: string): RosterRow[] {
  const v: RosterView = { roles: role ? [role] : undefined };
  return sortCouncil(viewRows(rows, v, search), sortOf(sort, army), army);
}
