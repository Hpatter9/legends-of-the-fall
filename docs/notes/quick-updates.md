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
  does not hold: six at a time, each tried four times (a little later each time), dropped and
  tried again when nothing of it has come for 45 seconds, each checked against its hash before it is kept.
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

`node tools/quick-updates/prove.mjs`, on the built game in a real browser opened as an installed app is, the server counting every file
it sends; "today" is main's build of 0.797.0 (the worker is the same in 0.799.0). The game: 3,320 names, 3,314 different files, 455.8 MB.

| Proof | Before (today's worker) | Now |
|---|---|---|
| An update that changes ten files (9.2 MB) | 3,320 files, 457.5 MB | **10 files, 9.2 MB**; every file given afterwards with the server stopped |
| The upgrade from today's worker to this one | | 2 files, 10.7 MB (the page and `game.js`), 3 s; the save whole; every file given with the server stopped; the old cache gone |
| A first install cut off | begins again, or stops for good (below) | 876 files held at the cut, 2,438 fetched after it: 3,314, none twice |
| An update of 400 files cut off half way | thrown away whole | 200 fetched before the cut and 200 after; between them the version before started and gave every file with the server stopped |
| The upgrade itself cut off, finished under today's worker, which clears what it does not know | | 300 files changed, cut after 150: today's worker cleared what had come, all 300 were fetched again (301 files, 17.8 MB), and it took over only when whole: every file given with the server stopped at that moment |
| A run in progress (`tools/fix-first-hour/offline.mjs --only-update`) | the new version took over in the middle of it | it waited through three more fights, took over at the home screen, the old page's 115 sampled pictures all given; the run in the save; the next start, offline, the new version offering to continue it |

The whole tour of `tools/fix-first-hour/offline.mjs` on the same build: 1,253 files asked for online, all in the list; 1,254 with the
server stopped, none failing, then every listed file given. The logs are in `docs/samples/quick-updates/`.

**Today's first install can stop for good.** Seen again and again while setting these up: it asks for forty files at once with `addAll`,
which reads none until all forty have begun to answer, so over six connections a batch with more than six large files waits for ever,
however often it is begun again. GitHub Pages answers over HTTP/2, where many files share one connection, so players may never have met
it; this worker cannot.

## Tests

`node tools/quick-updates/handover.mjs [rounds]` (a minute): the takeover, hammered on a tiny site with the game's own worker in a real
browser: every request of the old page answered, every page opened.


`test/quick-updates.test.ts` runs the worker's own file against a pretend browser (its caches, a server, its pages): a tab's first
visit; an installed game; an install cut off and carried on; an update fetching only the changed files; a file renamed with the same
content not fetched; an update cut off with the version before whole offline, then carried on; one file failing tried again; a file of
another version on the server refused; the old page's files kept until the new page is alone; a newer worker's files not cleared by the
one in charge; a tab's limits; and the upgrade from today's cache (nothing unchanged fetched, the old cache moved in a file at a time
and dropped, a partial old cache, a file whose content is not the one listed).

## UPDATE-PROGRESS: how far a new version has come

Settings, Updates and notes says "Fetching the new version, 4 of 10 MB" while a new version is being fetched, and there alone. The new
version's worker tells the open pages (`tell` in `src/serviceWorker.js`, at most every 400 ms, and once at the end, a failed one too);
the page keeps the last word and writes the line (`src/updateProgress.ts`, the rules in `updateProgressRules.ts`). The build writes each
file's size beside its hash (`SIZES`, about 9 KB more of `sw.js`). The megabytes are the files' own: what comes over the line is less,
GitHub Pages sending the code gzipped. Nothing is said on the very first visit, nor once no word has come for a minute. The version that
brings this line shows none for its own update: the page on show then is still the version before. `prove.mjs progress` watches it.

## With GitHub Pages' headers

`PAGES=1` has the proofs' server send files as GitHub Pages does (`max-age=600`, ETag and 304, gzip). The upgrade from 0.800.0, built
from main's own commit (the live site cannot be reached from the sandbox): 2 files, 10.7 MB (about 5.4 MB gzipped), 5 s; the save whole;
all 3,320 files given with the server stopped. The worker asks for every file past the browser's own ten-minute cache (`cache: 'reload'`)
and checks each against its hash, so a page kept from the version before is never taken for the new one.

## A proposal: a release of words or numbers for 2 MB (measured, not built)

Every release fetches `game.js` and `index.html` whole, since both carry the version:

| | Whole | Gzipped, as fetched | Of that, pictures written into the file | Without them, gzipped |
|---|---|---|---|---|
| `game.js` | 9.0 MB | 4.55 MB | 631 pictures, 2.78 MB | 1.72 MB |
| `index.html` | 1.7 MB | 0.83 MB | 0.52 MB | 0.21 MB |
| both | 10.7 MB | **5.4 MB** | | **1.9 MB** |

The pictures are the icons under 16 KB (`SMALL_ART` in `build.mjs`). Not one of them changed in 0.796, 0.798, 0.799 or 0.800.

1. **The pictures in a file of their own** (recommended): the build writes the inline pictures once into `game-pics.js`, loaded before
   `game.js`, and the code reads them from there; the page's likewise into a stylesheet of its own. A release of words or numbers then
   costs about 1.9 MB in place of 5.4, a first visit the same as now and two requests more. The care it needs: both files are of the
   shell, so a tab keeps them; the store build and the tools' builds take the same path; and the start must not wait longer for two files
   than for one, which is the speed builder's ground.
2. **The libraries in a file of their own**: 0.7 MB of the 5.2 MB of code. Less to win, and worth doing only with the first.
3. **The words and numbers alone in a file** (`updates.ts` is 0.18 MB, the quips 0.11): little to win after the first, for words sit all
   through the code and any release touches the code too.

`claude/fix-speed` changes how the pictures are loaded; its note lists `game.js` at 8.9 MB and leaves it as it is. The first should be
built on top of that branch, by whoever holds the loading.

