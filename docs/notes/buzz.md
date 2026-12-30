# Vibration

The phone buzzes at three moments (`src/buzzRules.ts`, `src/buzz.ts`):

| Moment | Buzz |
| --- | --- |
| Heroes merge | 18 ms; two short ones for grade 3 or more |
| A hero's ultimate fires | 35 ms, and not within 0.9 s of the last buzz, so a party on Auto does not run together |
| A boss falls | two, about a quarter of a second in all; again if it gets up and falls again |

- Settings, Display and motion, "Vibration" turns it off. It is on to begin with.
- Nothing buzzes with the page hidden or for a fight running on behind the home screen.
- iPhones cannot: Safari gives a page no way to vibrate. The switch is not shown there, nor on a desktop.
- The Android app needs the `VIBRATE` permission for it. It asks the player nothing.
- The hooks are in `main.ts` alone, beside the sounds (the fight's tick and `showMerges`): the effects' files are untouched.

Checked by `test/report-buzz.test.ts` and `tools/report-buzz/check.mjs` (`docs/notes/report-problem.md`).
