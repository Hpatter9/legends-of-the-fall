// HEROES-FILTER (docs/notes/heroes-filter.md): the heroes' sorts and filters, drawn up for the roster's Sort and Filter (the Heroes tab's
// "All heroes" list). HERO-FIELD 2 (docs/notes/hero-field-2.md): the roster is gone from the game (the owner's call), with its sheets and
// its saved choice; these rules stay as the War Council's hero list (`party.ts`: its role chips, its search, strongest first). Pure: no DOM
// and no Pixi.
//
// - Sort: the game's own order (the default, as before), or by level, rank (then shards), name, class, newest joined, power, or the heroes
//   with an upgrade ready first; each either way round.
// - Filter (several at once: every group chosen must hold, and within classes or traits any one of the chosen): owned or not yet owned, the
//   class on the hero's card, its job in a party (the War Council's roles), its traits, in the party or not, an upgrade ready, Mythic. The game has no elements and no favourites, so
//   there are no such filters.
// - The War Council's hero list (`party.ts`) is drawn from these rules.
// - A hero the save may not name yet (a secret hero, "???") is never sorted or filtered by what it is: it keeps its own place and order, a
//   name search never finds it, and a filter by class, trait, Mythic or upgrade leaves it out, so no filter can tell what it is.

import type { Meta } from './sim/meta';
import { takenRank } from './sim/meta';
import { ALL_HEROES, UNITS } from './sim/units';
import { CLASS_OF, type StarterClass } from './sim/starter';
import { traitsOf } from './sim/traits';
import { heroName } from './sim/heroNames';
import { progressOf, xpOf } from './sim/levels';
import { kindPower } from './sim/power';
import { markReady } from './sim/upgradesReady';
import { isMythic } from './sim/mythicRules';
import { lockInfo } from './sim/contentHeroes';
import { haveOf } from './sim/unlock';
import { roleOf, type PartyRole } from './sim/suggest';

export const ROSTER_SORTS = ['default', 'level', 'rank', 'name', 'class', 'newest', 'power', 'ready'] as const;
export type RosterSort = (typeof ROSTER_SORTS)[number];

/** The classes in the order the class sort lists them, with the names the hero cards wear. */
export const CLASS_ORDER: readonly StarterClass[] = ['front', 'striker', 'shooter', 'caster', 'support'];
export const CARD_CLASS_NAMES: Readonly<Record<StarterClass, string>> = { front: 'Guardian', striker: 'Fighter', shooter: 'Shooter', caster: 'Mage', support: 'Support' };

/** The player's choice: every field optional, and none set is the list as it always was. */
export interface RosterView {
  sort?: RosterSort;
  /** The sort's other way round (lowest first, Z to A...). */
  flip?: boolean;
  /** Only the heroes owned, or only those not yet owned. */
  own?: 'owned' | 'missing';
  /** Any of these classes (`StarterClass`). */
  classes?: string[];
  /** Any of these party roles (`PartyRole`: front-liner, striker, back-liner, support). */
  roles?: string[];
  /** Any of these traits (`TRAITS`). */
  traits?: string[];
  /** Only the heroes in the party, or only those out of it. */
  party?: 'in' | 'out';
  /** Only heroes with a rank, an awakening or talent points ready. */
  ready?: boolean;
  /** Only the Mythics. */
  mythic?: boolean;
}

/** One hero as the list sees it. */
export interface RosterRow {
  kind: string;
  /** Whether the save may name it (owned, or its shards begun); false is a "???" row. */
  named: boolean;
  owned: boolean;
  name: string;
  /** What a name search reads (lower case; empty for a hero not named). */
  text: string;
  cls: StarterClass;
  /** Its job in a party (`roleOf`). */
  role: PartyRole;
  traits: readonly string[];
  level: number;
  rank: number;
  shards: number;
  power: number;
  /** Its place in the order the heroes joined (-1 when not owned). */
  joined: number;
  inParty: boolean;
  ready: boolean;
  mythic: boolean;
  /** Its place in the game's own order: the default sort, and what settles a tie. */
  base: number;
}

/** Whether a hero passes the filters and the name search. */
export function passes(r: RosterRow, v: RosterView, search = ''): boolean {
  const q = search.trim().toLowerCase();
  if (q && (!r.named || !r.text.includes(q))) return false;
  if (v.own === 'owned' && !r.owned) return false;
  if (v.own === 'missing' && r.owned) return false;
  if (v.party === 'in' && !r.inParty) return false;
  if (v.party === 'out' && r.inParty) return false;
  // (what a hero is stays unknown until it may be named)
  const about = !!v.classes?.length || !!v.roles?.length || !!v.traits?.length || !!v.mythic || !!v.ready;
  if (about && !r.named) return false;
  if (v.classes?.length && !v.classes.includes(r.cls)) return false;
  if (v.roles?.length && !v.roles.includes(r.role)) return false;
  if (v.traits?.length && !v.traits.some((t) => r.traits.includes(t))) return false;
  if (v.ready && !r.ready) return false;
  if (v.mythic && !r.mythic) return false;
  return true;
}

/** The sort's measure of two heroes, its first way round (negative: `a` comes first). */
function measure(sort: RosterSort, a: RosterRow, b: RosterRow): number {
  switch (sort) {
    case 'level':
      return b.level - a.level;
    case 'rank':
      return b.rank - a.rank || b.shards - a.shards;
    case 'name':
      return a.name.localeCompare(b.name, 'en');
    case 'class':
      return CLASS_ORDER.indexOf(a.cls) - CLASS_ORDER.indexOf(b.cls);
    case 'newest':
      return b.joined - a.joined;
    case 'power':
      return b.power - a.power;
    case 'ready':
      return Number(b.ready) - Number(a.ready);
    default:
      return 0;
  }
}

/** The heroes in the chosen order (a new list). A hero not named keeps the game's order among its like and comes after the named ones;
 *  ties fall to the game's order, whichever way round the sort is. */
export function sortRows(rows: readonly RosterRow[], v: RosterView): RosterRow[] {
  const sort = v.sort ?? 'default';
  const way = v.flip ? -1 : 1;
  return [...rows].sort((a, b) => {
    if (a.named !== b.named) return a.named ? -1 : 1;
    if (!a.named || sort === 'default') return a.base - b.base;
    return way * measure(sort, a, b) || a.base - b.base;
  });
}

/** The list to show: filtered, then sorted. */
export const viewRows = (rows: readonly RosterRow[], v: RosterView, search = ''): RosterRow[] => sortRows(rows.filter((r) => passes(r, v, search)), v);

/** Every hero of the game as the list sees it for this save, in the game's order. `extra` adds words a name search may also find (the card's
 *  class name). */
export function rosterRows(m: Meta, extra: (kind: string) => string = () => ''): RosterRow[] {
  return ALL_HEROES.map((kind, base) => {
    const owned = m.unlocked.includes(kind);
    const named = owned || !!lockInfo(m, kind)?.named;
    const cls = CLASS_OF[kind];
    return {
      kind,
      named,
      owned,
      name: heroName(kind),
      text: named ? `${heroName(kind)} ${UNITS[kind].name} ${CARD_CLASS_NAMES[cls]} ${extra(kind)}`.toLowerCase() : '',
      cls,
      role: roleOf(kind),
      traits: traitsOf(kind),
      level: owned ? progressOf(xpOf(m, kind)).level : 0,
      rank: owned ? takenRank(m, kind) : 0,
      shards: owned ? (m.shards[kind] ?? 0) : haveOf(m, kind),
      power: owned ? kindPower(m, kind) : 0,
      joined: m.unlocked.indexOf(kind),
      inParty: m.party.includes(kind),
      ready: owned && markReady(m, kind),
      mythic: isMythic(kind),
      base,
    };
  });
}
