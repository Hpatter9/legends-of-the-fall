# The Developer page is back (DEV-PAGE)

The owner's ask: "in the developer menu in settings, add an unlock all eidolons button too". RELEASE-TRIM ([release-trim.md](release-trim.md))
had taken the Developer page out of every build; the owner wants it back, with its old cheats, in every build for now, and will take it
out themselves before the Play Store.

## Turning it off

One line, in `src/settings.ts`:

```ts
export const DEV_PAGE = true;   // set to false before the Play Store's release
```

`false` takes the page out of every build: its row goes from the Settings list (`settingsPages`), and the page draws nothing should
anything ask for it (`pageRows('dev')`). The grants' rules (`src/sim/devGrant.ts`) stay in the code but nothing reaches them.

## The page

Settings, Developer, between Save and data and Diagnostics: the standard Settings sub-page (the ornate rows and buttons the other
sub-pages use, one "‹ Back"), in every build while `DEV_PAGE` is on: the web's, the GitHub app's and the Play build's alike.

- **Crowns**, **Hero shards** and **Summoning stones**: +100 or +1000 a tap, the old developer grant (STORE-DEV,
  [store-dev-page.md](store-dev-page.md)) as it was: shards go to every hero, rank shards for one owned and unlock shards for one not (so
  it may join), and shards past a hero's cap turn to crowns, as a pull's do.
- **Unlock all Eidolons** (new): binds every Eidolon as its pact chain would (`unlockAllEidolons`). Each chain not yet done, in the
  chains' order, is carried to its end as if played (begun, every part counted, every piece found, its trial won) and bound by the
  chain's own `bindChain`, the Summoner's binding. So the Summoner's chain list, the Pact Gallery, the Sanctum, the War Horn (handed over
  full at the first binding), its Eidolon choice, the codex and the tutorials read the save as they would after six bindings, and each
  binding pays its gold chest. A chain part-way through, or ready to bind, is finished from where it stands. An Eidolon whose chain is
  not written would be bound as the horn binds one. The Eidolon a save had chosen stays chosen; a save that had none chooses as the
  Summoner does, each as it is bound, so the last (Vaelkhar). Pressed again it does nothing ("Every Eidolon is already bound"). The
  binding ceremonies and end cards do not play: that is the page's show, not the save's.
- Each tap says what it did, in the row's own line and as a toast ("+1000 crowns", "Bound 6 Eidolons: all six answer the War Horn").
- **Left out:** Build Town and Try an Assault, which went with the Assault (RELEASE-TRIM), and the old `?eidolons=all` address switch.
  The tools' page hooks (`window.__game` and the rest) stay under automation only (`toolsOn`), as RELEASE-TRIM left them.

## Tests

- `test/store-dev.test.ts` (updated: the owner's requirement changed): with `DEV_PAGE` on every build lists the Developer page; off,
  none does, and the lists are otherwise the same; the page holds the grants and Unlock all Eidolons and none of the Assault's tools;
  `DEV_PAGE` is written once. `test/release-trim.test.ts`'s heading now points there; its hook tests are as they were.
- `test/dev-page.test.ts` (new): the grants; Unlock all Eidolons binds all six through their chains (each chain bound, every piece
  found, no chain left going or offered, the horn full and ready); pressed twice it changes nothing and the choice is kept; a chain ready
  to bind or part-way is finished, an earlier binding and its choice kept.

## Checked

- `npm run typecheck`, `npm run web`, and `npm test -- dev-page store-dev release-trim eidolon ui-standard settings` (160 pass).
- `node tools/dev-page/shots.mjs` (new) at 393 x 852, 360 x 780 and 412 x 915: the Settings list with the Developer row, the page with
  one way back and nothing wider than the screen, a +1000 crowns and Unlock all Eidolons (six bound, each saying what it did), and the
  Pact Gallery, where the War Horn's Eidolon is chosen, with all six bound. No page errors. The pictures are in `docs/samples/dev-page/`
  (`settings-`, `developer-`, `developer-after-` and `gallery-<width>.webp`; the tool writes PNGs, turned to webp to keep them small).
