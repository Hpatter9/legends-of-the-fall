// QUEST-BOARD (the owner's ask, docs/notes/quest-board.md): the quest menu as a board with papers pinned on it. The page is the standard ornate
// sheet ("Quest board", "‹ Back"); its body is the board, which never scrolls: a frame round a cork, and on it the six places, each a paper
// pinned up at a slight angle, of its quest's kind (parchment, a torn notice, a sealed letter, a wanted poster, a scroll, a small card).
//
// - A paper not yet read wears a small red marker. A tap opens it full size, as if reading the paper itself (its hand-lettered title, who
//   gives it, the task, the reward and how far it is); opening it is reading it, and only from then does anything count.
// - A paper done is stamped Complete: the stamp thumps down the first time the board shows it so. Opened, it shows its reward and Claim;
//   claimed, the reward is paid and the paper is torn down, its pin left in the cork with a scrap of paper. QUEST-WAIT: the place stays
//   empty for four hours (`QUEST_WAIT_MS`) or until the day turns, its nail saying how long is left ("New quest in 2 h 14 m"), counted
//   down while the board is open; as a wait ends the pool's next paper is pinned up there, the board open or not.
// - Nothing on the board can be swapped, rerolled or dropped.
//
// The rules are the sim's (`sim/questBoard.ts`, `sim/quests.ts`); the places and the papers' words are `questBoardRules.ts`. The papers are
// drawn in CSS (`questBoard.css`) until their painted art lands (`docs/notes/quest-board-art-prompts.md`).

import { resumeWord } from './livesKeptRules';
import { menuFoot, ornateMenu, type OrnateMenu } from './ornateMenu';
import { boardPlaces, claimPaper, emptiedAt, openBoard, paperKind, questAt, readPaper, waitLeft, type BoardPlace, type PaperKind } from './sim/questBoard';
import { trackedQuest, trackQuest } from './sim/quests';
import { rewardOf } from './sim/questPay';
import { giverKeyOf, giverName, giverWords, rewardText } from './questCard';
import { saidLine, toldPlainly, EMPTY_LINE, WAIT_TICK_MS, soonest, waitLine, artState, boardTitle, boardTitles, layBoard, longestWord, markOf, nailOf, paintedPin, paperText, readSize, scrapCell, stampsToLand, wordsBox, type PaperArt, type PaperBox, type PaperText } from './questBoardRules';
import { QB_ART } from './questBoardArtData';
import { ruleLines, questPlace, type Destination } from './sim/questGoto';
import { battleOfQuest, canFightBattle } from './sim/questRun';
import { openQuestComplete } from './questComplete';
import { kingTaleFirst } from './storyFilm';
import { questCompleteView, snapOf } from './questCompleteRules';
import type { Meta } from './sim/meta';
import { play } from './render/sound';
import { todayKey } from './modes';
import { iconEl } from './sweepIcons';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface BoardHooks {
  /** The save changed: save it and redraw the home screen. `hold`: a hero a claim brought waits for its reveal (the Quest complete card's). */
  changed(hold?: boolean): void;
  /** A quest battle: begin it (the page opens the party with its cast locked in). */
  fight?(battle: string): void;
  /** The quest battle saved part-way, if there is one (its Fight reads Continue). */
  saved?(): string | null;
  /** LIVES-KEPT: and the lives it has left. */
  savedLives?(): number | null;
  /** "Take me there": go where a goal is done. */
  goTo?(dest: Destination): void;
  /** The ledger: the quests done, and the Eidolons' chains (the old log's last tabs). */
  ledger?(): void;
  /** The Quest complete card closed (a hero a claim brought has its reveal now). */
  revealed?(): void;
  /** The board was closed. */
  closed?(): void;
}

/** The stamps already seen landing, kept on this device (a look only: lost, a stamp simply lands again). */
const STAMPS_KEY = 'legends.boardStamps';
function seenStamps(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STAMPS_KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function markStamps(ids: readonly string[]): void {
  try {
    localStorage.setItem(STAMPS_KEY, JSON.stringify([...new Set([...seenStamps(), ...ids])].slice(-60)));
  } catch {
    /* a look only */
  }
}

/** What a paper says, in the giver's voice. */
function textOf(m: Meta, at: number, date: number): PaperText | undefined {
  const qa = questAt(m, at);
  if (!qa) return undefined;
  const { q, a } = qa;
  return paperText(q, a, date, {
    giver: giverName(giverKeyOf(q)).name,
    words: q.offer.slice(0, 2).map((l) => giverWords(q, l)),
    rules: ruleLines(q, q.goal).filter((r) => !/^Within \d+ day/.test(r)),
    reward: rewardText(rewardOf(q), m),
  });
}

/** The ink line a paper taken up carries: how far it is, and a bar of it. */
function inkLine(t: PaperText): HTMLElement {
  const line = el('span', 'qbInk');
  const m = /^(\d+) of (\d+)$/.exec(t.progress);
  line.append(el('b', '', t.progress));
  if (m) {
    const bar = el('i', 'qbInkBar');
    const fill = el('i');
    fill.style.width = `${Math.round((Number(m[1]) / Math.max(1, Number(m[2]))) * 100)}%`;
    bar.append(fill);
    line.append(bar);
  }
  return line;
}

/** A paper's title on the board, its longest word told to the stylesheet (`--word`), which sets the title so that the word fits. */
function titleEl(title: string): HTMLElement {
  const b = el('b', 'qbTitle', title);
  b.style.setProperty('--word', longestWord(title).toFixed(2));
  return b;
}

/**
 * One paper as it hangs on the board: its kind's look, its title and who gives it, and its state plainly (the owner's ask, "a way to tell if
 * you've looked at it"): **unread**, closed its kind's way (a letter's wax seal unbroken, a scroll tied with a ribbon and sealed, a card
 * folded, the rest with a corner folded over), a little dim, with a soft glow and a "! New" tag and no progress; **taken up** (read), flat
 * and at full colour, a sealed kind's seal broken, a small flag on its nail and its progress written in ink ("2 of 10");
 * **complete**, the same with the stamp.
 */
function paperOnBoard(t: PaperText, box: PaperBox, landing: boolean, said: { text: string; head?: string; wanted?: boolean }): HTMLButtonElement {
  const p = el('button', `qbPaper k-${t.kind} s-${t.state}`);
  p.type = 'button';
  place(p, box);
  // (the owner's painting of the paper: sealed until it is read, open once it is taken up)
  const art = artState(t.state);
  p.append(artImg(t.kind, art));
  const face = el('span', 'qbFace');
  inset(face, wordsBox(t.kind, art));
  if (said.head && !said.wanted) face.append(el('span', 'qbChain', said.head));
  else if (t.kind === 'wanted' || said.wanted) face.append(el('span', 'qbWanted', 'Wanted'));
  face.append(titleEl(said.text), el('small', 'qbGiver', t.giver));
  if (t.state === 'going') face.append(inkLine(t));
  p.append(face);
  const [nx, ny] = nailOf(t.kind, art);
  if (!paintedPin(t.kind)) p.append(nailAt(nx, ny));
  if (t.state === 'unread') {
    p.append(el('i', 'qbNewTag', '! New'));
    p.setAttribute('aria-label', `${t.title}, from ${t.giver}: sealed, not yet read. Open it to take it up`);
  } else {
    // (taken up: a sealed kind's seal broken on its mark, and a small flag on its nail)
    const mark = markOf(t.kind);
    if (mark) p.append(sealAt(mark[0], mark[1], 2));
    p.append(flagAt(nx, ny));
  }
  if (t.state === 'complete') {
    p.append(stamp(landing));
    p.setAttribute('aria-label', `${t.title}: complete. Open it to claim the reward`);
  } else if (t.state === 'going') p.setAttribute('aria-label', `${t.title}, from ${t.giver}: taken up, ${t.progress}. Read it`);
  return p;
}

/** A paper's painting, sealed or open. */
function artImg(kind: PaperKind, art: PaperArt, cls = ''): HTMLImageElement {
  const img = el('img', `qbArt ${cls}`.trim());
  img.src = QB_ART.papers[kind][art].file;
  img.alt = '';
  img.draggable = false;
  return img;
}

/** Set an element's edges inside its paper, as shares [left, top, right, bottom]. */
function inset(e: HTMLElement, b: readonly number[]): void {
  e.style.left = `${b[0] * 100}%`;
  e.style.top = `${b[1] * 100}%`;
  e.style.right = `${b[2] * 100}%`;
  e.style.bottom = `${b[3] * 100}%`;
}

/** A small painted piece (the nail, its flag) at a point of its paper (shares of it). */
function pieceAt(cls: string, file: string, x: number, y: number): HTMLElement {
  const i = el('img', cls);
  i.src = file;
  i.alt = '';
  i.draggable = false;
  i.style.left = `${x * 100}%`;
  i.style.top = `${y * 100}%`;
  return i;
}
/** The iron nail, driven in at a point of its paper. */
const nailAt = (x: number, y: number): HTMLElement => pieceAt('qbNail', QB_ART.nail.file, x, y);
/** The nail's cloth flag, marking a paper taken up. */
const flagAt = (x: number, y: number): HTMLElement => pieceAt('qbFlag', QB_ART.flag.file, x, y);

/** The wax seal at a point of its paper: whole (0), cracked (1) or broken (2), a cell of the painted strip. */
function sealAt(x: number, y: number, cell: 0 | 1 | 2, cls = ''): HTMLElement {
  const i = el('i', `qbSeal c${cell} ${cls}`.trim());
  i.style.left = `${x * 100}%`;
  i.style.top = `${y * 100}%`;
  return i;
}

/** The stamp: the painted frame, the word written in it in the game's own letters. */
function stamp(landing = false): HTMLElement {
  const s = el('i', `qbStamp${landing ? ' landing' : ''}`);
  s.append(el('b', '', 'Complete'));
  return s;
}

/** Lay an element at a place's box (its middle, size and tilt). */
function place(e: HTMLElement, box: PaperBox): void {
  e.style.left = `${box.x - box.w / 2}px`;
  e.style.top = `${box.y - box.h / 2}px`;
  e.style.width = `${box.w}px`;
  e.style.height = `${box.h}px`;
  e.style.setProperty('--tilt', `${box.deg}deg`);
}

/** QUEST-WAIT: how long until the device's local midnight, when the day's restock fills every empty place (ms). */
function toMidnight(now: number): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - now;
}

/** QUEST-WAIT: an empty place's line at `now`: how long until its next paper (its own wait or the day's turn, whichever is sooner), or
 *  that no quest waits to be given. */
const emptyLine = (m: Meta, at: number, now: number): string => (emptiedAt(m, at) === null ? EMPTY_LINE : waitLine(soonest(waitLeft(m, at, now), toMidnight(now))).replace(/ (?=[hm]\b)|(?<=h) (?=\d)/g, '\u00a0')); // (FIX-UI: a time is never broken over two lines)

/** An empty place: its nail left in the cork, with a scrap of the paper torn down this visit (`torn`, its kind); and its quiet line burnt
 *  into the planks (QUEST-WAIT): how long until its next paper, written again as the time passes (`data-at`: its place). */
function emptyPlace(m: Meta, at: number, box: PaperBox, torn: PaperKind | undefined): HTMLElement {
  const e = el('div', `qbEmpty${torn ? ' torn' : ''}`);
  place(e, box);
  e.style.setProperty('--tilt', '0deg');
  if (torn) e.append(el('i', `qbScrap s${scrapCell(torn)}`));
  e.append(nailAt(0.5, 0.06));
  const line = el('span', 'qbTomorrow', emptyLine(m, at, Date.now()));
  line.dataset.at = String(at);
  e.append(line);
  return e;
}

/** FIX-UI: the wide kinds read on an upright sheet: the share of the painting kept whole at each edge (`slice`, a nine-slice), the
 *  words' top and bottom margins and the broken seal's height from the foot, as shares of the painting's own height. */
const TALL_READ: Partial<Record<PaperKind, { slice: number; top: number; bottom: number; seal?: number; side?: number }>> = {
  letter: { slice: 33, top: 0.2, bottom: 0.2, seal: 0.14 },
  // (`side`: the words' side margins, a little more than the painting's own: a word touched the torn edge)
  scroll: { slice: 30, top: 0.17, bottom: 0.17, seal: 0.075, side: 0.14 },
  card: { slice: 30, top: 0.2, bottom: 0.1, side: 0.12 },
};

/** Shrink a read paper's words until they fit it (it never scrolls). */
function fitWords(box: HTMLElement): void {
  let size = 1;
  box.style.setProperty('--fit', '1');
  // (FIX-UI: never under two thirds of its size, about 10 px: smaller than that it cannot be read)
  for (let i = 0; i < 7 && box.scrollHeight > box.clientHeight + 1; i++) {
    size -= 0.05;
    box.style.setProperty('--fit', size.toFixed(2));
  }
}

/** The quest board, over the home screen. `focus`: open it on that quest's paper (read at once, as a tap on it would). */
export function openQuestBoard(m: Meta, hooks: BoardHooks, focus?: string): OrnateMenu {
  const date = todayKey();
  // (the board opened: the pool's papers pinned into every empty place, before anything is drawn)
  const filled = openBoard(m, date, undefined, Date.now());
  if (filled.length) hooks.changed();
  /** QUEST-WAIT: the countdowns' clock while the board is open. */
  let ticking = 0;
  /** The places torn down this visit, and the kind of paper each was (its scrap is left under the nail). */
  const torn = new Map<number, PaperKind>();
  let reading: number | null = null;
  let tearing: number | null = null;
  const menu = ornateMenu({
    id: 'questBoard',
    kind: 'sheet',
    eyebrow: 'The war table',
    title: 'Quest board',
    sub: subLine(m),
    label: 'The quest board',
    asked: true,
    onClose: () => {
      clearInterval(ticking);
      window.removeEventListener('resize', onResize);
      hooks.closed?.();
    },
  });
  const body = menu.body;
  body.classList.add('qbBody');
  // (a village notice board: a pitched roof over a carved header beam, two posts, and the planks between them, with the scraps of old
  // notices still nailed on; the papers are laid on the planks, `cork`)
  const board = el('div', 'qbBoard');
  const cork = el('div', 'qbCork');
  // (the papers hang on the painted plank panel, between the posts and under the carved beam)
  const [pl, pt, pr, pb] = QB_ART.board.panel;
  cork.style.left = `${pl * 100}%`;
  cork.style.top = `${pt * 100}%`;
  cork.style.right = `${(1 - pr) * 100}%`;
  cork.style.bottom = `${(1 - pb) * 100}%`;
  board.append(cork);
  const reader = el('div', 'qbRead');
  reader.hidden = true;
  body.append(board, reader);
  let fresh = new Set(filled);
  /** Each paper hanging now, by its place (a read paper grows from it). */
  const hung = new Map<number, HTMLElement>();

  const foot = () => {
    if (reading === null) {
      menuFoot(menu, { back: { word: 'back' }, ...(hooks.ledger ? { primary: { label: 'Ledger', onClick: () => hooks.ledger!() } } : {}) });
      return;
    }
    const at = reading;
    const qa = questAt(m, at);
    const t = textOf(m, at, date);
    if (!qa || !t) return;
    const back = { word: '‹ Board', onClick: () => shut() };
    if (t.state === 'complete') {
      menuFoot(menu, { back, primary: { label: 'Claim reward', onClick: () => claim(at) } });
      return;
    }
    const qb = battleOfQuest(qa.q.id);
    if (qb && hooks.fight) {
      menuFoot(menu, { back, primary: { label: hooks.saved?.() === qb.id ? resumeWord('Continue', hooks.savedLives?.()) : 'Fight', disabled: !canFightBattle(m, qb.id), onClick: () => hooks.fight!(qb.id) } });
      return;
    }
    if (hooks.goTo) {
      const dest = questPlace(m, qa.q, qa.a).dest;
      menuFoot(menu, { back, primary: { label: 'Take me there', onClick: () => hooks.goTo!(dest) } });
      return;
    }
    menuFoot(menu, { back });
  };

  const draw = () => {
    cork.replaceChildren();
    hung.clear();
    const w = cork.clientWidth;
    const h = cork.clientHeight;
    if (!w || !h) return;
    const places = boardPlaces(m);
    const boxes = layBoard(w, h, places.map((p) => (p.id ? { id: p.id, q: questAt(m, p.at)!.q } : undefined)));
    const complete = places.filter((p) => p.state === 'complete').map((p) => p.id!);
    const land = reduced() ? [] : stampsToLand(complete, seenStamps());
    // (each paper's title as it stands beside the others up)
    const up = places.filter((p) => p.state !== 'empty' && p.at !== tearing);
    const said = boardTitles(up.map((p) => { const { title, kind } = textOf(m, p.at, date)!; return { title, kind, sealed: p.state === 'unread' }; }));
    places.forEach((p: BoardPlace) => {
      const box = boxes[p.at];
      if (p.state === 'empty' || p.at === tearing) {
        if (p.at !== tearing) cork.append(emptyPlace(m, p.at, box, torn.get(p.at)));
        return;
      }
      const t = textOf(m, p.at, date)!;
      const paper = paperOnBoard(t, box, land.includes(p.id!), said[up.indexOf(p)]);
      if (fresh.has(p.at) && !reduced()) {
        paper.classList.add('pinning');
        paper.style.animationDelay = `${0.08 * [...fresh].indexOf(p.at)}s`;
      }
      paper.addEventListener('click', () => open(p.at));
      hung.set(p.at, paper);
      cork.append(paper);
    });
    fresh = new Set();
    if (land.length) {
      markStamps(land);
      // (the stamp thumps down: its sound as it lands, and the board gives a little)
      setTimeout(() => {
        play('deathThud');
        board.classList.add('thump');
        setTimeout(() => board.classList.remove('thump'), 220);
      }, 260);
    } else if (complete.length) markStamps(complete);
  };

  /** Open a paper full size: reading it (an unread one is read now, and counts from now on). */
  const open = (at: number) => {
    const qa = questAt(m, at);
    if (!qa) return;
    // (the first opening is the taking up: the paper unfolds, its seal cracks, and it says it counts from now)
    const takingUp = !!qa.a.unread && readPaper(m, qa.q.id, date);
    if (takingUp) {
      hooks.changed();
      menuSub();
    }
    play('ledger');
    if (takingUp) setTimeout(() => play('frostCrack'), reduced() ? 0 : 260);
    reading = at;
    const t = textOf(m, at, date)!;
    reader.replaceChildren();
    // (FIX-UI: a letter, a scroll and a card are wide, short papers: read at their own shape their words were shrunk to 6 to 9 px. They
    // are read on an upright sheet instead: the same painting, its torn edges kept and only its middle band drawn taller (a nine-slice),
    // the words' margins and the seal kept where the painting has them)
    const tall = TALL_READ[t.kind];
    const size = readSize(t.kind, body.clientWidth, body.clientHeight);
    // (the painting's own height at this width: what its edges and margins are measured by)
    const ih = size.h;
    if (tall) size.h = Math.round(Math.min(body.clientHeight * 0.97, size.w * 1.3));
    const sheet = el('article', `qbSheet k-${t.kind} s-${t.state}`);
    sheet.style.width = `${size.w}px`;
    sheet.style.height = `${size.h}px`;
    sheet.setAttribute('aria-label', `${t.title}, from ${t.giver}`);
    // (the paper's painting, open; as it is first taken up, the sealed painting over it unfolds away)
    if (tall) {
      sheet.style.border = '0 solid transparent';
      sheet.style.borderImage = `url(${QB_ART.papers[t.kind].open.file}) ${tall.slice}% fill / ${(ih * tall.slice) / 100}px ${(size.w * tall.slice) / 100}px / 0 stretch`;
    } else sheet.append(artImg(t.kind, 'open'));
    if (takingUp) {
      const was = artImg(t.kind, 'sealed', 'was');
      if (tall) Object.assign(was.style, { inset: 'auto', left: '0', top: `${(size.h - ih) / 2}px`, height: `${ih}px` });
      sheet.append(was);
    }
    const words = el('div', 'qbWords');
    inset(words, wordsBox(t.kind, 'open'));
    if (tall) {
      words.style.top = `${ih * tall.top}px`;
      words.style.bottom = `${ih * tall.bottom}px`;
      if (tall.side) words.style.left = words.style.right = `${tall.side * 100}%`;
    }
    if (takingUp) {
      const taken = iconEl('p', 'qbTaken', '✓ Quest taken up: it counts from now');
      taken.setAttribute('role', 'status');
      words.append(taken);
    }
    if (t.kind === 'wanted' && !/^wanted/i.test(t.title)) words.append(el('p', 'qbWanted', 'Wanted'));
    words.append(el('h3', 'qbTitle', t.title), el('p', 'qbFrom', `From ${t.giver.replace(/^A /, 'a ')}`));
    // (FIX-RULES: a line that carries its own quote marks, a captive's own words, is not wrapped in a second pair)
    for (const w of t.words) words.append(el('p', 'qbSaid', saidLine(w, toldPlainly(qa.q))));
    words.append(el('p', 'qbTask', t.task));
    if (t.steps.length) {
      const ul = el('ul', 'qbSteps');
      for (const s of t.steps) ul.append(iconEl('li', s.done ? 'ok' : '', `${s.done ? '✓' : '○'} ${s.text} · ${s.now}/${s.need}`));
      words.append(ul);
    }
    if (t.rules.length) words.append(el('p', 'qbRules', t.rules.join(' · ')));
    if (t.days) words.append(el('p', `qbDays${t.days === 'Last day' ? ' last' : ''}`, t.days));
    const foot2 = el('div', 'qbFoot');
    foot2.append(iconEl('p', 'qbReward', `Reward: ${t.reward}`), el('p', 'qbProgress', `Progress: ${t.progress}`));
    words.append(foot2);
    // (a paper under way can be followed on the Battle tab's chip)
    if (t.state === 'going') {
      const tracked = trackedQuest(m)?.id === qa.q.id;
      const tb = el('button', `qbTrack${tracked ? ' on' : ''}`, tracked ? 'Followed on the Battle tab' : 'Follow on the Battle tab');
      tb.type = 'button';
      tb.setAttribute('aria-pressed', String(tracked));
      tb.addEventListener('click', () => {
        trackQuest(m, tracked ? undefined : qa.q.id);
        hooks.changed();
        open(at);
      });
      words.append(tb);
    }
    sheet.append(words);
    // (its seal: broken on its mark; as it is first taken up, the whole seal on the sealed painting cracks, breaks and goes with it)
    const mark = markOf(t.kind);
    if (mark) {
      const seal = sealAt(mark[0], mark[1], 2);
      // (on the taller sheet the seal keeps its place by the painting's foot)
      if (tall?.seal) Object.assign(seal.style, { top: 'auto', bottom: `${ih * tall.seal}px`, transform: 'translate(-50%, 50%)' });
      sheet.append(seal);
    }
    const whole = (QB_ART.papers[t.kind] as { sealedSeal?: readonly number[] }).sealedSeal;
    if (takingUp && whole) sheet.append(sealAt(whole[0], whole[1], 0, 'cracking'));
    if (takingUp) sheet.classList.add('takingUp');
    if (t.state === 'complete') sheet.append(stamp());
    reader.append(sheet);
    reader.hidden = false;
    board.classList.add('under');
    // (the paper comes off its place and up to the eye: it grows from where it hung)
    const from = hung.get(at);
    if (from && !reduced() && !takingUp) {
      const a = from.getBoundingClientRect();
      const b = sheet.getBoundingClientRect();
      if (b.width) {
        sheet.style.setProperty('--fromX', `${a.left + a.width / 2 - (b.left + b.width / 2)}px`);
        sheet.style.setProperty('--fromY', `${a.top + a.height / 2 - (b.top + b.height / 2)}px`);
        sheet.style.setProperty('--fromS', (a.width / b.width).toFixed(3));
        sheet.classList.add('lifting');
      }
    }
    fitWords(words);
    foot();
  };
  /** Put the paper back on the board. */
  const shut = () => {
    reading = null;
    reader.hidden = true;
    reader.replaceChildren();
    board.classList.remove('under');
    menuSub();
    draw();
    foot();
  };

  /** Claim a stamped paper: the reward is paid, the paper torn down (its pin and a scrap left), and the Quest complete card shows it. */
  const claim = (at: number) => {
    const qa = questAt(m, at);
    if (!qa) return;
    const snap = snapOf(m, qa.q.id, date);
    const kind = paperKind(qa.q);
    const box = layBoard(cork.clientWidth, cork.clientHeight, boardPlaces(m).map((p) => (p.id ? { id: p.id, q: questAt(m, p.at)!.q } : undefined)))[at];
    const t = textOf(m, at, date)!;
    if (!claimPaper(m, qa.q.id, date, Date.now())) return;
    play('coinClaim');
    hooks.changed(true);
    torn.set(at, kind);
    reading = null;
    reader.hidden = true;
    reader.replaceChildren();
    board.classList.remove('under');
    menuSub();
    // (the tear: the paper hangs a moment, then rips in two and falls away, its pin left in the cork)
    tearing = reduced() ? null : at;
    draw();
    foot();
    const done = () => {
      tearing = null;
      draw();
      // (SHADOW-PLAY: a king it has just won has their tale told first)
      if (snap) kingTaleFirst(m, snap, () => hooks.changed(true), () => void openQuestComplete(questCompleteView(snap), { quest: qa.q, onClose: () => hooks.revealed?.() }));
      else hooks.revealed?.();
    };
    if (tearing === null) return done();
    const rip = el('div', `qbRip k-${kind}`);
    place(rip, box);
    for (const side of ['l', 'r']) {
      const half = el('span', `qbHalf ${side} k-${kind}`);
      const face = el('span', 'qbFace');
      inset(face, wordsBox(kind, 'open'));
      face.append(titleEl(boardTitle(t.title).text));
      half.append(artImg(kind, 'open'), face);
      rip.append(half);
    }
    rip.append(stamp());
    const left = emptyPlace(m, at, box, kind);
    cork.append(left, rip);
    setTimeout(() => play('rustle'), 220);
    setTimeout(done, 900);
  };

  const menuSub = () => {
    const sub = menu.card.querySelector('.omSub');
    if (sub) sub.textContent = subLine(m);
  };

  /** QUEST-WAIT: the time passing while the board is open: each empty place's line written again, and, as a place's wait ends (or the
   *  day turns), the pool's next paper pinned up there. Held while a paper is being read or torn down; the next tick sees to it. */
  const tick = () => {
    const now = Date.now();
    const today = todayKey();
    const due = boardPlaces(m).some((p) => p.state === 'empty' && emptiedAt(m, p.at) !== null && waitLeft(m, p.at, now) <= 0) || m.quests?.stocked !== today;
    if (due && reading === null && tearing === null) {
      const up = openBoard(m, today, undefined, now);
      hooks.changed(true);
      if (up.length) {
        fresh = new Set(up);
        for (const at of up) torn.delete(at);
        play('ledger');
        draw();
      }
    }
    // (a place the home screen's own restock filled while the board was open: its paper is shown)
    const places = boardPlaces(m);
    if (reading === null && tearing === null && [...cork.querySelectorAll<HTMLElement>('.qbTomorrow[data-at]')].some((l) => places[Number(l.dataset.at)]?.state !== 'empty')) draw();
    for (const line of cork.querySelectorAll<HTMLElement>('.qbTomorrow[data-at]')) {
      const words = emptyLine(m, Number(line.dataset.at), now);
      if (line.textContent !== words) line.textContent = words;
    }
    menuSub();
  };
  ticking = window.setInterval(tick, WAIT_TICK_MS);

  const onResize = () => {
    if (reading !== null) open(reading);
    else draw();
  };
  window.addEventListener('resize', onResize);
  foot();
  requestAnimationFrame(() => {
    draw();
    const at = focus ? boardPlaces(m).find((p) => p.id === focus)?.at : undefined;
    if (at !== undefined) open(at);
  });
  return menu;
}

/** The line under the title: how many papers are up, how many unread and how many complete. */
function subLine(m: Meta): string {
  const places = boardPlaces(m);
  const up = places.filter((p) => p.state !== 'empty').length;
  const unread = places.filter((p) => p.state === 'unread').length;
  const complete = places.filter((p) => p.state === 'complete').length;
  // (QUEST-WAIT: the soonest paper to come, or, with nothing to wait for, that no quest waits)
  const now = Date.now();
  const waits = places.filter((p) => p.state === 'empty' && emptiedAt(m, p.at) !== null).map((p) => soonest(waitLeft(m, p.at, now), toMidnight(now)));
  const next = waits.length ? waitLine(Math.min(...waits)) : EMPTY_LINE;
  if (!up) return `Nothing pinned up yet · ${next.toLowerCase()}`;
  const empty = places.length - up;
  return [`${up} paper${up === 1 ? '' : 's'} up`, unread ? `${unread} unread: tap one to begin it` : '', complete ? `${complete} complete` : '', empty ? next.toLowerCase() : ''].filter(Boolean).join(' · ');
}
