// The Keep: the castle seen from above (KEEP-MAP, `keepMapView.ts`) and the building ledger. Presentation only; upgrades use the castle
// simulation.

import { countDuchessTap, treatFoundToday } from './sim/duchessTaps';
import { saveMeta } from './sim/meta';
import {
  MANA_LEVELS,
  towerMana,
  BUILDING_IDS,
  ROOM_BUILDING_IDS,
  chapelLevel,
  clockText,
  maxLevel,
  siteLevel,
  siteName,
  siteTop,
  worksLeft,
  type SiteId,
} from './sim/castle';
import { roomsOf } from './sim/rooms';
import type { Meta } from './sim/meta';
import { play } from './render/sound';
import type { PlotId } from './render/castleSpots';
import type { PlotId as MapPlot } from './sim/keepMap';
import { KeepMapView } from './keepMapView';
import { goatSays } from './quips';
import { showQuip, hideQuip } from './quipView';
import { rollDailyTreat } from './render/duchessRules';
import { TrophyWallModal } from './trophyWall';

// Bespoke Castle Throne Room background and Seated King sprite sheets
import { settings, setSetting, onSettings } from './settings';
import { PAID_RULERS, RULERS, rulerHeld, rulerOf, rulerOwned, rulerWords } from './rulerRules';
import { kingWay } from './sim/kingsOwned';
import { shopOn } from './iapView';
import { PRODUCTS } from './iapRules';
import { RULER_COURTS, changeCourtGuard, courtGuardKinds, terraceArtUrl } from './crownTerrace';
import { strongest } from './menuHeroes';
import { UNITS } from './sim/units';
import { ornateMenu, menuSection, menuChoice, menuNote, menuFoot, type OrnateMenu } from './ornateMenu';

// High-res chamber & architectural sprites (bundled as data URLs by esbuild)

// Building architectural diorama sprites
import greatHallUrl from './art/castle/great_hall.png';
import forgeUrl from './art/castle/forge.png';
import barracksUrl from './art/castle/barracks.png';
import spiralUrl from './art/castle/spiral.png';
import stableUrl from './art/castle/stable.png';
import manorUrl from './art/castle/manor.png';
import chapelUrl from './art/castle/chapel.png';
// (DEPTH-BUILD: the three room buildings' own pictures, halved to the castle pictures' size by tools/castle/import-room-art.py: docs/notes/int-330.md)
import smithyUrl from './art/castle/smithy.png';
import { roomIcon } from './roomIcons';
import watchtowerUrl from './art/castle/watchtower.png';
import watchtowerGrandUrl from './art/castle/watchtower_grand.png';
import hallUrl from './art/castle/hall_of_legends.png';

// Hall props & treasures that appear as you upgrade your kingdom

// Sacred Relic emblems
import crownUrl from './art/items/jewel_crown.png';
import shieldUrl from './art/items/iron_shield.png';
import helmUrl from './art/items/doom_helm.png';
import sapphireUrl from './art/items/frost_sapphire.png';
import bootsUrl from './art/items/cloud_treads.png';
import tomeUrl from './art/items/hourglass.png';
import chaliceUrl from './art/items/holy_chalice.png';
import { medal, plateButton, setBadge, type PbIcon } from './paintedButton';
import { castleArtUrl, isPainted, buildingArt } from './castleArt';
import { CASTLE_SITES, sitePresentation, constructionProgress } from './castleTab';

export interface ChamberDef {
  id: SiteId;
  name: string;
  relicName: string;
  edificeUrl: string;
  icon: string;
  glow: string;
  statName: string;
  perLevelShort: string;
  lore: string;
}

export const CHAMBERS: ChamberDef[] = [
  {
    id: 'treasury',
    name: 'High Treasury',
    relicName: 'Crown of Minted Vaults',
    edificeUrl: greatHallUrl,
    icon: crownUrl,
    glow: '#ffd700',
    statName: 'Starting Run Gold',
    perLevelShort: '+10 Gold / Lv',
    lore: 'Overflowing royal vaults that fund every march with rich starting coin.',
  },
  {
    id: 'armoury',
    name: 'Royal Armoury',
    relicName: 'Sunforge Aegis',
    edificeUrl: forgeUrl,
    icon: shieldUrl,
    glow: '#ff8533',
    statName: 'Hero Attack Power',
    perLevelShort: '+5% ATK / Lv',
    lore: 'Masterwork steel tempered in dragonfire. Permanently raises all hero attack power.',
  },
  {
    id: 'barracks',
    name: 'Grand Barracks',
    relicName: 'Warhelm of Valor',
    edificeUrl: barracksUrl,
    icon: helmUrl,
    glow: '#ff4d4d',
    statName: 'Hero Max Vitality',
    perLevelShort: '+6% HP / Lv',
    lore: 'Rigorous royal drills and iron rations. Toughens every hero with lasting health.',
  },
  {
    id: 'mageTower',
    name: 'Arcane Spire',
    relicName: 'Heart of the Leyline',
    edificeUrl: spiralUrl,
    icon: sapphireUrl,
    glow: '#38bdf8',
    statName: 'Mana & Spell Power',
    perLevelShort: '+12% Mana / Lv',
    lore: 'Converging astral rings that accelerate royal mana and expand spell budget.',
  },
  {
    id: 'stable',
    name: 'Royal Stables',
    relicName: 'Windstrider Spurs',
    edificeUrl: stableUrl,
    icon: bootsUrl,
    glow: '#4ade80',
    statName: 'Tactical March Speed',
    perLevelShort: '+4% Speed / Lv',
    lore: 'Barded warhorses and wind-blessed tack. Heroes stride across the battlefield faster.',
  },
  {
    id: 'library',
    name: 'Archivist Spire',
    relicName: 'Chronicle of Ages',
    edificeUrl: manorUrl,
    icon: tomeUrl,
    glow: '#c084fc',
    statName: 'Hero Combat XP',
    perLevelShort: '+6% XP / Lv',
    lore: 'Illuminated codices of ancient campaigns. Multiplies the XP heroes earn from every fight.',
  },
  {
    id: 'chapel',
    name: 'The High Chapel',
    relicName: 'Chalice of Dawn',
    edificeUrl: chapelUrl,
    icon: chaliceUrl,
    glow: '#fef08a',
    statName: 'Royal Spellbook Sanctum',
    perLevelShort: 'Unlocks Spells',
    lore: 'The consecrated cathedral of the Keep. Opens the Spells tab to equip and study royal magic.',
  },
  {
    id: 'smithy',
    name: 'Smithy',
    relicName: 'Road Anvil',
    edificeUrl: smithyUrl,
    icon: shieldUrl,
    glow: '#f59e0b',
    statName: 'Mending and wear',
    perLevelShort: 'Opens rooms',
    lore: 'A forge that travels with the army: gear mended at the camp, patched when it breaks.',
  },
  {
    id: 'watchtower',
    name: 'Watchtower',
    relicName: 'Scout\'s Glass',
    edificeUrl: watchtowerUrl,
    icon: bootsUrl,
    glow: '#93c5fd',
    statName: 'March orders',
    perLevelShort: 'Opens rooms',
    lore: 'Lookouts on the walls: they open the march orders before a run, and in time the roads.',
  },
  {
    id: 'hall',
    name: 'Hall of Legends',
    relicName: 'Mentor\'s Laurel',
    edificeUrl: hallUrl,
    icon: crownUrl,
    glow: '#e9d5ff',
    statName: 'Mentor seats',
    perLevelShort: 'One seat / Lv',
    lore: 'Where retired heroes stand and teach the young of their calling.',
  },
];

/** A building card's Rooms strip (DEPTH-BUILD): one row per room, lit once its level stands, else "Level 3" in stone grey. */
export function roomsStrip(id: SiteId, level: number): HTMLElement | null {
  const rooms = roomsOf(id);
  if (!rooms.length) return null;
  const strip = el('div', 'ctRooms');
  for (const r of rooms) {
    const open = level >= r.level;
    const row = el('div', `ctRoom${open ? ' open' : ''}`);
    const words = el('div', 'ctRoomWords');
    words.append(el('b', '', r.name), el('small', '', r.line));
    row.append(roomIcon(r.icon), words, el('em', 'ctRoomLv', open ? 'Open' : `Level ${r.level}`));
    strip.append(row);
  }
  return strip;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = rulerWords(text, settings().ruler);
  return e;
}

export function lookPicture(id: PlotId | SiteId, level: number): string {
  // (the Watchtower stands grander at its top level, 3)
  if (id === 'watchtower' && level >= siteTop('watchtower') && !isPainted('watchtower')) return watchtowerGrandUrl;
  // (CASTLE-REMAKE: the owner's painting of the building once it lands, else the old sprite)
  const match = CHAMBERS.find((c) => c.id === id);
  return match ? buildingArt(match.id, match.edificeUrl) : crownUrl;
}

export class CastleScene {
  readonly root = el('div', 'ctWrap crPage');
  private scroll = el('div', 'ctScroll crScroll');
  private stage = el('div', 'crStage');

  private view: 'map' | 'buildings' = 'map';
  private mapPanel = el('section', 'crMapPanel');
  private buildingsPanel = el('section', 'crBuildingsPanel');
  private nav = el('div', 'crNavigation');
  private tabButtons: HTMLButtonElement[] = [];
  private spotEls = new Map<SiteId, { btn: HTMLButtonElement; pic: HTMLImageElement; title: HTMLElement; level: HTMLElement; benefit: HTMLElement; action: HTMLElement; detail: HTMLElement; key: string }>();
  private worksCards: { btn: HTMLButtonElement; pic: HTMLImageElement; title: HTMLElement; line: HTMLElement; time: HTMLElement; progress: HTMLProgressElement }[] = [];
  private yardSub = el('p', 'crSub');
  private rank = el('progress', 'crRank');
  private codexButton: HTMLButtonElement | null = null;
  /** KEEP-MAP: the castle from above, in place of the old throne hall (the owner's call, 2026-12-02). */
  readonly map: KeepMapView;

  // What the castle gives, on painted chips (shown on the Keep's card)
  private powerBanner = el('div', 'crBoons');

  private running = false;
  private meta: Meta | null = null;
  /** The court: the heroes always out on the map. */
  private heroKinds: string[] = [];
  private courtMenu: OrnateMenu | null = null;
  private trophyModal = new TrophyWallModal();
  /** A newly started build is cheered once. */
  private worksSeen = '';
  private worksSeenInit = false;

  constructor(
    private onPick: (id: PlotId | SiteId) => void,
    /** Kept for the home screen's wiring; building rows open a card before any crowns are spent. */
    _onDirectUpgrade?: (id: SiteId) => boolean,
    private onCodex?: () => void,
    private onReward?: () => void,
    /** KEEP-MAP: an open plot was tapped (offer the buildings for it), and a hero strolling the map was tapped. */
    private onPlot?: (plot: MapPlot) => void,
    private onHero?: (kind: string) => void,
  ) {
    this.map = new KeepMapView({
      plot: (p) => this.onPlot?.(p),
      site: (id) => this.onPick(id),
      keep: () => this.openKeepCard(),
      hero: (kind) => this.onHero?.(kind),
      duchess: (nest, x, y) => this.duchessTapped(nest, x, y),
    });
    this.buildLayout();
    onSettings(() => { if (this.meta) this.update(this.meta); });
    window.addEventListener('resize', () => this.sizeMap());
  }

  private buildLayout(): void {
    const head = el('header', 'crHead');
    const words = el('div', 'crHeading');
    words.append(el('h2', '', 'The Keep'), this.yardSub, this.rank);
    this.rank.setAttribute('aria-label', 'Castle rank');
    const utilities = el('div', 'crUtilities');
    const codex = plateButton({ label: 'Codex', icon: 'stall-books', cls: 'crCodex', onClick: () => this.onCodex?.() });
    this.codexButton = codex;
    const trophies = plateButton({ label: 'Trophies', icon: 'tav-trophies', cls: 'crTrophies', onClick: () => this.meta && this.trophyModal.open(this.meta) });
    utilities.append(codex, trophies);
    head.append(medal('tab-castle', 'crCrest'), words, utilities);
    const tabs = el('div', 'crTabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Castle views');
    for (const [view, label] of [['map', 'Castle'], ['buildings', 'Buildings']] as const) {
      const tab = el('button', 'crTab', label);
      tab.id = `castleTab-${view}`;
      tab.type = 'button';
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', `castlePanel-${view}`);
      tab.addEventListener('click', () => this.setView(view));
      tab.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const next = e.key === 'Home' ? 'map' : e.key === 'End' ? 'buildings' : this.view === 'map' ? 'buildings' : 'map';
        this.setView(next);
        this.tabButtons[next === 'map' ? 0 : 1].focus();
      });
      tabs.append(tab);
      this.tabButtons.push(tab);
    }
    this.nav.append(head, tabs);
    for (const [view, panel] of [['map', this.mapPanel], ['buildings', this.buildingsPanel]] as const) {
      panel.id = `castlePanel-${view}`;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', `castleTab-${view}`);
    }
    this.mapPanel.append(this.map.root);
    this.powerBanner.setAttribute('aria-label', 'Castle bonuses, every run');
    this.buildingsPanel.append(this.makeWorksCard());
    const ledger = el('div', 'crLedger');
    for (const id of CASTLE_SITES) {
      const btn = el('button', 'crBuilding');
      btn.type = 'button';
      btn.dataset.site = id;
      const pic = el('img', 'crBuildingPic');
      pic.alt = ''; pic.draggable = false; pic.decoding = 'async';
      const words = el('span', 'crBuildingWords');
      const nameLine = el('span', 'crBuildingName');
      const title = el('b');
      const level = el('small', 'crBuildingLevel');
      nameLine.append(title, level);
      const benefit = el('span', 'crBuildingBenefit');
      words.append(nameLine, benefit);
      const status = el('span', 'crBuildingStatus');
      const action = el('b');
      const detail = el('small');
      status.append(action, detail);
      btn.append(pic, words, status, medal('g-right', 'crChevron'));
      btn.addEventListener('click', () => this.onPick(id));
      ledger.append(btn);
      this.spotEls.set(id, {btn, pic, title, level, benefit, action, detail, key:''});
    }
    this.buildingsPanel.append(ledger);
    this.stage.append(this.nav, this.mapPanel, this.buildingsPanel);
    this.scroll.append(this.stage);
    this.root.append(this.scroll, this.trophyModal.root);
    this.setView('map');
  }

  private makeWorksCard(): HTMLButtonElement {
    const btn = el('button', 'crWorks'); btn.type = 'button';
    const pic = el('img'); pic.alt = ''; pic.decoding = 'async';
    const words = el('span', 'crWorksWords');
    const title = el('b'); const line = el('small'); const time = el('span', 'crWorksTime');
    const progress = el('progress'); progress.max = 1; progress.setAttribute('aria-label', 'Construction progress');
    words.append(title, line, progress); btn.append(pic, words, time);
    btn.addEventListener('click', () => this.meta?.works ? this.onPick(this.meta.works.id) : this.setView('map'));
    this.worksCards.push({btn, pic, title, line, time, progress});
    return btn;
  }

  setCodexWaiting(waiting: boolean): void {
    if (this.codexButton) setBadge(this.codexButton, waiting ? {kind:'new'} : null);
  }

  private setView(view: 'map' | 'buildings'): void {
    if (view !== this.view) {
      hideQuip();
      // (the ledger's page turned, or turned back to the map)
      play('ledger');
    }
    this.view = view;
    this.mapPanel.hidden = view !== 'map';
    this.buildingsPanel.hidden = view !== 'buildings';
    // (the map fills the page and pans itself: the page never scrolls under it)
    this.root.classList.toggle('kmOn', view === 'map');
    this.tabButtons.forEach((tab, i) => {
      const selected = (i === 0) === (view === 'map');
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    this.scroll.scrollTop = 0;
    if (view === 'map' && this.running) {
      this.sizeMap();
      this.map.start();
    } else this.map.stop();
  }

  /** The map's box: the page's height under the header and the view tabs (the bottom tab bar is outside the page). */
  private sizeMap(): void {
    if (this.view !== 'map') return;
    const h = this.scroll.clientHeight - this.nav.offsetHeight;
    if (h > 0) this.map.root.style.height = `${h}px`;
    this.map.fit();
  }

  /** Update the castle with the current meta (levels, crowns, works, unlocked heroes). */
  update(meta: Meta): void {
    this.meta = meta;
    this.root.dataset.ruler = settings().ruler;
    this.heroKinds = courtGuardKinds(meta.unlocked, settings().courtHeroes, strongest(meta, 4));
    this.map.court = this.heroKinds;

    // The castle's rank, under the page's title
    const totalLevels = [...BUILDING_IDS, ...ROOM_BUILDING_IDS].reduce((sum, id) => sum + siteLevel(meta.castle, id), 0) + chapelLevel(meta);
    const maxTotalLevels = [...BUILDING_IDS, ...ROOM_BUILDING_IDS, 'chapel' as const].reduce((sum, id) => sum + maxLevel(id), 0);
    const sub = `Castle rank ${totalLevels} of ${maxTotalLevels}`;
    if (this.yardSub.textContent !== sub) this.yardSub.textContent = sub;

    this.rank.max = maxTotalLevels;
    this.rank.value = totalLevels;
    this.renderPowerBanner(meta);

    const now = Date.now();
    for (const id of CASTLE_SITES) {
      const row = this.spotEls.get(id)!;
      const state = sitePresentation(meta, id, now);
      const name = siteName(id);
      const key = JSON.stringify({...state, detail: state.working ? '' : state.detail});
      if (row.key !== key) {
        row.key = key;
        row.btn.className = `crBuilding${state.ready ? ' ready' : ''}${state.working ? ' working' : ''}${state.full ? ' full' : ''}${!state.level ? ' unbuilt' : ''}`;
        row.btn.setAttribute('aria-label', `${name}, ${state.levelText}, ${state.benefit}. ${state.action}, ${state.detail}. View details`);
        const url = lookPicture(id, Math.max(1, state.level));
        if (row.pic.getAttribute('src') !== url) row.pic.src = url;
        row.title.textContent = name;
        row.level.textContent = state.levelText;
        row.benefit.textContent = state.benefit;
        row.action.textContent = state.action;
        row.detail.className = state.working ? 'worksLeft' : '';
      }
      row.detail.textContent = state.detail;
    }
    for (const card of this.worksCards) {
      const work = meta.works;
      const url = work ? lookPicture(work.id, work.level) : castleArtUrl('site');
      if (card.pic.getAttribute('src') !== url) card.pic.src = url;
      card.btn.classList.toggle('working', !!work);
      card.title.textContent = work ? siteName(work.id) : 'Builders ready';
      card.line.textContent = work ? `Upgrading · level ${work.level - 1} → ${work.level}` : 'Tap an open plot on the map, or a building, to build';
      card.time.className = `crWorksTime${work ? ' worksLeft' : ''}`;
      card.time.textContent = work ? clockText(worksLeft(meta, now)) : 'View the castle ›';
      card.progress.hidden = !work;
      card.progress.value = constructionProgress(meta, now);
    }

    // Cheer a newly started build once, without rebuilding the ledger on each countdown tick.
    const works = meta.works ? `${meta.works.id}:${meta.works.level}` : '';
    if (this.worksSeenInit && works && works !== this.worksSeen) this.cheer(meta.works!.id);
    this.worksSeen = works;
    this.worksSeenInit = true;

    this.map.update(meta);
  }

  /** A build has started: its row is lit, a fanfare plays, and the map shows where it rises. */
  private cheer(id: SiteId): void {
    const s = this.spotEls.get(id);
    if (s && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.btn.classList.remove('raise');
      void s.btn.offsetWidth;
      s.btn.classList.add('raise');
    }
    play('levelUp');
    if (this.view === 'map') this.map.focusSite(id);
  }

  private renderPowerBanner(meta: Meta): void {
    const c = meta.castle;
    const pills: { icon: PbIcon; label: string; val: string; active: boolean }[] = [
      { icon: 'gold', label: 'Gold', val: `+${c.treasury * 10}`, active: c.treasury > 0 },
      { icon: 'sword', label: 'Attack', val: `+${c.armoury * 5}%`, active: c.armoury > 0 },
      { icon: 'heart', label: 'Health', val: `+${c.barracks * 6}%`, active: c.barracks > 0 },
      { icon: 'mana', label: 'Mana', val: `+${Math.min(MANA_LEVELS, c.mageTower) * 12}%${towerMana(c) ? ` · +${towerMana(c)}` : ''}`, active: c.mageTower > 0 },
      { icon: 'speed-2', label: 'Speed', val: `+${c.stable * 4}%`, active: c.stable > 0 },
      { icon: 'g-star', label: 'XP', val: `+${c.library * 6}%`, active: c.library > 0 },
    ];

    // (MENU-GLITCH: drawn again only when a figure changes)
    const key = pills.map((p) => p.val).join('|');
    if (this.powerBanner.dataset.key === key) return;
    this.powerBanner.dataset.key = key;
    this.powerBanner.replaceChildren();
    for (const p of pills) {
      const badge = el('div', `crBoon${p.active ? ' on' : ''}`);
      badge.setAttribute('role', 'img');
      badge.setAttribute('aria-label', `${p.label} ${p.val}`);
      badge.append(medal(p.icon), el('b', '', p.val), el('small', '', p.label));
      this.powerBanner.append(badge);
    }
  }

  start(): void {
    this.running = true;
    if (this.view === 'map') {
      this.sizeMap();
      this.map.start();
    }
  }

  stop(): void {
    this.running = false;
    this.map.stop();
  }

  /** KEEP-MAP: the keep's card: the ruler, the castle's rank and what it gives every run, the Trophies and the Codex. */
  openKeepCard(): void {
    const meta = this.meta;
    if (!meta) return;
    play('ledger');
    const ruler = settings().ruler;
    const menu = this.makeCourtMenu('The Keep', `${rulerOf(ruler).name} · ${this.yardSub.textContent ?? ''}`);
    const head = menuSection(menu.body, RULER_COURTS[ruler].name);
    const portrait = el('img', 'crKeepRuler');
    portrait.src = terraceArtUrl(`ruler-${ruler}`);
    portrait.alt = rulerOf(ruler).name;
    head.append(portrait);
    const gives = menuSection(menu.body, 'Castle bonuses', 'every run');
    gives.append(this.powerBanner);
    const doors = menuSection(menu.body, 'The keep', undefined, 2);
    menuChoice(doors, { title: 'Change ruler', lines: [rulerOf(ruler).name], onPick: () => this.openRulerPicker() });
    menuChoice(doors, { title: 'Your court', lines: [this.heroKinds.map((k) => UNITS[k]?.name ?? k).join(', ') || 'No heroes yet'], onPick: () => this.openCourtPicker() });
    menuChoice(doors, { title: 'Trophies', lines: ['The bosses you have beaten'], onPick: () => { menu.close(); this.trophyModal.open(meta); } });
    menuChoice(doors, { title: 'Codex', lines: ['Foes and heroes met'], onPick: () => { menu.close(); this.onCodex?.(); } });
    menuChoice(doors, { title: 'Buildings', lines: ['Every building, its level and its next step'], onPick: () => { menu.close(); this.setView('buildings'); } });
    // (KEEP-MAP: the map follows the device's clock, dusk and night from 18:00 to 06:00, unless kept in daylight)
    const day = !!settings().keepDay;
    const light = menuChoice(doors, { title: 'Daylight', on: day, lines: [day ? 'Always day' : 'Follows the clock: dusk from 18:00'], onPick: () => { setSetting('keepDay', day ? undefined : true); this.openKeepCard(); } });
    light.dataset.keepDay = day ? 'on' : 'off';
  }

  private makeCourtMenu(title: string, sub: string): OrnateMenu {
    this.courtMenu?.close();
    const trigger = document.activeElement as HTMLElement | null;
    const menu = ornateMenu({id:'castleCourt',title,eyebrow:'The Keep',sub,kind:'sheet',onClose:() => {
      this.courtMenu = null;
      if (trigger?.isConnected) trigger.focus({preventScroll:true});
    }});
    this.courtMenu = menu;
    menuFoot(menu,{back:{word:'close'}});
    menu.root.addEventListener('keydown',e => {
      if (e.key !== 'Tab') return;
      const buttons = [...menu.card.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
      if (!buttons.length) return;
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (e.shiftKey && at <= 0 || !e.shiftKey && (at < 0 || at === buttons.length-1)) {
        e.preventDefault(); buttons[e.shiftKey?buttons.length-1:0].focus();
      }
    });
    requestAnimationFrame(() => { if (menu.root.isConnected) menu.card.querySelector<HTMLButtonElement>('.omBack')?.focus(); });
    return menu;
  }

  private openRulerPicker(): void {
    const menu = this.makeCourtMenu('Choose your ruler','Each ruler brings an entirely different court and kingdom.');
    // (COSMETICS: a bought ruler is listed once owned, or while the Shop sells it, locked until bought; a build with no Shop never shows one)
    const shown = RULERS.filter((r) => !PAID_RULERS[r.id] || rulerOwned(r.id) || (shopOn() && PRODUCTS.some((p) => p.ready && p.entitlements?.includes(PAID_RULERS[r.id]!))));
    const grid = menuSection(menu.body,'Royal domains',`${shown.length} kingdoms`,2);
    for (const ruler of shown) {
      const theme = RULER_COURTS[ruler.id];
      // (KING-FIRST 4: a free king not yet won is locked too, with how it is won)
      const owned = rulerHeld(ruler.id);
      const way = PAID_RULERS[ruler.id] ? 'In the Shop' : (kingWay(ruler.id, ruler.female) ?? 'Not yet won');
      const button = menuChoice(grid,{title:ruler.name,lines:owned ? [theme.name] : [theme.name, [way,'lock']],on:settings().ruler===ruler.id,disabled:!owned,onPick:() => {
        setSetting('ruler',ruler.id); setSetting('rulerPicked',true); menu.close();
      }});
      const image = el('img','crCourtPreview'); image.src = terraceArtUrl(ruler.id); image.alt = ''; image.loading = 'lazy';
      button.prepend(image); button.dataset.ruler = ruler.id;
    }
  }

  /** The court: four heroes (the strongest, unless chosen) who are always out on the map's streets. */
  private openCourtPicker(slot?: number): void {
    if (!this.meta) return;
    const menu = this.makeCourtMenu(slot === undefined?'Choose your court':`Choose companion ${slot+1}`,'Your court walks the castle\'s streets every visit. Your battle party stays as you set it.');
    if (slot === undefined) {
      const grid = menuSection(menu.body,'Your companions',undefined,2);
      for (let i=0;i<4;i++) {
        const kind = this.heroKinds[i];
        const button = menuChoice(grid,{title:kind ? UNITS[kind]?.name ?? kind : 'Empty place',lines:[`Companion ${i+1} · Change`],onPick:() => this.openCourtPicker(i)});
        button.dataset.slot = String(i);
        if (kind) { const image = el('img','crCourtPortrait'); image.src = `heroes/${kind}-portrait.webp`; image.alt = ''; button.prepend(image); }
      }
      menuChoice(menu.body,{title:'Use strongest heroes automatically',on:!settings().courtHeroes,onPick:() => {setSetting('courtHeroes',undefined);menu.close();}});
      menuNote(menu.body,'The rest of your heroes take turns on the streets. Recruit heroes to fill empty places.');
    } else {
      const grid = menuSection(menu.body,'Recruited heroes',undefined,2);
      for (const kind of this.meta.unlocked.filter(k => !!UNITS[k])) {
        const button = menuChoice(grid,{title:UNITS[kind].name,on:this.heroKinds[slot]===kind,lines:[this.heroKinds.includes(kind)?'In your court':'Available'],onPick:() => {
          setSetting('courtHeroes',changeCourtGuard(this.heroKinds,Math.min(slot,this.heroKinds.length),kind)); menu.close(); this.openCourtPicker();
        }});
        button.dataset.hero = kind;
        const image = el('img','crCourtPortrait'); image.src = `heroes/${kind}-portrait.webp`; image.alt = ''; image.loading = 'lazy'; button.prepend(image);
      }
      if (!this.meta.unlocked.length) menuNote(menu.body,'Recruit your first hero to welcome them to court.');
    }
  }

  /** Duchess was tapped on the map: she hops and bleats; off her hay, she may have found the day's treat. */
  private duchessTapped(nest: boolean, clientX: number, clientY: number): void {
    play('sparkle');
    // (DUCHESS-TAPS: counted on the game's own meta and saved, not on a copy read from storage behind it: `sim/duchessTaps.ts`)
    const tapped = this.meta;
    if (tapped) {
      countDuchessTap(tapped);
      saveMeta(tapped);
    }
    if (nest) this.claimHaystackTreat(clientX, clientY);
    else goatSays('tap', { x: clientX, y: clientY });
  }

  private claimHaystackTreat(clientX: number, clientY: number): void {
    const today = new Date().getFullYear() * 10000 + (new Date().getMonth() + 1) * 100 + new Date().getDate();
    // (DUCHESS-TAPS: today's treat by the game's own meta, the one it is paid into and saved)
    const meta = this.meta;
    const claimed = !!meta && treatFoundToday(meta, today);

    if (claimed) {
      showQuip({ x: clientX, y: clientY }, 'Duchess hops off her hay! (Already found today’s treat)', { who: 'Duchess', goat: true, hold: 2200 });
      return;
    }

    const treat = rollDailyTreat();
    if (meta) {
      meta.duchessHay = true;
      meta.duchessTreat = today;
      if (treat.kind === 'stones') {
        meta.stones = (meta.stones ?? 0) + treat.amount;
      } else if (treat.kind === 'crowns') {
        meta.crowns = (meta.crowns ?? 0) + treat.amount;
      }
      saveMeta(meta);
    }
    this.onReward?.();
    showQuip({ x: clientX, y: clientY }, treat.message, { who: 'Duchess', goat: true, hold: 3200 });
  }
}
