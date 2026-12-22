// EIDOLON-FILM-WIRE (docs/notes/eidolon-film-wire.md): an Eidolon chain's film played full screen over the page, before its card
// (`eidolonCineCards.ts`). The film is fetched whole and played from a blob of its own, not by its address: the service worker answers from
// its cache with the whole file, which a video asking for byte ranges (Safari does) will not play, and a blob plays offline anywhere. Skip
// (top right), Escape and the phone's Back end it; so does its end, a file that will not load or start in time, or a stall past its length.
// Whichever way it ends, the video is stopped, emptied and taken off the page and the blob let go, so nothing of it stays in memory. The
// game's own sound is held (faded out and its clock stopped, `holdSound`) while it plays, the film carrying its own music, and the screens
// under it are left out of drawing (`body.filmUp`). FILM-WIRE-2: any film plays by name (`Film`), and one with a fallback (a ruler's cut of
// the ending, not kept offline) plays its fallback when it cannot be fetched in time. INTRO-SHADOW: a film is as loud as the sound switch
// and the Music slider say (`filmLevel`); a phone that refuses its sound before a tap plays it without, and the next tap brings the sound;
// put away, the film waits, and goes on from there when the game is back; the intro's last picture fades off the page under it (`clear`).

import { filmLevel, holdSound } from './render/sound';
import { FILM_CLEAR_MS, FILM_CUT_WAIT_MS, filmDeadline, type Film, type FilmEnd } from './eidolonFilmRules';

const CSS = `
#filmHost, .filmClear { position: fixed; inset: 0; z-index: 130; background: #000; display: grid; place-items: center; touch-action: none; }
#filmHost video, .filmClear video { width: 100%; height: 100%; object-fit: cover; background: #000; }
#filmHost .efSkip { position: absolute; right: 10px; top: calc(env(safe-area-inset-top) + 8px); min-width: 64px; min-height: 44px; margin: 0;
  font: 400 14px var(--display); letter-spacing: 0.04em; color: #f2dc9f; background: rgba(12, 10, 8, 0.55); border: 1px solid rgba(242, 220, 159, 0.55);
  border-radius: 8px; padding: 0 14px; opacity: 0.85; }
#filmHost .efSound { position: absolute; left: 10px; top: calc(env(safe-area-inset-top) + 8px); min-height: 44px; display: grid; place-items: center; padding: 0 8px;
  font: 400 14px var(--display); letter-spacing: 0.04em; color: #f2dc9f; text-shadow: 0 1px 3px #000; opacity: 0.85; pointer-events: none; }
.filmClear { pointer-events: none; opacity: 0; transition: opacity ${FILM_CLEAR_MS}ms ease-out; }
#filmHost .efSkip:active { transform: translateY(1px); }
@supports (content-visibility: hidden) {
  body.filmUp > :is(#stage, #home, #top, #panel, #gacha, #party, .stallView, .shopView) { visibility: hidden !important; content-visibility: hidden; }
}
`;

let styled = false;
const style = (): void => {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = CSS;
  document.head.append(s);
};

/** Fetch a film whole, as a blob (from the service worker's cache when offline); null if it cannot be had or is called off. */
async function fetchFilm(url: string, signal: AbortSignal): Promise<Blob | null> {
  try {
    const r = await fetch(url, { signal });
    if (!r.ok) return null;
    const b = await r.blob();
    return b.size ? b : null;
  } catch {
    return null;
  }
}

/** FILM-WIRE-2: a film, or its fallback when it cannot be fetched within `FILM_CUT_WAIT_MS` (or at all). */
async function fetchWithFallback(film: Film, signal: AbortSignal): Promise<Blob | null> {
  if (!film.fallback) return fetchFilm(film.url, signal);
  const own = new AbortController();
  const off = (): void => own.abort();
  signal.addEventListener('abort', off);
  const timer = window.setTimeout(off, FILM_CUT_WAIT_MS);
  const b = await fetchFilm(film.url, own.signal);
  clearTimeout(timer);
  signal.removeEventListener('abort', off);
  if (b || signal.aborted) return b;
  // (the page says which played, for the tools)
  const host = document.getElementById('filmHost');
  if (host) host.dataset.film = film.fallback.name;
  return fetchFilm(film.fallback.url, signal);
}

/** The film playing now, if one is (one at a time). */
let current: Promise<FilmEnd> | null = null;

/** Play a film over the page; resolves when it is over, saying how. With `clear` its last picture fades off whatever is raised next,
 *  already open to taps, in place of going at once. A second call while one plays waits for that one and plays nothing. */
export function playFilm(film: Film, clear = false): Promise<FilmEnd> {
  if (current) return current.then(() => 'skipped' as const);
  current = run(film, clear).finally(() => {
    current = null;
  });
  return current;
}

async function run(film: Film, clear: boolean): Promise<FilmEnd> {
  style();
  const host = document.createElement('div');
  host.id = 'filmHost';
  host.dataset.film = film.name;
  const video = document.createElement('video');
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.preload = 'auto';
  video.disablePictureInPicture = true;
  const level = filmLevel();
  video.volume = level;
  video.muted = level === 0;
  // (still in the tap that asked for the film: Safari lets a video sound later if it was loaded in a tap)
  video.load();
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'efSkip';
  skip.textContent = 'Skip';
  skip.setAttribute('aria-label', 'Skip the film');
  host.append(video, skip);
  document.body.append(host);
  document.body.classList.add('filmUp');
  holdSound(true);

  let blobUrl = '';
  let timer = 0;
  let settle: (end: FilmEnd) => void = () => undefined;
  const ended = new Promise<FilmEnd>((ok) => (settle = ok));
  let over = false;
  const finish = (end: FilmEnd): void => {
    if (over) return;
    over = true;
    settle(end);
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') finish('skipped');
  };
  skip.addEventListener('click', (e) => {
    e.stopPropagation();
    finish('skipped');
  });
  window.addEventListener('keydown', onKey);
  video.addEventListener('ended', () => finish('ended'));
  video.addEventListener('error', () => finish('failed'));
  // (the deadline: a film that never starts is given up on; one that starts is let run its length and a little more)
  const arm = (started: boolean): void => {
    clearTimeout(timer);
    timer = window.setTimeout(() => finish(started ? 'ended' : 'failed'), filmDeadline(started, video.duration, !!film.fallback, video.currentTime));
  };
  let playing = false;
  video.addEventListener('playing', () => {
    playing = true;
    if (!document.hidden) arm(true);
  });
  arm(false);

  // (with sound: the film follows a tap, so the phone allows it; if it will not, the film plays muted rather than not at all, and says a
  //  tap brings the sound; never waited on, so a play that never settles still ends at the deadline)
  const sound = document.createElement('span');
  sound.className = 'efSound';
  sound.textContent = 'Tap for sound';
  const start = (): void => {
    if (over || !video.src || document.hidden) return;
    video.play().catch(() => {
      if (over || document.hidden) return;
      if (level > 0 && !video.muted) host.append(sound);
      video.muted = true;
      video.play().catch(() => !over && !document.hidden && finish('failed'));
    });
  };
  host.addEventListener('click', () => {
    if (sound.isConnected) {
      sound.remove();
      video.muted = false;
    }
    if (video.paused) start();
  });
  // (the game put away: the film and its deadline wait, and go on from there when it is back)
  const onSight = (): void => {
    if (document.hidden) {
      clearTimeout(timer);
      video.pause();
    } else {
      arm(playing);
      start();
    }
  };
  document.addEventListener('visibilitychange', onSight);

  // (the fetch races the film's own end: a fetch that hangs is called off at the start's deadline, and the card shows then)
  const fetching = new AbortController();
  void ended.then(() => fetching.abort());
  try {
    const blob = await Promise.race([fetchWithFallback(film, fetching.signal), ended.then(() => null)]);
    if (!blob) finish('failed');
    else if (!over) {
      blobUrl = URL.createObjectURL(blob);
      video.src = blobUrl;
      start();
    }
    return await ended;
  } finally {
    clearTimeout(timer);
    window.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onSight);
    video.pause();
    const empty = (): void => {
      video.removeAttribute('src');
      video.load();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      host.remove();
    };
    if (clear) {
      // (what comes next is raised before the page is drawn again; the picture stands over it for two frames, then fades)
      skip.remove();
      sound.remove();
      host.removeAttribute('id');
      host.className = 'filmClear';
      host.style.opacity = '1';
      requestAnimationFrame(() => requestAnimationFrame(() => (host.style.opacity = '')));
      setTimeout(empty, FILM_CLEAR_MS + 80);
    } else empty();
    document.body.classList.remove('filmUp');
    holdSound(false);
  }
}

/** Whether a film is playing now. */
export const filmPlaying = (): boolean => !!current;
