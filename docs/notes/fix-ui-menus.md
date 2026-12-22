# FIX-UI: hand-drawn cards moved onto the standard ornate menu

The owner's standing rule is that every menu is built with `src/ornateMenu.ts` (`docs/notes/ui-standard.md`). The first five cards below were still
drawn by hand, and `test/ui-standard.test.ts` did not see them because they set no `role="dialog"`. Each was moved in a commit of its
own, keeping its words, what its buttons do and the hooks other code reads.

| Card | Where | What it is now | What it kept |
| --- | --- | --- | --- |
| The codex's entry sheet | `sheet` in `src/codexView.ts` | `#cxSheet`, a card: the name is the title, the picture beside it in the header, Close in the foot | a tap on the veil closes it; the page left or drawn again takes it away (`stopCodex`); a hero's card still fits 360x780 |
| The Formation card | `openForms` in `src/tacticsView.ts` | `#tacticSheet`, a sheet: advice as notes, the shapes as choice rows with their painted medallions | its place among the open screens (`openScreen('tactic')`), the battle cards' material, no scroll at 360x780 |
| The Satchel | `openPack` in `src/events.ts` | `#satchel`, a card: "Satchel", "Boons, runes and remedies" under it | the Boons, rune tray and remedies as drawn; the sound quietens under it (`onShow`); no scroll at 393x852 |
| The fight's skill and ultimate sheet | `openInfo`, `buildInfo` in `src/fightHud.ts` | `#skillSheet`, a card set just above the hero rows | the fight held while it is open (`holding`), resumed by Close, a tap outside, Escape or Back; the tabs change the move in place |
| The road's event cards | `raise`, `drawEvent` in `src/events.ts` | `#events`, a card: the painting, words, purse and options in the body | the page id `events` (the fight and the notices wait on it); drawn in place after a choice; no way out but its own choices |
| The unit's info card | `UnitInfoCard` in `src/unitInfo.ts` | `#unitInfo`, the same card as the skill sheet with the unit's portrait for the icon | the press-and-hold (the lifted finger never closes it); a tap outside, Close or Back closes it; Close now stands at the foot, in reach however long the card |
| The trophy wall | `src/trophyWall.ts` | (it was a standard menu already) | its old overlay, an empty holder still on two pages, and the old card's styles are gone |
| The run's recap | `showRecap` in `src/recapView.ts` | `#recap`, a menu as tall as the page: the VICTORY or DEFEAT banner in its header, which scrolls with the rest, and Continue at the foot | the same words, boxes and order; its pointers' buttons; Back hurries the count first, then goes on, and Escape does the same; its place among the open screens. On the page only while it is open (it was an empty hidden element before) |
| A fight's full card | `frameResult` in `src/main.ts` | `#resultCard`, a card: the crest and the heading in the header, the report in the body, its ways on at the foot | the same words, rows and order; the king kneeling in sight under a lost fight's card; the top bar over a lost board; Back and Escape press its way on, a tap beside it does nothing. The short card between waves is as it was |
| The ask before a recycle | `recycleDropped` in `src/main.ts` | `#ask`, a card: Retain Hero and, on the oxblood plate, Recycle for Gold | its words; Back and Escape keep the hero. "Recycle for Gold" ran under its plate's edge at 360 and stands inside it now |
| The auto-replay's summary | `endAuto` in `src/main.ts` | `#autoSum`, a card with the totals in its well | its words and where its one button goes, which Back and Escape do too; the music lowered under it. The button is the gold plate, as every main button is |
| Settings' picker (ruler, Duchess's costume) | `src/settingsPicker.ts` | `#settingsPick`, a card: the choices as they were, Close at the foot | a tap outside, Close, Back and Escape close it; the focus goes back to the button that opened it; the eight rulers still stand with nothing to scroll at 360x780 (smaller portraits there) |
| The War Horn's first ask | `confirm` in `src/eidolonCall.ts` | `#hornAsk`, a drawer: the Eidolon's card, Not now, Blow the horn | the fight held while it is up; a tap outside leaves the horn full. The phone's Back did not know the old sheet and left it standing; it puts this one away |
| The hero's page | `#hmSheet`, `#ptSheet` | (left as it is) | a page of its own with a painted frame, not a card: on the test's list of what is no menu, the director's word |

Things worth knowing:

- **The full card borrows the short card's report.** Both are the one element `#result`: `frameResult` lends it to the menu while the full card
  is up, with its heading and buttons, and `unframeResult` puts them back, so the short card over the march has no frame and no button.
- **A quest battle's lost card at 360** had Leave lying over the last hero's row and a strip of the page showing under Try again. Both
  buttons stand side by side at the foot now, clear of the rows.

- **The header gives room where the old card had none to spare.** The codex's sheet, the Satchel and the skill sheet hide the crest; the
  Formation card hides it only on a short screen (`max-height: 800px`). That is what keeps a card that fitted from starting to scroll.
- **The battle cards keep their material.** `paintedBattlePopups.css` already dressed two standard menus (the March orders, a Boon's
  card) in the combat panel and plates; the four battle cards joined that list, so they look as they did.
- **The road's card cannot be sent away unanswered.** A standard menu closes on Escape and the phone's Back. The old card did not, so
  `events.ts` brings a card with its event still pending straight back. Hiding `#events` from outside (the tools do, to skip a card)
  still shuts it without an answer.

## The test

`test/ui-standard.test.ts` now also reads every stylesheet for layers over the page: a rule with `position: fixed` and `inset: 0`, or a
class or id ending in Overlay, Veil, Scrim, Modal, Popup, Dialog or Sheet. Each must be the standard menu's (`STANDARD_LAYERS`), a
hand-drawn card from before it (`HAND_DRAWN_LAYERS`, which may only shrink) or not a menu, with a word of what it is (`NOT_A_MENU`).
It cannot see a card with no layer of its own, or a name put on the wrong list.

## Pictures

`docs/samples/fix-ui/menus/<card>-before-<w>.png` and `<card>-after-<w>.png` at 393 and 360: `codex`, `codex-foe`, `codex-foe-foot`,
`formation`, `satchel`, `satchel-boons` (393), `skill-sheet`, `ult-sheet`, `events-healer`, `events-healer-b` (after the choice),
`events-market` (the passing cart, the one card that scrolls, as it did).
