# Store readiness (Google Play first; the App Store at the end)

The owner's ask: release the game to the app store soon, without running into many issues. This is an audit of the Android app
(`docs/notes/android-app.md`: Capacitor wrapping `out/web`, built by `.github/workflows/android.yml`) against Google Play's rules, made on
0.590.0 (branch `claude/store-ready`), 14 November 2026. Each item is **pass**, **fail** or **owner action**. "Fixed" marks what this
branch changed.

## The short version

*(Brought up to date on 17 December 2026, STORE-READY 2, against main 0.771.0: section 8 is the re-check, row by row. The audit
below is the record of 14 November (0.590) and STORE-KIT's update of 26 November (0.633), with its rows marked as each was done.)*

**The game side is ready for Play.**

- **Size.** The 0.771.0 bundle (AAB) is 373.7 MB (356 MiB). bundletool in the release run reads the base module at **6.1 MB**, far
  under Play's 200 MB, with the web files in an install-time asset pack of 366.5 MB. The workflow stops a release whose base module is
  over 200 MB, or whose asset pack is over Play's 1.5 GB. With FILM-WIRE-2's films (measured 18 December, PLAY-SIZE 2,
  `docs/notes/play-size.md`): base 6.1 MB, the pack 437.7 MB, the bundle 444.7 MB; the films need only be faststart (a test checks).
- **The Android project.** Target API 36, portrait, the `INTERNET` and Play Billing permissions only, the release key, the save
  backed up. The Play build has no update check and no Developer page.
- **Credits and licences.** Every asset file the game can ship has a credit (CREDITS-NOW's audit: "Every asset file has a credit").
- **The privacy policy is online**, and its words match the game:
  **https://hpatter9.github.io/legends-of-the-fall/privacy.html**.
- **The terms of service are online** (TERMS-PAGE):
  **https://hpatter9.github.io/legends-of-the-fall/terms.html**.
- **Purchases.** The Shop's seventeen products, with the odds of every paid random outcome shown. One gap: the release run built the
  Play bundle with `REVENUECAT_ANDROID_KEY` empty, so **today's AAB has no Shop**. That is fine for the closed test. The Shop comes
  with the first build after the key is set (checklist step 9).
- **Memory.** `game.js` is 9.4 MB (it was 208 MB): option C landed in PLAY-SIZE C (0.602).
- **Coming with RAVENS** (`claude/ravens-1`, in progress): summoning stones become ravens. The product IDs stay the same, but five
  products get new names, the description wording changes, and the screenshots should be taken again (section 8).

**Left: the owner's steps in the Play Console, in order** ("today" means it can start on today's AAB, v0.771.0 from the GitHub
release):

1. **Today: create the app.** Play Console, Create app: name "Legends of the Last Keep", default language English (United Kingdom),
   Game, Free. Accept the declarations.
2. **Today: Play App Signing.** When it asks, choose to **upload your existing release key** (the keystore the GitHub builds are
   signed with). Do not let Google make a new one: then your installed app can update from Play and keep its save.
3. **Today: internal testing.** Testing, Internal testing, Create release: upload `legends-of-the-last-keep-0.771.0.aab` from the
   GitHub release, add yourself as a tester and install it from the link on your phone.
4. **Today: start the closed test (the 14-day clock).** Testing, Closed testing: make a track, add **at least 12 testers** (a Google
   group or email list), promote the same 0.771.0 release to it, and send the testers the opt-in link. The clock runs while 12 or more
   stay opted in for **14 days in a row**. Uploading newer builds to the track during the test does not restart it.
5. **Today: App content.** Privacy policy (the address above); Ads: No; Data safety (section 7's answers); Content rating (section 3
   and section 7: in-app purchases yes, random items purchasable yes); Target audience 13 and over.
6. **Today: the store listing's words.** Title, short and full description (section 5), category Game, Strategy, contact email,
   "Contains in-app purchases". Use today's eight screenshots and the icon from `docs/store/` for now; Play needs a full listing
   before the closed test can go out.
7. **When RAVENS has landed: create the products.** Monetise, Products, In-app products: the seventeen IDs in section 7, item 1, with
   the names in section 8's table. Activate each one.
8. **Then: the service account and RevenueCat.** Section 7, items 2 to 4: API access and a service account, RevenueCat's project and
   products, and the entitlements.
9. **Then: the key.** Put RevenueCat's public Android key (`goog_...`) in the GitHub secret `REVENUECAT_ANDROID_KEY`. The next
   release's AAB has the Shop: upload it to the closed track.
10. **Then: licence testers.** Setup, License testing: add the testers' accounts, and buy one of each kind on a test phone (section 7,
    item 9).
11. **Then, before anyone else buys and before the Shop goes to production: the one-purchase-twice check** (section 7, item 10).
    One test purchase of "A brace of ravens", close the app, open it again: the ravens must not arrive a second time. Ten minutes,
    and only the owner can do it (it needs a real test purchase). **If it fails, the Shop must not be switched on.**
12. **Countries and devices.** Exclude Belgium; review the Netherlands. Devices: excluding phones under 3 GB of memory is advised
    for launch, then widened once the closed test's vitals are clean (section 8).
13. **During the 14 days: on a phone from the test track.** The checks in section 6 (cold start, airplane mode, home and back, swipe
    away mid-fight, Back on each screen, backup and restore), and watch Android vitals.
14. **When RAVENS stage 2 is in: new screenshots.** Section 8 names the eight scenes; replace the listing's pictures, and the feature
    graphic once it is painted (`docs/notes/store-art-prompt.md`).
15. **After the 14 days: apply for production** (Publishing overview); answer Play's questions about the test, then release to
    production.

## 1. Package format and size

| Item | Result |
| --- | --- |
| Format: Play needs an Android App Bundle (AAB) for new apps | **pass**: `android.yml` builds the AAB from the `--store play` web build beside the APK, signed with the release key, and attaches it to each GitHub release (was an owner action) |
| Base module ≤ 200 MB compressed | **pass** (PLAY-SIZE): about 5.5 MB, the web files in an install-time asset pack; 272.9 MB in all (was a **fail**, 318 MB). At 0.771.0: 6.1 MB, 373.7 MB in all (section 8) |

Measured here (Android SDK 35/36, the project's own Gradle, debug-signed, nothing published): `npm run web`, `cap sync android`,
`./gradlew bundleRelease assembleRelease`.

| What | Size |
| --- | --- |
| `out/web` without source maps (the maps are kept out of the APK by `ignoreAssetsPattern`) | 371 MB raw |
| `app-release.aab` | 318.3 MB; entries compressed: assets 314.8 MB, code 2.4 MB |
| `app-release.apk` | 318.7 MB |
| `game.js` | 208 MB raw, 154 MB compressed: 1,140 pictures inlined as base64 data URLs (194 MB of PNG, 8 MB of WebP) |
| the files beside it | awakened 43 MB, heroes 42 MB, ui 39 MB, assault 11 MB, fx 9 MB, audio 5 MB, eidolons 5 MB (all PNG/WebP/Opus: they do not compress further) |

So the download is about 318 MB however it is packed; to fit the base module the pictures must either leave it or shrink by over a third.

(Play's limits, from the Play Console Help page "Maximum size limits": 200 MB for the base module's compressed download, far more for
asset packs, about 1.5 GB each and several GB in all. support.google.com could not be reached from this machine, so confirm the current
figures there.)

### The options

| Option | Saves (base module) | Effort | Risk |
| --- | --- | --- | --- |
| **A. Play Asset Delivery: an install-time asset pack** holding the web files (`assets/public/...`) | all of it: the base drops to about 3 MB; the pack is about 315 MB | about a day: a Gradle `com.android.asset-pack` module (`assetPack { packName = "web"; dynamicDelivery { deliveryType = "install-time" } }`), `assetPacks = [":web"]` in the app, a build step that moves the synced files into it | Low to medium. Install-time packs arrive with the app and are read through the same `AssetManager` Capacitor's local server uses, so the page should not notice; this must be proved with `bundletool build-apks --local-testing` and an internal-testing install. A plain `assembleRelease` APK would then lack the files: build the GitHub release's APK from the AAB instead (`bundletool build-apks --mode=universal`). |
| B. Re-encode the pictures | measured on samples: the 40 largest PNGs (79 MB) are 23 MB as WebP quality 90 (−71%); pixel-art sheets lose 22–26% as lossless WebP | 1–2 days, and the owner's eye on the paintings | Medium: lossy WebP must not touch the pixel-art sprites (hard edges and exact palettes); an art-by-art list is needed. Likely lands near 200 MB, not safely under. |
| C. Move the data URLs out of `game.js` into files | nothing in download size (deflate already undoes base64's third) | half a day: esbuild's `file` loader, and the build lists the emitted files in the service worker's `FILES` from its metafile | Low. Its real gain is **memory and start-up**: a 208 MB script is parsed and held by the WebView's renderer, on top of every decoded picture. That is the most likely cause of crashes on 3–4 GB phones, which Play's vitals count against the listing. |
| D. Audio | 5 MB in all | — | Not worth doing for size. |
| E. Drop unused assets | unknown | a script that lists every file under `src/art` no import or URL reaches | Low; worth a look once, small gains likely. |

**Recommendation: A, then C, then B.** A is the only one that gets under the limit by a wide margin on its own, and it changes nothing
in the game. C should follow at once for stability on low-memory phones (not for size). B is worth doing later to cut the 318 MB download
for players on mobile data, picture by picture with the owner.

**A separate size job should do:** (1) the asset-pack module and the build step, proved with bundletool local testing; (2) the workflow's
Play path: `npm run web:play`, `cap sync`, `bundleRelease`, the AAB as the job's output (and the GitHub APK as the AAB's universal APK, so
both are signed by the same key and carry the same files); (3) the data URLs to files (C). Re-encoding (B) is its own art job.

## 2. The Android project

| Item | Result |
| --- | --- |
| targetSdkVersion | **pass (fixed)**: 36. Play: "Starting August 31 2026: new apps and app updates must target Android 16 (API level 36) or higher" (developer.android.com, Target API level requirements); 35 would be refused. compileSdk 36 too; the AAB and APK build. AGP 8.7.2 warns it was tested up to 35: upgrading Capacitor to 8 (AGP 8.13, SDK 36) would clear it and is worth a job of its own. |
| What API 36 changes for us | Predictive back: the phone-back handler uses `OnBackPressedDispatcher`, which keeps working. Edge-to-edge was already enforced at 35; the page pads with `safe-area-inset`. Large screens (600 dp and up) ignore the orientation lock, except for games: **fixed** with `android:appCategory="game"`. To check on the phone: Back on each screen, and the bars and notch. |
| minSdk | **pass**: 24 (Android 7), raised from 23 on 17 December 2026: Play's automatic protection needs 24 or higher, and refused the 0.771 bundle. The bundle is ES2022 and needs a WebView from about Chrome 94; Android 7+ updates its WebView from Play. |
| App id | **pass**: `com.hpatter9.lastkeep`. It is permanent on Play once uploaded. |
| versionCode | **pass**: `major*1000000 + minor*1000 + patch` (0.590.0 → 590000), always rising, far below Play's 2,100,000,000 cap. Each upload needs a new one; a daily build fits. |
| Release signing | **pass**: the workflow's latest build (run 232, 0.579.0) logged "Signing with the release key": the four secrets are set. Since AAB-FIX the workflow names any of the three that is empty and stops, rather than failing in the bundle's signing (`docs/notes/aab-fix.md`). |
| Play App Signing | **owner action**: new apps must use it. When enrolling, **choose to upload the existing release key** (Play Console offers a tool for exporting it) rather than letting Google make a new one: then the Play build and the GitHub APK carry the same signature, and the owner's installed app can be updated from Play without uninstalling (which would lose the save). Keep the keystore backed up. |
| Permissions | **pass**: `INTERNET`, and since IAP `com.android.vending.BILLING` (Play Billing, brought in by the RevenueCat plugin; `docs/notes/iap.md`). The Play build talks only to Google Play and RevenueCat, for the Shop. |
| Cleartext traffic | **pass**: not allowed (the default at target 28+; `allowMixedContent: false`). |
| Backups | **pass (fixed)**: `allowBackup` was false, so a new phone or a reinstall lost the save. Now on, limited to the page's own storage (`app_webview/.../Local Storage/` and `IndexedDB/`) by `res/xml/data_extraction_rules.xml` (Android 12+) and `backup_rules.xml` (older). **To check on the phone**: `adb shell bmgr backupnow com.hpatter9.lastkeep`, uninstall, reinstall, and see the save come back. |
| Exported components | **pass**: the launcher activity (must be), the FileProvider (not exported), androidx's profile installer receiver (guarded by the DUMP permission). |
| Adaptive icon | **owner action (minor)**: the launcher icon is a plain PNG per density with no `mipmap-anydpi-v26` adaptive icon, so Android 8+ launchers sit it on a white plate. Needs a foreground layer of the icon art and a background colour. |
| Splash | **pass**: black with the icon (`Theme.SplashScreen`). |
| Orientation | **pass**: portrait in the manifest, now kept on large screens too (above); the page also asks a sideways phone to turn upright (`#turnUp`). |
| Immersive | **pass**: bars hidden, shown for a moment by a swipe (`MainActivity.hideBars`). |
| Back button | **pass**: goes to the page (`window.__phoneBack`, `docs/notes/phone-back.md`) and never closes the game. |
| Low-memory phones | **owner action (lighter since PLAY-SIZE C)**: `largeHeap` only helps Java, not the WebView. Option C landed (0.602): `game.js` is 9.4 MB, not 208 MB, and phones reporting 4 GB or less take the game's own leaner path (`src/render/memory.ts`). The decoded pictures are still large, so excluding phones under 3 GB is advised for launch (section 8), not the 4 GB first proposed. |

## 3. Policies

| Item | Result |
| --- | --- |
| Free currency in the Developer page | **pass (fixed on `claude/store-dev-page`)**: a store's build has no Developer page (`docs/notes/store-dev-page.md`); the web and the GitHub app keep it for testing. |
| Self-updating | **pass (fixed)**: `src/appUpdate.ts` fetched `api.github.com/.../releases/latest` once at start (app only) and, when a newer tag existed, Settings, About showed "Update available" with a link to the GitHub release page (it never downloaded or installed anything itself). Play's Device and Network Abuse policy forbids an app updating itself, or getting updates, outside Play, and a link to an APK page is close enough to be rejected. Now `node build.mjs --store play` (`npm run web:play`) defines `__STORE__ = 'play'` and `checkAppUpdate` asks only when `updateCheckOn(store, inApp())`: the GitHub release's app, as before. Tested in `test/app-update.test.ts`. |
| Privacy policy | **pass (STORE-KIT)**: online at https://hpatter9.github.io/legends-of-the-fall/privacy.html; its words still match the game at 0.771 (section 8). Put the address in Play Console. |
| What the game collects | **Changed by IAP** (section 7): the Play build sends purchase data and a random app user ID to RevenueCat. Otherwise nothing: saves and the Diagnostics list stay on the device; no analytics, ads or accounts; the fonts are bundled. |
| Data safety form | **owner action**: the answers changed with IAP; see section 7. |
| Ads | **No ads.** Declare "No" under App content, Ads. |
| In-app purchases | **Yes, since IAP** (section 7): stones, crowns, a starter pack, bundles and cosmetics, through Google Play Billing (RevenueCat). Only the Play build sells; free earn rates are unchanged. |
| The summon (draws) | **pass, with IAP**: stones and crowns can now be bought, so a stone's summon and the chest shop's chests are paid random items under Play's rule. The odds are published before purchase: the Odds button in the Summoning Sanctum lists every outcome's exact chance, worked out from the draw's own rules (`docs/notes/iap.md`); since FIX-PAID it lists the chests' relic shards and their rarities too, and the Relic Altar (ravens for relic shards) states its own odds on its card (`docs/notes/fix-paid-shop.md`, measured over a million draws each). Everything sold for money directly has fixed contents. |
| Content rating (IARC questionnaire) | **owner action**. Category: Game. Violence: yes, fantasy combat between pixel-art figures, not realistic, against humans and monsters; small stylised blood puffs in some hit effects. Fear: dark fantasy (undead, demons), no horror. Sexuality: no. Language: mild ("hell" twice in quest text). Controlled substances: references to alcohol (a tavern, ale, wine, a drunk), none used for gain. Gambling: no real-money gambling, no simulated casino games. Users interact: no. Shares location: no. Digital purchases: **yes** (in-app purchases); **random items purchasable: yes** (stones and crowns buy random summons and chests; odds shown). Expect about PEGI 7–12, ESRB Everyone 10+ to Teen. |
| Target audience | **owner action**: choose **13 and over** (13–15, 16–17, 18+). Choosing under 13 brings the Families policy and its extra reviews; nothing in the game is made for children. |
| Other names in the listing | Do not name other games ("King God Castle style", "FF Tactics") in the store text: Play's metadata policy treats it as impersonation or keyword spam. The drafts below do not. |

## 4. Credits and licences

| Source | Licence | Store distribution | Result |
| --- | --- | --- | --- |
| Craftpix free packs (most sprites, backdrops, tiles) | Craftpix free licence: use in commercial games allowed, raw files may not be redistributed | allowed; files are cut and bundled, not offered as a pack | **pass** |
| 5000 Pixel Effects (blueberry) | games, commercial included; credit appreciated | allowed | **pass** |
| DawnLike (DragonDePlatino): items, relic and equipment icons | CC-BY 4.0 | allowed **with attribution** | **pass**: credited in Settings, Credits (STORE-CREDITS) |
| Music by Matthew Pablo (CC-BY 3.0) and Alexandr Zhelanov (CC-BY 4.0) | CC-BY | allowed **with attribution** | **pass**: credited in Settings, Credits (STORE-CREDITS) |
| Music by nene, cynicmusic, Cleyton Kauffman, others | CC0 | allowed | **pass** |
| Universal LPC Spritesheet (Gwen behind the bar, `src/art/quests/gwen.png`, still bundled) | CC-BY-SA 3.0 / GPL 3.0 (dual) | allowed under CC-BY-SA: credit the LPC authors, and that one derived sprite stays CC-BY-SA | **pass**: credited in Settings, Credits under CC-BY-SA |
| Fonts (Pixelify Sans, Press Start 2P, Cinzel Decorative, Alegreya Sans) | SIL OFL 1.1 | bundling allowed | **pass** (the licence text should travel with them: one line and a link in the credits) |
| Golems and elementals (batareya): golems and the treant | no licence file in the pack | unknown | **pass** (LICENCE-REPLACE): repainted for the game; batareya's figures are gone |
| whtdragon's RPG Maker MV animals: Duchess and the wolves | no licence file | unknown; RPG Maker resources are often limited to games made with RPG Maker | **pass** (LICENCE-REPLACE): repainted for the game; whtdragon's sprites are gone |
| Eight recorded combat sounds (PR #150, "given as CC0") | source not recorded | unknown | **pass** (LICENCE-REPLACE): removed; the game's own synthesised cues play in their place, as loud |
| Pixel Champions v3 (no licence file) | — | — | **pass**: no longer in the game (no `pc_*` sheet is in `src/art/units`) |
| Art made with image models (OpenAI, Gemini, Dreamina, PixelLab) | the services' terms | generally allowed for the account holder; PixelLab and Dreamina tie commercial rights to the plan | **owner action**: confirm the plans used allow commercial use |

**In-app credits screen:** done (STORE-CREDITS): Settings, Credits, a standard sheet listing every creator and pack with its work, licence and
link, the fonts' OFL among them; `test/store-credits.test.ts` holds it to CREDITS.md.

## 5. Store listing

The pictures, taken from the built game by `node tools/store-ready/shots.mjs` (after `npm run web`; STORE-KIT retook them on 0.633, 26
November 2026), in `docs/store/`:

- `icon-512.png`: 512 x 512, 32-bit PNG, fully opaque (the tool checks it). **pass**
- **Phone screenshots, 1080 x 1920** (9:16; Play takes 320 to 3840 px with sides at most 2:1, and wants 1080 px or more on a game's
  screenshots to show them large), taken at 360 x 640 x3 with the version line hidden, from a level-70 collector's save with the Nemesis
  War's Council (`tools/store-ready/saves.ts`). The eight for the listing, in order (the first two are what a store page shows before a swipe):
  1. `phone-1-combat.png` (STORE-SHOT-1, 17 December 2026, on 0.773): a real fight mid-wave on the Ogre Clans' snowy highlands
     (Elite, wave 12): five level-70 heroes in their class auras meet a full band of foes in the middle of the board, the king's
     Chain Lightning arcing through them, the damage numbers, health bars, hero rows and spell button showing. It replaced
     `phone-1-eidolon.png` (Askel's wall of fire over a "Victory" banner), which did not show what a fight looks like. The scene is
     `combat` in the tool (`node tools/store-ready/shots.mjs combat`), six candidates (lands, moments, with and without the spell)
     in `docs/samples/store-shot-1/combat-<a..f>.png`; the pick is `c`. Retake it with the rest after RAVENS.
  2. `phone-2-summon.png`: a ten-summon's reveal: Cyra, Keeper of the Astrolabe, joins.
  3. `phone-3-ultimate.png`: Kenji's ultimate, Issen, its cut-in over the fight.
  4. `phone-4-warroom.png`: the War Room, the Golem Forge's card with its weaknesses and resistances.
  5. `phone-5-hero.png`: a hero's page: Kwame, Shield of the Dawn.
  6. `phone-6-camp.png`: the camp, the Battle tab's war camp round its fire (TRIAL-GONE: it was the Weekly Trial's card).
     (ART-TIDY: `tools/store-ready/shots.mjs` runs again: the collector's save had no king chosen, so the page waited on the king's
     pick behind the loading card; the tool now lays `tools/lib/settledSave.mjs` over it and clears every first-time notice.)
  7. `phone-7-hall.png`: the Hall of Heroes: what every ranked hero lends the roster.
  8. `phone-8-council.png`: the Nemesis War's Dark Council, its captains.

  The other frames each scene was caught in (`store-*.png`, smaller files) are kept beside them to choose from.
- `feature-graphic.png`: 1024 x 500, a stand-in (the war camp's painting with the title). A painted one: the prompt and its references are in
  `docs/notes/store-art-prompt.md`.

**Title (30):** Legends of the Last Keep

**Short description (80):** Five heroes hold the last keep. Command them, and walk the endless Long Road.

**Full description (STORE-READY 2, for 0.771 and RAVENS):**

> Autumn is ending. The armies are marching on the last keep, and a handful of people hold the wall.
>
> Legends of the Last Keep is a tactical auto-battler set in a dark gothic legend. Place five heroes on a battlefield of hills,
> rivers and ruins, where high ground hits harder and a blow from behind hits hardest, then watch them fight on their own in real time.
>
> - Send ravens across the land with the keep's plea for aid, and call dozens of heroes to your side, each with their own skills,
>   talents and an ultimate to unlock.
> - Cast the king's spells in hand-painted magic: lightning that leaps from foe to foe, frost that bursts from the ground, meteors that
>   fall from the sky.
> - Walk the Long Road, an endless march through every army's land. Claim its waystones and see how far your warband can go.
> - March on armies across seventeen lands, from frozen snowfields to burning ashlands, each with its own ground and hazards.
> - Call on six Eidolons, ancient spirits of fire, ice, stone, storm, light and shadow.
> - Face foes who remember you: a nemesis who beat you once comes back stronger, with a name it earned on your heroes.
> - Build up your keep stone by stone, and take on a new battle every day.
> - Plays fully offline. No ads. Optional purchases; everything can be earned by playing.

(The Weekly Trial is gone, and the list does not name it. No other game is named: see section 3. Until RAVENS lands, the first bullet's
ravens are the summoning stones; the words can go up now, since RAVENS is on its way, or after it lands.)

**Contains in-app purchases:** yes (Play adds the label once in-app products are set up; declare it in the listing).

**Category:** Game, Strategy. **Tags:** Strategy, Auto battler, Tactics, Fantasy, Pixel art, Offline, Single player.
Contact email and website: the owner's.

## 6. Stability

**No Android emulator could run here** (the machine has no `/dev/kvm`, which the emulator needs), so nothing was run on Android. The
APK and AAB were built and their manifests read; the rest was checked in Chromium at 393 x 852 as a stand-in, which shares the page but
not the WebView, Capacitor or the system:

| Check | Result |
| --- | --- |
| Cold start, fresh install | the starter pick shows; no page errors (Chromium) |
| Fresh-install save | picking a pack writes `legends.meta`; a second start keeps it (Chromium) |
| Killing mid-fight | the page closed during a wave; on reopening, the camp shows "Continue wave 1/15" and no errors (Chromium) |
| Backgrounding and resume | the page hidden and shown again; no errors (Chromium) |
| Offline start | starts from the service worker's cache (Chromium; the app skips the worker and reads its bundled files) |
| Rotate | portrait in the manifest and on large screens (the build); not run on a device |
| Crash logs | none to read without a device |

**On the phone, before submitting:** install the closed-test build from Play and run that list for real (cold start on a phone that
has never had the game, airplane mode, rotate, home and back, swipe it away mid-fight, Back on each screen, a backup and restore). Then
watch Android vitals (crashes, ANRs, and "renderer gone" crashes on low-memory phones) through the 14-day test.

## The Google Play account (owner)

- A developer account (one-time fee), with identity checks.
- **New personal accounts must run a closed test with at least 12 testers opted in for 14 days in a row before they can apply for
  production.** Start this early: it can run on today's build while the size and credits work is done.
- Fill in App content (privacy policy, ads, Data safety, content rating, target audience) and the store listing as above.
- Google is also bringing in developer verification for apps installed outside Play on certified Android phones (from 2026 in some
  countries, more widely later): the GitHub APK's package name and key will need registering then too.

## An Apple App Store release would additionally need

- **Capacitor iOS**: `npx cap add ios`, an `ios/` project beside `android/`. Portrait lock, the status bar and the full-screen view are
  set again there; the phone-back handling does not apply.
- **A Mac with Xcode** (the version Apple currently requires for uploads); iOS apps can only be built and signed there (or on a hosted
  Mac in CI, which costs minutes).
- **An Apple Developer Program membership** (yearly fee), certificates and a provisioning profile, an App Store Connect listing, and
  TestFlight for testing.
- **Review rules for web-wrapped games**: guideline 4.2 (minimum functionality) turns away apps that are just a website; a full offline
  game with its files bundled is acceptable. Guideline 2.5.2 forbids downloading code that changes the app, so the iOS build must also
  skip the update check (the same flag, e.g. `--store appstore`). The privacy "nutrition label" would be "Data Not Collected". Odds rules
  for random rewards again apply only to paid ones.
- **Memory is the real risk on iPhone**: WKWebView's content process is killed sooner than Android's when memory runs short, so the
  208 MB script (option C) matters even more there.
- Size: iOS apps may be up to 4 GB, so the asset pack work is not needed for Apple, but the download-size prompts for mobile data are.

**Advice:** release on Play first (the owner plays on Android, and the account and its 14-day test are the long pole); look at Apple
once the Play build is stable and option C has landed.

## What ran

- `npm run typecheck`; `npm test -- app-update store-ready` (7 pass); `npm run web`, and `node build.mjs --store play` (the built
  `game.js` carries `"play"` and the update check returns at once).
- With the Android SDK fetched into scratch: `cap sync android`, `./gradlew bundleRelease assembleRelease` at target 35, then at 36
  (both build). Sizes from the AAB's own entries; the merged manifest read with `aapt2`.
- `node tools/store-ready/shots.mjs` and the Chromium stand-in checks above.
- Not run: anything on an Android device or emulator; `bundletool` (not run here).

## 7. In-app purchases (IAP, `docs/notes/iap.md`)

The Play build sells summoning stones, crowns, a one-time starter pack, bundles and cosmetics, through Google Play
Billing with RevenueCat. The web page and the GitHub release's app have no Shop.

### Data safety (Play Console, App content, Data safety): the new answers

| Question | Answer |
| --- | --- |
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (Google Play and RevenueCat use HTTPS) |
| Do you provide a way for users to request that their data is deleted? | **Yes**: by email to the contact address (we ask RevenueCat to delete the app user ID's records) |
| **Financial info: Purchase history** | **Collected**, not shared (RevenueCat is a service provider processing it for us, which Play does not count as sharing). Processed ephemerally: no. Required: yes, for purchases. Purpose: **App functionality** (delivering and restoring purchases) and **Analytics** (sales totals in RevenueCat's dashboard). |
| **App info and performance / Device or other IDs** | **Device or other IDs: collected**: RevenueCat's random app user ID for the install. Not shared. Purpose: App functionality. |
| Payment info (card numbers) | **Not collected by the app**: Google Play handles payment. |
| Personal info (name, email), location, contacts, photos, messages, health, web history | Not collected. |
| App activity, crash logs, diagnostics | Not collected (the Diagnostics list stays on the device). |

Confirm against RevenueCat's own Data safety guidance for the SDK version shipped (`@revenuecat/purchases-capacitor` 11.3.3, purchases-hybrid-common 17.55),
as it may list further device data its SDK sends.

### Privacy policy

**https://hpatter9.github.io/legends-of-the-fall/privacy.html** (STORE-KIT): `docs/store/privacy-policy.html`, which `build.mjs` copies into
out/web as `privacy.html`, so GitHub Pages serves it with the game (outside the service worker's cache: it is read online). Dated 26
November 2026, with the owner's contact. It says what RevenueCat and Google receive for a purchase, why, and how to ask for deletion; what the
Shop sells (cosmetics change looks only); and that the Play build talks to Google Play and RevenueCat for the Shop, the GitHub app to GitHub
for its update check, and the web version to GitHub Pages for its files. Settings, About and the foot of Settings, Credits link to it (the
address is `PRIVACY_URL` in `src/storeLinks.ts`). Put the address in Play Console, App content, Privacy policy.

### Terms of Service

**https://hpatter9.github.io/legends-of-the-fall/terms.html** (TERMS-PAGE, `terms-page.md`): `docs/store/terms.html`, copied by
`build.mjs` into out/web as `terms.html` beside the privacy policy (outside the service worker's cache, as it is). Settings, About links
to it (`TERMS_URL` in `src/storeLinks.ts`). Put the address wherever Play Console asks for terms of service (the store listing's
website or the in-app products' details), and in the App Store's later.

### Content rating (IARC)

Answer **yes** to "Does the app allow users to purchase digital goods?" and **yes** to "random items purchasable" (loot-box style:
stones and crowns, which can be bought, pay for random summons and the chest shop's random chests). Expect the rating's descriptors to add
"In-Game Purchases (Includes Random Items)" (ESRB) / "In-game purchases (includes random items)" (PEGI).

### The listing

Declare "Contains in-app purchases" (Play shows the label on the listing). The full description's last line now reads "Optional purchases;
everything can be earned by playing."

### Countries that restrict paid random items

Belgium's gaming authority treats paid loot boxes as gambling (2018), so paid random summons there risk enforcement: **the owner's call is
to exclude Belgium** in Play Console's country targeting (Production, Countries / regions). **The Netherlands is worth checking**: its courts
overturned the 2019 loot-box finding in 2022, but the government has said it wants a ban; review before launch. Others to watch (none bans
them outright today): China and South Korea require published odds (the Odds sheet does), Japan forbids "complete gacha" (we have none),
Australia now rates games with paid random items M or higher (from September 2024), and the UK and the EU have guidance but no ban.

### The owner's action list (Play Console and RevenueCat)

1. **Play Console, Monetise, Products, In-app products**: create each product with the exact ID, name, description and price in
   `docs/notes/iap.md`: `stones_pouch`, `stones_satchel`, `stones_coffer`, `stones_hoard`, `crowns_purse`, `crowns_chest`, `crowns_vault`,
   `starter_pack`, `bundle_recruit`, `bundle_warlord`, and all seven cosmetics, each a one-time (non-consumable) product (COSMETICS,
   `docs/notes/cosmetics.md`): `look_starfall` $3.99, `look_duchess_regalia` $1.99, `look_duchess_knight` $1.99, `look_duchess_lantern`
   $1.99, `bundle_wardrobe` $3.99, `ruler_ember` $6.99 and `ruler_starlit` $6.99. That is every product the game sells: seventeen in all
   (ten consumable or one-time packs, seven cosmetics). An app needs the BILLING permission in an uploaded build before products can be made: upload a Play AAB to internal testing first. Activate each product.
2. **Play Console, Setup, API access**: link a Google Cloud project and make a **service account** with the Play Console permissions
   RevenueCat lists (View app information, View financial data, Manage orders and subscriptions); download its JSON key.
3. **RevenueCat**: make a project and an Android app with package `com.hpatter9.lastkeep`; upload the service account JSON; turn on
   Google's Real-time developer notifications (RevenueCat gives the Pub/Sub topic). Import the products. Mark the stones, crowns and bundles
   **consumable** and the starter pack and cosmetics **non-consumable**.
4. **RevenueCat entitlements**: make `starter`, `duchess_regalia`, `duchess_knight`, `duchess_lantern`, `ruler_ember`, `ruler_starlit` and
   `starfall_summons`; attach `starter_pack` to `starter`, each cosmetic product to its own, and `bundle_wardrobe` to all three Duchess
   entitlements. (No offering is needed: the game asks for products by ID.)
5. **The API key**: copy RevenueCat's **public Android SDK key** (it starts `goog_`) into a GitHub repository secret named
   `REVENUECAT_ANDROID_KEY` (Settings, Secrets and variables, Actions). The workflow's Play bundle step passes it to the build. Never commit it.
6. **Licence testers**: Play Console, Setup, License testing: add the testers' Google accounts (and the owner's), with "RESPOND_NORMALLY",
   so their purchases are free test purchases. Testers install from the internal or closed testing track (not a sideloaded APK) for
   Billing to work. In RevenueCat these show as sandbox purchases.
7. **Country targeting**: exclude Belgium; review the Netherlands (above).
8. **Forms**: Data safety, content rating and the listing's "Contains in-app purchases", as above; the privacy policy's address above.
9. **Before release, on a phone from the test track**: buy one of each kind with a licence tester; force-close the app during a purchase
   and reopen (it should arrive with "A purchase from before has arrived"); "Start over" and Restore (cosmetics back, consumables not); a
   second phone on the same Google account and Restore; airplane mode (the Shop says it needs a connection, the game plays).
10. **The one-purchase-twice check (FIX-PAID 3.1): before the Shop is switched on for anyone but you.** The question it answers:
    Google's order number for a purchase and RevenueCat's own number for the same purchase may differ. If they do, and the game is
    caught out by it, every pack of ravens or crowns would be handed out a second time the next time the app starts. The game guards
    against this (`grantBought`), but the guard was only ever run against a pretend store, never the real one. Do this on a phone
    from the test track, signed in as a licence tester (item 6), online throughout, on the first build that has the Shop:
    1. Open the Rookery and write down how many ravens you hold. Call it R.
    2. Open the Shop and buy **A brace of ravens** (9 ravens, the cheapest pack; a licence tester is not charged). Wait for the
       "Thank you" card. Close it. The Rookery should now show R + 9.
    3. Swipe the app away (the recent-apps screen, swipe it off) so it is fully closed. Wait ten seconds.
    4. Open the app again. Stay on the home screen for half a minute. Then open the Shop and wait until the prices have appeared.
    5. Look at the Rookery's count again.
    6. Do steps 2 to 5 twice more. On one of the three, swipe the app away the moment the "Thank you" card appears, without closing
       the card first.
    - **A pass**: after every reopening the count is exactly 9 more than before that purchase (R + 9, then R + 18, then R + 27), and
      the card "A purchase from before has arrived" never shows.
    - **A fail**: the card "A purchase from before has arrived" shows after a reopening although the purchase had already been
      thanked for, and the count has gone up by 18 for one purchase. Even once in three is a fail.
    - (The card is right, and not a fail, only when the app was closed *before* "Thank you" ever showed: that is item 9's check.)
    - **If it fails**: do not put the key in a production build, and say so to whoever is working on the code, with the three counts
      you wrote down. The cure is known and small: grant a purchase only from the store's record of the account, never from the
      answer to the purchase itself (`docs/notes/fix-paid-shop.md`, 3.1).


## 8. STORE-READY 2: the re-check against 0.771.0 (17 December 2026)

| Row | Result at 0.771 |
| --- | --- |
| Base module ≤ 200 MB | **pass**: 6.1 MB. From the release run of v0.771.0 (run 287, job "apk"), bundletool via `tools/play-size/sizes.mjs`: the bundle 373.7 MB, the base module's download 6.1 MB, the web asset pack 366.5 MB, the whole install 372.6 MB, the universal APK set 379.5 MB. "The base module is under Play's 200 MB limit." (The 356 MB the director quoted is the same bundle in MiB.) |
| Target API | **pass**: `targetSdkVersion = 36`, `compileSdkVersion = 36`, `minSdkVersion = 23` (`android/variables.gradle`). |
| Permissions | **pass**: `INTERNET` in the manifest; Play Billing comes with the RevenueCat plugin (`@revenuecat/purchases-capacitor` 11.3.3). Nothing else. |
| Backup rules | **pass**: `allowBackup="true"`, `data_extraction_rules.xml` and `backup_rules.xml`, limited to the page's own storage. |
| The Developer page | **pass**: no build has one since RELEASE-TRIM (`test/store-dev.test.ts`, `test/release-trim.test.ts`). |
| The update check | **pass**: off in the Play build (`node build.mjs --store play`; `test/app-update.test.ts`). The release run built the Play bundle with `npm run web:play`. |
| Release signing | **pass**: the run logged "Signing with the release key." |
| The Shop's key | **owner action**: the run's `REVENUECAT_ANDROID_KEY` was empty, so the 0.771 Play bundle has **no Shop** (by design, rather than a broken one). Checklist step 9. |
| Privacy policy | **pass**: still true of the game. No accounts, ads or analytics; the save on the device; Settings, Diagnostics on the device; backups by Google; the Shop's data to Google Play and RevenueCat; the GitHub app's update check; the web version from Pages. Its one dated phrase, "summoning stones", is changed to ravens by RAVENS itself (`claude/ravens-1` edits `docs/store/privacy-policy.html`). |
| The odds | **pass**: the Odds sheet lists every outcome's chance, worked out from the draw's own rules (`test/summon-odds.test.ts`). Today it opens from the Summoning Sanctum; RAVENS stage 1 moves it to the Rookery ("The Rookery · Raven odds": "A raven: what it brings back"), the same table. |
| Credits | **pass**: `node tools/credits-now/audit.mjs`: "Every asset file has a credit"; `test/credits-now.test.ts` and `test/store-credits.test.ts` pass. |
| Option C (the pictures out of `game.js`) | **landed** in PLAY-SIZE C (0.602 to 0.603): every picture of 16 KB or more is its own file beside `game.js`, listed in the service worker. The Play build's `game.js` is now **9.4 MB** (4.8 MB gzipped), with 645 small icons still inline, against 208 MB before. |
| Low-memory exclusion | **lighter, not dropped**: the script was the main risk and is gone. Devices reporting 4 GB or less already take a leaner path (`src/render/memory.ts`, IPHONE-MEMORY). But the decoded pictures of a session still run to several hundred MB (`docs/notes/iphone-memory.md`, `memory-climb.md`), so exclude phones **under 3 GB** for launch and widen it once the closed test's vitals show no "renderer gone" crashes. |
| The listing | **updated** (section 5): the Weekly Trial is not named; the Long Road, the painted magic and the ravens are; no other game is named. |

### The products and RAVENS

RAVENS stage 1 (`claude/ravens-1`, commit 1ee55da18, not merged) keeps **every product ID** (`stones_pouch` and the rest stay as they
are, so nothing in RevenueCat or the code changes). It renames what a player reads. Create the products in Play Console with the names
on the right once RAVENS has landed (or now, and edit the names then: Play allows a product's name and description to change, never its
ID):

| ID | Name today | Name with RAVENS | Description with RAVENS |
| --- | --- | --- | --- |
| `stones_pouch` | Pouch of stones | **A brace of ravens** | 9 ravens |
| `stones_satchel` | Satchel of stones | **A flight of ravens** | 50 ravens |
| `stones_coffer` | Coffer of stones | **An unkindness of ravens** | 108 ravens |
| `stones_hoard` | Hoard of stones | **A conspiracy of ravens** | 608 ravens |
| `bundle_recruit` | Recruit's bundle | **Rookery bundle** | 45 ravens, 7,500 crowns |
| `bundle_warlord` | Warlord's bundle | (unchanged) | 210 ravens, 37,500 crowns, 4 large XP tomes |
| `starter_pack` | Starter pack | (unchanged) | 100 ravens, 20,000 crowns, 2 large XP tomes; once only, for 72 hours |
| `look_starfall` | Starfall summons | **Starfall ravens** | The ravens' cards and burst in violet and gold |
| the crowns, the Duchess's costumes, the rulers | | (unchanged) | (unchanged) |

The descriptions are the game's own words for each (`contentsOf` in `src/iapRules.ts`, which RAVENS changes from "summoning stones" to
"ravens"). **One thing for RAVENS to tidy:** on `claude/ravens-1`, `src/iapRules.ts` names `bundle_recruit` "Rookery bundle", but its
`docs/notes/iap.md` still says "Recruit's bundle". The table above follows the code.

RAVENS also edits this note's listing bullet and the privacy policy. Whichever of the two branches merges second will meet a small
conflict in section 5; the text above already says ravens.

### The screenshots: after RAVENS stage 2, not now

Retake them with `node tools/store-ready/shots.mjs` once RAVENS stage 2 is in (its Rookery is one of the eight). The eight, in order,
the first two being what the store shows before a swipe:

1. **A big fight with painted magic**: the king's Chain Lightning leaping through a wave, an Eidolon's strike behind it.
2. **The Rookery**: the ravens coming home, a new hero's reveal.
3. **A hero's ultimate**: its cut-in over the fight.
4. **The Long Road**: the road's map, a stretch's army and a lit waystone.
5. **The War Room**: the war table, an army's card with its weaknesses.
6. **The Overlook**: the party round the campfire.
7. **The keep**: the Castle map, the keep and its buildings.
8. **The Nemesis War**: the Dark Council's captains.

(Dropped from the 0.633 set: the hero's page and the Hall of Heroes; the camp's shot becomes the Overlook's fire, and the War Room's
stays.)

### What ran (STORE-READY 2)

- `npx tsc --noEmit`: clean.
- `npm test -- store-ready store-credits app-update credits-now store-dev summon-odds release-trim`: 37 of 37 pass.
- `node tools/credits-now/audit.mjs`: every asset file has a credit.
- `node build.mjs --store play`: `game.js` measured (9,367,963 bytes; 4,759,233 gzipped).
- The release run's log for v0.771.0 read through the GitHub API (the bundletool sizes, the signing line, the empty key); the
  manifest and `variables.gradle` read; RAVENS stage 1's diff read against main.
- Not run: anything on Android, and no screenshots (by the plan above).
