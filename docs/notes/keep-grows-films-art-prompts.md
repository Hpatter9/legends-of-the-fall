# KEEP-GROWS-FILMS: the art prompts

The keep's five films ([keep-grows-films.md](keep-grows-films.md)) are shot in Blender on the Castle map's own 3D castle (the same kit that
renders the map), so the castle, the keep, the town and the land need no painting. One thing does: **the far horizon**. The films' low
sweeping shots look out past the castle to the sky and the far land, and the game has no painting of that made for a camera that turns
right round. The stand-in is the top seventh of the highlands vista (`src/art/vista/highlands.webp`: its sunset clouds and far mountains),
mirrored four times round a ring at the edge of the set, with the land between hazed into it.

| File (under `art-source/keep-grows-films/`) | Canvas | Replaces | Used in |
| --- | --- | --- | --- |
| `horizon-day.png` | 4096 x 1024 | the highlands vista's top, mirrored | every film's first two shots and the start of the third |

Once delivered, cut nothing: copy it (as WebP) to `src/art/keep-grows-films/horizon-day.webp` and render again; `look.py`'s `horizon` takes
it in the vista's place, once round the ring with its two ends meeting.

## 1. The horizon round the castle, at golden hour

```
Paint a seamless panoramic horizon for Legends of the Last Keep (hpatter9/legends-of-the-fall, branch art/keep-grows-films): one wide image of
EXACTLY 4096 x 1024, opaque (no transparency), saved as art-source/keep-grows-films/horizon-day.png. It is wrapped round a full circle
behind a 3D castle, so the LEFT AND RIGHT EDGES MUST MEET SEAMLESSLY (the same sky and the same land at both edges, no sun or landmark cut
by them).
What it shows: a late afternoon at golden hour seen from a castle on open land. The bottom quarter: far countryside fading into a soft
warm mist, rolling fields and dark woods, a river's glint in one place, low blue hills further off; the land flat and far away, seen from a
little above, its very bottom edge a pale warm haze (the 3D land meets it there). The top three quarters: a high sky of soft golden and
rose clouds lit from a low sun, clear blue-violet showing between them higher up, the sun itself low behind thin cloud on one side, its
glow spreading along the horizon. No castle, no town, no buildings, no figures, no birds near the viewer.
Style: the game's painted fantasy, hand-painted, soft and luminous, rich warm colour, matching the land paintings' palette and brushwork;
no text, no logos, no watermark, original work. Look at src/art/vista/highlands.webp and src/art/vista/plains.webp (their skies and far
land) and docs/samples/keep-grows-films/keep-grows-3-sheet.jpg (the castle it will stand behind).
```
