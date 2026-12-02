"""COMBAT-KING: write the ChatGPT prompts for the king on the field (docs/notes/combat-king-art-prompts.md): every ruler's eight sheets (an
idle in each of the four facings, a cast, a kneel, a revive and a party-wide rise), one fenced prompt per sheet, as CLAUDE.md asks.

Run: python3 tools/combat-king/prompts.py

The sheets' shape is the rig's (`src/kingRigRules.ts`): a strip of square frames, 224 px each (the ruler sheets' own cell), the king's feet at
the middle of each frame's foot, frames as `SHEET_FRAMES` says. They drop in by file name (`src/art/king-field/<ruler>-<sheet>.webp` or .png,
or `art-source/king-field/` until copied in): `build.mjs` serves what it finds and `render/kingField.ts` plays it in place of its stand-in.
"""
import re

src = open('src/rulerRules.ts').read()
RULERS = [m.groups() for m in re.finditer(r"\{ id: '(\w+)', name: '([^']+)', role: '([^']+)', female: (\w+), colour: '([^']+)', detail: '([^']+)' \}", src)]
FRAMES = {'idle-ne': 8, 'idle-nw': 8, 'idle-se': 8, 'idle-sw': 8, 'cast': 6, 'kneel': 6, 'revive': 6, 'rise': 6}
FACING = {
    'ne': 'turned three-quarters away from the viewer, looking up and to the right (north-east on the board), the back and the right shoulder towards us',
    'nw': 'turned three-quarters away from the viewer, looking up and to the left (north-west on the board), the back and the left shoulder towards us',
    'se': 'turned three-quarters towards the viewer, looking down and to the right (south-east), the face and chest seen',
    'sw': 'turned three-quarters towards the viewer, looking down and to the left (south-west), the face and chest seen',
}
WHAT = {
    'idle': 'standing at ease behind their army, leading from behind: a slow breath (the chest and shoulders rising over the first half, falling '
            'over the second), the cloak or mantle (or banner, staff ribbon, sash: whatever the ruler wears that hangs) stirring a little in a '
            'breeze, the weapon or sceptre held steady; a seamless loop, the last frame running back into the first',
    'cast': 'casting a spell at a foe ahead and to the right: frame 1 gathers (the free hand drawn back, a small glow in the ruler\'s colour '
            '{colour}), frame 2 raises it high, frame 3 releases (the arm thrust forward and up to the right, a burst of {colour} light leaving '
            'the hand), frames 4 to 6 settle back towards the idle pose, the light fading',
    'kneel': 'defeated: frame 1 staggers, frames 2 and 3 sink, frame 4 drops to one knee, frames 5 and 6 hold on one knee, the head bowed, '
             'one hand on the planted weapon or the ground, the cloak pooled behind; the last frame is held under the game\'s loss card',
    'revive': 'raising one fallen hero with a life: frame 1 plants the sword (or standard, staff) point-down before them, frames 2 and 3 raise the '
              'free hand open and high, frames 4 to 6 hold it there with a warm {colour} light glowing in the open palm (the game draws the '
              'thread of light from the hand to the hero); facing up and to the right',
    'rise': 'raising the whole fallen party at once: frame 1 plants the weapon, frames 2 and 3 raise both arms high and wide, palms open, frames '
            '4 to 6 hold them up with {colour} light in both hands and a soft glow round the ruler; facing up and to the right',
}

out = ['# COMBAT-KING: art prompts (the king on the field)', '',
       'The king\'s painted sheets for the fight (`docs/notes/combat-king.md`): for every ruler an idle in each of the board\'s four diagonal '
       'facings, a cast, a kneel (a lost wave) and a revive (one hero raised by a life; and the whole party at once). Each goes to '
       '`hpatter9/legends-of-the-fall` on the branch `art/combat-king`, under `art-source/king-field/`, named `<ruler>-<sheet>.png`. They drop in '
       'by that name: the build serves whatever it finds and the field\'s king plays it (`src/render/kingField.ts`); until then the ruler\'s own '
       'one-way sheet stands in (mirrored to face west, a breath on its idle, its cast frames, its hurt row\'s crouch for the kneel).', '',
       'Every sheet: **a single horizontal strip of square frames, 224 x 224 px each** (the ruler sheets\' cell), a fully **transparent '
       'background**, **the ruler\'s feet at the middle of each frame\'s bottom edge** (about 12 px up) and the ruler about 200 px tall, the '
       'same size and place in every frame and every sheet, so the frames line up. No text, no ground, no shadow (the game draws the dais). '
       'Style: the game\'s own painted pixel art, as in the ruler\'s sheet `src/art/rulers/<ruler>.png` (look at it first: same character, '
       'outfit, colours and finish; rows are idle, walk, strike, cast, hurt, dead, seated, command), dark gothic fantasy, rich colour, gilded '
       'trim, a clean silhouette, lit from the top left. Original work, no logo, no watermark.', '']
for rid, name, role, female, colour, detail in RULERS:
    pron = 'she' if female == 'true' else 'he'
    out += [f'## {name} (`{rid}`)', '', f'{role}. {detail} Reference: `src/art/rulers/{rid}.png`; the ruler\'s colour {colour}.', '']
    for sheet, n in FRAMES.items():
        kind = 'idle' if sheet.startswith('idle') else sheet
        facing = FACING[sheet[-2:]] if kind == 'idle' else FACING['ne']
        w = 224 * n
        text = WHAT[kind].format(colour=colour)
        out += ['```text',
                f'Repository hpatter9/legends-of-the-fall, branch art/combat-king. Save as art-source/king-field/{rid}-{sheet}.png.',
                f'A horizontal strip of {n} animation frames, each 224 x 224 px (the whole image {w} x 224), on a fully transparent background.',
                f'{name}, {role.lower()} ({detail.rstrip(".").lower()}), exactly as {pron} is drawn in src/art/rulers/{rid}.png, {facing}.',
                f'{text[0].upper() + text[1:]}.',
                'The feet at the middle of each frame\'s bottom edge, about 12 px up, the figure about 200 px tall and in the same place in every frame.',
                'The game\'s painted pixel-art style, matching that sheet: dark gothic fantasy, rich colour, gilded trim, a clean silhouette, lit from',
                'the top left. No ground, no shadow, no text, no logo, no watermark; original work.',
                '```', '']
open('docs/notes/combat-king-art-prompts.md', 'w').write('\n'.join(out))
print(len(RULERS), 'rulers,', len(RULERS) * len(FRAMES), 'prompts')
