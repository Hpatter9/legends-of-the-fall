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
import { lentLine } from './dailyLent';
import { themeBlock } from './themeView';
import { foeFace } from './foeFace';
import { menuFoot, menuNote, menuSection, menuWell, ornateMenu } from './ornateMenu';
import { costMark, staminaGate } from './staminaView';
import { runCost } from './sim/stamina';
import { twoTap } from './twoTap';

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

/** Show the start card for a date: `go` starts the run (a replay of a played date is practice), `back` closes the card. LOOSE-ENDS: the
 *  standard ornate card (a sheet over the camp), Close and Fight!; the run starts only on Fight!. FIX-RUNS: `running` is the run in
 *  progress the daily would take the place of (they share one save slot), in the camp's words ("Beast Packs · wave 4/15"): Fight! then
 *  asks first, "Leave ...?", as the army page does. */
export function showDailyStart(m: Meta, date: number, go: (auto?: number) => void, back: () => void, running: string | null = null): void {
  const played = (m.daily[String(date)]?.plays ?? 0) > 0;
  const boss = UNITS[dailyBoss(date)];
  // (STAMINA: the day's first is free, a practice costs its waves)
  const cost = runCost({ kind: 'daily', date, practice: played }, DAILY_WAVES);
  // (a themed day: its block under the heading, and a smaller boss: DAILY-BUILDS)
  const theme = dailyTheme(date);
  // (a tap on Fight! leaves by its own way: the card's onClose is only for leaving without one)
  let leaving = false;
  const menu = ornateMenu({ id: 'dailyCard', eyebrow: 'The Daily challenge', title: boss.name, sub: `${dayName(date)} · the boss of the day`, kind: 'sheet', asked: true, onClose: () => (leaving ? undefined : back()) });
  menu.card.classList.add('dayMenu');
  if (theme) menu.card.classList.add('themed');
  // (FOE-HIRES: the boss's painted face where it has one)
  const face = foeFace(boss.id, theme ? 72 : 120, portrait(boss.sheet, theme ? 96 : 120));
  face.classList.add('dayFace');
  if (theme) menu.body.append(themeBlock(theme));
  const lent = lentLine(m, date);
  if (lent) menuNote(menu.body, lent).classList.add('dayLent');
  const run = menuSection(menu.body, 'The run', undefined, 2).parentElement!;
  const rw = menuWell(run);
  const facts = el('ul', 'dayFacts');
  for (const [k, v] of dailyFacts(date)) {
    const li = el('li');
    li.append(el('span', '', k), el('b', '', v));
    facts.append(li);
  }
  const bossRow = el('div', 'dayBossRow');
  bossRow.append(face, facts);
  rw.append(bossRow);
  const prize = menuSection(menu.body, 'The chest', undefined, 2).parentElement!;
  const pw = menuWell(prize);
  const box = el('div', 'dayPrize');
  // (RELEASE-ART: the daily chest painted for the card, art-source/release/daily-chest.png; the chest that opens is still the pack's)
  const chest = el('img', 'dayChest dayChestArt');
  chest.src = dailyChestUrl;
  chest.alt = '';
  box.append(chest, el('span', '', dailyPrizeWords(played, !!theme)));
  pw.append(box);
  menuNote(menu.body, `Today: ${dailyStatus(m, date)}`).classList.add('dayStatus');
  // (a daily already cleared today can be repeated as practice on its own, within the day's auto tickets)
  // (FIX-RUNS: not with another run going: an auto practice would take its place without the question Fight! asks)
  if (canAutoDaily(m, date) && !running) {
    const row = el('div', 'dayBtns');
    row.append(autoButton(m, 'Daily challenge (practice, no reward)', (n) => staminaGate(m, cost) && ((leaving = true), menu.close(), go(n)), ''));
    menu.body.append(row);
  }
  const start = (): void => {
    if (!staminaGate(m, cost)) return;
    leaving = true;
    menu.close();
    go();
  };
  const foot = menuFoot(menu, {
    back: { word: 'close' },
    primary: { label: played ? 'Practice' : 'Fight!', onClick: () => (running ? undefined : start()) },
  });
  if (foot.primary) costMark(foot.primary, cost);
  if (running && foot.primary) twoTap(foot.primary, `Leave ${running}?`, start);
}

/** The run's facts on the Daily's card, a name and its words a row. FIX-PAID 2 (the director's call): the last row says the day's foes rise
 *  with the player's heroes (`dailyScale` in `sim/modes.ts`: they answer three quarters of the five's lasting power), so a level or a rank is
 *  not promised its whole worth here. The rule is as it was; only the words are new. */
export const DAILY_FOES = 'rise with your heroes';
export function dailyFacts(date: number): [string, string][] {
  return [
    ['Land', AREA_NAMES[dailyArea(date)]],
    ['Run', `${DAILY_WAVES} waves, a mid-boss at ${DAILY_MID}`],
    ['Squad', dailyTheme(date) ? "the day's five, and its hires" : 'the starting five'],
    ['Lives', `${LIVES} for the party`],
    ['Foes', DAILY_FOES],
  ];
}

/** The chest's words on the Daily's card (LOOSE-ENDS: no gear in a chest since KEPT-RELICS 4; relic shards took its place). */
export function dailyPrizeWords(played: boolean, themed: boolean): string {
  if (played) return 'Practice: no reward this time';
  return themed
    ? 'Clear it for a daily chest. The party never all down at once, a quick win, and the goal each add a bonus star.'
    : 'Clear it for a daily chest: crowns, ravens, and now and then relic shards. A win with the party never all down at once, or a quick one, adds a bonus star to it.';
}
