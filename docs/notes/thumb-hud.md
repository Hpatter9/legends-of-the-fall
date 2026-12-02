# THUMB-HUD: the king's spells under the thumb, and easier merging

Branch `claude/thumb-hud`, from main 0.642.0. A preview for the owner: not to be merged until the owner has seen it. The version and
`src/updates.ts` are unchanged.

The owner's asks:

1. "I want the king spells to be moved on the battle screen. Reaching up across the screen to cast isn't a good method. Maybe it'll be a
   button to open spells, with the spells shooting off of it into their own spell nodes that you click on to cast from there, or tap and
   drag out."
2. "Merging is still difficult with a finger on the screen in the way. Make this easier."

A redesign of the king's spells is being planned elsewhere (`claude/king-first-design`: three slots, cast by hand, no Auto). The control
here works with today's spells (one to four slots, and the Auto spells switch) and needs no change for three hand-cast slots: the fan lays
out any count from one to four, and the Auto switch is one element that can simply be left out.

Nothing in the sim changed. The page casts through the sim's own `castSpell` (and `snapSpell`) as before, and merges through `merge`.

## 1. The spell button (`src/spellFan.ts`, `src/spellFanRules.ts`, `src/spellFan.css`)

- **Where.** One round button, 60 px, on the hero rows' panel's top edge at the **left** (`#spellFan`, a child of `#panel`, `left: 8px;
  bottom: calc(100% + 10px)`): the board's bottom-left corner, the mirror of the War Horn at the right. It shows only in a fight, and is put
  away in a duel (`body.inDuel`). The camera keeps the fight clear of it (`registerCamCover('#spellFan')`), as it does of the horn.
- **What it shows.** The spellbook's medallion (`ui/buttons/tab-spells.webp`, lit `tab-spells-lit.webp` when a spell is ready or the fan
  is open), a blue ring round it filling with the mana, the mana's number on a badge, and a breathing gold ring (`ready-ring.webp`) while
  any equipped spell can be paid for and is off its cooldown.
- **Tap it**: the spells burst out of it as nodes along an arc, up and to the right (`fanLayout`: from 92° round to 22°, the least radius
  at which neighbours keep 8 px apart, at least 100 px; four nodes sit on a 143 px arc). Each node is the gold orb with the spell's icon,
  its cost on a blue badge and its cooldown as a dark wedge that shrinks; one that cannot be paid for is bronze and grey. A ring of gold
  light is thrown off the button as they burst, and each node flies out a beat after the one before (`burstDelay`, 40 ms). Tap the button
  again, or the board, to shut it.
- **Cast by taps.** Tap a node: a spell over the whole field casts at once and the fan shuts; one that wants a tile is chosen (its node
  lit, its name over it), the other nodes and the switch step back so the board is clear, the button shows a cross, and a line beside the
  button says "Light Lance: tap a tile · ✕ to cancel". A finger or pointer over the board shows the tiles it would hit (as before), a tap
  on the board casts it there and the fan shuts. The cross, or the same node again, puts it back.
- **Cast in one motion.** Press on the button (the fan opens at once), drag out over a node (it lights: that spell is picked; slide on to
  another to change your mind) and on to the board: the spell's icon rides over the finger and the tiles it would hit show. Let go on the
  board to cast; let go back on the button to put it back. Once the spell has been carried out onto the board the other nodes step back
  and no longer count, so a foe standing under where a node was can still be aimed at (`stepped`, `nodeAt`). Letting go on a node chooses
  it as a tap would. (`fanRelease` holds the rule.)
- **Auto spells** moved from the top row to the button: while the fan is open its switch (the same `fhAutoSpell` medallion, 40 px) sits
  beside the button on the panel's edge, under the arc. The ULT switch stays in the top row.
- **The fight slows a little** while the fan is open or a spell waits for its tile: to half pace (`AIM_RATE` 0.5), eased in and out over
  about a fifth of a second (`aimRate`). It is the renderer's clock only (how much battle time each frame asks for, and the effects'
  step), never the sim's rules or its ticks. Half pace felt right in the shots: the fight is still plainly moving (so it never reads as a
  pause) but a target does not walk off while the thumb travels; a third was too sluggish and three quarters barely noticed.
- **Reduced motion**: no burst, no flourish, no breathing ring: the nodes simply appear where they rest.
- **Gone from the top**: the four orbs under the top bar (`#spellCards`) and their old drag. The top row keeps the mana box (which is also
  the Decree's button, KING-SPELLS batch 2) and the ULT switch, laid out by HUD-EVEN's rule as before. The skill banners that stack at the
  left edge over the hero rows now start beside the button (`left: 76px`), not under it.
- **The guided first run** points at the button (and, once the fan is open, at the first node it can pay for, and at the switch);
  its two lines say so (`firstStepsRules.ts`).

Not changed: the Last Stand's own orb row (`#stand .stOrbs`, `standView.ts`) keeps its orbs at the top; the same button could take its
place there once the owner has seen this one.

No new art was needed: the button and nodes are the game's own painted pieces (the spellbook tab, the gold, lit and bronze orbs, the
ready ring, the cross).

## 2. Easier merging (`src/mergeDropRules.ts`, `src/main.ts`, `src/easyMerge.css`)

How it worked (MERGE-TWO, EASY-MERGE): drag a bench card or a fielded hero onto its match; the held hero was drawn 24 px over the finger;
a drop merged when the finger, or the feet over it, was on the match's drawn body padded by 28 px; tap one then tap its match also merged,
but nothing lit to show the matches until a drag began, and the tap had to land on the match's own tile.

- **Lifted over the finger.** A held hero's feet are drawn 44 px over the finger (`HOLD_LIFT`, was 24) and 10% larger (`HELD_SCALE`), so
  neither the fingertip nor the hand hides it. Its drop tile is the one under its feet, as before, so the lit tile still says where it
  lands (placing aims at `y - HOLD_LIFT`).
- **Every match glows and pulses** while a hero is held (EASY-MERGE's gold outline, kept), and the match's cards on the bench pulse gold.
- **The snap.** Within a generous reach of a match (its drawn body padded 40 px, `SNAP_PAD`, from the finger or the lifted feet), the
  held hero snaps onto it: it is drawn standing over the match, the match's outline turns steady and thick, its tile burns brighter, and
  the pill over it reads what the two make, "Merge → ★★" (`mergePreview`: the grade the match rises to). It holds a little past the reach
  (`SNAP_STICK`, 22 px), so it does not flicker on the edge; it never takes a drop squarely on another hero (that one still swaps or
  places). Letting go merges. (`snapTarget`.)
- **Tap to merge.** Tap a hero (its card, or it on the board): its matches light at once, on the board (the pulse) and on the bench (a
  gold pulse), and a tap on or near a lit match (its body padded as the snap's) merges them. No dragging at all.
- **The Merge button.** A hero with a match ready wears a small gold "Merge" pill on its card (it took the place of the ⇧ badge): a tap
  merges the pair as Auto merge would pair them (the fielded one, or the older, is the one that stays).
- Auto merge is as it was.

## Checked

- `npm run typecheck`; `npm run web`.
- `npm test -- thumb-hud merge-drop merge first-steps fight-hud safe-rect ui-standard phone-back hud-even`: all pass. New
  `test/thumb-hud.test.ts`: every count of spells (one to four) fans on the screen at the three sizes and both sides, clear of the button,
  the Auto switch and each other, never over the hero rows; the arc's order; a node's reach; what letting go does; the burst's stagger and
  none for reduced motion; the pace eases to half and back; the snap's reach from the finger and the lifted feet, its hold and its letting
  go, never onto another body; the preview's words. `first-steps` caught the new coaching line at three sentences; it is two now.
- `node tools/thumb-hud/shots.mjs` (after `npm run web`), at 393x852, 360x780 and 412x915 (results in the director's message): the
  button low on the left on the rows' edge, clear of the horn, no orbs left up top, glowing with a spell ready; the fan's four nodes on the
  screen over the board, the switch beside it; a second tap shuts it; a node tapped, the cross and the line, a tap on a foe casts it (the
  mana falls) and the fan shuts; press, drag out over a node and on to a foe, the icon over the finger, letting go casts; half pace while
  open and back. Merging: the held hero's feet 44 px over the finger, its match lit; a drop a finger's width off the match, past the old
  reach (found on the page: missed by the old body-plus-28 px rule, taken by the new one, on no other hero) snaps with "Merge → ★★" and
  merges; a tapped card lights its match and a tap on it merges; the card's Merge button merges a pair; no sideways scroll, no page errors.
  `ROOT=<main's build> TAG=before` takes the same moments on main.
- `python3 tools/thumb-hud/sheet.py` makes the contact sheet: `docs/samples/thumb-hud/contact-sheet.png` (before and after, the spells
  and merging, at the three sizes); the single shots are beside it (scaled to 1x and cut to 256 colours to keep the repo small).
- Not run: the whole suite, and the older HUD tools that measured the top row's orbs (`tools/hud-even/shots.mjs` and its kin now find
  two pieces in that row, not six).
