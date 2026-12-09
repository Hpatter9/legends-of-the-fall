# OWNER-LIST A: the final boss's entrance, and readable chest counts

Two of the owner's asks.

## 1. "Final boss of a run always walks in with the boss intro."

BOSS-ENTRANCE (`docs/notes/boss-entrance.md`) played the full entrance only the first time a save met a boss (`Meta.entrances`):

- the walk out of the far rim;
- the flex;
- the shake;
- the title card.

Every later meeting got the short version, the card and a shake. So the run's last boss, the climax, met for the second time, only flashed
its card.

**What changed.** The boss of a run's last wave now walks in with the full entrance every time, met before or not. That covers the last
wave of:

- an army run;
- a Daily (wave 10, the boss of the day);
- a Trial (wave 7);
- a quest battle;
- a muster.

**What still holds:**

- **Settings, "Boss entrances":**
  - Full (the default): the walk every time for a final boss; for any other boss, the walk the first time and the short card after, as
    before.
  - Short: the short card for every boss, the final one too.
  - Off: nothing.
- **A story film.** A boss whose story film has just introduced it (an army's first boss, met for the first time) still follows the film
  with the short card, never the walk again.
- **Auto-replay** shows no entrances, as before.
- **Mid-bosses** and the endless modes' bosses (the Last Stand, the Calamity's maps) keep the old rule.

**The code:**

- `entranceMode(setting, seen, filmJustPlayed, finalBoss)` in `src/bossEntranceRules.ts`.
- `finalBossOf(waves, stage)` names the final boss: the first foe of a run's last wave when that wave is marked `boss: 'final'`.
- `Game.startIntro` (`main.ts`) asks for it with `waveArmyOf(run).waves`, so a final boss that is not one of `isBoss`'s ids (a quest's pack
  alpha, a bone captain) gets its entrance too.
- Settings' help line for the row says so.

**Covered by** `test/owner-list-a.test.ts`:

- the modes under each setting;
- the final boss of every army, a Daily and a Trial, and of no earlier wave.

## 2. "The x3 or any x number on the chests are too dark and can't be read."

**The one the owner saw.** It was the camp's chest stash: "×3" in the stash's ink colour (rgb 8, 11, 15) at 11 px on its dark tile
(rgb 21, 32, 28), so dark on dark.

**The fix.** Every count that sits on a chest or a reward's picture is now one mark, `.countMark` in `src/countMarks.css`:

- bright cream-gold (#ffe9b0);
- a black outline all round, with a shadow under it;
- 13 to 16 px, which reads at 360 wide on any background;
- where it lies over a picture, a `pill`: a dark, near-opaque plate with a gold rim.

**Where it is used:**

- **The camp's chest stash:** how many chests wait, a pill on the best chest's shoulder; and its milestone ("10★", "Daily") under the chest.
- **Star chests:** the milestone under each chest on an army's Tiers & rewards (10 px dim before) and in the stash.
- **The Relic Altar:** each bundle's "×n" (10.5 px grey before).
- **Hester's Relic shelf:** each bundle's count. It was part of the name under the picture; now it is a pill on the picture's shoulder, and
  the name is the relic's alone. The card's spoken label keeps the count.
- **A Calamity's and a Last Stand's end card:** the "×n" beside each chest won.
- **The tomes held** (the hero page's tome chips).

**Already readable, left as they are:**

- The chest reveal's cards ("3 crowns", "4 Squire's Signet shards"): ink on their light panel.
- The "Open all" totals: gold at 24 px.
- The quest-complete card's amounts: gold at 17 px.
- A wave's gains chips: cream on their dark chip.
- The summoning's shard lines.

**Shards** are counted in words on those cards and lines, not with a mark on a picture.

## Shots

`node tools/owner-list-a/shots.mjs` takes the branch's shots. `ROOT=<main's out/web> TAG=before` takes main's. They are in
`docs/samples/owner-list-a/`, before and after, at 393x852, 360x780 and 412x915:

- `entrance`: the Beastmasters' fifteenth wave against a save that has met the Boar King, 2.6 s in. Before, the short card; after, the
  boar walking out of the far rim under the letterbox.
- `stash`: the camp's stash with three chests.
- `stars`: an army's star chests.
- `altar`: the Relic Altar after ten pulls.
- `stall`: Hester's Relic shelf.

On the branch the tool checks:

- the final boss plays the full entrance though met;
- each count is light (relative luminance over 0.6), outlined and 13 px or more;
- the shelf's counts are clear of the names;
- there is no sideways scroll and no page error.

On main the entrance was `short` and the stash's count was 11 px dark ink.
