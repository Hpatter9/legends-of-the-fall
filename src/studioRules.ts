// STUDIO-SCREEN (docs/notes/studio-screen.md): the studio's film, before anything of the game: whether a start of the page shows it, and how loud.
// Pure: no DOM. It is part of the small script written into the page itself (`studioScreen.ts`), which runs before the game's code is there, so it
// imports only what is as small as itself.

/** The longest the film may hold the screen (ms): its own 4.5 seconds, and what a slow phone may take over them. */
export const STUDIO_MOST_MS = 6500;
/** The longest its still waits for the film to begin (ms); past it the still is all there is. */
export const STUDIO_START_MS = 1800;
/** How long the still is up where there is no film (less motion asked for, or the film would not come). */
export const STUDIO_STILL_MS = 1600;
/** The fade off it, on to what is there by then: the loading card, the talk or the camp. */
export const STUDIO_FADE_MS = 450;

/** What a start of the page knows. */
export interface StudioStart {
  /** How the page was come to (`PerformanceNavigationTiming.type`). */
  nav: string;
  /** Driven by the developer's tools, which load the page by the hundred. */
  tools: boolean;
  /** The page's own query. */
  query: string;
}

/** Whether this start shows the studio: every opening of the game, but not the page loading itself again (an update taken, a save loaded, a start
 *  tried again), and not under the tools unless asked (`?studio`). */
export function studioShows(s: StudioStart): boolean {
  if (s.tools) return /[?&]studio\b/.test(s.query);
  return s.nav !== 'reload';
}

/** How loud its sound is (0 to 1), from what the game keeps (`legends.sound`, `legends.settings`): silent when muted, else the Music slider on the
 *  game's own curve (`sliderGain`, `render/audioRules.ts`; a test holds the two together). Anything unreadable is a new player's: full. */
export function studioLevel(sound: string | null, settings: string | null): number {
  if (sound === 'off') return 0;
  let music: unknown;
  try {
    music = (JSON.parse(settings ?? '{}') as { music?: unknown } | null)?.music;
  } catch {
    /* (not JSON: the default) */
  }
  const percent = typeof music === 'number' && Number.isFinite(music) ? Math.min(100, Math.max(0, music)) : 100;
  return (percent / 100) ** STUDIO_SLIDER_POWER;
}
/** `SLIDER_POWER` of `render/audioRules.ts`. */
export const STUDIO_SLIDER_POWER = Math.log(10) / (2 * Math.LN2);

/** Settles when the studio has left the screen (at once where it was not shown). For the game's own code. */
export const studioOver = (): Promise<void> => (typeof window !== 'undefined' && window.__studioOver) || Promise.resolve();

declare global {
  interface Window {
    /** The studio's film on the screen now: settles as it begins to leave. */
    __studioOver?: Promise<void>;
    /** The film sounded without a tap: this page may make sound by itself (the Android app; not a browser). */
    __studioHeard?: boolean;
  }
}
