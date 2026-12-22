// SAVE-FORMAT (docs/notes/fix-saves.md): the Update button of the card for a newer version's save. On the web the new version is asked for
// there and then: the browser looks for it, it is fetched whole, let in, and the page loaded again on it (`serviceWorker.js`,
// `updateReady.ts` do the same quietly from the camp). In the Android app from GitHub the button opens the release; a store's build is
// updated by its store. What the page has is handed in, so the test runs it with a pretend browser.

export const GET_UPDATE_WORDS = {
  looking: 'Looking for the new version…',
  fetching: 'Fetching the new version. Keep the game open.',
  opening: 'Opening the new version…',
  none: 'No newer version was found yet. Try again in a little while.',
  offline: 'The new version could not be fetched. Check your connection and try again.',
} as const;

export interface UpdateDoor {
  sw?: Pick<ServiceWorkerContainer, 'getRegistration' | 'addEventListener' | 'controller'>;
  reload: () => void;
  wait: (ms: number) => Promise<void>;
}

/** Fetch the newest version and load the game on it; `say` is told how it goes. Ends with the page loaded again, or a line saying why not. */
export async function getUpdate(d: UpdateDoor, say: (words: string) => void): Promise<void> {
  const reg = await d.sw?.getRegistration().catch(() => undefined);
  // (no worker in charge: the page comes from the server each time, the newest there is)
  if (!d.sw || !reg || !d.sw.controller) return d.reload();
  let taken = false;
  d.sw.addEventListener('controllerchange', () => {
    if (taken) return;
    taken = true;
    say(GET_UPDATE_WORDS.opening);
    d.reload();
  });
  say(GET_UPDATE_WORDS.looking);
  try {
    await reg.update();
  } catch {
    return say(GET_UPDATE_WORDS.offline);
  }
  const fetched = !!reg.installing;
  while (reg.installing) {
    say(GET_UPDATE_WORDS.fetching);
    await d.wait(500);
  }
  // (let in by the worker in charge, once it has nothing in hand: asked until it is)
  for (let i = 0; reg.waiting && !taken && i < 40; i++) {
    say(GET_UPDATE_WORDS.opening);
    reg.active?.postMessage({ kind: 'handOver' });
    await d.wait(2500);
  }
  // (a version that takes over by itself does so a moment after it is in)
  if (!taken) await d.wait(1500);
  if (!taken) say(fetched ? GET_UPDATE_WORDS.offline : GET_UPDATE_WORDS.none);
}
