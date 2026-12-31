# Shared assets

`hpatter9/chronos-assets` holds our own finished art and sound from all the games (from v1.0.0). This game's own files were
copied there and stay here too: nothing the game loads has moved or changed.

- `assets.config.json`: the library, the exact version, where copies go (`src/art/shared`), and two lists: `assets` (ids) and
  `folders` (a whole folder, with its frame data). Both start empty.
- `tools/assets-sync.mjs` (`npm run assets:sync`): copies what the lists name and removes what they no longer name. It
  reads the named version from the checkout beside this one, or from GitHub. `--find` searches, `--check` checks the committed
  copies, `--force` replaces a copy somebody edited. It touches only files listed in `src/art/shared/assets-manifest.json`.
- The first file synced needs a `src/art/shared/**` rule in `credits-map.json`, or `test/credits-now.test.ts` fails. The
  rule isn't there yet because the same test fails a rule that covers no file.

## The art scripts that read the packs

The downloaded packs left the library's latest version. They are still in its history, and scripts under `tools/` that
read `../chronos-assets/<pack>` need them checked out:

```bash
git -C ../chronos-assets worktree add ../chronos-packs 9d51ec7f6
```

Then point the script at `../chronos-packs` (most have the folder as a constant near the top).
