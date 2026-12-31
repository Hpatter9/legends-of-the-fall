// BEGIN-CRASH (docs/notes/begin-crash.md): the page's process can be stopped by the phone while the game is in front (it wants the memory, or the
// process broke), and nothing in the page hears of it. So the page keeps a mark while it is in sight, and takes it off as it is hidden or left:
// a page that begins and finds the mark there knows that the last one died, and what it was doing. It then runs leaner, as on a phone short of memory.
// Pure: no DOM, so the tests read it; `pageDied.ts` is the page's part.

/** One death: when that page began or last said what it was doing (the wall clock, ms), its version, and what it was doing. */
export interface PageDeath {
  at: number;
  v: string;
  doing: string;
}

export const DIED = {
  /** How many are kept (the newest). */
  KEEP: 5,
  /** This many in one version within `DAYS` and every start is lean, not only the one after a death. */
  OFTEN: 2,
  DAYS: 7,
};
/** What the page says it is doing in the talk before the first battle: a page that died there does not play it again. */
export const IN_TALK = 'the talk before the first battle';

/** What is stored: the mark of the page in sight, if there is one, and the deaths before. */
export interface Alive {
  now: PageDeath | null;
  deaths: PageDeath[];
}

const deathOf = (x: unknown): PageDeath | null => {
  const d = x as PageDeath | null;
  return d && typeof d === 'object' && typeof d.at === 'number' && typeof d.v === 'string' && typeof d.doing === 'string' ? { at: d.at, v: d.v, doing: d.doing } : null;
};

/** What was stored, read (anything else: nothing). */
export function parseAlive(raw: string | null): Alive {
  try {
    const x = JSON.parse(raw ?? 'null') as Partial<Alive> | null;
    return { now: deathOf(x?.now), deaths: Array.isArray(x?.deaths) ? x.deaths.map(deathOf).filter((d): d is PageDeath => !!d) : [] };
  } catch {
    return { now: null, deaths: [] };
  }
}

/** A page begins: the mark still there is a death. `died`: that death, if the last page had one. */
export function begin(was: Alive): { deaths: PageDeath[]; died: PageDeath | null } {
  return { deaths: (was.now ? [...was.deaths, was.now] : was.deaths).slice(-DIED.KEEP), died: was.now };
}

/** Whether this start is to run lean: the last page died, or pages of this version have died often of late. */
export function leanStart(deaths: readonly PageDeath[], died: PageDeath | null, v: string, now: number): boolean {
  if (died && died.v === v) return true;
  return deaths.filter((d) => d.v === v && now - d.at < DIED.DAYS * 86400000).length >= DIED.OFTEN;
}

/** The line a death leaves in the log of stops. */
export const deathLine = (d: PageDeath): string => `the phone closed the game's page (last known: ${d.doing})`;
