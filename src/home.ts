// The home screen (#home), King God Castle style: a top bar (crowns, best stage), five pages behind a bottom tab
// bar (Recruit, Heroes, Battle in the middle, Castle, Spells) that slide as you switch, and the Battle page as the hub
// with a lively scene, the stage banner, one big Battle button and the daily card. The pages re-house the
// older screens (gacha, modes, achievements, settings, castle upgrades); it only reads and changes the Meta through the
// sim's own functions.

import { livesLine } from './livesKeptRules';
import { answersSure, tapAt } from './sureRules';
import { goingLine, plateLine, ROAD_NAME } from './roadRules';
import { LONG_ROAD, roadOpen } from './sim/road';
import signpostUrl from './art/castle/signpost.png';
import { roadPicture } from './roadMapRules';
import { sweepUrl } from './sweepIconRules';
import { pointsFree } from './sim/kingTree';
import { drawKingBadge } from './kingBadge';
import { offerPageTutorials } from './tutorialView';
import { campCall } from './campCallRules';
import { campWarning, firstWinLine } from './campAdviceRules';
import { firstWinStep } from './sim/firstWin';
import { gateHeld, sanctumFirst } from './sim/firstSummon';
import { nextFight, openFights, pointedArmy } from './nextFightRules';
import { castleShopMark, heroesTabMark } from './heroesTabMark';
import { glyphWord, medal, pbUrl } from './paintedButton';
import { menuChoice, menuFoot, menuNote, menuSection, menuWell, ornateMenu, type OrnateMenu } from './ornateMenu';
import { placeSite, plotOf, settleKeep, siteStands, type PlotId as MapPlot } from './sim/keepMap';
import { isGateArt } from './castleArt';
import { buildRows, buildVerb, greyed, listPerPage, pageRows, pagesOf, plotWords } from './keepBuildRules';
import { dailyNote, siteBenefit } from './castleTab';
import { settleClockBack } from './sim/clockBack';
import { BUILDING_IDS, BUILDINGS, ROOM_BUILDINGS, buildMs, nextCost, startBuild, canBuildChapel, CHAPEL_COST, CHAPEL_MS, chapelBuilt, clockText, isRoomBuilding, maxLevel, settleWorks, siteLevel, siteName, siteNextCost, siteTop, startChapel, startSite, worksLeft, type BuildSite, type SiteId } from './sim/castle';
import { roomOpen, roomsOf } from './sim/rooms';
import { chipNumber } from './topbarRules';
import { ravensHelp } from './sim/unlock';
import { SPAR, settleSparring, startSparring } from './sim/bonds';
import { CALLINGS, PERKS, recall } from './sim/legacy';
import { roomsStrip } from './castle';
import { looksLine } from './castleLooksView';
import { CastleScene, lookPicture } from './castle';
import { BLURB, effectText } from './render/castleSpots';
import { saveMeta, stonesOf, type Meta, type Pull } from './sim/meta';
import { openHall } from './hallView';
import { openStall } from './stallView';
import { drawStaminaChip, wireStaminaChip } from './staminaView';
import { lookStarter, openTreasury, shopOn, starterOnOffer, startPurchases } from './iapView';
import { closeFinished } from './screens';
import { dailyBossName } from './sim/daily';
import { dailyTheme } from './sim/dailyThemes';
import { dailyLine, dailyStatus } from './sim/modes';

import { ARMIES, armyById, armyCleared, armyIsNew, armyStars, armyUnlocked, bossOf, clearedCount, markSeen } from './sim/armies';
import { claimAchievement, shownAchievements, unclaimed } from './sim/achievements';
import { play } from './render/sound';
import type { HomeSpot } from './render/audioRules';
import { UNITS } from './sim/units';
import { levelOfKind } from './sim/levels';
import { drawArmies } from './armiesView';
import { dropWarTable, warmWarTable } from './warTableView';
import { drawChestStash } from './chestStash';
import { drawAchievements } from './achievementsView';
import { drawCodex, stopCodex } from './codexView';
import { claimCodex, codexWaiting, gotOf, totalOf } from './sim/codex';
import { todayKey } from './modes';
import { openSettings, settings } from './settings';
import { homeMotion, type Motion } from './homeMotionRules';
import { chapelOpen, chapelWaits, MODE_NEED, progressLine } from './sim/modeUnlock';
import { tips } from './tips';
import { ICONS, icon } from './menuArt';
import { drawHeroSheet, strongest } from './menuHeroes';
import { HeroField } from './heroField';
import { hesterNews } from './render/tavernSpots';
import { upgradeReady } from './sim/upgradesReady';
import { openRankUp } from './rankUpView';
import { tellAwakened } from './awakenView';
import { SummoningHall } from './hall';
import { revealUnseen } from './summonTarot';
import { Library } from './library';
import { CampScene } from './camp';
import { readyKinds } from './sim/rankUp';
import type { ComebackGo } from './sim/comeback';
import { announceArmy, armyBanner, armyIsNext } from './armyShown';
import { starsOf } from './sim/questStars';
import { handIn, refreshOffers, questsWaiting, trackedQuest, progressOf, isDone } from './sim/quests';
import { openQuestComplete } from './questComplete';
import { kingTaleFirst } from './storyFilm';
import { questCompleteView, snapOf } from './questCompleteRules';
import { questById } from './sim/questData';
import { drawQuestLog, type LogTab } from './questLog';
import { openQuestBoard } from './questBoard';
import { restockBoard } from './sim/questBoard';
import type { Destination } from './sim/questGoto';
import { beginChain, bindChain, chainState, currentPart, offeredChain, partText, readyToBind, summonerWaiting } from './sim/eidolonChains';
import { hornHeld } from './sim/warHorn';
import { revealCard } from './sim/sceneReveal';
import { showEndCard } from './revealCard';
import { chainById, type ChainDef } from './sim/eidolonChainData';
import { openPactGallery } from './eidolonChainView';
import { playBinding } from './eidolonBinding';
import { bindingCard, CHAIN_FILMS, prologueCard } from './eidolonCineRules';
import { showChainCard } from './eidolonCineCards';
import { foundCards, topCard } from './duchessCards';
import { showBow } from './duchessMoment';
import { filmOf } from './eidolonFilmRules';
import { playFilm } from './eidolonFilm';
import { SEVENTH } from './sim/seventh';
import type { Scene } from './sim/sceneKit';
import { closeGiverCard, openGiverCard } from './questCard';
import { showWhenPainted } from './paintReady';
import { warmPortraits } from './render/sheets';
import { councilLine, councilPlate, openKneelCard, openNemesisBoard, openPlotCard } from './nemesisView';
import { freshPlot } from './sim/politics';
import { councilTurn } from './sim/council';
import { musterOpen, warchiefOf } from './sim/muster';
import { NEMESIS } from './sim/nemesis';
import { iconEl, iconText } from './sweepIcons';
import { openReliquary, revealRelics } from './reliquaryView';
import { openAltar } from './relicAltar';
import { openFirstRelic, openOpenedCard, openSettledCard, openShutCard } from './gateCard';
import { campGate, castleUp, featureOpen, gateOf, gateOffered, gateOfSite, siteOffer, type GateFeature } from './sim/castleGates';
import { payOwed } from './sim/keptCollection';
import { KEPT_RELICS } from './sim/keptRelics';
import { count } from './sim/numWords';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

const reducedMotion = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export interface HomeHooks {
  /** DEPTH-BUILD: the home screen has opened (the camp or the castle): a bond scene now due plays then. */
  onOpened?: () => void;
  /** Whether a run is saved and not over. */
  hasRun(): boolean;
  /** The saved run's stage and gold, if there is one going: with the army it fights (none for a daily or older run) and a line naming it. */
  runInfo?(): { stage: number; gold: number; army?: string; label: string; lives?: number; lost?: boolean } | null;
  onContinue(): void;
  /** Start an army from wave 1 (the page picks the party first). */
  onArmy(id: string, tier: number, auto?: number): void;
  /** Opens the party screen to change the party (the Battle page's Party button). */
  onParty(): void;
  /** Opens the collection screen (the heroes, their ranks and the odds). */
  onRecruit(): void;
  /** Does a pull of `count`, calling `play` with the heroes it gave so the hall can show them, then opens the card reveal. */
  onSummon?(count: 1 | 10, play: (got: Pull[], skip?: boolean) => Promise<void>): void;
  onDaily(): void;
  /** LONG-ROAD: opens the Long Road's page (its signpost on the Overlook). */
  onRoad?(): void;
  /** LONG-ROAD: the road stage a run saved on the road stands on, or null. */
  roadSaved?(): number | null;
  /** The home screen's tab, or the armies, changed (or it was left): the ambience follows (`spot`). */
  onScene?(): void;
  /** Play a cinematic again (the codex's Scenes list). */
  onWatchScene?(id: string): void;
  /** A build was raised (the page puts up its popup): the building, or `chapel`. */
  onBuilt?(site: BuildSite): void;
  /** Begin or carry on a quest battle (batch 2 of the quests: the log's Fight, a giver's card, the Done tab's Replay). */
  onQuestBattle?(battle: string, auto?: number): void;
  /** The quest battle saved part-way, if one is (its Fight reads Continue). */
  questSaved?(): string | null;
  /** LIVES-KEPT: the lives left in the quest battle, or the Muster, saved part-way (null: none saved, or it has none). */
  slotLives?(kind: 'quest' | 'muster'): number | null;
  /** The Nemesis War: call the Warchief's Muster, or carry on the one saved (the board's gilded button). */
  onMuster?(): void;
  /** A Muster is saved part-way. */
  musterSaved?(): boolean;
  /** EIDOLON-CHAINS: play a chain's story (its giver's prologue) over the home screen; resolves when it ends. */
  onStory?(scene: Scene): Promise<unknown>;
}

type Tab = 'recruit' | 'heroes' | 'battle' | 'castle' | 'spells';
const TABS: { id: Tab; label: string }[] = [
  { id: 'recruit', label: 'Rookery' },
  { id: 'heroes', label: 'Heroes' },
  { id: 'battle', label: 'Battle' },
  { id: 'castle', label: 'Castle' },
  { id: 'spells', label: 'Spells' },
];
const SEEN = 'lotf-achievements-seen';
/** CASTLE-GATES: each gate building's card's way to its page. */
const GATE_OPEN: Readonly<Record<GateFeature, string>> = { summoning: 'Open the Rookery', heroes: 'Open the Hall', spells: 'Open the king’s spells', relics: 'Open the Reliquary', eidolons: 'Open the Pact Gallery' };
/** CASTLE-GATES: the tabs a building opens. */
const TAB_GATE: Partial<Record<Tab, GateFeature>> = { recruit: 'summoning', heroes: 'heroes', spells: 'spells' };

/** The page's storage, or null where it is blocked. */
const storage = (): Storage | null => {
  try {
    return localStorage;
  } catch {
    return null;
  }
};

const seenCount = (): number => {
  try {
    return Number(localStorage.getItem(SEEN)) || 0;
  } catch {
    return 0;
  }
};

/** Put `next` in place of `old` (or at the end of `host`), unless the two read the same: then the old one, its pictures already
 *  painted, stays. A rebuilt piece is only ever the same markup with the same handlers' targets, so keeping the old is safe. */
function swapIn(host: HTMLElement, old: Element | null, next: HTMLElement): void {
  if (old && old.outerHTML === next.outerHTML) return;
  if (old) old.replaceWith(next);
  else host.append(next);
}

export class Home {
  private tab: Tab = 'battle';
  private note = '';
  private pages = new Map<Tab, HTMLElement>();
  private tabBtns = new Map<Tab, HTMLButtonElement>();
  private camp: CampScene;
  private stopSheet: (() => void) | null = null;
  private tavern: HeroField;
  private castle: CastleScene;
  private hall: SummoningHall;
  private library = new Library(() => this.show('castle'));
  private castleBar = el('div', 'ctBar');
  private castleShut = el('div', 'ctShut');
  private cardOpen = false;
  // (MENU-GLITCH: the pages ride one strip; `shown` is the page the strip rests on, `slide` the move under way)
  private track = el('div', 'hmTrack');
  private shown: Tab = 'battle';
  private slide: { to: Tab; from: Tab; anim: Animation | null } | null = null;
  private slideToken = 0;
  private snapNext = true;
  private primed = false;

  constructor(
    private meta: Meta,
    private hooks: HomeHooks,
  ) {
    // (the Battle page is the war camp: tapping a hero opens their sheet, the war table opens the party)
    this.camp = new CampScene((kind) => this.openSheet(kind), () => this.go(this.hooks.onParty));
    // (HERO-FIELD: the Heroes tab is the Hero Field, every hero on a spirit plain. HERO-FIELD 2: its row of buttons is gone (the owner,
    //  "they're not needed now"); a hero, its gold chevron and the blobs of the heroes still to unlock are its taps)
    this.tavern = new HeroField({
      onPick: (kind) => this.openSheet(kind),
      // (TAVERN-RANKUP: a hero's gold chevron straight to their Rank up card; TALENT-ARROWS: a chevron that marks only talent points
      //  opens that hero's talent tree)
      onRise: (kind) =>
        !upgradeReady(this.meta, kind) ? this.openSheet(kind, 'talents') : openRankUp(this.meta, kind, (t) => {
          if (t.what === 'awaken') tellAwakened(kind, t.n);
          this.refresh();
        }),
      onRecruit: () => this.show('recruit'),
    });
    // (the tavern leads to the Heroes tab, the chapel to the Spells tab and the signpost to the battle screen; the six upgrades open their cards)
    this.hall = new SummoningHall({
      onSummon: (n) => this.summon(n),
      // (LOOSE-ENDS: the Shop button is a plain link to Hester's Stall, the same page the Castle's Shop opens, on the same first tab)
      onShop: () => this.openShop(),
      onCollection: () => {
        this.hall.stop();
        this.hooks.onRecruit();
      },
      // (EIDOLON-CHAINS: the Summoner's plaque and the Pact Gallery)
      onChain: () => void this.summonerTap(),
      onGallery: () => this.openGallery(),
    });
    this.castle = new CastleScene(
      (id) =>
        id === 'tavern'
          ? this.show('heroes')
          : id === 'chapel'
            ? chapelBuilt(this.meta)
              ? this.openBuilding('chapel')
              : this.openChapel()
            : id === 'armies'
              ? this.show('battle')
              : this.openBuilding(id),
      (id) => {
        // (the Chapel waits for its own stars, `chapelOpen`)
        if (id === 'chapel' && !chapelOpen(this.meta)) return false;
        const ok = startSite(this.meta, id, Date.now());
        if (!ok) return false;
        saveMeta(this.meta);
        this.refresh();
        return true;
      },
      () => this.openCodex(),
      () => this.refresh(),
      // (KEEP-MAP 4: an open plot's "+", the buildings that can go on it; KEEP-MAP: a hero strolling the map)
      (plot) => this.openBuildList(plot),
      (kind) => this.openSheet(kind),
      // (HERO-FIELD 2: the Hall of Heroes stands beside the keep; a tap opens its page. CASTLE-GATES: or its build, while it is unbuilt)
      () => this.tapFixed('heroHall'),
      // (CASTLE-SHOP: the Castle page's Shop: Hester's Stall on its first tab)
      () => this.openShop(),
    );
    // (CASTLE-GATES: the Summoning Sanctum, the Hall's twin west of the keep)
    this.castle.onSanctum = () => this.tapFixed('sanctum');
    this.castle.onSpend = () => this.refresh();
    const pages = $('hmPages');
    const bar = $('hmTabs');
    pages.append(this.track);
    for (const t of TABS) {
      const page = el('section', `hmPage hm-${t.id}${t.id === this.shown ? ' on' : ''}`);
      this.track.append(page);
      this.pages.set(t.id, page);
      const b = el('button', `hmTab${t.id === 'battle' ? ' hero' : ''}`);
      // (PAINTED-BUTTONS: the tab's painted medallion, and its lit one for while the tab is chosen)
      b.append(medal(`tab-${t.id}`), medal(`tab-${t.id}-lit`, 'pbIco lit'), el('span', '', t.label), el('i', 'badge'));
      // (QUESTS: the gold "!" while a quest waits to be taken or handed in; HERO-FIELD: on the Battle tab, the way to the war table's notes)
      if (t.id === 'battle') b.append(el('i', 'qbadge', '!'));
      // (CLIFF-ROAM: Hester's coin on the Heroes tab, the way to the tavern, while her stock is new or a trader visits)
      // (LOOSE-ENDS: Hester's coin is the Castle tab's, where her stall is, `castleShopMark`)
      if (t.id === 'castle') b.append(el('i', 'sbadge'));
      b.addEventListener('click', () => this.show(t.id));
      bar.append(b);
      this.tabBtns.set(t.id, b);
    }
    // (the recruit page is the summoning hall and the spells page the library: each draws once and keeps its place)
    this.pages.get('recruit')!.append(this.hall.root);
    this.pages.get('spells')!.append(this.library.root);
    // (the heroes page is the tavern: it draws once and keeps its place while you switch tabs)
    this.pages.get('heroes')!.append(this.tavern.root);
    // (the castle page is the courtyard, with its shortcut buttons on top)
    this.pages.get('castle')!.append(this.castleBar, this.castle.root, this.castleShut);
    // (the battle page keeps the camp behind its own content)
    this.pages.get('battle')!.append(this.camp.root);
    $('hmTrophy').addEventListener('click', () => this.openAchievements());
    $('hmGear').addEventListener('click', () => openSettings());
    // (STAMINA: its count beside the crowns and ravens; a tap opens its card)
    wireStaminaChip($('hmStamina'), this.meta, () => this.refresh());
    // (KING-FIRST 8: the king's badge opens the King page)
    $('hmKing').addEventListener('click', () => this.show('spells'));
    // (IAP: the Shop's coin medallion, only in a build that sells (the Play app, or the web build with ?shop=fake under the tools' automation); the store's record is read
    //  once at start, so a purchase the app closed before granting arrives)
    if (shopOn()) {
      const shop = $('hmShop');
      shop.hidden = false;
      $('hmTop').classList.add('withShop');
      shop.replaceChildren(icon(sweepUrl('coin-purse'), 'hmShopIco'));
      shop.addEventListener('click', () => openTreasury(this.meta, () => this.refresh()));
      void startPurchases(this.meta, () => this.refresh());
    }
    $('hmSubBack').addEventListener('click', () => this.closeSub());
    glyphWord($('hmSubBack'));
    $('hmSheet').addEventListener('click', (e) => e.target === $('hmSheet') && this.closeSheet());
    // (RELEASE-AUDIT: Settings, or the achievements, codex or armies page, put up or taken down: the scene under it stops or moves again)
    const watchCover = new MutationObserver(() => this.isOpen && this.syncMotion());
    for (const id of ['settings', 'hmSub']) watchCover.observe($(id), { attributes: true, attributeFilter: ['hidden'] });
    // (the builders' clock: once a second while something is going up, the countdowns tick and a finished build is raised)
    // (STAMINA: and the count in the top bar, as one comes back)
    setInterval(() => {
      this.tickWorks();
      if (this.isOpen && !document.hidden) drawStaminaChip($('hmStamina'), this.meta);
    }, 1000);
  }

  /** The builders' second: raise what is done (saved, with its build in the courtyard), else tick the countdowns on the page. */
  private tickWorks(): void {
    const m = this.meta;
    // (FIX-LATE-GAME: the day has turned with the page open: what it shows of the day is drawn again, the Daily's mark, the board's
    // papers, the stall's news; not under an open card, which the next second sees to)
    if (this.isOpen && !this.cardOpen && this.dayShown && this.dayShown !== todayKey()) this.refresh();
    if (!m.works) return;
    // (FIX-LATE-GAME: the clock set back never holds the builders longer than the build's own length)
    if (settleClockBack(m, Date.now())) saveMeta(m);
    const raised = settleWorks(m, Date.now());
    if (raised) {
      saveMeta(m);
      this.hooks.onBuilt?.(raised);
      this.refresh();
      // (an open card redraws with the new level)
      if (this.cardOpen && this.cardFor) this.cardFor === 'chapel' && !chapelBuilt(this.meta) ? this.openChapel() : this.openBuilding(this.cardFor);
      return;
    }
    const left = clockText(worksLeft(m, Date.now()));
    for (const e of document.querySelectorAll<HTMLElement>('.worksLeft')) e.textContent = left;
    if (this.isOpen && this.tab === 'castle') this.castle.update(m);
  }

  /** What the builders are up to, for a card's button: busy here (with the time left), busy elsewhere, or free. */
  private worksOn(site: BuildSite): 'here' | 'elsewhere' | null {
    const w = this.meta.works;
    return !w ? null : w.id === site ? 'here' : 'elsewhere';
  }
  private cardFor: BuildSite | null = null;

  /** Open the home screen; `note` is a line shown on the Battle page (the last run's end). */
  open(note = this.note): void {
    this.note = note;
    // (CLOSE-SCREENS: back to a place: any flow screen still open (a result card, a recap, a summary) is closed, not left under it)
    closeFinished();
    // (coming back to the home screen it is simply there, on the Battle page: nothing slides)
    if ($('home').hidden) this.snapNext = true;
    $('home').hidden = false;
    this.handToken++;
    $('home').classList.remove('handoff', 'handoffQuiet');
    this.closeSub();
    this.closeSheet();
    this.show('battle');
    this.primeScenes();
    // (FIX-SPEED 3: the War Room's table laid while the camp is up, afresh after each run, once the camp itself has settled)
    setTimeout(() => !$('home').hidden && warmWarTable(this.meta), 1500);
    // (CASTLE-GATES: an old save's buildings raised for what it used, told once)
    const raised = this.meta.gatesNote;
    if (raised?.length) {
      delete this.meta.gatesNote;
      saveMeta(this.meta);
      openSettledCard(raised, () => (this.show('castle'), this.castle.focusGate(gateOf(raised[0]).site)));
    }
    tips.offer('home', $('hmBattle'));
    // (a run has just ended: the crowns are there to spend)
    if (note) tips.offer('crowns', $('hmTabs'));
    // (the Nemesis War: the Dark Council takes its turn on the day's first visit, phase 2)
    if (this.meta.war && councilTurn(this.meta, 'visit', todayKey())) saveMeta(this.meta);
    // (a hero who joined and has not had its first-time reveal, one earned in play or one whose reveal was missed, has it now)
    // (NEMESIS-DEPTH, idea 7: then a plot hatched on the Council since, once, on the camp's own card)
    void revealUnseen(this.meta).then(() => {
      this.refresh();
      this.offerPlot();
    });
    this.hooks.onOpened?.();
  }

  /** NEMESIS-DEPTH, idea 7: "The Council stirs": a plot the camp has not shown yet, with the player's hand in it; idea 6: before it, one
   *  kneeling, whose fate waits on the player. */
  private offerPlot(): void {
    const m = this.meta;
    // (OWNER-LIST B: the War off, `NEMESIS`: no kneeling or plot is shown; a save's own wait for the War's return)
    if (!NEMESIS.on) return;
    if (!$('home') || $('home').hidden || document.querySelector('.omCard:not([hidden]), #nemesisBoard')) return;
    // (idea 6: one kneeling comes first)
    if (m.war?.kneel) return openKneelCard(m, () => saveMeta(m));
    const fresh = freshPlot(m.war);
    if (!fresh) return;
    saveMeta(m);
    openPlotCard(m, fresh.i, () => saveMeta(m));
  }

  /** The Dark Council's board (the Nemesis War): its Hunt opens an army, its Muster calls the page's. */
  openCouncil(tab?: 'council' | 'news' | 'fallen' | 'spoils'): void {
    if (!NEMESIS.on) return;
    const m = this.meta;
    openNemesisBoard(m, { hunt: (army) => this.openArmies(army), ...(this.hooks.onMuster ? { muster: () => this.go(this.hooks.onMuster!) } : {}), musterSaved: !!this.hooks.musterSaved?.(), musterLives: this.hooks.slotLives?.('muster') ?? null, day: todayKey(), save: () => (saveMeta(m), this.refresh()) }, tab);
    // (PAUSE-TIPS: the Council's own explanations, the first time it is opened with them due)
    offerPageTutorials('council');
  }

  get isOpen(): boolean {
    return !$('home').hidden;
  }

  /** The tab the home screen is on (PHONE-BACK: Back from another tab goes to Battle). */
  get currentTab(): Tab {
    return this.tab;
  }

  /** Where on the home screen the player is, for the ambience: the armies if that screen is up, else the tab; null off the home screen. */
  get spot(): HomeSpot | null {
    if (!this.isOpen) return null;
    return !$('hmSub').hidden && $('hmSub').classList.contains('armies') ? 'armies' : this.tab;
  }

  /** The gacha saves the pull, the hall stops drawing, then the cards open (a hero who joins has its unlock scene there, its
   *  first-time reveal in `summonTarot.ts`, whatever the hall's state; the hall's altar show no longer plays for it). */
  summon(n: 1 | 10): void {
    if (this.hooks.onSummon) this.hooks.onSummon(n, () => {
      this.hall.stop();
      return Promise.resolve();
    });
    else this.hooks.onRecruit();
  }

  /** Leave the home screen for what `then` puts up, from a card the page laid over it (LAST-WAVE RETRY). */
  leave(then: () => void): void {
    this.go(then);
  }

  private go(then: () => void): void {
    closeGiverCard();
    $('home').hidden = true;
    // (MENU-GLITCH: the home screen is closed, but stays drawn, still and untouchable, under the screen `then` puts up, until that
    //  screen is gone again or covers it: see `handOff`)
    $('home').classList.add('handoff');
    this.camp.stop();
    this.tavern.stop();
    this.castle.stop();
    this.hall.stop();
    this.library.stop();
    // (FIX-SPEED: the War Room's laid table is kept only while the home screen is open)
    dropWarTable();
    this.note = '';
    this.hooks.onScene?.();
    then();
    this.handOff();
  }

  /** MENU-GLITCH: a screen opened from the home screen and laid over it (the party, the daily's card) fades
   *  in. With the home screen gone at once, the fade showed the last fight's board behind it (stale and out of place);
   *  now the home screen stays drawn under it, so the new screen fades in over where the player was, and goes (in the same frame)
   *  once nothing covers it any more: a fight's board shows, or the home screen opens again. A screen that is the board itself
   *  (the deploy) covers nothing, so the home screen goes at once, as before. */
  private handToken = 0;
  private handOff(): void {
    const home = $('home');
    const token = ++this.handToken;
    const drop = (): void => {
      watch.disconnect();
      if (token === this.handToken) home.classList.remove('handoff', 'handoffQuiet');
    };
    const watch = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (token !== this.handToken || !home.hidden || !this.coveredHome()) drop();
      });
    });
    let queued = false;
    if (!home.hidden || !this.coveredHome()) return drop();
    // (from here it takes no taps: they belong to the screen over it)
    home.classList.add('handoffQuiet');
    watch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
  }

  /** Whether a screen is laid over the home screen at the middle of the view (one of the page's own layers above it). */
  private coveredHome(): boolean {
    const home = $('home');
    let e = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    while (e && e.parentElement && e.parentElement !== document.body) e = e.parentElement;
    if (!e || e === home || e === document.body || e === document.documentElement) return false;
    const z = Number.parseInt(getComputedStyle(e).zIndex, 10) || 0;
    const zHome = Number.parseInt(getComputedStyle(home).zIndex, 10) || 0;
    return z > zHome || (z === zHome && !!(home.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING));
  }

  /** FIRST-STEPS: what the coach marks need of the home screen (`firstSteps.ts`): the tab, a run waiting, achievements to claim, stones
   *  held, the Castle open; and whether a sub-page or sheet is over it. */
  coachInfo(): { tab: string; runOn: boolean; claimable: number; stones: number; castleOpen: boolean; gateCall?: GateFeature; sanctumFirst: boolean; dailyNext: boolean; covered: boolean } {
    const m = this.meta;
    return {
      tab: this.tab,
      runOn: this.hooks.hasRun(),
      claimable: unclaimed(m).length,
      stones: stonesOf(m),
      castleOpen: castleUp(m),
      // (FIRST-HOUR-3: the building the camp's call points to, while it shows)
      gateCall: this.tab === 'battle' ? campGate(m)?.feature : undefined,
      // (FIRST-HOUR-3: a gate's call holding the camp keeps the battle's and the Daily's coach back too)
      sanctumFirst: sanctumFirst(m) || gateHeld(m),
      dailyNext: firstWinStep(m, todayKey()) === 'daily',
      covered: !$('hmSub').hidden || !$('hmSheet').hidden || !!this.castleMenu || !!this.logMenu,
    };
  }

  /** FILM-WIRE-2: a keep's film is over: the Castle's map, on the keep where the film ends (the building's card follows over it). */
  keepFilmEnd(): void {
    if (!this.isOpen) return;
    if (this.tab !== 'castle') this.show('castle');
    this.castle.lookAtKeep();
  }

  show(tab: Tab): void {
    // (CASTLE-GATES: a tab whose building does not stand yet opens its shut card, never a dead end)
    const gate = TAB_GATE[tab];
    if (gate && !featureOpen(this.meta, gate)) return this.shutCard(gate);
    if (!$('hmSheet').hidden || this.castleMenu || this.logMenu) this.closeSheet();
    this.tab = tab;
    // (the tab bar stays under the armies: a tap on it leaves them)
    if ($('hmSub').classList.contains('armies')) this.closeSub();
    // (the Heroes tab opens the tavern itself: its All heroes button opens the list; QUESTS)
    closeGiverCard();
    this.refresh();
    // (PAUSE-TIPS: the tavern's and the Recruit tab's own explanations, the first time each is opened)
    if (tab === 'heroes') offerPageTutorials('tavern');
    else if (tab === 'recruit') offerPageTutorials('recruit');
    // (HERO-FIELD 2: the Hall of Heroes' explanation, where it now stands)
    else if (tab === 'castle') offerPageTutorials('castle');
    // (FIRST-HOUR-2: the Pause and the Daily, told at the camp rather than over a fight)
    // (FIRST-HOUR-3: not while a new save's camp waits for the Sanctum and the first summon)
    else if (tab === 'battle' && !sanctumFirst(this.meta) && !gateHeld(this.meta)) offerPageTutorials('camp');
  }

  /** A quest giver's card (Gwen's from the Hero Field; any giver's from a quest's note on the war table, on that note's own quest). */
  openGiver(key: string, quest?: string): void {
    openGiverCard(this.meta, key, { changed: () => this.questsChanged(), closed: () => this.revealJoined(), openBoard: () => this.openQuests('board'), openLog: () => this.openQuests('board'), openPaper: (id) => this.openQuests('board', id), fight: (id) => this.questBattle(id) }, quest);
  }

  /** The quests' state changed (taken, handed in, pinned): save, and redraw the home screen. */
  private questsChanged(): void {
    saveMeta(this.meta);
    this.refresh();
    // (HERO-FIELD: the war table's notes, if it is up, show the quest taken or handed in)
    (document.querySelector('.wtRoot') as (HTMLElement & { table?: { update(m: Meta): void } }) | null)?.table?.update(this.meta);
  }

  /** QUEST-COMPLETE 2 (the director's call): hand a done quest in here and now and show its Quest complete card, with no trip to the log:
   *  a quest battle just won. A hero it brings has its reveal as the card closes; the card's primary button opens the board. False (and
   *  nothing changes) when the quest is not in the log or not done. No quest's hand-in asks the player for a choice today; one that did
   *  would keep the log's step. */
  completeQuest(id: string): boolean {
    const m = this.meta;
    const q = questById(id);
    const snap = snapOf(m, id, todayKey());
    if (!q || !snap || !handIn(m, id, todayKey(), Date.now())) return false;
    saveMeta(m);
    this.refresh();
    // (SHADOW-PLAY: a king it has just won has their tale told first)
    kingTaleFirst(m, snap, () => saveMeta(m), () => void openQuestComplete(questCompleteView(snap), { quest: q, onClose: () => this.revealJoined() }));
    return true;
  }

  /** SECRET-HEROES: a hero quest handed in has brought its hero: its first reveal plays now (after the giver's last words). */
  private revealJoined(): void {
    void revealUnseen(this.meta).then(() => this.refresh());
  }

  /** The quest log up now, if any (FIRST-FIVE: a standard ornate menu, the sheet kind, over the home screen). */
  private logMenu: OrnateMenu | null = null;

  /** The quest board (QUEST-BOARD: `questBoard.ts`), or the ledger on one of its tabs (the quests done, the Eidolons' chains): each the
   *  standard ornate sheet over the home screen. `focus`: the board opens on that quest's paper. */
  openQuests(tab: LogTab | 'board' = 'board', focus?: string): void {
    if (tab === 'board') return this.openBoardPage(focus);
    closeGiverCard();
    this.closeSheet();
    this.tavern.stop();
    this.tavern.paintOnce();
    this.camp.stop();
    const menu: OrnateMenu = ornateMenu({
      id: 'questLog',
      kind: 'sheet',
      eyebrow: 'The quest board',
      title: 'Ledger',
      label: 'The quest ledger',
      asked: true,
      onClose: () => {
        if (this.logMenu !== menu) return;
        this.logMenu = null;
        if (this.isOpen && this.tab === 'heroes') this.tavern.start();
        if (this.isOpen && this.tab === 'battle') this.camp.start();
      },
    });
    this.logMenu = menu;
    menuFoot(menu, { back: { word: 'back' } });
    const draw = (t: LogTab) =>
      drawQuestLog(
        menu.body,
        this.meta,
        t,
        {
          changed: (hold) => {
            saveMeta(this.meta);
            this.refresh();
            // (SECRET-HEROES: a hero quest handed in from the log brings its hero in: its reveal plays over the log; QUEST-COMPLETE: once
            // the Quest complete card has closed, not under it)
            if (!hold) this.revealJoined();
          },
          board: () => {
            menu.close();
            this.openQuests('board');
          },
          close: () => menu.close(),
          fight: (id, auto) => this.questBattle(id, auto),
          saved: () => this.hooks.questSaved?.() ?? null,
          savedLives: () => this.hooks.slotLives?.('quest') ?? null,
          summoner: () => this.show('recruit'),
          goTo: (dest) => this.questGoto(dest),
          story: (id) => {
            const c = chainById(id);
            if (c) void this.chainStory(c);
          },
        },
        true,
      );
    draw(tab);
  }

  /** The quest board (QUEST-BOARD): the papers pinned up, read, claimed and torn down. */
  private openBoardPage(focus?: string): void {
    closeGiverCard();
    this.closeSheet();
    this.tavern.stop();
    this.tavern.paintOnce();
    this.camp.stop();
    const menu = openQuestBoard(
      this.meta,
      {
        changed: (hold) => {
          saveMeta(this.meta);
          this.refresh();
          (document.querySelector('.wtRoot') as (HTMLElement & { table?: { update(m: Meta): void } }) | null)?.table?.update(this.meta);
          if (!hold) this.revealJoined();
        },
        revealed: () => this.revealJoined(),
        fight: (id) => this.questBattle(id),
        saved: () => this.hooks.questSaved?.() ?? null,
        savedLives: () => this.hooks.slotLives?.('quest') ?? null,
        goTo: (dest) => this.questGoto(dest),
        ledger: () => this.openQuests('done'),
        closed: () => {
          if (this.logMenu !== menu) return;
          this.logMenu = null;
          if (this.isOpen && this.tab === 'heroes') this.tavern.start();
          if (this.isOpen && this.tab === 'battle') this.camp.start();
        },
      },
      focus,
    );
    this.logMenu = menu;
    // (TUTORIAL-REFRESH: the board's own explanation, the first time it opens)
    offerPageTutorials('quests');
  }

  /** EIDOLON-CHAINS: the Summoner's plaque in the Sanctum. A chain on offer: its prologue plays and the chain begins (the log's Eidolons
   *  tab opens on it). A chain ready: the binding plays, the Eidolon is bound and chosen, and the Pact Gallery opens on it. A chain going:
   *  the log's Eidolons tab. */
  private busyChain = false;
  private async summonerTap(): Promise<void> {
    if (this.busyChain) return;
    const m = this.meta;
    const offer = offeredChain(m);
    const ready = readyToBind(m);
    this.busyChain = true;
    try {
      if (offer) {
        this.hall.stop();
        await this.chainStory(offer);
        if (beginChain(m, offer.id)) saveMeta(m);
        this.refresh();
        this.openQuests('eidolons');
      } else if (ready) await this.bind(ready);
      else this.openQuests('eidolons');
    } finally {
      this.busyChain = false;
    }
  }

  /** EIDOLON-CINE-OFF: a chain's prologue: its card (the giver, the Eidolon, the pieces), or its film while the chains' films are on. */
  private async chainStory(c: ChainDef): Promise<void> {
    if (c.noGiver) {
      // (DUCHESS-EIDOLON: the light in the stable, then the thing in the hay; read again later, the part going's own card)
      const cur = currentPart(this.meta);
      const going = cur?.chain === c ? cur.index : undefined;
      if (going === undefined) await showChainCard(prologueCard(c));
      return this.chainFound(c, going ?? (chainState(this.meta, c.id) ? c.parts.length : 0));
    }
    if (!CHAIN_FILMS.on) return showChainCard(prologueCard(c));
    if (c.prologue) await this.hooks.onStory?.(c.prologue);
  }

  /** DUCHESS-EIDOLON: a part's own card: what was found in the hay, and whose it was (the last one's film after it, once there is one). */
  async chainFound(c: ChainDef, index: number): Promise<void> {
    const part = c.parts[index];
    if (!part) return;
    for (const card of foundCards(c, index, partText(this.meta, part))) await showChainCard(card);
    const film = index === c.parts.length - 1 ? filmOf(c.id, 'part') : undefined;
    if (film && !matchMedia('(prefers-reduced-motion: reduce)').matches) await playFilm(film);
  }

  /** The binding of a chain whose pieces are all in: the ceremony plays, the Eidolon is bound and chosen, its card, then the Pact Gallery. */
  private async bind(ready: ChainDef): Promise<void> {
    const m = this.meta;
    this.hall.stop();
    // (EIDOLON-CINE-OFF: the ceremony's film is off: its card says the Eidolon is bound, with its card art)
    if (ready.noGiver) await showChainCard(topCard());
    if (CHAIN_FILMS.on) await playBinding(ready);
    else await showChainCard(bindingCard(ready));
    // (HORN-GIFT: the first binding hands over the War Horn, full; its end card says what it does and where it is)
    const hadHorn = hornHeld(m);
    if (bindChain(m, ready.id)) saveMeta(m);
    this.refresh();
    // (EIDOLON-CHAIN-2: a later binding, the horn already held, ends on the Eidolon's own "Bound" card; EIDOLON-CINE-OFF: with the films
    //  off the binding's card has said so already, and only the horn's gift has a card of its own)
    const gift = !hadHorn && hornHeld(m) ? revealCard({ kind: 'horn' }, m) : CHAIN_FILMS.on ? revealCard({ kind: 'eidolon', id: ready.eidolon }, m) : null;
    if (gift) await showEndCard(gift);
    // (DUCHESS-EIDOLON: and the goat walks in, and is looked at)
    if (SEVENTH.on) await showBow(ready.eidolon);
    this.openGallery();
  }

  /** EIDOLON-TRIAL: a trial won leads straight to the binding (the page calls this as the trial's beat after ends). False when no chain is
   *  ready to bind. */
  async bindAfterTrial(): Promise<boolean> {
    const ready = readyToBind(this.meta);
    if (!ready || this.busyChain) return false;
    this.busyChain = true;
    try {
      await this.bind(ready);
    } finally {
      this.busyChain = false;
    }
    return true;
  }

  /** EIDOLON-CHAINS: the Pact Gallery (from the Sanctum, and the War Horn's card at the camp). */
  openGallery(): void {
    openPactGallery(this.meta, {
      save: () => {
        saveMeta(this.meta);
        this.refresh();
      },
      watch: (id) => {
        const c = chainById(id);
        // (EIDOLON-CINE-OFF: the gallery's replay shows the binding's card)
        if (c) void (CHAIN_FILMS.on ? playBinding(c, true) : showChainCard(bindingCard(c)));
      },
    });
  }

  /** "Take me there" (UI batch 1): the log closes and the screen the goal is done on opens: a battle, an army's party screen, a mode, or the Armies. */
  private questGoto(dest: Destination): void {
    this.closeSheet();
    this.show('battle');
    switch (dest.to) {
      case 'battle':
        return this.questBattle(dest.battle);
      case 'army':
        return this.go(() => this.hooks.onArmy(dest.army, dest.tier));
      case 'armies':
        return this.openArmies(dest.army);
      case 'daily':
        return this.go(this.hooks.onDaily);
      // (LONG-ROAD 3: a road quest's "Take me there" opens the road's page, or the war table while the road is shut)
      case 'road':
        return roadOpen(this.meta) ? this.go(() => this.hooks.onRoad?.()) : this.openArmies();
    }
  }

  /** A quest battle's Fight (batch 2): the sheet and the card close, and the page takes it from there (the party, the story, the deploy). */
  private questBattle(id: string, auto?: number): void {
    if (!this.hooks.onQuestBattle) return;
    this.closeSheet();
    this.go(() => this.hooks.onQuestBattle!(id, auto));
  }

  /** Redraw the page that is showing (after crowns or unlocks change elsewhere). */
  /** FIX-LATE-GAME: the day (yyyymmdd) the page was last drawn on, so a day's turn with the page open is seen (`tickWorks`). */
  private dayShown = 0;

  refresh(): void {
    if (!this.isOpen) return;
    const m = this.meta;
    this.dayShown = todayKey();
    // (FIX-LATE-GAME: a wait written while the device's clock was ahead is brought back to its own length, `clockBack.ts`)
    if (settleClockBack(m, Date.now())) saveMeta(m);
    // (a build that finished while the game was away stands now)
    const raised = settleWorks(m, Date.now());
    if (raised) {
      saveMeta(m);
      this.hooks.onBuilt?.(raised);
    }
    // top bar (the run's gold stays in the run: the owner's call)
    // (the crowns and stones chips keep their icons: only the number is written, and only when it changed, so the picture never blinks)
    // (TOPBAR-FIT: from 100,000 up a count is shown short, "999k" or "1.2M", so the top row keeps the gear beside the trophy; the full
    //  number is still the chip's title and spoken label)
    const chipCount = (id: string, pic: string, n: number): void => {
      const chip = $(id);
      const shown = chipNumber(n);
      chip.title = n.toLocaleString('en-GB');
      chip.setAttribute('aria-label', `${chip.id === 'hmStones' ? 'Ravens' : 'Crowns'}: ${chip.title}`);
      const count = chip.querySelector('b');
      if (!count) chip.replaceChildren(icon(pic), el('b', '', shown));
      else if (count.textContent !== shown) count.textContent = shown;
    };
    // (QUEST-BOARD: the waiting pool brought up to date each day: what has come open joins it. QUEST-DAILY: and the board's restock, once a
    //  day, as the home screen is first drawn on a new day, so the papers it pins are up, unread, before the bundle or the "!" glows for
    //  them. QUEST-WAIT: and, by the device's clock, each place whose four hours since its claim are up; nothing else goes up the same day
    //  but a king's quest)
    const today = todayKey();
    const stocked = m.quests?.stocked;
    const offersMoved = refreshOffers(m, today);
    if (restockBoard(m, today, undefined, Date.now()).length || offersMoved || m.quests?.stocked !== stocked) saveMeta(m);
    // (PAINTED-BUTTONS: the painted crown and stone medallions on the chips)
    chipCount('hmCrowns', pbUrl('crowns'), m.crowns);
    chipCount('hmStones', pbUrl('stones'), stonesOf(m));
    drawStaminaChip($('hmStamina'), m);
    // (IAP: the starter pack's 72 hours begin with the second army cleared; the Shop's medallion wears the pip while it is on offer)
    if (shopOn()) {
      lookStarter(m);
      $('hmShop').classList.toggle('new', starterOnOffer(m));
    }
    // (KING-FIRST 8: the king's badge: the ruler's face, the king's level, a glowing pip while a skill point waits; a tap opens the King page)
    drawKingBadge($('hmKing'), m, settings().ruler);
    const stars = ARMIES.reduce((n, a) => n + armyStars(m, a).got, 0);
    const best = $('hmBest');
    const bestText = best.querySelector<HTMLElement>('.hbText') ?? best.appendChild(el('span', 'hbText'));
    iconText(bestText, `Armies ${clearedCount(m)}/${ARMIES.length} · ★ ${stars}`);
    const fresh = m.achievements.length > seenCount() || unclaimed(m).length > 0;
    $('hmTrophy').classList.toggle('new', fresh);
    // tabs
    const order = TABS.map((t) => t.id);
    const cur = order.indexOf(this.tab);
    for (const id of order) this.tabBtns.get(id)!.classList.toggle('on', id === this.tab);
    this.placePages(order, cur);
    const affordable = BUILDING_IDS.some((id) => {
      const c = nextCost(m.castle, id);
      return c !== null && m.crowns >= c;
    });
    // (UX-FIXES: a badge only for what the player can act on now; "fresh" building news no longer lights the tab, and the Battle tab has none)
    void fresh;
    this.tabBtns.get('castle')!.classList.toggle('new', affordable || canBuildChapel(m));
    // (EIDOLON-CHAINS: the Summoner has a chain to tell, or one to bind)
    this.tabBtns.get('recruit')!.classList.toggle('new', (stonesOf(m) > 0 && ravensHelp(m)) || summonerWaiting(m));
    // (a rank earned, or an awakening paid for, waits for the player's tap on the Heroes tab; a quest waits at the tavern; Hester's
    // stall has new stock or a trader. BENCH-MARKS: the tab wears one mark at most, the most pressing one: `heroesTabMark`)
    const readyN = readyKinds(m, m.unlocked).length;
    const shop = hesterNews(m, todayKey());
    // (HERO-FIELD: the quests are on the war table now, so their mark is the Battle tab's, not the Heroes tab's)
    const mark = heroesTabMark({ ready: readyN, quest: false, freshStock: shop.fresh, visitor: shop.visitor });
    const heroesTab = this.tabBtns.get('heroes')!;
    heroesTab.classList.toggle('new', mark?.kind === 'upgrade');
    const heroBadge = heroesTab.querySelector('i.badge');
    if (heroBadge) heroBadge.textContent = mark?.kind === 'upgrade' ? String(mark.count) : '';
    heroesTab.classList.toggle('quest', mark?.kind === 'quest');
    heroesTab.setAttribute('aria-label', `Heroes${readyN ? `, ${readyN} ready to upgrade` : ''}`);
    // (LOOSE-ENDS: Hester's news on the Castle tab, where her stall is: one home for her, `castleShopMark`)
    const shopMark = castleShopMark({ freshStock: shop.fresh, visitor: shop.visitor });
    const castleTab = this.tabBtns.get('castle')!;
    castleTab.classList.toggle('shop', !!shopMark);
    castleTab.classList.toggle('caravan', shopMark?.visitor === 'caravan');
    castleTab.setAttribute('aria-label', `Castle${shop.visitor ? '; Rustam Saffar’s caravan is at Hester’s stall' : shop.fresh ? '; new stock at Hester’s stall' : ''}`);
    this.tabBtns.get('battle')!.classList.remove('new');
    this.tabBtns.get('battle')!.classList.toggle('quest', questsWaiting(m));
    // (UX-FIXES: the Spells tab is dimmed with a lock until the Chapel is built; a tap says why on its page)
    const spellsTab = this.tabBtns.get('spells')!;
    // (KING-FIRST 4: the King page is open from the start; the Chapel keeps its rooms)
    const shut = false;
    spellsTab.classList.toggle('locked', shut);
    // (KING-FIRST 3b: the tab wears its mark while the king has a skill point to spend)
    const slotFree = !shut && pointsFree(m, settings().ruler) > 0;
    spellsTab.classList.toggle('new', slotFree);
    spellsTab.setAttribute('aria-label', shut ? 'Spells (locked: build the Mage Tower in the Castle)' : slotFree ? 'Spells, a skill point to spend' : 'Spells');
    // (CASTLE-GATES: a tab whose building does not stand yet wears the lock, and its marks are off)
    for (const [tab, f] of Object.entries(TAB_GATE) as [Tab, GateFeature][]) {
      const b = this.tabBtns.get(tab)!;
      const shut = !featureOpen(m, f);
      b.classList.toggle('locked', shut);
      if (shut) {
        b.classList.remove('new');
        b.setAttribute('aria-label', `${TABS.find((t) => t.id === tab)!.label} (locked: build the ${gateOf(f).name} in the Castle)`);
      }
    }
    // (FIX-SPEED: only the page on show is drawn in the tap's own turn; the four that cannot be seen are drawn one at a time once the
    //  page is idle, or as their tab is opened, whichever comes first. Every tap on a tab used to draw all five: `docs/notes/fix-speed.md`)
    this.shopNews = shop;
    for (const id of order) this.stale.add(id);
    this.drawPage(this.tab);
    this.drawLater();
    this.hooks.onScene?.();
    this.syncMotion();
  }

  /** FIX-SPEED: the pages whose picture is behind the save (drawn by `drawPage`, in the tap's turn if on show, else when idle). */
  private stale = new Set<Tab>();
  private shopNews: ReturnType<typeof hesterNews> = { fresh: false, visitor: null };
  private laterAsked = false;

  /** Draw one tab's page from the save, if it is behind it. */
  private drawPage(tab: Tab): void {
    if (!this.stale.delete(tab)) return;
    const m = this.meta;
    if (tab === 'battle') this.drawBattle();
    else if (tab === 'heroes') this.tavern.update(m);
    else if (tab === 'castle') {
      this.drawCastle();
      this.castle.update(m);
      // (CASTLE-SHOP: the Castle page's Shop wears Hester's news as the Heroes tab does)
      this.castle.setShopNews(this.shopNews);
    } else if (tab === 'recruit') this.hall.update(m);
    else this.library.update(m);
  }

  /** The pages not on show, drawn one to a turn while the page is idle, so no tap waits on a page it cannot see. */
  private drawLater(): void {
    if (this.laterAsked || !this.stale.size) return;
    this.laterAsked = true;
    const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(() => f(), { timeout: 1200 }) : setTimeout(f, 200));
    idle(() => {
      this.laterAsked = false;
      if (!this.isOpen) return;
      const next = [...this.stale][0];
      if (next) this.drawPage(next);
      this.drawLater();
    });
  }

  /** RELEASE-AUDIT: a page over the whole home screen (Settings, or the achievements, codex or armies page) is all but opaque (97%),
   *  so the scene under it holds still rather than draw sixty pictures a second that cannot be seen; it moves again as the page goes. */
  private covered(): boolean {
    return !$('hmSub').hidden || !$('settings').hidden;
  }

  /** Which of the home screen's scenes move: the one whose tab shows, and none under a sheet or a page over it (`homeMotionRules.ts`). */
  private syncMotion(): void {
    const go = homeMotion({ tab: this.tab, sheet: !$('hmSheet').hidden, covered: this.covered(), pulling: !$('gacha').hidden, card: this.cardOpen, castleOpen: castleUp(this.meta) });
    const set = (m: Motion, scene: { start(): unknown; stop(): void }) => (m === 'move' ? void scene.start() : m === 'stop' ? scene.stop() : undefined);
    set(go.camp, this.camp);
    set(go.tavern, this.tavern);
    set(go.hall, this.hall);
    set(go.library, this.library);
    set(go.castle, this.castle);
  }

  /** MENU-GLITCH: the pages are one strip. The page showing rests in place; on a tab change the page it goes to is laid beside it (on
   *  the side its tab is), given two frames to be drawn, and then the strip carries the two across together as one move, so they can
   *  never drift apart (an empty band or one page over the other, when each page slid on its own clock) and the new page never slides
   *  in half drawn. A change made while one is sliding finishes that one first. Reduced motion, or the home screen just opened: no slide. */
  private placePages(order: Tab[], cur: number): void {
    const to = this.tab;
    if (this.slide?.to === to) return;
    if (this.slide) this.endSlide();
    const from = this.shown;
    const snap = this.snapNext || from === to || reducedMotion() || document.hidden;
    this.snapNext = false;
    if (snap) {
      this.shown = to;
      for (const id of order) {
        const page = this.pages.get(id)!;
        page.style.transform = '';
        page.classList.toggle('on', id === to);
      }
      return;
    }
    const dir = cur > order.indexOf(from) ? 1 : -1;
    const next = this.pages.get(to)!;
    next.style.transform = `translateX(${dir * 100}%)`;
    next.classList.add('on');
    this.shown = to;
    const token = ++this.slideToken;
    this.slide = { from, to, anim: null };
    this.track.classList.add('sliding');
    // (two frames: the first draws the page beside the view, the second shows it drawn; then it moves)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (token !== this.slideToken || !this.slide) return;
        const anim = this.track.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-dir * 100}%)` }], { duration: 320, easing: 'cubic-bezier(0.3, 0.8, 0.3, 1)', fill: 'forwards' });
        this.slide.anim = anim;
        anim.onfinish = () => token === this.slideToken && this.endSlide();
      }),
    );
  }

  /** The slide is over (or cut short): the new page rests in place and the old one is put away, in the one step, so no frame shows between. */
  private endSlide(): void {
    const s = this.slide;
    if (!s) return;
    this.slide = null;
    this.slideToken++;
    s.anim?.cancel();
    this.track.classList.remove('sliding');
    const next = this.pages.get(s.to)!;
    next.style.transform = '';
    if (s.from !== s.to) this.pages.get(s.from)!.classList.remove('on');
  }

  /** MENU-GLITCH: once the home screen is up, each page's scene paints one still picture while the page is idle, so no page ever
   *  slides in as an empty canvas the first time its tab is opened. */
  private primeScenes(): void {
    if (this.primed) return;
    this.primed = true;
    // (FIX-SPEED: a page to an idle turn, each drawn from the save and then painted, so the camp just opened is never held by one long
    //  turn that prepares the four pages behind it)
    const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(() => f(), { timeout: 1500 }) : setTimeout(f, 300));
    const steps: (() => void)[] = [
      () => { if (this.tab !== 'heroes') { this.drawPage('heroes'); this.tavern.paintOnce(); } },
      () => { if (this.tab !== 'recruit') { this.drawPage('recruit'); this.hall.paintOnce(); } },
      () => { if (this.tab !== 'spells') { this.drawPage('spells'); this.library.paintOnce(); } },
      () => { if (this.tab !== 'battle') { this.drawPage('battle'); this.camp.paintOnce(); } },
      () => warmPortraits(),
    ];
    const next = (): void => {
      steps.shift()?.();
      if (steps.length) idle(next);
    };
    idle(next);
  }

  /** The army the camp looks down on: the one in the run, else the first army open that is not cleared yet, else the newest.
   *  (FIX-SPEED 2: the page asks for it too, to have its foes' sheets in before the camp is first shown.) */
  campArmy(): (typeof ARMIES)[number] {
    const m = this.meta;
    const info = this.hooks.runInfo?.() ?? null;
    const open = ARMIES.filter((a) => armyUnlocked(m, a.id));
    // (NEXT-FIGHT: the fight the party is most ready for, of those open and unbeaten, none Overmatched; else as before)
    // (FIRST-WIN: a newcomer's own, the first army again: every new fight is Overmatched for its band)
    const front = pointedArmy(m) ?? open.find((a) => !armyCleared(m, a.id)) ?? open[open.length - 1] ?? ARMIES[0];
    const army = info?.army ? armyById(info.army) : undefined;
    return army ?? front;
  }

  private drawBattle(): void {
    const m = this.meta;
    const page = this.pages.get('battle')!;
    const info = this.hooks.runInfo?.() ?? null;
    // (the war table shows the army in the run, else the first army open that is not cleared yet, else the newest)
    const next = this.campArmy();
    const army = info?.army ? armyById(info.army) : undefined;
    // (the party stands round the fire, the strongest in the middle)
    const party = strongest(m, 99).filter((k) => m.party.includes(k));
    const boss = UNITS[bossOf(next)];
    // (the bottom bar, below the camp's picture so it covers none of it: what the next fight is, then Party, Battle! and Continue)
    const fr = el('div', 'hmFront');
    // (the last run's end: a dispatch over the enemy's camp, clear of every place, that fades by itself and lets taps through. It once sat
    //  on the bar's top edge, over the mode plates, until the next mode was entered)
    if (this.note) {
      showDispatch(page, this.note);
      this.note = '';
    }
    // Keep the new-army announcement quiet on later launches; Continue still shows the wave.
    const progress = armyStars(m, next);
    // (the owner's call: with a run going there is no wave line over the bar: Continue already says the wave; only a new army is named)
    // (FIRST-HOUR-2: an army ahead the party is Overmatched for says so plainly, with what to do first, in place of its banner)
    // (SECOND-HOUR: with every open fight Overmatched and this army beaten, its next tier says so: no beaten army is named with no reason)
    const warn = info ? null : !armyCleared(m, next.id) ? campWarning(m, next) : pointedArmy(m) ? null : campWarning(m, next, Math.max(0, openFights(m).find((f) => f.army.id === next.id)?.tier ?? 0));
    // (FIRST-WIN: a newcomer is told the fight to win next, over any army's banner)
    const first = !info ? firstWinLine(m, todayKey(), !!campGate(m)) : null;
    if (first) fr.append(Object.assign(iconEl('div', 'hmBanner hmFirst', first), { role: 'note' }));
    else if (warn) fr.append(Object.assign(iconEl('div', 'hmBanner hmWarn', warn), { role: 'note' }));
    else if (!info && armyIsNext(progress)) {
      const ahead = nextFight(m);
      const tier = ahead?.army.id === next.id ? ahead.tier : 0;
      if (announceArmy(tier ? `${next.id}:${tier}` : next.id, storage())) fr.append(iconEl('div', 'hmBanner', armyBanner(next, progress, armyCleared(m, next.id), tier)));
    }
    // (CASTLE-GATES: the camp points to the next building that opens a feature, a tap gliding the Castle's map to it)
    // (SECOND-HOUR: with none to raise, the chests waiting, or a building the crowns can pay for: one call at a time, `campCallRules.ts`)
    const said = info ? (campGate(m) ? campCall(m) : null) : campCall(m);
    if (said) {
      const call = el('button', 'hmGateCall');
      // (FIRST-HOUR-3: a win held the next army's card for this call: it glows the louder)
      call.classList.toggle('hmLoud', sanctumFirst(m) || gateHeld(m));
      call.type = 'button';
      if (said.kind === 'gate') call.dataset.gate = said.feature;
      else call.dataset.call = said.kind;
      // (FIX-UI: the Castle tab's own painted medallion, where a text glyph of a house stood in for an icon)
      const icon = said.kind === 'chests' ? Object.assign(el('img', 'pbIco'), { src: sweepUrl('chest-bronze'), alt: '' }) : medal('tab-castle');
      call.append(icon, iconEl('span', '', said.line));
      call.addEventListener('click', () => {
        // (the pile's own button on the camp does the opening: "Open all", or the one chest)
        if (said.kind === 'chests') return ($('home').querySelector<HTMLElement>('.csAll') ?? $('home').querySelector<HTMLElement>('.csChest'))?.click();
        this.show('castle');
        this.castle.focusGate(said.kind === 'gate' ? gateOf(said.feature).site : said.site);
      });
      fr.append(call);
    }
    const go = el('div', 'hmGo');
    const has = this.hooks.hasRun();
    const battle = el('button', 'hmBattle');
    battle.id = 'hmBattle';
    // (FIRST-HOUR-3: while a new save's camp waits for the Sanctum, the battle button stays usable but quiet: the glow is the Sanctum's call)
    battle.classList.toggle('hmQuiet', sanctumFirst(m) || gateHeld(m));
    battle.append(el('span', '', 'Choose your battle'));
    battle.setAttribute('aria-label', ARMIES.some((a) => armyIsNew(m, a.id)) ? 'Battle! A new army marches. Choose an army' : 'Battle! Choose an army');
    // (UX-FIXES: the main Battle button carries no badge)
    battle.addEventListener('click', () => this.openArmies());
    // (the owner's call: no Party button here: the party screen comes up as a run starts, and the war table's plate opens it too)
    go.append(battle);
    if (has) {
      const cont = el('button', 'hmLink hmSide hmCont');
      // (LIVES-KEPT: closing the page gives no life back, so the way back in says how many are left)
      cont.append(el('b', '', 'Continue'), el('small', '', `${army && info ? `wave ${info.stage}/${army.waves.length}` : info ? info.label : 'run'}${info?.lost ? ' lost · once more?' : info?.lives !== undefined ? ` · ${livesLine(info.lives)}` : ''}`));
      // (the run's gold shows here, beside its stage: the only place in camp it matters)
      if (info) {
        const gold = el('small', 'hmContGold');
        gold.append(icon(ICONS.gold), String(info.gold));
        cont.append(gold);
      }
      cont.addEventListener('click', () => this.go(this.hooks.onContinue));
      go.append(cont);
    }
    // (QUESTS: the tracked quest's chip above the command bar; a tap opens the log)
    const tracked = trackedQuest(m);
    const tq = tracked && questById(tracked.id);
    if (tracked && tq) {
      const p = progressOf(tracked);
      const chip = el('button', `hmQuest${isDone(tracked) ? ' done' : ''}`);
      chip.id = 'hmQuest';
      chip.append(el('b', '', tq.title), iconEl('span', 'hmQStars', `★${starsOf(tq)}`), el('span', '', isDone(tracked) ? 'Complete: claim it' : `${p.now}/${p.need}`));
      chip.setAttribute('aria-label', `Quest: ${tq.title}, ${isDone(tracked) ? 'complete, claim it on the quest board' : `${p.now} of ${p.need}`}. Open the quest board`);
      chip.addEventListener('click', () => this.openQuests('board', tracked.id));
      fr.classList.add('withQuest');
      fr.append(chip);
    }
    fr.append(go);
    // (the camp's places, each tapped in the scene: a picture with its name plate under it)
    const place = (id: string, cls: string, title: string, line: string, label: string, onTap: () => void): HTMLButtonElement => {
      const b = el('button', `cpPlace ${cls}`.trim());
      if (id) b.id = id;
      const tag = el('span', 'cpTag');
      tag.append(el('b', '', title), iconEl('small', '', line));
      b.append(tag);
      b.setAttribute('aria-label', label);
      b.addEventListener('click', onTap);
      return b;
    };
    // (the Daily: a small icon at the scene's right edge: a new daily wears the red dot, a cleared one a green check; the whole line "Today: Orc Warlord · not tried" is read aloud)
    const today = m.daily[String(todayKey())];
    const cleared = !!today?.cleared;
    const daily = place('hmDaily', cleared ? 'daily done' : 'daily', 'Daily', '', `Daily challenge. ${dailyLine(m, todayKey())}`, () => this.go(this.hooks.onDaily));
    daily.title = `${dailyTheme(todayKey())?.name ?? dailyBossName(todayKey())} · ${dailyStatus(m, todayKey())}`;
    daily.querySelector('small')?.remove();
    // (the painted hourglass, whole, in place of the small pixel one, which read as cut off; already served and cached for the relics)
    // (PAINTED-BUTTONS: now the Daily's own painted medallion, the chest at sunrise)
    daily.prepend(icon(pbUrl('daily'), 'ico cpDailyIcon'));
    if (cleared) {
      const tick = el('i', 'dailyDone');
      tick.setAttribute('role', 'img');
      tick.setAttribute('aria-label', 'Cleared today');
      daily.append(tick);
    } else if (!today?.plays) daily.append(el('i', 'badge'));
    // (FIRST-WIN: the fight a newcomer is pointed to glows)
    if (!info && firstWinStep(m, todayKey()) === 'daily') daily.classList.add('cpNext');
    // (the Nemesis War’s Dark Council, over the Daily once the War is open: the warchief's face once there is one (the mightiest member's
    // until then), the seats filled on its plate, and the Muster's mark when it is open)
    // (OWNER-LIST B: not while the War is off, `NEMESIS`: no Council on the camp, a save's War or none)
    const war = NEMESIS.on ? m.war : undefined;
    this.camp.councilSlot.hidden = !war;
    const top = war ? warchiefOf(war) ?? war.members.slice().sort((a, b) => b.might - a.might || a.id - b.id)[0] : undefined;
    const muster = musterOpen(war);
    const councilKey = war ? `${war.members.length}|${top?.id ?? 0}|${top?.might ?? 0}|${top?.rank ?? ''}|${muster}` : '';
    if (war && this.camp.councilSlot.dataset.key !== councilKey) {
      this.camp.councilSlot.dataset.key = councilKey;
      const named = war.members.length;
      const council = place('hmCouncil', 'council', 'Council', '', `${councilPlate(m)}${muster ? '. The Warchief’s Muster is open' : ''}. ${councilLine(m)}`, () => this.openCouncil());
      council.querySelector('small')?.remove();
      const medal = el('img', 'cpCouncilBadge');
      // (PAINTED-BUTTONS: the Dark Council's painted medallion, the throne between its candles)
      medal.src = pbUrl('council');
      medal.alt = '';
      medal.setAttribute('aria-hidden', 'true');
      council.prepend(medal);
      if (named) council.append(el('i', `cpCount${muster ? ' muster' : ''}`, String(named)));
      swapIn(this.camp.councilSlot, this.camp.councilSlot.querySelector('.cpPlace'), council);
    }
    // (each piece is put in only when it reads differently from the one showing: a redraw that changes nothing replaces no picture, so nothing blinks)
    swapIn(this.camp.dailySlot, this.camp.dailySlot.querySelector('.cpPlace'), daily);
    // (LONG-ROAD: the Long Road's signpost, a piece of its own on the Overlook's left: shut and dimmed until 15 army stars, then its best stage
    //  on its plate, or the stage a run saved on it stands on)
    const roadGoing = this.hooks.roadSaved?.() ?? null;
    const roadUp = LONG_ROAD.on && (roadOpen(m) || roadGoing !== null);
    this.camp.roadSlot.hidden = !LONG_ROAD.on;
    if (LONG_ROAD.on) {
      const line = plateLine(m, roadGoing !== null ? goingLine(roadGoing) : null);
      const road = place('hmRoad', roadUp ? 'road' : 'road locked', 'Long Road', line, `${ROAD_NAME}: ${line}`, () => this.go(() => this.hooks.onRoad?.()));
      // (LONG-ROAD-ART: the owner's painted signpost once landed, the pixel sign until then)
      const painted = roadPicture('signpost', typeof __ROAD_ART__ !== 'undefined' ? __ROAD_ART__ : []);
      road.prepend(icon(painted ?? signpostUrl, painted ? 'cpRoadSign painted' : 'cpRoadSign'));
      road.disabled = !roadUp;
      this.camp.roadSlot.classList.toggle('shut', !roadUp);
      swapIn(this.camp.roadSlot, this.camp.roadSlot.querySelector('.cpPlace'), road);
    }
    // (CLIFF-ROAM: Hester's Stall left the cliff for a corner of the tavern's hearth hall; its marks moved to the Heroes tab and the tavern)
    this.camp.update(m, party, { army: next, boss: boss.name, sheet: boss.sheet });
    // Earned chests rest by the overlook's supplies.
    const stash = el('div', 'csStash');
    drawChestStash(stash, m, () => {
      saveMeta(m);
      this.refresh();
    });
    // (the chest a tap opens is picked by its place in the stash: any change to the stash draws it afresh)
    stash.dataset.key = JSON.stringify(m.stash);
    swapIn(this.camp.stashMount, this.camp.stashMount.firstElementChild, stash);
    swapIn(page, page.querySelector(':scope > .hmFront'), fr);
    this.fitBar(page, fr);
  }

  /** LONG-ROAD 3: the bar under the Overlook as tall as what it holds (the next army's line, the call to raise a building, the tracked
   *  quest, Choose your battle and Continue), so none of it is pushed under the tabs; the painting above gives way to it (`--hmBar`, which
   *  `.cpWrap` stands on). The stylesheet's heights by what the bar holds are the first guess, before it is measured. */
  private barSeen?: ResizeObserver;
  private fitBar(page: HTMLElement, fr: HTMLElement): void {
    const fit = () => {
      if (!fr.isConnected || !fr.offsetHeight) return;
      const need = Math.ceil(fr.scrollHeight);
      const now = parseFloat(page.style.getPropertyValue('--hmBar')) || 0;
      if (Math.abs(need - now) >= 1) page.style.setProperty('--hmBar', `${need}px`);
    };
    this.barSeen?.disconnect();
    if (typeof ResizeObserver !== 'undefined') {
      this.barSeen = new ResizeObserver(fit);
      for (const c of fr.children) this.barSeen.observe(c);
    }
    requestAnimationFrame(fit);
  }

  /** The chips over the courtyard's sky: the achievements and settings shortcuts, the tips reset and a line of help. */
  private drawCastle(): void {
    const m = this.meta;
    const bar = this.castleBar;
    const shownAch = shownAchievements(m);
    const got = shownAch.filter((a) => m.achievements.includes(a.id)).length;
    // (CASTLE-GATES: the Castle opens after the first battle)
    const up = castleUp(m);
    bar.hidden = up;
    this.castle.setCodexWaiting(codexWaiting(m).length > 0);
    // (MENU-GLITCH: the chips are built again only when what they show has changed, so a refresh replaces none of their icons)
    const shop = hesterNews(m, todayKey());
    const key = `${got}|${m.achievements.length > seenCount() || unclaimed(m).length > 0}|${gotOf(m, 'bestiary') + gotOf(m, 'heroes')}|${codexWaiting(m).length > 0}|${up}|${up ? '' : progressLine(m, MODE_NEED.castle)}|${shop.fresh}|${shop.visitor}`;
    if (bar.dataset.key === key) return;
    bar.dataset.key = key;
    bar.replaceChildren();
    const row = el('div', 'ctChips');
    const ach = el('button', 'ctChip');
    ach.append(icon(ICONS.trophy), el('b', '', 'Achievements'), el('small', '', `${got}/${shownAch.length}`));
    if (m.achievements.length > seenCount() || unclaimed(m).length) ach.append(el('i', 'badge'));
    ach.addEventListener('click', () => this.openAchievements());
    // (the codex sits by the achievements: both are the records of the castle's library of deeds; its badge shows a milestone to claim)
    const cdx = el('button', 'ctChip');
    cdx.append(medal('stall-books'), el('b', '', 'Codex'), el('small', '', `${gotOf(m, 'bestiary') + gotOf(m, 'heroes')}/${totalOf('bestiary') + totalOf('heroes')}`));
    if (codexWaiting(m).length > 0) cdx.append(el('i', 'badge'));
    cdx.addEventListener('click', () => this.openCodex());
    // (UX-FIXES: Achievements is the trophy in the top bar and Reset tips is in Settings: one door each)
    void ach;
    // (CASTLE-SHOP: before the gate opens the shop is still a tap away here, Hester's medal and her coin while she has news)
    const stall = el('button', 'ctChip ctShop');
    stall.append(medal('hester'), el('b', '', 'Shop'), el('small', '', 'Hester’s Stall'));
    if (shop.fresh || shop.visitor) stall.append(el('i', `badge shop${shop.visitor ? ` ${shop.visitor}` : ''}`));
    stall.addEventListener('click', () => this.openShop());
    row.append(stall, cdx);
    bar.append(row, el('div', 'ctHelp', 'drag to look round · tap + to build · tap a building to upgrade it'));
    // (CASTLE-GATES: the Castle opens once the guided first run is over, `castleUp`: until then the courtyard is a locked gate)
    this.castle.root.hidden = !up;
    this.castleShut.hidden = up;
    if (!up) {
      // (FIRST-HOUR: the "Open Castle Gate (Preview)" button that stood here was a testing door on every new player's Castle tab: it
      // opened the gate and gave 3000 crowns and six buildings; its later home, Settings › Developer, went before release too, RELEASE-TRIM.)
      this.castleShut.replaceChildren(
        // (FIX-RULES: the card shows only while `castleUp` is false, which is before the guided first run is over (CASTLE-GATES: the
        // Castle opens then, not at `MODE_NEED.castle` stars as these words said), so it says that)
        el('b', '', 'The castle is shut'),
        el('p', '', 'Opens after your first battle'),
        el('small', '', 'Fight your first battle and the gate opens.'),
      );
    }
  }

  /** The castle card up now (CASTLE-REMAKE: the standard ornate menu over the courtyard), if any. */
  private castleMenu: OrnateMenu | null = null;

  /** A castle card's shell: the standard ornate card, "The Keep" over the building's name. Opening another, or the same one drawn
   *  afresh (a build started, the builders done), replaces it in the one step. */
  private castleCard(id: BuildSite, title: string, sub: string): OrnateMenu {
    this.closeSheet();
    const menu: OrnateMenu = ornateMenu({
      id: 'castleCard',
      eyebrow: 'The Keep',
      title,
      sub,
      onClose: () => {
        if (this.castleMenu !== menu) return;
        this.castleMenu = null;
        this.cardOpen = false;
        this.cardFor = null;
        // (KEEP-MAP: a building looked at and not built leaves its plot open)
        this.placing = null;
        if (this.isOpen && this.tab === 'castle') this.castle.start();
      },
    });
    this.castleMenu = menu;
    this.cardOpen = true;
    this.cardFor = id;
    this.castle.stop();
    return menu;
  }

  /** The head of a castle card's body: the building as it stands (greyed while unbuilt) over its level in painted stars. */
  private cardArt(body: HTMLElement, id: SiteId, level: number): void {
    const top = siteTop(id);
    const art = el('div', `crCardArt${level === 0 ? ' unbuilt' : ''}`);
    const pic = el('img', 'crCardPic');
    pic.src = lookPicture(id);
    // (ART-WIRE-7: a gate building's painting is cut out on a clear ground: shown whole, on the card's own dark, not cropped as a scene)
    if (isGateArt(id)) pic.classList.add('crCutout');
    pic.alt = '';
    pic.draggable = false;
    const stars = el('div', 'crStars');
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', `level ${level} of ${top}`);
    for (let i = 0; i < top; i++) stars.append(medal(i < level ? 'g-star' : 'g-star-empty'));
    art.append(pic, stars);
    body.append(art);
  }

  /** The line under a card's title: building, not built, or the level. */
  private cardSub(id: BuildSite, level: number, top: number): string {
    const m = this.meta;
    return m.works?.id === id ? `building level ${m.works.level}` : level === 0 ? 'not built yet' : `level ${level} of ${top}`;
  }

  /** A section of a card holding its own content (the rooms, the plinths, the sparring yard) under a brass heading. */
  private cardSection(body: HTMLElement, title: string, content: HTMLElement, line?: string): void {
    const grid = menuSection(body, title, line);
    grid.replaceWith(content);
  }

  /** KEEP-MAP: the building chosen on a plot's card, put on that plot when its first level is paid for. */
  private placing: { plot: MapPlot; site: SiteId } | null = null;

  /** KEEP-MAP 4: an open plot's "+": a drawer over the map listing every building not yet raised, its picture, name, price and time,
   *  greyed with the reason when it cannot be built now; the map glides the plot into the strip above it. A tap opens the building's card;
   *  Build there raises it on this plot. It pages and never scrolls. */
  private openBuildList(plot: MapPlot): void {
    const m = this.meta;
    this.closeSheet();
    this.placing = null;
    const rows = buildRows(m, { open: chapelOpen(m), waits: chapelWaits(m) }, (id) => siteOffer(m, id));
    // (as many rows a page as the screen holds; `draw` takes two off while a page would scroll, so none ever does)
    let per = listPerPage(window.innerHeight);
    const menu: OrnateMenu = ornateMenu({
      id: 'castleBuild',
      kind: 'drawer',
      asked: true,
      eyebrow: 'The Keep',
      title: 'An open plot',
      sub: `Build ${plotWords(plot)}`,
      onClose: () => {
        if (this.castleMenu !== menu) return;
        this.castleMenu = null;
        this.cardOpen = false;
        if (this.isOpen && this.tab === 'castle') this.castle.start();
      },
    });
    menu.root.classList.add('kmBuildVeil');
    menu.root.dataset.plot = plot;
    this.castleMenu = menu;
    this.cardOpen = true;
    // (the map stays in sight and alive behind the drawer)
    const draw = (page: number): void => {
      const pages = pagesOf(rows.length, per);
      page = Math.min(page, pages - 1);
      menu.body.replaceChildren();
      menu.root.dataset.page = String(page);
      if (!rows.length) menuNote(menu.body, 'Every building stands. Tap one on the map for its card and its next level.');
      const grid = menuSection(menu.body, undefined, undefined, 2);
      for (const r of pageRows(rows, per, page)) {
        const price = `${count(r.cost, 'crown')} · ${clockText(r.ms)}`;
        const pick = menuChoice(grid, {
          title: siteName(r.id),
          lines: greyed(r.state) ? [price, [r.reason, 'lock']] : [r.state === 'poor' ? [price, 'lock'] : price, siteBenefit(r.id, 1)],
          disabled: greyed(r.state),
          onPick: () => this.openBuildCard(r.id, plot),
        });
        pick.dataset.site = r.id;
        pick.dataset.state = r.state;
        const pic = el('img', 'crPlotPic');
        pic.src = lookPicture(r.id);
        pic.alt = '';
        pick.prepend(pic);
      }
      if (m.works) {
        const hint = menuNote(menu.body, `The builders are at the ${siteName(m.works.id)}: `);
        hint.append(el('span', 'worksLeft', clockText(worksLeft(m, Date.now()))), ' left.');
      }
      menuFoot(menu, {
        back: { word: 'close' },
        primary: pages > 1 ? { label: `Page ${page + 1} of ${pages} ›`, onClick: () => { play('ledger'); draw((page + 1) % pages); } } : undefined,
      });
      if (per > 2 && menu.body.scrollHeight > menu.body.clientHeight + 1) {
        per -= 2;
        draw(Math.floor((page * (per + 2)) / per));
      }
    };
    draw(0);
    // (the tapped plot glides into the strip left above the drawer, so the player sees where the building will stand)
    requestAnimationFrame(() => {
      if (!menu.root.isConnected) return;
      const mapBox = this.castle.map.root.getBoundingClientRect();
      // (where the drawer comes to rest, flush with the screen's foot: it is still sliding up now)
      const top = window.innerHeight - menu.card.offsetHeight;
      this.castle.map.glidePlotTo(plot, Math.max(40, (Math.min(top, mapBox.bottom) - mapBox.top) / 2));
    });
  }

  /** A building from a plot's list: its card, with where it will stand; Build there raises it on that plot. */
  private openBuildCard(id: SiteId, plot: MapPlot): void {
    const m = this.meta;
    this.placing = { plot, site: id };
    if (id === 'chapel' && !chapelBuilt(m)) this.openChapel();
    else this.openBuilding(id);
  }

  /** A building's upgrade card (over the courtyard): what it gives now and next, its cost, and the Build button. */
  private openBuilding(id: SiteId): void {
    this.drawBuildingCard(id);
  }

  /** The Chapel's card (over the courtyard): what it opens, its one price and the Build button. */
  private openChapel(): void {
    const m = this.meta;
    const menu = this.castleCard('chapel', 'Chapel', m.works?.id === 'chapel' ? 'being built' : 'not built yet');
    this.cardArt(menu.body, 'chapel', 0);
    // (FIX-WORDS: the Mage Tower opens the Spells tab now and the Chapel has levels; the card says what the built one's does)
    menuNote(menu.body, 'The keep\'s chapel: its rooms watch over a hero that a life raises. The Vigil opens at level 2, Last Rites at level 3.');
    // (FIRST-HOUR 3: the Castle's gate opens at 6 stars now; the Chapel, and the spellbook with it, still waits for 10)
    const open = chapelOpen(m);
    if (!open) menuNote(menu.body, `${chapelWaits(m)}.`);
    this.buildButton(menu, 'chapel', CHAPEL_COST, CHAPEL_MS, open && canBuildChapel(m), () => chapelOpen(m) && startChapel(m, Date.now()));
  }

  private drawBuildingCard(id: SiteId): void {
    const m = this.meta;
    // (DEPTH-BUILD: the card also serves the levelled Chapel and the three room buildings, which give rooms, not numbers)
    if (id === 'chapel' || isRoomBuilding(id)) return this.drawRoomsCard(id);
    const b = BUILDINGS[id];
    const level = m.castle[id];
    const top = maxLevel(id);
    const menu = this.castleCard(id, b.name, this.cardSub(id, level, top));
    this.cardArt(menu.body, id, level);
    // (KEPT-RELICS: the Reliquary keeps the collection: a tap away, under its picture, so it is in sight without a scroll; CASTLE-GATES:
    // every building that opens a feature, its page)
    this.gateOpenButton(menu, id);
    this.looksButton(menu, id);
    menuNote(menu.body, BLURB[id]);
    const gives = menuWell(menu.body);
    gives.classList.add('crGives');
    const now = el('p');
    now.append(el('i', '', 'Now: '), level === 0 ? 'nothing yet' : effectText(id, level));
    gives.append(now);
    const cost = nextCost(m.castle, id);
    if (cost !== null) {
      const next = el('p');
      next.append(el('i', '', `Level ${level + 1}: `), effectText(id, level + 1));
      gives.append(next);
    } else gives.append(el('p', '', 'Fully built.'));
    // (FIX-PAID: the Daily is fought with no castle, `dailyNote`)
    menuNote(menu.body, `Each level: ${b.perLevel}. Upgrades last for every run you start from now on. ${dailyNote(id)}`);
    const strip = roomsStrip(id, level);
    if (strip) this.cardSection(menu.body, 'Rooms', strip);
    // (DEPTH-BUILD: the Barracks' Sparring Yard: two heroes spar while you are away, for bond points)
    if (id === 'barracks' && roomOpen(m.castle, 'sparringYard')) this.cardSection(menu.body, 'Sparring Yard', this.sparringYard());

    this.buildButton(menu, id, cost, cost === null ? 0 : buildMs(id, level + 1), cost !== null && m.crowns >= cost, () => startBuild(m, id, Date.now()));
  }

  /** The card of a building that gives rooms rather than numbers (the Mentors' Lodge, the Chapel past level 1). */
  private drawRoomsCard(id: SiteId): void {
    const m = this.meta;
    const level = siteLevel(m.castle, id, chapelBuilt(m));
    const top = siteTop(id);
    const menu = this.castleCard(id, siteName(id), this.cardSub(id, level, top));
    this.cardArt(menu.body, id, level);
    const blurb = id === 'chapel' ? 'The keep\'s chapel: its rooms watch over a hero that a life raises. The Vigil opens at level 2, Last Rites at level 3.' : ROOM_BUILDINGS[id as keyof typeof ROOM_BUILDINGS].blurb;
    this.gateOpenButton(menu, id);
    this.looksButton(menu, id);
    menuNote(menu.body, blurb);
    const strip = roomsStrip(id, level);
    if (strip) this.cardSection(menu.body, 'Rooms', strip);
    // (DEPTH-BUILD: the Hall of Legends' four plinths, one a calling: its mentor and perk, or what an empty one needs; Recall from here)
    if (id === 'hall') this.cardSection(menu.body, 'The plinths', this.hallPlinths(level), 'one mentor a calling');
    const cost = siteNextCost(m.castle, id, chapelBuilt(m));
    const next = roomsOf(id).filter((r) => r.level === level + 1);
    if (cost !== null && next.length) menuNote(menu.body, `Level ${level + 1} opens the ${next.map((r) => r.name).join(' and ')}.`);
    this.buildButton(menu, id, cost, cost === null ? 0 : buildMs(id, level + 1), cost !== null && m.crowns >= cost, () => startSite(m, id, Date.now()));
  }

  /** BUILDING-LOOKS: a standing building's way to its looks, once it has had more than one. */
  private looksButton(menu: OrnateMenu, id: SiteId): void {
    const line = looksLine(this.meta, id);
    if (!line) return;
    const row = menuChoice(menuSection(menu.body, undefined, undefined, 2), { title: 'Looks', lines: [line], onPick: () => { menu.close(); this.castle.openLooks(id); } });
    row.classList.add('clOpen');
    row.dataset.looks = id;
  }

  private sparringYard(): HTMLElement {
    const m = this.meta;
    const wrap = el('div', 'hallPlinths');
    const note = settleSparring(m, Date.now());
    if (note) saveMeta(m);
    const s = m.sparring;
    if (s) {
      const row = el('div', 'hallPlinth');
      row.append(el('small', '', `${UNITS[s.a]?.name ?? s.a} and ${UNITS[s.b]?.name ?? s.b} are sparring: `), el('span', 'worksLeft', clockText(Math.max(0, s.doneAt - Date.now()))));
      wrap.append(row);
      return wrap;
    }
    const row = el('div', 'hallPlinth');
    const pick = (): HTMLSelectElement => {
      const sel = el('select');
      for (const k of m.unlocked) {
        const o = el('option', '', UNITS[k]?.name ?? k);
        o.value = k;
        sel.append(o);
      }
      return sel;
    };
    const a = pick();
    const b = pick();
    if (b.options.length > 1) b.selectedIndex = 1;
    const go = el('button', '', `Spar · ${SPAR.POINTS} bond points · 8h`);
    go.addEventListener('click', () => {
      if (!startSparring(m, a.value, b.value, Date.now(), roomOpen(m.castle, 'sparringYard'))) return;
      saveMeta(m);
      this.openBuilding('barracks');
    });
    row.append(a, b, go);
    wrap.append(el('small', '', 'Sparring Yard: two heroes spar while you are away.'), row);
    return wrap;
  }

  private hallPlinths(level: number): HTMLElement {
    const m = this.meta;
    const wrap = el('div', 'hallPlinths');
    for (const c of CALLINGS) {
      const row = el('div', 'hallPlinth');
      const who = m.mentors?.[c];
      const shut = (m.recalled?.[c] ?? 0) > Date.now();
      if (who) {
        const perk = PERKS[who.kind];
        const words = el('div', '');
        words.append(el('b', '', `${UNITS[who.kind]?.name ?? who.kind} · Lv ${levelOfKind(m, who.kind)}`), el('small', '', `${c} mentor${perk ? ` · ${perk.name}` : ''}`));
        const back = el('button', '', 'Recall');
        back.addEventListener('click', () => {
          if (back.dataset.sure !== '1') {
            back.dataset.sure = '1';
            back.dataset.at = String(performance.now());
            back.textContent = 'Sure? Seat shut 7 days';
            return;
          }
          // (FIX-FINGERS: a finger's bounce is no answer)
          if (!answersSure(Number(back.dataset.at), tapAt())) return;
          if (recall(m, c, Date.now())) {
            saveMeta(m);
            this.refresh();
            this.openBuilding('hall');
          }
        });
        row.append(words, back);
      } else row.append(el('small', '', shut ? `The ${c} seat is empty for a while yet (recalled).` : level > 0 ? `Retire ${c === 'arcane' ? 'an' : 'a'} ${c} hero of level 60 or more (from the hero's sheet).` : `Build the Mentors’ Lodge to seat ${c === 'arcane' ? 'an' : 'a'} ${c} mentor.`));
      wrap.append(row);
    }
    return wrap;
  }

  /** A card's Build button, the card's primary (a painted plate): the price and how long it takes; "Building · 4:05" while it goes up;
   *  greyed while the builders are busy elsewhere (a note says where); "Full" at the top. A tap pays and starts the works, and the card
   *  shows the countdown. */
  private buildButton(menu: OrnateMenu, site: BuildSite, cost: number | null, ms: number, affordable: boolean, start: () => boolean): void {
    const on = this.worksOn(site);
    const words = el('span', 'crPrimaryWords');
    let disabled = false;
    // (KEEP-MAP 4: a building not yet raised goes on the plot tapped for it)
    const keep = (this.meta.keep ??= { plots: {} });
    const unplaced = !siteStands(this.meta, site) && !plotOf(keep, site);
    const plot = unplaced && this.placing?.site === site ? this.placing.plot : null;
    if (plot) menuNote(menu.body, `It will stand ${plotWords(plot)}.`).dataset.plot = plot;
    // (LOOSE-ENDS: "Upgrade" on a building that stands, "Build" on one still to raise, `buildVerb`)
    const verb = buildVerb(siteStands(this.meta, site));
    if (on === 'here') {
      words.append(`${verb.going} · `, el('span', 'worksLeft', clockText(worksLeft(this.meta, Date.now()))));
      disabled = true;
    } else if (cost === null) {
      words.append('Full');
      disabled = true;
    } else if (!siteStands(this.meta, site) && siteOffer(this.meta, site)) {
      // (CASTLE-GATES: a building not offered yet says when it is)
      words.append(siteOffer(this.meta, site)!);
      disabled = true;
    } else {
      const time = el('span', 'crTime');
      time.append(medal('clock'), clockText(ms));
      // (CASTLE-GATES: the Sanctum, the first, is free and stands at once)
      if (cost === 0) words.append(`${verb.go} · free`);
      else words.append(`${verb.go} · `, medal('crowns'), String(cost), time);
      disabled ||= on === 'elsewhere' || !affordable;
    }
    const { primary } = menuFoot(menu, {
      back: { word: 'close' },
      primary: {
        label: verb.go,
        disabled,
        onClick: () => {
          if (!start()) return;
          // (KEEP-MAP 4: a new building stands on the plot tapped for it; settleKeep places any other)
          this.placing = null;
          if (plot) placeSite((this.meta.keep ??= { plots: {} }), plot, site);
          settleKeep(this.meta);
          saveMeta(this.meta);
          // (the card goes and the map glides to the plot, where the build plays: `CastleScene.cheer`)
          menu.close();
          this.refresh();
        },
      },
    });
    if (primary) {
      primary.replaceChildren(words);
      primary.setAttribute('aria-label', cost === null ? 'Full' : on === 'here' ? 'Building' : `Build for ${count(cost, 'crown')}, ${clockText(ms)}`);
    }
    if (on === 'elsewhere') {
      const w = this.meta.works!;
      const hint = menuNote(menu.body, `The builders are at the ${siteName(w.id)}: `);
      hint.append(el('span', 'worksLeft', clockText(worksLeft(this.meta, Date.now()))), ' left.');
    }
  }

  private openSheet(kind: string, tab = 'overview'): void {
    this.closeSheet();
    this.sheetUp();
    this.tavern.stop();
    this.camp.stop();
    this.stopSheet = drawHeroSheet(
      $('hmSheetBox'), this.meta, kind,
      () => this.closeSheet(),
      (next, nextTab) => this.openSheet(next, nextTab), tab,
    );
  }

  /** Put the sheet layer up (its content is drawn straight after). MENU-GLITCH: a sheet coming up fresh shows once its pictures
   *  are decoded; one already up and drawn again (a tab, the next hero) stays in view as it is redrawn. */
  private sheetUp(): void {
    const sheet = $('hmSheet');
    const fresh = sheet.hidden && !this.sheetWasUp;
    sheet.hidden = false;
    if (fresh) queueMicrotask(() => void showWhenPainted(sheet));
  }
  /** Whether the sheet was up a moment ago (a redraw closes it and puts it up again in the one step). */
  private sheetWasUp = false;

  private closeSheet(): void {
    // (CASTLE-REMAKE: a castle card is a standard ornate menu, not the sheet: it goes too)
    const castleMenu = this.castleMenu;
    this.castleMenu = null;
    castleMenu?.close();
    // (FIRST-FIVE: the quest log is a standard ornate sheet now: it goes too)
    const logMenu = this.logMenu;
    this.logMenu = null;
    logMenu?.close();
    this.stopSheet?.();
    this.stopSheet = null;
    // (a redraw shuts the sheet and puts it straight back: remembered until the page next draws, so it is not taken for a fresh one)
    if (!$('hmSheet').hidden) {
      this.sheetWasUp = true;
      queueMicrotask(() => (this.sheetWasUp = false));
    }
    $('hmSheet').hidden = true;
    // (CLOSE-SCREENS: the sheet left is emptied, not kept under the page; each opening draws it afresh)
    $('hmSheetBox').replaceChildren();
    this.cardOpen = false;
    this.cardFor = null;
    if (this.isOpen && this.tab === 'heroes') this.tavern.start();
    if (this.isOpen && this.tab === 'battle') this.camp.start();
    if (this.isOpen && this.tab === 'castle') this.castle.start();
  }

  /** A loss's "come back stronger" pointer was tapped (`sim/comeback.ts`): the screen that does it, over the home screen just opened. */
  goTo(go: ComebackGo): void {
    if (go.to === 'armies') return this.openArmies(go.army);
    if (go.to === 'party') return this.go(this.hooks.onParty);
    if (go.to === 'heroes' && go.hero) {
      this.show('heroes');
      // (FIX-FIRST-HOUR: the Hall of Heroes not standing yet, its shut card is the answer: the hero's sheet used to open under it)
      if (!featureOpen(this.meta, 'heroes')) return;
      return this.openSheet(go.hero, go.tab);
    }
    this.show(go.to === 'chests' ? 'battle' : go.to);
  }

  /** The Armies screen, over the home screen (the Battle button, and the unlock moment's way on). */
  openArmies(focus?: string, opts: { centre?: string } = {}): void {
    $('home').hidden = false;
    this.openSub(
      'Armies',
      (body) =>
        drawArmies(body, this.meta, {
          running: this.hooks.runInfo?.() ?? null,
          onContinue: () => this.go(this.hooks.onContinue),
          onFight: (id, tier, auto) => this.go(() => this.hooks.onArmy(id, tier, auto)),
          focus,
          centre: opts.centre,
          onBack: () => this.closeSub(),
          // (WAR-TABLE: the keep at the map's heart opens the Castle)
          onCastle: () => {
            this.closeSub();
            this.show('castle');
          },
          // (HERO-FIELD: the quest board is a bundle by the keep; WAR-TABLE-NOTES: the notes for each quest are gone)
          onQuestBoard: () => this.openQuests('board'),
        }),
      false,
      true,
    );
    // (the cards a new army lit have been seen now: they glow no more the next time)
    if (markSeen(this.meta)) saveMeta(this.meta);
    // (PAUSE-TIPS: the War Room's own explanations, the harder tiers, the first time it is opened with them due)
    offerPageTutorials('armies');
  }

  /** The achievements page; a Claim takes the crowns and stones, saves, and draws the page again. */
  private openAchievements(): void {
    const draw = (b: HTMLElement) =>
      drawAchievements(b, this.meta, (ids) => {
        const paid = ids.reduce((n, id) => n + claimAchievement(this.meta, id), 0);
        if (!paid) return;
        saveMeta(this.meta);
        play('coinClaim');
        b.replaceChildren();
        draw(b);
        this.refresh();
      });
    this.openSub('Achievements', draw);
  }

  /** HERO-FIELD 2: the Hall of Heroes' page, opened from its building beside the keep (the roster's door to it is gone); a claimed set
   *  is saved, and the home screen's numbers drawn again when it closes. */
  openHall(): void {
    play('tap');
    openHall(this.meta, () => saveMeta(this.meta), () => this.refresh());
  }

  /** The codex page; a Claim takes a milestone's crowns and stone, saves, and draws the page again. */
  /** CASTLE-SHOP: Hester's Stall from the Castle page (its header's Shop, or the locked gate's chip), on its first tab. */
  /** KEPT-RELICS: the Reliquary page (from its building's card), with the Relic Altar a tap away. */
  /** The Reliquary (from its building, or the War Council's "Relics"): the king's three sockets, the collection and the Relic Altar; a
   *  change is saved at once and the page redrawn (`then`: what else to redraw). */
  openReliquary(then?: () => void): void {
    const changed = (): void => (saveMeta(this.meta), this.refresh(), then?.());
    openReliquary(this.meta, { onChange: changed, openAltar: () => openAltar(this.meta, changed) });
  }

  /** CASTLE-GATES: a standing building that opens a feature: its card's way to the feature's page, under its picture (the Reliquary's
   *  collection, the Mage Tower's spells, the Eidolon Shrine's Pact Gallery, where the War Horn's choice lives: HORN-QUIET). */
  private gateOpenButton(menu: OrnateMenu, id: SiteId): void {
    const g = gateOfSite(id);
    if (!g || !featureOpen(this.meta, g.feature) || (g.feature === 'relics' && !KEPT_RELICS.on)) return;
    const go = el('button', 'krOpen', GATE_OPEN[g.feature]);
    go.type = 'button';
    go.addEventListener('click', () => (menu.close(), this.openGate(g.feature)));
    menu.body.append(go);
  }

  /** CASTLE-GATES: a feature's page, opened from its building on the Castle map (or the opened card): its home. */
  openGate(f: GateFeature): void {
    if (!featureOpen(this.meta, f)) return this.shutCard(f);
    if (f === 'summoning') return this.show('recruit');
    if (f === 'heroes') return this.show('heroes');
    if (f === 'spells') return this.show('spells');
    if (f === 'relics') return this.openReliquary();
    // (HORN-QUIET: the Shrine's page is the Pact Gallery: the Eidolons, who answers the War Horn, and how full the horn is)
    this.openGallery();
  }

  /** CASTLE-GATES: a fixed site tapped on the map (the Hall of Heroes, the Sanctum): its page when it stands, else its card to build it
   *  (or, before its stars, the shut card). */
  private tapFixed(site: 'heroHall' | 'sanctum'): void {
    const g = gateOfSite(site)!;
    if (featureOpen(this.meta, g.feature)) return site === 'heroHall' ? this.openHall() : this.openGate(g.feature);
    if (this.meta.works?.id === site || gateOffered(this.meta, g.feature)) return this.openBuilding(site);
    this.shutCard(g.feature);
  }

  /** CASTLE-GATES: a shut feature's card (a locked tab or button): its building, and the way to the Castle, the map gliding to its plot. */
  shutCard(f: GateFeature): void {
    openShutCard(this.meta, f, () => {
      this.show('castle');
      this.castle.focusGate(gateOf(f).site);
    });
  }

  /** CASTLE-GATES: a gate building's first level stands: its card (the Reliquary's, the first relic: the sentence, the three, the shards
   *  owed paid and revealed). `then` runs once its card (and any reveal) has gone: QUIET-NOTICES' next notice waits for it. */
  gateBuilt(f: GateFeature, then: () => void = () => {}): void {
    this.refresh();
    if (f !== 'relics') return openOpenedCard(f, () => this.openGate(f), then);
    const owed = payOwed(this.meta);
    saveMeta(this.meta);
    openFirstRelic(this.meta, () => this.openReliquary(), () => {
      if (owed.length) void revealRelics(this.meta).then(() => (saveMeta(this.meta), this.refresh())).finally(then);
      else then();
    });
  }

  openShop(): void {
    openStall(this.meta, () => this.refresh());
  }

  openCodex(): void {
    const draw = (b: HTMLElement) =>
      drawCodex(b, this.meta, (id) => {
        if (!(claimCodex(this.meta, id))) return;
        saveMeta(this.meta);
        play('coinClaim');
        const keep = b.scrollTop;
        b.replaceChildren();
        draw(b);
        b.scrollTop = keep;
        this.refresh();
      }, undefined, (id) => this.hooks.onWatchScene?.(id));
    this.openSub('Codex', draw, false);
    $('hmSub').classList.add('codex');
  }

  private openSub(title: string, draw: (body: HTMLElement) => void, achievements = true, full = false): void {
    $('hmSub').hidden = false;
    // (the armies fill the page between the top bar and the tabs, with no header of their own)
    $('hmSub').classList.toggle('armies', full);
    $('hmSub').classList.remove('codex');
    stopCodex();
    $('hmSubBody').classList.remove('asBody', 'wrBody');
    $('hmSubTitle').textContent = title;
    const body = $('hmSubBody');
    body.replaceChildren();
    draw(body);
    // (MENU-GLITCH: the page shows once its pictures (the armies' lands, say) are decoded, not dark and then filled in)
    void showWhenPainted($('hmSub'));
    // (looking at the achievements clears the badge)
    if (achievements)
      try {
        localStorage.setItem(SEEN, String(this.meta.achievements.length));
      } catch {
        /* private mode: the badge just stays */
      }
    this.refresh();
  }

  private closeSub(): void {
    stopCodex();
    $('hmSub').hidden = true;
    // (CLOSE-SCREENS: the armies, codex or achievements page left is emptied (a codex entry's sheet with it))
    $('hmSubBody').replaceChildren();
    this.hooks.onScene?.();
  }
}

/** A run's last word on the overlook, over the enemy's camp below the heading (clear of the watchtower, the
 *  stall, the party and the plates). It never takes a tap, and fades by itself; a new one replaces the one showing. */
function showDispatch(page: HTMLElement, text: string): void {
  page.querySelector(':scope > .hmDispatch')?.remove();
  const d = el('div', 'hmNote hmDispatch', text);
  d.setAttribute('role', 'status');
  const gone = () => d.remove();
  d.addEventListener('animationend', gone);
  // (the fade's end, or a few seconds when animations do not run)
  setTimeout(gone, 8000);
  page.append(d);
}

