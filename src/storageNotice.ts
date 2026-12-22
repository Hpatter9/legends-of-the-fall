// IPHONE-SAVES (docs/notes/iphone-saves.md): on load, the game asks the browser to keep its storage for good (`navigator.storage.persist`,
// once), and tells the player where their progress may not be kept: an app's own browser on an iPhone, or storage that will not hold a
// write, puts up one card ("Your progress may not be kept here", with the link to copy); plain Safari not opened from the home screen
// shows a gentler tip about Add to Home Screen, once on the device. Each is a standard ornate card. The rules are `storageRules.ts`.

import { menuFoot, menuWell, ornateMenu } from './ornateMenu';
import { storageStandIn } from './storageSafe';
import { isQuotaError } from './sim/saveGuard';
import { browsingOf, canHold, HOME_TIP_KEY, keepElsewhereLines, noticeFor, STORAGE_WORDS, type BrowserFlags } from './storageRules';

/** What the page knows of where it runs. */
export function browserFlags(): BrowserFlags {
  let standalone = false;
  try {
    standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  } catch {
    /* (no matchMedia: not installed) */
  }
  return { ua: navigator.userAgent, touchPoints: navigator.maxTouchPoints, standalone };
}

/** Ask the browser to keep the site's storage for good, where it can be asked (once a load; a browser that grants it keeps the save
 *  through Safari's seven days and through clearing for space). Never throws, never waits. */
export function askToKeep(): void {
  try {
    const s = navigator.storage;
    if (!s?.persist) return;
    void (s.persisted ? s.persisted() : Promise.resolve(false)).then((kept) => (kept ? true : s.persist())).catch(() => {});
  } catch {
    /* (no storage manager: nothing to ask) */
  }
}

/** The link to copy: the game's own address, without a query or a fragment. */
const gameLink = (): string => `${location.origin}${location.pathname}`;

/** Copy text to the clipboard: the clipboard's own call, else the old way through a selected box. True if it went. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* (refused: try the old way) */
  }
  try {
    const box = document.createElement('textarea');
    box.value = text;
    box.setAttribute('readonly', '');
    box.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.append(box);
    box.select();
    box.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    box.remove();
    return ok;
  } catch {
    return false;
  }
}

/** The card for a game whose progress may not be kept here. Resolves when it is closed. */
export function showKeepElsewhere(f: BrowserFlags, holds: boolean): Promise<void> {
  const w = STORAGE_WORDS.keepElsewhere;
  return new Promise((done) => {
    const menu = ornateMenu({ id: 'keepElsewhere', eyebrow: w.eyebrow, title: w.title, onClose: done });
    const well = menuWell(menu.body);
    for (const line of keepElsewhereLines(f, holds)) {
      const p = document.createElement('p');
      p.textContent = line;
      well.append(p);
    }
    const foot = menuFoot(menu, {
      back: { word: 'close' },
      primary: {
        label: w.copy,
        onClick: () => {
          void copyText(gameLink()).then((ok) => {
            if (foot.primary) foot.primary.textContent = ok ? w.copied : w.copyFailed;
          });
        },
      },
    });
    foot.primary?.focus();
  });
}

/** The gentle tip for Safari not opened from the home screen. Resolves when it is closed. */
export function showHomeScreenTip(): Promise<void> {
  const w = STORAGE_WORDS.homeScreen;
  return new Promise((done) => {
    const menu = ornateMenu({ id: 'homeScreenTip', eyebrow: w.eyebrow, title: w.title, onClose: done });
    const well = menuWell(menu.body);
    for (const line of w.lines) {
      const p = document.createElement('p');
      p.textContent = line;
      well.append(p);
    }
    menuFoot(menu, { back: { word: 'close' } }).back?.focus();
  });
}

/** As the game loads: ask to keep the storage, then tell the player what they need to know of where they are playing. Resolves once any
 *  card is closed (at once when there is none). */
export async function tellStorage(store: Storage = localStorage): Promise<void> {
  askToKeep();
  const f = browserFlags();
  // (IPHONE-SAVES 2: a storage held in memory, the browser's out of reach, holds a write but keeps nothing)
  const holds = canHold(store, undefined, isQuotaError) && !storageStandIn();
  let tipSeen = false;
  try {
    tipSeen = store.getItem(HOME_TIP_KEY) !== null;
  } catch {
    /* (no storage: the tip would not be remembered either) */
  }
  const notice = noticeFor(browsingOf(f), holds, tipSeen);
  if (notice === 'keepElsewhere') return showKeepElsewhere(f, holds);
  if (notice === 'homeScreen') {
    // (marked as it is shown: once on the device, however it is closed)
    try {
      store.setItem(HOME_TIP_KEY, '1');
    } catch {
      /* (no storage: it may show again, which is no harm) */
    }
    return showHomeScreenTip();
  }
}
