// QUEST-BOARD (docs/notes/quest-board.md): the board page's pure rules (no DOM, no clock): where each of the six papers is pinned on the board
// and how big it is by its kind, what a paper says when it is read, and which stamps have already been seen landing.

import { paperKind, paperTilt, idHash, type PaperKind, type PlaceState } from './sim/questBoard';
import type { QuestDef } from './sim/questData';
import { QB_ART } from './questBoardArtData';
import { BOARD_SLOTS, countOf, daysLeft, isDone, needOf, objectivesOf, progressOf, type QuestActive } from './sim/quests';

/** A paper's state on the board as its painting: sealed until read, open once taken up (the owner's paintings, `QB_ART`). */
export type PaperArt = 'open' | 'sealed';
export const artState = (state: PlaceState): PaperArt => (state === 'unread' ? 'sealed' : 'open');

/** Each kind's shape (its painting's width over height; the open and sealed share a canvas) and its size in a place on the board as a share
 *  of the room (a slip a little smaller than the rest). */
export const PAPER_SHAPE: Record<PaperKind, { aspect: number; size: number }> = Object.fromEntries(
  (Object.keys(QB_ART.papers) as PaperKind[]).map((k) => [k, { aspect: QB_ART.papers[k].open.w / QB_ART.papers[k].open.h, size: k === 'card' ? 0.86 : 1 }]),
) as Record<PaperKind, { aspect: number; size: number }>;

/** Where a paper's nail goes (its painted hole, its painted pin, or the scroll's rod), as shares of its picture. */
export const nailOf = (kind: PaperKind, art: PaperArt): readonly number[] => QB_ART.papers[kind][art].nail;
/** Whether a kind's picture carries its own pin (no nail is drawn: its flag hangs from the painted pin). */
export const paintedPin = (kind: PaperKind): boolean => QB_ART.papers[kind]['painted pin'];
/** A paper's room for its words [left, top, right, bottom], as shares of its picture. */
export const wordsBox = (kind: PaperKind, art: PaperArt): readonly number[] => QB_ART.papers[kind].text[art];
/** Where an open letter's or scroll's seal mark is (the broken seal lies on it), as shares of its picture. */
export const markOf = (kind: PaperKind): readonly number[] | undefined => (QB_ART.papers[kind] as { mark?: readonly number[] }).mark;
/** The scrap a paper of a kind leaves under its nail when torn down: its cell in the scraps strip (parchment, notice, wanted, letter). */
export function scrapCell(kind: PaperKind): number {
  const order: readonly string[] = QB_ART.scraps.order;
  const i = order.indexOf(kind === 'card' ? 'parchment' : kind === 'scroll' ? 'letter' : kind);
  return Math.max(0, i);
}

/** A paper's place on the board, in px of the board: its middle, its size, its tilt (degrees) and where its nail sits (px across it). */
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
 * Where the six places are on a board's plank panel `w` x `h` px: a grid of two across and three down with a small margin, each paper at
 * its painting's shape as big as its place allows, nudged a little off the grid (the same way each visit, by its quest) and tilted. An
 * empty place (no id) is a parchment's size, upright: its nail and scrap are drawn there.
 */
export function layBoard(w: number, h: number, papers: readonly ({ id: string; q: QuestDef } | undefined)[]): PaperBox[] {
  const pad = Math.max(4, Math.round(Math.min(w, h) * 0.015));
  const cw = (w - pad * 2) / BOARD_COLS;
  const ch = (h - pad * 2) / BOARD_ROWS;
  const out: PaperBox[] = [];
  for (let at = 0; at < BOARD_SLOTS; at++) {
    const col = at % BOARD_COLS;
    const row = Math.floor(at / BOARD_COLS);
    const p = papers[at];
    const kind: PaperKind = p ? paperKind(p.q) : 'parchment';
    const shape = PAPER_SHAPE[kind];
    // (the paper at its painting's shape, as big as its place allows; its painting's own margins keep the papers apart)
    const room = { w: cw * 1.02 * shape.size, h: ch * 1.02 * shape.size };
    const pw = Math.round(Math.min(room.w, room.h * shape.aspect));
    const ph = Math.round(pw / shape.aspect);
    const hsh = p ? idHash(p.id) : 0;
    const jx = p ? ((hsh % 9) - 4) * (cw * 0.012) : 0;
    const jy = p ? (((hsh >>> 5) % 9) - 4) * (ch * 0.012) : 0;
    const tilt = p ? paperTilt(p.id) : { deg: 0, pin: 0.5 };
    out.push({ at, x: Math.round(pad + cw * (col + 0.5) + jx), y: Math.round(pad + ch * (row + 0.5) + jy), w: pw, h: ph, deg: tilt.deg, pin: Math.round(pw * nailOf(kind, 'open')[0]) });
  }
  return out;
}

/** How wide the letters of the board's hand are (IM Fell English, italic), in ems, A to Z: measured in the page. */
const CAPS = [0.71, 0.62, 0.5, 0.71, 0.67, 0.57, 0.69, 0.87, 0.4, 0.54, 0.67, 0.65, 1.01, 0.83, 0.59, 0.57, 0.71, 0.65, 0.52, 0.77, 1.02, 0.65, 0.96, 0.74, 0.65, 0.67];
const SMALL = [0.44, 0.39, 0.3, 0.47, 0.33, 0.3, 0.38, 0.42, 0.29, 0.26, 0.4, 0.23, 0.69, 0.47, 0.36, 0.4, 0.42, 0.34, 0.29, 0.32, 0.46, 0.47, 0.67, 0.48, 0.37, 0.38];
/** The room between two letters, in ems at the board's sizes. */
const APART = 0.045;

/** The series whose parts are told apart by a name of their own after the colon, with no numeral ("The Winter Muster: the Frost Pack"). */
export const SERIES: readonly string[] = [
  'By My Word', 'The Border Survey', 'The Captive Talks', 'The Embassy', "The Children's Collar", 'The Final Verdict', 'The Last Keep Holds', 'The Long Way Round',
  'The Second Coronation', "The Widows' Road", 'The Winter Muster',
];

/** A title as it stands on the board: its words, and the small heading over them if it has one. */
export interface BoardTitle {
  text: string;
  /** The chain or series it is a part of (spoken, and shown when two papers would read the same). */
  chain?: string;
  /** "Wanted", set small over the name as on the wanted papers. */
  wanted?: boolean;
}

/** FIX-UI (the director's word): a part of a chain says its numeral and its own name on the board, "I · Footprints in the Slag", a part of a
 *  series its own name, and "Wanted: ..." has its first word as the small heading: with the chain's name before it a title was cut off with
 *  "…" there. The whole title is on the opened paper, in the Ledger and when spoken. */
export function boardTitle(title: string): BoardTitle {
  const part = /^(.+), ([IVX]+): (.+)$/.exec(title);
  if (part) return { text: `${part[2]} · ${part[3]}`, chain: part[1] };
  const at = title.indexOf(': ');
  const own = title.slice(at + 2);
  const name = own.charAt(0).toUpperCase() + own.slice(1);
  if (at > 0 && SERIES.includes(title.slice(0, at))) return { text: name, chain: title.slice(0, at) };
  if (/^wanted: /i.test(title)) return { text: name, wanted: true };
  return { text: title };
}

/** Whether a paper has room for a chain's name in small letters over its title: the tall kinds do, the short ones over a one-line title,
 *  and a sealed letter or scroll never (its ribbon or flap lies over the lower half). */
const chainFits = (kind: PaperKind, text: string, sealed = false): boolean => !['letter', 'scroll', 'card'].includes(kind) || (text.length <= 13 && !(sealed && kind !== 'card'));

/** The titles of the papers up together: where two would read the same, each has its chain's name over it if there is room. */
export function boardTitles(papers: readonly { title: string; kind: PaperKind; sealed?: boolean }[]): (BoardTitle & { head?: string })[] {
  const all = papers.map((p) => boardTitle(p.title));
  return all.map((t, i) => {
    const twin = all.some((o, j) => j !== i && o.text === t.text && papers[j].title !== papers[i].title);
    return { ...t, ...(t.wanted ? { head: 'Wanted' } : twin && t.chain && chainFits(papers[i].kind, t.text, papers[i].sealed) ? { head: t.chain } : {}) };
  });
}

/** How wide a title's longest word is, in ems of the board's hand: a paper's title is set no larger than lets that word stand whole on a
 *  line, so "WANTED:" is never broken in two on a small phone. */
export function longestWord(title: string): number {
  const ems = (word: string): number =>
    [...word].reduce((n, c) => n + APART + (/[A-Z]/.test(c) ? CAPS[c.charCodeAt(0) - 65] : /[a-z]/.test(c) ? SMALL[c.charCodeAt(0) - 97] : /\d/.test(c) ? 0.45 : 0.28), 0);
  return Math.max(1, ...title.split(/\s+|(?<=-)/).map(ems));
}

/** How big a read paper is in a body `w` x `h` px: as large as fits, by its kind's shape. */
export function readSize(kind: PaperKind, w: number, h: number): { w: number; h: number } {
  const ratio = PAPER_SHAPE[kind].aspect;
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

/** QUEST-WAIT: the line on an empty place whose wait is running, and at the end of the board's sub line: how long until its next paper,
 *  to the minute, rounded up ("New quest in 2 h 14 m", "New quest in 4 h", "New quest in 14 m", "New quest in 1 m"). */
export function waitLine(leftMs: number): string {
  const mins = Math.max(1, Math.ceil(leftMs / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `New quest in ${[h ? `${h} h` : '', m ? `${m} m` : ''].filter(Boolean).join(' ')}`;
}
/** QUEST-WAIT: the line on an empty place that waits for nothing but a quest to give: the waiting pool is empty (more join it as the
 *  days turn and as heroes, armies and buildings are won). */
export const EMPTY_LINE = 'No quest waiting';
/** QUEST-WAIT: how long an empty place really has to wait: its own wait, or the day's turn (which fills every empty place), whichever
 *  comes first (ms; `toMidnight`: how long until the device's local midnight). */
export const soonest = (waitMs: number, toMidnight: number): number => Math.max(0, Math.min(waitMs, toMidnight));
/** QUEST-WAIT: how often the board's countdowns are written again while it is open (ms). */
export const WAIT_TICK_MS = 5000;

/** Whether a quest's words are told, not said: what was found on a boss, what has happened to Duchess, a lost page, a notice as it is written.
 *  Told words stand on the paper as they are, with no speech marks round them. */
export const toldPlainly = (q: Pick<QuestDef, 'giver' | 'hero'>): boolean => !q.hero && ['spoils', 'duchess', 'lost', 'notice'].includes(q.giver);

/** FIX-RULES: a giver's line as the paper shows it: in quote marks. A line that opens with its own ("...", a captive's own words) keeps
 *  them, made the paper's curly ones, and is not wrapped in a second pair; speech inside a line that is wrapped takes single marks. */
export function saidLine(w: string, told = false): string {
  if (told) return w.replace(/"([^"]*)"/g, '“$1”');
  if (/^["“]/.test(w)) return w.replace(/"([^"]*)"/g, '“$1”');
  return `“${w.replace(/"([^"]*)"/g, '‘$1’').replace(/“([^”]*)”/g, '‘$1’')}”`;
}
