// PAUSE-TIPS (docs/notes/pause-tips.md): the unlock tutorials' cards, and the Tutorials page under Settings. Each card is the standard
// ornate menu (UI-STANDARD): the feature's picture, its few lines, and "Got it". A card the game raises is guarded (`popupGuardRules.ts`):
// its first moment is deaf to taps, and no tap outside it closes it. The rules (what is due, what is seen) are `tutorialRules.ts`.

import { shopOn } from './iapView';
import { menuChoice, menuFoot, menuNote, menuSection, menuWell, ornateMenu } from './ornateMenu';
import { iconEl } from './sweepIcons';
import { dueOnPage, tutorialShown, unreadTutorials, resetTutorials, tutorialOf, tutorialSeen, TUTORIALS, markTutorialSeen, type Tutorial, type TutorialId, type TutorialPage } from './tutorialRules';
import type { Meta } from './sim/meta';
import { replayFirstSteps } from './firstStepsRules';
import { openDecreeCard } from './decreeCard';
import { DECREE_TUTORIAL, decreeOfRuler } from './decreeWords';
import { settings } from './settings';

let metaOf: (() => Meta) | null = null;
let saveIt: () => void = () => undefined;
/** FIRST-HOUR-2: whether a hero's reveal is showing or waiting (the page passes the reveal's own `revealing`; this module stays free of
 *  the reveal's drawing, for the modules the tests load). */
let revealing: () => boolean = () => false;

/** The page tells the cards where the save is, once it is loaded, and how to know a hero's reveal is up. */
export function bindTutorials(meta: () => Meta, save: () => void, reveal?: () => boolean): void {
  metaOf = meta;
  saveIt = save;
  if (reveal) revealing = reveal;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The picture and the lines of one tutorial, into `parent`. */
function fill(parent: HTMLElement, t: Tutorial): void {
  if (t.art) {
    const img = el('img', 'tuArt');
    img.src = t.art;
    img.alt = '';
    parent.append(img);
  }
  const well = menuWell(parent);
  const list = el('ul', 'tuLines');
  for (const line of t.lines) list.append(iconEl('li', '', line));
  well.append(list);
}

/** One tutorial's card: "Got it" closes it (as do Escape and the phone's Back) and calls `done`. `index` of `count` when several queue. */
export function showTutorial(id: TutorialId, at: { index: number; count: number }, done: () => void, asked = false): void {
  const t = tutorialOf(id);
  if (!t) return done();
  // (a deploy screen's tutorial lights what it talks about, while that is on show: the tips' own glow)
  const lit = t.point && !asked ? document.querySelector<HTMLElement>(t.point) : null;
  // (TAVERN-FIT: the tavern's tab out of sight is kept in its cell but hidden from view, so a thing on it is not lit either)
  const lights = !!lit && lit.getClientRects().length > 0 && !lit.closest('[hidden]') && getComputedStyle(lit).visibility !== 'hidden';
  if (lights) lit!.classList.add('tipLit');
  const menu = ornateMenu({
    id: 'tutorialCard',
    eyebrow: t.at === 'deploy' || t.at === 'fight' ? 'Before the wave' : t.at === 'decreeFull' ? 'In the fight' : 'A word of advice',
    title: t.title,
    asked,
    onClose: () => {
      if (lights) lit!.classList.remove('tipLit');
      done();
    },
  });
  if (lights) spotlight(menu.root, lit!);
  fill(menu.body, t);
  if (at.count > 1) menuNote(menu.body, `${at.index + 1} of ${at.count}`).classList.add('tuCount');
  menuFoot(menu, { primary: { label: at.index + 1 < at.count ? 'Got it · next' : 'Got it', onClick: () => menu.close() } });
}

/** The lit thing kept in sight: the veil's dim opens round it (a spotlight), and a thing in the lower half has the card set above it. */
function spotlight(veil: HTMLElement, lit: HTMLElement): void {
  const r = lit.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const rad = Math.max(r.width, r.height) / 2 + 14;
  veil.classList.add('tuSpot');
  veil.style.background = `radial-gradient(circle at ${cx}px ${cy}px, transparent 0 ${rad}px, rgba(5, 7, 5, 0.6) ${rad + 24}px)`;
  if (cy > window.innerHeight / 2) {
    veil.classList.add('tuAbove');
    veil.style.setProperty('--tu-room', `${Math.max(240, r.top - 10)}px`);
  }
}

/** FIX-FIRST-HOUR: a tip's bubble is on the screen (`tips.ts`). A page's card used to come up over it: two things said at once, the
 *  bubble left under the card's shade. */
const tipUp = (): boolean => !!document.querySelector('#tip:not([hidden])');

/** A page's own tutorials, the first time it is opened with them due: one after another, each seen once it is closed. */
let pageBusy = false;
export function offerPageTutorials(page: TutorialPage): void {
  const m = metaOf?.();
  if (!m || pageBusy) return;
  // (FIRST-HOUR-2: never over a hero's reveal, showing or waiting: asked again once it is closed)
  // (FIX-FIRST-HOUR: nor over a tip's bubble: the bubble first, the card once it has gone)
  if (revealing() || tipUp()) {
    setTimeout(() => offerPageTutorials(page), 1000);
    return;
  }
  const ids = dueOnPage(m, page);
  if (!ids.length) return;
  pageBusy = true;
  const next = (i: number): void => {
    if (i >= ids.length) {
      pageBusy = false;
      return;
    }
    // (after the page's own drawing, so the card is the one on top; a hero's reveal begun meanwhile goes first)
    const show = (): void => {
      if (revealing() || tipUp()) {
        setTimeout(show, 1000);
        return;
      }
      showTutorial(ids[i], { index: i, count: ids.length }, () => {
        markTutorialSeen(m, ids[i]);
        saveIt();
        next(i + 1);
      });
    };
    setTimeout(show, i ? 0 : 250);
  };
  next(0);
}

/** FIRST-HOUR-4: how many explanations are open to the save and not read yet (the Settings row's count). */
export const unreadCount = (): number => { const m = metaOf?.(); return m ? unreadTutorials(m, shopOn()).length : 0; };

/** Settings › Tutorials: every explanation, to read again, and "Show tips again". "‹ Back" returns to Settings. */
export function openTutorialsPage(onClose?: () => void): void {
  const m = metaOf?.();
  const menu = ornateMenu({ id: 'tutorials', eyebrow: 'Settings', title: 'Tutorials', sub: 'Every explanation the game gives, to read when you like', kind: 'sheet', asked: true, onClose });
  const groups: [string, (t: Tutorial) => boolean][] = [
    ['On the deploy screen', (t) => t.at === 'deploy'],
    ['In the fight', (t) => t.at === 'fight' || t.at === 'decreeFull'],
    ['Around the keep', (t) => t.at !== 'deploy' && t.at !== 'fight' && t.at !== 'decreeFull'],
  ];
  const unread = m ? unreadTutorials(m, shopOn()) : [];
  for (const [name, pick] of groups) {
    const grid = menuSection(menu.body, name, 'tap one to read it', 2);
    // (OWNER-LIST B: the Nemesis War's are not listed while the War is off, `tutorialShown`)
    for (const t of TUTORIALS.filter((t) => pick(t) && tutorialShown(t) && (!t.shopOnly || shopOn()))) {
      const seen = !m || tutorialSeen(m, t.id);
      // (DECREE-EXPLAIN: the Decree's own card, naming the ruler's Decree)
      const read = () => {
        // (FIRST-HOUR-4: read here, it is read: its mark goes)
        if (m && !tutorialSeen(m, t.id)) {
          markTutorialSeen(m, t.id);
          saveIt();
          b.classList.remove('unseen');
        }
        return t.id === DECREE_TUTORIAL ? openDecreeCard(decreeOfRuler(settings().ruler)) : showTutorial(t.id, { index: 0, count: 1 }, () => undefined, true);
      };
      const b = menuChoice(grid, { title: t.title, lines: [t.when], onPick: read });
      b.classList.add('tuRow');
      b.classList.toggle('unseen', !seen);
      b.classList.toggle('unread', !!m && unread.includes(t.id));
      if (t.art) {
        const ico = el('span', 'omIco');
        const img = el('img');
        img.src = t.art;
        img.alt = '';
        ico.append(img);
        b.prepend(ico);
      }
    }
  }
  const again = menuSection(menu.body, 'Start again', 'every tip and explanation shows once more, as its moment comes', 2);
  // (FIRST-STEPS: the guided run again, from the next army run's first deploy, then the camp's tour)
  const replay = menuChoice(again, {
    title: 'Replay the tutorial',
    lines: ['The guided first steps, from your next army run'],
    onPick: () => {
      if (m) {
        replayFirstSteps(m);
        saveIt();
      }
      replayHook();
      replay.querySelector('b')!.textContent = 'The tutorial will replay';
    },
  });
  replay.classList.add('fsReplay');
  const reset = menuChoice(again, {
    title: 'Show tips again',
    onPick: () => {
      if (m) {
        resetTutorials(m);
        saveIt();
      }
      againHook();
      reset.querySelector('b')!.textContent = 'Tips will show again';
      for (const r of menu.body.querySelectorAll('.tuRow')) r.classList.add('unseen');
    },
  });
  menuFoot(menu, { back: { word: 'back' } });
}

/** FIRST-STEPS: what "Replay the tutorial" does beside the save (the old tips it covers kept quiet: `tips.ts`). */
let replayHook: () => void = () => undefined;
export function onReplayTutorial(fn: () => void): void {
  replayHook = fn;
}

/** The first-run tips' own reset, which "Show tips again" also does (`tips.ts`; kept apart so this file needs no tips). */
let againHook: () => void = () => undefined;
export function onShowTipsAgain(fn: () => void): void {
  againHook = fn;
}
