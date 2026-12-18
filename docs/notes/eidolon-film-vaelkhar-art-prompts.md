# EIDOLON-FILM-Vaelkhar: the art prompts

Vaelkhar's three films ([eidolon-film-vaelkhar.md](eidolon-film-vaelkhar.md)) are shot in Blender on the game's paintings. Where a shot
needed a painting the game does not have, a stand-in was used:
- **The Chamberlain** of the Guest Wing: the Lich King's painting (`src/art/cine/foe-lichKing.webp`), as the battle casts him. The story
  calls him "a chamberlain in rusted mail", polishing nothing, a ledger as long as an arm; a crowned lich in robes is not quite him.
- **Vaelkhar passing behind the fog** (the prologue's last shot): his standing figure (`src/art/eidolons/vaelkhar-figure.webp`) slid across
  the frame as a dark shape. A side view of him moving, wings half-furled, would read as a vast thing going by rather than a picture
  sliding.
- **His five pieces:** modelled in Blender (a cracked black scale, a letter sealed in violet wax, a golden crown-tine, a wax seal, a torn
  ledger page). They read, but painted pieces would match the game's look; the game's own icons for them are borrowed gear icons.

| File (under `art-source/eidolon-film/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `chamberlain.png` | 1024 x 1536 | the Lich King painting | The Guest Wing (all three shots) |
| `vaelkhar-passing.png` | 1536 x 1024 | his standing figure | the prologue's last shot |
| `vaelkhar-pieces.png` | 2560 x 512 (5 cells of 512) | the modelled pieces | the binding's altar |

`tools/eidolon-film/prep.py` takes a delivered painting by its name from `src/art/eidolon-film/`, so `chamberlain.png` copied there is used
with no code change. The other two need a line each in `tools/eidolon-film/vaelkhar/films.py` (the shape shot's figure key; the altar's
pieces as five standing cards in `altar_things`).

## 1. The Chamberlain of the Guest Wing

```
Paint the Chamberlain of the Guest Wing, full figure, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film),
on a 1024 x 1536 upright canvas with a TRANSPARENT background. Output art-source/eidolon-film/chamberlain.png.
An undead steward three hundred years at his post: a tall, gaunt skeletal figure in a chamberlain's long tabard of faded violet and
tarnished gold over a coat of RUSTED chain mail, a ring of heavy keys at his belt, a ledger as long as an arm open across one forearm, the
other bony hand holding a polishing cloth raised as if polishing something that is not there. A stiff, dignified, slightly absurd bearing,
chin up, a faint cold violet glow in his eye sockets. Front three-quarter view facing left, feet at the bottom of the canvas with a little
margin, the whole figure inside the canvas, lit by cold blue moonlight from the upper left and a small warm candle glow from the right.
Hand-painted dark gothic fantasy, gilded brass and gold trim, crisp clean silhouette, no ground, no shadow on the ground, no text, no logos,
no watermark, original work. Look at src/art/cine/foe-lichKing.webp for the painting style and src/art/cine/foe-skeleton.webp for the
undead's look.
```

## 2. Vaelkhar passing through the fog

```
Paint Vaelkhar the Dragon King seen from the side, moving, for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch
art/eidolon-film), on a 1536 x 1024 landscape canvas with a TRANSPARENT background. Output art-source/eidolon-film/vaelkhar-passing.png.
The same black dragon as the reference: black scales with violet light glowing through the cracks between them, great curved black horns,
a golden spiked crown, a halo of violet fire above his head, burning gold eyes. Here he is walking slowly from right to left in full side
profile, head turned a little towards the viewer, wings half-furled and raised over his back, long tail trailing out of the right edge,
huge and heavy. Lit only from behind by a deep violet glow, so he is mostly a dark shape with a violet rim along his back, horns and wing
edges, his eyes and crown catching gold. Hand-painted dark gothic fantasy, clean silhouette, no ground, no background, no sun, no text, no
logos, no watermark, original work. Look at src/art/eidolons/vaelkhar-figure.webp and src/art/eidolons/vaelkhar-card.webp and match them.
```

## 3. Vaelkhar's five pieces

```
Paint five objects as one sprite strip for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/eidolon-film), on a 2560 x 512
canvas with a TRANSPARENT background, five cells of 512 x 512 side by side, one object centred in each with a margin. Output
art-source/eidolon-film/vaelkhar-pieces.png.
1. The Black Scale: one dragon's scale as broad as a shield, a domed teardrop of glossy black horn with a ridge down it, violet light
   showing through fine cracks across it.
2. The Unanswered Letter: a folded letter of old cream paper sealed with a blob of violet wax, addressed in a very large, elegant hand.
3. The Crown-Tine: one long golden spike of a dragon's crown, gently curved like a horn, a banded collar at its root with a small violet gem.
4. The Violet Seal: a disc of violet sealing wax the size of a coaster, a dragon's crest pressed into it, cracked through the middle.
5. The Open Ledger: a page torn from an old ledger, its left edge ragged, rows of handwriting and one large final line.
Each seen from slightly above, lit by a cool violet light from the left and a warm candle light from the right. Hand-painted dark gothic
fantasy, gilded gold detail, clean edges, no text that can be read, no logos, no watermark, original work. Look at
src/art/eidolons/vaelkhar-figure.webp for his colours and src/art/gear/gear-128.webp for the game's painted objects.
