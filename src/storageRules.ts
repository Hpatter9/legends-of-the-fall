// IPHONE-SAVES (docs/notes/iphone-saves.md): where the game is being played, and whether it can keep its progress there. The owner: "Why do
// people who try it from iPhone (not an install) have to start over every time they play?" A game opened from a link inside Instagram,
// Facebook, Snapchat and the like runs in that app's own browser, which may forget the site's storage when it closes; Private Browsing
// forgets it when the tab closes; and Safari clears a site's storage after seven days without a visit unless the game is on the home
// screen. So, on load, the player is told: in an app's browser (or with storage that will not hold a write) one card, "Your progress may
// not be kept here"; in plain Safari, not installed, a gentler tip about Add to Home Screen, once.
// Pure rules: no Pixi, no DOM. The page (`storageNotice.ts`) reads the user agent and the flags and hands them here.

/** What the page knows of where it runs. */
export interface BrowserFlags {
  /** `navigator.userAgent`. */
  ua: string;
  /** `navigator.maxTouchPoints` (an iPad on iPadOS 13 and later says "Macintosh" in its user agent; its touch screen gives it away). */
  touchPoints?: number;
  /** Opened from the home screen: `matchMedia('(display-mode: standalone)')` or Safari's own `navigator.standalone`. */
  standalone: boolean;
}

/** Where the game is being played. */
export type Browsing =
  /** An app's own browser on an iPhone or iPad (Instagram, Facebook, Snapchat...): its storage may not outlast it. */
  | 'iosInApp'
  /** Safari on an iPhone or iPad, not opened from the home screen: kept, but cleared after seven days without a visit. */
  | 'iosSafari'
  /** Another browser on an iPhone or iPad (Chrome, Firefox, Edge...). */
  | 'iosOther'
  /** Opened from the home screen (any device). */
  | 'installed'
  /** Anywhere else. */
  | 'other';

/** The apps whose own browsers say so in the user agent, and the name to give the player. Checked in order: Messenger before Facebook. */
export const IN_APP: readonly { re: RegExp; name: string }[] = [
  { re: /MessengerForiOS|FBAN\/Messenger|\bMessenger\b/, name: 'Messenger' },
  { re: /Instagram/, name: 'Instagram' },
  { re: /FBAN|FBAV|FB_IAB|FBIOS|\[FB/, name: 'Facebook' },
  { re: /Snapchat/, name: 'Snapchat' },
  { re: /Discord/, name: 'Discord' },
  { re: /musical_ly|BytedanceWebview|TikTok|Bytedance/, name: 'TikTok' },
  { re: /Twitter/, name: 'X' },
  { re: /LinkedInApp/, name: 'LinkedIn' },
  { re: /MicroMessenger/, name: 'WeChat' },
  { re: /\bLine\//, name: 'LINE' },
  { re: /KAKAOTALK/i, name: 'KakaoTalk' },
  { re: /Pinterest/, name: 'Pinterest' },
  { re: /\bGSA\//, name: 'the Google app' },
  { re: /Reddit/, name: 'Reddit' },
];

/** Other iPhone browsers, which carry Safari's word in their user agent too. */
const IOS_OTHER = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|YaBrowser|DuckDuckGo/;

/** Whether the device is an iPhone, iPad or iPod (an iPad that says it is a Mac counted, by its touch screen). */
export function isIOS(f: Pick<BrowserFlags, 'ua' | 'touchPoints'>): boolean {
  return /iPhone|iPad|iPod/.test(f.ua) || (/Macintosh/.test(f.ua) && (f.touchPoints ?? 0) > 1);
}

/** The app whose own browser this is (by its user agent), or null. An iPhone browser with no "Safari/" in its user agent at all is an app's
 *  web view too (a bare WKWebView leaves the word out), named "an app". */
export function inAppName(f: Pick<BrowserFlags, 'ua' | 'touchPoints'>): string | null {
  const hit = IN_APP.find((a) => a.re.test(f.ua));
  if (hit) return hit.name;
  return isIOS(f) && !/Safari\//.test(f.ua) ? 'an app' : null;
}

/** Where the game is being played. Opened from the home screen comes first: an installed web app on an iPhone has no "Safari/" in its user
 *  agent either, and is the one place its progress is kept for good. */
export function browsingOf(f: BrowserFlags): Browsing {
  if (f.standalone) return 'installed';
  if (!isIOS(f)) return 'other';
  if (inAppName(f)) return 'iosInApp';
  return IOS_OTHER.test(f.ua) ? 'iosOther' : 'iosSafari';
}

/** What the player is told as the game loads: 'keepElsewhere' (the card: progress may not be kept here), 'homeScreen' (the gentle tip, once)
 *  or nothing. `canHold`: a test write to the storage was read back; `tipSeen`: the tip has been shown on this device before. */
export type StorageNotice = 'keepElsewhere' | 'homeScreen' | null;
export function noticeFor(b: Browsing, canHold: boolean, tipSeen: boolean): StorageNotice {
  if (!canHold || b === 'iosInApp') return 'keepElsewhere';
  if (b === 'iosSafari' && !tipSeen) return 'homeScreen';
  return null;
}

/** Where the gentle tip is remembered as shown (one key, outside the save: it is the device's, and Start over leaves it). */
export const HOME_TIP_KEY = 'legends.homeTip';
/** The key a test write goes to (removed at once). */
export const PROBE_KEY = 'legends.probe';

/** Whether the storage holds a write: a value written, read back the same and removed. False when any step throws (storage switched off,
 *  Safari's "Block All Cookies") or the value does not come back. FIX-SAVES 3: a storage that is only full holds what is in it, the keep too
 *  (the player was told of a private window, and to open the game elsewhere): that is said by the first save it refuses, `saveNotice.ts`.
 *  One that calls itself full with nothing in it holds nothing (an old iPhone's Private Browsing). `isFull` tells a full storage's error. */
export function canHold(store: Pick<Storage, 'setItem' | 'getItem' | 'removeItem'> & { readonly length?: number }, value = String(Date.now()), isFull: (e: unknown) => boolean = () => false): boolean {
  try {
    store.setItem(PROBE_KEY, value);
    const back = store.getItem(PROBE_KEY);
    store.removeItem(PROBE_KEY);
    return back === value;
  } catch (e) {
    return isFull(e) && (store.length ?? 0) > 0;
  }
}

/** The words of each notice (the test reads them). `app` is the app's name for the card's first line, when it is known. */
export const STORAGE_WORDS = {
  keepElsewhere: {
    eyebrow: 'The Keep’s records',
    title: 'Your progress may not be kept here',
    ios: 'Your progress may not be kept here. Open this page in Safari and tap Share → Add to Home Screen to keep your keep.',
    other: 'Your progress may not be kept here. Open this page in your phone’s own browser, outside a private window, to keep your keep.',
    inApp: (app: string): string => `You opened the game inside ${app === 'an app' ? 'an app’s own browser' : `${app}’s own browser`}, which may forget the game each time it closes.`,
    howTo: 'In most apps, the ••• or Share menu has Open in Safari (or Open in browser). Copy the link to paste it there yourself.',
    noStore: 'This browser is not letting the game save (a private window, or website data blocked: on iPhone, Settings → Safari → Block All Cookies), so everything is lost when it closes.',
    copy: 'Copy the link',
    copied: 'Link copied',
    copyFailed: 'Copy it from the address bar',
  },
  homeScreen: {
    eyebrow: 'A tip for iPhone',
    title: 'Keep your keep',
    lines: [
      // (IPHONE-MEMORY: the director's line, in the one card)
      'Your keep is kept on this phone for seven days between visits unless the game is on your Home Screen.',
      'Tap Share → Add to Home Screen and play from there: your progress is kept for good, and the game opens full screen.',
      'To carry your keep to another browser or phone, copy its save code in Settings → Save and data.',
    ],
  },
} as const;

/** The lines of the "keep elsewhere" card for where the game is (pure: the test and the page read it). */
export function keepElsewhereLines(f: BrowserFlags, holds: boolean): string[] {
  const w = STORAGE_WORDS.keepElsewhere;
  const ios = isIOS(f);
  const app = inAppName(f);
  const out: string[] = [ios ? w.ios : w.other];
  if (!holds) out.push(w.noStore);
  else if (app) out.push(w.inApp(app));
  if (app) out.push(w.howTo);
  return out;
}

/** IPHONE-SAVES 2: a Storage held in memory, put in place of a browser's own when reading that one throws (Safari with "Block All
 *  Cookies" throws a SecurityError from `window.localStorage` itself, before any write: the game stopped on "Could not start"). The game
 *  then starts and plays, saving into memory, and the player is told nothing will be kept (`storageSafe.ts`, `tellStorage`). */
export class MemoryStorage implements Storage {
  private m = new Map<string, string>();
  get length(): number {
    return this.m.size;
  }
  key(i: number): string | null {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string): string | null {
    return this.m.has(String(k)) ? this.m.get(String(k))! : null;
  }
  setItem(k: string, v: string): void {
    this.m.set(String(k), String(v));
  }
  removeItem(k: string): void {
    this.m.delete(String(k));
  }
  clear(): void {
    this.m.clear();
  }
  [name: string]: unknown;
}

/** Whether a storage can be reached at all: reading the property and one key, without a throw. */
export function reachable(get: () => Pick<Storage, 'getItem'> | null | undefined): boolean {
  try {
    const s = get();
    if (!s) return false;
    s.getItem(PROBE_KEY);
    return true;
  } catch {
    return false;
  }
}
