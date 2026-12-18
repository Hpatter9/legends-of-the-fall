// EIDOLON-FILM-WIRE (docs/notes/eidolon-film-wire.md): an Eidolon chain's film played full screen over the page, before its card
// (`eidolonCineCards.ts`). The film is fetched whole and played from a blob of its own, not by its address: the service worker answers from
// its cache with the whole file, which a video asking for byte ranges (Safari does) will not play, and a blob plays offline anywhere. Skip
// (top right), Escape and the phone's Back end it; so does its end, a file that will not load or start in time, or a stall past its length.
// Whichever way it ends, the video is stopped, emptied and taken off the page and the blob let go, so nothing of it stays in memory. The
// game's own sound is held (faded out and its clock stopped, `holdSound`) while it plays, the film carrying its own music, and the screens
// under it are left out of drawing (`body.filmUp`). FILM-WIRE-2: any film plays by name (`Film`), and one with a fallback (a ruler's cut of
// the ending, not kept offline) plays its fallback when it cannot be fetched in time.

import { holdSound } from './render/sound';
import { FILM_CUT_WAIT_MS, filmDeadline, type Film, type FilmEnd } from './eidolonFilmRules';

const CSS = `
#filmHost { position: fixed; inset: 0; z-index: 130; background: #000; display: grid; place-items: center; touch-action: none; }
#filmHost video { width: 100%; height: 100%; object-fit: cover; background: #000; }
#filmHost .efSkip { position: absolute; right: 10px; top: calc(env(safe-area-inset-top) + 8px); min-width: 64px; min-height: 44px; margin: 0;
  font: 400 14px var(--display); letter-spacing: 0.04em; color: #f2dc9f; background: rgba(12, 10, 8, 0.55); border: 1px solid rgba(242, 220, 159, 0.55);
  border-radius: 8px; padding: 0 14px; opacity: 0.85; }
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

/** Play a film over the page; resolves when it is over, saying how. A second call while one plays waits for that one and plays nothing. */
export function playFilm(film: Film): Promise<FilmEnd> {
  if (current) return current.then(() => 'skipped' as const);
  current = run(film).finally(() => {
    current = null;
  });
  return current;
}

async function run(film: Film): Promise<FilmEnd> {
  style();
  const host = document.createElement('div');
  host.id = 'filmHost';
  host.dataset.film = film.name;
  const video = document.createElement('video');
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.preload = 'auto';
  video.disablePictureInPicture = true;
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
    timer = window.setTimeout(() => finish(started ? 'ended' : 'failed'), filmDeadline(started, video.duration, !!film.fallback));
  };
  video.addEventListener('playing', () => arm(true), { once: true });
  arm(false);

  // (the fetch races the film's own end: a fetch that hangs is called off at the start's deadline, and the card shows then)
  const fetching = new AbortController();
  void ended.then(() => fetching.abort());
  try {
    const blob = await Promise.race([fetchWithFallback(film, fetching.signal), ended.then(() => null)]);
    if (!blob) finish('failed');
    else if (!over) {
      blobUrl = URL.createObjectURL(blob);
      video.src = blobUrl;
      // (with sound: the film follows a tap, so the phone allows it; if it will not, the film plays muted rather than not at all; never
      //  waited on, so a play that never settles still ends at the deadline)
      video.play().catch(() => {
        if (over) return;
        video.muted = true;
        video.play().catch(() => finish('failed'));
      });
    }
    return await ended;
  } finally {
    clearTimeout(timer);
    window.removeEventListener('keydown', onKey);
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    host.remove();
    document.body.classList.remove('filmUp');
    holdSound(false);
  }
}

/** Whether a film is playing now. */
export const filmPlaying = (): boolean => !!current;
