// REPORT (docs/notes/report-problem.md): the page's part of "Report a problem" (`reportRules.ts` has the rules, `reportView.ts` the card).
// The faults the page meets are kept on the device (`legends.faults`), and a report is made of them as the card opens. Sending is the
// phone's own share screen, or a mail with no address: the player picks who it goes to. Nothing here talks to a server.

import { inApp, STORE } from './appUpdate';
import { diagWhere, diagStops } from './diag';
import { FAULTS, faultOf, MAIL_MOST, mailLink, parseFaults, REPORT_TO, REPORT_WORDS, reportText, withFault, type Fault } from './reportRules';
import { saverOn, settings } from './settings';

const KEY = 'legends.faults';
let log: Fault[] | null = null;

function faults(): Fault[] {
  if (!log) {
    try {
      log = parseFaults(localStorage.getItem(KEY));
    } catch {
      log = [];
    }
  }
  return log;
}

/** Keep a fault for a report. `where` is the part of the game it was caught in. Never throws, and a fault met every frame is written once. */
export function noteFault(err: unknown, where = ''): void {
  try {
    const f = faultOf(err, Date.now(), __GAME_VERSION__, where);
    if (!f) return;
    log = withFault(faults(), f);
    // (the same fault each frame: counted in memory, and written at 1, 2, 4, 8... so the storage is left alone)
    const n = log[log.length - 1].n;
    if ((n & (n - 1)) === 0) localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    /* (no storage, or no room: kept in memory till the page closes) */
  }
}

/** Listen for what nothing else catches, from the page's start. */
export function watchFaults(): void {
  addEventListener('error', (e) => noteFault(e.error ?? e.message));
  addEventListener('unhandledrejection', (e) => noteFault(e.reason, 'a promise'));
}

let place: () => string = () => 'the loading screen';
/** The page tells how to say where the player is. */
export const onReportPlace = (fn: () => string): void => void (place = fn);

/** The phone's model and system as the browser tells them (a newer browser leaves them out of its name for itself). */
let phone: string | undefined;
export async function readPhone(): Promise<void> {
  type Hints = { getHighEntropyValues?(want: string[]): Promise<{ model?: string; platform?: string; platformVersion?: string }> };
  try {
    const h = await (navigator as Navigator & { userAgentData?: Hints }).userAgentData?.getHighEntropyValues?.(['model', 'platformVersion']);
    if (h) phone = [h.model, [h.platform, h.platformVersion].filter(Boolean).join(' ')].filter(Boolean).join(', ') || undefined;
  } catch {
    /* (not told: the browser's own name for itself is in the report) */
  }
}

/** The report as it stands, with the player's words in it. */
export function makeReport(said: string, at: number): string {
  let where = 'unknown';
  try {
    where = place();
  } catch {
    /* (a game in trouble may not know) */
  }
  const s = settings();
  return reportText({
    said, at, phone, where, head: diagWhere(),
    set: [`Build: ${STORE === 'play' ? 'Google Play' : inApp() ? 'GitHub' : 'web'}`, `battery saver ${s.saver ? 'on' : saverOn() ? 'on by itself' : 'off'}`, `fight speed ${s.speed}`, matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduced motion' : ''].filter(Boolean).join(' · '),
    faults: faults(), stops: diagStops(FAULTS.STOPS),
  });
}

/** Whether the person closed the share screen themselves: nothing went wrong. */
const calledOff = (e: unknown): boolean => (e as { name?: string })?.name === 'AbortError' || /cancel/i.test((e as { message?: string })?.message ?? '');

/** Open a mail with the report in it, as a tap on a mail link does. */
function openMail(text: string): void {
  const a = document.createElement('a');
  a.href = mailLink(text, REPORT_TO, matchMedia('(pointer: coarse)').matches ? MAIL_MOST.phone : MAIL_MOST.desktop);
  document.body.append(a);
  a.click();
  a.remove();
}

/** Hand the report to the phone: a mail to the support address if there is one, else the app's share screen, the browser's, or else a mail with no address. Says false if none of them opened. */
export async function sendReport(text: string): Promise<boolean> {
  try {
    // (an address: a mail to it, in the app and the browser alike, for a share screen cannot be given one)
    if (REPORT_TO) {
      openMail(text);
      return true;
    }
    if (inApp()) {
      // (the web view has no share screen of its own: Capacitor's plugin opens Android's)
      const { Share } = await import('@capacitor/share');
      await Share.share({ title: REPORT_WORDS.subject, text, dialogTitle: REPORT_WORDS.title });
      return true;
    }
    if (navigator.share) {
      await navigator.share({ title: REPORT_WORDS.subject, text });
      return true;
    }
    openMail(text);
    return true;
  } catch (e) {
    return calledOff(e);
  }
}
