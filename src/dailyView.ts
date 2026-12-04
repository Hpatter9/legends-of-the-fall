// The daily challenge's start card (opened by the camp's notice board): the boss of the day, the land, what the run is, and what
// clearing it pays. The rules are in `src/sim/daily.ts` and `modes.ts`; this only draws them.

import { dailyBoss, DAILY_MID, DAILY_WAVES } from './sim/daily';
import { autoButton } from './autoAsk';
import { canAutoDaily } from './sim/autoReplay';
import { dailyStatus } from './sim/modes';
import { dailyArea } from './sim/dailySeed';
import { LIVES } from './sim/lives';
import type { Meta } from './sim/meta';
import { UNITS } from './sim/units';
import { portrait } from './render/sheets';
import { AREA_NAMES } from './menuArt';
import dailyChestUrl from './art/release/daily-chest.webp';
import { dailyTheme } from './sim/dailyThemes';
import { themeBlock } from './themeView';
import { iconEl } from './sweepIcons';
import { foeFace } from './foeFace';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** A date key as words: "Saturday 24 October". */
export function dayName(date: number): string {
  const d = new Date(Math.floor(date / 10000), (Math.floor(date / 100) % 100) - 1, date % 100);
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Show the start card for a date: `go` starts the run (a replay of a played date is practice), `back` closes the card. */
export function showDailyStart(m: Meta, date: number, go: (auto?: number) => void, back: () => void): void {
  const played = (m.daily[String(date)]?.plays ?? 0) > 0;
  const boss = UNITS[dailyBoss(date)];
  // (a themed day: its block under the heading, and a smaller boss: DAILY-BUILDS)
  const theme = dailyTheme(date);
  const root = el('div', `dayCard${theme ? ' themed' : ''}`);
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', `Daily challenge: ${boss.name}`);
  const head = el('div', 'dayHead');
  head.append(el('span', 'dayTitle', 'Daily challenge'), el('span', 'dayDate', dayName(date)));
  // (FOE-HIRES: the boss's painted face where it has one)
  const face = foeFace(boss.id, theme ? 72 : 144, portrait(boss.sheet, theme ? 96 : 144));
  face.classList.add('dayFace');
  const name = el('div', 'dayBoss');
  name.append(el('small', '', 'Boss of the day'), el('span', '', boss.name));
  const facts = el('ul', 'dayFacts');
  for (const [k, v] of [
    ['Land', AREA_NAMES[dailyArea(date)]],
    ['Run', `${DAILY_WAVES} waves, a mid-boss at ${DAILY_MID}`],
    ['Squad', theme ? "the day's five, and its hires" : 'the starting five'],
    ['Lives', `${LIVES} for the party`],
  ]) {
    const li = el('li');
    li.append(el('span', '', k), el('b', '', v));
    facts.append(li);
  }
  const prize = el('div', 'dayPrize');
  // (RELEASE-ART: the daily chest painted for the card, art-source/release/daily-chest.png; the chest that opens is still the pack's)
  const chest = el('img', 'dayChest dayChestArt');
  chest.src = dailyChestUrl;
  chest.alt = '';
  prize.append(chest, el('span', '', played ? 'Practice: no reward this time' : theme ? 'Clear it for a daily chest. The party never all down at once, a quick win, and the goal each add a bonus star.' : 'Clear it for a daily chest: crowns, summoning stones, maybe gear. A win with the party never all down at once, or a quick one, adds a bonus star to it.'));
  const status = iconEl('div', 'dayStatus', `Today: ${dailyStatus(m, date)}`);
  const row = el('div', 'dayBtns');
  const fight = el('button', 'primary', played ? 'Practice' : 'Fight!');
  const leave = el('button', '', '‹ Back');
  fight.addEventListener('click', () => {
    root.remove();
    go();
  });
  leave.addEventListener('click', () => {
    root.remove();
    back();
  });
  row.append(fight, leave);
  // (a daily already cleared today can be repeated as practice on its own, within the day's auto tickets)
  if (canAutoDaily(m, date)) {
    row.append(autoButton(m, 'Daily challenge (practice, no reward)', (n) => (root.remove(), go(n)), ''));
  }
  if (theme) {
    // (the boss beside its name, to leave room for the theme)
    const bossRow = el('div', 'dayBossRow');
    bossRow.append(face, name);
    root.append(head, themeBlock(theme), bossRow, facts, prize, status, row);
  } else root.append(head, face, name, facts, prize, status, row);
  document.body.append(root);
}
