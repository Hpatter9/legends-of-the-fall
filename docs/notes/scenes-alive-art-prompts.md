# SCENES-ALIVE: art prompts

The painted films show Duchess, the keep's goat, in about sixty films: the opening, the first loss, every awakening, every army's first
clear, her joining and the Daily's boss. Her only painting is a 128 x 128 face (`src/art/quests/duchess-face.png`), which the panel
draws at full height, so she looks blurred beside every other painted figure. She needs a painted figure at the size of the others
(1024 x 1536, like `src/art/cine/ruler-*.webp`). It is also the picture her generated idle loop will be made from
(`tools/scenes-alive/gen.py duchess`). Until it lands, the face stands in, breathing and swaying in code.

Once merged: convert `art-source/scenes-alive/duchess-figure.png` to `src/art/cine/duchess-figure.webp` and name it in
`render/paintedArt.ts` for `figArt('duchess')`. Keep the face for the words box, or frame the new figure on its head there. Credit it
in `CREDITS.md`.

| File | Size | For |
| --- | --- | --- |
| `art-source/scenes-alive/duchess-figure.png` | 1024 x 1536, transparent | Duchess's painted figure in the painted films |

```
Legends of the Last Keep, hpatter9/legends-of-the-fall, branch art/scenes-alive. Deliver art-source/scenes-alive/duchess-figure.png at
1024 x 1536 pixels, upright, on a fully TRANSPARENT background.
A high-end original hand-painted fantasy illustration of Duchess, the keep's beloved small white goat: a young nanny goat with a soft,
fluffy cream-white coat, short curved tan horns, pink-lined ears, warm amber eyes with a clever, slightly smug look, a small white
beard, and a gilded gold collar with a gold bow and a round gold medallion. She stands proudly on all four hooves, three-quarter view
facing left, head up as if she owns the castle, her whole body in frame from horns to hooves, filling about 70% of the canvas height and
standing on the lower edge's ground line with a little clear space below the hooves. Soft warm rim light from the upper left, gentle
shadow under her. Painterly, detailed fur, rich colour, clean silhouette with no stray background, no ground, no scenery, no border, no
text, no logo, no watermark. The game's style: dark gothic fantasy, hand-painted, gilded brass and gold trim. Look at
src/art/quests/duchess-face.png (her face, collar and bow: keep her design exactly), art-source/crown-terrace/duchess.png (her body and
proportions) and src/art/cine/ruler-rose_duchess.webp (the painted figures she stands beside, for the painting style and finish).
```
