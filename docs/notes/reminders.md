# Reminders

The phone tells a player who is away two things: a building is finished, and the stamina is full. Settings, Gameplay, "Reminders"; off until
the player turns it on.

- **The Android app only.** A web page cannot leave a notice with the phone for later, so the switch is not shown there.
- **No server.** As the game goes out of sight (`startReminders`, `src/reminders.ts`), what is due (`remindersFor`, `src/reminderRules.ts`) is
  handed to the phone's own alarms by `@capacitor/local-notifications`. As it comes back they are all taken away, the ones shown too, so none
  comes up over the game.
- **Not at night.** One due between 22:00 and 08:00 by the phone's clock waits until 08:00. One due within a minute of leaving is not sent.
- **Asking.** Android asks the player as the switch is turned on, not before. Refused, the switch stays off and its row says where to allow it.
  Turned off later in the phone's settings, the switch goes off at the next start.
- **Not to the minute.** An exact alarm needs a permission Google wants declared, so a reminder may come some minutes late.
  `test/store-ready.test.ts` fails if a plugin brings one in.
- **Permissions** the plugin brings: `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED` (reminders outlive a restart), `WAKE_LOCK`.
- **The words** speak of the player's own keep and never of the Shop: Google Play is strict about notices that advertise.
- **The icon** is the app icon's own outline in white (`node tools/reminders/icon.mjs`).

Checks: `npm test -- reminders store-ready`; `npm run web && node tools/reminders/check.mjs` (the switch at three phone sizes, and what the
page hands a stand-in for the phone). The Android build has not been compiled here, and no real phone has shown one yet.
