// The quest log (QUESTS batch 1): a sheet over the home screen (the hero sheet's `#hmSheet`, so it opens and closes the same way)
// with its tabs as a row of pills. Active: the quests taken, each with its goal, a bar, a Track pin and, once done, Hand in.
// Board: everything on offer from every giver, with Take. Done: the quests handed in, newest first, with their giver's last word,
// a keepsake if one came with it, and how many times a repeatable has been done. Batch 1b: a quest taken can be dropped (Drop, then
// a confirm on the row: its progress is lost).
// The Eidolons tab (EIDOLON-CHAINS): the six Eidolons' chains, their pieces and the part going (`eidolonChainView.ts`); it shows once
// the first chain has been offered.

import { glyphWord } from './paintedButton';
import { menuPick, menuSection } from './ornateMenu';
import { autoButton } from './autoAsk';
import { canAutoQuest } from './sim/autoReplay';
import { heroName } from './sim/heroNames';
import { TRIAL_SHARDS, trialMythic } from './sim/mythicEcho';
import { giverKeyOf, giverName, giverWords, offerFrom, questFace, rewardText } from './questCard';
import { questById } from './sim/questData';
import { rewardOf } from './sim/questPay';
import { LENGTHS, LENGTH_NAMES, lengthOf, starLine, starsOf, type QuestLength } from './sim/questStars';
import { ACTIVE_MAX, activeDef, CAMPAIGN_MAX, FAIL_COOLDOWN, cannotTake, dayNumber, isCampaign, countOf, daysLeft, dropQuest, handIn, isDone, needOf, objectivesOf, progressOf, takeQuest, timesDone, trackedQuest, trackQuest } from './sim/quests';
import type { Meta } from './sim/meta';
import { play } from './render/sound';
import { todayKey } from './modes';
import { battleOfQuest, canFightBattle } from './sim/questRun';
import { chainsShown, summonerWaiting } from './sim/eidolonChains';
import { drawEidolonsTab } from './eidolonChainView';
import { questPlace, ruleLines, type Destination } from './sim/questGoto';
import { takeMeThere } from './questGo';
import { openQuestComplete } from './questComplete';
import { questCompleteView, snapOf } from './questCompleteRules';
import { iconEl } from './sweepIcons';

export type LogTab = 'active' | 'board' | 'eidolons' | 'done';

/** The log's tabs in order. The Eidolons tab (Askel, Nivra, Aurelan, Voltara, Gorm and Vaelkhar's chains) shows once a chain has been
 *  offered (`chainsShown`): `shown` is for the tabs that always show. */
export const LOG_TABS: readonly { id: LogTab; label: string; shown: boolean }[] = [
  { id: 'active', label: 'Active', shown: true },
  { id: 'board', label: 'Board', shown: true },
  { id: 'eidolons', label: 'Eidolons', shown: false },
  { id: 'done', label: 'Done', shown: true },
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
  const s = m.quests;
  const count: Partial<Record<LogTab, number>> = { active: s?.active.length ?? 0, board: s?.offers.length ?? 0 };
  const shown = LOG_TABS.filter((x) => x.shown || (x.id === 'eidolons' && chainsShown(m)));
  const label = (id: LogTab, word: string): string => {
    if (id !== 'active') return word;
    // (QUESTS-3: three quests and one campaign: the campaign shows beside the count when one is taken)
    const camps = (s?.active ?? []).filter((a) => isCampaign(questById(a.id)!)).length;
    return `Active ${(count.active ?? 0) - camps}/${ACTIVE_MAX}${camps ? ` + ${camps}/${CAMPAIGN_MAX}` : ''}`;
  };
  const badge = (b: HTMLElement, id: LogTab) => {
    if (id === 'board' && count.board) b.append(el('i', 'qlDot', String(count.board)));
    if (id === 'eidolons' && summonerWaiting(m)) b.append(el('i', 'qlDot', '!'));
  };
  const pick = (id: LogTab) => {
    dropping = null;
    redraw(id);
  };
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
  if (tab === 'active') drawActive(list, m, () => redraw(), hooks);
  else if (tab === 'board') drawBoard(list, m, () => redraw(), hooks);
  else if (tab === 'eidolons') drawEidolonsTab(list, m, hooks);
  else drawDone(list, m, hooks);
  box.append(list);
}

const empty = (list: HTMLElement, line: string) => list.append(el('p', 'qlEmpty', line));

/** The quest whose Drop was tapped, waiting for its confirm (one at a time; any other tap on the log forgets it). */
let dropping: string | null = null;

function drawActive(list: HTMLElement, m: Meta, redraw: () => void, hooks: LogHooks): void {
  const act = m.quests?.active ?? [];
  if (dropping && !act.some((a) => a.id === dropping)) dropping = null;
  if (!act.length) return empty(list, 'No quests taken. Gwen keeps the board in the tavern: see the Board tab.');
  const pinned = trackedQuest(m)?.id;
  for (const a of [...act].reverse()) {
    const q = activeDef(a)!;
    const row = el('div', `qlRow${isDone(a) ? ' done' : ''}`);
    const body = el('div', 'qlBody');
    const p = progressOf(a);
    const bar = el('i', 'qlBar');
    const fill = el('span');
    fill.style.width = `${Math.round((p.now / p.need) * 100)}%`;
    bar.append(fill);
    body.append(el('b', '', q.title), iconEl('small', 'qlStars', starLine(q)), el('small', '', q.text));
    // (QUESTS-3: a checklist for several objectives, the rules asked, and the days left on a quest with a limit)
    const objs = objectivesOf(q);
    if (objs.length > 1) {
      const lines = el('ul', 'qlSteps');
      objs.forEach((_, i) => {
        const now = Math.min(needOf(q, i), countOf(a, i));
        const ok = now >= needOf(q, i);
        lines.append(iconEl('li', ok ? 'ok' : '', `${ok ? '✓' : '○'} ${q.steps?.[i] ?? `Objective ${i + 1}`} · ${now}/${needOf(q, i)}`));
      });
      body.append(lines);
    } else body.append(bar);
    const rules = ruleLines(q, q.goal).filter((r) => !/^Within \d+ day/.test(r));
    if (rules.length) body.append(el('small', 'qlRules', rules.join(' · ')));
    const left = daysLeft(a, todayKey());
    if (left !== undefined && !isDone(a)) body.append(el('small', `qlLimit${left === 0 ? ' last' : ''}`, left === 0 ? 'Last day' : `${left} day${left === 1 ? '' : 's'} left`));
    body.append(el('small', 'qlCount', `${p.now}/${p.need} · ${rewardText(rewardOf(q), m)}`));
    const side = el('div', 'qlSide');
    if (dropping === a.id) {
      // (the confirm: the row says what dropping costs, with Drop it and Keep)
      row.classList.add('dropping');
      body.append(el('small', 'qlWarn', q.repeat ? `Drop it? Its progress is lost, and it comes back in ${q.repeat} day${q.repeat === 1 ? '' : 's'}.` : 'Drop it? Its progress is lost; it may be offered again another day.'));
      const yes = el('button', 'danger', 'Drop it');
      yes.addEventListener('click', () => {
        dropping = null;
        if (!dropQuest(m, a.id, todayKey())) return;
        play('tap');
        hooks.changed();
        redraw();
      });
      const no = el('button', '', 'Keep');
      no.addEventListener('click', () => {
        dropping = null;
        redraw();
      });
      side.append(yes, no);
    } else if (isDone(a)) {
      const give = el('button', 'primary', 'Hand in');
      give.addEventListener('click', () => {
        // (QUEST-COMPLETE: the quest as it stands is read before the hand-in takes it out of the log; the card's rewards have the cues)
        const snap = snapOf(m, a.id, todayKey());
        if (!handIn(m, a.id, todayKey())) return;
        hooks.changed(true);
        redraw();
        if (snap) openQuestComplete(questCompleteView(snap), { quest: q, onClose: () => hooks.changed(), ...(hooks.board ? { onNext: () => hooks.board!() } : {}) });
        else hooks.changed();
      });
      side.append(give);
    } else if (battleOfQuest(a.id) && hooks.fight) {
      // (batch 2: a quest battle's row fights it; Drop is still there, Track is the chip's)
      const qb = battleOfQuest(a.id)!;
      const go = el('button', 'primary qlFight', hooks.saved?.() === qb.id ? 'Continue' : 'Fight');
      go.setAttribute('aria-label', `Fight ${qb.title}`);
      go.disabled = !canFightBattle(m, qb.id);
      go.addEventListener('click', () => hooks.fight!(qb.id));
      const drop = el('button', 'qlDrop', 'Drop');
      drop.setAttribute('aria-label', `Drop ${q.title}`);
      drop.addEventListener('click', () => {
        dropping = a.id;
        redraw();
      });
      side.append(go, drop);
    } else {
      const pin = el('button', `qlPin${pinned === a.id ? ' on' : ''}`, pinned === a.id ? 'Tracked' : 'Track');
      pin.setAttribute('aria-pressed', String(pinned === a.id));
      pin.addEventListener('click', () => {
        trackQuest(m, a.id);
        hooks.changed();
        redraw();
      });
      const drop = el('button', 'qlDrop', 'Drop');
      drop.setAttribute('aria-label', `Drop ${q.title}`);
      drop.addEventListener('click', () => {
        dropping = a.id;
        redraw();
      });
      side.append(pin, drop);
      // (UI batch 1: a way to where the goal is done: its battle, army, mode or screen)
      if (hooks.goTo) side.prepend(takeMeThere(q.title, questPlace(m, q, a).dest, hooks));
    }
    row.append(questFace(q), body, side);
    list.append(row);
  }
}

/** The board's order (easiest first by default) and length filter; kept while the page is open. */
let boardSort: 'easy' | 'hard' = 'easy';
let boardLength: QuestLength | null = null;

function drawBoard(list: HTMLElement, m: Meta, redraw: () => void, hooks: LogHooks): void {
  const all = m.quests?.offers ?? [];
  if (!all.length) return empty(list, 'Nothing on offer today. Gwen pins a new quest each day; passersby come and go.');
  // (QUESTS-3: sort by stars, and filter by length)
  const bar = el('div', 'qlFilter');
  const chip = (label: string, on: boolean, go: () => void, aria: string) => {
    const b = iconEl('button', `qlChip${on ? ' on' : ''}`, label);
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', aria);
    b.addEventListener('click', () => {
      go();
      redraw();
    });
    bar.append(b);
  };
  chip(boardSort === 'easy' ? '★ Easiest first' : '★ Hardest first', true, () => (boardSort = boardSort === 'easy' ? 'hard' : 'easy'), 'Change the order of the board');
  chip('All', boardLength === null, () => (boardLength = null), 'Show every length');
  for (const l of LENGTHS) chip(LENGTH_NAMES[l], boardLength === l, () => (boardLength = boardLength === l ? null : l), `Show ${LENGTH_NAMES[l]} quests only`);
  list.append(bar);
  // (a full log says so above the board's quests, where it is always in sight: at its foot it was cut off by the list's edge, HERO-FIELD)
  if ((m.quests?.active.length ?? 0) >= ACTIVE_MAX) list.append(el('p', 'qlEmpty qlFull', `Your log is full: ${ACTIVE_MAX} quests at a time. Hand one in to take another.`));
  const offers = all
    .filter((o) => boardLength === null || lengthOf(questById(o.id)!) === boardLength)
    .sort((a, b) => (starsOf(questById(a.id)!) - starsOf(questById(b.id)!)) * (boardSort === 'easy' ? 1 : -1));
  if (!offers.length) list.append(el('p', 'qlEmpty', `No ${LENGTH_NAMES[boardLength!]} quests on the board.`));
  for (const o of offers) {
    const q = questById(o.id)!;
    const row = el('div', `qlRow${q.repeat ? ' rep' : ''}`);
    const body = el('div', 'qlBody');
    const n = timesDone(m, q.id);
    body.append(el('b', '', q.title), iconEl('small', 'qlStars', starLine(q)), el('small', 'qlGiver', offerFrom(q) + (q.repeat ? ` · repeatable${n ? `, done ${n}×` : ''}` : '')), el('small', '', q.text), el('small', 'qlCount', rewardText(rewardOf(q), m)));
    const side = el('div', 'qlSide');
    const take = el('button', 'primary', 'Take');
    const why = cannotTake(m, q.id);
    take.disabled = !!why;
    if (why === 'full') take.title = `Your log is full: ${ACTIVE_MAX} quests at a time`;
    take.addEventListener('click', () => {
      if (!takeQuest(m, q.id, todayKey())) return;
      play('tap');
      hooks.changed();
      redraw();
    });
    side.append(take);
    row.append(questFace(q), body, side);
    list.append(row);
  }
}

function drawDone(list: HTMLElement, m: Meta, hooks: LogHooks): void {
  const done = m.quests?.done ?? [];
  // (QUESTS-3: the quests that failed, struck through, until they are back on the board)
  const today = todayKey();
  for (const [id, when] of Object.entries(m.quests?.failed ?? {})) {
    const q = questById(id);
    const back = FAIL_COOLDOWN - (dayNumber(today) - dayNumber(when));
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
    body.append(title, iconEl('small', 'qlStars', starLine(q)), el('small', 'qlGiver', giverName(giverKeyOf(q)).name), el('small', 'qlWord', `“${giverWords(q, q.done[0])}”`));
    if (q.reward.keepsake) body.append(el('small', 'qlKeep', `Keepsake: ${q.reward.keepsake}`));
    row.append(questFace(q), body);
    // (batch 2: a quest battle won can be fought again for practice; it pays nothing)
    const qb = battleOfQuest(id);
    if (qb && hooks.fight && canFightBattle(m, qb.id)) {
      const side = el('div', 'qlSide');
      const again = el('button', 'qlReplay', hooks.saved?.() === qb.id ? 'Continue' : 'Replay');
      // (a Mythic's trial is the one replay that pays: a few rank shards for that Mythic, once a day, `mythicEcho.ts`)
      const mythic = trialMythic(qb.id);
      again.title = mythic && m.unlocked.includes(mythic) ? `Fight it again: won, ${heroName(mythic)} gains ${TRIAL_SHARDS} rank shards (once a day)` : 'Fight it again for practice: no reward';
      again.addEventListener('click', () => hooks.fight!(qb.id));
      side.append(again);
      // (a battle already won can also be repeated on its own: Auto, within the day's tickets)
      if (canAutoQuest(m, qb.id)) side.append(autoButton(m, qb.title, (n) => hooks.fight!(qb.id, n), 'qlReplay auto'));
      row.append(side);
    }
    list.append(row);
  }
}
