# The Long Road: art prompts

The Long Road (`docs/design/long-road.md`, slice 1 in `docs/notes/long-road-1.md`) needs pictures the packs and `src/art/` do not have:
its signpost on the Battle Overlook (slice 1 uses the castle's small pixel signpost, `src/art/castle/signpost.png`, as a stand-in), and
the road map of slice 2 (a parchment scroll with a winding road, its waystones, its stage pins), the waystone's card and the road's
medals and titles. Until they land, slice 1's road page is the standard ornate sheet and nothing is drawn in code.

**Slice 2 (`docs/notes/long-road-2.md`) draws the road map with stand-ins** until the scroll, waystone and pins land: the war table's map
washed back to faint parchment, a plain standing stone drawn in ink, the war table's dagger at each boss, ink pins, and the camp's
"continue" medallion for the player's place. When the paintings are on `art/long-road`, run `python3 tools/long-road/pack.py`: it cuts
`scroll.png`, `waystone.png` (unlit left, lit right) and `pins.png` (stage, boss, you) into `src/art/long-road/<name>.webp`, and the
build serves, caches and draws each in place of its stand-in by its file name (`roadMapRules.ts` `ROAD_ART`, `artUrl`). Nothing else
changes.

For `hpatter9/legends-of-the-fall`, branch `art/long-road`, files under `art-source/long-road/`. Style: the game's own, dark gothic
fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text, no logos, no watermark, original work.
References in the repository: the war table's parchment map and pieces (`art-source/war-table/map.png`, `table.png`, `army-*.png`), the
camp medallions (`art-source/ui/buttons/`), the Battle Overlook painting (`src/art/camp/overlook.png`).

## 1. The signpost on the Battle Overlook (slice 1)

```text
Paint a signpost for the Long Road of Legends of the Last Keep, to stand on the left of the Battle Overlook painting
(src/art/camp/overlook.png: a sunset cliff over a valley; attach it). A weathered wooden post on a little mound of stones and grass, two
carved arrow boards pointing off to the left and down, a brass lantern hanging from a crossbar and glowing warm, a few ribbons of red
cloth tied to it, and the start of a worn dirt road winding away behind it into the valley. Seen from slightly above, as the painting is.
Output art-source/long-road/signpost.png, 192 x 288, transparent background. Painted in the overlook's palette, crisp edges, no text.
```

## 2. The road map's scroll (slice 2)

```text
Paint a tall parchment scroll for the Long Road's map in Legends of the Last Keep, in the style of the war table's campaign map
(art-source/war-table/map.png; attach it): aged cream parchment with darker stains, burnt and torn edges down both sides, faint pencilled
hills, forests, rivers and marshes drawn lightly across it, and no road (the game draws the road in ink over it). It must repeat top to
bottom seamlessly, so the top edge continues the bottom edge. Output art-source/long-road/scroll.png, 1024 x 2048, opaque. Hand-painted,
no text, no labels.
```

## 3. A waystone, unlit and lit (slice 2)

```text
Paint a waystone for the Long Road of Legends of the Last Keep, as a small piece on the war table's parchment map (art-source/war-table/,
the army pieces: attach two), in two states side by side: on the left unlit, a tall carved standing stone with a runic band and a
little brass cap, grey and cold; on the right the same stone lit, its runes glowing warm gold, a soft light round its foot and a few
sparks. Seen from slightly above, as the war table's pieces are. Output art-source/long-road/waystone.png, 384 x 256 (two cells of
192 x 256), transparent background. Painted, crisp edges, no text.
```

## 4. Stage pins (slice 2)

```text
Paint a small sheet of three map pins for the stages of the Long Road in Legends of the Last Keep, matching the war table's pieces
(art-source/war-table/weight.png and dagger.png; attach them): left, a plain brass pin with a round head (an ordinary stage); middle, the
same pin with a red wax seal on its head stamped with a skull (a boss stage); right, the pin with a gold banner flying from it (the
player's place on the road). Seen from slightly above. Output art-source/long-road/pins.png, 288 x 96 (three cells of 96 x 96),
transparent background. Painted, crisp edges, no text.
```

## 5. The road's medals and titles (slice 3)

```text
Paint four round brass medallions for the Long Road of Legends of the Last Keep, matching the camp medallions of
art-source/ui/buttons/ (the same brass ring with its rivets, the same size, lighting and finish; attach the Daily's and the Dark
Council's), in a row: 1 Wayfarer, a pair of worn boots on a winding road; 2 Roadwarden, a lit waystone with a sword laid across its foot;
3 Far-strider, a staff and a cloak blowing over a mountain pass; 4 Walker of the Long Road, a road winding to a gold sun on the horizon
under a laurel wreath. Output art-source/long-road/medals.png, 1024 x 256 (four cells of 256 x 256), transparent background outside the
rings. Painted, crisp edges, no text.
```

## 6. The waystone reached (slice 2)

```text
Paint a wide illustration for the moment a waystone is reached on the Long Road of Legends of the Last Keep: at dusk on a winding road
through a valley, a tall carved waystone flares with gold light as a small band of heroes (seen from behind, small, silhouetted against
the glow) reach it; the road goes on beyond it into far hills and the next land's mist. In the style of the game's painted scenes
(src/art/camp/overlook.png; attach it). Output art-source/long-road/waystone-reached.png, 1024 x 576, opaque. Hand-painted, no text.
```

## 7. The road's achievement medal (slice 3)

The Long Road's five achievements (stages 20, 30, 50, 100 and 200) wear the wave's medal until their own lands; `tools/long-road/pack.py`
cuts it to `src/art/long-road/achievement-medal.webp` and the Achievements page wears it (`roadMedalUrl`).

```text
Paint one round achievement medal for the Long Road in Legends of the Last Keep, matching the eight achievement medals exactly
(art-source/ui/achievement-medals.png; attach it): the same gilded frame, the same size within its cell, the same lighting, finish and
dark enamel field. Its emblem: a carved milestone standing beside a winding road that runs away to a small gold sun on the horizon.
Output art-source/long-road/achievement-medal.png, 256 x 256, transparent background outside the medal. Painted, crisp edges, no text.
```

## 8. Gravesong's glow (slice 3)

Gravesong is a kept relic now (a Unique, won at the sixth waystone). Its painting is its old legend art, fitted by
`tools/long-road/gravesong-relic.py`; its glow is made from the painting's shape until this lands, and the same tool uses this in its place.

```text
Paint the glow layer for the kept relic Gravesong in Legends of the Last Keep, as every kept relic has one (art-source/kept-relics/, for
example lichPhylactery.png and lichPhylactery-glow.png; attach them both, and art-source/gear/legends/gravesong.png, the relic's own
painting: a gilded scythe with green gems and a ghostly green mist). The glow alone, no scythe: a soft ghost-green halo in the exact shape
and place of the scythe in gravesong.png, brightest at the blade's edge and the gems, with a few faint green wisps of song curling off the
blade. Output art-source/kept-relics/gravesong-glow.png, 256 x 256, aligned pixel for pixel with gravesong.png, transparent background.
```

## Once they land

The signpost replaces the stand-in in `home.ts` (`signpostUrl`) and `roadView.ts` (`START_ICON.waystone`), cut to the size the slot draws
(`ROAD.sign` in `overlookLayout.ts`; a picture bundled into game.js needs no service worker entry, a larger one goes in its `FILES` with
the build's own record). The road map's pieces are slice 2's: the scroll, the waystones and the pins drawn by its view, the medals by the
achievements and the titles.
