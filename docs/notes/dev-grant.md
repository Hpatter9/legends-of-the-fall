# Developer grant

**Gone before release (RELEASE-TRIM, [release-trim.md](release-trim.md)):** the Developer page is in no build now, the web's and the GitHub app's included; this note is kept as the record.

## Developer grant (the owner's testing tool)

Settings has a **Developer** row (`devRow` in `src/settings.ts`) with four buttons: +100 crowns, +1000 crowns, +100 shards,
+1000 shards. The page holds the meta, so `main.ts` registers the handler (`onDevGrant`); the rule is `devGrant(m, what, n)` in
`src/sim/devGrant.ts`:

- **Crowns** are added to `Meta.crowns`.
- **Shards** go to every hero through `giveShards`:
  - an owned hero gets rank shards, and any past its cap become crowns, as a pull's do;
  - a hero not owned gets unlock shards, and joins once it has enough;
  - content heroes still join only on their milestones.

The row's hint then says what was given. The game saves at once and redraws the home screen. Test: `test/dev-grant.test.ts`.

## Chaos twists (gone)

The chaos twists' level, and the ascension levels it belonged to, went with the map mode they were part of (`calamity-gone.md`).
