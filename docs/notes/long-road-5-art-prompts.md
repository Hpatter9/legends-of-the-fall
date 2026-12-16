# LONG-ROAD 5: art prompts (the Boon pick)

LONG-ROAD 5 (`docs/notes/long-road-5.md`) makes the mid-boss's Boon pick a full-screen moment: three tall cards dealt in, framed by rarity,
the chosen one swept into the king's seal. The Boons' own paintings are there already (`src/art/relics/<id>.webp`, all 23 of the road's);
the card frames, the seal and the screen's backdrop are not, so the stylesheet draws them until these land (`src/campPlaces.css`, the
`rb*` rules). When the paintings are on `art/long-road-5`, run `python3 tools/long-road/pack.py`: it cuts them into
`src/art/long-road/<name>.webp`, and the build serves, caches and lays each in place of its stand-in by its file name
(`roadBoonsView.ts`: `boon-frame-eidolon`, `boon-frame-storied`, `king-seal`, `boon-backdrop`). Nothing else changes.

For `hpatter9/legends-of-the-fall`, branch `art/long-road-5`, files under `art-source/long-road/`. Style: the game's own, dark gothic
fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text, no logos, no watermark, original work.
References in the repository: the Boons' paintings (`src/art/relics/stormRing.webp`, `voidLens.webp`, `cinderCollar.webp`,
`mossBell.webp`), the ornate menu's rim and slate (`src/art/ui/page.png`, `docs/notes/ui-standard.md`), the war table's pieces
(`art-source/war-table/`), and today's screen (`docs/samples/road-boons/pick-393.jpg`).

## 1. A Boon card's frame, an Eidolon's hoard

```
Paint an empty card frame for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5), for a Boon from an
Eidolon's hoard: a tall playing-card frame of dark aged bronze with fine engraved filigree, a narrow inner bevel, small rivets at the
four corners and a faint violet-silver sheen along the edges (the card is tinted to each Eidolon's colour in the game, so keep the metal
fairly neutral). The middle is fully transparent: only the frame is painted, about 28 px thick on every side, with the corners ornate and
the long edges plain enough to stretch. Look at src/art/ui/page.png and docs/samples/road-boons/pick-393.jpg for the game's look. Output
art-source/long-road/boon-frame-eidolon.png, 256 x 384, transparent background. Hand-painted, crisp edges, no text.
```

## 2. A Boon card's frame, a Storied Boon

```
Paint an empty card frame for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5), for a Storied Boon, the
rarest kind: the same shape and thickness as a hoard's frame (a tall playing card, about 28 px of frame on every side, the middle fully
transparent), but in bright polished gold with raised laurel and crown ornament at the corners, small set gems (one ruby at the top, one
sapphire at the foot) and a warm glow at its edges, so it stands out beside the bronze ones at a glance. The long edges plain enough to
stretch. Look at src/art/relics/stormRing.webp and src/art/relics/voidLens.webp for the gold and gems. Output
art-source/long-road/boon-frame-storied.png, 256 x 384, transparent background. Hand-painted, crisp edges, no text.
```

## 3. The king's seal

```
Paint the king's seal for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5): a round wax seal of deep
crimson red, its edge pooled and uneven as poured wax is, pressed with the keep's crest (a crowned shield with crossed swords, as in
src/art/ui/battle-crest.png) in relief, a little gold leaf caught in the wax, lit warmly from the top left with a soft shadow under it. Seen
straight on. The chosen Boon is swept into it, so it reads as the king's own mark. Output art-source/long-road/king-seal.png, 256 x 256,
transparent background outside the seal. Hand-painted, crisp edges, no text.
```

## 4. The Boon pick's backdrop

```
Paint a tall backdrop for the Boon pick in Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/long-road-5), a full
phone screen held upright: a dark war tent at night after a battle, seen from inside, a heavy table in the lower half lit by a single
lantern, spoils and a velvet cloth laid on it, banners and shadow above, the middle third left dim and empty so three cards and their words
read clearly over it. Deep browns, crimson and gold, low contrast in the middle. Output art-source/long-road/boon-backdrop.png, 1024 x
1792, opaque. Hand-painted, no text.
```
