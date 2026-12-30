# Report a problem

A tester taps Settings, "Report a problem", writes what went wrong and sends a report. Before this, an error on a tester's phone left
nothing to go on: Diagnostics keeps the game's stops only.

## What it does

- **The card** (`src/reportView.ts`, a standard ornate card): a box for the player's words, the whole report under it, then Copy, Close and
  Send. What is shown is the very text that is sent. The card of a game that could not start (`startFailed.ts`) offers it too.
- **What is in it** (`reportText`, `src/reportRules.ts`): the player's words, the time, where they were (the tab, or the army, wave and
  speed), the phone's model when the browser tells it, the version, browser, memory and screen (Diagnostics' heading), the build, the
  battery saver, the last ten different errors and the last five stops. Not the save, and the card says so.
- **The errors** (`src/report.ts`): what nothing catches (`error`, `unhandledrejection`), and what the frame, the drawing, a guarded part of
  the fight, a saved run's board and the start catch. Kept in `legends.faults`; the same one again is counted. Page addresses are cut to the
  file's name. A full storage gives the list up for a save (`SPARE_KEYS`).
- **Sending**: the Android app opens Android's share screen (`@capacitor/share`, since the web view has none); a browser opens its own; one
  with none opens a mail with no address, cut to 1,800 characters. If none opens, the report is copied and the card says so.

## The game sends nothing

No server: the player sends it themselves. That keeps Google Play's "No data collected" answer, and
`test/report-buzz.test.ts` checks for one. A report that posted itself would change the answer. The privacy policy says what a
report holds and what it is used for. 
**The address.** Reports are to go to a support address of the owner's own. Until there is one `REPORT_TO` (`src/reportRules.ts`) is empty and
Send opens the share screen. Fill that one line in and Send opens a mail to it instead (the player still sends it), and the card says where
it goes.

## Checks

`npm run web && node tools/report-buzz/check.mjs` (the card at the three phones, and the vibration in a real fight);
`npm test -- report-buzz`. The Android build with the share plugin has not been compiled here (Google's SDK host is not reachable), and
neither the share screen nor the vibration has been tried on a real phone.
