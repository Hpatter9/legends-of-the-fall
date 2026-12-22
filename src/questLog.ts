// The quest ledger (QUESTS batch 1's log; QUEST-BOARD took its Active and Board tabs onto the quest board, `questBoard.ts`): a sheet over
// the home screen with its tabs as a row of pills. Done: the quests handed in, newest first, with their giver's last word, a keepsake if
// one came with it, and how many times a repeatable has been done.
// The Eidolons tab (EIDOLON-CHAINS): the six Eidolons' chains, their pieces and the part going (`eidolonChainView.ts`); it shows once
// the first chain has been offered.

import { resumeWord } from './livesKeptRules';
import { glyphWord } from './paintedButton';
import { menuPick, menuSection } from './ornateMenu';
import { autoButton } from './autoAsk';
import { canAutoQuest } from './sim/autoReplay';
import { heroName } from './sim/heroNames';
import { TRIAL_SHARDS, trialMythic } from './sim/mythicEcho';
import { giverKeyOf, giverName, giverWords, questFace } from './questCard';
import { saidLine, toldPlainly } from './questBoardRules';
import { questById } from './sim/questData';
import { starLine } from './sim/questStars';
import { FAIL_COOLDOWN, daysSince, timesDone } from './sim/quests';
import type { Meta } from './sim/meta';
import { todayKey } from './modes';
import { battleOfQuest, canFightBattle } from './sim/questRun';
import { chainsShown, summonerWaiting } from './sim/eidolonChains';
import { drawEidolonsTab } from './eidolonChainView';
import type { Destination } from './sim/questGoto';
import { iconEl } from './sweepIcons';

export type LogTab = 'eidolons' | 'done';

/** The ledger's tabs in order. The Eidolons tab (Askel, Nivra, Aurelan, Voltara, Gorm and Vaelkhar's chains) shows once a chain has been
 *  offered (`chainsShown`): `shown` is for the tabs that always show. */
export const LOG_TABS: readonly { id: LogTab; label: string; shown: boolean }[] = [
  { id: 'done', label: 'Done', shown: true },
  { id: 'eidolons', label: 'Eidolons', shown: false },
];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export interface LogHooks {
  /** The save changed: save it and redraw the home screen. `hold` (QUEST-COMPLETE): a hero the change brought waits for its reveal, which
   *  plays when `changed()` is called again without it (as the Quest complete card closes). */
  changed(hold?: boolean): void;
  close(): void;
  /** QUEST-COMPLETE: show the quest board (the Quest complete card's "The next part" and "Quest board"). */
  board?(): void;
  /** Begin (or carry on) a quest battle (batch 2): the page opens the party with its cast locked in. */
  fight?(battle: string, auto?: number): void;
  /** The quest battle saved part-way, if there is one (its Fight reads Continue). */
  saved?(): string | null;
  /** LIVES-KEPT: and the lives it has left. */
  savedLives?(): number | null;
  /** EIDOLON-CHAINS: go to the Summoner in the Sanctum, and play a chain's prologue again. */
  summoner?(): void;
  story?(chain: string): void;
  /** "Take me there": go where a goal is done (UI batch 1: `sim/questGoto.ts`; the page closes the log and opens the fight, the mode or the screen). */
  goTo?(dest: Destination): void;
}

/** Draw the log on a tab into `box`. FIRST-FIVE (the release audit's finding 11): the log is a standard ornate menu now (`home.ts`
 *  `openQuests` opens the sheet, with its title and Back): `framed` draws only the body into the menu's body, the tabs as the menu's own
 *  gilded choices. Left out, the log draws its own head and pills into a bare box (the art labs). */
export function drawQuestLog(box: HTMLElement, m: Meta, tab: LogTab, hooks: LogHooks, framed = false): void {
  if (framed) box.classList.add('qlog');
  else box.className = 'hsheet qlog';
  box.replaceChildren();
  const redraw = (t: LogTab = tab) => drawQuestLog(box, m, t, hooks, framed);
  const shown = LOG_TABS.filter((x) => x.shown || (x.id === 'eidolons' && chainsShown(m)));
  const label = (_id: LogTab, word: string): string => word;
  const badge = (b: HTMLElement, id: LogTab) => {
    if (id === 'eidolons' && summonerWaiting(m)) b.append(el('i', 'qlDot', '!'));
  };
  const pick = (id: LogTab) => redraw(id);
  const list = el('div', 'qlList');
  if (framed) {
    const grid = menuSection(box, undefined, undefined, 4);
    grid.classList.add('qlPick');
    grid.setAttribute('role', 'tablist');
    grid.style.gridTemplateColumns = `repeat(${shown.length}, minmax(0, 1fr))`;
    const rows = menuPick(grid, shown, shown.find((t) => t.id === tab), (t) => ({ title: label(t.id, t.label) }), (t) => pick(t.id));
    rows.forEach((b, i) => {
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(shown[i].id === tab));
      badge(b, shown[i].id);
    });
  } else {
    const head = el('div', 'qlHead');
    head.append(el('h3', '', 'Quests'));
    const shut = el('button', 'qlShut', '‹ Back');
    glyphWord(shut);
    shut.setAttribute('aria-label', 'Close the quest log');
    shut.addEventListener('click', hooks.close);
    head.append(shut);
    const tabs = el('div', 'qlTabs');
    tabs.setAttribute('role', 'tablist');
    for (const t of shown) {
      const b = el('button', `qlTab${t.id === tab ? ' on' : ''}`, label(t.id, t.label));
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(t.id === tab));
      badge(b, t.id);
      b.addEventListener('click', () => pick(t.id));
      tabs.append(b);
    }
    box.append(head, tabs);
  }
  if (tab === 'eidolons') drawEidolonsTab(list, m, hooks);
  else drawDone(list, m, hooks);
  box.append(list);
}

const empty = (list: HTMLElement, line: string) => list.append(el('p', 'qlEmpty', line));

function drawDone(list: HTMLElement, m: Meta, hooks: LogHooks): void {
  const done = m.quests?.done ?? [];
  // (QUESTS-3: the quests that failed, struck through, until they are back on the board)
  const today = todayKey();
  for (const [id, when] of Object.entries(m.quests?.failed ?? {})) {
    const q = questById(id);
    const back = FAIL_COOLDOWN - daysSince(when, today);
    if (!q || back <= 0) continue;
    const row = el('div', 'qlRow failed');
    const body = el('div', 'qlBody');
    body.append(el('b', 'qlStruck', q.title), el('small', 'qlWarn', `Failed: back on the board in ${back} day${back === 1 ? '' : 's'}`));
    row.append(questFace(q), body);
    list.append(row);
  }
  if (!done.length) return list.children.length ? undefined : empty(list, 'No quests handed in yet.');
  for (const id of [...done].reverse()) {
    const q = questById(id)!;
    const row = el('div', 'qlRow done');
    const body = el('div', 'qlBody');
    const title = el('b', '', q.title);
    const n = timesDone(m, id);
    // (a repeatable's count: "×3")
    if (q.repeat) title.append(el('i', 'qlTimes', `×${n}`));
    body.append(title, iconEl('small', 'qlStars', starLine(q)), el('small', 'qlGiver', giverName(giverKeyOf(q)).name), el('small', 'qlWord', saidLine(giverWords(q, q.done[0]), toldPlainly(q))));
    if (q.reward.keepsake) body.append(el('small', 'qlKeep', `Keepsake: ${q.reward.keepsake}`));
    row.append(questFace(q), body);
    // (batch 2: a quest battle won can be fought again for practice; it pays nothing)
    const qb = battleOfQuest(id);
    if (qb && hooks.fight && canFightBattle(m, qb.id)) {
      const side = el('div', 'qlSide');
      const again = el('button', 'qlReplay', hooks.saved?.() === qb.id ? resumeWord('Continue', hooks.savedLives?.()) : 'Replay');
      // (a Mythic's trial is the one replay that pays: a few rank shards for that Mythic, once a day, `mythicEcho.ts`)
      const mythic = trialMythic(qb.id);
      again.title = mythic && m.unlocked.includes(mythic) ? `Fight it again: won, ${heroName(mythic)} gains ${TRIAL_SHARDS} renewed oaths (once a day)` : 'Fight it again for practice: no reward';
      again.addEventListener('click', () => hooks.fight!(qb.id));
      side.append(again);
      // (a battle already won can also be repeated on its own: Auto, within the day's tickets)
      if (canAutoQuest(m, qb.id)) side.append(autoButton(m, qb.title, (n) => hooks.fight!(qb.id, n), 'qlReplay auto'));
      row.append(side);
    }
    list.append(row);
  }
}
