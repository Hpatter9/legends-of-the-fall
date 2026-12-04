// QUEST-BOARD (the owner's ask, docs/notes/quest-board.md): the quest menu as a board with papers pinned on it. The page is the standard ornate
// sheet ("Quest board", "‹ Back"); its body is the board, which never scrolls: a frame round a cork, and on it the six places, each a paper
// pinned up at a slight angle, of its quest's kind (parchment, a torn notice, a sealed letter, a wanted poster, a scroll, a small card).
//
// - A paper not yet read wears a small red marker. A tap opens it full size, as if reading the paper itself (its hand-lettered title, who
//   gives it, the task, the reward and how far it is); opening it is reading it, and only from then does anything count.
// - A paper done is stamped Complete: the stamp thumps down the first time the board shows it so. Opened, it shows its reward and Claim;
//   claimed, the reward is paid and the paper is torn down, its pin left in the cork with a scrap of paper. The place stays empty until the
//   board is left and opened again (`openBoard`), when the pool's next paper is pinned up there.
// - Nothing on the board can be swapped, rerolled or dropped.
//
// The rules are the sim's (`sim/questBoard.ts`, `sim/quests.ts`); the places and the papers' words are `questBoardRules.ts`. The papers are
// drawn in CSS (`questBoard.css`) until their painted art lands (`docs/notes/quest-board-art-prompts.md`).

import { menuFoot, ornateMenu, type OrnateMenu } from './ornateMenu';
import { boardPlaces, claimPaper, openBoard, paperKind, questAt, readPaper, type BoardPlace } from './sim/questBoard';
import { trackedQuest, trackQuest } from './sim/quests';
import { rewardOf } from './sim/questPay';
import { giverKeyOf, giverName, giverWords, rewardText } from './questCard';
import { layBoard, paperText, readSize, stampsToLand, type PaperBox, type PaperText } from './questBoardRules';
import { ruleLines, questPlace, type Destination } from './sim/questGoto';
import { battleOfQuest, canFightBattle } from './sim/questRun';
import { openQuestComplete } from './questComplete';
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

/**
 * One paper as it hangs on the board: its kind's look, its title and who gives it, and its state plainly (the owner's ask, "a way to tell if
 * you've looked at it"): **unread**, closed its kind's way (a letter's wax seal unbroken, a scroll tied with a ribbon and sealed, a card
 * folded, the rest with a corner folded over), a little dim, with a soft glow and a "! New" tag and no progress; **taken up** (read), flat
 * and at full colour, a sealed kind's seal broken, a small flag on its nail and its progress written in ink ("2 of 10");
 * **complete**, the same with the stamp.
 */
function paperOnBoard(t: PaperText, box: PaperBox, landing: boolean): HTMLButtonElement {
  const p = el('button', `qbPaper k-${t.kind} s-${t.state}`);
  p.type = 'button';
  place(p, box);
  const face = el('span', 'qbFace');
  if (t.kind === 'wanted' && !/^wanted/i.test(t.title)) face.append(el('span', 'qbWanted', 'Wanted'));
  face.append(el('b', 'qbTitle', t.title), el('small', 'qbGiver', t.giver));
  if (t.state === 'going') face.append(inkLine(t));
  p.append(face, pin(box));
  if (t.state === 'unread') {
    // (each kind closed its own way: a letter sealed, a scroll tied and sealed, a card folded, the rest with a corner folded over)
    if (t.kind === 'letter') p.append(el('i', 'qbWax'));
    else if (t.kind === 'scroll') p.append(el('i', 'qbRibbon'), el('i', 'qbWax'));
    else if (t.kind === 'card') p.append(el('i', 'qbCrease'));
    else p.append(el('i', 'qbFold'));
    p.append(el('i', 'qbNewTag', '! New'));
    p.setAttribute('aria-label', `${t.title}, from ${t.giver}: sealed, not yet read. Open it to take it up`);
  } else {
    // (taken up: a sealed kind's seal broken, and a small flag on its nail)
    if (t.kind === 'letter' || t.kind === 'scroll') p.append(el('i', 'qbWax broken'));
    p.querySelector('.qbPin')?.append(el('i', 'qbFlag'));
  }
  if (t.state === 'complete') {
    p.append(el('i', `qbStamp${landing ? ' landing' : ''}`, 'Complete'));
    p.setAttribute('aria-label', `${t.title}: complete. Open it to claim the reward`);
  } else p.setAttribute('aria-label', `${t.title}, from ${t.giver}: taken up, ${t.progress}. Read it`);
  return p;
}

/** A pin, at its place across a paper's top. */
function pin(box: PaperBox): HTMLElement {
  const i = el('i', 'qbPin');
  i.style.left = `${box.pin}px`;
  return i;
}

/** Lay an element at a place's box (its middle, size and tilt). */
function place(e: HTMLElement, box: PaperBox): void {
  e.style.left = `${box.x - box.w / 2}px`;
  e.style.top = `${box.y - box.h / 2}px`;
  e.style.width = `${box.w}px`;
  e.style.height = `${box.h}px`;
  e.style.setProperty('--tilt', `${box.deg}deg`);
}

/** An empty place: a paper torn down this visit leaves its pin and a scrap; an empty place with nothing waiting shows the pin's hole. */
function emptyPlace(box: PaperBox, torn: boolean): HTMLElement {
  const e = el('div', `qbEmpty${torn ? ' torn' : ''}`);
  place(e, box);
  e.style.setProperty('--tilt', '0deg');
  if (torn) e.append(el('i', 'qbScrap'));
  const p = pin(box);
  p.style.left = '50%';
  e.append(p);
  e.setAttribute('aria-hidden', 'true');
  return e;
}

/** Shrink a read paper's words until they fit it (it never scrolls). */
function fitWords(box: HTMLElement): void {
  let size = 1;
  box.style.setProperty('--fit', '1');
  for (let i = 0; i < 12 && box.scrollHeight > box.clientHeight + 1; i++) {
    size -= 0.05;
    box.style.setProperty('--fit', size.toFixed(2));
  }
}

/** The quest board, over the home screen. `focus`: open it on that quest's paper (read at once, as a tap on it would). */
export function openQuestBoard(m: Meta, hooks: BoardHooks, focus?: string): OrnateMenu {
  const date = todayKey();
  // (the board opened: the pool's papers pinned into every empty place, before anything is drawn)
  const filled = openBoard(m, date);
  if (filled.length) hooks.changed();
  const torn = new Set<number>();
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
  const scraps = el('div', 'qbOld');
  for (let i = 0; i < 5; i++) scraps.append(el('i'));
  board.append(el('i', 'qbRoof'), el('i', 'qbBeam'), el('i', 'qbPost l'), el('i', 'qbPost r'), cork, scraps);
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
      menuFoot(menu, { back, primary: { label: hooks.saved?.() === qb.id ? 'Continue' : 'Fight', disabled: !canFightBattle(m, qb.id), onClick: () => hooks.fight!(qb.id) } });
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
    places.forEach((p: BoardPlace) => {
      const box = boxes[p.at];
      if (p.state === 'empty' || p.at === tearing) {
        if (p.at !== tearing) cork.append(emptyPlace(box, torn.has(p.at)));
        return;
      }
      const t = textOf(m, p.at, date)!;
      const paper = paperOnBoard(t, box, land.includes(p.id!));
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
    const size = readSize(t.kind, body.clientWidth, body.clientHeight);
    const sheet = el('article', `qbSheet k-${t.kind} s-${t.state}`);
    sheet.style.width = `${size.w}px`;
    sheet.style.height = `${size.h}px`;
    sheet.setAttribute('aria-label', `${t.title}, from ${t.giver}`);
    const words = el('div', 'qbWords');
    if (takingUp) {
      const taken = iconEl('p', 'qbTaken', '✓ Quest taken up: it counts from now');
      taken.setAttribute('role', 'status');
      words.append(taken);
    }
    if (t.kind === 'wanted' && !/^wanted/i.test(t.title)) words.append(el('p', 'qbWanted', 'Wanted'));
    words.append(el('h3', 'qbTitle', t.title), el('p', 'qbFrom', `From ${t.giver.replace(/^A /, 'a ')}`));
    for (const w of t.words) words.append(el('p', 'qbSaid', `“${w}”`));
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
    // (its seal: cracking open as it is taken up, else broken)
    if (t.kind === 'letter' || t.kind === 'scroll') sheet.append(el('i', `qbWax ${takingUp ? 'cracking' : 'broken'}`));
    if (takingUp) sheet.classList.add('takingUp');
    if (t.state === 'complete') sheet.append(el('i', 'qbStamp', 'Complete'));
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
    if (!claimPaper(m, qa.q.id, date)) return;
    play('coinClaim');
    hooks.changed(true);
    torn.add(at);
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
      if (snap) openQuestComplete(questCompleteView(snap), { quest: qa.q, onClose: () => hooks.revealed?.() });
      else hooks.revealed?.();
    };
    if (tearing === null) return done();
    const rip = el('div', `qbRip k-${kind}`);
    place(rip, box);
    for (const side of ['l', 'r']) {
      const half = el('span', `qbHalf ${side} k-${kind}`);
      const face = el('span', 'qbFace');
      face.append(el('b', 'qbTitle', t.title), el('small', 'qbGiver', t.giver));
      half.append(face);
      rip.append(half);
    }
    rip.append(el('i', 'qbStamp', 'Complete'));
    const left = el('div', 'qbEmpty torn');
    place(left, box);
    left.style.setProperty('--tilt', '0deg');
    const p = pin(box);
    p.style.left = '50%';
    left.append(el('i', 'qbScrap'), p);
    cork.append(left, rip);
    setTimeout(() => play('rustle'), 220);
    setTimeout(done, 900);
  };

  const menuSub = () => {
    const sub = menu.card.querySelector('.omSub');
    if (sub) sub.textContent = subLine(m);
  };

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
  if (!up) return 'Nothing pinned up yet: come back when there is work';
  return [`${up} paper${up === 1 ? '' : 's'} up`, unread ? `${unread} unread` : '', complete ? `${complete} complete` : ''].filter(Boolean).join(' · ');
}
