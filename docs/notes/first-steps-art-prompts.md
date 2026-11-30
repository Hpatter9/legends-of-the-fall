# First steps: art prompts

The guided first run's coach marks (`docs/notes/first-steps.md`) point with a hand. The packs and `src/art/` have no pointing hand, so a
plain stand-in is drawn in CSS (`.coHand` in `src/firstSteps.css`: a brass arrow). One prompt replaces it. Repo `hpatter9/legends-of-the-fall`,
branch `art/first-steps`.

## FS1: the pointing hand

```text
Paint a single gauntleted pointing hand for Legends of the Last Keep, a dark-fantasy pixel-and-painterly phone game whose menus are slate and
parchment framed in worn brass. Output art-source/first-steps/coach-hand.png, 256 × 256, transparent background (true alpha, no backdrop, no
shadow on the ground). The hand is a knight's brass-and-steel gauntlet seen from the side, index finger extended and pointing straight down,
the fingertip touching the bottom centre of the canvas (that point is the hotspot), the other fingers curled, a little cuff of crimson cloth
at the wrist at the top of the canvas. Warm brass highlights (#f2dc9f), dark bronze shadows (#5a4320), a thin near-black outline (#1d160b)
so it reads over both a dim page and a bright battlefield. Clean silhouette, no text, no glow baked in (the game adds its own), no motion
blur. Same style as the game's painted buttons in src/art/ui/buttons/.
```

When it lands: cut it to `src/art/ui/coach-hand.webp` (96 × 96), set it as `.coHand`'s background in place of the CSS arrow (keep the size,
the hotspot at the bottom centre, and the `drag` turn), and credit it in `CREDITS.md`.
