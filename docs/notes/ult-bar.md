# ULT-BAR: the ultimate's gauge, and the fight paused while a hero is inspected

The owner: "The ultimates bar needs to be more obvious", and "Fights pause when you click on a character mid battle so you can inspect
your hero".

## The ring (`src/fightHud.ts`, `src/ultBar.css`, `src/ultBarRules.ts`)

The pearly wash that filled behind each hero row has gone. In its place is a gold ring that fills clockwise round the portrait from the top.
The owner chose it over a gold gauge beside the portrait (both are in `lookround-393`): "I like the line that goes around the portrait
for an ultimate". To read well partway, it is 4 px (3 px on the compact rows), on a dark track that shows the unfilled part, with small
ticks at its quarters. It sits over the portrait's painted frame and takes no room from the name and bars. Gold now means only the
ultimate: an SP pool's bar is amber, in the rows and in the stats panel.

- **Nearing full** (from `ULT_NEAR`, three quarters): the ring and the row glow, brighter the nearer it is (`meterLook`).
- **Full:**
  - The row flares once: a burst of gold out from the ring, the ring flashing white-gold, and the cue bank's `holyChime`
    (`ULT_FLARE_CUE`, the page's `onUltFlare`).
  - Then the row is lit gold and pulses steadily, with "ULT" on the portrait's foot whether Auto is on or off. The pulse and the row's
    title say to tap it.
- **Auto:** an ultimate Auto fires before its row could show it full flares as it goes. `flareNow` never flares twice for one ultimate
  (`FLARE_GAP_MS` of battle time).
- **On the board:** a full hero has a gold glow at its feet, breathing with the row (`UnitView.ultFull`, set by the page; looks only).
- **The stats panel's ultimate pill** echoes the ring: a gold fill, the glow from three quarters, "ULT" and the pulse when full.
- **Reduced motion:** no pulse, no burst: a steady bright frame, and a steady glow on the board.
- **Sizes:** the rows keep their size (46 px, the compact rows theirs), so nothing else moves.
- A tap on a full row fires the ultimate as before.

## The pause while a hero is inspected (`src/heroLiveRules.ts`: `inspectPaused`, `pickAfterCast`)

While HERO-LIVE-STATS shows a hero mid-fight (a tap on it on the board, or on its row when its ultimate is not full), the page's clock stops
feeding the battle's ticks. This is the same lever as the aim's pause (KING-FIRST 6), so the sim knows nothing of it and stays
deterministic.

- **What holds:** with `b.t` still, the stats' bars, timers and buff times hold, and the fight's sound cues wait (no events come). The
  music and ambience go on.
- **What shows:** a shade about half dark lies over the board and every fighter (`PAUSE_SHADE`, `Game.shadePause`; the sky behind the board
  to match), and "Paused" sits over it (`body.inspectPaused`). The picked hero is lifted above the shade, lit, its ring and chevron
  bright. The stats stay bright.
- **Closing and swapping:**
  - "‹ Skills", the same hero, or the empty board or a foe close the stats and the fight goes on.
  - Another hero swaps the stats and stays paused.
  - A king's spell cast by any path (a tap, the fan's drag, a whole-field spell) closes the stats and the fight goes on.
  - The wave's end, a loss and a duel's new board close them (`pickNow` keeps a pick only in a fight).
- **The spell fan:** while it aims, its own quarter pace (or "Pause while aiming") has the say. When it shuts, the stats hold the fight
  again.
- **A show already playing** (an ultimate's moment, an Eidolon's call) runs on its own clock and finishes. No new one starts while paused,
  as no tick runs.
- **The freeze-fix belts:** `waveEndStuck` runs only once a fight is over, and `momentLimit` bounds shows, which keep playing. The
  Diagnostics log counts gaps between frames, and the frame loop keeps running, so paused time is never taken for a stall.
- There is no Settings switch (the owner asked for none).

## Checks

- `test/ult-bar.test.ts`: the ring's look (none, near, full; nothing while locked), and the flare: once as it fills, once as Auto fires
  one it never showed full, never twice for one ultimate.
- `test/inspect-pause.test.ts`: paused only with a hero picked in a fight; the fan aiming has its own pace; the same hero, the empty board
  or a foe close the stats; another hero swaps them; a cast closes them.
- `node tools/ult-bar/shots.mjs` at 393 x 852, 360 x 780 and 412 x 915, every check ok:
  - The rows at 30%, 55%, 85%, 95% and full, toasts hidden.
  - Every row 46 px as before; the spell fan and Advance clear of the rows.
  - The full hero's glow on the board.
  - The flare's frames (393).
  - Reduced motion: a full row with no animation.
  - The pause: the clock still with the stats open; "‹ Skills" resuming; the fan aiming over the stats pacing the fight its own way and
    holding again as it shuts; an ultimate's show playing as the stats open finishing, the fight then held.
  - Auto ultimates flaring as they fire (393).
- Pictures are in `docs/samples/ult-bar/`:
  - `rows-*`: the rows.
  - `screen-*`: the whole screen.
  - `board-glow-393`: the glow on the board.
  - `flare-strip-393`: the flare's frames at 0, 60, 140, 300, 500 and 750 ms.
  - `rows-still-393`: reduced motion.
  - `paused-*`: the pause.
  - `lookround-393`, `screen-before-393`: the look round, before and the two tries (the gauge and the ring; the ring was chosen).

## The sky in the shots

The blocky pink and blue clouds and the black shapes in the autumn land's sky are the land's own pixel-art layer
(`src/art/areas/autumn/bg2.png`, 576 x 324, its birds drawn in), shown pixel-sharp as every backdrop is. They are the same on main and are
not a fault of the capture.
