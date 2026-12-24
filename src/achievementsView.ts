// The achievements page (from the home screen) and the toast that pops up when one is earned. Only reads the meta and
// the achievement list; the rules are in `src/sim/achievements.ts`.

import { medalUrl } from './achievementMedalRules';
import { AWARD_LINES } from './quipData';
import { shownAchievements, claimable, stonesOfAchievement, unclaimed, type Achievement } from './sim/achievements';
import type { Meta } from './sim/meta';
import { fightToastTop, toastFloor } from './hudClear';
import { reclearQuip } from './quipView';
import { readMs } from './popupGuardRules';
import { ravens } from './ravenWords';
import { count as countOf } from './sim/numWords';

/** The Achievements page: every achievement, the earned ones marked, the counting ones with a bar. One earned and not yet
 *  claimed has a Claim button (they come first), and `claim` takes its crowns and stones (or every waiting one's, for Claim all). */
export function drawAchievements(body: HTMLElement, m: Meta, claim: (ids: string[]) => void = () => {}): void {
  const shown = shownAchievements(m);
  const got = shown.filter((a) => m.achievements.includes(a.id)).length;
  const count = document.createElement('p');
  count.className = 'hint';
  count.textContent = `${got} of ${shown.length} achievements. Each one pays crowns and ravens once: tap Claim to take them.`;
  body.append(count);
  const waiting = unclaimed(m);
  if (waiting.length > 1) {
    const all = document.createElement('button');
    all.className = 'primary claimAll';
    all.textContent = `Claim all · +${countOf(waiting.reduce((n, a) => n + a.crowns, 0), 'crown')}, +${ravens(waiting.reduce((n, a) => n + stonesOfAchievement(a), 0))}`;
    all.addEventListener('click', () => claim(waiting.map((a) => a.id)));
    body.append(all);
  }
  const order = [...waiting, ...shown.filter((a) => !claimable(m, a.id))];
  for (const a of order) body.append(row(a, m, claim));
}

/** "1 stone", "3 stones" */
const stoneWord = (n: number): string => ravens(n);

function row(a: Achievement, m: Meta, claim: (ids: string[]) => void): HTMLElement {
  const done = m.achievements.includes(a.id);
  const ready = claimable(m, a.id);
  const el = document.createElement('div');
  el.className = `brow ach${done ? ' done' : ''}${ready ? ' ready' : ''}`;
  const text = document.createElement('div');
  const name = document.createElement('b');
  name.textContent = a.name;
  // (RELEASE-ART: the painted medal; ART-WIRE-7: one of eight by theme, art-source/ui/achievement-medals.png)
  const medal = document.createElement('i');
  // (ART-WIRE-7: each achievement wears its own theme's medal, `medalUrl`; ART-WIRE-7c: in full colour once earned, claimed or waiting
  //  to be, with its gleam; dim until then)
  medal.className = `achMedal themed${done ? ' lit' : ''}`;
  medal.style.setProperty('--medal', `url(${medalUrl(a.id)})`);
  medal.setAttribute('aria-hidden', 'true');
  const what = document.createElement('em');
  what.textContent = `${a.text} · ${countOf(a.crowns, 'crown')}, ${stoneWord(stonesOfAchievement(a))}`;
  text.append(name, what);
  const line = AWARD_LINES[a.id];
  if (line) text.append(Object.assign(document.createElement('small'), { className: 'achLine', textContent: line }));
  const meter = a.meter?.(m);
  if (meter && !done) {
    const bar = document.createElement('div');
    bar.className = 'xpbar';
    const fill = document.createElement('span');
    fill.style.width = `${(meter.now / meter.need) * 100}%`;
    bar.append(fill);
    const p = document.createElement('span');
    p.textContent = `${meter.now} of ${meter.need}`;
    text.append(bar, p);
  }
  el.append(medal, text);
  if (ready) {
    const take = document.createElement('button');
    take.className = 'primary';
    take.textContent = `Claim +${a.crowns} · ${stoneWord(stonesOfAchievement(a))}`;
    take.addEventListener('click', () => claim([a.id]));
    el.append(take);
  }
  return el;
}

/** Pop up a toast for each achievement just earned, one after another. */
export function noteAchievements(list: readonly Achievement[]): void {
  for (const a of list) noteNotice(`Achievement: ${a.name} · claim ${countOf(a.crowns, 'crown')} and ${stoneWord(stonesOfAchievement(a))}`);
}

/** The one-time toast for a save from before the summoning stones: the stones it was given so it is not set back. */
export function toastStones(n: number): void {
  toast(`${ravens(n)}: crowns now buy chests, and chests hold ravens`);
}

/** Toasts for these lines, one after another (DEPLOY-ZOOM: an earned deploy helper's unlocking). */
export function toastLines(lines: readonly string[]): void {
  for (const line of lines) toast(line);
}

/** UX-FIXES: toasts wait in one queue and show one at a time in one lane under the top bar (they covered the crowns, the gear and the version line). */
const waiting: string[] = [];
let showing = false;

/** POPUP-GUARD: every line told since the run began, so its recap can list what a toast said to a player who missed it. */
const told: string[] = [];
/** The lines the toasts have told since `clearNotices` (each once, in order). */
export const toldNotices = (): string[] => [...told];
/** A new run: its notices start empty. */
export function clearNotices(): void {
  told.length = 0;
}

/** Keep a line for the run's recap without a toast (a skill's level, which the wave's card told). */
export function noteNotice(line: string): void {
  if (!told.includes(line)) told.push(line);
}

/** Keep these lines for the run's recap, without a toast. */
export const noteLines = (lines: readonly string[]): void => lines.forEach(noteNotice);

function toast(line: string): void {
  noteNotice(line);
  waiting.push(line);
  if (showing) return;
  // (FIX-RUNS: once the page's own turn is done: a wave's achievements are told as its card goes up, and the first flashed for a tenth of a second
  // before the card was there to hold it back)
  showing = true;
  setTimeout(next, 0);
}

/** SWEEP-1110 (the director's call): a toast never covers an open card or sheet. While one is open (an ornate card, the hero sheet, a
 *  skill's sheet in a fight, Settings) the toasts wait in their queue, and show once it closes. */
// (FIX-UI: and the run's recap, whose waves, time and gold a toast lay over)
// (FIRST-HOUR: the wave's result card counts too: the first win's achievement toast sat on its gold, crowns and stars)
const CARDS = '.om, #hmSheet:not([hidden]), #settings:not([hidden]), #result:not([hidden])';
// (FIX-RUNS: and a deploy: its board, its bench and the king's relics are all in use, and the lane lay over the seal and the placement rows. The
// toasts wait for the fight, whose lane is clear, or the camp)
const deploying = (): boolean => document.body.dataset.phase === 'deploy' && !!document.getElementById('home')?.hidden;
const cardOpen = (): boolean => deploying() || [...document.querySelectorAll<HTMLElement>(CARDS)].some((e) => e.offsetParent !== null || (getComputedStyle(e).position === 'fixed' && getComputedStyle(e).display !== 'none'));
const CARD_POLL_MS = 300;

function next(): void {
  if (waiting.length && cardOpen()) {
    showing = true;
    setTimeout(next, CARD_POLL_MS);
    return;
  }
  const line = waiting.shift();
  if (line === undefined) {
    showing = false;
    return;
  }
  showing = true;
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = line;
  // (COMBAT-HUD: in a fight the lane is under the spell row and the boss's bar, and the toast fades in there rather than sliding down
  // over them)
  const lane = fightToastTop();
  if (lane !== undefined) {
    el.classList.add('lane');
    el.style.top = `${Math.round(lane)}px`;
  }
  document.body.append(el);
  // (FIRST-FIVE: never over a title or a Back button: the lane starts under the page's head when that is lower than its usual place)
  if (lane === undefined) {
    const floor = toastFloor();
    if (floor > (parseFloat(getComputedStyle(el).top) || 0)) el.style.top = `${Math.round(floor)}px`;
  }
  // (a quip's bubble already up steps out of the toast's lane)
  if (lane !== undefined) reclearQuip();
  requestAnimationFrame(() => el.classList.add('show'));
  // (a card opened while it shows: it steps aside at once, and its line goes back to the front of the queue for when the card closes)
  const watch = setInterval(() => {
    if (!cardOpen()) return;
    clearInterval(watch);
    clearTimeout(done);
    el.remove();
    waiting.unshift(line);
    next();
  }, CARD_POLL_MS / 3);
  const done = setTimeout(() => {
    clearInterval(watch);
    el.classList.remove('show');
    setTimeout(() => {
      el.remove();
      next();
    }, 450);
    // (POPUP-GUARD: a line stays long enough to read: about two seconds at the least, longer with its length)
  }, readMs(line));
}
