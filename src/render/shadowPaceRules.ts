// SHADOW-SCENES (docs/notes/shadow-scenes.md): how fast a phone draws a shadow play, measured by the film itself. A film that falls behind is first
// drawn smaller (`FilmPace.frame` gives the new width); if it still cannot hold `HOLD_FPS` over its first seconds, it finishes in fewer, stiller moves:
// the same picture, drawn on a steady beat, its camera at rest, nothing in the air, and each line seen one way. The next films on that phone start so,
// and at the size that was found, until the game is a new version or `AGAIN_MS` has passed, when the phone is measured afresh. What was measured is
// kept for Settings, Diagnostics (`filmLines`). Pure: no DOM; `diag.ts` keeps it.

export const PACE_FILM = {
  /** What a film must hold to go on moving as it was made to (frames a second), and how long it is given to show it (ms). */
  HOLD_FPS: 20,
  FIRST_MS: 3000,
  /** While figures are still being cut the frames are slower than they will be: the verdict waits for that, but no longer than this (ms). */
  WAIT_MS: 8000,
  /** Frames this far apart (ms) are too slow, and the picture is made smaller; not oftener than this (ms), and never narrower than this (px). */
  SLOW_MS: 36,
  STEP_MS: 450,
  LEAST_W: 300,
  /** One held at this many or more with room to spare is tried a little larger the next time (frames a second). */
  EASY_FPS: 45,
  /** A gap longer than this is the page left alone, not a frame (ms). */
  AWAY_MS: 1500,
  /** The beat of a film in stiller moves, while something moves and while nothing does (frames a second). */
  STILL_FPS: 12,
  REST_FPS: 4,
  /** How long what was found is kept (ms), and how many films are told of. */
  AGAIN_MS: 7 * 24 * 3600 * 1000,
  KEEP: 5,
};

/** One film as it was drawn: when, which, the frames a second it held as it was judged (0: over too soon to say, or not asked), its width (px),
 *  whether it ended in stiller moves, and whether it began so. */
export interface FilmSeen {
  at: number;
  id: string;
  fps: number;
  w: number;
  stiller: boolean;
  from?: boolean;
  /** Never made smaller: the next film begins at its full size. */
  full?: boolean;
}

/** What a phone is known to hold: `stiller`, the width to begin at (0: its full size), the rate it was judged by, when, and by which version. */
export interface PhonePace {
  at: number;
  v: string;
  stiller: boolean;
  w: number;
  fps: number;
}
export interface FilmLog {
  phone: PhonePace | null;
  films: FilmSeen[];
}

const middle = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : 0;
};

/** One film's pace: told of every frame, it says when to draw smaller, and once whether the film goes on in stiller moves. */
export class FilmPace {
  stiller: boolean;
  /** Neither the size nor the moves are changed (the tools, whose frames come as they are stepped). */
  fixed = false;
  /** Frames a second held when it was judged; 0 until then. */
  fps = 0;
  private last = -1;
  private from = -1;
  private stepped = -1;
  private made = false;
  private gaps: number[] = [];
  constructor(stiller = false) {
    this.stiller = stiller;
  }

  /** The gap between frames of late (ms): what the making of the figures goes by. */
  get gap(): number {
    return middle(this.gaps.slice(-12)) || 20;
  }

  /** A frame begun at `now` (ms), the picture `w` px wide; `making`: figures are still being cut. A width to draw at from here on, or null. */
  frame(now: number, w: number, making: boolean): number | null {
    const gap = this.last < 0 ? 0 : now - this.last;
    this.last = now;
    if (gap <= 0 || gap > PACE_FILM.AWAY_MS) return null;
    if (this.from < 0) this.from = this.stepped = now - gap;
    // (what the frames cost while the figures were cut says nothing of what they cost after)
    if (this.made !== !making && !this.fps) this.gaps = [];
    this.made = !making;
    this.gaps.push(gap);
    if (this.gaps.length > 90) this.gaps.shift();
    // (begun in stiller moves: there is nothing to judge, and the beat is its own)
    if (this.stiller || this.fixed) return null;
    const mid = middle(this.gaps);
    if (this.gaps.length >= 5 && now - this.stepped >= PACE_FILM.STEP_MS && mid > PACE_FILM.SLOW_MS && w > PACE_FILM.LEAST_W) {
      this.stepped = now;
      this.gaps = [];
      // (the time goes with the picture's area)
      return Math.max(PACE_FILM.LEAST_W, Math.round(w * Math.min(0.85, Math.max(0.5, Math.sqrt(28 / mid)))));
    }
    const on = now - this.from;
    if (!this.fps && this.gaps.length >= 5 && on >= PACE_FILM.FIRST_MS && (!making || on >= PACE_FILM.WAIT_MS)) {
      this.fps = Math.max(1, Math.round(1000 / mid));
      this.stiller = this.fps < PACE_FILM.HOLD_FPS;
    }
    return null;
  }
}

/** In stiller moves: whether this moment is drawn, `since` ms after the last one drawn. */
export const drawsNow = (since: number, moving: boolean): boolean => since >= 1000 / (moving ? PACE_FILM.STILL_FPS : PACE_FILM.REST_FPS) - 6;

/** What the phone is known to hold, if that is still to be believed. */
export function paceNow(log: FilmLog, now: number, v: string): PhonePace | null {
  const p = log.phone;
  return p && p.v === v && now >= p.at && now - p.at < PACE_FILM.AGAIN_MS ? p : null;
}

/** The log with one more film: a film that was judged is what the phone is known by from then on. */
export function withFilm(log: FilmLog, f: FilmSeen, v: string): FilmLog {
  return { phone: f.fps ? { at: f.at, v, stiller: f.stiller, w: f.full ? 0 : f.fps >= PACE_FILM.EASY_FPS ? Math.round(f.w * 1.25) : f.w, fps: f.fps } : log.phone, films: [...log.films, f].slice(-PACE_FILM.KEEP) };
}

/** The log from what was stored (anything else: an empty one). */
export function parseFilms(raw: string | null): FilmLog {
  const num = (...xs: unknown[]): boolean => xs.every((x) => typeof x === 'number' && Number.isFinite(x));
  try {
    const o = (raw ? JSON.parse(raw) : null) as Partial<FilmLog> | null;
    const p = o?.phone;
    const films = Array.isArray(o?.films) ? o.films.filter((f) => !!f && num(f.at, f.fps, f.w) && typeof f.id === 'string') : [];
    return { phone: p && num(p.at, p.w, p.fps) && typeof p.v === 'string' ? { at: p.at, v: p.v, stiller: p.stiller === true, w: p.w, fps: p.fps } : null, films: films.slice(-PACE_FILM.KEEP) };
  } catch {
    return { phone: null, films: [] };
  }
}

const two = (n: number): string => String(n).padStart(2, '0');
/** The films drawn of late, for the Diagnostics page, the newest first; empty when none has been. */
export function filmLines(log: FilmLog): string {
  if (!log.films.length) return '';
  const line = (f: FilmSeen): string => {
    const d = new Date(f.at);
    const held = f.fps ? `${f.fps} frames a second` : f.from ? 'not measured (began in stiller moves)' : 'over before it was measured';
    return `${two(d.getHours())}:${two(d.getMinutes())}  ${held}, ${f.w} wide${f.stiller ? ', in stiller moves' : ''}  ${f.id}`;
  };
  const p = log.phone;
  return ['Shadow plays', ...(p ? [`This device: ${p.fps} frames a second${p.stiller ? ', so its films play in stiller moves' : ''}`] : []), ...[...log.films].reverse().map(line)].join('\n');
}
