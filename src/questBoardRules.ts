// QUEST-BOARD (docs/notes/quest-board.md): the board page's pure rules (no DOM, no clock): where each of the six papers is pinned on the board
// and how big it is by its kind, what a paper says when it is read, and which stamps have already been seen landing.

import { paperKind, paperTilt, idHash, type PaperKind, type PlaceState } from './sim/questBoard';
import type { QuestDef } from './sim/questData';
import { BOARD_SLOTS, countOf, daysLeft, isDone, needOf, objectivesOf, progressOf, type QuestActive } from './sim/quests';

/** Each kind's size in its place on the board, as a share of the place's width and its height (a card is small, a wanted poster tall,
 *  a scroll wide and short), and its shape when read (width over height). */
export const PAPER_SHAPE: Record<PaperKind, { w: number; h: number; read: number }> = {
  parchment: { w: 0.84, h: 0.86, read: 0.74 },
  notice: { w: 0.82, h: 0.8, read: 0.78 },
  letter: { w: 0.88, h: 0.7, read: 0.82 },
  wanted: { w: 0.74, h: 0.94, read: 0.68 },
  scroll: { w: 0.94, h: 0.74, read: 0.8 },
  card: { w: 0.7, h: 0.62, read: 0.86 },
};

/** A paper's place on the board, in px of the board: its middle, its size, its tilt (degrees) and where its pin sits (px across its top). */
export interface PaperBox {
  at: number;
  x: number;
  y: number;
  w: number;
  h: number;
  deg: number;
  pin: number;
}

/** The board's grid: two papers across and three down on an upright phone (each place a little taller than wide). */
export const BOARD_COLS = 2;
export const BOARD_ROWS = Math.ceil(BOARD_SLOTS / BOARD_COLS);

/**
 * Where the six places are on a board `w` x `h` px (inside its frame): a grid of two across and three down with a margin, each paper of
 * its kind's size in its place, nudged a little off the grid (the same way each visit, by its quest) and tilted. An empty place (no id) is
 * a parchment's size, upright: its pin and scrap are drawn there.
 */
export function layBoard(w: number, h: number, papers: readonly ({ id: string; q: QuestDef } | undefined)[]): PaperBox[] {
  const pad = Math.max(10, Math.round(Math.min(w, h) * 0.04));
  const cw = (w - pad * 2) / BOARD_COLS;
  const ch = (h - pad * 2) / BOARD_ROWS;
  const out: PaperBox[] = [];
  for (let at = 0; at < BOARD_SLOTS; at++) {
    const col = at % BOARD_COLS;
    const row = Math.floor(at / BOARD_COLS);
    const p = papers[at];
    const kind: PaperKind = p ? paperKind(p.q) : 'parchment';
    const shape = PAPER_SHAPE[kind];
    // (the paper as big as its kind allows in its place, keeping the place's room for its pin above it)
    const pw = Math.round(cw * shape.w);
    const ph = Math.round(Math.min(ch * shape.h, ch - 8));
    const hsh = p ? idHash(p.id) : 0;
    const jx = p ? ((hsh % 9) - 4) * (cw * 0.012) : 0;
    const jy = p ? (((hsh >>> 5) % 9) - 4) * (ch * 0.012) : 0;
    const tilt = p ? paperTilt(p.id) : { deg: 0, pin: 0.5 };
    out.push({ at, x: Math.round(pad + cw * (col + 0.5) + jx), y: Math.round(pad + ch * (row + 0.5) + jy + 3), w: pw, h: ph, deg: tilt.deg, pin: Math.round(pw * tilt.pin) });
  }
  return out;
}

/** How big a read paper is in a body `w` x `h` px: as large as fits, by its kind's shape. */
export function readSize(kind: PaperKind, w: number, h: number): { w: number; h: number } {
  const ratio = PAPER_SHAPE[kind].read;
  const maxW = Math.min(w * 0.96, 440);
  const maxH = h * 0.97;
  const pw = Math.min(maxW, maxH * ratio);
  return { w: Math.round(pw), h: Math.round(Math.min(maxH, pw / ratio)) };
}

/** One line of a paper's task: what is asked, how far it is, and whether it is done. */
export interface TaskLine {
  text: string;
  now: number;
  need: number;
  done: boolean;
}

/** What a paper says when it is read: its title, who gives it, the task (each objective), the rules asked, the days left, the reward and
 *  the progress line. */
export interface PaperText {
  kind: PaperKind;
  title: string;
  giver: string;
  /** The giver's words as the quest is given (its offer). */
  words: string[];
  task: string;
  steps: TaskLine[];
  rules: string[];
  days?: string;
  reward: string;
  progress: string;
  state: PlaceState;
}

/** A paper's words (the page passes in the giver's name, the giver's lines in their voice, the rules and the reward in words: `questCard`'s). */
export function paperText(q: QuestDef, a: QuestActive, date: number, said: { giver: string; words: string[]; rules: string[]; reward: string }): PaperText {
  const objs = objectivesOf(q);
  const steps: TaskLine[] = objs.length > 1 ? objs.map((_, i) => ({ text: q.steps?.[i] ?? `Objective ${i + 1}`, now: Math.min(needOf(q, i), countOf(a, i)), need: needOf(q, i), done: countOf(a, i) >= needOf(q, i) })) : [];
  const p = progressOf(a);
  const done = isDone(a);
  const state: PlaceState = a.unread ? 'unread' : done ? 'complete' : 'going';
  const left = !a.unread ? daysLeft(a, date) : undefined;
  const days = left === undefined || done ? undefined : left === 0 ? 'Last day' : `${left} day${left === 1 ? '' : 's'} left`;
  // (a paper is read as it opens, so its progress line counts from now: an unread one's is "Not begun")
  const progress = done ? 'Complete' : !a.unread ? `${p.now} of ${p.need}` : 'Not begun';
  return { kind: paperKind(q), title: q.title, giver: said.giver, words: said.words, task: q.text, steps, rules: said.rules, ...(days ? { days } : {}), reward: said.reward, progress, state };
}

/** The stamps seen landing (an id list kept on the device): a paper stamped Complete thumps its stamp down once, the first time the board
 *  shows it so; after that it is simply stamped. */
export function stampsToLand(complete: readonly string[], seen: readonly string[]): string[] {
  return complete.filter((id) => !seen.includes(id));
}
