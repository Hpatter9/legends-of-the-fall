# LOOSE-ENDS: art prompts

The art NEW-PLAYER-REVIEW 2 found missing, for ChatGPT (`docs/notes/loose-ends.md`; the rows are in `docs/art-needed.md`). Each fenced
block is one image: paste it as it is, with the reference files it names attached.

The review also named the talent icons, but they need nothing. They were painted afresh in 0.740.0 (`src/art/talent/`, 68 px each). They
only look like stand-ins in the tree because an unlearned talent is drawn greyed.

## The Gloaming Dealer (`art/loose-ends`)

His picture at Hester's stall is a flat code-drawn hooded shape with two dots for eyes. It sits in the same place as Hester's painting
(`src/art/shop/hester.webp`) and the caravan master's (`src/art/shop/caravan-master.webp`). Until it lands, the stand-in stays.

```
Repository: hpatter9/legends-of-the-fall. Branch: art/loose-ends. Save as art-source/shop/gloaming-dealer.png.
Canvas: 360 x 360 px, transparent background (no floor, no backdrop, no frame).
Paint the Gloaming Dealer, a travelling trader who comes to Hester's stall only on the evening a rift guardian falls: a tall, thin
figure in a deep violet hooded cloak edged with tarnished silver, the hood's shadow hiding all but two faint pale-violet eyes and a
knowing half-smile; long grey fingers holding up a small glowing rift shard; a belt of tiny bottles, chains and charms catching violet
light; a few motes of violet rift light drifting round him. Half-length, facing three-quarters to the left, framed exactly as Hester is
in the reference (head and shoulders in the upper half, hands at the lower third), so the two can stand in the same place.
Style: the game's own: dark gothic fantasy, hand-painted, rich colour with gilded and silver trim, soft rim light, clean silhouette
readable on a dark wood stall; no text, no logo, no watermark, original work.
References in the repo: src/art/shop/hester.webp and src/art/shop/caravan-master.webp (match their size, framing, brushwork and light).
```

## Achievement medals (`art/loose-ends`)

Every row of the Achievements page wears one medal (`src/art/ui/release/achievement-medal.webp`, 128 px), greyed until it is earned.
Twenty-one rows of the same grey medal read as a placeholder. Eight medals by theme would let each achievement wear its own. The builder
maps each achievement to one of the eight when the sheet lands. Until then the single medal stays.

```
Repository: hpatter9/legends-of-the-fall. Branch: art/loose-ends. Save as art-source/ui/achievement-medals.png.
Canvas: 1024 x 512 px, transparent background: a sheet of 8 round medals in 2 rows of 4, each centred in its own 256 x 256 cell with
at least 16 px of clear space to the cell's edge, nothing crossing between cells.
Each medal: a round gilded brass medal with a raised rim and a small ribbon tab at the top, a coloured enamel field and an emblem in
relief. In this order, left to right, top row then bottom row:
1. Crossed swords on crimson (first wins, battles won)
2. A five-pointed star on deep blue (stars won)
3. A breaking wave on sea green (waves reached)
4. A crowned helm on royal purple (heroes: levels, ranks, the roster)
5. A shield with a heart on white (no hero lost)
6. A horned skull on dark red (bosses slain)
7. A sun over a calendar ring on gold (the daily, days in a row)
8. A goat's head with a tiny crown on green (Duchess the goat)
Style: the game's own: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes that read at
36 px across; no text, no numbers, no logo, no watermark, original work.
Reference in the repo: src/art/ui/release/achievement-medal.webp (match its metal, light and finish).
```
