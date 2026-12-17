# CASTLE-TAP 2: a tap on a hero on the Castle map

`node tools/keep-map/check.mjs` failed its last step, "tapping knight opens its sheet", on main (0.773.0) as on `claude/ravens-1` and
`claude/ravens-4`. It is the owner's bug, not the check's timing.

## The cause

The tap reached the map. Instrumented, the check's click gave `pointerdown`, `pointerup` and `click` on the map's canvas, nothing
swallowed (not the popup guard, not a stale canvas). `KeepMapView.tap` ran, found the hero under the finger and then opened **the keep's
card** (`hooks.keep`). The hero was walking in front of the keep.

LOOSE-ENDS made a building, the Hall or the keep under the finger win over a hero strolling past it (`tapWinner`), so that a hero walking
past a door does not steal the tap meant for the building. A hero is found within a generous reach of the finger (24 world px, 15 screen
px at least). But the keep's tap box is large, and the heroes' streets run round it, in front of it and the buildings. A hero standing
there could not be tapped at all: a tap square on the figure opened the keep or the building behind it. On a phone, that is "taps on the
castle map not working". The check failed only when its hero happened to stand over a building (the knight, druid, archer, wizard and
samurai each did in one run or another), so it looked like timing.

## The fix

The rule keeps LOOSE-ENDS' intent and adds one case (`tapWinner(hit, built, hero, onBody)` in `src/keepMapRules.ts`):

- a tap **on the hero's figure** opens the hero, whatever stands behind it;
- a hero merely **near** the finger still gives way to a standing building, the Hall or the keep;
- a hero still wins over an empty or open plot; Duchess is still first.

The figure is a box about the hero's body's middle: 10 world px either side and 18 up and down (a walker is 40 tall), scaled by the zoom,
never less than 10 by 14 screen px, so a finger can land on it zoomed out (`HERO_BODY`, `onHeroBody`). It is always smaller than the
reach a hero is found within, so a tap beside a hero at a building's door still opens the building. `KeepMapView.tap` measures the tap
against the nearest hero's figure and passes it on. Nothing else on the map changed: not its art, and not `ravenFlock`.

## The check

`tools/keep-map/check.mjs`'s last step skipped itself when no hero was in the zoomed view, three runs in six. It now centres the camera
on a hero when none is in view, and fails if there is still none, so the tap is tried at every phone and save.

## Checks run

- `test/castle-tap-2.test.ts`:
  - `tapWinner` with a tap on the figure over the keep, the Hall and a building (the hero), and near it (the piece), with no hero;
  - `onHeroBody`'s box at the closest zoom and zoomed out, and that it is smaller than the reach;
  - the view asks the rule with the tap's place.
- `npm test -- castle-tap-2 loose-ends keep-map`: 37 of 37 pass (LOOSE-ENDS' own `tapWinner` cases unchanged).
- `npx tsc --noEmit`: clean. `npm run web`: builds.
- `node tools/keep-map/check.mjs` at 393 x 852, 360 x 780 and 412 x 915, the fresh save and the old: every step passes; the hero tap
  opened its sheet in all six (before: failed on main, the tap opening the keep's card).
