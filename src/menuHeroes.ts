// The hero detail sheet (opened from a tap on a hero in the tavern): portrait, rank stars, level, XP bar, role, stats and
// skills. Reads the meta only.

import { facedNow, strongTag } from './armyMatchView';
import { openHall } from './hallView';
import { hallBonus, hallLine } from './sim/hall';
import { glyphWord } from './paintedButton';
import { menuFoot, menuNote, ornateMenu, releaseIcon, RELEASE_ICON } from './ornateMenu';
import { makePager } from './pager';
import { gridFit, pageItems, pageOf, rowsFit } from './pagerRules';
import { filterCount, rosterRows, viewActive, viewRows, type RosterRow, type RosterView } from './heroFilterRules';
import { rosterTools } from './heroFilterView';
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
import { markReady, nextUpgradeKind, talentPointsReady } from './sim/upgradesReady';
import { AWAKEN_SHARDS, awakenedOf, awakenPlan } from './sim/awaken';
import { drawAwaken, gems, playAwakenShow } from './awakenView';
import { CLASS_NAMES, CLASS_OF } from './sim/starter';
import { levelOfKind, progressOf, xpOf } from './sim/levels';
import { compactXp, levelBadge } from './levelBadge';
import { drawEquipment } from './equipView';
import { drawSkillBook } from './skillBookView';
import { fightLoadout, kitWithLoadout } from './sim/books';
import { drawTalents } from './talentView';
import { drawStatsPanel } from './statsPanel';
import { TREES } from './sim/talents';
import { blowsPerSecond, heroFigures, jumpText, kindPower, powerText, rateText, tilesPerSecond } from './sim/power';
import { heroStats } from './sim/talents';
import { heroArtwork, openHeroArtwork } from './heroArtwork';
import { heroClassLabel, heroName, heroTitle } from './sim/heroNames';
import { titleLine } from './heroTitleView';
import { CONTENT_HEROES, lockInfo } from './sim/contentHeroes';
import { haveOf, toCollect } from './sim/unlock';
import { isSecret, secretsOf, SECRET_NAME } from './sim/secretHeroes';
import { secretFigure } from './secretView';
import swordIcon from './art/talent/sword.png';
import shieldIcon from './art/talent/shield.png';
import flameIcon from './art/talent/blast.png';
import targetIcon from './art/talent/target.png';
import haloIcon from './art/talent/halo.png';
import crystalIcon from './art/talent/crystal.png';
import { warmIcon } from './menuArt';
import { tomeControl } from './tomeView';
import { TOME_SIZES, tomesOf, tomeTotal } from './sim/tomes';
import { TOME_ICON } from './tomeArt';
import { BOND_NAMES, SETTLE_WINS, partnersOf } from './sim/bonds';
import { LEGACY, PERKS, apprenticeCount, apprenticeXp, callingOf, perkFor, perkLine, retire, retired, whyNotRetire } from './sim/legacy';
import { saveMeta } from './sim/meta';
import { slotBrief } from './fightHudRules';

const DETAIL_TABS = ['overview', 'progression', 'equipment', 'skills'];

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
    wrap.append(el('p', 'legacyLine', 'In the Hall of Legends, mentoring. Recall them from the Hall\'s card in the castle.'));
  } else if (levelOfKind(meta, kind) >= LEGACY.RETIRE_LEVEL) {
    const perk = PERKS[kind];
    wrap.append(detailHeading('Retire to the Hall', `${calling === 'arcane' ? 'An' : 'A'} ${calling} mentor for ${apprenticeCount(calling)} ${calling} heroes`));
    if (perk) wrap.append(el('p', 'legacyLine', `${perk.name}: ${perkLine(perk, perk.steps[0])} (more at levels 80 and 100); apprentices below half this hero's level earn +50% XP.`));
    const why = whyNotRetire(meta, kind, Date.now());
    const btn = el('button', 'dossierSkillsLink', why ?? 'Retire to the Hall  ›');
    btn.type = 'button';
    btn.disabled = !!why;
    btn.addEventListener('click', () => {
      if (btn.dataset.sure !== '1') {
        btn.dataset.sure = '1';
        btn.textContent = 'Retire? They leave the party; their gear goes to the stash. Tap again';
        return;
      }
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
  line.append(levelBadge(level), text);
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
    const next = waiting ? `${shards} shards: rank ${rank + 1} is earned` : rank < MAX_RANK ? `${shards} / ${RANK_SHARDS[rank]} shards to rank ${rank + 1}` : plan.step ? (plan.can ? 'ready to awaken' : `${shards} / ${AWAKEN_SHARDS[plan.step - 1]} shards to awaken`) : 'fully awakened';
    title.append(el('span', 'stars', starsOf(meta, kind)), levelLine(x.level, x.text), x.bar, el('span', 'lv', next));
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
    const panels = DETAIL_TABS.map((id) => {
      const panel = el('section', 'heroTabPanel');
      panel.id = `hero-${id}`;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', `hero-tab-${id}`);
      panel.tabIndex = 0;
      return panel;
    });
    const buttons = ['Overview', 'Progression', 'Equipment', 'Skills'].map((label, i) => {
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
    const [overview, progression, equipment, skills] = panels;
    overview.append(detailHeading('Battle readiness', 'The strength behind the legend.'));
    progression.append(detailHeading('Path of ascension', 'From a new recruit to a legend of the Keep.'));
    equipment.append(detailHeading('The armoury', 'Steel, craft and a little good fortune.'));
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
    const scores = drawStatsPanel(kind, { level: x.level, rank: full, grade: 1 }, lead, heroStats(meta, kind)?.scores);
    // (TACTICS-OVERVIEW: the Overview leads with the power, then health, attack and armour at the head of the ability scores, AC, to hit
    // and saves, up front as they were before UX-FIXES folded them away; only the range and the speeds fold under "Details")
    let head: HTMLElement = el('div', 'hstats three');
    if (scores) head = scores;
    else head.append(...lead);
    const fold = el('details', 'dossierFold');
    fold.append(el('summary', '', 'Details: range and speeds'), stat);
    overview.append(power, head, fold);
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
          row.append(el('b', '', `${p.rival ? '⚔ ' : p.kindred ? '❦ ' : ''}${UNITS[p.kind]?.name ?? p.kind}`), el('small', '', p.rival ? `Rivals · ${p.points}/${SETTLE_WINS} wins together to settle it` : `${BOND_NAMES[p.lv] || 'Strangers'} · ${p.points}${p.next ? `/${p.next}` : ''} points${p.kindred ? '' : ' · comrades at most'}`));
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
    const path = el('ol', 'dossierRanks');
    path.setAttribute('aria-label', 'Hero rank progression');
    for (let n = 1; n <= MAX_RANK; n++) {
      const milestone = el('li', n <= rank ? 'reached' : '');
      milestone.append(el('b', '', n <= rank ? '★' : '☆'), el('small', '', `Rank ${n}`));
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
    equipment.append(drawEquipment(meta, kind, repower));
    equipment.append(el('p', 'hint', 'Equipment is kept for good, and wears a little with each wave it is fought in: mend it here or at Hester’s Stall. Gear found in a run lasts that run only.'));
  }
  if (show && show.what !== 'cache') playAwakenShow(pic, show.what === 'awaken' ? show.n : 1, show.what === 'rank' ? `Rank ${show.n}` : undefined, show.what === 'awaken' ? kind : undefined);
  const done = el('button', 'heroFootBack', '‹ Back');
  done.addEventListener('click', close);
  box.append(done);
  return () => closeArtwork?.();
}

/** The roster page of the Heroes tab: the heroes owned in a grid, then the secret heroes (SECRET-HEROES: earned in play, each a dark figure, "???" and a vague hint), then the ones being collected by shards with their bars. A tap on a hero opens its sheet. */
/** NO-SCROLL (docs/notes/no-scroll.md): a company card's size in the paged grid (px; four across at most; `foot` the room under the
 *  last row for its level ribbons) and a row's in the sheet of heroes still to find. */
export const ROSTER_CARD = { w: 74, h: 150, gap: 6, rowGap: 18, cols: 4, foot: 18 } as const;
export const ROSTER_ROW = { h: 62, gap: 6 } as const;

export function drawRoster(box: HTMLElement, meta: Meta, pick: (kind: string) => void, close: () => void, lastViewed?: string): void {
  // NO-SCROLL: the roster never scrolls. A compact head (the title and the count, the Hall as one line, the search with Sort and Filter
  // beside it), the heroes owned four across a page at a time (arrows, dots, a swipe), and the heroes still to find as one line that
  // opens their own paged sheet. A search or a filter reads across every page and starts again at the first.
  box.className = 'hsheet heroRoster rosPaged';
  box.replaceChildren();
  const have = ALL_HEROES.filter((k) => meta.unlocked.includes(k));
  const faced = facedNow(meta);
  const earned = CONTENT_HEROES.filter((c) => meta.unlocked.includes(c.kind)).length;
  // (SECRET-HEROES: the heroes earned in play are secrets until they join, counted but not named)
  const head = el('div');
  head.className = 'rosterHeading';
  head.append(el('h3', '', 'Your company'), el('em', '', `${have.length} of ${ALL_HEROES.length} heroes`));
  box.append(head);
  // (the XP tomes held, the nearest thing the game has to a bag: they are read to a hero from its page)
  if (tomeTotal(meta) > 0) {
    const bag = el('p', 'rosterTomes');
    bag.append('XP tomes: ');
    for (const size of TOME_SIZES) {
      const n = tomesOf(meta, size);
      if (!n) continue;
      const img = el('img');
      img.src = TOME_ICON[size];
      img.alt = '';
      const chip = el('span', 'tomeChip');
      chip.append(img, `${n} ${size}`);
      bag.append(chip);
    }
    bag.append(el('small', '', 'Open a hero to use one.'));
    box.append(bag);
  }
  // (HALL-OF-HEROES: the Hall's door, with what it lends now, as one line)
  const hall = el('button', 'hallDoor');
  hall.type = 'button';
  hall.append(el('b', '', 'Hall of Heroes'), el('small', '', hallLine(hallBonus(meta))), el('i', '', '›'));
  hall.addEventListener('click', () => openHall(meta, () => saveMeta(meta), () => drawRoster(box, meta, pick, close, lastViewed)));
  box.append(hall);
  const label = el('label', 'rosterSearch');
  label.append(el('span', 'srOnly', 'Find a hero'));
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Name or class…';
  search.autocomplete = 'off';
  label.append(search);
  // (HEROES-FILTER: the painted Sort and Filter buttons, each opening its sheet; what is chosen is kept with the settings, and the
  // rules are in heroFilterRules.ts)
  const rows = rosterRows(meta, (kind) => CLASS_NAMES[CLASS_OF[kind]]);
  const bar = rosterTools({ rows: () => rows, count: (v) => shownOf(v).length, changed: () => { pager.go(0); render(); }, clearSearch: () => (search.value = '') });
  const toolRow = el('div', 'rosToolRow');
  toolRow.append(label, bar.tools);
  box.append(toolRow, bar.active);
  // (the count is in the head's line; this says it to a reader as it changes)
  const result = el('p', 'rosterResult srOnly');
  result.setAttribute('role', 'status');
  box.append(result);
  // (the roster shows the heroes owned, the secret ones and those whose shards are begun; a hero not begun is only counted, as before)
  const begun = toCollect(meta).filter((k) => haveOf(meta, k) > 0).sort((a, b) => haveOf(meta, b) - haveOf(meta, a));
  const secrets = secretsOf(meta);
  const listed = new Set([...have, ...secrets, ...begun]);
  const shownOf = (v: RosterView): RosterRow[] => viewRows(rows.filter((r) => listed.has(r.kind)), v, search.value);
  const card = (kind: string): HTMLElement => {
    const card = el('button', 'hcard');
    card.type = 'button';
    card.dataset.kind = kind;
    card.dataset.class = CLASS_OF[kind];
    const cls = CARD_CLASSES[CLASS_OF[kind]];
    const banner = el('span', 'heroClassBanner');
    const icon = el('img');
    icon.decoding = 'sync';
    icon.src = cls.icon;
    icon.alt = '';
    banner.append(icon, el('span', '', cls.name));
    const scene = el('span', 'heroCardScene');
    scene.setAttribute('aria-hidden', 'true');
    const figure = heroArtwork(kind, false, awakenedOf(meta, kind));
    figure.alt = '';
    scene.append(el('span', 'heroCardHalo'), figure, el('span', 'heroCardMotes'));
    const level = progressOf(xpOf(meta, kind)).level;
    const ribbon = el('span', 'heroLevelRibbon');
    ribbon.append(levelBadge(level));
    // (the hero's own name, its class under it)
    const name = el('b', 'heroCardName');
    name.append(el('span', '', heroName(kind)), el('small', 'heroCardKind', UNITS[kind].name));
    // (its hero power, the dossier's one number, so heroes can be set side by side without opening each)
    const power = el('span', 'heroCardPower');
    power.append(el('small', '', 'Power'), el('b', '', powerText(kindPower(meta, kind))));
    card.append(banner, scene, name, el('span', 'stars', starsOf(meta, kind)), power, ribbon);
    if (kind === lastViewed) {
      card.classList.add('lastViewed');
      const seal = el('span', 'heroCardSeal', '✓');
      seal.setAttribute('aria-hidden', 'true');
      card.append(seal);
      card.setAttribute('aria-description', 'Last viewed hero');
    }
    // (ARMY-WEAKNESS: a hero strong against the army faced is flagged)
    const strong = strongTag(faced, kind);
    if (strong) card.append(strong);
    if (readyToRise(meta, kind)) card.append(el('small', 'rankTag', 'Rank up'), upMark('upCorner'));
    // (TALENT-ARROWS: talent points to spend wear the chevron too)
    else if (talentPointsReady(meta, kind)) card.append(el('small', 'rankTag', 'Talents'), upMark('upCorner'));
    // (NO-SCROLL: a card with a tag over its picture sets the army's flag above it)
    card.classList.toggle('tagged', !!card.querySelector('.rankTag'));
    card.addEventListener('click', () => pick(kind));
    return card;
  };
  // (each hero's card is built once and kept: a new sort, filter or page only puts them back in their new order)
  const built = new Map<string, HTMLElement>();
  const piece = (kind: string): HTMLElement => {
    let e = built.get(kind);
    if (!e) built.set(kind, (e = card(kind)));
    return e;
  };
  const grid = el('div', 'rosGrid');
  let owned: string[] = [];
  let per = ROSTER_CARD.cols * 2;
  const pager = makePager(grid, 'Your company', (page) => grid.replaceChildren(...pageItems(owned, page, per).map(piece)));
  // (nothing left: a friendly line and the way back)
  const empty = el('div', 'rosEmpty');
  empty.append(el('p', '', 'No hero answers that call. Loosen the search or the filters, or clear them.'), bar.clearButton());
  // (SECRET-HEROES: the heroes still to find, one line; their sheet is paged as the grid is)
  const foot = el('div', 'rosFoot');
  const still = el('button', 'rosSecretsLine');
  still.type = 'button';
  const done = el('button', 'primary', 'Visit tavern');
  done.addEventListener('click', close);
  foot.append(still, done);
  box.append(grid, empty, pager.bar, foot);
  const toFind = ALL_HEROES.length - have.length;
  const rest = toCollect(meta).length - begun.length;
  let findable: string[] = [];
  let gathering: string[] = [];
  still.addEventListener('click', () => openStillToFind(meta, { secrets: findable.filter((k) => !gathering.includes(k)), gathering, rest: viewActive(bar.view(), search.value) ? 0 : rest, toFind, earned, pick }));
  const fit = (): void => {
    const w = grid.clientWidth;
    // (the room under the last row holds its level ribbon)
    const h = grid.clientHeight - ROSTER_CARD.foot;
    if (!w || h <= 0) return;
    const f = gridFit(w, h, ROSTER_CARD.w, ROSTER_CARD.h, ROSTER_CARD.gap);
    const cols = Math.min(ROSTER_CARD.cols, f.cols);
    const rowsDown = gridFit(w, h, 1, ROSTER_CARD.h, ROSTER_CARD.rowGap).rows;
    grid.style.setProperty('--cols', String(cols));
    grid.style.setProperty('--rows', String(rowsDown));
    if (cols * rowsDown !== per) {
      per = cols * rowsDown;
      pager.sized(owned.length, per);
    }
    // (once the room is known: the page that holds the hero last viewed, or the first)
    if (first) { first = false; pager.go(pageOf(owned.indexOf(lastViewed ?? ''), per)); }
  };
  let first = true;
  const render = (): void => {
    const view = bar.view();
    const shown = shownOf(view);
    const kinds = shown.map((r) => r.kind);
    owned = kinds.filter((k) => meta.unlocked.includes(k));
    grid.hidden = !owned.length;
    empty.hidden = !!shown.length || !!owned.length;
    // (SECRET-HEROES: the secret heroes keep their own order whatever the sort; the shard gatherers keep theirs, most shards first, until a
    // sort is chosen)
    const plain = !filterCount(view) && !search.value.trim();
    const sorted = view.sort ? kinds : begun;
    gathering = sorted.filter((k) => begun.includes(k) && kinds.includes(k));
    findable = [...secrets.filter((k) => kinds.includes(k)), ...gathering];
    still.replaceChildren(el('span', '', plain ? `${toFind} ${toFind === 1 ? 'hero' : 'heroes'} still to find` : `${findable.length} still to find ${findable.length === 1 ? 'matches' : 'match'}`), el('i', '', '›'));
    still.disabled = !plain && !findable.length;
    pager.sized(owned.length, per);
    bar.update(shown.length, search.value);
    result.textContent = viewActive(view, search.value) ? `${shown.length} ${shown.length === 1 ? 'hero' : 'heroes'} found` : '';
  };
  search.addEventListener('input', () => { pager.go(0); render(); });
  render();
  new ResizeObserver(fit).observe(grid);
}

/** NO-SCROLL: the heroes still to find, a sheet of rows a page at a time: the secret heroes ("???", their hint), then those gathering
 *  shards (their bar), with a line for those not begun. A row opens the hero's page as before. */
function openStillToFind(meta: Meta, o: { secrets: string[]; gathering: string[]; rest: number; toFind: number; earned: number; pick: (kind: string) => void }): void {
  const menu = ornateMenu({ id: 'rosterSecrets', kind: 'sheet', eyebrow: 'Your company', title: 'Still to find', sub: `${o.toFind} ${o.toFind === 1 ? 'hero' : 'heroes'} · ${o.earned} of ${CONTENT_HEROES.length} earned in play`, asked: true });
  menu.root.classList.add('rosSecretsMenu');
  const all = [...o.secrets, ...o.gathering];
  const list = el('div', 'rosSecretList');
  list.setAttribute('aria-label', 'Heroes still to find');
  const row = (kind: string): HTMLElement => {
    const lock = lockInfo(meta, kind)!;
    const r = el('button', 'rosRow');
    r.type = 'button';
    r.dataset.kind = kind;
    const text = el('span', 'rosText');
    text.append(el('b', '', lock.named ? heroClassLabel(kind) : '???'), el('span', 'lv', lock.line));
    if (lock.need) {
      const bar = el('div', 'xpbar');
      const fill = el('span');
      fill.style.width = `${Math.min(1, lock.now / lock.need) * 100}%`;
      bar.append(fill);
      text.append(bar, el('span', 'lv', `${lock.now} / ${lock.need}`));
    }
    // (SECRET-HEROES: a secret hero shows the dark figure, not its own picture, even darkened)
    let pic: HTMLElement;
    if (isSecret(meta, kind)) {
      pic = secretFigure();
      r.classList.add('secret');
    } else {
      pic = heroArtwork(kind, false, awakenedOf(meta, kind));
      pic.classList.add('dim');
    }
    r.append(pic, text);
    r.addEventListener('click', () => { menu.close(); o.pick(kind); });
    return r;
  };
  let per = 6;
  const pager = makePager(list, 'Still to find', (page) => list.replaceChildren(...pageItems(all, page, per).map(row)));
  // ("Gathering shards" is a line of the sheet: how many have begun, and how many are not begun yet)
  const gather = menuNote(menu.body);
  gather.classList.add('rosGather');
  gather.append(el('b', '', 'Gathering shards: '), `${o.gathering.length} begun${o.rest ? ` · ${o.rest} more to find: summoning stones give their shards.` : '.'}`);
  if (!all.length) list.append(el('p', 'hint', 'None of the heroes still to find answers that call.'));
  menu.body.append(list, pager.bar);
  menuFoot(menu, { back: { word: 'close' } });
  const fit = (): void => {
    const h = list.clientHeight;
    if (!h) return;
    const n = rowsFit(h, ROSTER_ROW.h, ROSTER_ROW.gap);
    list.style.setProperty('--rows', String(n));
    if (n === per) return;
    per = n;
    pager.sized(all.length, per);
  };
  pager.sized(all.length, per);
  new ResizeObserver(fit).observe(list);
}
