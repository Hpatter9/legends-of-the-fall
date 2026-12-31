// REPORT (docs/notes/report-problem.md): "Report a problem", what goes in the report and how the game keeps the faults it has seen. Pure:
// no DOM, so the tests read it; `report.ts` is the page's part, `reportView.ts` the card. The player reads the whole of it and sends it
// themselves: the game sends nothing.

/** The support address reports go to, or '' for none (the player picks who gets it). The same address stands in
 *  the privacy policy and the terms (`docs/store/`), and `test/store-kit.test.ts` holds the three together. */
export const REPORT_TO: string = 'zombiegoatstudiossupport@gmail.com';
/** The longest a mail's link may be: a phone's mail apps take a long one, a desktop's may not. */
export const MAIL_MOST = { phone: 8000, desktop: 1800 } as const;

export const FAULTS = {
  /** How many different faults are kept (the newest). */
  KEEP: 10,
  /** The longest a fault's message is kept, and the most lines of where it came from. */
  WORDS: 240,
  LINES: 4,
  /** The longest the player's own words may be. */
  SAID: 1000,
  /** How many of the stops go in (the Diagnostics page has them all). */
  STOPS: 5,
} as const;

/** One fault: when it was last seen (the wall clock, ms), how many times, the version, what was at fault, and where in the code. */
export interface Fault {
  at: number;
  n: number;
  v: string;
  what: string;
  from: string[];
}

/** What browsers report as an error and is none: a layout that settled a frame late. */
const NOISE = /ResizeObserver loop/;

/** The lines of a stack that say where, with the page's address cut to the file's name (no address, no query). */
export function whereFrom(stack: unknown): string[] {
  if (typeof stack !== 'string') return [];
  return stack
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /:\d+/.test(l))
    .map((l) => l.replace(/\b[a-z][a-z-]*:\/\/[^\s)]*\/([^\s)/?]*)(\?[^\s):]*)?/gi, '$1').slice(0, 120))
    .slice(0, FAULTS.LINES);
}

/** A thrown thing as a fault, or null for one that is none. `where` is the part of the game it was caught in, when that is known. */
export function faultOf(err: unknown, at: number, v: string, where = ''): Fault | null {
  const e = err as { name?: unknown; message?: unknown; stack?: unknown } | null | undefined;
  const said = e && typeof e === 'object' && typeof e.message === 'string' ? `${typeof e.name === 'string' ? e.name : 'Error'}: ${e.message}` : String(err);
  if (NOISE.test(said)) return null;
  const line = said.replace(/\s+/g, ' ').trim() || 'unknown';
  return { at, n: 1, v, what: `${where ? `${where}: ` : ''}${line}`.slice(0, FAULTS.WORDS), from: whereFrom(e && typeof e === 'object' ? e.stack : undefined) };
}

/** The list with one more fault: the same one again is counted, not listed twice, and moves to the end as the newest. */
export function withFault(log: readonly Fault[], f: Fault): Fault[] {
  const same = (x: Fault): boolean => x.what === f.what && x.v === f.v && x.from[0] === f.from[0];
  const had = log.find(same);
  return [...log.filter((x) => !same(x)), had ? { ...f, n: had.n + 1 } : f].slice(-FAULTS.KEEP);
}

/** The list from what was stored (anything else: an empty list). */
export function parseFaults(raw: string | null): Fault[] {
  try {
    const v: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(v)) return [];
    return v
      .filter((x): x is Fault => !!x && Number.isFinite(x.at) && typeof x.what === 'string')
      .map((x) => ({ at: x.at, n: Number.isFinite(x.n) ? x.n : 1, v: typeof x.v === 'string' ? x.v : '', what: x.what, from: Array.isArray(x.from) ? x.from.filter((l) => typeof l === 'string') : [] }))
      .slice(-FAULTS.KEEP);
  } catch {
    return [];
  }
}

const two = (n: number): string => String(n).padStart(2, '0');
/** A moment on the player's own clock: "2026-12-30 14:02". */
export function momentOf(at: number): string {
  const d = new Date(at);
  return Number.isFinite(d.getTime()) ? `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}` : 'unknown';
}

/** A fault as text: its moment, its words, and under them where it came from. */
export const faultLines = (f: Fault): string => [`${momentOf(f.at)}  ${f.what}${f.n > 1 ? ` (${f.n} times)` : ''}${f.v ? ` (${f.v})` : ''}`, ...f.from.map((l) => `    ${l}`)].join('\n');

/** What a report is made of. */
export interface ReportParts {
  /** The player's own words. */
  said: string;
  at: number;
  /** The phone's model and system, when the browser tells them. */
  phone?: string;
  /** Where the player was in the game. */
  where: string;
  /** Diagnostics' heading: the version, the browser and the screen (`diagHead`). */
  head: string;
  /** The settings that change how the game runs. */
  set: string;
  faults: readonly Fault[];
  /** The last stops, as Diagnostics words them, newest first. */
  stops: readonly string[];
}

/** The whole report as text: the player's words first, then the rest, each under its own name. */
export function reportText(p: ReportParts): string {
  const said = p.said.trim().slice(0, FAULTS.SAID);
  return [
    REPORT_WORDS.subject,
    `What happened:\n${said || '(nothing written)'}`,
    [`When: ${momentOf(p.at)}`, `Where: ${p.where}`, p.phone ? `Phone: ${p.phone}` : '', p.head, p.set].filter(Boolean).join('\n'),
    `Errors:\n${p.faults.length ? [...p.faults].reverse().map(faultLines).join('\n') : 'None seen.'}`,
    `Stops of half a second or more:\n${p.stops.length ? p.stops.join('\n') : 'None seen.'}`,
  ].join('\n\n');
}

/** A mail with the report in it, to `to` (none: the player fills it in). A link that is too long is refused by some mail apps,
 *  so the end of a long report is cut there, and says so. */
export function mailLink(text: string, to = REPORT_TO, most: number = MAIL_MOST.desktop): string {
  const link = (t: string): string => `mailto:${to}?subject=${encodeURIComponent(REPORT_WORDS.subject)}&body=${encodeURIComponent(t)}`;
  if (link(text).length <= most) return link(text);
  // (by whole characters: half of a pair cannot be encoded)
  const chars = [...text];
  let [lo, hi] = [0, chars.length];
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (link(chars.slice(0, mid).join('') + REPORT_WORDS.cut).length <= most) lo = mid;
    else hi = mid - 1;
  }
  return link(chars.slice(0, lo).join('') + REPORT_WORDS.cut);
}

export const REPORT_WORDS = {
  row: { title: 'Report a problem', hint: 'Something broken? Make a report and send it yourself' },
  eyebrow: 'The Keep’s records',
  title: 'Report a problem',
  subject: 'Legends of the Last Keep: a problem',
  ask: 'What went wrong, and what were you doing?',
  hint: 'Write it here',
  shown: 'This is the whole report. Nothing is sent until you send it, and your save is not in it.',
  /** With an address, the card says where it goes: Send opens a mail, which the player sends. */
  goesTo: (to: string): string => `Send opens a mail to ${to}. If none opens, copy the report and send it there.`,
  send: 'Send',
  copy: 'Copy',
  copyLine: 'To paste into a message yourself',
  copied: 'Copied',
  copyFailed: 'Select the text and copy it',
  /** Send found no share screen that worked: the report was copied for them. */
  noShare: 'The share screen did not open. The report is copied: paste it into a message.',
  cut: '\n\n(The rest is cut. Copy the report to send all of it.)',
} as const;
