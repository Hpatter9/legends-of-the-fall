# PARTY-LINE: the War Council as a plain menu, the party standing on the bar

The owner: "The party making screen is cumbersome. Let's get rid of the art, and instead make it a menu that has the right amount of
info and doesn't overcomplicate things. Since we're removing the art and we need to know who's in the party, let's make them show up on
the bottom of the screen just above the menu, like they're standing on the main menu's bar across the bottom. They show up after being
selected." The owner chose: march in and stand ready; the battle line and banner; the battle ahead as the background.

A preview for the owner: not merged until seen. Pictures: `docs/samples/party-line/contact-sheet.png` (before and after at 393x852,
360x780 and 412x915, then a frame strip of the line).

## The page (`src/party.ts`, `src/index.html`, `src/partyLine.css`)

- The painted tableau, the five slot cards, the role coverage row and the big card grid are gone (`partyScene.ts` is deleted).
- **Head** (a slate well): the party's power; the army ahead ("vs Golem Forge", its challenge and target on an army's march); its
  Weak to and Resists with the class sigils. A quest shows its title and rule instead; the Muster no army.
- **Role chips** (All, Front, Striker, Back, Support) and a small **search**. The roster's Sort and Filter are no longer on this page
  (the Heroes tab keeps them); the list is the save's own heroes, strongest first (`viewRows`, sort by power). Heroes not yet owned
  are left to the Heroes tab.
- **The list**: one row a hero (face, name, class, level, power, ▲/▼ against the army ahead, ◆ when in). It **pages, never
  scrolls**: as many rows as the room holds (`perPage`), arrows and a dot a page, a swipe left or right (`swipeTo`). It opens on the
  page with the party's first hero. Tap a row to add or take out; hold it for the hero's card (as before).
- **Auto-pick** stays in the header; its hint names the heroes picked for the army's weakness. It now prefers the army marched on
  (the old page asked `facedNow`, the furthest army opened, even on another army's march).
- **Bonds of battle**: one line ("Caster, Mystic · 1 building") that opens a standard card (`ornateMenu`, "Close") with every trait the
  party touches.
- The pack's line and the wear strip share one row above the line, only when there is something to say.
- **March to battle** stays at the foot; the party stands on its bar.
- The page's ground is the army ahead's land: its painting where `paintedArt.ts`'s `LANDS` has one (`landArt`), else its own pixel
  layers blurred and darkened. When the land paintings of `cine-painted-art-prompts.md` land, the page takes them with nothing else
  changed.
- The king's banner is its own art (PL1, `party-line-art-prompts.md`, PR #734): `src/art/party/kings-banner.png`, six frames of
  32 x 96 drawn one art pixel to a CSS pixel, its foot on the bar, the cloth stirring at seven frames a second (`BANNER`,
  `bannerFrame`); held on its first frame with reduced motion. It took the place of the castle's still banner, the stand-in.
- The land paintings (`art-source/cine/land-*.png`) are not wired into `paintedArt.ts`'s `LANDS` yet (the cine builder's job). A local
  build with the forge's painting put in `LANDS` showed the page takes it as its ground with nothing else changed
  (`docs/samples/party-line/land-painting-check-393.png`; that build was not committed).

## The line on the bar (`src/partyLine.ts`, rules `src/partyLineRules.ts`)

- A hero picked **marches in** from the left (its battle sheet's walk), stops at its place, gives one **flourish** (its attack row once)
  and settles to its idle. A hero taken out gives a short beat where it stands and **walks off to the right**, fading as it nears the
  host; the others walk along to their new places. Opening the page, the saved party is already standing.
- The line stands behind the **king's banner** and faces right, at the **army's host** far off at the right (a few of its own figures
  in two ranks, dark and hazy, drawn once).
- Heroes who **share a trait** are joined neighbour to neighbour by a soft glowing arc in the trait's colour with a pale core (the most
  shared traits first, at most three: `traitLinks`).
- A hero the army is **weak to** glows green; one it **resists** stands dimmed in a wide dark shadow (`markOf`, ARMY-WEAKNESS's switch).
- When the **last place is filled**, once every hero has reached its place, all of them raise their weapons together: the attack swing
  held at its height, a gold flash, the horn and "Ready!" (`readyBeat`, `settled`, `raiseAll`). Opening on a full party is no beat.
- Frames come from the battle sheets as the battle cuts them: a row longer than the sheet is wide carries on along the next line
  (`cellOf`; the paladin's walk is on two lines). A hero whose sheet is not loaded yet is fetched and joins once it is.
- **Cheap on a phone** (COOL-RUN): one canvas, at two device pixels at most (1.5 on the saver, `stageRes`); `FrameGate` at the page
  rate only while something moves, twelve a second while the line only breathes; nothing drawn while the page is hidden or shut; the
  banner and the host drawn once.
- **Reduced motion**: nobody walks; each hero is in its place, still, and drawn only when something changes; "Ready!" shows without the
  flash or the pop.

## Kept working

- The tutorial's speakers keep clear of the list's rows (`#ptGrid > *`) and now of the line (`#plStage`, in place of `.ptSlot`).
- The phone's Back, the hero sheet over the page, the quest party (its cast locked with a padlock), the March orders' pack, the wear
  strip, `setParty` and the start's callbacks are unchanged.
- `test/heroes-filter.test.ts` no longer asks for the roster's Sort and Filter on this page (the owner's simpler page); it still checks the
  list is drawn from the roster's rules.

## Checks

- `npm run typecheck`; `npm test -- party-line heroes-filter hero-sheet-glitch ui-standard party quip back` (104 pass); `npm run web`.
- `node tools/party-line/shots.mjs out/web docs/samples/party-line --tag=after --strip` (and `--calm`, `--tag=before` on main's build)
  at the three sizes: no page errors, nothing wider than the page, nothing on the screen that scrolls (the old page's body scrolled at
  every size); `python3 tools/party-line/sheet.py` lays out the contact sheet.
