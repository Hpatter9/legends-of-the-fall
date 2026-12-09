// OWNER-LIST D (docs/notes/owner-list-d.md): the War Council's painted hero tiles, fetched and decoded ahead (SUMMON-SMOOTH's rule: a
// picture is decoded before it is drawn), so paging the grid never waits on a picture. Each tile is a small webp (`partyFaceRules.ts`);
// the decoded pictures are kept, one each, for the page's life.

/** The pictures fetched so far, by address, and whether each has decoded. */
const kept = new Map<string, { img: HTMLImageElement; ready: boolean }>();

/** Fetch and decode these tiles now (a few dozen small pictures at most), each once. */
export function warmPartyFaces(urls: readonly string[]): void {
  for (const url of urls) {
    if (kept.has(url)) continue;
    const img = new Image();
    img.decoding = 'async';
    const entry = { img, ready: false };
    kept.set(url, entry);
    img.src = url;
    const done = () => (entry.ready = true);
    if (typeof img.decode === 'function') img.decode().then(done, () => kept.delete(url));
    else img.onload = done;
  }
}

/** Whether a tile is decoded and can be shown at once. */
export const partyFaceReady = (url: string): boolean => !!kept.get(url)?.ready;

/** A tile's picture as an element: shown at once when decoded; else shown as soon as it is, over `under` (the sprite, standing in until
 *  then); a picture that will not load leaves the sprite. */
export function partyFaceEl(url: string, under: HTMLElement): HTMLElement {
  warmPartyFaces([url]);
  const box = document.createElement('span');
  box.className = 'plArtBox';
  const img = document.createElement('img');
  img.className = 'plArt';
  img.alt = '';
  img.draggable = false;
  img.decoding = partyFaceReady(url) ? 'sync' : 'async';
  if (!partyFaceReady(url)) {
    box.append(under);
    img.classList.add('waiting');
    img.addEventListener('load', () => {
      img.classList.remove('waiting');
      under.remove();
    });
    img.addEventListener('error', () => img.remove());
  }
  img.src = url;
  box.append(img);
  return box;
}
