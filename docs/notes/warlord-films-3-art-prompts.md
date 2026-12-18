# WARLORD-FILMS-3: the art prompts

The three warlords' arrival films ([warlord-films-3.md](warlord-films-3.md)) are shot in Blender on the game's own paintings. Where a shot
needed a painting the game does not have, the closest one was used:
- **The Infernal Host on its ridge:** a dozen copies of the one Hell Imp painting (`src/art/cine/foe-hellImp.webp`, some mirrored) and the
  devil's (`foe-devilLeader.webp`). Twelve of the same imp read as copies once the eye looks.
- **The Night Parade:** the fox spirit and the nine-tailed fox (`foe-yokaiFox.webp`, `foe-nineTails.webp`) repeated. The parade has no
  masks, no crows, no tengu monks: the crow, monk, witch and seer exist only as small faces (`src/art/foe-faces/`).
- **The dormant golems in the crystal deep:** the Sapphire Colossus and the Stone Golem; the iron, crystal and magma golems exist only as
  faces.
- **The burnt plain:** the volcano land (`src/art/cine/land-volcano.webp`) cut to its sky, one flat picture, with Blender's ground, lava,
  fires and ash in front of it.

| File (under `art-source/warlord-films/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `infernal-host.png` | 2048 x 768 | the repeated imp | infernal-warlord, shot 2 |
| `night-parade.png` | 2048 x 768 | the repeated foxes | yokai-warlord, shot 2 |
| `golems-dormant.png` | 2048 x 768 | the colossus and stone golem | golems-warlord, shot 2 |
| `ash-plain-back.png`, `ash-plain-mid.png`, `ash-plain-front.png` | 1024 x 1820 each | the volcano land | infernal-warlord, shots 1 and 3 |

`tools/warlord-films-3/prep3.py` takes a delivered painting in place of its stand-in by name (`src/art/warlord-films/<name>.png`); the
crowd strips and the layers need a line each in `film.py` (one card for a crowd instead of a dozen, three cards for the plain).

## 1. The Infernal Host waiting on a ridge

```
Paint a crowd of the Infernal Host for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/warlord-films), on a 2048 x 768
canvas with a TRANSPARENT background. Output art-source/warlord-films/infernal-host.png.
A long, shallow crowd seen from the front, feet along the bottom edge: some twenty red-skinned imps of different builds and poses (wings
spread, crouched, leaning on pitchforks, one holding a ledger, one grinning with a quill), a few taller horned demons among them, all
facing the viewer; the back row smaller and darker, so the crowd has depth. Lit strongly from BEHIND by a sea of lava (a hot red-orange
rim on every horn, wing and shoulder), their fronts in deep shadow. Nothing behind them: transparent between and above the figures.
Style: the game's dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text, no logos, no
watermark, original work. Look at src/art/cine/foe-hellImp.webp and src/art/cine/foe-devilLeader.webp for the imps' and devils' look.
```

## 2. The Night Parade, masked

```
Paint the Yokai Night Parade walking for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/warlord-films), on a 2048 x 768
canvas with a TRANSPARENT background. Output art-source/warlord-films/night-parade.png.
A procession seen from the side, walking from right to left, feet along the bottom edge: fox spirits in red and white robes carrying
paper lanterns on poles, crow-headed tengu monks with staffs, a witch with a long-handled lantern, a veiled seer, spirits in white noh
masks and red oni masks, small floating paper lanterns and wisps of blue foxfire among them. Uncanny and beautiful: moonlit, pale cold
light on the masks and robes, the lanterns' own warm glow inside them. Nothing behind them: transparent between and above the figures.
Style: the game's dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text, no logos, no
watermark, original work. Look at src/art/cine/foe-yokaiFox.webp, src/art/cine/foe-nineTails.webp and src/art/foe-faces/yokaiCrow.webp,
yokaiMonk.webp, yokaiWitch.webp, yokaiSeer.webp for the parade's look.
```

## 3. The dormant golems of the forge

```
Paint the Golem Forge's golems standing dormant for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/warlord-films), on a
2048 x 768 canvas with a TRANSPARENT background. Output art-source/warlord-films/golems-dormant.png.
Five huge golems standing still in a row, heads bowed, arms hanging, as if asleep: a stone golem with moss, an iron golem with riveted
plates, a crystal golem of violet and blue shards, a magma golem with cooled black crust and faint orange seams, and a sapphire colossus
with blue crystal veins; lit only by cold crystal light from below and the side (blue and violet), their eyes dark. Feet along the bottom
edge; transparent between and above them.
Style: the game's dark gothic fantasy, hand-painted, gilded brass and gold trim, rich colour, clean silhouettes, no text, no logos, no
watermark, original work. Look at src/art/cine/foe-stoneGolem.webp, src/art/cine/foe-sapphireColossus.webp and src/art/foe-faces/
ironGolem.webp, crystalGolem.webp, magmaGolem.webp for the golems' look.
```

## 4. The burnt plain under the volcano, in three layers

```
Paint the Infernal Host's burnt plain for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/warlord-films), as THREE
separate upright images of 1024 x 1820 each, the same scene split by depth so a camera can move between them. Output
art-source/warlord-films/ash-plain-back.png, ash-plain-mid.png and ash-plain-front.png.
BACK (opaque): a red sky heavy with ash cloud, an erupting volcano, the Host's black fortress on its slopes with lit windows, the far
desert's dunes in red light; the horizon about two fifths up from the bottom.
MID (transparent background): only the middle distance: black basalt ridges and broken spires, rivers of lava winding between them, columns
of smoke; transparent where the sky shows.
FRONT (transparent background): only what is nearest the viewer: jagged black rocks at the left and right borders and the cracked basalt
across the bottom fifth with lava glowing in the cracks; everything else transparent.
Style: the game's dark gothic fantasy, hand-painted, rich reds and oranges against near-black, clean edges on every cut-out part, no text,
no logos, no watermark, original work. Look at src/art/cine/land-volcano.webp and src/art/cine/land-desert.webp for the land's look.
```
