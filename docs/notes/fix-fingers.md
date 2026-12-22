# FIX-FINGERS: careless fingers

A phone is held by a person who taps twice, taps two things at once, drags off the edge, rests a palm and swipes Back without looking.
This is the hunt for what that breaks: a seeded player with careless fingers let loose on the built game, and directed checks beside it.

## Bugs fixed

Each was made to happen on the built page first; its steps are kept in `tools/fix-fingers/faults.mjs` or its rule in
`test/fix-fingers.test.ts`.

1. **One stuttering tap wiped the whole keep.** Settings' Start over asks "Sure? Tap again", but took any second tap as the answer: a
   finger that bounces (two taps 20 ms apart) asked and answered in one go. The same hole was under every button that asks twice:
   selling a hero of two stars or more (Recycle), a hero's talent Respec, leaving or losing a run for a new one, a mentor's Recall and
   Retire, and Start over on the "could not start" card. The answer now counts only once the question has been up for half a second,
   by the time the finger touched the glass, not the time a busy page got round to it (`src/sureRules.ts`); a test fails if a new button asks in its own way without the rule.
2. **The king's spells could be cast through Settings.** In a fight, Back or the gear opens Settings, and the four small spell nodes lay
   on top of its list and took its taps. They are hidden while Settings is up (`body.settingsUp`).
3. **Back could not put the War Horn away.** With the horn's fan open, Back opened Settings underneath it, and every later Back did
   nothing. Back now closes the fan and the horn is kept (`BACK_LAYERS`).
4. **Back did nothing with some tips up.** Back looked for the topmost card at four points down the middle of the screen; a tip beside its
   anchor could miss all four. It now also looks at each open card's own middle (`topLayer` in `src/phoneBack.ts`).
5. **The rune row kept drawing under the camp**, dozens of times a second for as long as the camp was up, whenever a run with runes was
   left at its deploy: heat and battery for nothing. It is put away under the camp and comes back with the deploy.
6. **A fight could open slowed, or stopped.** A fight that ended with a spell half aimed left the aim's slow pace behind (with "Pause while
   aiming", its stop), and the next fight began at it until it eased back. Each fight begins at its own pace.
7. **A bouncing finger pressed any button twice**: a second hero hired, a second rank bought for a spell, the next set claimed. A finger that
   skips on the glass lands again within 70 ms on the same spot, faster than a person can tap twice. Such a tap and its bounces now make
   one click between them, on every button of the page (`isBounce` in `src/tapGuardRules.ts`, `src/tapGuard.ts`). Two quick taps still
   count as two, and so do two thumbs on two buttons side by side.
8. **A tip that came up beneath a card swallowed the tap on that card.** The Daily's Fight! did nothing at the first tap when the camp's tip
   had just come up under it: the popup guard, which holds taps for half a second after a popup appears, counted a popup the player
   could not see. One lying under the menu that was tapped no longer counts (`src/popupGuard.ts`).
9. **A chest's button opens the chest it shows**, wherever that chest lies in the pile by then. (Not seen to go wrong: the chest's own show
   covered the button in time. Made safe by rule.)
10. **Quick taps on one button after another could be lost.** On a busy page the next finger is down before the browser reports the first
    one's click; the ghost-click guard (MENU-GLITCH) held that click against the newer finger, took it for a stray and swallowed it. Each
    click is now matched to its own finger by its time, then its place (`liftOf` in `src/tapGuard.ts`).
11. **A bench hero's Recycle button could not be reached**: a tap on the card opens the hero's panel, which covers the bench and the button
    with it. It is gone from the card; the panel has "Recycle for N gold" at its foot, asking as the drag to the medallion does.
12. **The second of two merges tapped quickly did not happen.** While the first pair's thread of gold ran, a tap on the next pair was
    dropped. It now waits its turn (`mergeNext` in `src/main.ts`).
13. The road's pick of a Boon: Take, then the phone's Back while the Boon was still on its way into the seal, shut the screen at once but gave
    the Boon only a second later. A fight begun in that second went without it. Closed on its way, the Boon is now the run's there and then
    (`src/roadBoonsView.ts`; `faults.mjs --only boon-back`).
14. Skip on that pick, or the phone's Back, gave the three Boons up for good at one tap. Skip now asks ("Leave them? Tap again"; the director's
    call), and Back puts the same question and never answers it, however often it is pressed. A card may answer Back itself by the
    `omback` event (`src/phoneBack.ts`); `twoTap` returns its first tap alone for this (`faults.mjs --only boon-skip`).

**No meant tap is dropped.** `taps.mjs` proves it on the built game, against the clicks the browser itself made: quick taps on one button
and on two in turn, either side of the line between two buttons, a long press, a slip, a drag back to its start and the tap after it, two
thumbs and the tap after them, a mouse, Enter, a screen reader's click with no touch before it, a pager, a merge after a merge, a spell's
node then a tile 150 ms later, a tap as a card closes. 173 meant taps on the test buttons, none dropped; 30 of 30 bounces made one click. (Two fingers down at the same moment make
no click in Chrome at all: the browser's own rule.)

The director's two calls, on things seen in the hunt:

- **A fight is held while Settings is open** and runs on as it closes; it used to run on unseen. One the player had paused stays paused,
  with its card back (`paused: 'settings'` in `src/main.ts`). The music plays on under Settings, so its slider can be set by ear, while the
  held fight makes no sound of its own; a fight paused before Settings opened goes back to its quiet as Settings closes.
- **The defeat sting fades out quickly once the camp is on show** (`setScene` in `src/render/sound.ts`); it rang on for some seconds.

## The tools

In `tools/fix-fingers/`, against the built game (`ROOT=<folder>` for another build):

- `player.mjs`: the seeded player (`--seeds 1,2 --saves new,mid,rich --sizes 393,360 --steps 300 --jobs 2`, `--until N` for a seed's first
  steps). After every step: no fault on the console; something answers a tap; one flow screen at a time; nothing left lit, lifted,
  dragged, aimed or paused; the fight's clock running when nothing holds it.
- `twice.mjs`: every button that pays, buys, sends, builds, merges or begins, pressed twice within 50 ms and beside another, against a page
  where it is pressed once (`--only a,b --kinds d30,roll`, `--list`).
- `closed.mjs`: every closed screen's sound, loops and leftovers (`--rule 1`).
- `taps.mjs`: no meant tap dropped, every bounce one click.
- `faults.mjs`: the few steps of each fault fixed.
- `lib.mjs`: the three saves and the real touches.

## What was run

All in the built page, in a desktop browser made to send real touches. Nothing was run on a real phone.

- `taps.mjs` at 360x780, on the build with the sound branch merged in: 173 meant taps, none dropped; 30 of 30 stuttering taps made one click
  each. Two thumbs down at the very same instant make no click at all: that is the browser's own rule.
- `faults.mjs` at 360x780: every case passes (`music-under-settings` at 393x852 too).
- `player.mjs`: 15 players of 200 steps at 360x780, then more at 393x852. No fault. What it flagged was its own mistake: it took a fight held by
  a skill's sheet or by Settings for one left slowed; those checks now know the difference.
- `twice.mjs`: the castle's Upgrade, the stall's Buy, the daily chest, a quest's Claim, the achievements' Claim and Claim all, talents, Auto
  talents, Send again, a spell's Rank up, the Hall's Claim, a wave's card and March to battle. The Hall's Claim pressed twice moves on to the next
  set, which is right.
  The Boon pick's cards, Take and Skip, Auto merge with twin runes, a hero's Rank up and the Rookery's chest shop too (the list of heroes ready
  to rank up is gone from the game). A tap as the pick closes still
  falls on Hire under it (left as it is, the director's call): Skip's question now stands between the two.

- The random player at 412x915: nine players of 200 steps, no fault.
- `closed.mjs --rule 2`, the phone's Back from everything one and two buttons deep: the late-game save at 393x852 on all five tabs, the mid-game
  save at 360x780. Its one FAIL is no fault: Back on a chest as it bursts hurries the show, so its loot is seen, and the next Back collects it.
  (On the Heroes tab it presses the buttons, not the heroes on the painted plain.)
