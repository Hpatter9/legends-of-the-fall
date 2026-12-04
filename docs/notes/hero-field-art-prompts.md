# HERO-FIELD: art prompts (the spirit plain and the quest notes on the war table)

Two requests from one change (`docs/notes/hero-field.md`): the painted background of the Hero Field, the page that took the Tavern's
place, and the war table's quest notes (a pinned parchment note, its wax seal and the quest board's bundle). Each goes to
`hpatter9/legends-of-the-fall` on the branch `art/hero-field`, under `art-source/hero-field/`, with the file name its prompt gives. They
drop in by that name: until they land the game draws stand-ins in code (a misty gradient plain with motes, light shafts and runes; a
code-drawn note and seal).

**Landed** (PR #799) and wired in: `tools/hero-field/pack.py` packs the four paintings; see `docs/notes/hero-field.md`, "Art".

**Style, always:** the game's own, dark gothic fantasy, hand-painted, rich colour, gilded brass and gold trim, clean silhouettes, no
text, no letters, no numbers, no logo, no watermark, original work.

**References to look at:** `src/art/war-table/map.webp` and `src/art/war-table/seal.webp` (the war table's parchment and wax, which the
notes must sit on and match), `docs/samples/hero-field/` (the stand-ins in the game at the three phones, once taken), and any hero sheet
under `src/art/` for the size of a hero on the field (about 64 to 96 px tall on a phone).

## The spirit plain (the Hero Field's background)

The field is about two upright phone screens wide (the game pans across it and pinches in a little), so the painting is wide but not
panoramic. The heroes stand on it in rows, from about a fifth of the way down to the bottom; the painting needs open, flat-ish ground
there, nothing in the way of small standing figures, and its interest in the sky and the far distance. The game animates it over the top
(drifting motes, slow light shafts, the runes' glow, mist moving), so paint it still, with those places clear to see. Once it lands it
takes the place of the stand-in's still picture (`paintPlain` in `src/heroField.ts`) and is given ALIVE life over it.

```text
Repository hpatter9/legends-of-the-fall, branch art/hero-field. Save as art-source/hero-field/field.png.
A wide image, 2160 x 2340 px, fully opaque (no transparency), a painted background for a dark gothic fantasy game.
An ethereal spirit plain at dusk where the souls of heroes gather: a broad, gently rolling meadow of pale silver-blue grass seen from a
little above, fading into luminous mist toward a far horizon about a fifth of the way down the canvas. Over the horizon a deep indigo and
violet sky with a faint gold glow low in the middle, and two or three wide, soft shafts of pale gold light falling slantwise from the upper
left across the plain. Ancient standing stones and broken arches, small and far away, stand at the left and right edges of the horizon;
faint glowing runes (pale cyan-gold, abstract carved marks, not letters) float a little above the grass in a loose ring in the lower half
and are carved into the far stones. Low drifting mist banks lie across the plain at three depths. The lower four fifths of the canvas is
open, calm ground with soft light and shadow and nothing standing on it, so small figures can stand in rows over it. Hand-painted,
painterly, rich but soft colour, a sense of quiet, holy wonder; no figures, no animals, no text, no letters, no numbers, no logo, no
watermark, original work.
```

## The quest notes on the war table

Small pieces laid on the war table's parchment map by the game (`src/warTableView.ts`), each at its quest's camp, land or the keep, in
the same light as the table: from the upper left, as if by candles, a soft shadow down and to the right. They are seen from straight above
(the note lies flat on the map), at the map's own scale: a note is about the size of an army's plinth.

```text
Repository hpatter9/legends-of-the-fall, branch art/hero-field. Save as art-source/hero-field/note.png.
A square image, 256 x 256 px, on a fully transparent background. A small folded parchment note, seen from straight above, lying flat and
tilted a few degrees clockwise, about 170 px wide and 190 px tall, centred: aged cream parchment with darkened, slightly ragged edges and
one corner dog-eared, faint lines of ink scribble suggesting writing (no readable letters), and a small iron pin with a round brass head
pushed through its top middle (the pin's head about 26 px across, centred 40 px from the top of the canvas). No wax seal (the seal is a
separate piece). A soft shadow falls down and to the right. Warm candle light from the upper left. Dark gothic fantasy game style,
hand-painted, no text, no logo, no watermark, original work. Match the parchment of src/art/war-table/map.webp.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/hero-field. Save as art-source/hero-field/note-seal.png.
A square image, 96 x 96 px, on a fully transparent background. A small round blob of deep red sealing wax pressed with a simple emblem
(a crossed sword and quill, no letters), seen from straight above, about 64 px across, centred, with a glossy highlight at the upper left
and a soft shadow down and to the right. The game makes it glow when a quest is new or ready, so keep it a plain red seal, not glowing.
Dark gothic fantasy game style, hand-painted, no text, no logo, no watermark, original work. Match src/art/war-table/seal.webp.
```

```text
Repository hpatter9/legends-of-the-fall, branch art/hero-field. Save as art-source/hero-field/note-bundle.png.
A square image, 320 x 320 px, on a fully transparent background. The tavern's quest board as a bundle on a war table, seen from straight
above: five or six parchment notes of different sizes, overlapping at different angles in a loose fan, tied together with a strip of
brown leather or twine, one large iron pin with a brass head through the middle (about 30 px across, at the bundle's centre), a red wax
seal on the top note, about 230 px across in all, centred. A soft shadow down and to the right; warm candle light from the upper left.
Dark gothic fantasy game style, hand-painted, faint ink scribble on the notes but no readable letters, no logo, no watermark, original work.
Match the parchment of src/art/war-table/map.webp.
```
