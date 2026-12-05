# HERO-LIFT: the inspected hero lifted out of the board

The owner: "When in battle or in between waves, and you click on your hero to inspect. I want the hero to be enlarged and pulled up to be
clearly visible while the rest of the screen darkens. With the auras and glyphs still rotating around them. They will hover just above the
status menu. This way you can see how they look in battle. Then closing that snaps them back down into position."

## What it does

There are two inspects, and both lift the hero:

- **In a fight** (HERO-LIVE-STATS: a tap on a hero, or its row; the fight pauses, `inspectPaused`).
- **Between waves** (DEPLOY-INSPECT: a tap on a placed hero on the deploy screen; its stats in the bench's place).

**Opening.** The hero tapped glides up out of its tile, with a small overshoot at the top, and grows to 2.7 times its board size
(`LIFT_SCALE`). It settles centred, its ground ring just above the stats panel's top (`hoverAt`), and bobs gently there, 5 px over 1.8 s
(`bobAt`). A tall hero on a short screen is lifted a little less, so that its head, its aura's shell and the bob clear the top bar
(never less than 1.4 times, `LIFT_MIN_SCALE`).

**The veil.** Everything else dims under the veil (`LIFT_PARTS`, `dims`):

- **On the board,** a dark layer over the board, the foes, the other heroes and the king (0.66 at full lift, `VEIL`; never lighter than
  the fight's own pause shade of 0.5). It is the fight's pause shade, now laid between waves too, under the lifted hero.
- **On the page,** the sky behind the board and the HUD (`body.heroLift`, `src/heroLift.css`, the list `HUD_DIMMED`): the top bar, the
  spells, the boss bar, the runes' row, the traits, relics, bench and buttons, the spell fan and the War Horn.

**What stays bright, lifted with the hero and scaled with it:** these hang on the sprite's own root.

- its idle;
- its combat-grade aura (ring, wisps, shell and motes);
- the runes it wears, still circling (`wearers` lays the ring at the hero's board size, and the lifted root grows it);
- its ULT gold at its feet.

The stats panel stays bright. The pick ring, the chevron and the health bar are hidden while it is lifted (`UnitView.lifted`). The
fight's "Paused" moves up to the top of the board, clear of the hero.

**Closing** comes from any of these:

- "‹ Skills" or "‹ Back";
- a tap on the same hero (its row, or the lifted hero itself);
- a tap anywhere on the board: while a hero is lifted, a tap on the canvas only closes it (`tapClosesLift`);
- a spell cast;
- the fight's end.

The hero snaps back to its tile with a quick ease (190 ms against the 340 ms glide up, `LIFT_OUT_MS`), from wherever it had got to, and
the veil lifts with it. Picking another hero straight from one lifted drops the first back at once and lifts the second.

**Reduced motion.** There is no glide and no bob. The hero is up at once and fades in over 150 ms (`LIFT_FADE_MS`); on closing it is back
on its tile at once and fades in there. The HUD's dimming eases over 0.15 s.

## Looks only

The sim is not touched. Each frame, after the camera is placed (`Game.layLift`), the page lays the lifted hero's own sprite: its root's
position and scale, from its tile's to the hover's (`liftPose`), and its depth over the veil. Nothing else moves. The sprite's own `update`
puts it back on its tile at its own size every frame, so letting it go needs no restoring. The unit is never moved; the test reads the
page's code for that, and the shots check the tile is the same afterwards. The fight stays paused while inspecting, as before.

## Cost

The lift adds no picture and no new sheet: it is the sprite already drawn, moved and scaled, and one rectangle (the existing pause shade).

- **Panel position.** The stats panel's place is read at most every 400 ms while a hero is lifted, not every frame.
- **HUD dimming.** This is a CSS filter on a dozen elements, set once when the lift opens.
- **A frame.** A frame with a hero lifted draws the same as one without, less the hidden bar, ring and chevron.

## Files

- `src/heroLiftRules.ts`: the rules.
- `test/hero-lift.test.ts`: the hover place and scale, the fit, the glide and snap, reduced motion, the bob, the veil, what dims, and a
  tap closing it.
- `src/main.ts`: `liftWanted`, `stepLift`, `layLift`, `closeLifted`, and the veil in `shadePause`.
- `src/render/unitView.ts`: `lifted`.
- `src/heroLift.css`.

## Shots (`node tools/hero-lift/shots.mjs`)

The shots are at 393x852, 360x780 and 412x915, DPR 2, in `docs/samples/hero-lift/`:

- between waves: rising (`deploy-rising`), lifted (`deploy`), mid-snap (`deploy-snap`) and back (`deploy-back`);
- mid-fight: the hero nearest the top of the board (`fight-top`), the one nearest the bottom (`fight-bottom`), and the Cleric at combat
  grade 3 with three runes worn (`fight-grade3-runes`);
- the snap back mid-fight (`fight-snap`) and the rows back (`fight-back`, 393 only);
- reduced motion (`reduced`, 393).

The tool makes the foes sturdy so that the fight lasts through every shot. That is the tool's own staging, not the game. Its checks, at
every size:

- lifted and centred, just above the stats panel, 1.4 to 3 times its size;
- the veil at 0.66 and the HUD dimmed;
- the fight paused and its clock held;
- the runes circling;
- closed by a tap on the veil, a tap on the lifted hero and "‹ Skills";
- back on its tile at its own size, the unit not moved;
- no sideways scroll and no page errors;
- with motion reduced: no glide, no bob, back at once.

Test run: `npm test -- hero-lift hero-live ult-bar rune-float deploy-inspect ui-standard`: 79 pass, 0 fail. `npm run typecheck` and
`npm run web` pass. The shots tool passes every check at all three sizes and with motion reduced. The 393 set was taken again after
"Paused" was moved below the top bar. In the 360 and 412 fight shots, "Paused" still sits under the bar, as before that one-line CSS move.
