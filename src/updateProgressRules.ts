// UPDATE-PROGRESS (docs/notes/quick-updates.md): the small line on Settings' Updates page while a new version is being fetched, "Fetching
// the new version, 4 of 10 MB". The new version's worker tells the open pages how far it has come (`tell` in `serviceWorker.js`). Pure.

export interface Fetching {
  /** Bytes come, of how many. */
  done: number;
  of: number;
  /** When it was last heard of (ms). */
  at: number;
}

/** Nothing heard for this long: the fetching was cut off (the browser stopped the worker, the connection went), and the line goes. */
export const QUIET_MS = 60000;

/** The worker's word taken in: how far it has come, or null once it has ended. `playing`: a version was in charge already (on the very
 *  first visit there is no new version: the game itself is being fetched). Anything else leaves what was known as it was. */
export function heard(was: Fetching | null, data: unknown, at: number, playing: boolean): Fetching | null {
  const d = data as { kind?: string; end?: boolean; done?: number; of?: number } | null;
  if (d?.kind !== 'fetching') return was;
  if (d.end || !playing || !(typeof d.of === 'number' && d.of > 0)) return null;
  return { done: Math.max(0, Math.min(d.of, d.done ?? 0)), of: d.of, at };
}

/** The line; null when nothing is being fetched. Under a megabyte in all, no figures: there is nothing to wait for. */
export function fetchingLine(f: Fetching | null, now: number): string | null {
  if (!f || now - f.at > QUIET_MS) return null;
  const mb = (n: number) => n / 1048576;
  if (mb(f.of) < 1) return 'Fetching the new version';
  const of = Math.round(mb(f.of));
  return `Fetching the new version, ${Math.min(of, Math.floor(mb(f.done)))} of ${of} MB`;
}
