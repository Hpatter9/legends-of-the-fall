# CINE-PAINTED: the art prompts

The paintings the painted films are missing (`docs/notes/cine-painted.md`, its audit: 54, plus one key panel). Each is one ChatGPT image,
in the game's painted gothic style, matched to the Eidolon chain paintings (`docs/samples/eidolon-chain1-bind-rise.png`,
`src/art/hall/sanctum.png`) and the hero portraits (`src/art/heroes/knight-portrait.webp`). Each prompt names the file under
`art-source/cine/` on the branch `art/cine-painted`; the reference list under it is what to attach (zip them with the prompt).

Sizes: **lands** are upright 1024 x 1536 full paintings (the panel fills an upright phone; the camera moves over 10 to 25% of it, so the
whole canvas is used); **figures** (foes and rulers) are upright 1024 x 1536 cutouts on a transparent background, head to feet. Once
one lands, convert it to `src/art/cine/<same name>.webp` (quality 85) and import it in `src/render/paintedArt.ts` (`LANDS`, `FOES`,
`RULERS`); `node tools/cine-painted/audit.mjs` then counts it as painted.

## Priority 1: the pilot (the Orc Warband's march and first boss)

### 1. Land: warcamp (`art-source/cine/land-warcamp.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-warcamp.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: an orc war camp on a scorched ridge at dusk: crude palisades of sharpened logs, hide tents with red tusk banners, bone totems, war drums and bonfires sending smoke and embers into a bruised orange sky, a muddy road winding down towards a distant keep. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/warcamp/bg*.png (the land's pixel layers: its palette and features, not its style)

### 2. Foe: Orc Warlord (`art-source/cine/foe-orcWarlord.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-orcWarlord.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the warlord of the Red Tusk orc warband: a towering orc in black spiked plate armour and a horned helm, a huge cleaving axe, red war paint and tusks, a ragged red cloak; arrogant, loud, terrifying. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/hk_orc_warlord.png (the in-game sprite sheet: the design to keep)

### 3. Foe: Orc Grunt (`art-source/cine/foe-orcGrunt.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-orcGrunt.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: a rank-and-file green orc grunt: mismatched leather and scrap armour, a dented round shield and a chipped blade, a slightly put-upon, long-suffering face; menacing but a little comic. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/hk_orc_grunt.png (the in-game sprite sheet: the design to keep)

### 4. Foe: Orc Chieftain (`art-source/cine/foe-orcChieftain.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-orcChieftain.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the orc chieftain, Breaker of Shields: an old grey orc in fur and scavenged plate, a war banner on a pole hung with collected shields and skulls, a heavy mace. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/orc_chieftain.png (the in-game sprite sheet: the design to keep)

## Priority 2: the scenes players see most

### The opening and the first loss (the ruler, one painting per ruler; and the opening's title panel)

### 5. Ruler: Iron Stag (`art-source/cine/ruler-iron_stag.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/ruler-iron_stag.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Iron Stag, the player's ruler of the Last Keep, a veteran king: old scars, a treasured keepsake and a steady hand; regal robes and a crown, commanding from the rear with a raised hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, filling most of the canvas height, warm rim light, on a fully transparent background (a clean cutout). Keep the design and colours of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/rulers/iron_stag.png (the in-game sprite sheet: the design to keep); src/art/crown-terrace/iron_stag.webp (the ruler's painted terrace)

### 6. Ruler: Sun Viper (`art-source/cine/ruler-sun_viper.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/ruler-sun_viper.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Sun Viper, the player's ruler of the Last Keep, a queen: serpent ink, gold chains and a knowing smile; regal robes and a crown, commanding from the rear with a raised hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, filling most of the canvas height, warm rim light, on a fully transparent background (a clean cutout). Keep the design and colours of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/rulers/sun_viper.png (the in-game sprite sheet: the design to keep); src/art/crown-terrace/sun_viper.webp (the ruler's painted terrace)

### 7. Ruler: Frost Witch (`art-source/cine/ruler-frost_witch.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/ruler-frost_witch.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Frost Witch, the player's ruler of the Last Keep, a scholar queen: silver script, reading glasses and an annotated spellbook; regal robes and a crown, commanding from the rear with a raised hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, filling most of the canvas height, warm rim light, on a fully transparent background (a clean cutout). Keep the design and colours of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/rulers/frost_witch.png (the in-game sprite sheet: the design to keep); src/art/crown-terrace/frost_witch.webp (the ruler's painted terrace)

### 8. Ruler: Ash Empress (`art-source/cine/ruler-ash_empress.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/ruler-ash_empress.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Ash Empress, the player's ruler of the Last Keep, a conqueror empress: flame tattoos, iron piercings and fearless laughter; regal robes and a crown, commanding from the rear with a raised hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, filling most of the canvas height, warm rim light, on a fully transparent background (a clean cutout). Keep the design and colours of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/rulers/ash_empress.png (the in-game sprite sheet: the design to keep); src/art/crown-terrace/ash_empress.webp (the ruler's painted terrace)

### 9. Ruler: Rose Duchess (`art-source/cine/ruler-rose_duchess.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/ruler-rose_duchess.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Rose Duchess, the player's ruler of the Last Keep, a scheming duchess: pearls, rose ink and a pocketful of secrets; regal robes and a crown, commanding from the rear with a raised hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, filling most of the canvas height, warm rim light, on a fully transparent background (a clean cutout). Keep the design and colours of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/rulers/rose_duchess.png (the in-game sprite sheet: the design to keep); src/art/crown-terrace/rose_duchess.webp (the ruler's painted terrace)

### 10. Ruler: Moon Oracle (`art-source/cine/ruler-moon_oracle.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/ruler-moon_oracle.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Moon Oracle, the player's ruler of the Last Keep, a dreamer queen: moonstones, crescent ink and dreams written in the stars; regal robes and a crown, commanding from the rear with a raised hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, filling most of the canvas height, warm rim light, on a fully transparent background (a clean cutout). Keep the design and colours of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/rulers/moon_oracle.png (the in-game sprite sheet: the design to keep); src/art/crown-terrace/moon_oracle.webp (the ruler's painted terrace)

### 11. Ruler: Storm Corsair (`art-source/cine/ruler-storm_corsair.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/ruler-storm_corsair.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Storm Corsair, the player's ruler of the Last Keep, a rogue king: compass ink, mismatched rings and one lucky coin; regal robes and a crown, commanding from the rear with a raised hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, filling most of the canvas height, warm rim light, on a fully transparent background (a clean cutout). Keep the design and colours of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/rulers/storm_corsair.png (the in-game sprite sheet: the design to keep); src/art/crown-terrace/storm_corsair.webp (the ruler's painted terrace)

### 12. Ruler: Gilded Necromancer (`art-source/cine/ruler-gilded_necromancer.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/ruler-gilded_necromancer.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Gilded Necromancer, the player's ruler of the Last Keep, an eccentric king: runic fingers, linked earrings and a spectral companion; regal robes and a crown, commanding from the rear with a raised hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, filling most of the canvas height, warm rim light, on a fully transparent background (a clean cutout). Keep the design and colours of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/rulers/gilded_necromancer.png (the in-game sprite sheet: the design to keep); src/art/crown-terrace/gilded_necromancer.webp (the ruler's painted terrace)

### 13. Ruler: Ember Sovereign (`art-source/cine/ruler-ember_sovereign.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/ruler-ember_sovereign.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Ember Sovereign, the player's ruler of the Last Keep, a tyrant king: blackened gold plate, a mantle of embers and a crown of burning iron; regal robes and a crown, commanding from the rear with a raised hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, filling most of the canvas height, warm rim light, on a fully transparent background (a clean cutout). Keep the design and colours of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/rulers/ember_sovereign.png (the in-game sprite sheet: the design to keep); src/art/crown-terrace/ember_sovereign.webp (the ruler's painted terrace)

### 14. Ruler: Starlit Empress (`art-source/cine/ruler-starlit_empress.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/ruler-starlit_empress.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Starlit Empress, the player's ruler of the Last Keep, a visionary empress: night-blue robes sewn with stars, a crescent circlet and an astrolabe sceptre; regal robes and a crown, commanding from the rear with a raised hand. The whole figure from head to feet, standing, three-quarter view facing slightly right, filling most of the canvas height, warm rim light, on a fully transparent background (a clean cutout). Keep the design and colours of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/rulers/starlit_empress.png (the in-game sprite sheet: the design to keep); src/art/crown-terrace/starlit_empress.webp (the ruler's painted terrace)

### 15. Key panel K1: the Last Keep (`art-source/cine/key-last-keep.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/key-last-keep.png.
Paint an upright 1024 x 1536 title panel for the opening cutscene of a mobile game: the Last Keep, the last standing fortress of a fallen world, on a crag above the Outer Marches at dusk; burning kingdoms on the horizon, a long road winding up to its open gate, its windows lit, banners in the wind, the sky torn and dark. A full painted backdrop to the edges, the keep in the upper middle, the upper fifth darker sky (a title is laid over it), the bottom fifth calmer (a dialogue box covers it). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/loading/last-keep.webp (the keep as the loading screen paints it); docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used)

### The other eight armies: each land, warlord, first boss and escort (their march, first boss and first clear)

#### undead

### 16. Land: graveyard (`art-source/cine/land-graveyard.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-graveyard.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: an old walled graveyard on the road to the keep at night: leaning headstones and opened graves (opened from the inside, tidily), a crooked chapel, iron gates, cold green mist and a pale moon behind bare trees. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/graveyard/bg*.png (the land's pixel layers: its palette and features, not its style)

### 17. Foe: Lich King (`art-source/cine/foe-lichKing.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-lichKing.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Lich King, the Frozen Crown: a skeletal king in frost-rimed robes and a crown of ice, a staff topped with a cold blue soul-fire, frost creeping from his feet. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/lich_king.png (the in-game sprite sheet: the design to keep)

### 18. Foe: Bone Captain (`art-source/cine/foe-boneCaptain.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-boneCaptain.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Bone Captain, Marshal of the Fallen: a skeletal officer in a tattered military coat and tricorn, a banner of the dead and a bugle, drilling an invisible rank. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/bone_captain.png (the in-game sprite sheet: the design to keep)

### 19. Foe: Skeleton (`art-source/cine/foe-skeleton.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-skeleton.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: a skeleton warrior of the Undead Legion: old bones in rusted mail, a notched sword and a battered shield, blue light in its eye sockets, standing to attention. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/skeleton_warrior.png (the in-game sprite sheet: the design to keep)

#### beasts

### 20. Land: plains (`art-source/cine/land-plains.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-plains.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: wide grassy plains under a big sky at moonrise: the long grass flattened in a broad track pointing at a far keep, scattered standing stones, a fat moon rising, wind in the grass. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/plains/bg*.png (the land's pixel layers: its palette and features, not its style)

### 21. Foe: Boar King (`art-source/cine/foe-boarKing.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-boarKing.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Boar King, King of the Thundering Herd: an enormous armoured boar with great curling tusks, a crown jammed on its head, war paint and a harness of bones; a very large pig with a very large grudge. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/boar_king.png (the in-game sprite sheet: the design to keep)

### 22. Foe: Alpha Werewolf (`art-source/cine/foe-alphaWolf.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-alphaWolf.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Alpha Werewolf, Leader of the Moonlit Pack: a huge black-and-silver werewolf, scarred, howling at a full moon, a torn collar. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/alpha_werewolf.png (the in-game sprite sheet: the design to keep)

### 23. Foe: White Werewolf (`art-source/cine/foe-wolfWhite.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-wolfWhite.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: a white werewolf of the beast packs: shaggy pale fur, long claws, yellow eyes, crouched to spring. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/werewolf_white.png (the in-game sprite sheet: the design to keep)

#### wildwood

### 24. Land: forest (`art-source/cine/land-forest.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-forest.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: the edge of an ancient, too-close forest: huge mossy oaks with roots across the path, brambles, shafts of green-gold light, the path behind closing up, eyes of satyrs half-hidden in the gloom. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/forest/bg*.png (the land's pixel layers: its palette and features, not its style)

### 25. Foe: Grove Spearlord (`art-source/cine/foe-forestBoss3.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-forestBoss3.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Grove Spearlord, Spear of the Old Grove: a tall horned forest warrior of bark and moss, antlers, a long living-wood spear, a ledger of birch bark at the belt. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/forest_boss_3.png (the in-game sprite sheet: the design to keep)

### 26. Foe: Thorn Warden (`art-source/cine/foe-forestBoss1.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-forestBoss1.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Thorn Warden, Warden of the Bramble: a hulking guardian of knotted thorns and roots, glowing green eyes, brambles writhing from its shoulders. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/forest_boss_1.png (the in-game sprite sheet: the design to keep)

### 27. Foe: Grove Satyr (`art-source/cine/foe-groveSatyr1.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-groveSatyr1.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: a satyr of the Wildwood: goat legs, small horns, leaf and bark armour, a short spear, a sly smile. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/satyr_1.png (the in-game sprite sheet: the design to keep)

#### labyrinth

### 28. Land: temple (`art-source/cine/land-temple.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-temple.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: a vast stone labyrinth unfolded across a valley: high carved walls, ivy, a sunken temple court with statues frozen mid-surprise, warm sunlight and long shadows. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/temple/bg*.png (the land's pixel layers: its palette and features, not its style)

### 29. Foe: Minotaur Champion (`art-source/cine/foe-minotaurChampion.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-minotaurChampion.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Minotaur Champion of the Labyrinth: a massive bull-headed warrior in bronze plate, a great double axe, a champion's sash, nose ring. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/minotaur_champion.png (the in-game sprite sheet: the design to keep)

### 30. Foe: Gorgon Queen (`art-source/cine/foe-gorgonQueen.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-gorgonQueen.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Gorgon Queen, Queen of Stone: a regal gorgon with a crown among living snakes for hair, green scales, a serpent tail, glowing eyes, a sweetly dangerous smile. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/gorgon_queen.png (the in-game sprite sheet: the design to keep)

### 31. Foe: Minotaur (`art-source/cine/foe-mazeMino1.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-mazeMino1.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: a minotaur of the Labyrinth: bull-headed, leather harness, a heavy axe, a weary look of someone who keeps moving the walls. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/minotaur_1.png (the in-game sprite sheet: the design to keep)

#### ogres

### 32. Foe: Horned Ogre (`art-source/cine/foe-hornedOgre.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-hornedOgre.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Horned Ogre, the Mountain That Walks: a colossal horned ogre chieftain in furs and crude iron, a tree-trunk club, a soup bowl hanging at the belt. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/hk_ogre_horned.png (the in-game sprite sheet: the design to keep)

### 33. Foe: Shaman King (`art-source/cine/foe-shamanKing.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-shamanKing.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Shaman King, Whisperer of the Dead: an old ogre shaman in bone and feather regalia, a staff of skulls, smoke curling round him with faces in it. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/shaman_king.png (the in-game sprite sheet: the design to keep)

### 34. Foe: Ogre (`art-source/cine/foe-clanOgre.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-clanOgre.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: an ogre of the mountain clans: big, slow and hungry, furs and a rough club, holding a ladle. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/hk_ogre.png (the in-game sprite sheet: the design to keep)

#### infernal

### 35. Land: volcano (`art-source/cine/land-volcano.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-volcano.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: a volcanic wasteland under an ash-red sky: black rock, rivers of lava, sulphur vents, an infernal fortress of iron and obsidian with fire in its windows. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/volcano/bg*.png (the land's pixel layers: its palette and features, not its style)

### 36. Foe: Demon Lord (`art-source/cine/foe-demonLord.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-demonLord.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Demon Lord, Master of the Imp Hordes: a towering red-skinned demon in black and gold armour, great horns and leathery wings, a flaming sword and a scroll of contracts. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/hk_demon_lord.png (the in-game sprite sheet: the design to keep)

### 37. Foe: Devil Leader (`art-source/cine/foe-devilLeader.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-devilLeader.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Devil Leader, Bringer of Hellfire: a gaunt horned devil in a clerk's black coat with hellfire in both hands, a stamp and paperwork smouldering. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/devil_leader.png (the in-game sprite sheet: the design to keep)

### 38. Foe: Imp (`art-source/cine/foe-hellImp.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-hellImp.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: an imp of the Infernal Host: small, red, bat-winged and grinning, carrying a quill and a ledger. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/hk_imp.png (the in-game sprite sheet: the design to keep)

#### yokai

### 39. Land: shrine (`art-source/cine/land-shrine.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-shrine.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: a mountain shrine path at night: steep stone steps, torii gates, a hundred paper lanterns glowing with nobody holding them, cherry trees, blue mist. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/shrine/bg*.png (the land's pixel layers: its palette and features, not its style)

### 40. Foe: Oni King (`art-source/cine/foe-oniKing.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-oniKing.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Oni King, Lord of the Night Parade: a huge red oni in ornate samurai armour, horns, a spiked iron club (kanabo), a terrifying mask-like face. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/oni_king.png (the in-game sprite sheet: the design to keep)

### 41. Foe: Nine-Tailed Fox (`art-source/cine/foe-nineTails.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-nineTails.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Nine-Tailed Fox, Lantern of the Hundred Nights: a great white fox with nine flowing tails, each tipped with a lantern flame, an elegant and cruel gaze. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/nine_tails.png (the in-game sprite sheet: the design to keep)

### 42. Foe: Fox Spirit (`art-source/cine/foe-yokaiFox.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-yokaiFox.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: a fox spirit of the yokai parade: a slender fox with two glowing tails and foxfire flames, a paper lantern. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/kitsune.png (the in-game sprite sheet: the design to keep)

#### golems

### 43. Land: forge (`art-source/cine/land-forge.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-forge.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: an ancient hill forge woken again: a vast cavern hall of anvils, chains and stone moulds, molten metal glowing orange, a seam of blue crystal splitting the floor. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/forge/bg*.png (the land's pixel layers: its palette and features, not its style)

### 44. Foe: Forge Titan (`art-source/cine/foe-forgeTitan.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-forgeTitan.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Forge Titan, Master of the Eternal Forge: a gigantic golem of black iron and stone with a furnace glowing in its chest, hammer fists, molten seams. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/golem_forge.png (the in-game sprite sheet: the design to keep)

### 45. Foe: Sapphire Colossus (`art-source/cine/foe-sapphireColossus.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-sapphireColossus.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: the Sapphire Colossus, Heart of the Blue Vein: a colossus of grey stone veined with glowing blue sapphire crystal, crystals jutting from its back. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/golem_sapphire.png (the in-game sprite sheet: the design to keep)

### 46. Foe: Stone Golem (`art-source/cine/foe-stoneGolem.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-stoneGolem.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: a stone golem of the forge: blocky carved stone, moss and runes, a single glowing rune for a face. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/golem_stone.png (the in-game sprite sheet: the design to keep)

## Priority 3: the remaining lands (bond, awakening and hero films) and the elite

### 47. Land: dungeon (`art-source/cine/land-dungeon.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-dungeon.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: a deep dungeon hall: wet flagstones, chains, iron doors, guttering torches, arches vanishing into darkness. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/dungeon/bg*.png (the land's pixel layers: its palette and features, not its style)

### 48. Land: snow (`art-source/cine/land-snow.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-snow.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: a frozen pass in deep snow: pines heavy with snow, a frozen river, blue dusk light and drifting snowfall, a ruined watchtower. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/snow/bg*.png (the land's pixel layers: its palette and features, not its style)

### 49. Land: desert (`art-source/cine/land-desert.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-desert.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: a desert of dunes and wind-carved red stone at sunset: half-buried ruins of an old empire, heat haze, long purple shadows. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/desert/bg*.png (the land's pixel layers: its palette and features, not its style)

### 50. Land: ruins (`art-source/cine/land-ruins.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-ruins.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: the ruins of a fallen castle town: broken arches, toppled statues, a cracked throne in the open air, warm late light through the dust. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/ruins/bg*.png (the land's pixel layers: its palette and features, not its style)

### 51. Land: crystal (`art-source/cine/land-crystal.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-crystal.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: a crystal cavern: great violet and teal crystals glowing from within, an underground lake reflecting them, motes of light. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/crystal/bg*.png (the land's pixel layers: its palette and features, not its style)

### 52. Land: autumn (`art-source/cine/land-autumn.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-autumn.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: an autumn wood and farmland: golden and red leaves falling, a mill, a stone bridge over a stream, low warm sun. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/autumn/bg*.png (the land's pixel layers: its palette and features, not its style)

### 53. Land: oasis (`art-source/cine/land-oasis.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-oasis.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: a desert oasis: palms around a still blue pool, a white stone well and canopy, dunes beyond, early morning light. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/oasis/bg*.png (the land's pixel layers: its palette and features, not its style)

### 54. Land: swamp (`art-source/cine/land-swamp.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/land-swamp.png.
Paint an upright 1024 x 1536 panel for a story cutscene of a mobile game played on an upright phone: a misty swamp: black water, twisted mangroves, will-o'-wisps, rotting walkways and a sunken shrine. A full painted backdrop to the edges (no transparency), the horizon in the upper third, the ground and the road in the lower half with room for figures to stand, the bottom fifth calmer and darker (a dialogue box covers it), no people or creatures in it. in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: docs/samples/eidolon-chain1-bind-rise.png (the look to match: the Summoning Sanctum scene); src/art/hall/sanctum.png (a painted upright place); src/art/camp/overlook.png (the highlands' painted vista, already used); src/art/areas/swamp/bg*.png (the land's pixel layers: its palette and features, not its style)

### 55. Foe: Gorrak (`art-source/cine/foe-eliteGorrak.png`)

```
Repository hpatter9/legends-of-the-fall, branch art/cine-painted, file art-source/cine/foe-eliteGorrak.png.
Paint an upright 1024 x 1536 figure for a story cutscene of a mobile game: Gorrak, an elite orc champion and failed stand-up comedian: battle-scarred, a heavy cleaver, a showman's grin. The whole figure from head to feet, standing, three-quarter view facing slightly left, filling most of the canvas height, lit from above-left with a warm rim light, on a fully transparent background (a clean cutout, no ground, no shadow, no backdrop). Keep the design, colours and gear of the in-game sprite (reference). in the game's painted gothic dark-fantasy style: a rich, detailed digital oil painting with deep shadows, warm ember, torch and candle light against cold dusk, crisp edges and fine ornament (worn gold filigree, iron, leather, heraldry), the same hand as the Eidolon chain paintings and the hero portraits named below. No text, no lettering, no logos, no frame, no UI.
```

References: src/art/heroes/knight-portrait.webp (a painted figure cutout: the cut, the light and the finish to match); src/art/eidolons/askel-figure.webp (a painted creature cutout); src/art/heralds/calBoss1.webp (a painted foe: menace without gore); src/art/units/elite_gorrak.png (the in-game sprite sheet: the design to keep)
