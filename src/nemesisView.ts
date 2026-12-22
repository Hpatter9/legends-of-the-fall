// The Nemesis board (`docs/design/legends-expansion.md`, section 5.1; `docs/notes/nemesis-1.md`, `docs/notes/nemesis-2.md`): "The Dark
// Council", a full page opened from the war camp's Council place. Four tabs (`menuPick`): **Council**, the pyramid (the warchief across the
// top, the four captains in a row, the eight lieutenants in two rows under them, each lieutenant in its sworn captain's column with a brass
// line up to him, a red thread on a blood-oath); **News**, the last forty lines of the War; **Fallen**, the nemeses slain and how, and the
// Warchief's Heads; **Spoils**, where War Trophies buy unlock shards and scouts. A seat opens the nemesis's card (its traits and weaknesses,
// "?" until learned, its memory, its oath and loyalty, and what slaying it pays), whose Hunt opens its army. When the Muster is open, the
// footer's gilded button calls it. Built with the standard ornate menu (UI-STANDARD); nothing glows or pulses.
//
// Commissioned Council symbols and existing paintings are mapped by councilArt.ts.

import { resumeWord } from './livesKeptRules';
import { menuChoice, menuFoot, menuNote, menuPick, menuSection, menuWell, ornateMenu, releaseIcon, RELEASE_ICON, type OrnateMenu } from './ornateMenu';
import { portrait } from './render/sheets';
import { armyById } from './sim/armies';
import { momentLine } from './sim/nemesisMoments';
import { TEMPER } from './sim/nemesisTemper';
import { bountyOf, cannotHunt, HUNT, quarryOf, quarryWaves, setHunt } from './sim/hunt';
import { cannotHand, handPlot, PLOT, plotWords } from './sim/politics';
import { informantArmy, slayKneeler, SPARE, spareKneeler } from './sim/spare';
import { TEMPER_ICON } from './temperArt';
import { buyScout, buyShard, musterCount, newsWord, SCOUT_PRICE, scoutable, SHARD_PRICE, SHARD_WEEK, shardHeroes, shardsLeft, superiorOf, swornTo, TROPHY_DAY, FATE_MEETINGS } from './sim/council';
import { heroName } from './sim/heroNames';
import type { Meta } from './sim/meta';
import { musterLine, musterOpen, warchiefOf } from './sim/muster';
import { fullName, MIGHT_MAX, payOf, rankWord, SEATS, type FallenNemesis, type Nemesis, type War, type WarEnd } from './sim/nemesis';
import { STUDY, TRAITS, weakWords } from './sim/nemesisTraits';
import { avengersOf, awayRuns, grudgesOn, trophyWords } from './sim/revenge';
import { paintGearIcon } from './gearIcons';
import { UNITS } from './sim/units';
import { menuBackdrop } from './menuBackdrops';
import { HUNTED_ICON, NEMESIS_TRAIT_ICON, weakIcon } from './nemesisTraitArt';
import { RANK_BADGE, SCAR_FRAME } from './expansionArt';
import { NEWS_ICON, TROPHY_ICON, SMOOTH_COUNCIL_ART } from './councilArt';
import { endLine, holdName } from './sim/warEndLines';
import { WAR_END_SCENE } from './sim/warEndScene';
import { endScene, playScene } from './render/sound';
import { iconEl, iconText } from './sweepIcons';
import { foeFace } from './foeFace';
import { count } from './sim/numWords';
import { midArmy } from './sim/armies';
export { NEWS_ICON, TROPHY_ICON } from './councilArt';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const icon = (src: string, cls = 'nmIcon'): HTMLImageElement => {
  const i = el('img', cls);
  i.src = src;
  if (SMOOTH_COUNCIL_ART.has(src)) i.classList.add('nmPainted');
  i.alt = '';
  i.setAttribute('aria-hidden', 'true');
  return i;
};

/** Might as pips ("●●●○○○○○○○"). */
/** NEMESIS-DEPTH: how often it has been met, and whether fate spares it at the next meeting (it cannot fall before the third). */
const metLine = (met: number): string => (met === 0 ? 'Unblooded: you have never met' : met < FATE_MEETINGS ? `Met once · fate spares it at your next meeting` : `Met ${met} times`);

/** RELEASE-ART: a blood oath's line, the painted clasped hands before it (the ⚭ it had is missing from some phones' fonts). */
const oathLine = (text: string): HTMLElement => {
  const p = el('p', 'nmOathLine');
  p.append(releaseIcon(RELEASE_ICON.sworn), ` ${text}`);
  return p;
};

export const mightPips = (might: number): string => '●'.repeat(Math.max(0, Math.min(MIGHT_MAX, might))) + '○'.repeat(Math.max(0, MIGHT_MAX - might));

/** A nemesis's face: its kind's portrait in its rank's frame (CSS); a scarred one wears the brass frame clawed once, twice or thrice. */
export function face(n: Pick<Nemesis, 'base' | 'rank' | 'scars'>, size: number): HTMLElement {
  const box = el('span', `nmFace ${n.rank}`);
  const sheet = UNITS[n.base]?.sheet;
  // (FOE-HIRES: its painted face where its kind has one)
  if (sheet) box.append(foeFace(n.base, size, portrait(sheet, size)));
  if (n.scars > 0) box.append(icon(SCAR_FRAME[Math.min(3, n.scars) - 1], 'nmScars'));
  box.setAttribute('aria-hidden', 'true');
  return box;
}

/** A hero's line on the card: its face and words. */
export function heroLine(kind: string, text: string): HTMLElement {
  const p = el('p', 'nmHeroLine');
  const sheet = UNITS[kind]?.sheet;
  if (sheet) {
    const f = el('span', 'nmChip');
    f.append(portrait(sheet, 32));
    p.append(f);
  }
  p.append(el('b', '', heroName(kind)), el('small', '', text));
  return p;
}

/** A section whose body is a slate well (a list of words, not choices). */
function sectionWell(parent: HTMLElement, title: string, line: string): HTMLElement {
  const grid = menuSection(parent, title, line, 2);
  const sec = grid.parentElement!;
  grid.remove();
  const well = menuWell(sec);
  well.classList.add('nmList');
  return well;
}

/** The seats filled ("9 of 13 seats filled"). */
export const seatsFilled = (war: War | undefined): number => war?.members.length ?? 0;
const SEAT_COUNT = SEATS.warchief + SEATS.captain + SEATS.lieutenant;
/** The line under the board's title: the war turn and the seats filled. */
export const councilLine = (m: Meta): string => (m.war?.end ? `The War is over · it ended on war turn ${m.war.end.turn}` : m.war ? `War turn ${m.war.turn} · ${seatsFilled(m.war)} of ${SEAT_COUNT} seats filled` : 'The War has not begun');
/** The camp place's plate ("The Dark Council · 9 seats filled"). */
export const councilPlate = (m: Meta): string => (m.war?.end ? 'The Dark Council · broken' : `The Dark Council · ${seatsFilled(m.war)} ${seatsFilled(m.war) === 1 ? 'seat' : 'seats'} filled`);

/** What the board can do beyond showing: hunt a nemesis's army, call the Muster, and save after a purchase. */
export interface BoardHooks {
  hunt(army: string): void;
  /** Call the Muster (or carry on the one saved); left out, the board offers none. */
  muster?: () => void;
  /** A Muster is saved part-way (the button reads Resume). */
  musterSaved?: boolean;
  /** LIVES-KEPT: and the lives it has left. */
  musterLives?: number | null;
  /** The page's day key (the Spoils' weekly limit). */
  day: number;
  save(): void;
}

type Tab = 'council' | 'news' | 'fallen' | 'spoils';
const TABS: readonly Tab[] = ['council', 'news', 'fallen', 'spoils'];
const TAB_WORD: Readonly<Record<Tab, string>> = { council: 'Council', news: 'News', fallen: 'Fallen', spoils: 'Spoils' };

/** Open the board, on a tab (the Council's pyramid by default). */
export function openNemesisBoard(m: Meta, hooks: BoardHooks, tab: Tab = 'council'): void {
  // (the War over: the board is its end card, and plays the War's End while it is open)
  const over = !!m.war?.end;
  const menu = ornateMenu({ id: 'nemesisBoard', eyebrow: 'The Nemesis War', title: 'The Dark Council', sub: councilLine(m), kind: 'sheet', label: 'The Dark Council: the nemeses who remember you', ...(over ? { onClose: () => endScene() } : {}) });
  if (over) playScene(WAR_END_SCENE);
  menu.card.classList.add('nmBoard');
  // (the Assault's phase 5: once the War has ended, the Council's hall with its seats burning)
  menuBackdrop(menu.card, over ? 'councilFallen' : 'council');
  if (over) menu.card.classList.add('nmEnded');
  const tabs = menuSection(menu.body, undefined, undefined, 4);
  tabs.classList.add('nmTabs');
  const pane = el('div', 'nmPane');
  menu.body.append(pane);
  let shown: Tab = tab;
  const draw = () => {
    pane.replaceChildren();
    if (shown === 'council') drawCouncil(m, pane, menu, hooks);
    else if (shown === 'news') drawNews(m.war, pane);
    else if (shown === 'fallen') drawFallen(m.war, pane);
    else drawSpoils(m, pane, hooks, () => {
      menu.card.querySelector('.omSub')!.textContent = councilLine(m);
      draw();
    });
  };
  menuPick(tabs, TABS, shown, (t) => ({ title: TAB_WORD[t] }), (t) => {
    shown = t;
    draw();
    menu.body.scrollTop = 0;
  });
  draw();
  const open = musterOpen(m.war);
  menuFoot(menu, {
    back: { word: 'back' },
    ...(hooks.muster && (open || hooks.musterSaved) ? { primary: { label: hooks.musterSaved ? resumeWord('Resume the Muster', hooks.musterLives) : 'Muster against the Warchief', onClick: () => { menu.close(); hooks.muster!(); } } } : {}),
  });
  menu.foot.querySelector('.omPrimary')?.classList.add('nmMuster');
}

/** A seat of the pyramid: the member's face, short name and Might; empty, a dim plinth. */
function seat(grid: HTMLElement, war: War, n: Nemesis | undefined, m: Meta, hooks: BoardHooks, menu: OrnateMenu, size: number, cls: string): HTMLButtonElement {
  if (!n) {
    const b = menuChoice(grid, { title: 'Vacant', lines: ['the strongest will rise'], disabled: true });
    b.classList.add('nmSeat', 'nmVacant', cls);
    b.setAttribute('aria-label', 'A vacant seat: the strongest will rise');
    return b;
  }
  const army = armyById(n.army)?.name ?? n.army;
  const b = menuChoice(grid, { title: n.name, lines: [`Might ${n.might}`], onPick: () => openNemesisCard(m, n, () => { menu.close(); hooks.hunt(n.army); }, () => hooks.save()) });
  b.classList.add('nmSeat', cls, n.rank);
  b.prepend(face(n, size));
  if (n.oath !== undefined) b.append(releaseIcon(RELEASE_ICON.sworn, 'nmOath'));
  if (RANK_BADGE[n.rank]) b.prepend(icon(RANK_BADGE[n.rank], 'nmRankBadge'));
  // (NEMESIS-DEPTH: its temperament's symbol on the face's corner)
  if (n.temper) b.append(icon(TEMPER_ICON[n.temper], 'nmTemper'));
  // (phase 3: an Avenger's or a Grudge holder's face on the card's corner; a member away licking its wounds is dimmed)
  const settler = Object.keys(avengersOf(m, n.id))[0] ?? Object.keys(grudgesOn(m, n.id))[0];
  if (settler && UNITS[settler]?.sheet) {
    const chip = el('span', 'nmChip nmCorner');
    chip.append(portrait(UNITS[settler].sheet, 24));
    b.append(chip);
  }
  if (awayRuns(war, n.id)) b.classList.add('nmAway');
  // (PIXELLAB-ART: the quarry's crosshair badge beside the ring)
  if (war.hunt?.id === n.id) {
    b.classList.add('nmHunted');
    b.append(icon(HUNTED_ICON, 'nmHuntMark'));
  }
  b.setAttribute('aria-label', `${rankWord(n.rank)} ${fullName(n)}, Might ${n.might}, of the ${army}${n.oath !== undefined ? ', sworn in blood' : ''}${awayRuns(war, n.id) ? ', licking its wounds' : ''}${n.temper ? `, a ${TEMPER[n.temper].name}` : ''}${war.hunt?.id === n.id ? ', hunted' : ''}${settler ? `, ${heroName(settler)} has a score to settle` : ''}. Open its card`);
  return b;
}

/** NEMESIS-DEPTH, idea 6: the one kneeling, its face, what each choice means, and Slay or Spare. `done` saves and redraws. */
function drawKneel(m: Meta, pane: HTMLElement, done: () => void): void {
  const k = m.war?.kneel;
  if (!k) return;
  const top = menuWell(pane);
  top.classList.add('nmTop');
  top.append(face(k.n, 64));
  const words = el('div', 'nmFacts');
  words.append(el('b', '', `${fullName(k.n)} kneels`), el('small', '', `Beaten by ${heroName(k.by)}, it begs for its life.`));
  top.append(words);
  const grid = menuSection(pane, 'Slay or spare', `its pay held back: ${count(k.crowns, 'crown')}, ${k.trophies} War ${k.trophies === 1 ? 'Trophy' : 'Trophies'}`, 2);
  menuChoice(grid, { title: 'Slay it', lines: ['it falls for good, and pays'], onPick: () => { slayKneeler(m); done(); } });
  menuChoice(grid, { title: 'Spare it', lines: [`it informs for ${SPARE.runs} runs, no pay`], onPick: () => { spareKneeler(m); done(); } });
  menuNote(pane, `Spared, it tells every secret of its old brothers and names the nemeses in each next wave of its army's runs. When its runs are done, it leaves with thanks half the time; else it betrays you and returns to the Council, Vengeful against ${heroName(k.by)}. Each brother of its you slay meanwhile makes that likelier.`);
}

/** NEMESIS-DEPTH, idea 6: the camp's card for one kneeling (a standard card: its face, Slay or Spare, Close to decide later). */
export function openKneelCard(m: Meta, save: () => void): void {
  const k = m.war?.kneel;
  if (!k) return;
  const menu = ornateMenu({ id: 'kneelCard', eyebrow: 'The Nemesis War', title: `${k.n.name} kneels`, sub: `${rankWord(k.n.rank)} · ${armyById(k.n.army)?.name ?? k.n.army}`, label: `${fullName(k.n)} kneels` });
  menu.card.classList.add('nmCard');
  drawKneel(m, menu.body, () => {
    save();
    menu.close();
  });
  menuFoot(menu, { back: { word: 'close' } });
}

/** NEMESIS-DEPTH, idea 7: "The Council stirs", the camp's card for a plot newly hatched: the plotter and its mark, face to face, what is
 *  afoot, and the player's hand in it (warn the mark, or back the plotter, for two War Trophies each), or Close to leave it be. */
export function openPlotCard(m: Meta, i: number, save: () => void): void {
  const war = m.war;
  const p = war?.plots?.[i];
  const by = p && war!.members.find((x) => x.id === p.by);
  const on = p && war!.members.find((x) => x.id === p.on);
  if (!war || !p || !by || !on) return;
  const menu = ornateMenu({ id: 'plotCard', eyebrow: 'The Dark Council stirs', title: 'A plot afoot', sub: `War turn ${war.turn}`, label: 'A plot on the Dark Council' });
  menu.card.classList.add('nmCard');
  const top = menuWell(menu.body);
  top.classList.add('nmTop', 'nmFaceOff');
  top.append(face(by, 64), el('b', 'nmVs', 'against'), face(on, 64));
  const words = menuWell(menu.body);
  words.append(el('p', 'nmPlotLine', plotWords(war, p)));
  if (by.temper) words.append(el('p', 'nmMemory', `${by.name} is a ${TEMPER[by.temper].name}.`));
  const why = cannotHand(war, p);
  const grid = menuSection(menu.body, 'Your hand in it', why ?? `${PLOT.price} War Trophies · you hold ${war.trophies}`, 2);
  const take = (hand: 'tip' | 'back') => () => {
    if (!handPlot(m, i, hand)) return;
    save();
    menu.close();
  };
  menuChoice(grid, { title: `Warn ${on.name}`, lines: ['the plotter is caught: slain or cast down'], disabled: !!why, onPick: take('tip') });
  menuChoice(grid, { title: `Back ${by.name}`, lines: [on.id === by.rival ? 'it beats its rival' : 'it takes its captain’s seat'], disabled: !!why, onPick: take('back') });
  menuNote(menu.body, 'Left alone, a plot succeeds half the time. You can take a hand later, from the Council board, until it comes to a head.');
  menuFoot(menu, { back: { word: 'close' } });
}

/** NEMESIS-DEPTH, idea 4: a hunt in words ("Hunted: it stands in your next Undead Legion run, at wave 6, on guard"). */
function huntWords(n: Nemesis): string {
  const w = quarryWaves(n);
  return `Hunted: it stands in your next ${armyById(n.army)?.name ?? n.army} run${w.length ? `, at wave ${w.join(' and ')}` : ''}, on guard. Run it down for the bounty; if it lives, the hunt fails.`;
}

/** The Council tab: the pyramid, then how the Muster stands. */
function drawCouncil(m: Meta, pane: HTMLElement, menu: OrnateMenu, hooks: BoardHooks): void {
  const war = m.war;
  // (the Assault, phase 5: the Last Hold has fallen, and the Council with it: its record in place of the seats)
  if (war?.end) return drawEnd(war.end, pane);
  if (!war || !war.members.length) {
    const well = menuWell(pane);
    well.append(el('p', 'nmEmpty', war ? 'No foe remembers you yet.' : 'The War has not begun.'));
    menuNote(pane, war ? 'A boss or a foe who slays, maims or escapes your heroes is named, and meets you again in its own army’s runs. The Council fills its seats between your runs.' : 'It opens when you first beat the Undead Legion on Normal.');
    return;
  }
  // (NEMESIS-DEPTH, idea 6: one kneeling first, its fate in the player's hand; then the Informant)
  if (war.kneel) drawKneel(m, pane, () => {
    hooks.save();
    pane.replaceChildren();
    drawCouncil(m, pane, menu, hooks);
  });
  if (war.informant) {
    const inf = war.informant;
    const well = sectionWell(pane, 'Your Informant', `${inf.runs} more ${inf.runs === 1 ? 'run' : 'runs'} of ${midArmy(informantArmy(inf))}`);
    well.append(el('p', 'nmOathLine', `${fullName(inf.n)}, spared by ${heroName(inf.by)}, names the nemeses in the next wave of every ${informantArmy(inf)} run. When its runs are done it leaves with thanks, or betrays you and returns${inf.betrayed ? `: you have slain ${inf.betrayed} of the brothers it sold, and it has noticed` : ''}.`));
  }
  const chief = warchiefOf(war);
  const claim = war.claim !== undefined ? war.members.find((n) => n.id === war.claim) : undefined;
  const top = menuSection(pane, 'The Warchief', chief ? `Might ${chief.might} · ${armyById(chief.army)?.name ?? chief.army}` : claim ? `${claim.name} has claimed the seat` : 'the seat stands empty', 2);
  top.classList.add('nmChief');
  const c = seat(top, war, chief, m, hooks, menu, 72, 'nmBig');
  if (chief) {
    iconText(c.querySelector<HTMLElement>('small')!, mightPips(chief.might));
    c.querySelector('b')!.textContent = fullName(chief);
  }
  // (the captains in a row; each lieutenant in its sworn captain's column, so the brass line runs straight up to him)
  const caps = war.members.filter((n) => n.rank === 'captain').sort((a, b) => a.id - b.id);
  const capGrid = menuSection(pane, 'Captains', `${caps.length} of ${SEATS.captain} seats`, 4);
  capGrid.classList.add('nmRow4');
  for (let i = 0; i < SEATS.captain; i++) seat(capGrid, war, caps[i], m, hooks, menu, 44, 'nmCap');
  const lts = war.members.filter((n) => n.rank === 'lieutenant');
  const cols: (Nemesis | undefined)[][] = Array.from({ length: SEATS.captain }, (_, i) => (caps[i] ? swornTo(war, caps[i]).sort((a, b) => a.id - b.id) : []));
  const loose = lts.filter((n) => !cols.some((col) => col.includes(n))).sort((a, b) => a.id - b.id);
  // (a free slot in any column takes an unsworn lieutenant, left to right)
  for (const col of cols) while (col.length < 2 && loose.length && !caps[cols.indexOf(col)]) col.push(loose.shift());
  for (const col of cols) while (col.length < 2 && loose.length) col.push(loose.shift());
  const ltGrid = menuSection(pane, 'Lieutenants', `${lts.length} of ${SEATS.lieutenant} seats`, 4);
  ltGrid.classList.add('nmRow4', 'nmLts');
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < SEATS.captain; i++) {
      const n = cols[i][row];
      const s = seat(ltGrid, war, n, m, hooks, menu, 36, 'nmLt');
      if (n && n.sworn !== undefined) s.classList.add('sworn');
    }
  const oaths = war.members.filter((n) => n.oath !== undefined && n.id < n.oath);
  if (oaths.length) {
    const well = sectionWell(pane, 'Blood-oaths', 'when one falls, the other swears vengeance');
    for (const n of oaths) {
      const b = war.members.find((x) => x.id === n.oath);
      if (b) well.append(oathLine(`${fullName(n)} and ${fullName(b)}`));
    }
  }
  // (NEMESIS-DEPTH, idea 7: the rivalries, and the plots afoot with the player's hand in them)
  const rivals = war.members.filter((n) => n.rival !== undefined && n.id < n.rival);
  if (rivals.length) {
    const well = sectionWell(pane, 'Rivalries', 'a rival slain by you, the other climbs over the body');
    for (const n of rivals) {
      const r = war.members.find((x) => x.id === n.rival);
      if (r) well.append(el('p', 'nmRivalLine', `${fullName(n)} and ${fullName(r)}`));
    }
  }
  (war.plots ?? []).forEach((p, i) => {
    const by = war.members.find((x) => x.id === p.by);
    const on = war.members.find((x) => x.id === p.on);
    if (!by || !on) return;
    const grid = menuSection(pane, i ? 'Another plot' : 'A plot afoot', `${PLOT.price} War Trophies to take a hand · you hold ${war.trophies}`, 2);
    grid.parentElement!.insertBefore(el('p', 'nmPlotLine', plotWords(war, p)), grid);
    const why = cannotHand(war, p);
    const take = (hand: 'tip' | 'back') => () => {
      if (!handPlot(m, i, hand)) return;
      hooks.save();
      pane.replaceChildren();
      drawCouncil(m, pane, menu, hooks);
    };
    menuChoice(grid, { title: `Warn ${on.name}`, lines: ['the plotter is caught'], disabled: !!why, onPick: take('tip') });
    menuChoice(grid, { title: `Back ${by.name}`, lines: [on.id === by.rival ? 'it beats its rival' : 'it takes the seat'], disabled: !!why, onPick: take('back') });
    if (p.hand) menuNote(pane, p.hand === 'tip' ? `You have warned ${on.name}.` : `You have backed ${by.name}.`);
  });
  // (NEMESIS-DEPTH, idea 4: the hunt, if one is set)
  const q = quarryOf(war);
  if (q) {
    const hw = sectionWell(pane, 'The Hunt', `bounty ${bountyOf(q.might)} War Trophies`);
    hw.append(el('p', 'nmOathLine', huntWords(q)));
  }
  const mw = sectionWell(pane, 'The Warchief’s Muster', musterCount(war));
  mw.append(el('p', musterOpen(war) ? 'nmMusterOpen' : 'nmMemory', musterLine(war)));
}

/** The War's end, in the Council's place: the lord who fell on the Last Hold's throne, the members slain there, those scattered. */
function drawEnd(end: WarEnd, pane: HTMLElement): void {
  const top = sectionWell(pane, 'The War is over', `ended on war turn ${end.turn}`);
  const p = el('p', 'nmFallen');
  p.append(face({ base: end.chief.base, rank: end.chief.warchief ? 'warchief' : 'captain', scars: 0 }, 48));
  const w = el('span', 'nmNewsWords');
  w.append(el('b', '', end.chief.name), el('small', '', end.chief.warchief ? 'the last Warchief of the Dark Council' : `lord of ${holdName(end.army)}`));
  p.append(w);
  top.append(p, el('p', 'nmMemory', endLine(end)));
  const slain = end.slain.filter((n) => n !== end.chief.name);
  if (slain.length) {
    const well = sectionWell(pane, 'Slain at the Last Hold', `${slain.length} of the Council`);
    for (const n of slain) well.append(el('p', 'nmMemory', n));
  }
  if (end.scattered.length) {
    const well = sectionWell(pane, 'Scattered', 'they lived, and fled as the seats burned');
    for (const n of end.scattered) well.append(el('p', 'nmMemory', n));
  }
  menuNote(pane, 'The Council takes no more turns and names no new foes. The War Trophies you hold can still be spent in the Spoils, and the Fallen and the News keep the War’s story.');
}

/** The News tab: the last forty lines of the War, newest first, each with its event's icon. */
function drawNews(war: War | undefined, pane: HTMLElement): void {
  const list = war?.news ?? [];
  const well = sectionWell(pane, 'War News', list.length ? `the last ${list.length} ${list.length === 1 ? 'line' : 'lines'}` : 'nothing yet');
  if (!list.length) well.append(el('p', 'nmEmpty', 'The Council has been quiet. It takes a turn after each army run, and on your first visit each day.'));
  for (const x of list) {
    const p = el('p', `nmNews ${x.kind}`);
    p.append(icon(NEWS_ICON[x.kind]));
    const words = el('span', 'nmNewsWords');
    words.append(el('small', '', `Turn ${x.turn} · ${newsWord(x.kind)}`), el('span', '', x.text));
    p.append(words);
    well.append(p);
  }
}

/** How a fallen nemesis fell, in words ("slain by Ravi", "slain by Gash in the Council", "slain at the Muster by Kwame", "slain by Asha in
 *  single combat"). */
export function fallWords(f: FallenNemesis): string {
  if (f.how === 'council') return `slain by ${f.foe ?? 'a rival'} in the Council`;
  const by = f.by ? ` by ${heroName(f.by)}` : '';
  const how = f.how === 'muster' ? `slain at the Muster${by}` : f.how === 'duel' ? `slain${by} in single combat${f.vengeance ? ', in Vengeance' : ''}` : f.vengeance ? `slain${by} in Vengeance` : `slain${by}`;
  return f.reclaimed ? `${how}; ${f.reclaimed === 1 ? 'a trophy' : 'its trophies'} brought home` : how;
}

/** The Fallen tab: the Warchief's Heads, then the slain (the last thirty). */
function drawFallen(war: War | undefined, pane: HTMLElement): void {
  const heads = war?.heads ?? [];
  if (heads.length) {
    const well = sectionWell(pane, 'Warchief’s Heads', `${heads.length} taken`);
    for (const h of heads) {
      const p = el('p', 'nmFallen');
      p.append(face({ base: h.base, rank: 'warchief', scars: 0 }, 32));
      const w = el('span', 'nmNewsWords');
      w.append(el('b', '', h.name), el('small', '', `Might ${h.might} · ${armyById(h.army)?.name ?? h.army}`));
      p.append(w);
      well.append(p);
    }
  }
  const list = war?.fallen ?? [];
  const well = sectionWell(pane, 'The Fallen', list.length ? `the last ${list.length}` : 'none yet');
  if (!list.length) well.append(el('p', 'nmEmpty', 'No nemesis has fallen yet.'));
  for (const f of list) {
    const p = el('p', 'nmFallen');
    p.append(face({ base: f.base, rank: f.rank, scars: 0 }, 32));
    const w = el('span', 'nmNewsWords');
    w.append(el('b', '', fullName(f)), el('small', '', `${rankWord(f.rank)} · Might ${f.might} · ${fallWords(f)}`));
    p.append(w);
    well.append(p);
  }
}

/** The Spoils tab: the War Trophies held, unlock shards (six, one a week) and scouts (two). */
function drawSpoils(m: Meta, pane: HTMLElement, hooks: BoardHooks, redraw: () => void): void {
  const war = m.war;
  const held = menuWell(pane);
  held.classList.add('nmTrophies');
  held.append(icon(TROPHY_ICON, 'nmToken'), el('b', '', `${war?.trophies ?? 0} War ${(war?.trophies ?? 0) === 1 ? 'Trophy' : 'Trophies'}`), el('small', '', `Slaying a nemesis wins them: a lieutenant 1, a captain 2, the warchief 5 (at most ${TROPHY_DAY} a day).`));
  if (!war) return;
  const left = shardsLeft(war, hooks.day);
  const heroes = shardHeroes(m);
  const shardGrid = menuSection(pane, 'Pleas', `${SHARD_PRICE} trophies each · ${left} of ${SHARD_WEEK} left this week`, 2);
  if (!heroes.length) menuNote(shardGrid.parentElement!, 'Every hero is yours: there is no plea to buy.');
  for (const k of heroes) {
    const b = menuChoice(shardGrid, { title: heroName(k), lines: [UNITS[k]?.name ?? k, left > 0 ? [`${SHARD_PRICE} War Trophies`, 'pay'] : ['One a week: another next week', 'lock']], disabled: war.trophies < SHARD_PRICE || left <= 0, onPick: () => {
      const got = buyShard(m, k, hooks.day);
      if (!got) return;
      hooks.save();
      redraw();
    } });
    b.classList.add('nmShard');
  }
  const scouts = scoutable(war);
  const scoutGrid = menuSection(pane, 'Scouts', `${SCOUT_PRICE} trophies: learn one secret`, 2);
  if (!scouts.length) menuNote(scoutGrid.parentElement!, 'Every secret of the Council is known.');
  for (const n of scouts.sort((a, b) => b.might - a.might || a.id - b.id)) {
    const unknown = [...n.traits, ...n.weak].filter((s) => !n.known.includes(s)).length;
    const b = menuChoice(scoutGrid, { title: fullName(n), lines: [`${rankWord(n.rank)} · ${unknown} unknown`, [`${SCOUT_PRICE} War Trophies`, 'pay']], disabled: war.trophies < SCOUT_PRICE, onPick: () => {
      const said = buyScout(m, n.id);
      if (!said) return;
      hooks.save();
      redraw();
      menuNote(pane, `The scout returns: ${said}.`).classList.add('nmScouted');
    } });
    b.classList.add('nmRow');
    b.prepend(face(n, 40));
    if (RANK_BADGE[n.rank]) b.prepend(icon(RANK_BADGE[n.rank], 'nmRankBadge'));
  }
  menuNote(pane, 'A Boon choice for your next army run, and the warchiefs’ name plates, come to the Spoils later in the War.');
}

/** A nemesis's card: what is known of it, its place on the Council, what it remembers of you, and what slaying it pays. */
export function openNemesisCard(m: Meta, n: Nemesis, hunt?: () => void, save?: () => void): void {
  const army = armyById(n.army);
  const menu = ornateMenu({ id: 'nemesisCard', eyebrow: `${rankWord(n.rank)} · ${army?.name ?? n.army}`, title: fullName(n), sub: `${n.boss ? `${UNITS[n.base]?.name ?? ''} · ` : ''}Might ${n.might} of ${MIGHT_MAX}`, label: `${fullName(n)}, ${rankWord(n.rank)}` });
  menu.card.classList.add('nmCard');
  const top = menuWell(menu.body);
  top.classList.add('nmTop');
  top.append(face(n, 72));
  const facts = el('div', 'nmFacts');
  facts.append(iconEl('b', 'nmPips', mightPips(n.might)), el('small', '', metLine(n.met)), el('small', 'omPay', `Slay: ${count(payOf(n) * (n.trophies?.length ? 2 : 1), 'crown')}${n.trophies?.length ? ', doubled for the trophy' : ''}`));
  top.append(facts);
  // (NEMESIS-DEPTH: its temperament, felt in the fight, on the Council and in its voice)
  if (n.temper) {
    const well = sectionWell(menu.body, 'Temperament', TEMPER[n.temper].name);
    const p = el('p', 'nmSecret nmWithTrait');
    p.append(icon(TEMPER_ICON[n.temper], 'nmTraitIcon'), el('b', '', TEMPER[n.temper].name), el('small', '', TEMPER[n.temper].text));
    well.append(p);
  }
  // (its place on the Council: whom it serves, how loyal, its blood-oath, its vengeance)
  const war = m.war;
  if (war) {
    const well = sectionWell(menu.body, 'On the Council', `loyalty ${n.loyalty} of 100`);
    const sup = superiorOf(war, n);
    if (sup) well.append(el('p', 'nmMemory', `${n.rank === 'lieutenant' && n.sworn !== undefined ? 'Sworn to' : 'Serves'} ${rankWord(sup.rank).toLowerCase()} ${fullName(sup)}`));
    if (n.rank === 'captain') {
      const under = swornTo(war, n);
      well.append(el('p', 'nmMemory', under.length ? `Commands ${under.map((x) => x.name).join(' and ')}` : 'Commands no lieutenant'));
    }
    if (n.rank === 'warchief') well.append(el('p', 'nmMemory', 'Only the heroes can bring him down: the Council’s feuds never touch the warchief.'));
    const brother = n.oath !== undefined ? war.members.find((x) => x.id === n.oath) : undefined;
    if (brother) well.append(oathLine(`Sworn in blood to ${fullName(brother)}`));
    // (NEMESIS-DEPTH, idea 7: its rival, and a plot it hatched or is the mark of)
    const rival = n.rival !== undefined ? war.members.find((x) => x.id === n.rival) : undefined;
    if (n.betrayer) well.append(el('p', 'nmPlotLine', 'A Betrayer: your heroes spared it once, and it turned on them'));
    if (rival) well.append(el('p', 'nmRivalLine', `Rival of ${fullName(rival)}: if you slay one, the other climbs over the body`));
    for (const p of war.plots ?? []) if (p.by === n.id || p.on === n.id) well.append(el('p', 'nmPlotLine', plotWords(war, p)));
    if (n.vengeful) well.append(el('p', 'nmOathLine', `Vengeful against ${heroName(n.vengeful)}: +20% damage to ${heroName(n.vengeful)}, whom it goes for first`));
    // (phase 3: away licking its wounds, and Stitched)
    const away = awayRuns(war, n.id);
    if (away) well.append(el('p', 'nmOathLine', `Licking its wounds: it sits out ${away === 1 ? 'the next run' : `the next ${away} runs`} of its army`));
    if (n.stitched) well.append(el('p', 'nmMemory', 'Stitched: it cheated death, and once more at 0 health it will stand again at 20%'));
  }
  // (phase 3: the trophies it took, drawn with each piece's own gear icon)
  if (n.trophies?.length) {
    const well = sectionWell(menu.body, 'Trophies', 'slay it to bring them home, for double pay');
    for (const t of n.trophies) {
      const p = el('p', 'nmTrophyRow');
      const ic = el('span', 'eqIcon nmTrophy');
      paintGearIcon(ic, t.base, t.rarity, 28);
      p.append(ic, el('b', '', trophyWords(t)), el('small', '', '+5% attack while it carries it'));
      well.append(p);
    }
  }
  // (phase 3: the heroes with a Grudge on it, and their Avengers)
  const grudges = Object.entries(grudgesOn(m, n.id));
  const avengers = Object.entries(avengersOf(m, n.id));
  if (grudges.length || avengers.length) {
    const well = sectionWell(menu.body, 'Grudges', 'the heroes with a score to settle');
    for (const [k, steps] of grudges) well.append(heroLine(k, `Grudge · +${steps * 10}% against it (it slew ${heroName(k)}${steps > 1 ? ` ${steps} times` : ''})`));
    for (const [k, fallen] of avengers) well.append(heroLine(k, `Avenger of ${heroName(fallen)} · +15% attack on it, skills 10% quicker; a killing blow is Vengeance`));
  }
  // (its secrets: a trait or weakness not yet learned shows as "?")
  const secrets = (title: string, list: readonly string[], words: (s: string) => { name: string; text: string }, art?: (s: string) => string | undefined) => {
    const well = sectionWell(menu.body, title, `${list.filter((s) => n.known.includes(s)).length} of ${list.length} known`);
    for (const s of list) {
      const p = el('p', 'nmSecret');
      if (n.known.includes(s)) {
        const w = words(s);
        p.append(el('b', '', w.name), el('small', '', w.text));
        const pic = art?.(s);
        if (pic) {
          p.classList.add('nmWithTrait');
          p.prepend(icon(pic, 'nmTraitIcon'));
        }
      } else {
        p.classList.add('hidden');
        p.append(el('b', '', '?'), el('small', '', 'Meet it again, or send a scout, to learn more'));
      }
      well.append(p);
    }
  };
  secrets('Traits', n.traits, (t) => ({ name: TRAITS[t]?.name ?? t, text: TRAITS[t]?.text ?? '' }), (t) => NEMESIS_TRAIT_ICON[t]);
  secrets('Weaknesses', n.weak, (w) => weakWords(w, heroName), weakIcon);
  // (NEMESIS-DEPTH, idea 5: the heroes it has studied, shown as soon as it learns them: the player saw it happen)
  if (n.studied?.length) {
    const well = sectionWell(menu.body, 'Studied', 'it knows these heroes’ tricks');
    for (const k of n.studied) well.append(heroLine(k, `Takes ${STUDY.less * 100}% less from ${heroName(k)}, and shrugs off ${heroName(k)}’s first stun, freeze, fear or silence each fight. Send another hero, or its Dread, to beat it`));
  }
  // (NEMESIS-DEPTH, idea 4: the hunt: where it will stand, its bounty; or what a hunt would cost)
  if (m.war && !m.war.end) {
    const hunted = m.war.hunt?.id === n.id;
    const well = sectionWell(menu.body, 'The Hunt', hunted ? `bounty ${bountyOf(n.might)} War Trophies` : `${HUNT.price} War Trophies · you hold ${m.war.trophies}`);
    if (hunted) well.append(el('p', 'nmOathLine', huntWords(n)));
    else {
      well.append(el('p', 'nmMemory', `Hunt it: it will stand in your next ${armyById(n.army)?.name ?? n.army} run${quarryWaves(n).length ? `, at wave ${quarryWaves(n).join(' and ')}` : ''}, on guard, and one of its secrets is learned. Run it down for a bounty of ${bountyOf(n.might)} War Trophies: neither fate nor cheating death spares it. If it lives, the hunt fails.`));
      const other = quarryOf(m.war);
      const why = cannotHunt(m.war, n);
      if (other) well.append(el('small', 'nmMemory', `Your hunt for ${fullName(other)} is called off if you hunt this one.`));
      if (why) well.append(el('small', 'nmMemory', why));
    }
  }
  // (NEMESIS-DEPTH: the fights it remembers, and what it was once called)
  if (n.moments?.length || n.was?.length) {
    const well = sectionWell(menu.body, 'Remembered fights', 'its taunts come from these');
    for (const mo of n.moments ?? []) well.append(el('p', 'nmMemory', momentLine(mo)));
    if (n.was?.length) well.append(el('p', 'nmMemory', `Once called ${[...n.was].reverse().join(', then ')}`));
  }
  if (n.memory.length) {
    const well = sectionWell(menu.body, 'Memory', 'what it remembers');
    for (const line of n.memory) well.append(el('p', 'nmMemory', line));
  }
  // (NEMESIS-DEPTH, idea 4: Hunt sets a hunt when it can, then goes to its army; a quarry's card goes straight there)
  const canSet = !!m.war && !cannotHunt(m.war, n);
  const hunted = m.war?.hunt?.id === n.id;
  menuFoot(menu, {
    back: { word: 'close' },
    ...(hunt
      ? {
          primary: {
            label: hunted ? 'Go to its army' : canSet ? `Hunt · ${HUNT.price} War Trophies` : 'Find its army',
            onClick: () => {
              if (canSet && !hunted) {
                if (setHunt(m, n.id) !== null) save?.();
              }
              menu.close();
              hunt();
            },
          },
        }
      : {}),
  });
}
