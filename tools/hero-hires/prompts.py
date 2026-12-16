# HERO-HIRES: writes docs/notes/hero-hires-art-prompts.md, one ChatGPT prompt for each awakened picture that is a 4x blow-up of a small
# pixel figure (`blocky.py`). Reads the heroes' names from `names.ts` on its standard input:
#   npx esbuild tools/hero-hires/names.ts --bundle --platform=node --loader:.png=empty --loader:.webp=empty | node | python3 tools/hero-hires/prompts.py
import glob
import json
import sys

import numpy as np
from PIL import Image

names = json.load(sys.stdin)
# (the style reference: two of the twenty newer heroes' awakened pictures, painted at 1192 x 1120 and halved, which the 45 are to match)
STYLE = 'src/art/heroes/awakened-bellWarden.webp and src/art/heroes/awakened-inquisitor.webp'


def blocky(im):
    W, H = im.size
    if W % 4 or H % 4:
        return False
    back = im.resize((W // 4, H // 4), Image.NEAREST).resize((W, H), Image.NEAREST)
    return float(np.abs(np.asarray(back).astype(int) - np.asarray(im).astype(int))[..., :3].mean()) < 2


heroes = []
for f in sorted(glob.glob('src/art/heroes/awakened-*.webp')):
    kind = f.split('awakened-')[1][:-5]
    im = Image.open(f).convert('RGBA')
    if blocky(im):
        heroes.append((kind, im.size))

out = []
out.append('''# HERO-HIRES: prompts for the 45 awakened pictures

The owner asked for more pixels in the hero art (docs/notes/hero-hires.md). 45 of the 70 awakened pictures
(`src/art/heroes/awakened-<id>.webp`) are exact 4x nearest blow-ups of a small pixel figure (about 149 x 140 for the Knight). An AI
upscale of those figures was tried and rejected: Real-ESRGAN's anime models, run from the figures, smoothed the gear well but
redrew the faces (the Knight's eyes, the Samurai's nose and mouth: `docs/samples/hero-hires/awakened-upscale-trial.webp`, each row
the picture now, the anime x4plus model, the animevideo v3 model). A face of about 30 pixels does not hold enough to upscale. So
each is to be repainted at twice the game's size in the look of the twenty newer heroes' awakened pictures, which were made the same
way (Prompt 5 of [twenty-heroes-art-prompts.md](twenty-heroes-art-prompts.md)).

Each prompt stands alone: paste everything inside its fence into a new Codex conversation. Each adds one PNG under
`art-source/hero-hires/awakened/` on its own branch, `art/hero-hires-<id>`, and opens one pull request. The builder then halves each to
the game's size, writes it over `src/art/heroes/awakened-<id>.webp` and checks the face box (`src/heroFaceRules.ts`): the canvas
and the framing are the old picture's, so the face boxes should hold.

The references named in each prompt are on main: the hero's own picture now (the pose, the gear and the colours to keep), its plain
painted portrait (the face to keep: `src/art/heroes/<id>-portrait.webp`) and two of the twenty newer pictures (the look to reach).
This list is written by `tools/hero-hires/prompts.py`.

| # | Hero | id | Canvas |
| --- | --- | --- | --- |
''')
for i, (kind, (w, h)) in enumerate(heroes, 1):
    out.append(f'| {i} | {names[kind]["title"]} ({names[kind]["cls"]}) | `{kind}` | {w * 2} x {h * 2} |\n')
for i, (kind, (w, h)) in enumerate(heroes, 1):
    n = names[kind]
    out.append(f'''
## {i}. {n["title"]} (`{kind}`)

```text
You are repainting one character picture for Legends of the Last Keep, a fantasy auto-battler played as a phone web app
(repository hpatter9/legends-of-the-fall). The picture is the awakened form of {n["title"]}, the {n["cls"]}: {n["role"].rstrip(".")}.

Rules for this task:
- Branch from main as art/hero-hires-{kind}. Add one PNG, art-source/hero-hires/awakened/{kind}.png. Change no other file.
- Open one pull request into main titled "Hero hires: awakened {kind}". In its body name the file.
- No text, logos, frames, watermarks or signatures. Original work only.
- Format: RGBA PNG, exactly {w * 2} x {h * 2} px (it is halved to the game's {w} x {h}), fully transparent background, no ground and
  no shadow box.
- The picture to repaint: src/art/heroes/awakened-{kind}.webp ({w} x {h}). It is a small pixel figure blown up four times, so it
  is blocky. Keep everything it shows: the same pose, the same framing and size on the canvas (the figure at the same place, scaled up
  exactly twice), the same armour, weapon, colours and trim. Only the detail is new: paint it as if it had been drawn at the full size.
- The face: keep the hero's own face, skin tone, hair and eye colour, as in its plain painted portrait,
  src/art/heroes/{kind}-portrait.webp. Do not invent a new face or a new expression.
- Style: match the twenty newer awakened pictures exactly, for example {STYLE}: crisp, high-detail, chibi-proportioned
  pixel-painted figures (large head, compact body), bold dark outlines, rich gold trim, saturated colour, a solid figure with a clean
  edge on the clear background (no soft glow fading into it).
```
''')
open('docs/notes/hero-hires-art-prompts.md', 'w').write(''.join(out))
print(len(heroes), 'prompts')
