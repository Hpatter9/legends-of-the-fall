# FIX-EYES: the phone's own settings, and every pair of eyes

What larger text, a larger display, removed animations, weak contrast, colour alone and a screen reader do to the game; what was mended, and
what is only proposed. Measured with FIX-UI's walks (`tools/fix-ui/walk-*.mjs`), which picture nearly every screen: with `EYES=1` each
picture is also measured (`tools/fix-eyes/eyes.mjs`), with `REDUCED=1` the phone has its animations removed; `tools/fix-eyes/report.mjs`
puts it together (`contrast`, `names`, `motion`, `said`). `tools/fix-eyes/narrow.mjs` pictures ten screens on a phone given fewer pixels.

## 1. Larger text and larger display

| Setting | The app (Android web view) | Chrome, and the game installed from it |
|---|---|---|
| **Font size** | Would swell every word: a web view's text zoom starts at the phone's font scale unless the app sets it (Chromium's `AwSettings.java` says so). The app sets it to 100 (TEXT-SCALE). No effect. | The page does not opt in (`<meta name="text-scale">`), and an unasked page is not scaled; `text-size-adjust: 100%` stops the enlarging of blocks. No effect on the words. |
| **Page zoom** (Chrome, Settings, Accessibility) | none | Lays the page out again in fewer pixels: a 360 phone at 130% has 277. |
| **Display size** | fewer pixels, the same way | fewer pixels, the same way |

So what reaches the game is **a narrower page**. At 277 the War Council's heroes were slivers, the castle's title lay under its buttons, and
"Hire", "Trait perks" and "Auto-pick" were cut. Now a page under 360 is **laid out at 360 and drawn to fit** (the script under the viewport
tag in `src/index.html`): ten screens at 277x600 and 317x704 are as whole as at 360x780. The words are then as large as the phone's width
allows, never larger: the game cannot grow, only fit.

Read, not tried on a phone: whether Chrome's page zoom takes its start from the phone's font size (some releases do), and how its zoom and a
page laid out at 360 sit together. The pictures are Chromium's phone emulation, which is the display-size case.

**Proposed: the app.** An Android web view ignores a page's own width unless told not to, so the fix above does not reach the app until
`MainActivity` calls `getSettings().setUseWideViewPort(true)` and `setLoadWithOverviewMode(true)`. Two lines, but every Android player gets
them, and they could not be tried here: a build on a real phone first.

## 2. Animations removed

Every walk was played with animations removed, from a new save's first tap to the Long Road: **nothing waits on an animation that no longer
runs**, and films become a card with "Watch" and a way on. What still moved, now still: the War Horn's glow when full (it breathed, turned and
gleamed for ever), a chest's opening (its pop, flash and sparks), a hired hero's burst, the puff of a sold one, and the gold that flew to the
top bar (it fades where it stands). What is left only fades or fills: bars, a line of words coming in, an ultimate's tint. The board's own
effects ask `calm()` in `src/render/fx.ts`; the walks measure the page's animations, and the board was read in the code and not measured.

## 3. Words against their ground

8,300 lines of words in 736 pictures at 360x780, each against the ground really behind it (WCAG's 4.5 to 1). Mended by a shade in the same
hue, never by a new look:

- the small brass capitals over every menu's title (3.1, on 200 pictures), the ledger's and quest cards' stars and keepsakes (2.9):
  `--ornate-brass-say`; the old brass stays for lines and signs;
- the quest board's inks on parchment (they were 2.2 to 3.9), the names on its small papers as dark as ink goes (about 4);
- the castle's and the traits' unearned rows (their dimming eased: 3.6 and 4.1), the stall's price tags, a letter's heading, the Decree's
  tag, two ores' names.

Left: what is dimmed because it is shut (a locked talent at 2.6, an empty trophy at 2.9); the "Complete" stamp, a picture of a stamp; words
caught fading in. **Unit info's locked rows (0.42 of their light) are the screens builder's**: 0.65 would do. Words drawn on a canvas (names
on the hero field, the castle's plates, numbers in a fight) are not measured; they wear dark outlines.

## 4. Colour alone

- **The mark over a fighter as a spell is aimed** was one chevron in red, green or gold. It is now a point down (harms), a cross (heals) or a
  point up (raises): `AIM_HOW_SHAPE`.
- **"Not here" on a tile** was red alone; it wears a cross.
- **An ailment** in a hero's live stats differed from a buff by its rim; it wears a down arrow and square corners, and is said to be one.
- Already told twice: Weak to and Resists (words and arrows), better and worse numbers (arrows), curses and blessings (words).

## 5. A screen reader, from Begin to the first win

Every control has a name (`report.mjs ... said` prints them as heard). Mended: the reader is taken to a card as it opens; the trait chips no
longer say "pip empty pip empty"; the army chip speaks in words ("Against Orc Warband. Weak to Guardian and Marksman..."); a hired hero on
the bench is a button by its name, grade and level; the battlefield says what it is.

**Not playable by ear alone:** a hero is set on a tile of a canvas, which no reader can reach. "Auto" does it, but the first guided run hides
Auto until its lesson is done or skipped. **Proposed:** a second tap on a chosen hero's card sets it on its best free tile, for everyone.

`test/fix-eyes.test.ts` holds the page's least width, the marks' shapes, the shades and the spoken words.
