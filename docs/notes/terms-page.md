# TERMS-PAGE: the Terms of Service for the store listings

The owner needs a Terms of Service address for the Google Play listing (and the App Store's later).

- **The page:** `docs/store/terms.html`, in the privacy policy's form (plain HTML, readable on a phone, light and dark, the same contact,
  dated at the top: 17 December 2026). Short, plain British English. It says: the game is free to play with optional purchases
  through Google Play (and later the App Store); what is bought (ravens, crowns, bundles, looks) is a personal licence to use it in the
  game, with no cash value, not to be traded, sold or exchanged for money; refunds follow the store's refund policy and the player's
  statutory rights, which the terms do not limit; saves are on the device and uninstalling or clearing data can lose them, while
  purchases can be restored from the store; fair play (no cheating tools or taking the game apart for an advantage); the game is given
  as it is and may change, be rebalanced or have features retired; liability limited only as far as the law allows, consumer rights
  intact; changes posted with a new date; a link to the privacy policy. No governing country or jurisdiction is named.
- **Served at** https://hpatter9.github.io/legends-of-the-fall/terms.html: `build.mjs` copies it into out/web as `terms.html` beside
  `privacy.html`. Like the privacy policy it is read online, so it is not in the service worker's FILES.
- **In the game:** `TERMS_URL` beside `PRIVACY_URL` in `src/storeLinks.ts`; Settings, About has a "Terms of Service" row under the
  privacy policy's, its link opening the page in the phone's browser (`docs/samples/terms-page/about-393.png`, and the page itself,
  `terms-393.png`).
- **Test:** `test/terms-page.test.ts` (the page is there, copied by the build to the address the game and the notes give, dated, with
  the privacy policy's contact and a link to it, saying what was asked and naming no jurisdiction; Settings links it).
- **Notes:** the address is in `store-readiness.md` (its summary and its Terms of Service section).

Checked: `npm run typecheck`, `npm test -- terms-page store` (21 pass), `npm run web` (out/web/terms.html), Settings, About at 393 x 852.
