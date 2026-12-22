// The hero detail sheet (opened from a tap on a hero in the tavern): portrait, rank stars, level, XP bar, role, stats and
// skills. Reads the meta only.

import { answersSure, tapAt } from './sureRules';
import { glyphWord, medal } from './paintedButton';
import { releaseIcon, RELEASE_ICON } from './ornateMenu';
import { ALL_HEROES, UNITS } from './sim/units';
import { keyOf, KITS, type Skill } from './sim/abilities';
import { levelLine as skillLevelLine, levelShare, useOf } from './sim/skillLevels';
import { HERO_KITS, SKILL2_LEVEL, SKILL3_LEVEL } from './sim/heroKits';
import { traitsOf, TRAITS } from './sim/traits';
import { MAX_RANK, RANK_SHARDS, heroRank, rankOf, takenRank, type Meta } from './sim/meta';
import { readyToRise } from './sim/rankUp';
import { openRankUp, type Taken } from './rankUpView';
// (TAVERN-RANKUP: the gold chevron on a hero with an upgrade ready, and the sheet's hop to the next such hero)
import { upMark } from './rankUpList';
import { markReady, nextUpgradeKind } from './sim/upgradesReady';
import { AWAKEN_SHARDS, awakenedOf, awakenPlan } from './sim/awaken';
import { drawAwaken, gems, playAwakenShow } from './awakenView';
import { CLASS_NAMES, CLASS_OF } from './sim/starter';
import { levelOfKind, progressOf, xpOf } from './sim/levels';
import { compactXp, levelBadge } from './levelBadge';
import { drawSkillBook } from './skillBookView';
import { fightLoadout, kitWithLoadout } from './sim/books';
import { drawTalents } from './talentView';
import { drawStatsPanel } from './statsPanel';
import { TREES } from './sim/talents';
import { blowsPerSecond, heroFigures, jumpText, kindPower, powerText, rateText, tilesPerSecond } from './sim/power';
import { heroStats } from './sim/talents';
import { heroArtwork, openHeroArtwork } from './heroArtwork';
import { heroName, heroTitle } from './sim/heroNames';
import { titleLine } from './heroTitleView';
import { lockInfo } from './sim/contentHeroes';
import { isSecret, SECRET_NAME } from './sim/secretHeroes';
import { secretFigure } from './secretView';
import { lettersOf } from './heroHorizonRules';
import { lettersBlock } from './heroLettersView';
import swordIcon from './art/talent/sword.webp';
import shieldIcon from './art/talent/shield.webp';
import flameIcon from './art/talent/blast.webp';
import targetIcon from './art/talent/target.webp';
import haloIcon from './art/talent/halo.webp';
import crystalIcon from './art/talent/crystal.webp';
import { warmIcon } from './menuArt';
import { tomeControl } from './tomeView';
import { BOND_NAMES, SETTLE_WINS, partnersOf } from './sim/bonds';
import { LEGACY, PERKS, apprenticeCount, apprenticeXp, callingOf, perkFor, perkLine, retire, retired, whyNotRetire } from './sim/legacy';
import { saveMeta } from './sim/meta';
import { slotBrief } from './fightHudRules';
import { iconEl, sweepImg } from './sweepIcons';
import { oaths } from './ravenWords';

// (KEPT-RELICS 4: with the gear gone the Equipment tab went: Overview, Progression and Skills)
const ALL_TABS: readonly { id: string; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'progression', label: 'Progression' },
  { id: 'skills', label: 'Skills' },
];
const detailTabs = () => ALL_TABS;

/** The hero sheet's legacy block (DEPTH-BUILD, `sim/legacy.ts`): who mentors this hero and what it gives; for a hero of level 60 or
 *  more, the perk it would give and how many it would reach, and Retire with a confirm step; for a mentor, that it is in the Hall. */
function legacyBlock(box: HTMLElement, meta: Meta, kind: string, redraw: () => void): void {
  const calling = callingOf(kind);
  if (!calling || !meta.unlocked.includes(kind)) return;
  const wrap = el('div', 'dossierLegacy');
  const p = perkFor(meta, kind);
  if (p) {
    const xp = apprenticeXp(meta, kind) > 1 ? ` · +50% XP to level ${Math.floor(levelOfKind(meta, p.mentor) / 2)}` : '';
    wrap.append(el('p', 'legacyLine', `Mentored by the ${UNITS[p.mentor]?.name ?? p.mentor}${xp} · ${p.perk.name}: ${perkLine(p.perk, p.value)}${p.bonded ? ' (double, for a bonded partner)' : ''}`));
  }
  if (retired(meta, kind)) {
    wrap.append(el('p', 'legacyLine', 'In the Mentors’ Lodge, mentoring. Recall them from the Lodge\'s card in the castle.'));
  } else if (levelOfKind(meta, kind) >= LEGACY.RETIRE_LEVEL) {
    const perk = PERKS[kind];
    wrap.append(detailHeading('Retire to the Lodge', `${calling === 'arcane' ? 'An' : 'A'} ${calling} mentor for ${apprenticeCount(calling)} ${calling} ${apprenticeCount(calling) === 1 ? 'hero' : 'heroes'}`));
    if (perk) wrap.append(el('p', 'legacyLine', `${perk.name}: ${perkLine(perk, perk.steps[0])} (more at levels 80 and 100); apprentices below half this hero's level earn +50% XP.`));
    const why = whyNotRetire(meta, kind, Date.now());
    const btn = el('button', 'dossierSkillsLink', why ?? 'Retire to the Lodge  ›');
    btn.type = 'button';
    btn.disabled = !!why;
    btn.addEventListener('click', () => {
      if (btn.dataset.sure !== '1') {
        btn.dataset.sure = '1';
        btn.dataset.at = String(performance.now());
        btn.textContent = 'Retire? They leave the party. Tap again';
        return;
      }
      // (FIX-FINGERS: a finger's bounce is no answer)
      if (!answersSure(Number(btn.dataset.at), tapAt())) return;
      if (retire(meta, kind, Date.now())) {
        saveMeta(meta);
        redraw();
      }
    });
    wrap.append(btn);
  }
  if (wrap.childElementCount) box.append(wrap);
}

function detailHeading(title: string, subtitle: string): HTMLElement {
  const head = el('header', 'dossierHeading');
  head.append(el('h4', '', title), el('small', '', subtitle));
  return head;
}

function detailIcon(src: string): HTMLImageElement {
  warmIcon(src);
  const img = el('img');
  img.decoding = 'sync';
  img.src = src;
  img.alt = '';
  return img;
}

// Presentation names only: the underlying starter classes and hero rules stay the same.
const CARD_CLASSES = {
  front: { name: 'Guardian', icon: shieldIcon },
  striker: { name: 'Fighter', icon: swordIcon },
  caster: { name: 'Mage', icon: flameIcon },
  shooter: { name: 'Shooter', icon: targetIcon },
  support: { name: 'Support', icon: haloIcon },
};
// (the class pictures are decoded as the page loads, so a redrawn roster shows no empty banner)
for (const c of Object.values(CARD_CLASSES)) warmIcon(c.icon);

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
export const stars = (rank: number) => '★'.repeat(rank) + '☆'.repeat(MAX_RANK - rank);
/** A hero's stars and, after them, its awakening gems. */
export const starsOf = (meta: Meta, kind: string): string => `${stars(takenRank(meta, kind))} ${gems(awakenedOf(meta, kind))}`;

/** The level line of the sheet: the badge, then the XP to the next level. */
function levelLine(level: number, text: string): HTMLElement {
  const line = el('span', 'lv');
  line.append(levelBadge(level), ...(text.endsWith('XP') ? [sweepImg('xp')] : []), text);
  return line;
}

function xpBar(meta: Meta, kind: string): { level: number; bar: HTMLElement; text: string } {
  const p = progressOf(xpOf(meta, kind));
  const bar = el('div', 'xpbar');
  const fill = el('span');
  fill.style.width = `${p.need ? (p.into / p.need) * 100 : 100}%`;
  bar.append(fill);
  return { level: p.level, bar, text: p.need ? `${compactXp(p.into)} / ${compactXp(p.need)} XP` : 'max level' };
}

/** (TAVERN-RANKUP) the sheet's badge says which step waits. */
const canRankUpWord = (meta: Meta, kind: string): string => (takenRank(meta, kind) < rankOf(meta, kind) ? 'Rank up' : 'Awaken');

/** The strongest unlocked heroes (level, then rank), best first. */
export function strongest(meta: Meta, n: number): string[] {
  const score = (k: string) => progressOf(xpOf(meta, k)).level * 100 + takenRank(meta, k) * 10;
  return ALL_HEROES.filter((k) => meta.unlocked.includes(k)).sort((a, b) => score(b) - score(a)).slice(0, n);
}

/** Fill the detail sheet for a hero; returns a function that stops its idle animation. */
export function drawHeroSheet(box: HTMLElement, meta: Meta, kind: string, close: () => void, onPick?: (kind: string, tab: string) => void, initialTab = 'overview'): () => void {
  // (TAVERN-RANKUP: "Next upgrade" goes through the page's own pick where there is one, so it remembers the hero; else this sheet
  // draws the next hero itself)
  let cur = kind;
  // (TALENT-ARROWS: 'talents' opens the Progression tab with the hero's talent tree already open)
  const talents = initialTab === 'talents';
  const state: SheetState = {
    talents,
    tab: talents ? 'progression' : initialTab,
    onPick,
    hop: (next) => {
      if (onPick) return onPick(next, state.tab);
      cur = next;
      again();
    },
  };
  let stop = paintSheet(box, meta, cur, close, again, state);
  // (an awakening draws the sheet again, with the show on the new look)
  function again(taken?: Taken): void {
    stop();
    stop = paintSheet(box, meta, cur, close, again, state, taken);
  }
  return () => stop();
}

interface SheetState {
  tab: string;
  /** (TALENT-ARROWS) open the talent tree at once, the first time the sheet is drawn. */
  talents?: boolean;
  onPick?: (kind: string, tab: string) => void;
  /** (TAVERN-RANKUP) open another hero's sheet: the "Next upgrade" hop. */
  hop: (kind: string) => void;
}

/** SECRET-HEROES: a secret hero's sheet: the dark figure, "???" and its vague hint; nothing of its name, art, class or kit. */
function paintSecret(box: HTMLElement, close: () => void, line: string): () => void {
  box.className = 'hsheet heroDetail secretSheet';
  delete box.dataset.class;
  box.replaceChildren();
  const bar = el('div', 'heroToolbar');
  const back = el('button', 'heroBack', '‹ Back');
  glyphWord(back);
  back.type = 'button';
  back.addEventListener('click', close);
  bar.append(back, el('span', '', 'YOUR COMPANY'));
  const head = el('div', 'hhead');
  const pic = el('div', 'hpic');
  pic.append(secretFigure());
  const title = el('div', 'dossierIdentity');
  title.append(el('h3', '', SECRET_NAME), el('em', '', 'a secret, for now'), el('span', 'lv', line));
  head.append(pic, title);
  const done = el('button', 'primary', '‹ Back');
  done.addEventListener('click', close);
  box.append(bar, head, done);
  return () => undefined;
}

function paintSheet(box: HTMLElement, meta: Meta, kind: string, close: () => void, redraw: (taken?: Taken) => void, state: SheetState, show?: Taken): () => void {
  if (isSecret(meta, kind)) return paintSecret(box, close, lockInfo(meta, kind)!.line);
  const def = UNITS[kind];
  const rank = takenRank(meta, kind);
  const open = meta.unlocked.includes(kind);
  const kit = KITS[kind];
  // (SHOP-BOOKS-GEAR: the skill cards follow the two skills the hero has chosen, its own or learned from books)
  const chosen = open ? fightLoadout(meta, kind) : undefined;
  const hk = chosen ? kitWithLoadout(kind, chosen) : HERO_KITS()[kind];
  box.className = 'hsheet heroDetail';
  box.dataset.class = CLASS_OF[kind];
  box.replaceChildren();
  const bar = el('div', 'heroToolbar');
  const back = el('button', 'heroBack', '‹ Back');
  glyphWord(back);
  back.type = 'button';
  back.addEventListener('click', close);
  bar.append(back, el('span', '', 'YOUR COMPANY'));
  // (TAVERN-RANKUP: straight to the next hero with a rank or an awakening ready, round the roster; none when no other has one)
  const owned = ALL_HEROES.filter((k) => meta.unlocked.includes(k));
  const nextUp = nextUpgradeKind(meta, owned, kind);
  if (nextUp) {
    const hop = el('button', 'heroNextUp');
    hop.type = 'button';
    hop.setAttribute('aria-label', `Next hero with an upgrade: ${heroName(nextUp)}`);
    hop.append(upMark(), el('span', '', 'Next upgrade'), el('b', '', '›'));
    hop.addEventListener('click', () => state.hop(nextUp));
    bar.append(hop);
  }
  box.append(bar);
  if (state.onPick) {
    const strip = el('nav', 'heroStrip');
    strip.setAttribute('aria-label', 'Choose a hero');
    for (const other of ALL_HEROES.filter((k) => meta.unlocked.includes(k))) {
      const button = el('button', other === kind ? 'selected' : '');
      button.type = 'button';
      button.setAttribute('aria-current', other === kind ? 'true' : 'false');
      button.append(heroArtwork(other, false, awakenedOf(meta, other)), el('small', '', heroName(other)));
      if (markReady(meta, other)) button.append(upMark('upCorner'));
      button.addEventListener('click', () => state.onPick?.(other, state.tab));
      strip.append(button);
    }
    box.append(strip);
    // Keep the selected hero in view without scrolling the whole detail sheet.
    requestAnimationFrame(() => {
      const selected = strip.querySelector<HTMLElement>('.selected');
      if (selected) strip.scrollLeft = selected.offsetLeft - strip.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2;
    });
  }
  const head = el('div', 'hhead');
  const pic = el('div', 'hpic');
  const full = heroRank(meta, kind);
  const artwork = heroArtwork(kind, false, awakenedOf(meta, kind));
  if (!open) artwork.style.filter = 'brightness(0.15) grayscale(1)';
  let closeArtwork: (() => void) | undefined;
  const view = el('button', 'heroArtOpen');
  view.type = 'button';
  view.setAttribute('aria-label', `View ${heroTitle(kind)} full artwork`);
  const hint = el('span', 'heroArtHint', 'View full artwork ');
  // (RELEASE-ART: the painted frame-and-arrows icon in place of ⤢, which some phones' fonts lack)
  hint.append(releaseIcon(RELEASE_ICON.artwork));
  view.append(artwork, hint);
  view.disabled = !open;
  view.addEventListener('click', () => { closeArtwork = openHeroArtwork(kind, view, awakenedOf(meta, kind)); });
  const halo = el('span', 'heroCardHalo');
  halo.setAttribute('aria-hidden', 'true');
  const motes = el('span', 'heroCardMotes');
  motes.setAttribute('aria-hidden', 'true');
  pic.append(halo, view, motes);
  const banner = el('span', 'dossierClass');
  banner.append(detailIcon(CARD_CLASSES[CLASS_OF[kind]].icon), CARD_CLASSES[CLASS_OF[kind]].name);
  pic.append(banner);
  const title = el('div', 'dossierIdentity');
  const lock = lockInfo(meta, kind);
  // (the name with its title under it, BENCH-TITLES; the class, which the old "Name · Class" heading carried, leads the line below)
  title.append(open || lock?.named ? titleLine(kind, 'h3', '', true) : el('h3', '', '???'), el('em', '', open ? `${def.name} · ${CLASS_NAMES[CLASS_OF[kind]]} · ${def.role}` : lock?.named ? `${def.name} · ${CLASS_NAMES[CLASS_OF[kind]]} · locked` : 'not yet recruited'));
  // (a hero not owned says how to get it: a milestone to reach, or shards to gather, with a bar where there is a count)
  if (lock) {
    title.append(el('span', 'lv', lock.line));
    if (lock.need) {
      const bar = el('div', 'xpbar');
      const fill = el('span');
      fill.style.width = `${Math.min(1, lock.now / lock.need) * 100}%`;
      bar.append(fill);
      title.append(bar, el('span', 'lv', `${lock.now} / ${lock.need}`));
    }
  }
  const x = xpBar(meta, kind);
  if (open) {
    const shards = meta.shards[kind] ?? 0;
    const plan = awakenPlan(meta, kind);
    const waiting = rankOf(meta, kind) > rank;
    const next = waiting ? `${oaths(shards)}: rank ${rank + 1} is earned` : rank < MAX_RANK ? `${shards} / ${RANK_SHARDS[rank]} renewed oaths to rank ${rank + 1}` : plan.step ? (plan.can ? 'ready to awaken' : `${shards} / ${AWAKEN_SHARDS[plan.step - 1]} renewed oaths to awaken`) : 'fully awakened';
    // (ART-SWEEP: the rank stars and awakening gems, the XP and the shards drawn with their painted pictures)
    const nextLine = el('span', 'lv');
    nextLine.append(...(next.includes('shards') ? [sweepImg('shard')] : []), next);
    title.append(iconEl('span', 'stars', starsOf(meta, kind), 'awaken'), levelLine(x.level, x.text), x.bar, nextLine);
    // (the XP tomes held, and "Use tome" to read one to this hero: CHEST-001)
    const tomes = tomeControl(meta, kind, () => redraw());
    if (tomes) title.append(tomes);
    // (a rank earned, or an awakening paid for, waits for the player's tap)
    if (readyToRise(meta, kind)) {
      const badge = el('button', 'rankBadge');
      badge.type = 'button';
      badge.append(upMark('upInline'), canRankUpWord(meta, kind));
      badge.addEventListener('click', () => openRankUp(meta, kind, redraw));
      title.append(badge);
    }
  }
  const atmosphere = el('span', 'dossierAtmosphere');
  atmosphere.setAttribute('aria-hidden', 'true');
  head.append(atmosphere, pic, title);
  box.append(head);
  if (open) {
    const tabs = el('div', 'heroTabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Hero details');
    // (as many columns as tabs: three with the gear gone)
    tabs.style.gridTemplateColumns = `repeat(${detailTabs().length}, minmax(0, 1fr))`;
    const DETAIL_TABS = detailTabs().map((t) => t.id);
    const panels = DETAIL_TABS.map((id) => {
      const panel = el('section', 'heroTabPanel');
      panel.id = `hero-${id}`;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', `hero-tab-${id}`);
      panel.tabIndex = 0;
      return panel;
    });
    const buttons = detailTabs().map((t) => t.label).map((label, i) => {
      const id = DETAIL_TABS[i];
      const button = el('button', '', label);
      button.type = 'button';
      button.id = `hero-tab-${id}`;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', panels[i].id);
      button.addEventListener('click', () => select(i));
      button.addEventListener('keydown', (event) => {
        let next = i;
        if (event.key === 'ArrowRight') next = (i + 1) % panels.length;
        else if (event.key === 'ArrowLeft') next = (i + panels.length - 1) % panels.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = panels.length - 1;
        else return;
        event.preventDefault();
        select(next);
        buttons[next].focus();
      });
      tabs.append(button);
      return button;
    });
    function select(index: number): void {
      state.tab = DETAIL_TABS[index];
      buttons.forEach((button, i) => {
        button.setAttribute('aria-selected', String(i === index));
        button.tabIndex = i === index ? 0 : -1;
        panels[i].hidden = i !== index;
      });
    }
    select(Math.max(0, DETAIL_TABS.indexOf(state.tab)));
    const panelOf = (id: string) => panels[DETAIL_TABS.indexOf(id)];
    const [overview, progression, skills] = [panelOf('overview'), panelOf('progression'), panelOf('skills')];
    overview.append(detailHeading('Battle readiness', 'The strength behind the legend.'));
    progression.append(detailHeading('Path of ascension', 'From a new recruit to a legend of the Keep.'));
    skills.append(detailHeading('Arts of war', 'Every hero has a way to turn the tide.'));
    if (open) skills.append(drawSkillBook(meta, kind, () => redraw()));
    box.append(tabs, ...panels);
    // (health, attack and armour as a fight has them: the level, rank and score steps, and what the gear, runes and talents add
    // (`heroFigures`); TACTICS-OVERVIEW: the sheet once left the gear out, so a geared hero read as a bare one)
    const figs = () => heroFigures(meta, kind);
    // (gear's armour comes in fractions: shown to a tenth)
    const figText = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
    const stat = el('div', 'hstats four');
    // (STATS batch 3: health, attack and armour sit at the head of the Stats panel; range and the speeds stay here)
    const lead: HTMLElement[] = [];
    const leadVals: [HTMLElement, () => number][] = [];
    for (const [name, v] of [['Health', () => figs().hp], ['Attack', () => figs().atk], ['Armour', () => figs().def]] as const) {
      const cell = el('div');
      const b = el('b', '', figText(v()));
      cell.append(b, el('small', '', name));
      lead.push(cell);
      leadVals.push([b, v]);
    }
    const range = el('div', 'hspeed');
    range.append(el('b', '', String(def.range)), el('small', '', 'Range'));
    stat.append(range);
    // (how often it swings and how fast it walks, with what its equipment and talents add; they follow an equip or a talent learned)
    const speeds: [HTMLElement, () => string][] = [];
    for (const [name, rate] of [['Attack speed', () => rateText(blowsPerSecond(kind, heroStats(meta, kind)))], ['Walk', () => rateText(tilesPerSecond(kind, heroStats(meta, kind)))], ['Jump', () => jumpText(kind)]] as const) {
      const cell = el('div', 'hspeed');
      const v = el('b', '', rate());
      cell.append(v, el('small', '', name));
      stat.append(cell);
      speeds.push([v, rate]);
    }
    // (one number for how strong the hero is with its level, rank, equipment and talents, to set heroes side by side)
    const power = el('div', 'hpower');
    const pv = el('b', '', powerText(kindPower(meta, kind)));
    power.append(detailIcon(CARD_CLASSES[CLASS_OF[kind]].icon), el('small', '', 'Hero power'), pv);
    const repower = () => {
      pv.textContent = powerText(kindPower(meta, kind));
      for (const [v, rate] of speeds) v.textContent = rate();
      for (const [v, n] of leadVals) v.textContent = figText(n());
    };
    // (LOOSE-ENDS: the Overview shows what the fight uses up front: the power, health, attack and armour, then the range and the speeds;
    // the tabletop sheet (the six ability scores, AC, to hit, skill DC, proficiency, initiative and saves) folds under "Details", as the
    // director asked: a new player met a dozen numbers on a hero's first page, two of them armour)
    const head = el('div', 'hstats three');
    head.append(...lead);
    const scores = drawStatsPanel(kind, { level: x.level, rank: full, grade: 1 }, [], heroStats(meta, kind)?.scores);
    overview.append(power, head, stat);
    if (scores) {
      const fold = el('details', 'dossierFold');
      fold.append(el('summary', '', 'Details: ability scores, AC and saves'), scores);
      overview.append(fold);
    }
    const profile = el('div', 'dossierProfile');
    profile.append(detailHeading('Combat profile', def.role));
    const traits = el('div', 'dossierTraits');
    for (const trait of traitsOf(kind)) traits.append(el('span', '', TRAITS[trait].name));
    profile.append(traits);
    const arts = el('button', 'dossierSkillsLink', 'Explore skills  ›');
    arts.type = 'button';
    arts.addEventListener('click', () => { select(3); buttons[3].focus(); });
    profile.append(arts);
    overview.append(profile);
    // (DEPTH-BUILD: the hero's bonds: its three strongest partners and its rivals, a tap for them all)
    const partners = partnersOf(meta, kind);
    if (partners.length) {
      const bonds = el('div', 'dossierBonds');
      bonds.append(detailHeading('Bonds', 'Won waves together, side by side'));
      const list = el('div', 'bondList');
      const draw = (all: boolean) => {
        list.replaceChildren();
        for (const p of all ? partners : partners.slice(0, 3)) {
          const row = el('div', `bondRow${p.rival ? ' rival' : ''}`);
          const who = iconEl('b', '', `${p.rival ? '⚔ ' : ''}${UNITS[p.kind]?.name ?? p.kind}`);
          if (p.kindred && !p.rival) who.prepend(medal('heart', 'bondHeart'), ' ');
          row.append(who, el('small', '', p.rival ? `Rivals · ${p.points}/${SETTLE_WINS} wins together to settle it` : `${BOND_NAMES[p.lv] || 'Strangers'} · ${p.points}${p.next ? `/${p.next}` : ''} points${p.kindred ? '' : ' · comrades at most'}`));
          list.append(row);
        }
      };
      draw(false);
      bonds.append(list);
      if (partners.length > 3) {
        const more = el('button', 'dossierSkillsLink', `All bonds (${partners.length})  ›`);
        more.type = 'button';
        more.addEventListener('click', () => {
          draw(true);
          more.remove();
        });
        bonds.append(more);
      }
      overview.append(bonds);
    }
    // (DEPTH-BUILD: hero legacy: an apprentice's mentor line, and from level 60 the Retire button with a confirm on the sheet)
    legacyBlock(overview, meta, kind, () => state.onPick?.(kind, 'overview'));
    // (RAVENS stage 3: its Letters, the replies its ravens brought back as its pleas came in: all four once it has answered)
    overview.append(lettersBlock(lettersOf(meta, kind)));
    const path = el('ol', 'dossierRanks');
    path.setAttribute('aria-label', 'Hero rank progression');
    for (let n = 1; n <= MAX_RANK; n++) {
      const milestone = el('li', n <= rank ? 'reached' : '');
      milestone.append(iconEl('b', '', n <= rank ? '★' : '☆'), el('small', '', `Rank ${n}`));
      if (n === rank) milestone.setAttribute('aria-current', 'step');
      path.append(milestone);
    }
    progression.append(path);
    if (kit)
      // (COMBAT-002: two skills paid from the hero's pool, skill 2 from level 10; since the skills overhaul's batch 3 a rank no longer changes them)
      for (const [label, a, cost, opens] of [
        ['Skill 1', hk?.s1.skill ?? kit.skill, hk ? slotBrief(hk, hk.s1) : '', 1],
        ...(hk ? ([['Skill 2', hk.s2.skill, slotBrief(hk, hk.s2), SKILL2_LEVEL]] as const) : []),
        // (the skills overhaul's batch 4: skill 3, from level 20)
        ...(hk?.s3 ? ([['Skill 3', hk.s3.skill, slotBrief(hk, hk.s3), SKILL3_LEVEL]] as const) : []),
        ...(kit.ultimate ? [['Ultimate', kit.ultimate, 'tap its portrait', kit.ultimate.unlock ?? 1] as const] : []),
        ['Passive', kit.passive, '', 1],
      ] as const) {
        const card = el('article', 'dossierAbility');
        const locked = x.level < opens;
        if (locked) card.classList.add('locked');
        card.dataset.type = label.toLowerCase().replace(' ', '-');
        const icon = label === 'Ultimate' ? crystalIcon : label === 'Passive' ? haloIcon : CARD_CLASSES[CLASS_OF[kind]].icon;
        const body = el('div');
        body.append(el('small', 'dossierAbilityLabel', cost ? `${label} · ${cost}` : label), el('h5', '', a.name), el('p', '', a.text));
        if (locked) body.append(el('span', 'ultLock', `Unlocks at level ${opens}`));
        // (the skills overhaul's batch 5: each skill's level by use, and a thin bar to the next; the ultimate and the passive do not level)
        if (open && label.startsWith('Skill')) {
          const pts = useOf(meta, kind, keyOf(a as Skill));
          const lvRow = el('div', 'skillLv');
          const barEl = el('i', 'skillLvBar');
          const fill = el('span');
          fill.style.width = `${Math.round(levelShare(pts) * 100)}%`;
          barEl.append(fill);
          lvRow.append(el('small', '', skillLevelLine(pts)), barEl);
          body.append(lvRow);
        }
        card.append(detailIcon(icon), body);
        skills.append(card);
      }
    progression.append(drawAwaken(meta, kind, redraw));
    if (TREES[kind]) {
      const tree = drawTalents(meta, kind, repower, !!state.talents);
      progression.append(tree);
      if (state.talents) requestAnimationFrame(() => tree.scrollIntoView({ block: 'start' }));
      state.talents = false;
    }
  }
  if (show && show.what !== 'cache') playAwakenShow(pic, show.what === 'awaken' ? show.n : 1, show.what === 'rank' ? `Rank ${show.n}` : undefined, show.what === 'awaken' ? kind : undefined);
  // (RAVENS stage 3: a hero still to answer shows the letters its pleas have brought back so far)
  if (!open) {
    const letters = lettersOf(meta, kind);
    if (letters.length) box.append(lettersBlock(letters));
  }
  const done = el('button', 'heroFootBack', '‹ Back');
  done.addEventListener('click', close);
  box.append(done);
  return () => closeArtwork?.();
}
