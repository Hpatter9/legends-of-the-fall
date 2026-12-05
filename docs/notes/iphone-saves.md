# Progress on iPhones that play in the browser (IPHONE-SAVES)

The owner: "Why do people who try it from iPhone (not an install) have to start over every time they play?" Their friends open
https://hpatter9.github.io/legends-of-the-fall/ on iPhones, most likely from a link sent in a message or a social app, and lose everything
each time.

## The cause

**Most likely: the link is opened inside an app's own browser** (Instagram, Facebook, Messenger, Snapchat, TikTok and the like). On iOS
such a browser is the app's own web view. Several of these apps don't keep a site's storage from one opening to the next: the game's
`localStorage` either goes when the app closes the browser, or it lives in a store of the app's own that the next opening of the link
doesn't read. "Every time" is that behaviour exactly. It is the only cause that fits the owner's words, given friends who were sent a link.
I am fairly sure of it, but not certain, because I have no iPhone to test on: the conclusion rests on how these web views behave and on
ruling everything else out.

The other causes looked at:

- **Private Browsing in Safari: possible for some players.** A private tab keeps `localStorage` while it is open and drops it when the
  tab closes, so each visit starts over. Safari lets the game write there without complaint (no error since iOS 11), so the page cannot
  tell a private tab apart. If a friend browses privately by habit, this is it for them.
- **Safari's seven-day rule: real, but not "every time".** Without Add to Home Screen, Safari wipes storage a script wrote once the site
  has gone seven days without a visit. It explains a friend who comes back after a week to nothing, not one who loses it daily. Home
  Screen web apps are exempt.
- **A fault of our own: none found.** I read the load and save paths with iOS Safari in mind:
  - Nothing clears the save on load or on an update. The only deletes are Start over (two taps), the diagnostics and tips keys, and
    `indexedDB.deleteDatabase('legends.assault')`. That last one drops the old Assault's own database only, once, for a save that
    played it.
  - The service worker clears only its own caches.
  - The reloads (an update, a lost graphics context) clear nothing.
  - `loadMeta` reads the save and only makes a fresh one when none is there. A save that cannot be read is kept aside
    (GUARDED-SAVES), never written over.
  - The first-run flow writes over nothing: the king and starter picks run only for a save that has none.
  - `navigator.webdriver` only switches the tools' hooks on.
  - The save is small: a mid-game save is about 5 KB of `legends.meta` (measured in `tools/iphone-saves/shots.mjs`). Every field
    that grows is bounded by the game's content (heroes, armies, kings, gear) or grows by a few bytes a day (the daily's record), so
    even a long-played keep stays far under Safari's 5 MB. The origin, `hpatter9.github.io`, is shared with the owner's other Pages
    sites, so their saves count against the same quota, but those are small too.

## What it does now

- **Asks for lasting storage.** As the game loads, `navigator.storage.persist()` is called once where the browser has it, unless the
  storage is already persisted (`askToKeep` in `src/storageNotice.ts`). A browser that grants it keeps the save through clearing for
  space. On iPhone it is granted to a Home Screen web app, which Safari's seven-day rule spares anyway.
- **Tells the player when progress won't be kept** (`src/storageRules.ts`, pure: the user agent and the flags in, the notice out; the
  cards are standard ornate cards in `storageNotice.ts`). It runs at start-up, after an unreadable save's card and before a new save's
  first choice, so a new player hears it before playing.
  - **In an app's own browser on an iPhone or iPad**, or wherever a test write to the storage does not come back (switched off,
    "Block All Cookies"), the card "Your progress may not be kept here" appears. It says: "Your progress may not be kept here. Open
    this page in Safari and tap Share → Add to Home Screen to keep your keep." It names the app, says how to leave it (the ••• or
    Share menu's Open in Safari), and has a **Copy the link** button and **Close**. It shows on every load in such a browser, since the
    danger is there each time.
  - An app's browser is known by its own word in the user agent (Instagram, FBAN/FBAV, MessengerForiOS, Snapchat, Discord,
    musical_ly/Bytedance, Twitter, LinkedInApp, MicroMessenger, Line, KakaoTalk, Pinterest, GSA, Reddit). A bare web view is known
    by an iPhone user agent with no "Safari/" in it.
  - Apps that open links in Safari's own view (iMessage, Mail, WhatsApp; Discord and others by setting) have Safari's user agent and
    can't be told apart. Their storage is kept like Safari's.
  - **In plain Safari, not opened from the home screen** (neither `matchMedia('(display-mode: standalone)')` nor
    `navigator.standalone`), a gentler tip appears once on the device: "Keep your keep". It says that Safari clears a web game's
    progress after seven days without a visit, and to tap Share → Add to Home Screen to keep it for good. It is remembered under
    `legends.homeTip`, outside the save, so Start over leaves it.
  - Chrome or Firefox on an iPhone, an installed game and every other device get nothing (an Android in-app browser keeps its
    storage).
- **A save code** (Settings, Save and data, the standard ornate cards in `src/saveCodeView.ts`, the rules in `src/saveCode.ts`), so a
  keep can move between browsers or phones:
  - **What it holds:** every save key (`SAVE_KEYS`, what Start over wipes) and the ruler chosen, as JSON. It is compressed with the
    browser's own deflate (`CompressionStream`; Safari 16.4 and later, every Chrome; nothing new bundled), then base64. A code reads
    `LOTK1…`, or `LOTK0…` plain where the browser has no compression stream.
  - **Copy save code** shows the code in a box and copies it (the clipboard, or a selected box on an old browser).
  - **Load save code** checks a pasted code in full before anything is written: its head, base64, inflate (whose checksum catches a
    cut or changed code), JSON, form, and a meta among its keys that reads as a save. A bad code is refused with its reason under the
    box ("That code is damaged or cut short. Copy it again in full.") and nothing is written.
  - **The confirmation:** a good code asks first, "Replace this keep?", naming its heroes, crowns and furthest wave. The code's keys
    are then written, and the save keys it doesn't hold are removed (an old run must not outlive the keep it belonged to). The page
    loads again from it. A write that the storage refuses part-way puts back what was there.
  - The device's own settings (sound, display) stay on the device.
  - The box a code is pasted into is in 16 px type, so iPhone Safari doesn't zoom the page as it is tapped.

## Checked

- `npm run typecheck` and `npm run web`.
- `npm test -- iphone-saves settings ui-standard guarded-saves iap army-shown` (50 pass). The new `test/iphone-saves.test.ts` covers:
  - the browser detection, with real user agents for Safari, Instagram, Facebook, Messenger, Snapchat, TikTok, Discord, a bare web
    view, Chrome on iOS, an iPad that calls itself a Mac, installed apps and Android;
  - which notice shows, the card's words and the storage probe (holds, throws, forgets);
  - the save code's round trip, deflated and plain, wrapped across lines, into a browser with a keep of its own;
  - that the deflated code is shorter than the save it holds;
  - eleven bad codes, each refused with its reason, with the save here unchanged;
  - a storage that refuses a write part-way being put back as it was;
  - the confirmation's summary.
- `node tools/iphone-saves/shots.mjs` runs in Playwright's iPhone profile (Chromium standing in for Safari, as WebKit isn't installed)
  at 393 × 852, 360 × 780 and 412 × 915, with no page errors:
  - a new player in Instagram's browser gets the card, Copy the link copies the address, and Close closes it;
  - Safari shows the tip once, and not on the next load;
  - on Settings, Save and data, the code is copied; a cut-off code is refused with the save untouched; the good code asks first, then
    loads the keep it was made from after the keep had changed.

  The shots are `docs/samples/iphone-saves/` (`in-app`, `safari-tip`, `settings-data`, `save-code-copy`, `save-code-refused`,
  `save-code-confirm`, each `-<width>.webp`).

What could not be checked here: a real iPhone, a real in-app browser's storage, and whether Safari grants `persist()` in a tab. Worth
trying on the owner's phone: open the link from Instagram, play a wave, close and reopen it from the same message. If the keep is gone,
that is the cause, and the card now says so.
