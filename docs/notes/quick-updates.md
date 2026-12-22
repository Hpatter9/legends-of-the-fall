# QUICK-UPDATES: an update fetches only what changed

The owner takes several versions a day on a phone, and an installed game fetched all of it again for each: 3,320 files, 460 MB, asked
for all at once, and one failure threw the lot away. This is the service worker rebuilt so that an update fetches only the files that
changed. The worker is `src/serviceWorker.js` (it was a string inside `build.mjs`); the build writes it to `out/web/sw.js` with the
version's name, its files and each file's content hash filled in.

## The design

- **Files are kept by their content, once, in one store shared by every version** (the cache `legends-store`; a file's key is its
  hash, the first eight bytes of its SHA-256, which the build writes into the worker's list sixteen characters a file). A version is
  just its list: names and hashes. A file two versions share is held once and never fetched twice, whatever it is called.
- **A new version is whole before it takes over.** At its install an installed game's worker fetches every file of its list the store
  does not hold: six at a time, each tried four times (a little later each time), each checked against its hash before it is kept.
  The install ends only when all are there. Until it takes over, the worker in charge is the old one and serves the old version, whole:
  an update touches nothing the old version needs.
- **It waits for the home screen.** Installed, the new version waits until the page asks (`askTakeOver` in `src/updateReady.ts`: from the
  home screen, never in a fight, every ten seconds) or the game is closed. A run is played to its end on the version it was begun on.
  The page asks the worker in charge, which lets the new one in only after two seconds with nothing asked of it. Why so careful is under
  "The page that never opened". Only the upgrade from the worker of before takes over at once: that page does not know how to ask.
- **Cut off, it carries on.** What has been fetched stays in the store. The browser begins a failed install again at the next start,
  and the worker fetches only what is still missing.
- **Never a mix.** A file is kept only if its content is the one this version lists. If the server holds another version's file under
  the name (a release half way out, or a cache between the phone and the server), the install fails and is tried again later; nothing
  wrong is kept.
- **Clearing.** The store is cleared of every file no list needs once a page has been opened under the new worker and is the only one
  open (FIX-FIRST-HOUR's rule: the page of the version before may still be on show, mid-run). The worker in charge never clears what a
  newer worker has fetched so far (the newer one writes its list down first: `next`). A page of a version before still on show is
  answered from that version's list for a file the new one does not have, however many updates it has been left open through
  (`previous` holds every one of them).
- **A browser tab keeps its limits** (IPHONE-MEMORY): the shell at the install, then what the game asks for as it is used, at most
  1,500 files, the oldest given up first, the shell never. What is new: a tab's files that did not change are still there after an
  update (they are in the shared store), where before an update left it only the shell.
- **The upgrade from today's worker** (one cache a version, each file under its own address, no hashes). The new worker reads the old
  cache, hashes each file, and takes over where it lies every one whose content is the one it lists: none of those is fetched. They
  are served from the old cache until the new worker's page is the only one, then moved into the store a file at a time (the new copy
  kept before the old is given up, so the phone never holds two whole games), and the old cache is dropped.

The small records are in the cache `legends-meta` (the lists `current`, `previous`, `next`, and `adopted`, the files taken over).
`legends-installed` is the mark that the page is installed, as before. `legends-extra` holds the few files asked for that no list has
(a ruler's own cut of the ending, when it was fetched).

## The page that never opened

Found by hammering the handover (`tools/quick-updates/handover.mjs`), and true of any worker that answers pages from a cache, the one on
main included. If a new version is installed and set to push in (`skipWaiting`) while the worker in charge is busy, and the page is
opened again at that moment, the browser retires the old worker in the middle of its answer and the page never opens (watched for up to
thirty seconds here, in both of the browsers at hand, and with a worker of five lines). Closing the game and opening it again clears it.
The worker of 0.795 to 0.797 makes the moment likelier: it holds itself busy for five seconds after every page opens. The new worker
does neither: it holds nothing, and it never pushes in. The upgrade away from today's worker is the last time it can happen.

The same hammering found that a browser gives the page's requests to the new worker before its `activate` has been run. Two pictures
were refused in a real run so; the new worker now looks at the outgoing version's own record until its takeover is done.

## What is safe, and what was left

- If the new worker is wrong in a way these checks did not find, the way back is the same as ever: the browser compares `sw.js` at
  every start, so the next version's worker replaces it. It can read both this store and the old per-version caches.
- **Never a version with files missing, whatever the worker in charge clears.** The worker of 0.795 to 0.797 deletes every cache it does
  not know a few seconds after a page opens. An upgrade cut off once and begun again under it had its store deleted in the middle, what
  it then kept was lost without a word, and it took over with files missing (found on the way, and reproduced by a test). So an install
  never trusts its own count: it looks again at what is on the phone, fetches what was lost, and ends only when nothing is missing
  (`fillWhole`); it looks once more as it takes over. The same worker put back in charge later would clear the store and fetch the game
  its own way: slow, not broken.
- The page on show through an update still runs the old code under the new worker, and files that keep their name across versions come
  from the new version (as before; the "A new version is ready" card offers the reload at the camp).
- Not done: showing the player an update's progress; fetching a changed file as a difference from the old one (a changed 9 MB
  `game.js` is fetched whole).

## The proofs

RESULTS_HERE

## Tests

`node tools/quick-updates/handover.mjs [rounds]` (a minute): the takeover, hammered on a tiny site with the game's own worker in a real
browser: every request of the old page answered, every page opened.


`test/quick-updates.test.ts` runs the worker's own file against a pretend browser (its caches, a server, its pages): a tab's first
visit; an installed game; an install cut off and carried on; an update fetching only the changed files; a file renamed with the same
content not fetched; an update cut off with the version before whole offline, then carried on; one file failing tried again; a file of
another version on the server refused; the old page's files kept until the new page is alone; a newer worker's files not cleared by the
one in charge; a tab's limits; and the upgrade from today's cache (nothing unchanged fetched, the old cache moved in a file at a time
and dropped, a partial old cache, a file whose content is not the one listed).
