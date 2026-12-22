// The Keep: the castle seen from above (KEEP-MAP, `keepMapView.ts`), the whole page since KEEP-MAP 4: a tap on an open plot's "+" lists
// the buildings that can go on it. Presentation only; upgrades use the castle simulation.

import { countDuchessTap, treatFoundToday } from './sim/duchessTaps';
import { saveMeta } from './sim/meta';
import { siteTop, type SiteId } from './sim/castle';
import { keepPills } from './castleTab';
import { roomsOf } from './sim/rooms';
import type { Meta } from './sim/meta';
import { play } from './render/sound';
import type { PlotId } from './render/castleSpots';
import { KeepMapView } from './keepMapView';
import { shutWords } from './keepBuildRules';
import { ART_STAND_IN, castleRank, castleTopRank, openPlots, siteStands, type PlotId as MapPlot } from './sim/keepMap';
import { FIXED_AT } from './keepMapRules';
import { looksLine, openLooks } from './castleLooksView';
import type { DressId } from './sim/castleLooks';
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
import { isPainted, buildingArt, gateArtUrl, isGateArt } from './castleArt';
import { heroName } from './sim/heroNames';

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
    // (KEPT-RELICS: the Armoury is the Reliquary now; its attack is kept)
    name: 'The Reliquary',
    relicName: 'Sunforge Aegis',
    edificeUrl: forgeUrl,
    icon: shieldUrl,
    glow: '#ff8533',
    statName: 'Hero Attack Power',
    perLevelShort: '+5% ATK / Lv',
    lore: 'The keep\'s relics behind dragonfire glass. Raises all hero attack power, and its keepers find more relic shards.',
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
    statName: 'Mana and spells',
    perLevelShort: 'Mana; new spells',
    lore: 'Converging astral rings that quicken the king\'s mana and teach the king new spells.',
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
    // (CHAPEL-CARD: the King page has been open from the start since KING-FIRST 4; the Chapel keeps its rooms, for the fallen)
    statName: 'Rooms for the fallen',
    perLevelShort: 'Opens rooms',
    lore: 'The consecrated cathedral of the Keep. Its rooms keep watch over your fallen: Vigil, then Last Rites.',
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
    name: 'Mentors’ Lodge',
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
  // (CASTLE-GATES: a new building wears its stand-in's picture until its own lands: the Sanctum the Library's, the Shrine the Chapel's, the
  // Hall of Heroes the Hall of Legends')
  // (ART-WIRE-7: the three have their own paintings now, `GATE_ART`)
  if (isGateArt(id)) return gateArtUrl(id as SiteId);
  const as = id === 'heroHall' ? 'hall' : (ART_STAND_IN[id as SiteId] ?? id);
  const match = CHAMBERS.find((c) => c.id === as);
  return match ? buildingArt(match.id, match.edificeUrl) : crownUrl;
}

export class CastleScene {
  readonly root = el('div', 'ctWrap crPage');
  private scroll = el('div', 'ctScroll crScroll');
  private stage = el('div', 'crStage');

  private mapPanel = el('section', 'crMapPanel');
  private nav = el('div', 'crNavigation');
  private yardSub = el('p', 'crSub');
  private rank = el('progress', 'crRank');
  private codexButton: HTMLButtonElement | null = null;
  /** CASTLE-SHOP: Hester's Stall, from the Castle page too (the tavern's way in stays). */
  private shopButton: HTMLButtonElement | null = null;
  /** KEEP-MAP: the castle from above, in place of the old throne hall (the owner's call, 2026-12-02). */
  readonly map: KeepMapView;

  // What the castle gives, on painted chips (shown on the Keep's card)
  private powerBanner = el('div', 'crBoons');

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
    /** KEEP-MAP 4: an open plot's "+" was tapped (the list of buildings for it); KEEP-MAP: a hero strolling the map was tapped. */
    private onPlot?: (plot: MapPlot) => void,
    private onHero?: (kind: string) => void,
    /** HERO-FIELD 2: the Hall of Heroes, standing beside the keep in every castle, was tapped: its page. */
    private onHall?: () => void,
    /** CASTLE-SHOP: the header's Shop was tapped: Hester's Stall. */
    private onShop?: () => void,
  ) {
    this.map = new KeepMapView({
      plot: (p) => { hideQuip(); this.onPlot?.(p); },
      shut: (p, x, y) => { play('ledger'); showQuip({ x, y }, shutWords(p), { hold: 3200 }); },
      site: (id) => this.onPick(id),
      keep: () => this.openKeepCard(),
      hall: () => { hideQuip(); this.onHall?.(); },
      sanctum: () => { hideQuip(); this.onSanctum?.(); },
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
    // (CASTLE-SHOP, the owner's ask: the shop on the Castle page, Hester's medal, wearing her coin while her stock is new or a trader visits)
    const shop = plateButton({ label: 'Shop', icon: 'hester', cls: 'crShop', onClick: () => this.onShop?.() });
    this.shopButton = shop;
    utilities.append(shop, codex, trophies);
    head.append(medal('tab-castle', 'crCrest'), words, utilities);
    this.nav.append(head);
    this.mapPanel.append(this.map.root);
    // (KEEP-MAP 4: the Castle and Buildings tabs are gone, the owner's call: the map is the whole page; its open plots' "+" build)
    this.powerBanner.setAttribute('aria-label', 'Castle bonuses, every run but the Daily');
    this.stage.append(this.nav, this.mapPanel);
    this.scroll.append(this.stage);
    this.root.append(this.scroll);
    // (the map fills the page and pans itself: the page never scrolls under it)
    this.root.classList.add('kmOn');
  }

  /** A building, as a tap on it on the map would open it (the tools' way in). */
  pick(id: SiteId): void {
    this.onPick(id);
  }

  /** CASTLE-SHOP: Hester's news on the Shop (the Heroes tab's mark): her coin while the day's stock is unseen or a trader visits, the
   *  trader's colour on it, and the words for a reader. */
  setShopNews(news: { fresh: boolean; visitor: 'caravan' | null }): void {
    const b = this.shopButton;
    if (!b) return;
    setBadge(b, news.fresh || news.visitor ? { kind: 'shop' } : null);
    b.classList.toggle('caravan', news.visitor === 'caravan');
    b.setAttribute('aria-label', `Shop: Hester’s Stall${news.visitor ? '; Rustam Saffar’s caravan is there' : news.fresh ? '; new stock' : ''}`);
  }

  setCodexWaiting(waiting: boolean): void {
    if (this.codexButton) setBadge(this.codexButton, waiting ? {kind:'new'} : null);
  }

  /** The map's box: the page's height under the header (the bottom tab bar is outside the page). */
  private sizeMap(): void {
    const h = this.scroll.clientHeight - this.nav.offsetHeight;
    if (h > 0) this.map.root.style.height = `${h}px`;
    this.map.fit();
  }

  /** CASTLE-GATES: the Summoning Sanctum's spot was tapped (set by the home screen). */
  onSanctum?: () => void;
  /** BUILDING-LOOKS: crowns were spent on a look: the page's purse is drawn again. */
  onSpend: (() => void) | null = null;

  /** CASTLE-GATES: the map glides to a gate's building (a "To the Castle" from a shut card): its fixed spot, its plot if it stands, else
   *  the first open plot it could go on. */
  focusGate(site: SiteId): void {
    if (site === 'sanctum' || site === 'heroHall') return this.map.glideToPoint(FIXED_AT[site].at);
    if (this.meta && siteStands(this.meta, site)) return this.map.focusSite(site);
    const free = this.meta ? openPlots(this.meta.keep ?? { plots: {} })[0] : undefined;
    if (free) this.map.glidePlotTo(free, this.map.root.clientHeight / 2);
  }

  /** FILM-WIRE-2: the map on the keep where its film ends. */
  lookAtKeep(): void {
    this.sizeMap();
    this.map.lookAtKeep();
  }

  /** Update the castle with the current meta (levels, crowns, works, unlocked heroes). */
  update(meta: Meta): void {
    this.meta = meta;
    this.root.dataset.ruler = settings().ruler;
    this.heroKinds = courtGuardKinds(meta.unlocked, settings().courtHeroes, strongest(meta, 4));
    this.map.court = this.heroKinds;

    // The castle's rank, under the page's title
    const totalLevels = castleRank(meta);
    const maxTotalLevels = castleTopRank();
    const sub = `Castle rank ${totalLevels} of ${maxTotalLevels}`;
    if (this.yardSub.textContent !== sub) this.yardSub.textContent = sub;

    this.rank.max = maxTotalLevels;
    this.rank.value = totalLevels;
    this.renderPowerBanner(meta);

    // Cheer a newly started build once, without rebuilding the ledger on each countdown tick.
    const works = meta.works ? `${meta.works.id}:${meta.works.level}` : '';
    if (this.worksSeenInit && works && works !== this.worksSeen) this.cheer(meta.works!.id);
    this.worksSeen = works;
    this.worksSeenInit = true;

    this.map.update(meta);
  }

  /** A build has started: a fanfare plays, and the map glides to where it rises (KEEP-MAP 4). */
  private cheer(id: SiteId): void {
    play('levelUp');
    this.map.glideTo(id);
  }

  private renderPowerBanner(meta: Meta): void {
    // (FIX-PAID: the figures from the rules the fights read, `keepPills`)
    const pills: { icon: PbIcon; label: string; val: string; active: boolean }[] = keepPills(meta.castle);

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
    this.sizeMap();
    this.map.start();
  }

  stop(): void {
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
    // (FIX-PAID: the Daily is fought with no castle, `dailyRun`; the card said "every run")
    const gives = menuSection(menu.body, 'Castle bonuses', 'every run but the Daily');
    gives.append(this.powerBanner);
    // (FIX-UI: why the rank can read 0 with buildings standing, in plain words)
    menuNote(menu.body, 'Castle rank counts the levels of the buildings on the plots. The Rookery and the Hall of Heroes add nothing to it.');
    const doors = menuSection(menu.body, 'The keep', undefined, 2);
    // (FIX-UI: these picks have no picture: `crKeepDoor` keeps them a plain row's height)
    const door = (b: HTMLElement): HTMLElement => (b.classList.add('crKeepDoor'), b);
    door(menuChoice(doors, { title: 'Change ruler', lines: [rulerOf(ruler).name], onPick: () => this.openRulerPicker() }));
    door(menuChoice(doors, { title: 'Your court', lines: [this.heroKinds.map((k) => UNITS[k]?.name ?? k).join(', ') || 'No heroes yet'], onPick: () => this.openCourtPicker() }));
    door(menuChoice(doors, { title: 'Trophies', lines: ['The bosses you have beaten'], onPick: () => { menu.close(); this.trophyModal.open(meta); } }));
    door(menuChoice(doors, { title: 'Codex', lines: ['Foes and heroes met'], onPick: () => { menu.close(); this.onCodex?.(); } }));
    // (BUILDING-LOOKS: the keep in any stage it has stood at)
    const looks = looksLine(meta, 'keep');
    if (looks) door(menuChoice(doors, { title: 'Looks', lines: [looks], onPick: () => { menu.close(); this.openLooks('keep'); } })).dataset.looks = 'keep';
    // (KEEP-MAP: the map follows the device's clock, dusk and night from 18:00 to 06:00, unless kept in daylight)
    const day = !!settings().keepDay;
    const light = door(menuChoice(doors, { title: 'Daylight', on: day, lines: [day ? 'Always day' : 'Follows the clock: dusk from 18:00'], onPick: () => { setSetting('keepDay', day ? undefined : true); this.openKeepCard(); } }));
    light.dataset.keepDay = day ? 'on' : 'off';
  }

  /** BUILDING-LOOKS: the drawer of a building's looks, or the keep's, over the map, which glides what is being dressed into sight above it. */
  openLooks(id: DressId): void {
    const meta = this.meta;
    if (!meta) return;
    this.courtMenu?.close();
    const menu = openLooks(meta, id, {
      onChange: () => {
        saveMeta(meta);
        this.update(meta);
        this.onSpend?.();
      },
      onClose: () => {
        if (this.courtMenu === menu) this.courtMenu = null;
      },
    });
    this.courtMenu = menu;
    requestAnimationFrame(() => {
      if (!menu.root.isConnected) return;
      const box = this.map.root.getBoundingClientRect();
      this.map.glideDress(id, Math.max(80, Math.min(window.innerHeight - menu.card.offsetHeight, box.bottom) - box.top));
    });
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
      menuNote(menu.body,'The rest of your heroes take turns on the streets. Send ravens from the Rookery to fill empty places.');
    } else {
      const grid = menuSection(menu.body,'Heroes at the keep',undefined,2);
      for (const kind of this.meta.unlocked.filter(k => !!UNITS[k])) {
        const button = menuChoice(grid,{title:heroName(kind),on:this.heroKinds[slot]===kind,lines:[this.heroKinds.includes(kind)?'In your court':'Available'],onPick:() => {
          setSetting('courtHeroes',changeCourtGuard(this.heroKinds,Math.min(slot,this.heroKinds.length),kind)); menu.close(); this.openCourtPicker();
        }});
        button.dataset.hero = kind;
        const image = el('img','crCourtPortrait'); image.src = `heroes/${kind}-portrait.webp`; image.alt = ''; image.loading = 'lazy'; button.prepend(image);
      }
      if (!this.meta.unlocked.length) menuNote(menu.body,'Send your first raven: the hero who answers is welcomed to court.');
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
