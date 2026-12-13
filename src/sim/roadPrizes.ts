// LONG-ROAD 2 (docs/notes/long-road-2.md): the Long Road's prizes, things given once each at a waystone beside its stones and crowns. The
// first two are pieces that lost their only source as modes left the game (the owner's call): the Hymn of the Long Dawn, the Legendary
// book a removed quest chain ended in, at waystone 4 (stage 40); and Gravesong, the named Legendary found only at the Last Stand's wave
// 40, at waystone 6 (stage 60), a Unique kept relic since LONG-ROAD 3. A save that already holds one is given the waystone's other rewards
// only.
//
// The table is kept apart from the waystones' stones and crowns so another orphaned piece can be added with one row (`ROAD_PRIZES`), and
// another kind of prize with one entry in `KINDS`. Pure rules: no Pixi, no DOM, no randomness.

import type { Meta } from './meta';
import { copiesOf, grantBook } from './books';
import { bookById } from './bookData';
import { EQUIP_BASES } from './equipBases';
import { isKeptId, KEPT } from './keptRelics';
import { owned } from './keptCollection';

/** A kind of prize: a skill book (a copy in the bag), a named legend (found: its verses in the codex's Legends), or a Unique kept relic
 *  that is also a legend (LONG-ROAD 3: Gravesong). */
export type PrizeKind = 'book' | 'legend' | 'relic';
export interface Prize {
  kind: PrizeKind;
  id: string;
}

/** The prizes at each waystone (by its number: waystone n is stage 10n). */
export const ROAD_PRIZES: Readonly<Record<number, readonly Prize[]>> = {
  4: [{ kind: 'book', id: 'longDawn' }],
  6: [{ kind: 'relic', id: 'gravesong' }],
};

/** How each kind of prize is held, given and named. */
const KINDS: Readonly<Record<PrizeKind, { owns(m: Meta, id: string): boolean; give(m: Meta, id: string): void; name(id: string): string; what: string }>> = {
  book: {
    // (held: a copy in the bag, a hero reading or waiting to read it, or a hero who has learned it; nothing is ever forgotten)
    owns: (m, id) =>
      copiesOf(m, id) > 0 ||
      Object.values(m.learned ?? {}).some((l) => l.includes(id)) ||
      Object.values(m.study ?? {}).some((s) => s?.book === id) ||
      Object.values(m.studyNext ?? {}).includes(id),
    give: (m, id) => grantBook(m, id),
    name: (id) => bookById(id)?.title ?? id,
    what: 'book',
  },
  legend: {
    owns: (m, id) => m.legends?.[id] !== undefined,
    // (the gear is gone, so a legend is a record that it was found, for the codex; no piece goes in a stash)
    give: (m, id) => void ((m.legends ??= {})[id] = 0),
    name: (id) => EQUIP_BASES[id]?.name ?? id,
    what: 'Legendary',
  },
  relic: {
    // (LONG-ROAD 3: a Unique that is also a named legend. Giving it records the legend (its verses stay in the codex), and the relic follows
    // as the other Uniques do, by its feat (`keptFeats.ts`), once the Reliquary stands. Held: the legend recorded, or the relic owned)
    owns: (m, id) => m.legends?.[id] !== undefined || (isKeptId(id) && owned(m, id)),
    give: (m, id) => void ((m.legends ??= {})[id] = 0),
    name: (id) => (isKeptId(id) ? KEPT[id].name : id),
    what: 'Unique relic',
  },
};

/** A prize's key in the save's record of those given (`RoadMeta.got`). */
export const prizeKey = (p: Prize): string => `${p.kind}:${p.id}`;
/** The prizes waystone `n` holds. */
export const prizesAt = (n: number): readonly Prize[] => ROAD_PRIZES[n] ?? [];
/** A prize's name ("The Hymn of the Long Dawn", "Gravesong"). */
export const prizeName = (p: Prize): string => KINDS[p.kind].name(p.id);
/** A prize in a reward's line: "Gravesong (Unique relic)", "The Hymn of the Long Dawn (book)". */
export const prizeWords = (p: Prize): string => `${prizeName(p)} (${KINDS[p.kind].what})`;
/** Whether a save holds a prize already (given by the road or found before). */
export const holdsPrize = (m: Meta, p: Prize): boolean => KINDS[p.kind].owns(m, p.id);

/**
 * The prizes of every waystone up to `n` not yet given: each is given unless the save holds it already, and noted as given either way, so
 * it is given once, ever. A waystone paid before its prize was added (a save from 0.755.0) gives it as the next waystone is reached.
 * Returns what was given now.
 */
export function givePrizes(m: Meta, n: number): Prize[] {
  const road = (m.longRoad ??= { best: 0, paid: 0 });
  const got = new Set(road.got ?? []);
  const given: Prize[] = [];
  for (const [at, prizes] of Object.entries(ROAD_PRIZES))
    for (const p of prizes) {
      if (Number(at) > n || got.has(prizeKey(p))) continue;
      if (!holdsPrize(m, p)) {
        KINDS[p.kind].give(m, p.id);
        given.push(p);
      }
      got.add(prizeKey(p));
    }
  if (got.size) road.got = [...got];
  return given;
}
