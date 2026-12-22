# SECOND-HOUR: from the second win to the third army

A new save carried on from its second win, played by touch at 360x780 (`tools/new-player/play.mjs` with `SAVE=`), beside the bot's figures
over 48 saves (`node tools/first-win/secondHour.mjs 48`).

## Fixed on the way

- **The fight held for a cast that could not be made.** The Mage Tower finishing in the middle of a fight could put up "Your king's magic,
  Cast to go on" before the spell button had its spells: the mark holds the fight, the button is only filled while the fight runs, and the
  one way out was "Skip tutorial". The mark comes on a timer of its own and the button by the picture's loop, so a slow phone meets it
  oftener. The mark now waits until the button holds a spell. Checked by forcing that order on the build before and after.
- **"Next army · Lv 1 · 3/11".** With two armies beaten the camp pointed to the Orc Warband's Hard, a fair fight, in the words of an army
  never met. A beaten army's banner names the tier now ("Next: the Orc Warband on Hard"; `armyBanner` in `src/armyShown.ts`).
