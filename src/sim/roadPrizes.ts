// LONG-ROAD 2 (docs/notes/long-road-2.md): the Long Road's prizes, things given once each at a waystone beside its stones and crowns. The
// first two are pieces that lost their only source as modes left the game (the owner's call): the Hymn of the Long Dawn, the Legendary
// book a removed quest chain ended in, at waystone 4 (stage 40); and Gravesong, the named Legendary found only at the Last Stand's wave
// 40, at waystone 6 (stage 60), a Unique kept relic since LONG-ROAD 3. A save that already holds one is given the waystone's other rewards
// only.
//
// LONG-ROAD 4 (docs/notes/long-road-4.md): the pieces the old Calamity left with no source (the owner's standing instruction: give them
// another way to be earned): Words of Unmaking at waystone 9, Karnok's Hourglass at 10, Vaelkhar the Eidolon at 20, and six named
// legends (8, 12, 14, 16, 18 and 22) as records with their verses, as Gravesong's legend was before it was a relic.
//
// The table is kept apart from the waystones' stones and crowns so another orphaned piece can be added with one row (`ROAD_PRIZES`), and
// another kind of prize with one entry in `KINDS`. Pure rules: no Pixi, no DOM, no randomness.

import type { Meta } from './meta';
import { copiesOf, grantBook } from './books';
import { bookById } from './bookData';
import { EQUIP_BASES } from './equipBases';
import { isKeptId, KEPT } from './keptRelics';
import { owned } from './keptCollection';
import { bindEidolon, boundOf } from './warHorn';
import { eidolonById } from './eidolons';

/** A kind of prize: a skill book (a copy in the bag), a named legend (found: its verses in the codex's Legends), a Unique kept relic
 *  (LONG-ROAD 3: Gravesong, also a legend; LONG-ROAD 4: Karnok's Hourglass), or an Eidolon (LONG-ROAD 4: Vaelkhar, bound). */
export type PrizeKind = 'book' | 'legend' | 'relic' | 'eidolon';
export interface Prize {
  kind: PrizeKind;
  id: string;
}

/** The prizes at each waystone (by its number: waystone n is stage 10n). */
export const ROAD_PRIZES: Readonly<Record<number, readonly Prize[]>> = {
  4: [{ kind: 'book', id: 'longDawn' }],
  6: [{ kind: 'relic', id: 'gravesong' }],
  // (LONG-ROAD 4: the old Calamity's orphans)
  8: [{ kind: 'legend', id: 'helmSevenWinters' }],
  9: [{ kind: 'book', id: 'wordsOfUnmaking' }],
  10: [{ kind: 'relic', id: 'karnokHourglass' }],
  12: [{ kind: 'legend', id: 'sevenLeagueBoots' }],
  14: [{ kind: 'legend', id: 'ferrymansCoat' }],
  16: [{ kind: 'legend', id: 'ashwalkerSabatons' }],
  18: [{ kind: 'legend', id: 'wyrmhideVaelkhar' }],
  20: [{ kind: 'eidolon', id: 'vaelkhar' }],
  22: [{ kind: 'legend', id: 'unwrittenBook' }],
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
    // (FIX-WORDS: "legend", the codex's word; "Legendary" was the gone gear's grade)
    what: 'legend',
  },
  relic: {
    // (a Unique kept relic, given as the others are, once the Reliquary stands (`keptFeats.ts` `settleKept`). LONG-ROAD 3: Gravesong is also
    // a named legend: giving it records the legend (its verses stay in the codex), and its feat gives the relic. LONG-ROAD 4: Karnok's
    // Hourglass is owed (`Meta.hourglassOwed`, CALAMITY-GONE's own way for a save that cleared the old Calamity). Held: the relic owned, its
    // legend recorded, or it owed already)
    owns: (m, id) => (isKeptId(id) && owned(m, id)) || (isLegend(id) && m.legends?.[id] !== undefined) || (id === 'karnokHourglass' && !!m.hourglassOwed),
    give: (m, id) => {
      if (isLegend(id)) (m.legends ??= {})[id] = 0;
      else if (id === 'karnokHourglass') m.hourglassOwed = true;
    },
    name: (id) => (isKeptId(id) ? KEPT[id].name : id),
    what: 'Unique relic',
  },
  eidolon: {
    // (LONG-ROAD 4: bound as the Summoner's binding binds one (`bindEidolon`): the first bound of all chosen for the War Horn, and the horn
    // given full. Held: bound already)
    owns: (m, id) => boundOf(m).includes(id),
    give: (m, id) => void bindEidolon(m, id),
    name: (id) => eidolonById(id)?.name ?? id,
    what: 'Eidolon',
  },
};

/** Whether a prize's id is a named legend of the old gear (its verses in the codex). */
const isLegend = (id: string): boolean => !!EQUIP_BASES[id]?.legend;

/** A prize's key in the save's record of those given (`RoadMeta.got`). */
export const prizeKey = (p: Prize): string => `${p.kind}:${p.id}`;
/** The prizes waystone `n` holds. */
export const prizesAt = (n: number): readonly Prize[] => ROAD_PRIZES[n] ?? [];
/** A prize's name ("The Hymn of the Long Dawn", "Gravesong"). */
export const prizeName = (p: Prize): string => KINDS[p.kind].name(p.id);
/** A prize in a reward's line: "Gravesong (Unique relic)", "The Hymn of the Long Dawn (book)", "The Unwritten Book (legend)". */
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
