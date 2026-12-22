# TEXT-SCALE: the words keep the size the cards were drawn for

A phone set to larger text (Android: Settings, Display, Font size) swelled the game's words but not the plates they sit on.

- **In the app** an Android web view starts with its text zoom at the phone's own font scale (`WebSettings.setTextZoom`), and multiplies every size of
  text by it, those in pixels too: at 1.3 a third more. `MainActivity.onCreate` now sets it to 100. It takes effect in the next build of the app.
- **In the browser** (the web version, installed or not) Chrome and Safari enlarge only some blocks of words. `text-size-adjust: 100%` on `html`
  (`src/index.html`) turns that off.
- `test/text-scale.test.ts` holds both.

Not done: a "Larger text" setting of the game's own. It would need every card checked at the larger size, and is the owner's call.
