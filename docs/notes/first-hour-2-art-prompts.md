# FIRST-HOUR-2: art prompts

The new-player review (`docs/notes/new-player-review-1.md`) found painted and pixel art side by side on the first screens a player sees.
These are the paintings that would close the gaps; nothing is drawn in code meanwhile, and each place keeps what it has until its painting
lands.

The starter pick's tiny hero sprites need no new art: every starter hero already has a painted face (the War Council's tiles,
`partyFaceUrl`). Swapping them in is a wiring change, left for the owner's call. The achievement medals are greyed until claimed by
design (RELEASE-ART's one medal), so no per-achievement emblem is asked for here.

## The title and king-pick backdrop (`art/first-hour-2`)

Behind the new title card (`src/titleBeat.ts`), the king pick and the starter pick, the backdrop is a pixel-art gate
(`src/art/release/starter-backdrop.webp`) under painted cards.

```text
Repo hpatter9/legends-of-the-fall, branch art/first-hour-2. Paint the backdrop for the game's opening screens: the last keep at dusk, seen from below its great gate, upright for a phone. A tall gothic gatehouse of dark weathered stone fills the lower two thirds, its portcullis half raised and warm firelight spilling from inside, torn green-and-gold banners of the keep hanging from the walls; above it a burning sunset sky of deep red, violet and gold, the smoke of a distant besieging army rising on the horizon. Keep the middle of the picture, from a quarter down to the foot, darker and quieter, so ornate cards laid over it read clearly. Save it as art-source/first-hour-2/opening-backdrop.png: one RGB PNG, exactly 1024 x 2048 px, painted edge to edge (no transparency). REFERENCES: src/art/release/starter-backdrop.webp (the place and the framing it replaces) and src/art/rulers/ash_empress-bust.webp (the painted style and palette of the cards that sit over it). STYLE: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes. No text, no letters, no logos, no watermark. Original work.
```

## The summoning's dais (`art/first-hour-2`)

On the summoning's reveal (`src/summonTarot.ts`), the new hero's pixel sprite stands on a crude grey pixel ring in front of its painting.

```text
Repo hpatter9/legends-of-the-fall, branch art/first-hour-2. Paint a small round summoning dais seen from the front and a little above, for a hero to stand on in front of their portrait: a low disc of dark green-veined marble rimmed in gilded brass, a ring of faint glowing emerald runes carved round its top face, soft green light rising from the runes, a few motes drifting up. Its top face is flat and plain in the middle where the hero's feet stand. Save it as art-source/first-hour-2/summon-dais.png: one RGBA PNG, exactly 512 x 192 px, the dais filling about 480 x 160 px and centred, a fully transparent background round it. REFERENCES: docs/samples/new-player-1/56-summoning-reveal-art.webp and 58-summoning-new-ally.webp (the reveal it stands in, and the ring it replaces) and src/art/altar/sanctuary.webp (the Summoning Sanctum's green, gold and marble). STYLE: dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouette. No text, no letters, no logos, no watermark. Original work.
```
