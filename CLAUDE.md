# Legends of the Last Keep

(The game was called Legends of the Fall until 0.134.0; the repo, the web address and the save keys (`legends.*`) keep the old name, so existing saves and the installed app carry on.)

A King God Castle style auto-battler: place four heroes on the near rows of an FF Tactics style height grid, then
they fight a band of foes on their own in real time. Played as a phone web app (a PWA on GitHub Pages).
TypeScript + PixiJS, the same stack as Chronos Settlement (`hpatter9/little-town`); the owner may fold this game into
Chronos later, so keep its conventions.

## How to work

1. Work on a branch of your own; never push to `main` directly. Only the director releases, once every test passes, with
   `tools/release/release.mjs` (`docs/notes/release-script.md`).
2. Read a file and its neighbours before editing it, and copy their style: plain-English comments, British spelling
   in the game's text.
3. Check your work: run `npm run typecheck` and `npm run web` for implementation changes, and run only the tests
   relevant to the changed behaviour and its affected callers (for example, `npm test -- party suggest`). Full test
   suites and unrelated balance sweeps are not required. For page or renderer changes, also inspect the affected
   screens at upright phone sizes 393x852, 360x780 and 412x915. Documentation-only changes need diff, link and
   consistency checks, not runtime tests or builds. Report what actually ran. Never skip, delete or loosen a test
   merely to get it to pass; when an owner-approved requirement changes, update the affected coverage to match.
4. Add a test in `test/` for any new rule in the simulation.
5. Write a short note of what you built in `docs/notes/<topic>.md`.
   Review samples (screenshots, contact sheets, clips) go in `docs/samples/<topic>/` on your own branch only, added with
   `git add -f` (the folder is ignored); they never reach main, where the release strips them (`docs/notes/repo-trim.md`).
6. Never put a model name or ID in code, comments or docs.
7. **The version (the owner's ask):** the page shows "Version <package.json version> · <commit>" (top right).
   Every release bumps the minor version in `package.json` (0.2.0, 0.3.0, ...) and adds its entry at the top of `UPDATES` in
   `src/updates.ts` (Settings, Updates and notes; a test checks it). The release script does both; workers never change either.

## Rules that are easy to break

- **The simulation is deterministic** (`src/sim/`): no `Math.random()`, `Date.now()` or DOM. Randomness comes from
  the fight's stream (`b.rng`, through `Rng`) or a side stream of the seed (`new Rng(mixSeed(seed, <salt>))`). A new
  system takes its own side stream, so existing fights play out the same.
- **The renderer never changes the battle** except through the sim's own functions (`place`, `unplace`, `fight`,
  `stepBattle`). Modules the tests import must not import Pixi or touch the DOM.
- **Visual effects.** Flashy effects, glows, pulses, flicker and flourishes are all allowed; there is no "no flashing"
  rule (the owner withdrew it, 2026-11-08). Preserve reduced-motion support.
- **Upright phone only.** The game is played upright only (the owner's call): design and check every change at 393x852 (and 360x780, 412x915). There is no sideways layout to keep: a phone held sideways is asked to turn upright (`#turnUp`), and the manifest asks for portrait.
- **Use the asset packs, not code-drawn art**, wherever a pack has the thing. The packs are in the history of the
  private repo `hpatter9/chronos-assets` ("Shared assets" below). Copy only the sprites used into `src/art/`, credit them
  in `CREDITS.md`, and never put a pack back into the library. Chronos's cut sheets (`src/renderer/art/creatures/packs/` and
  `packs.json` there) can be copied as they are.
- **New art gets a ChatGPT prompt.** Whenever a change needs art that the packs and `src/art/` don't have, write a ChatGPT image
  prompt for it (in `docs/notes/<topic>-art-prompts.md`: one fenced prompt per image or sheet, naming the repo, an `art/<topic>`
  branch, the file under `art-source/`, the canvas size, a transparent background and the game's style), and tell the director,
  rather than spending time on code-drawn art. A plain stand-in until the art lands is fine.
  Every request also gets a row in `docs/art-needed.md`, the one list the owner points ChatGPT at (see its "Adding a request").
- **It must play offline** (the owner plays on planes). The service worker (`build.mjs` writes `out/web/sw.js`) caches
  every file the game needs on the first visit. A new file the page loads by URL (backdrops, music, anything not
  bundled into game.js as a data URL) must be added to its `FILES` list, or the game breaks offline.
- **Every menu is built with the standard ornate menu** (the owner's standing instruction): a new card, sheet or menu uses
  `src/ornateMenu.ts` (`ornateMenu`, `menuSection`, `menuPick`, `menuWell`, `menuFoot`) and its classes in `ornateMenus.css`, never a
  card drawn by hand. Full pages say "‹ Back", cards "Close". See `docs/notes/ui-standard.md`; `test/ui-standard.test.ts` checks it.
- **Things a test or another list must be told of** (each has its entry in `docs/SYSTEMS.md`):
  - words a player sees follow `docs/design/voice.md`, and changed ones go to `docs/lines/new-lines.json`;
  - every shipped asset has a credit (`CREDITS.md`, `credits-map.json`; `node tools/credits-now/audit.mjs`);
  - a thing an older version would drop or misread in a save raises `SAVE_FORMAT` (`src/sim/saveFormat.ts`), and a new `legends.*` key is
    listed in `docs/notes/fix-saves.md`;
  - a new sheet on the board is named in `src/render/fightSheetRules.ts`, a new skill gets its deed in `src/render/skillDeeds.ts`, a new
    `RunMode` its price in `STAMINA_MODES`;
  - a button that asks "Sure?" uses `src/sureRules.ts`; a full-screen show of a fight is named in `src/pauseTips.css`.
- **No new pop-ups** (the owner: "our popups feel like distractions more than useful"): only what a player cannot go on without, told once.
- **When unsure what the owner wants, ask.**

## Shared assets

Art and sound shared between games live in `hpatter9/chronos-assets` (our own work only; clone it beside this repo).

- Before making or asking for new art, search it: `node tools/assets-sync.mjs --find "<words>"`.
- To use something: add its id to `assets.config.json`, run `npm run assets:sync`, commit `src/art/shared/`. Never edit files there.
- **New art that another game could use goes into the library first, then here by the sync, never straight into this game.**
  Only our own work may go in: no packs, nothing painted over or cut from one.
- `tools/assets-sync.mjs` is a copy: change its master in the library.
- This repository is public, so everything synced into it is published.
- The first shared file needs a rule for `src/art/shared/**` in `credits-map.json` (page `original-art`) and a line in `CREDITS.md`.
- The downloaded packs are no longer on the library's latest version; the art scripts that read them need a checkout of
  its commit `9d51ec7f6` (`docs/notes/shared-assets.md`).

## Where things are

**The full index is `docs/SYSTEMS.md`: one long entry a system. Search it, never read it whole**
(`grep -in "<file or subject>" docs/SYSTEMS.md | cut -c1-600`). Look there before changing a system you don't know; each entry names its note in
`docs/notes/` and the tool that measures it. A new system adds its entry there, not here.

- `src/sim/`: the rules (the fight `battle.ts`, the board `board.ts`, heroes `units.ts`, foes `foes.ts`, a run `run.ts`, the save `meta.ts`).
- `src/render/`: the drawing (Pixi). `src/*Rules.ts`: a page's pure rules, which the tests read; `src/*View.ts` and the like: the page itself.
- `src/main.ts`: the page and its input; `window.__game` is the game. `src/index.html`: the page and its CSS. `build.mjs` builds `out/web`.
- `src/art/`: the art shipped. `art-source/`: the originals. `tools/<topic>/`: each topic's measuring, picture and packing tools.
- `docs/notes/<topic>.md`: what was built and why. `docs/design/`: designs. `docs/design/voice.md`: how every line a player sees is written.

## Commands

```bash
npm install
npm run typecheck
npm test -- party suggest # affected test files; arguments match filename substrings
npm test                 # optional full suite (TEST-SPLIT: the slowest files first; the two balance tests share their fights out among the cores, `test/splitSweep.ts`)
npm run web     # out/web
node tools/release/release.mjs notes.json   # the director's release: checks everything, then opens and merges the pull request
npm run dev     # serve on :8000 with rebuilds
```
