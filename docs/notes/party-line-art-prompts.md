# Party line: art prompts

The War Council's line (`docs/notes/party-line.md`) stands behind the king's banner on the bar over March to battle. The packs have no
banner made for it, so it borrows the castle's small banner (`src/art/castle/banner.png`, a still crimson cloth on an iron pole) as a
stand-in. One prompt replaces it with a banner that moves with the line. Repo `hpatter9/legends-of-the-fall`, branch `art/party-line`.

## PL1: the king's banner on the bar

Landed (PR #734) and wired in: `src/art/party/kings-banner.png`, drawn by `partyLine.ts` (`docs/notes/party-line.md`).

```text
Draw the king's battle standard for Legends of the Last Keep, a dark gothic fantasy phone game whose fighters are pixel-art sprites.
Repo hpatter9/legends-of-the-fall, branch art/party-line. Output art-source/party-line/kings-banner.png, a strip of 6 frames side by side,
each frame 32 × 96 pixels (the whole canvas 192 × 96), transparent background (true alpha, no backdrop, no ground shadow). Pixel art at
1 pixel = 1 pixel, no anti-aliasing blur, no scaling. Each frame: a tall iron pole with a gilded finial at the top, standing on a small
stone foot whose base touches the bottom edge of the frame at its centre; from a crossbar near the top hangs a swallow-tailed crimson
banner (deep crimson #7a1424 with darker folds #3e0a14) trimmed in worn gold (#d8b25a, shadow #6b4e1c), a simple gold crown sigil on it,
no letters. The six frames are one loop of the cloth stirring in a light wind, blowing to the right (the way the heroes face): the pole
never moves, only the cloth and its tails ripple. Thin near-black outline (#140d0a) so it reads over a dark, blurred battlefield. Clean
silhouette, no text, no logo, no watermark, original work. Match the pixel scale and shading of the hero sprites in src/art/units/
(look at knight_1.png and samurai_archer.png) and the existing stand-in src/art/castle/banner.png.
```

When it lands: copy it to `src/art/party/kings-banner.png`, draw its frames in `partyLine.ts` in place of the castle banner (about
7 frames a second, the pole's foot on the bar at `LINE.BANNER_X`; still on its first frame with reduced motion), and credit it in
`CREDITS.md` and `src/data/credits.ts`.
