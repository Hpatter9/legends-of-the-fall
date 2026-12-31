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

import { filmLevel, filmOverMusic, holdSound } from './render/sound';
import { FILMS_OVER_MUSIC, filmGain } from './filmGainRules';
import { CLEAR_POSTER, FILM_CLEAR_MS, FILM_CUT_WAIT_MS, FILM_HUSH_MS, filmDeadline, type Film, type FilmEnd } from './eidolonFilmRules';

const CSS = `
#filmHost, .filmClear { position: fixed; inset: 0; z-index: 130; background: #000; display: grid; place-items: center; touch-action: none; }
#filmHost video, .filmClear video { width: 100%; height: 100%; object-fit: cover; background: #000; }
#filmHost .efSkip { position: absolute; right: 10px; top: calc(env(safe-area-inset-top) + 8px); min-width: 64px; min-height: 44px; margin: 0;
  font: 400 14px var(--display); letter-spacing: 0.04em; color: #f2dc9f; background: rgba(12, 10, 8, 0.55); border: 1px solid rgba(242, 220, 159, 0.55);
  border-radius: 8px; padding: 0 14px; opacity: 0.85; }
#filmHost .efSound { position: absolute; left: 10px; top: calc(env(safe-area-inset-top) + 8px); min-height: 44px; display: grid; place-items: center; padding: 0 8px;
  font: 400 14px var(--display); letter-spacing: 0.04em; color: #f2dc9f; text-shadow: 0 1px 3px #000; opacity: 0.85; pointer-events: none; }
#filmHost.efStill, .filmClear.efStill { background-size: cover; background-position: center top; }
.efStill video { opacity: 0; transition: opacity 0.25s linear; }
.efStill.efOn video { opacity: 1; }
.filmClear.efGone { visibility: hidden; }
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

/** INTRO-SHADOW: a film being fetched before its moment (the intro, while the title card is read). */
let warm: { url: string; off: AbortController; blob: Promise<Blob | null> } | null = null;

/** Start fetching a film that is about to be wanted, behind whatever else the page is loading; the film's playing takes it as it is.
 *  (FIX-SPEED 2: settles once it is in, or cannot be had, so what may wait for it can.) */
export function warmFilm(film: Film): Promise<unknown> {
  if (warm?.url === film.url) return warm.blob;
  warm?.off.abort();
  const off = new AbortController();
  warm = { url: film.url, off, blob: fetchFilm(film.url, off.signal, 'low') };
  return warm.blob;
}

/** Fetch a film whole, as a blob (from the service worker's cache when offline); null if it cannot be had or is called off. */
async function fetchFilm(url: string, signal: AbortSignal, priority: RequestPriority = 'high'): Promise<Blob | null> {
  if (warm?.url === url && warm.off.signal !== signal) {
    // (already on its way: taken over, and called off with this playing)
    const w = warm;
    warm = null;
    signal.addEventListener('abort', () => w.off.abort());
    // (one that failed on the way is asked for once more)
    return (await w.blob) ?? (signal.aborted ? null : fetchFilm(url, signal));
  }
  try {
    const r = await fetch(url, { signal, priority });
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

/** Stand a film at `s` seconds, before it plays. */
const seekTo = (video: HTMLVideoElement, s: number): Promise<void> =>
  new Promise((ok) => {
    const go = (): void => {
      video.addEventListener('seeked', () => ok(), { once: true });
      video.currentTime = s;
    };
    if (video.readyState >= 1) go();
    else video.addEventListener('loadedmetadata', go, { once: true });
  });

/** The film playing now, if one is (one at a time). */
let current: Promise<FilmEnd> | null = null;

/** INTRO-SHADOW: how a film meets the page before and after it: `still`, a picture shown until its first frame (else black); `clear`, its
 *  last picture fades off whatever is raised next, already open to taps, in place of going at once. */
export interface FilmEdges {
  still?: string;
  clear?: boolean;
}

/** Play a film over the page; resolves when it is over, saying how. A second call while one plays waits for that one and plays nothing. */
export function playFilm(film: Film, edges: FilmEdges = {}): Promise<FilmEnd> {
  if (current) return current.then(() => 'skipped' as const);
  current = run(film, edges).finally(() => {
    current = null;
  });
  return current;
}

async function run(film: Film, { still, clear }: FilmEdges): Promise<FilmEnd> {
  style();
  const host = document.createElement('div');
  host.id = 'filmHost';
  host.dataset.film = film.name;
  const video = document.createElement('video');
  video.poster = CLEAR_POSTER;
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
  if (still) {
    host.classList.add('efStill');
    host.style.backgroundImage = still;
  }
  document.body.append(host);
  document.body.classList.add('filmUp');
  // (ONE-SCORE: a film with no music of its own has the page's piece on under it, unbroken from what was before it to what follows)
  const bare = FILMS_OVER_MUSIC.includes(film.name);
  if (bare) filmOverMusic(true);
  else holdSound(true);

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
  // (the deadline: a film whose first frame does not come is given up on; so is one that begins and then stands still)
  const arm = (started: boolean): void => {
    clearTimeout(timer);
    timer = window.setTimeout(() => finish(started ? 'ended' : 'failed'), filmDeadline(started, !!film.fallback));
  };
  let playing = false;
  let at = 0;
  video.addEventListener('timeupdate', () => {
    if (video.currentTime === at || over) return;
    at = video.currentTime;
    if (!playing) host.classList.add('efOn');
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
      // (each film turned down to about the music's loudness, by its own measure: the one that plays, which may be the fallback)
      video.volume = level * filmGain(host.dataset.film ?? film.name);
      video.src = blobUrl;
      // (ARMY-FILMS: a short version: black until the film stands at its place, then its picture and sound come up from there)
      if (film.from) {
        host.classList.add('efStill');
        await Promise.race([seekTo(video, film.from), ended]);
      }
      start();
    }
    return await ended;
  } finally {
    clearTimeout(timer);
    window.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onSight);
    // (skipped as it sounds: the sound fades, the video kept on the page for it, as one taken off falls silent at once)
    const hush = !video.paused && !video.muted && !document.hidden ? FILM_HUSH_MS : 0;
    if (hush) {
      const from = video.volume, t0 = performance.now();
      const step = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / hush);
        video.volume = from * (1 - k);
        if (k >= 1 || document.hidden) {
          clearInterval(step);
          video.pause();
        }
      }, 16);
    } else video.pause();
    const empty = (): void => {
      video.removeAttribute('src');
      video.load();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      host.remove();
    };
    if (clear || hush) {
      skip.remove();
      sound.remove();
      host.removeAttribute('id');
      host.classList.add('filmClear');
    }
    if (clear) {
      // (what comes next is raised before the page is drawn again; the picture stands over it for two frames, then fades)
      host.style.opacity = '1';
      requestAnimationFrame(() => requestAnimationFrame(() => (host.style.opacity = '')));
      setTimeout(empty, FILM_CLEAR_MS + 80);
    } else if (hush) {
      host.classList.add('efGone');
      setTimeout(empty, hush + 40);
    } else empty();
    document.body.classList.remove('filmUp');
    if (bare) filmOverMusic(false);
    else holdSound(false);
  }
}

/** Whether a film is playing now. */
export const filmPlaying = (): boolean => !!current;
