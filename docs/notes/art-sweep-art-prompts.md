# Art prompts: ART-SWEEP (the green arrows, the coin, and the small icons)

**All seven sheets landed (PR #724) and are wired in: `docs/notes/art-sweep.md`.** Kept for reference.

What each picture replaces, and why, is in `docs/notes/art-sweep.md`. Seven sheets, in the order of that list: the coin first, then the
arrows and badges (the owner's green arrow), then the inline currencies, the rank marks, the small marks, the chests and the tomes.

Repo `hpatter9/legends-of-the-fall`, branch `art/art-sweep`. Every file goes under `art-source/art-sweep/`.

**The style, for every sheet.** Dark gothic fantasy; gilded brass and warm gold trim with small rivets, dark steel, deep green and
crimson enamel; hand-painted with soft rim light and a little texture, like a premium mobile RPG interface, matching the game's painted
medallions (`src/art/ui/buttons/*.webp`), its painted combat icons (`src/art/ui/combat-heart.png`) and its painted hero portraits
(`src/art/heroes/archer-portrait.webp`). Each icon is a bare object (no medallion ring, no plate behind it) unless the prompt says
otherwise, because these sit inline beside numbers and on the corners of cards, and they must read at the small size each prompt gives:
bold silhouettes, a dark outline, few details.

**The grids.** Each sheet is a fixed grid of square cells with nothing crossing a cell's edge, so the pictures can be cut by position.
Each cell's picture is centred in it, fills about 80% of it, and leaves a clear margin. Cells are named left to right, top to bottom.

## A. The gold coin: `art-source/art-sweep/coin.png`

Replaces: the fight HUD's "37 gold", the wave summary's "+53 gold", "+N gold" flying up, Hire's price, the Calamity's purse and the
Shop's stand-in (`ic-gold.png`). Shown at 16 to 20 px beside a number, 28 px on a button, 40 px in a reward.

```
A sprite sheet of gold coin icons for the fantasy mobile RPG "Legends of the Last Keep" (repo hpatter9/legends-of-the-fall, branch
art/art-sweep, file art-source/art-sweep/coin.png). Dark gothic fantasy style: hand-painted with soft rim light and gentle texture, like a
premium mobile RPG interface icon, matching gilded brass medallions with rivets. Canvas exactly 512 x 256 pixels, fully transparent
background, a grid of 4 columns by 2 rows of 128 x 128 cells; each picture centred in its cell, filling about 80% of it, nothing
crossing a cell's edge, no text, no ground shadow.
Row 1, left to right:
1. "coin": one thick old gold coin seen from the front, tilted very slightly, a stamped crown on its face, a raised rim, a bright
   highlight on the upper left and a dark warm-brown outline. It must read clearly as a coin at 16 pixels.
2. "coin-stack": three of the same coins in a short neat stack, seen from slightly above.
3. "coin-pile": a small heap of the same coins, a dozen or so, one standing on its edge.
4. "coin-purse": a small brown leather purse tied with a gold cord, coins spilling from its mouth.
Row 2, left to right: four frames of the single coin spinning, for a coin that flies up:
5. "spin-1": the coin face on (as cell 1).
6. "spin-2": the coin turned three-quarters, an ellipse.
7. "spin-3": the coin edge on, a thin gold bar with its milled edge.
8. "spin-4": the coin turned three-quarters the other way, showing its back (a stamped tower).
Warm gold, amber and brass, dark outline. Transparent PNG.
```

## B. Arrows and badges on a unit: `art-source/art-sweep/arrows.png`

Replaces: the green `▲` and pink `▼` discs on bench cards (army weakness; the owner's "green arrow"), the green high-ground arrow
beside a damage number, the gold upgrade-ready chevron on hero cards, the picked hero's chevron in a fight, and the `▲`/`▼` beside
the War Room's rows and stats. Badges are shown at 18 to 20 px on a card's corner; bare arrows at 9 to 12 px beside text.

```
A sprite sheet of small status badges and arrows for the fantasy mobile RPG "Legends of the Last Keep" (repo
hpatter9/legends-of-the-fall, branch art/art-sweep, file art-source/art-sweep/arrows.png). Dark gothic fantasy style: hand-painted with
soft rim light and gentle texture, like a premium mobile RPG interface icon; gilded brass and gold trim, dark steel, deep green and
crimson enamel. Canvas exactly 512 x 256 pixels, fully transparent background, a grid of 4 columns by 2 rows of 128 x 128 cells; each
picture centred in its cell, filling about 80% of it, nothing crossing a cell's edge, no text, no ground shadow. Every picture must
read clearly at 18 pixels: bold shapes, a dark outline, few details.
Row 1, left to right:
1. "weak": a small round badge, a thin polished brass rim round deep emerald-green enamel; on it a bold gold upward arrowhead shaped
   like a spear point, meaning "strong against this enemy".
2. "resist": the same round badge with deep crimson enamel; on it a bold pale-steel downward arrowhead, with a small crack in it,
   meaning "this enemy resists".
3. "upgrade": a small rounded-square badge of polished gold with a dark rim, a bold dark double chevron pointing up, gleaming,
   meaning "an upgrade is ready".
4. "high-ground": a bare arrow with no badge, a bold upward arrowhead in bright gold with an emerald-green glow at its tip and a dark
   outline, meaning "struck from higher ground"; it sits beside a damage number at 10 pixels.
Row 2, left to right:
5. "up": a bare small upward arrowhead in emerald green with a gold edge and dark outline (a stat went up).
6. "down": a bare small downward arrowhead in crimson with a gold edge and dark outline (a stat went down).
7. "pick": a bare gold chevron pointing straight down, thick, with a dark outline and a soft gold glow, hanging over a chosen hero's
   head.
8. "merge": a small round badge, brass rim round deep blue enamel, two small gold arrows curving together into one upward arrow,
   meaning "ready to merge".
Transparent PNG.
```

## C. Inline currencies: `art-source/art-sweep/currency.png`

Replaces: `ic-crown.png` and `ic-stone.png` (32 px pack pixel art) wherever a price or a reward is written, the Sanctum's `◆` stone
glyph, and gives shards, XP, army stars and trophies a picture. Shown at 16 to 20 px beside a number, 40 px in a reward.

```
A sprite sheet of small currency icons for the fantasy mobile RPG "Legends of the Last Keep" (repo hpatter9/legends-of-the-fall, branch
art/art-sweep, file art-source/art-sweep/currency.png). Dark gothic fantasy style: hand-painted with soft rim light and gentle texture,
like a premium mobile RPG interface icon, matching gilded brass medallions with rivets. Canvas exactly 512 x 256 pixels, fully
transparent background, a grid of 4 columns by 2 rows of 128 x 128 cells; each picture centred in its cell, filling about 80% of it,
nothing crossing a cell's edge, no text, no ground shadow. Each is a bare object, no ring or plate behind it, and must read clearly at
16 pixels: bold silhouette, dark outline.
Row 1, left to right:
1. "crown": a small heavy gold royal crown with three points, a red gem in the middle, seen from the front.
2. "stone": a summoning stone: a faceted violet crystal with a soft inner glow, standing upright.
3. "shard": a hero shard: a jagged sliver of pale blue-white crystal with a faint gold rune inside.
4. "xp": experience: a small open gold-edged book with a glowing gold rune rising from its pages.
Row 2, left to right:
5. "star": a solid five-pointed gold star with a bevelled face, an army star earned.
6. "trophy": a small gold trophy cup with two handles on a dark base.
7. "gem": a cut emerald, for a premium reward.
8. "key": an ornate old iron key with a gold bow.
Warm gold, violet, ice blue and emerald, dark outline. Transparent PNG.
```

## D. Rank marks: `art-source/art-sweep/ranks.png`

Replaces: the `★☆` rank stars and `◆◇` awakening gems drawn as text on every hero card, the hero page, Rank up, the recap and quest
results, and the `●○` trait and might pips. Shown in rows at 10 to 14 px each.

```
A sprite sheet of small rank marks for the fantasy mobile RPG "Legends of the Last Keep" (repo hpatter9/legends-of-the-fall, branch
art/art-sweep, file art-source/art-sweep/ranks.png). Dark gothic fantasy style: hand-painted with soft rim light and gentle texture,
like a premium mobile RPG interface; gilded brass and gold. Canvas exactly 512 x 256 pixels, fully transparent background, a grid of 4
columns by 2 rows of 128 x 128 cells; each picture centred in its cell, filling about 80% of it, nothing crossing a cell's edge, no
text, no ground shadow. They sit in rows of five or six at 12 pixels each, so each must be a bold simple shape with a dark outline.
Row 1, left to right:
1. "star": a rank star earned: a bright bevelled gold five-pointed star with a small highlight.
2. "star-empty": the same star unearned: an empty dark socket of the star's shape with a thin dull brass rim, no gold inside.
3. "awaken": an awakening earned: a cut violet gem shaped like a rhombus (a diamond on its point) in a thin gold setting, glowing softly.
4. "awaken-empty": the same setting empty: a dark rhombus socket with a dull brass rim.
Row 2, left to right:
5. "pip": a round gold stud, lit, with a highlight.
6. "pip-empty": the same stud empty: a dark round socket with a dull brass rim.
7. "mark": a small four-pointed gold sparkle star, a school mark.
8. "mvp": a tiny gold crown with three points and a small laurel under it, for the best hero of a fight.
Transparent PNG.
```

## E. Small marks: `art-source/art-sweep/marks.png`

Replaces: the `🔒` emoji (drawn by each phone's own emoji font), the `✓` ticks, the `☠` dread mark on a bench card and over a nemesis,
the `✕` scars on a nemesis's name plate, the `⚔` on "March to battle", and the "Rested" word badge. Shown at 12 to 18 px.

```
A sprite sheet of small interface marks for the fantasy mobile RPG "Legends of the Last Keep" (repo hpatter9/legends-of-the-fall, branch
art/art-sweep, file art-source/art-sweep/marks.png). Dark gothic fantasy style: hand-painted with soft rim light and gentle texture,
like a premium mobile RPG interface; gilded brass, dark steel, bone. Canvas exactly 512 x 256 pixels, fully transparent background, a
grid of 4 columns by 2 rows of 128 x 128 cells; each picture centred in its cell, filling about 80% of it, nothing crossing a cell's
edge, no text, no ground shadow. Each is a bare object, no ring or plate behind it, and must read clearly at 14 pixels: bold
silhouette, dark outline.
Row 1, left to right:
1. "lock": a small heavy padlock of dark iron with gold edges and a keyhole.
2. "tick": a bold gold check mark with a bevelled face, meaning done.
3. "skull": a small pale bone skull, front on, with dark eye sockets and a faint violet glow round it, meaning a foe dreads this hero.
4. "scar": three short parallel diagonal claw slashes in dark red with pale edges, a nemesis's scar.
Row 2, left to right:
5. "swords": two crossed swords with gold hilts, blades up.
6. "rested": a small campfire with a little curl of smoke and a tiny crescent moon over it, meaning rested.
7. "cross": a bold crimson X with a gold edge, meaning missed or not met.
8. "unlock": the same padlock as cell 1 but open, its shackle lifted, with a soft gold glow.
Transparent PNG.
```

## F. Chests: `art-source/art-sweep/chests.png`

Replaces: `src/art/ui/chest-bronze.png`, `chest-silver.png`, `chest-gold.png`, `chest-daily.png` (84x39 pack pixel strips). Shown at 42 to
64 px on the Armies page, in the stash, on wave cards and in rewards.

```
A sprite sheet of treasure chests for the fantasy mobile RPG "Legends of the Last Keep" (repo hpatter9/legends-of-the-fall, branch
art/art-sweep, file art-source/art-sweep/chests.png). Dark gothic fantasy style: hand-painted with soft rim light and gentle texture,
like a premium mobile RPG reward icon; dark oak, gilded brass and iron bands with rivets. Canvas exactly 1024 x 512 pixels, fully
transparent background, a grid of 4 columns by 2 rows of 256 x 256 cells; each chest centred in its cell, seen from the front and a
little above, filling about 80% of the cell, nothing crossing a cell's edge, no text, no ground shadow. Each must read at 42 pixels.
Row 1, closed, left to right:
1. "bronze": a plain oak chest with bronze bands and a bronze lock.
2. "silver": a sturdier chest with silver bands, silver corner caps and a silver lock.
3. "gold": a rich chest with gold bands, gold corner caps, a gold lock and a red gem on its lid.
4. "daily": a chest of dark violet-stained wood with gold bands and a gold sun emblem on its lid.
Row 2, the same four chests in the same order, each open, its lid thrown back and a warm golden glow and a few coins and gems inside.
Transparent PNG.
```

## G. XP tomes: `art-source/art-sweep/tomes.png`

Replaces: `src/art/ui/tome-small.png`, `tome-medium.png`, `tome-large.png` (16 px DawnLike books scaled up). Shown at 28 to 40 px in
chest reveals, quest rewards, the stalls and the hero page's "Use tome".

```
A sprite sheet of three experience tomes for the fantasy mobile RPG "Legends of the Last Keep" (repo hpatter9/legends-of-the-fall,
branch art/art-sweep, file art-source/art-sweep/tomes.png). Dark gothic fantasy style: hand-painted with soft rim light and gentle
texture, like a premium mobile RPG item icon. Canvas exactly 384 x 128 pixels, fully transparent background, a row of 3 cells of 128 x
128; each book centred in its cell, closed, standing a little turned, filling about 80% of the cell, nothing crossing a cell's edge, no
text, no ground shadow. Each must read at 28 pixels.
1. "small": a plain small book bound in brown leather with a brass clasp.
2. "medium": a thicker tome bound in deep blue leather with silver corners and a silver clasp, a faint blue glow at its edges.
3. "large": a heavy grimoire bound in crimson leather with gold corners, a gold clasp and a glowing gold rune on its cover, a few gold
   sparkles round it.
Transparent PNG.
```

## Reference pictures to send with the prompts

For each prompt, these files show the style to match (paths in this repo), and the screenshot shows where it goes. Zip them with this
file.

| Prompt | Style to match | Where it goes |
| --- | --- | --- |
| A coin | `src/art/ui/buttons/gold.webp`, `src/art/ui/buttons/coin.webp`, `src/art/ui/combat-heart.png` | `docs/samples/art-sweep/03-gold-fight-hud.png`, `06-victory-stars-reward-line.png` |
| B arrows | `src/art/ui/buttons/g-up.webp`, `src/art/ui/buttons/badge-shop.webp`, `src/art/ui/combat-icon-merge.png` | `docs/samples/art-sweep/01-green-arrow-bench-deploy.png`, `01-green-arrow-bench-after-wave.png`, `02-green-arrow-high-ground.png`, `08-roster-upmark-stars.png` |
| C currency | `src/art/ui/buttons/crowns.webp`, `src/art/ui/buttons/stones.webp`, `src/art/ui/combat-heart.png` | `docs/samples/art-sweep/04-camp-topbar-crowns-stones.png`, `07-armies-weak-resist-crowns.png`, `10-summon-stone-glyph.png` |
| D ranks | `src/art/ui/buttons/g-star.webp`, `src/art/ui/buttons/g-star-empty.webp`, `src/art/heroes/archer-portrait.webp` | `docs/samples/art-sweep/08-roster-upmark-stars.png`, `09-hero-sheet-stars.png` |
| E marks | `src/art/ui/buttons/g-lock.webp`, `src/art/ui/buttons/g-tick.webp`, `src/art/ui/combat-icon-skull.png` | `docs/samples/art-sweep/12-spellbook-lock.png`, `01-green-arrow-bench-deploy.png` |
| F chests | `src/art/ui/buttons/stall-chests.webp`, `src/art/ui/buttons/daily.webp`, `src/art/ui/chest-gold.png` (the one it replaces) | `docs/samples/art-sweep/07-armies-weak-resist-crowns.png` (the Armies page; its chest row is below this crop) |
| G tomes | `src/art/ui/buttons/stall-tomes.webp`, `src/art/ui/buttons/spells.webp`, `src/art/ui/tome-large.png` (the one it replaces) | `docs/samples/art-sweep/13-tavern-services.png` |
