// STUDIO-SCREEN (docs/notes/studio-screen.md): Zombie Goat Studios' film, the first thing on the screen each time the game is opened. A small script of its
// own, written into the page by `build.mjs` beside the loading card, so it is up before the game's code has come; the game loads on under it.
// Its still is up at once and the film takes its place when it is in. A tap anywhere, Back or Escape ends it; so does its end, or a film that will not
// come or start. Sound: the Android app plays it with sound; a browser allows none before a tap, and there it plays silent.

import { CLEAR_POSTER } from './clearPoster';
import { STUDIO_FADE_MS, STUDIO_MOST_MS, STUDIO_START_MS, STUDIO_STILL_MS, studioLevel, studioShows } from './studioRules';

declare const __STUDIO_FILM__: string;

function show(): void {
  const nav = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type ?? 'navigate';
  if (!studioShows({ nav, tools: navigator.webdriver === true, query: location.search })) return;
  const host = document.createElement('div');
  host.id = 'studio';
  host.setAttribute('role', 'img');
  host.setAttribute('aria-label', 'Zombie Goat Studios');
  document.body.append(host);

  let over: () => void = () => undefined;
  window.__studioOver = new Promise<void>((ok) => (over = ok));
  const off = new AbortController();
  let video: HTMLVideoElement | null = null;
  let url = '';
  let timer = 0;
  let done = false;
  const finish = (): void => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    off.abort();
    host.classList.add('stGone');
    over();
    // (the sound goes with the picture)
    const from = video?.volume ?? 0, t0 = performance.now();
    const step = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / STUDIO_FADE_MS);
      if (video) video.volume = from * (1 - k);
      if (k < 1) return;
      clearInterval(step);
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
      if (url) URL.revokeObjectURL(url);
      host.remove();
    }, 30);
  };
  const wait = (ms: number): void => {
    clearTimeout(timer);
    timer = window.setTimeout(finish, ms);
  };
  host.addEventListener('click', (e) => {
    e.stopPropagation();
    finish();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || done) return;
    e.stopImmediatePropagation();
    finish();
  }, { capture: true, signal: off.signal });
  // (the game put away while it is up: it is not waiting there when the player is back)
  document.addEventListener('visibilitychange', () => document.hidden && finish(), { signal: off.signal });

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return wait(STUDIO_STILL_MS);
  wait(STUDIO_START_MS);

  const film = (video = document.createElement('video'));
  film.poster = CLEAR_POSTER;
  film.playsInline = true;
  film.setAttribute('playsinline', '');
  film.disablePictureInPicture = true;
  let level = 1;
  try {
    level = studioLevel(localStorage.getItem('legends.sound'), localStorage.getItem('legends.settings'));
  } catch {
    /* (storage that cannot be read) */
  }
  film.volume = level;
  film.muted = level === 0;
  // (hidden until its first picture: Android draws a play button of its own on a video that has none yet)
  film.addEventListener('playing', () => {
    host.classList.add('stOn');
    window.__studioHeard = !film.muted;
    wait(STUDIO_MOST_MS);
  }, { once: true });
  film.addEventListener('ended', finish);
  host.append(film);
  // (whole, and played from a blob: the worker answers with the whole file, which Safari will not play by its address: `eidolonFilm.ts`)
  fetch(__STUDIO_FILM__, { signal: off.signal, priority: 'high' })
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('no film'))))
    .then((b) => {
      if (done) return;
      film.src = url = URL.createObjectURL(b);
      return film.play().catch(() => {
        if (done) return;
        film.muted = true;
        return film.play();
      });
    })
    .catch(() => undefined);
}

try {
  show();
} catch {
  /* (never in the game's way) */
}
