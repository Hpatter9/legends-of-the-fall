// The settings page (#settings): a short list of submenus (Sound, Display and motion, Gameplay, Ruler and Duchess, Save
// and data, Diagnostics, Updates and notes, About), each opening on a tap with a back button. Opened from the home screen
// and the gear in the top bar. The choices are kept in localStorage (legends.settings, the same keys as before the
// submenus); `settings()` is what the rest of the page reads, and `onSettings` tells a module when one changes (the sound's volumes, the frame cap). Nothing here touches the battle.

import { SEVENTH } from './sim/seventh';
import { OLD_STAND_KEY } from './sim/standGone';
import { SCREEN_SHAKE } from './render/juiceRules';
import { OLD_CALAMITY_HINTS, OLD_CALAMITY_KEY } from './sim/calamityGone';
import { OLD_CLIMB_KEY } from './sim/oldClimb';
import { PRIVACY_URL, TERMS_URL } from './storeLinks';
import { shopOn } from './iapView';
import { entitledHere, productById, PRODUCTS } from './iapRules';
/** COSMETICS: Starfall summons' entitlement. */
const STARFALL = 'starfall_summons';
import { diagClear, diagCopy, diagShown } from './diag';
import { glyphWord, medal } from './paintedButton';
import { openTutorialsPage, unreadCount } from './tutorialView';
import { showCopyCode, showLoadCode } from './saveCodeView';
import { DEFAULT_RULER, PAID_RULERS, RULERS, rulerHeld, rulerOf, rulerOwned, type RulerId } from './rulerRules';
import { kingWay } from './sim/kingsOwned';
import { RULER_URLS } from './rulerUrls';
import { DUCHESS_COSMETICS, wornCostume, type DuchessCosmeticId } from './render/duchessRules';
import { closePicker, openPicker } from './settingsPicker';
import { appUpdate, STORE } from './appUpdate';
import { openCredits } from './credits';
import { fetchingRow } from './updateProgress';
import { EARLIER, UPDATES, releaseOf, updatesUnseen } from './updates';
import { NEMESIS } from './sim/nemesis';
import { CUT_MODES, type CutMode } from './tauntCutRules';
import { SLIDER_STEP, curvedVolume } from './render/audioRules';
import { iconText } from './sweepIcons';
import { toastLines } from './achievementsView';
import { fastLockLine, fastOpen } from './sim/speedLock';
import type { DevGift } from './sim/devGrant';
import { ENTRANCE_SETTINGS, type EntranceSetting } from './bossEntranceRules';
import { stopSaves } from './sim/saveGuard';
import { answersSure, tapAt } from './sureRules';
import { buzz, canBuzz } from './buzz';
import { REMINDER_WORDS } from './reminderRules';
import { canRemind, setReminders } from './reminders';
import { REPORT_WORDS } from './reportRules';
import { showReport } from './reportView';

const KEY = 'legends.settings';

export interface Settings {
  /** The player's ruler; cosmetic, shared by every view. */
  ruler: RulerId;
  /** Set once the player picks a ruler in the picker (kept for old saves; the Iron Stag is the default again and stays whoever picked it). */
  rulerPicked?: boolean;
  /** Cosmetic court companions, independent of the battle party. Missing means use the strongest owned heroes. */
  courtHeroes?: string[];
  /** COUNCIL-SORT: the War Council's sort (`councilSortRules.ts`); missing or unknown is Power, checked as it is read (`sortOf`). */
  councilSort?: string;
  /** KEEP-MAP: the castle's map stays in daylight (else it follows the device's clock: dusk from 18:00, night until 06:00). */
  keepDay?: boolean;
  /** SHADOW-SCENES: the scripted scenes as painted panels, as before 0.807.0 (missing or off, a live shadow play; docs/notes/shadow-scenes.md). */
  paintedScenes?: boolean;
  /** Music volume, 0 to 100, heard on the perceptual curve (`sliderGain` in `render/audioRules.ts`). */
  music: number;
  /** Effects volume, 0 to 100, on the same curve. */
  effects: number;
  /** Set once the volumes are saved on the perceptual curve: a save without it has them on the old straight slider, and they are
   *  moved to the curve as they load (`curvedVolume`), keeping the loudness the player chose. */
  volCurve?: boolean;
  /** The fight speed a new fight starts at. */
  speed: 1 | 2;
  /** Whether the screen shakes (and flashes on a crit or a big kill). */
  shake: boolean;
  /** Whether damage numbers pop up. */
  numbers: boolean;
  /** Battery saver: 30 frames a second (60 without it), the canvases at 1.5 device pixels to a CSS pixel, fewer effects (COOL-RUN). The player's own choice: `saverOn()` adds the automatic cool mode. */
  saver: boolean;
  /** BUZZ (`buzzRules.ts`): the phone vibrates on a merge, a hero's ultimate and a boss's fall. */
  buzz: boolean;
  /** REMINDERS (`reminderRules.ts`): the phone tells a player who is away that the builders are done or the stamina full. Off until turned on. */
  reminders: boolean;
  /** Keep the screen on during a fight. */
  awake: boolean;
  /** Whether heroes pipe up in small speech bubbles (hired, placed, a win or a loss, a bit of banter). */
  quips: boolean;
  /** Whether cinematics play by themselves (the opening, a boss's arrival, a hero earned, the summoning). Off (the default since CINE-OFF), they never start, but the codex's Scenes list can still play a seen one. */
  cinematics: boolean;
  /** Whether a hero's ultimate plays its full moment (ULT-CUTIN, docs/notes/battle-hud.md): the fight pauses, a slash of the hero's art crosses
   *  the screen with the ultimate's name and the board dims round the caster. Off, the short one: a quick banner while the fight runs on. */
  ultFull: boolean;
  /** ULT-SHOW (`ultShowRules.ts`): Shorter ultimates, never the long showcase. Off (the default), every ultimate fired by
   *  hand plays it (ULT-EPIC 3; the "Showcase again" choice of every Nth use is gone). */
  ultShort: boolean;
  /** Whether an Eidolon's call plays its full cinematic (EIDOLONS, `eidolonCall.ts`): the horn, the circle, the sky torn open, the figure, the
   *  name and the attack in beats. Off, the short one (about two seconds). An Eidolon's first call always plays in full. */
  eidolonFull: boolean;
  /** KING-FIRST 6: the fight stops entirely while a spell is being aimed (the fan open or a spell waiting for its tile), instead of running
   *  at a quarter pace (`AIM_RATE`). Off by default; on by default for a player who asks the phone for reduced motion. */
  aimPause?: boolean;
  /** KING-FIRST 8: the king stands on a dais behind the heroes' rows (looks only). On unless turned off. */
  kingField?: boolean;
  /** Duchess's equipped unlockable cosmetic accessory. */
  duchessHat: DuchessCosmeticId;
  /** COSMETICS: the summoning in Starfall's look (its card back and burst), when it is owned; missing or off is the classic look. */
  starfall?: boolean;
  /** The Nemesis War's taunt cut-ins (`tauntCutRules.ts`): full, short (the name plate only) or off. A nemesis's first meeting plays in full
   *  unless they are off. */
  nemesisCut: CutMode;
  /** BOSS-ENTRANCE (`bossEntranceRules.ts`): a boss's entrance on its wave: full the first time a save meets it and short after, always
   *  short, or off. */
  bossEntrance: EntranceSetting;
  /** CINE-OFF (the owner, 2026-11-12: "Turn off the cinematics"): set once a save's settings have had the Cinematics switch turned off this
   *  one time; after it the switch is the player's own again (turned back on, it stays on). */
  cineOff?: boolean;
}

/** Whether the phone asks for reduced motion ("Pause while aiming" is on by default for it). */
const calmByDefault = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const DEFAULTS: Settings = { ruler: DEFAULT_RULER, music: 100, effects: 100, volCurve: true, speed: 1, shake: true, numbers: true, saver: false, buzz: true, reminders: false, awake: true, quips: true, cinematics: false, cineOff: true, ultFull: true, ultShort: false, eidolonFull: true, aimPause: calmByDefault(), kingField: true, duchessHat: 'none', nemesisCut: 'full', bossEntrance: 'full' };

/** The settings from what was saved (`raw`, the stored text or null): anything missing or wrong falls back to the default. */
export function parseSettings(raw: string | null): Settings {
  let saved: Partial<Record<keyof Settings, unknown>> = {};
  try {
    const v = raw ? JSON.parse(raw) : {};
    if (v && typeof v === 'object') saved = v;
  } catch {
    /* (not JSON: the defaults) */
  }
  const volume0 = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(100, Math.max(0, Math.round(x))) : d);
  // (a volume saved on the old straight slider keeps its loudness on the new curve: docs/notes/sound-pass.md)
  const volume = (x: unknown, d: number) => {
    const v = volume0(x, d);
    return saved.volCurve === true || typeof x !== 'number' ? v : curvedVolume(v);
  };
  const flag = (x: unknown, d: boolean) => (typeof x === 'boolean' ? x : d);
  const validHat = (x: unknown): DuchessCosmeticId => (typeof x === 'string' && DUCHESS_COSMETICS.some((c) => c.id === x) ? (x as DuchessCosmeticId) : DEFAULTS.duchessHat);
  return {
    // (a saved `the_king` loads as the default, the Iron Stag, quietly: every other setting is kept)
    ruler: rulerOf(saved.ruler).id,
    ...(saved.rulerPicked === true ? { rulerPicked: true } : {}),
    ...(saved.keepDay === true ? { keepDay: true } : {}),
    ...(saved.paintedScenes === true ? { paintedScenes: true } : {}),
    ...(typeof saved.councilSort === 'string' && /^[a-z]{1,16}$/.test(saved.councilSort) ? { councilSort: saved.councilSort } : {}),
    ...(Array.isArray(saved.courtHeroes) ? { courtHeroes: [...new Set(saved.courtHeroes.filter((k): k is string => typeof k === 'string' && k.length > 0))].slice(0,4) } : {}),
    music: volume(saved.music, DEFAULTS.music),
    effects: volume(saved.effects, DEFAULTS.effects),
    volCurve: true,
    speed: saved.speed === 2 ? 2 : 1,
    shake: flag(saved.shake, DEFAULTS.shake),
    numbers: flag(saved.numbers, DEFAULTS.numbers),
    saver: flag(saved.saver, DEFAULTS.saver),
    buzz: flag(saved.buzz, DEFAULTS.buzz),
    reminders: flag(saved.reminders, DEFAULTS.reminders),
    awake: flag(saved.awake, DEFAULTS.awake),
    quips: flag(saved.quips, DEFAULTS.quips),
    // (CINE-OFF: a save from before the switch was turned off for everyone is turned off once, whatever it held; after that it is kept)
    cinematics: saved.cineOff === true ? flag(saved.cinematics, DEFAULTS.cinematics) : false,
    cineOff: true,
    ultFull: flag(saved.ultFull, DEFAULTS.ultFull),
    ultShort: flag(saved.ultShort, DEFAULTS.ultShort),
    eidolonFull: flag(saved.eidolonFull, DEFAULTS.eidolonFull),
    aimPause: flag(saved.aimPause, DEFAULTS.aimPause === true),
    kingField: flag(saved.kingField, true),
    duchessHat: validHat(saved.duchessHat),
    ...(saved.starfall === true ? { starfall: true } : {}),
    nemesisCut: CUT_MODES.includes(saved.nemesisCut as CutMode) ? (saved.nemesisCut as CutMode) : DEFAULTS.nemesisCut,
    bossEntrance: ENTRANCE_SETTINGS.includes(saved.bossEntrance as EntranceSetting) ? (saved.bossEntrance as EntranceSetting) : DEFAULTS.bossEntrance,
    // (HERO-FIELD 2: the roster is gone, and the sort and filters an old save kept for it (`roster`) are no longer read: dropped here)
  };
}

function readSaved(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

let current = parseSettings(readSaved());
const listeners = new Set<(s: Settings) => void>();

/** The settings as they are now. */
export const settings = (): Settings => current;

/** COOL-RUN: the battery saver's numbers are on: the player's own choice, or the automatic cool mode (a phone running hot or a low
 *  battery, `cool.ts`). Every loop and budget asks this, not `settings().saver`, which is only the player's choice. */
let autoCool = false;
export const saverOn = (): boolean => current.saver || autoCool;
/** The automatic cool mode on or off (`cool.ts`): the listeners are told, as for a setting. */
export function setAutoCool(on: boolean): void {
  if (on === autoCool) return;
  autoCool = on;
  for (const fn of listeners) fn(current);
}

/** Calls `fn` with the settings each time one changes (and once now, so it starts right). */
export function onSettings(fn: (s: Settings) => void): void {
  listeners.add(fn);
  fn(current);
}

/** Changes one setting, saves the lot and tells the listeners. */
export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
  current = { ...current, [key]: value };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* (a private window: the choice lasts this visit only) */
  }
  for (const fn of listeners) fn(current);
}

/* -------------------------------------------------------------- the page */

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

let wired = false;

/** The submenus of the page (the owner's ask: the options condensed into a short list of menus that open on a tap). */
export type Page = 'sound' | 'display' | 'gameplay' | 'ruler' | 'data' | 'dev' | 'diag' | 'updates' | 'about' | 'credits' | 'tutorials' | 'report';

/** Each submenu's name and its one-line hint on the top list, in the order shown. */
const PAGES: readonly { id: Page; title: string; hint: string }[] = [
  { id: 'sound', title: 'Sound', hint: 'Music and effects volumes' },
  { id: 'display', title: 'Display and motion', hint: `${SCREEN_SHAKE ? 'Screen shake' : 'Impact flashes'}, damage numbers, battery saver, keep awake` },
  { id: 'gameplay', title: 'Gameplay', hint: 'Fight speed, hero voices, cinematics, ultimate scenes, tips' },
  // (PAUSE-TIPS: its own page, the standard ornate menu, `tutorialView.ts`: every explanation to read again, and Show tips again)
  { id: 'tutorials', title: 'Tutorials', hint: 'Every explanation the game gives, to read when you like; replay the tutorial' },
  { id: 'ruler', title: 'Ruler and Duchess', hint: 'Who rules your keep, and Duchess’s costume' },
  { id: 'data', title: 'Save and data', hint: 'A save code to move your keep to another browser or phone; start over' },
  { id: 'dev', title: 'Developer', hint: 'Crowns, pleas and ravens for testing; unlock all the Eidolons' },
  // (REPORT: a card of its own over the list, `reportView.ts`)
  { id: 'report', ...REPORT_WORDS.row },
  { id: 'diag', title: 'Diagnostics', hint: 'The stops of half a second or more the game has seen on this device, and how fast it draws the scenes' },
  { id: 'updates', title: 'Updates and notes', hint: 'What changed in each version' },
  { id: 'about', title: 'About', hint: 'Version and credits' },
  // (STORE-CREDITS: its own page, the standard ornate menu, `credits.ts`; not a submenu of this list)
  { id: 'credits', title: 'Credits', hint: 'The artists and composers, and the licences their work is under' },
];

/** DEV-PAGE (docs/notes/dev-page.md, the owner's call): the Developer page (free crowns, shards and stones, Unlock all Eidolons), for the
 *  owner's own testing. `false` takes the page and its row out of every build. */
export const DEV_PAGE = true;

/** PLAY-LISTING (docs/notes/play-listing.md, the owner's ask): the Developer page is on the web and in the GitHub release's app alone, never in
 *  a store's build (`__STORE__`, `node build.mjs --store play`). */
export const devPageOn = (store: string, dev = DEV_PAGE): boolean => dev && !store;

/** The submenus a build lists, in order: every build the same but for the Developer page (`devPageOn`). */
export function settingsPages(store: string, dev = DEV_PAGE): readonly (typeof PAGES)[number][] {
  return devPageOn(store, dev) ? PAGES : PAGES.filter((p) => p.id !== 'dev');
}

/** The submenu showing, or null for the top list. */
let page: Page | null = null;

/** Opens the settings page over whatever is showing, at its top list (or at one submenu). */
export function openSettings(at: Page | null = null): void {
  if (!wired) {
    wired = true;
    $('settingsClose').addEventListener('click', closeSettings);
    glyphWord($('settingsClose'));
  }
  page = at;
  draw();
  $('settings').hidden = false;
  // (FIX-UI: the fight's spell nodes stand aside: they floated over the Settings rows, `spellFan.css`)
  document.body.classList.add('settingsUp');
}

export function closeSettings(): void {
  closePicker();
  $('settings').hidden = true;
  document.body.classList.remove('settingsUp');
  // (CLOSE-SCREENS: closed, not kept under the page: each opening draws it afresh)
  $('settingsBody').replaceChildren();
  document.querySelector('#settings header .setBack')?.remove();
}

/** Shows a submenu (or the top list, for null) and scrolls back to the top. */
function go(to: Page | null): void {
  closePicker();
  page = to;
  if (to === 'updates') markUpdatesSeen();
  draw();
  $('settings').scrollTop = 0;
  // (focus the back button in a submenu, or the row that was open on the way back, for keyboards and screen readers)
  const focus = to ? document.querySelector<HTMLElement>('#settings .setBack') : null;
  focus?.focus();
}

/** The rows of the page showing, drawn from the settings as they are now. */
function draw(): void {
  const s = current;
  // (UX-FIXES: a submenu has its "‹ Back" and no second Close beside it)
  $('settingsClose').hidden = page !== null;
  const body = $('settingsBody');
  const title = document.querySelector<HTMLElement>('#settings h2');
  const shown = settingsPages(STORE);
  const at = shown.find((p) => p.id === page);
  if (title) title.textContent = at ? at.title : 'Settings';
  // (LOOSE-ENDS: a submenu's "‹ Back" stands in the header, where the top list's stands, so every Settings screen has its one way back
  // in the same place)
  const header = document.querySelector<HTMLElement>('#settings header');
  header?.querySelector('.setBack')?.remove();
  if (!at) {
    body.replaceChildren(...shown.map(menuRow));
    return;
  }
  header?.append(backRow());
  body.replaceChildren(...pageRows(at.id, s));
}

function pageRows(id: Page, s: Settings): HTMLElement[] {
  switch (id) {
    case 'sound':
      return [volumeRow('Music', 'music', s.music, 'Off turns the music and the ambience off and keeps the effects'), volumeRow('Effects', 'effects', s.effects)];
    case 'display':
      return [
        // (OWNER-LIST D: with the game's screen shake off, `SCREEN_SHAKE`, the row says what it still does: the flashes and the held beat)
        SCREEN_SHAKE
          ? toggleRow('Screen shake', 'Shakes, and flashes white on a crit or a big kill', 'shake', s.shake)
          : toggleRow('Impact flashes', 'A white flash and a held beat on a crit or a big kill', 'shake', s.shake),
        toggleRow('Damage numbers', 'The numbers that pop up when a fighter is hit', 'numbers', s.numbers),
        // (BUZZ: only on a phone that can)
        ...(canBuzz() ? [toggleRow('Vibration', 'The phone buzzes when heroes merge, an ultimate fires or a boss falls', 'buzz', s.buzz)] : []),
        toggleRow('Battery saver', '30 frames a second and a lighter picture. Comes on by itself on a hot phone or a low battery', 'saver', s.saver),
        toggleRow('Keep screen awake', 'The screen stays on while the game is open', 'awake', s.awake),
      ];
    case 'gameplay':
      return [
        speedRow(s.speed),
        // (REMINDERS: the Android app alone can)
        ...(canRemind() ? [remindersRow(s.reminders)] : []),
        toggleRow('Hero voices', 'Heroes speak now and then in a small speech bubble, and Duchess bleats', 'quips', s.quips),
        toggleRow('Cinematics', 'The story scenes at big moments (the films play either way). Off, none play by themselves; the Scenes list in the codex still plays them', 'cinematics', s.cinematics),
        toggleRow('Painted story scenes', 'The story scenes as painted panels. Off, they play as shadow plays before stained glass', 'paintedScenes', s.paintedScenes === true),
        toggleRow('Full ultimate scenes', 'On, the fight pauses as an ultimate fires: the hero slashes across the screen, its name shows and the board dims round the caster. Off, a quick banner while the fight runs on. With Auto on, always the quick banner', 'ultFull', s.ultFull),
        toggleRow('Shorter ultimates', 'On, a hero\'s ultimate never plays its long showcase (the hero seen doing what the ultimate says, about six seconds at x1). Off, every ultimate fired by hand plays its showcase', 'ultShort', s.ultShort),
        // (OWNER-LIST B: the Nemesis War's cut-ins, not while the War is off)
        ...(NEMESIS.on ? [cutRow(s.nemesisCut)] : []),
        entranceRow(s.bossEntrance),
        toggleRow('Pause while aiming', 'On, the fight stops while you aim a spell. Off, it runs at a quarter of its pace until the spell lands or is put back', 'aimPause', s.aimPause === true),
        toggleRow('King on the field', 'On, your king rides a magic disc behind your heroes and casts as each spell goes off. Off, the field is the heroes\' alone', 'kingField', s.kingField !== false),
        toggleRow('Full Eidolon calls', 'On, an Eidolon called by the War Horn plays its whole scene: the horn, the summoning circle, the sky torn open and its attack in beats. Off, a short version of about two seconds. The first call of each Eidolon always plays in full', 'eidolonFull', s.eidolonFull),
        ...storyRows(),
      ];
    case 'ruler':
      // (COSMETICS: Starfall's row where the Shop sells it, or once it is owned)
      return [rulerRow(s.ruler), duchessHatRow(s.duchessHat), ...(entitledHere(STARFALL) || shopOn() ? [starfallRow(s.starfall === true)] : [])];
    case 'data':
      return [saveCodeRow('copy'), saveCodeRow('load'), startOverRow()];
    case 'dev':
      return devPageOn(STORE) ? devRows() : [];
    case 'diag':
      return diagRows();
    case 'updates':
      return updatesRows();
    case 'about':
      return aboutRows();
    case 'credits':
    case 'tutorials':
    case 'report':
      return [];
  }
}

/** A row of the top list: the submenu's name and hint, and a chevron; the Updates row carries a "New" dot when the game's
 *  version has changed since the page was last opened. */
function menuRow(p: (typeof PAGES)[number]): HTMLElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'setting setMenu';
  b.dataset.page = p.id;
  const text = document.createElement('div');
  const name = document.createElement('b');
  name.textContent = p.title;
  if (p.id === 'updates' && updatesNew()) {
    const dot = document.createElement('span');
    dot.className = 'newDot';
    dot.textContent = 'New';
    name.append(' ', dot);
  }
  // (FIRST-HOUR-4: the explanations wait to be read here, and none comes up over the game)
  if (p.id === 'tutorials' && unreadCount()) {
    const dot = document.createElement('span');
    dot.className = 'newDot';
    dot.textContent = `${unreadCount()} new`;
    name.append(' ', dot);
  }
  const em = document.createElement('em');
  em.textContent = p.id === 'about' ? `Version ${releaseOf(__GAME_VERSION__)}` : p.hint;
  text.append(name, em);
  const chevron = document.createElement('span');
  chevron.className = 'setChevron';
  chevron.setAttribute('aria-hidden', 'true');
  chevron.textContent = '›';
  b.append(text, chevron);
  b.addEventListener('click', () => (p.id === 'credits' ? showCredits(b) : p.id === 'tutorials' ? showTutorials(b) : p.id === 'report' ? showReport(b) : go(p.id)));
  return b;
}

/** STORE-CREDITS: the Credits page over Settings; on "‹ Back" the focus returns to what opened it. */
function showCredits(from: HTMLElement): void {
  closePicker();
  // (STORE-DEV: one way back: the sheet's own "‹ Back"; the header's, which would leave Settings, is hidden under it until it closes)
  const close = $('settingsClose');
  const wasHidden = close.hidden;
  close.hidden = true;
  openCredits(() => {
    close.hidden = wasHidden;
    if (from.isConnected) from.focus();
  });
}

/** PAUSE-TIPS: the Tutorials page over Settings, as the Credits page is; on "‹ Back" the focus returns to what opened it. */
function showTutorials(from: HTMLElement): void {
  closePicker();
  const close = $('settingsClose');
  const wasHidden = close.hidden;
  close.hidden = true;
  openTutorialsPage(() => {
    close.hidden = wasHidden;
    if (from.isConnected) from.focus();
  });
}

/** The back button at the top of a submenu, back to the top list. */
function backRow(): HTMLElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'setBack';
  b.textContent = '‹ Back';
  glyphWord(b);
  b.setAttribute('aria-label', 'Back to Settings');
  b.addEventListener('click', () => {
    const from = page;
    go(null);
    document.querySelector<HTMLElement>(`#settingsBody .setMenu[data-page="${from}"]`)?.focus();
  });
  return b;
}

/* ---------------------------------------------------- updates and notes */

const SEEN_KEY = 'legends.updatesSeen';

/** Whether the game's version is one the Updates page has not been opened on. */
function updatesNew(): boolean {
  let seen: string | null = null;
  try {
    seen = localStorage.getItem(SEEN_KEY);
  } catch {
    /* (storage blocked: shown as new) */
  }
  return updatesUnseen(seen, __GAME_VERSION__);
}

function markUpdatesSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, releaseOf(__GAME_VERSION__));
  } catch {
    /* (a private window: the dot shows again next visit) */
  }
  refreshUpdatesDot();
}

/** Puts the small "New" dot on the gear while the Updates page has news (called at start and when the page is opened). */
export function refreshUpdatesDot(): void {
  const news = updatesNew();
  for (const id of ['gear', 'hmGear']) document.getElementById(id)?.classList.toggle('hasNews', news);
}

/** A day as "29 October 2026". */
function dayOf(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d} ${months[m - 1]} ${y}`;
}

/** The releases newest first, each a card with its lines; the older ranges fold into "Earlier updates". */
function updatesRows(): HTMLElement[] {
  const card = (version: string, when: string | undefined, title: string, lines: readonly string[]): HTMLElement => {
    const c = document.createElement('article');
    c.className = 'setting update';
    const head = document.createElement('div');
    const b = document.createElement('b');
    b.textContent = title;
    const em = document.createElement('em');
    em.textContent = when ? `Version ${version} · ${when}` : `Version ${version}`;
    head.append(b, em);
    const ul = document.createElement('ul');
    for (const line of lines) {
      const li = document.createElement('li');
      li.textContent = line;
      ul.append(li);
    }
    c.append(head, ul);
    return c;
  };
  const rows = UPDATES.map((u) => card(u.version, u.date && dayOf(u.date), u.title, u.notes));
  const earlier = document.createElement('details');
  earlier.className = 'setting earlier';
  const summary = document.createElement('summary');
  summary.textContent = 'Earlier updates';
  earlier.append(summary);
  for (const e of EARLIER) {
    const p = document.createElement('p');
    const b = document.createElement('b');
    b.textContent = `${e.from} to ${e.to}${e.when ? ` · ${e.when}` : ''}`;
    p.append(b, document.createTextNode(e.summary));
    earlier.append(p);
  }
  // (UPDATE-PROGRESS: a new version on its way says how far it has come, here alone)
  return [fetchingRow(), ...rows, earlier];
}

/** About: the game's name, its version and where the art and sound come from. */
function aboutRows(): HTMLElement[] {
  const [name] = row('Legends of the Last Keep', `Version ${__GAME_VERSION__}`);
  const [credits] = row(
    'Credits',
    'Most of the art is painted for the game; the battlefields and some small pieces come from free pixel-art packs (most from Craftpix). The music is written for the game, and the sound effects are made in it or recorded. Every source, and the licence it is under, is named on the Credits page.',
  );
  // (STORE-CREDITS: the line points to the page, and opens it)
  const open = document.createElement('button');
  open.type = 'button';
  open.textContent = 'Credits';
  open.addEventListener('click', () => showCredits(open));
  credits.append(open);
  // (STORE-KIT: the privacy policy, the page the store listing points to; it opens in the phone's browser)
  const [privacy, privacyText] = row('Privacy policy', 'No accounts, no ads, no analytics: your progress stays on this phone. The Play version\u2019s Shop uses Google Play and RevenueCat for purchases. ');
  const pa = document.createElement('a');
  pa.href = PRIVACY_URL;
  pa.target = '_blank';
  pa.rel = 'noopener';
  pa.textContent = 'Read the privacy policy';
  privacyText.lastElementChild?.append(pa);
  // (TERMS-PAGE: the terms of service the store listing points to, beside it, opened the same way)
  const [terms, termsText] = row('Terms of Service', 'Purchases are a licence to use them in the game, refunds follow the store\u2019s rules and your rights. ');
  const ta = document.createElement('a');
  ta.href = TERMS_URL;
  ta.target = '_blank';
  ta.rel = 'noopener';
  ta.textContent = 'Read the terms';
  termsText.lastElementChild?.append(ta);
  const rows = [name, credits, privacy, terms];
  const up = appUpdate(); // (the app only: a newer release was found at start)
  if (up) {
    const [r, text] = row('Update available', `Version ${up.version} is out. `);
    const a = document.createElement('a');
    a.href = up.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Get the new version';
    text.lastElementChild?.append(a);
    rows.unshift(r);
  }
  return rows;
}

/** WAVE-DELAY (`diagRules.ts`): the stops the game has seen on this device, newest first, with a button to copy them (to send to
 *  whoever is looking into a slow fight) and one to empty the list. */
function diagRows(): HTMLElement[] {
  const [head] = row('Stops seen', 'Each time the game stood still for half a second or more: when, for how long, where in a fight, and what it had just begun. The last thirty are kept on this device only, and before them how many frames a second the last few shadow plays held.');
  const copy = document.createElement('button');
  copy.textContent = 'Copy';
  copy.addEventListener('click', () => {
    void diagCopy().then((ok) => (copy.textContent = ok ? 'Copied' : 'Select the text below'));
  });
  const clear = document.createElement('button');
  clear.textContent = 'Clear';
  clear.addEventListener('click', () => {
    diagClear();
    draw();
  });
  head.append(copy, clear);
  const list = document.createElement('pre');
  list.className = 'diagList';
  list.textContent = diagShown();
  return [head, list];
}

/** DEV-PAGE: the page's handlers (`main.ts` sets them: they hold the save, save it and redraw). Each returns a line saying what it did. */
let devGrantFn: ((what: DevGift, n: number) => string) | null = null;
let devEidolonsFn: (() => string) | null = null;
export function onDevGrant(fn: (what: DevGift, n: number) => string): void {
  devGrantFn = fn;
}
export function onDevEidolons(fn: () => string): void {
  devEidolonsFn = fn;
}

/** DEV-PAGE: the Developer page's rows: crowns, shards of every hero and summoning stones, a hundred or a thousand a tap (the old developer
 *  grant), and Unlock all Eidolons. Each tap says what it did, in the row's line and a toast. */
function devRows(): HTMLElement[] {
  const said = (text: HTMLElement, line: string | undefined) => {
    if (!line) return;
    text.querySelector('em')!.textContent = line;
    toastLines([line]);
  };
  const gifts: [DevGift, string, string][] = [
    ['crowns', 'Crowns', 'Free crowns for testing'],
    ['shards', 'Pleas and oaths', 'Replies from every hero: one not owned may answer your call, a full one turns them to crowns'],
    ['stones', 'Ravens', 'Free ravens for the Rookery'],
  ];
  const rows = gifts.map(([what, title, hint]) => {
    const [r, text] = row(title, hint);
    const pair = document.createElement('div');
    pair.className = 'pair';
    for (const n of [100, 1000]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `+${n}`;
      b.setAttribute('aria-label', `Add ${n} ${title.toLowerCase()}`);
      b.addEventListener('click', () => said(text, devGrantFn?.(what, n)));
      pair.append(b);
    }
    r.append(pair);
    return r;
  });
  const [r, text] = row('Unlock all Eidolons', 'Binds every one as its chain would: each answers the War Horn, and the Rookery and Pact Gallery show them bound');
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'devEidolons';
  b.textContent = 'Unlock';
  b.addEventListener('click', () => said(text, devEidolonsFn?.()));
  // (in the grants' holder, so it wears their framed look)
  const one = document.createElement('div');
  one.className = 'pair';
  one.append(b);
  r.append(one);
  return [...rows, r];
}

function row(title: string, hint: string): [HTMLElement, HTMLElement] {
  const r = document.createElement('div');
  r.className = 'setting';
  const text = document.createElement('div');
  const b = document.createElement('b');
  b.textContent = title;
  const em = document.createElement('em');
  em.textContent = hint;
  text.append(b, em);
  r.append(text);
  return [r, text];
}

/** The ruler: one compact row with the current ruler's portrait and name; its button opens the picker of them all
 *  (`settingsPicker.ts`), which saves to the same `ruler` setting. */
function rulerRow(value: RulerId): HTMLElement {
  const ruler = rulerOf(value);
  const [r] = row('Ruler', `${ruler.name} · ${ruler.role}`);
  r.classList.add('rulerRow');
  r.style.setProperty('--ruler-colour', ruler.colour);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'rulerOpen';
  b.setAttribute('aria-haspopup', 'dialog');
  b.setAttribute('aria-label', `Ruler: ${ruler.name}, ${ruler.role}. Change`);
  const picture = rulerPortrait(ruler.id);
  const label = document.createElement('span');
  label.append('Change', medal('g-down'));
  b.append(picture, label);
  b.addEventListener('click', () =>
    openPicker(
      {
        title: 'Choose your ruler',
        hint: 'Choose who rules your keep. Each leads a school of the king\u2019s spells.',
        listClass: 'rulerChoices',
        // (COSMETICS: a bought ruler is listed once owned, or while the Shop sells it, locked until bought; a build with no Shop never shows one)
        options: RULERS.filter((x) => !PAID_RULERS[x.id] || rulerOwned(x.id) || (shopOn() && PRODUCTS.some((p) => p.entitlements?.includes(PAID_RULERS[x.id]!) && p.ready))).map((x) => ({
          id: x.id,
          on: x.id === value,
          // (KING-FIRST 4: a free king not yet won is shown locked, with how it is won)
          locked: !rulerHeld(x.id),
          className: 'rulerChoice',
          fill: (c) => {
            c.style.setProperty('--ruler-colour', x.colour);
            const way = PAID_RULERS[x.id] ? 'In the Shop' : (kingWay(x.id, x.female) ?? 'Not yet won');
            c.setAttribute('aria-label', `${x.name}, ${x.role}${rulerHeld(x.id) ? '' : `, ${way}`}`);
            c.title = x.detail;
            const name = document.createElement('b');
            name.textContent = x.name;
            const role = document.createElement('small');
            role.textContent = rulerHeld(x.id) ? x.role : way;
            c.append(rulerPortrait(x.id), name, role);
          },
        })),
        onPick: (id) => {
          setSetting('rulerPicked', true);
          setSetting('ruler', id as RulerId);
          draw();
          (document.querySelector('.rulerOpen') as HTMLElement | null)?.focus();
        },
      },
      b,
    ),
  );
  r.append(b);
  return r;
}

/** A ruler's portrait: the first frame of their sheet. */
function rulerPortrait(id: RulerId): HTMLElement {
  const picture = document.createElement('span');
  picture.className = 'rulerPortrait';
  picture.style.backgroundImage = `url("${RULER_URLS[id]}")`;
  picture.setAttribute('aria-hidden', 'true');
  return picture;
}

function volumeRow(title: string, key: 'music' | 'effects', value: number, offHint = 'Off'): HTMLElement {
  const [r] = row(title, value === 0 ? offHint : `${value}%`);
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '100';
  slider.step = String(SLIDER_STEP);
  slider.value = String(value);
  slider.dataset.volume = key;
  slider.setAttribute('aria-label', `${title} volume`);
  const readout = r.querySelector('em')!;
  // (the volume follows the slider as it moves, so it can be set by ear; the settings are not ducked under the music)
  slider.addEventListener('input', () => {
    readout.textContent = slider.value === '0' ? offHint : `${slider.value}%`;
    setSetting(key, Number(slider.value));
  });
  r.append(slider);
  return r;
}

/** SPEED-LOCK: whether the save has the faster speeds open, and the shut row's words (read from the stored save, as Duchess's looks are;
 *  a save that cannot be read counts as shut: the fight's own button is the rule, this row only its echo). */
function fastSpeeds(): { open: boolean; line: string } {
  try {
    const raw = localStorage.getItem('legends.meta');
    const m = { armies: (raw ? JSON.parse(raw).armies : null) ?? {} };
    return { open: fastOpen(m), line: fastLockLine(m) };
  } catch {
    return { open: false, line: fastLockLine({ armies: {} }) };
  }
}

function speedRow(value: 1 | 2): HTMLElement {
  const fast = fastSpeeds();
  const [r] = row('Fight speed', fast.open ? 'The speed a fight starts at (the speed button in the fight changes it, and is remembered)' : fast.line);
  const pair = document.createElement('div');
  pair.className = 'pair';
  for (const n of [1, 2] as const) {
    const b = document.createElement('button');
    b.textContent = `×${n}`;
    // (shut, ×1 is the speed whatever was picked before)
    const on = fast.open ? n === value : n === 1;
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('on', on);
    b.disabled = !fast.open && n === 2;
    b.addEventListener('click', () => {
      setSetting('speed', n);
      draw();
    });
    pair.append(b);
  }
  r.append(pair);
  return r;
}

/** The Nemesis War: the taunt cut-ins, full, short or off. */
function cutRow(value: CutMode): HTMLElement {
  const [r] = row('Nemesis cut-ins', 'Full: a named foe taunts your heroes before its wave, and the hero it names answers. Short: its name plate only. A nemesis’s first meeting always plays in full unless they are off');
  const pair = document.createElement('div');
  // (RELEASE-AUDIT-ART: three choices beside the words squeezed them to a word a line at 393 wide; they sit under them instead)
  pair.className = 'pair wide';
  for (const n of CUT_MODES) {
    const b = document.createElement('button');
    b.textContent = n === 'full' ? 'Full' : n === 'short' ? 'Short' : 'Off';
    b.setAttribute('aria-pressed', String(n === value));
    b.classList.toggle('on', n === value);
    b.addEventListener('click', () => {
      setSetting('nemesisCut', n);
      draw();
    });
    pair.append(b);
  }
  r.append(pair);
  return r;
}

/** BOSS-ENTRANCE: "Boss entrances: Full / Short / Off". */
function entranceRow(value: EntranceSetting): HTMLElement {
  const [r] = row('Boss entrances', 'Full: the first time you meet a boss, and every time you meet a run\'s final boss, it walks out onto the field, shows off and is named, about seven seconds. Short: its name and a shake only. A tap skips either');
  const pair = document.createElement('div');
  pair.className = 'pair wide';
  for (const n of ENTRANCE_SETTINGS) {
    const b = document.createElement('button');
    b.textContent = n === 'full' ? 'Full' : n === 'short' ? 'Short' : 'Off';
    b.setAttribute('aria-pressed', String(n === value));
    b.classList.toggle('on', n === value);
    b.addEventListener('click', () => {
      setSetting('bossEntrance', n);
      draw();
    });
    pair.append(b);
  }
  r.append(pair);
  return r;
}

function toggleRow(title: string, hint: string, key: 'shake' | 'numbers' | 'saver' | 'buzz' | 'awake' | 'quips' | 'cinematics' | 'ultFull' | 'ultShort' | 'eidolonFull' | 'aimPause' | 'kingField' | 'paintedScenes', value: boolean): HTMLElement {
  const [r] = row(title, hint);
  const b = document.createElement('button');
  b.className = value ? 'toggle on' : 'toggle';
  b.textContent = value ? 'On' : 'Off';
  b.setAttribute('aria-pressed', String(value));
  b.addEventListener('click', () => {
    setSetting(key, !value);
    // (turned on, it says so in its own way)
    if (key === 'buzz' && !value) buzz('merge');
    draw();
  });
  r.append(b);
  return r;
}

/** REMINDERS: on, the phone asks the player first; refused, the switch stays off and the row says where to allow it. */
function remindersRow(value: boolean): HTMLElement {
  const [r, text] = row(REMINDER_WORDS.row, REMINDER_WORDS.hint);
  const b = document.createElement('button');
  b.className = value ? 'toggle on' : 'toggle';
  b.textContent = value ? 'On' : 'Off';
  b.setAttribute('aria-pressed', String(value));
  b.addEventListener('click', () => {
    b.disabled = true;
    void setReminders(!value).then((on) => {
      if (on !== value) return draw();
      b.disabled = false;
      text.querySelector('em')!.textContent = REMINDER_WORDS.refused;
    });
  });
  r.append(b);
  return r;
}

function getDuchessMeta(): { duchessTaps?: number; duchessLucky?: boolean; duchessHay?: boolean } {
  try {
    const raw = localStorage.getItem('legends.meta');
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return {};
}

/** COSMETICS: the summoning's look, Classic or Starfall (bought in the Shop); Classic is always there to turn it off. */
function starfallRow(on: boolean): HTMLElement {
  const owned = entitledHere(STARFALL);
  const [r] = row('Rookery look', owned ? 'Starfall: the ravens’ cards and their burst in violet and gold' : 'Starfall ravens: in the Shop');
  const pair = document.createElement('div');
  pair.className = 'pair';
  for (const [label, value] of [['Classic', false], ['Starfall', true]] as const) {
    const b = document.createElement('button');
    b.textContent = label;
    const chosen = owned ? on === value : !value;
    b.setAttribute('aria-pressed', String(chosen));
    b.classList.toggle('on', chosen);
    b.disabled = value && !owned;
    b.addEventListener('click', () => {
      setSetting('starfall', value);
      draw();
    });
    pair.append(b);
  }
  r.append(pair);
  return r;
}

/** Duchess's costume: one row with the one she wears; its button opens a picker of them all (locked ones say how to unlock). */
function duchessHatRow(value: DuchessCosmeticId): HTMLElement {
  const meta = getDuchessMeta();
  // (COSMETICS: what she wears now: a bought costume no longer hers shows as none)
  const worn = DUCHESS_COSMETICS.find((c) => c.id === wornCostume(value, meta)) ?? DUCHESS_COSMETICS[0];
  const [r] = row('Duchess costume', worn.name);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'costumeOpen';
  b.setAttribute('aria-haspopup', 'dialog');
  b.setAttribute('aria-label', `Duchess costume: ${worn.name}. Change`);
  b.append('Change', medal('g-down'));
  b.addEventListener('click', () =>
    openPicker(
      {
        title: 'Duchess’s costume',
        hint: 'What people have hung on her.',
        listClass: 'costumeChoices',
        // (COSMETICS: a bought costume is listed once it is owned, or while the Shop sells it; a build with no Shop, or a costume not yet on
        //  sale, never shows one it can't buy)
        options: DUCHESS_COSMETICS.filter((c) => !c.entitlement || c.unlocked(meta) || (shopOn() && !!productById(`look_duchess_${c.id}`)?.ready)).map((c) => {
          const unlocked = c.unlocked(meta);
          // (DUCHESS-EIDOLON: a bought one is being painted again on her: still listed as theirs, and not to be put on yet)
          const anew = !!c.entitlement && SEVENTH.on;
          return {
            id: c.id,
            on: c.id === value,
            locked: !unlocked || anew,
            className: 'costumeChoice',
            fill: (o: HTMLButtonElement) => {
              const name = document.createElement('b');
              iconText(name, unlocked ? c.name : `${c.name} 🔒`);
              const desc = document.createElement('small');
              desc.textContent = anew ? 'Yours. It is being made anew.' : unlocked ? c.desc : c.entitlement ? 'In the Shop' : `To unlock: ${c.hint}`;
              o.append(name, desc);
            },
          };
        }),
        onPick: (id) => {
          setSetting('duchessHat', id as DuchessCosmeticId);
          draw();
          (document.querySelector('.costumeOpen') as HTMLElement | null)?.focus();
        },
      },
      b,
    ),
  );
  r.append(b);
  return r;
}

/** THE FALL (docs/notes/the-fall.md): the intro and the first fight, to see again; from the camp only (a run going on is not left for them). */
let story: { intro: () => void; fall: () => void; here: () => boolean } | null = null;
export const onStoryAgain = (fns: typeof story): void => void (story = fns);
function storyRows(): HTMLElement[] {
  if (!story) return [];
  const here = story.here();
  const one = (title: string, hint: string, word: string, go: () => void): HTMLElement => {
    const [r] = row(title, here ? hint : `${hint}. From the camp only`);
    const b = document.createElement('button');
    b.textContent = word;
    b.disabled = !here;
    b.addEventListener('click', () => {
      closeSettings();
      go();
    });
    r.append(b);
    return r;
  };
  return [one('The intro', 'The film the game opens with', 'Watch', () => story!.intro()), one('The last keep but one', 'The night another king fell. It pays nothing and costs nothing', 'Play', () => story!.fall())];
}

/** The saves "Start over" wipes: the meta (heroes, crowns, castle, armies, gear, chests), every run in progress (the
 *  ordinary one, a quest battle's, the Muster's and the Long Road's own slots), the tips, the tavern's camera and what the achievements page
 *  has shown. The settings (volume, speed and the rest) and the sound switch are kept. */
// (STAND-GONE, CALAMITY-GONE: the old spire's, the Last Stand's and the Calamity's old slots (and the Calamity map's hint) stay on the list,
// so Start over wipes one never settled and an old save code still carries it, to be paid on its first load: `oldClimb.ts`, `standGone.ts`,
// `calamityGone.ts`)
export const SAVE_KEYS = ['legends.meta', 'legends.run', OLD_CLIMB_KEY, OLD_STAND_KEY, OLD_CALAMITY_KEY, 'legends.questRun', 'legends.muster', 'legends.road', 'legends.roadStones', 'legends.tips', 'lotf-achievements-seen', OLD_CALAMITY_HINTS[0], 'lotf.tavern.cam', 'lotf-army-shown'];
/** START-OVER-FIX: what Start over wipes: the saves, and the device's record of what this game has shown (the notices owed, the heroes'
 *  arrivals, the war table's ranks, the quest board's stamps, the tips) so the new game starts as a new game does. Settings, sound, the
 *  updates read and purchases stay. */
export const WIPE_KEYS = [...SAVE_KEYS, 'legends.notices', 'legends.heroStatues', 'legends.tableRanks', 'legends.boardStamps', 'legends.homeTip', 'legends.altarHelp', 'legends.ctxResume', 'legends.meta.unreadable', 'legends.run.unreadable', 'legends.meta.unreadable.left'];
/** FIX-SAVES: the device's record of what the keep here has been shown (the notices owed to it, its heroes' arrivals, its war table's
 *  ranks, its quest board's stamps). A save code does not carry them, and they are the old keep's, not the loaded one's: Load save code
 *  clears them, so the keep loaded is not shown the old keep's notices. (An unreadable save kept aside stays: it is the player's.) */
export const SHOWN_KEYS = ['legends.notices', 'legends.heroStatues', 'legends.tableRanks', 'legends.boardStamps'];

/** IPHONE-SAVES: the save code's two rows, each opening its standard card (`saveCodeView.ts`): copy this keep's code, or load one in its
 *  place (the ruler chosen travels with it, set here if it is one of the game's). */
function saveCodeRow(which: 'copy' | 'load'): HTMLElement {
  const [r] = which === 'copy'
    ? row('Copy save code', 'Your whole keep as a code, to carry it to another browser or phone (Safari, an installed game, a new phone)')
    : row('Load save code', 'Paste a code from another browser or phone. It replaces the keep here');
  const b = document.createElement('button');
  b.type = 'button';
  b.className = which === 'copy' ? 'saveCodeCopy' : 'saveCodeLoad';
  b.textContent = which === 'copy' ? 'Copy' : 'Load';
  b.addEventListener('click', () => {
    if (which === 'copy') void showCopyCode(SAVE_KEYS, current.ruler, b);
    else
      showLoadCode(SAVE_KEYS, (ruler) => {
        if (RULERS.some((x) => x.id === ruler)) setSetting('ruler', ruler as RulerId);
      }, b, SHOWN_KEYS);
  });
  r.append(b);
  return r;
}

/** Wipe every save and load the page again as a new game (Settings' Start over, and the card of a game that could not start).
 *  START-OVER-FIX: saves stop first, or the page's save as it is put away for the reload wrote the old game straight back. */
export function startOver(): void {
  stopSaves();
  for (const k of WIPE_KEYS)
    try {
      localStorage.removeItem(k);
    } catch {
      /* storage blocked: nothing saved to wipe */
    }
  location.reload();
}

/** Start over: wipe every save and reload to a fresh game. Two taps, the second within a few seconds, so it can't happen by a slip. */
function startOverRow(): HTMLElement {
  const [r] = row('Start over', 'Wipes all progress: heroes, crowns, castle, armies and relics. Settings stay.');
  const b = document.createElement('button');
  b.className = 'danger';
  b.textContent = 'Start over';
  let armed = 0;
  let askedAt = 0;
  b.addEventListener('click', () => {
    if (Date.now() - armed > 4000) {
      armed = Date.now();
      askedAt = performance.now();
      b.textContent = 'Sure? Tap again';
      setTimeout(() => {
        if (Date.now() - armed >= 4000) b.textContent = 'Start over';
      }, 4100);
      return;
    }
    // (FIX-FINGERS: a finger's bounce is no answer: it wiped the keep before the question could be read)
    if (answersSure(askedAt, tapAt())) startOver();
  });
  r.append(b);
  return r;
}
