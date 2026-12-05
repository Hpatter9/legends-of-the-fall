# The spells round the book (SPELL-PEEK)

The owner's ask: "I want a way to know where my spell cooldown is without clicking. The spell book. Maybe smaller spell emblem circles
that sit just outside the spell book and enlarge when you click the book into exactly what we have now."

## What it does

THUMB-HUD's spell book (`#spellFan`, bottom right since COMBAT-KING) keeps its fan; while the fan is shut, its nodes rest round the book.

- **At rest** each slotted spell (and the Decree's crown, the fan's last node) is a small circle, 22 px (`PEEK`), in a tight arc on the
  board's side of the book: from straight up round to level, never below the book's middle (`peekLayout`, `PEEK_FROM` 90 to `PEEK_TO` 0,
  at least `PEEK_RADIUS` 44 px out, spaced `PEEK_GAP` apart). Each shows (`peekState`):
  - **cooling:** the circle dimmed (the bronze orb, the icon greyed) and its ring sweeping gold round it as the cooldown comes back;
  - **short of mana:** a blue ring and the icon tinted blue (a cooldown still running is told before the mana);
  - **ready:** the lit orb and a whole gold ring, with a brief bright pulse as it comes ready;
  - the Decree's crown with its ring filling as its meter does.
  Their costs and names are left for the open fan.
- **A tap on the book**, or on any small circle, opens the fan: the circles grow and travel out to exactly today's nodes, places, tap
  and drag-to-cast (they are the same nodes: each rests shrunk to 0.44 at its circle and flies from there, `--fx` / `--fy`). Shutting the
  fan shrinks them back. No cast from a resting circle (the director's rule: ask first).
- Only the slots open show (SPELL-SLOTS): the fan's own spells. With no spells and no Decree, no circles. Not in a duel, not outside a
  fight.
- **Reduced motion:** the circles appear and go with no travel, and no pulse.
- **KING-FIRST 6's slow-down** is still only while the fan is open or a spell is carried (`aiming`): resting circles change nothing.

## Keeping it cheap

The places are worked out once the book is on the screen (a new fight, a resize), never a frame (`laid`). The rings are the nodes' own
CSS conic gradient (`--cd`), written only when a cooldown moves a fiftieth or a state changes (the fan's `refresh` key), so a frame
with nothing new writes nothing. COOL-RUN's measure (`node tools/cool-run/measure.mjs --only fight --nodraw`, 412 x 915, CPU x4) on
0.716 and this build: 8.1 and 8.0 frames a second on this machine's software graphics, 1002 and 1019 busy ms a second, style and layout
253 and 247 ms: the same within the run's spread.

## Checked

- `npm run typecheck`, `npm run web`, and `npm test -- thumb-hud spell-fan king-first combat-king cool-run` (115 pass; `thumb-hud` has a
  new test: the arc on the board side, clear of the book, never below its middle, on the screen and apart at each width and count,
  and the states).
- `node tools/spell-peek/shots.mjs` (new; `TAG=before ROOT=<a build of main>` for the old book; `--clip` records the open and shut) at 393
  x 852, 360 x 780 and 412 x 915: the circles at rest with mixed states (the free Basic ready, Pike Wall cooling, Shield short of mana,
  the Decree's crown), each 22 px, on the screen, over the board, clear of the War Horn, the hero rows and the rune bar; a tap on one opens
  the fan; the book shuts it and they are back round it. No page errors. `docs/samples/spell-peek/peek-<width>.webp` (before and after,
  at rest and open) and `rest-close-<width>.webp` (the corner close up). The clip of the open and shut at 393 is on
  `claude/eidolon-clips` (`docs/samples/spell-peek/spell-peek-393.mp4`).
- THUMB-HUD's own shot tool (`tools/thumb-hud/shots.mjs`) counts a shut fan as its nodes back at rest round the book, as well as hidden.
