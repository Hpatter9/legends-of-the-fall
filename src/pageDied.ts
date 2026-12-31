// BEGIN-CRASH (docs/notes/begin-crash.md): the page's part of `pageDiedRules.ts`: the mark kept while the game is in sight. Only in the installed app:
// a browser may have the game in two tabs, and closes a tab without a word.
import { inApp } from './appUpdate';
import { begin, leanStart, parseAlive, type PageDeath } from './pageDiedRules';

declare const __GAME_VERSION__: string;
const KEY = 'legends.alive';

interface Seen {
  deaths: PageDeath[];
  died: PageDeath | null;
  lean: boolean;
}
let seen: Seen | null = null;
let doing = 'the game opening';

function write(now: PageDeath | null): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ now, deaths: seen?.deaths ?? [] }));
  } catch {
    /* (no room, or no storage: a death goes unseen) */
  }
}
const mark = (): void => write(document.hidden ? null : { at: Date.now(), v: __GAME_VERSION__, doing });

/** Read once, by whoever asks first. */
function start(): Seen {
  if (seen) return seen;
  seen = { deaths: [], died: null, lean: false };
  try {
    if (!inApp()) return seen;
    const b = begin(parseAlive(localStorage.getItem(KEY)));
    seen = { ...b, lean: leanStart(b.deaths, b.died, __GAME_VERSION__, Date.now()) };
    mark();
    document.addEventListener('visibilitychange', mark);
    window.addEventListener('pagehide', () => write(null));
    window.addEventListener('pageshow', mark);
  } catch {
    /* (no storage: as if none had died) */
  }
  return seen;
}

/** The death of the last page, if it had one. */
export const lastDeath = (): PageDeath | null => start().died;
/** Whether to run as on a phone short of memory because the page has died here. */
export const leanAfterDeath = (): boolean => start().lean;
/** What the page is doing now, for the next page to read should this one die. */
export function nowDoing(what: string): void {
  if (what === doing) return;
  start();
  doing = what;
  if (inApp()) mark();
}
