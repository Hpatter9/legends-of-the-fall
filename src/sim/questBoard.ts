// QUEST-BOARD (the owner's ask, docs/notes/quest-board.md): the quest menu as a board with papers pinned on it. The pool, the reading and the
// claim are in `quests.ts` (`refreshOffers`, `takeQuest`, `readQuest`, `handIn`); this is the board's turn as it is opened, what a place
// shows, and which kind of paper a quest is written on. Pure: no Pixi, no DOM, no clock (the page passes the date in).
//
// - **Six places**, every paper up at once and under way.
// - **Opened**, the board pins a paper from the head of the waiting pool into each empty place, in order (`openBoard`). A paper torn down
//   leaves its place empty while the board stays open: only leaving and coming back fills it.
// - **A paper counts nothing until read**; a done one is stamped Complete; its claim pays and tears it down.
// - **No reroll, swap or drop**: nothing takes a paper down but its claim.

import type { Meta } from './meta';
import { QUESTS, questById, GIVERS, type QuestDef } from './questData';
import { BOARD_SLOTS, activeDef, boardOf, blankQuests, handIn, isDone, objectivesOf, readQuest, refreshOffers, slotOf, takeQuest, type QuestActive } from './quests';

export { BOARD_SLOTS };

/** What a place on the board shows: nothing, a paper not yet read, one being done, or one stamped Complete. */
export type PlaceState = 'empty' | 'unread' | 'going' | 'complete';

export interface BoardPlace {
  /** The place (0 to 5). */
  at: number;
  state: PlaceState;
  /** The quest pinned there (none when empty). */
  id?: string;
}

/**
 * The board opened (the page calls it each time the board is entered, never while it is open): the pool brought up to date, then every
 * empty place, in order, takes the paper at the pool's head. Returns the places filled (for their papers to be pinned up as the board
 * shows). The same save opened twice in a row fills nothing the second time. `pool`: the quests to draw on (the tests' own).
 */
export function openBoard(m: Meta, date: number, pool: readonly QuestDef[] = QUESTS): number[] {
  const s = (m.quests ??= blankQuests());
  refreshOffers(m, date, pool);
  const filled: number[] = [];
  const b = boardOf(s);
  for (let at = 0; at < BOARD_SLOTS; at++) {
    if (b[at] !== null) continue;
    const head = s.offers[0];
    if (!head || !takeQuest(m, head.id, date, at)) break;
    filled.push(at);
  }
  return filled;
}

/** The board's six places as they stand. */
export function boardPlaces(m: Meta): BoardPlace[] {
  const s = m.quests;
  const b = s ? boardOf(s) : Array.from({ length: BOARD_SLOTS }, () => null);
  return b.map((id, at) => {
    const a = id ? s!.active.find((x) => x.id === id) : undefined;
    if (!id || !a) return { at, state: 'empty' as const };
    return { at, id, state: a.unread ? 'unread' : isDone(a) ? 'complete' : 'going' };
  });
}

/** Where a quest's paper is on the board (-1: not up). */
export const placeOfQuest = (m: Meta, id: string): number => (m.quests ? boardOf(m.quests).indexOf(id) : -1);

/** Read a paper (the page calls it as the paper is opened): from now on its goals count. */
export const readPaper = (m: Meta, id: string, date: number): boolean => readQuest(m, id, date);

/** Claim a paper stamped Complete: the reward is paid and the paper torn down, its place left empty until the board is opened again.
 *  False (nothing changes) when it is not stamped. */
export const claimPaper = (m: Meta, id: string, date: number): boolean => handIn(m, id, date);

/** The quest pinned in a place, as it is counted (its present goal, or the one it was taken with). */
export function questAt(m: Meta, at: number): { q: QuestDef; a: QuestActive } | undefined {
  const id = m.quests ? boardOf(m.quests)[at] : null;
  const a = id ? m.quests!.active.find((x) => x.id === id) : undefined;
  const q = a ? activeDef(a) ?? questById(a.id) : undefined;
  return a && q ? { q, a } : undefined;
}

/* ------------------------------------------------------------------ the papers */

/** The kinds of paper a quest is written on (the owner's ask: a nice variety). */
export type PaperKind = 'parchment' | 'notice' | 'letter' | 'wanted' | 'scroll' | 'card';
export const PAPER_KINDS: readonly PaperKind[] = ['parchment', 'notice', 'letter', 'wanted', 'scroll', 'card'];

/** The goals that hunt someone down: a boss or a Calamity's guardian to fell (a wanted poster two times in three), and foes to fell (one
 *  time in three). */
const HUNTS: Record<string, number> = { bossDown: 2, calGuardian: 2, kills: 1 };

/** Each slot's papers: the kind it is mostly written on, and the other it is sometimes. */
const BY_SLOT: Record<string, readonly [PaperKind, PaperKind]> = {
  gwen: ['parchment', 'card'],
  notice: ['notice', 'parchment'],
  passerby: ['card', 'notice'],
  patron: ['letter', 'parchment'],
  royal: ['letter', 'letter'],
  duchess: ['card', 'letter'],
  spoils: ['scroll', 'notice'],
  rift: ['notice', 'scroll'],
  tale: ['scroll', 'letter'],
  campaign: ['scroll', 'letter'],
};

/** A whole number from a quest's id, the same each time (its paper, its tilt and its pin do not change between visits). */
export function idHash(id: string): number {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * The paper a quest is written on, by its type and its id: a hunt (its first goal a boss to fell, or foes) is often a wanted poster;
 * otherwise its giver's slot picks the paper, its usual kind three times in four, its other kind the rest.
 */
export function paperKind(q: QuestDef): PaperKind {
  const h = idHash(q.id);
  const kind = objectivesOf(q)[0].kind;
  // (its share of three: a boss's hunt two, a foe hunt one)
  if (h % 3 < (HUNTS[kind] ?? 0)) return 'wanted';
  const [usual, other] = BY_SLOT[slotOf(q)] ?? ['parchment', 'card'];
  return (h >>> 4) % 4 === 0 ? other : usual;
}

/** A paper's tilt on the board (degrees, -7 to 7, never quite straight) and where its pin sits across its top (a share of its width). */
export function paperTilt(id: string): { deg: number; pin: number } {
  const h = idHash(id);
  const deg = ((h % 13) - 6) * 1.15 || 1.5;
  return { deg: Math.round(deg * 10) / 10, pin: 0.4 + ((h >>> 8) % 21) / 100 };
}

/** Who gives a quest, as its paper is signed (the giver's name, or the hero a hero quest is about). */
export const signedBy = (q: QuestDef): string => GIVERS[q.giver]?.name ?? q.giver;
