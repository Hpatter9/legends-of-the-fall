# FOE-HIRES (docs/notes/foe-hires.md): writes the ChatGPT prompts for the foe sheets to be painted again at twice the pixel density
# (docs/notes/foe-hires-art-prompts.md) and the same prompts as the block for docs/art-needed.md's "The prompts (copy these)"
# (printed, between markers, for pasting). Each sheet's grid, rows, baseline and body height are read from the sheet itself, so the
# repaint lines up cel for cel and the builder only halves the foe's scale.
#   python3 tools/foe-hires/prompts.py [--block]
import json, sys
import numpy as np
from PIL import Image
from collections import OrderedDict

L = json.load(open('src/art/units/sheets.json'))
# The groups, most seen first: (title, branch, priority, why, [(sheet, who, painted reference or None)])
GROUPS = [
    ('Army foes', 'art/foe-hires-army', 1, 'the common foes of the first armies, in nearly every wave: they stand at two to three device pixels a sheet pixel in a fight, so they read blocky', [
        ('hk_orc_grunt', 'Orc Grunt (the orcs)', 'src/art/cine/foe-orcGrunt.webp'),
        ('hk_orc_archer', 'Orc Archer (the orcs)', None),
        ('hk_orc_brute', 'Orc Brute and Clan Brute (the orcs, the ogres)', None),
        ('skeleton_warrior', 'Skeleton (the undead)', 'src/art/cine/foe-skeleton.webp'),
        ('skeleton_archer', 'Bone Archer and Bone Volley (the undead)', None),
        ('skeleton_spearman', 'Skeleton Spearman (the undead)', None),
        ('werewolf_black', 'Black Werewolf (the beasts)', None),
        ('werewolf_red', 'Red Werewolf (the beasts)', None),
        ('werewolf_white', 'White Werewolf (the beasts)', 'src/art/cine/foe-wolfWhite.webp'),
        ('satyr_1', 'Grove Satyr (the wildwood)', 'src/art/cine/foe-groveSatyr1.webp'),
        ('satyr_2', 'Grove Satyr, the second (the wildwood)', None),
        ('satyr_3', 'Grove Satyr, the third (the wildwood)', None),
        ('hk_imp', 'Imp (the infernal army)', 'src/art/cine/foe-hellImp.webp'),
    ]),
    ('Bosses', 'art/foe-hires-bosses', 1, 'the armies\' bosses, drawn half as large again as a foe: the smallest sheets stand at three to four device pixels a sheet pixel', [
        ('alpha_werewolf', 'Alpha Werewolf (the beasts\' boss)', 'src/art/cine/foe-alphaWolf.webp'),
        ('gorgon_queen', 'Gorgon Queen (a boss)', 'src/art/cine/foe-gorgonQueen.webp'),
        ('nine_tails', 'Nine-Tails (the yokai\'s boss)', 'src/art/cine/foe-nineTails.webp'),
        ('minotaur_champion', 'Minotaur Champion (the labyrinth\'s boss)', 'src/art/cine/foe-minotaurChampion.webp'),
        ('bone_captain', 'Bone Captain (the undead\'s boss)', 'src/art/cine/foe-boneCaptain.webp'),
        ('orc_chieftain', 'Orc Chieftain (the orcs\' first boss)', 'src/art/cine/foe-orcChieftain.webp'),
        ('hk_orc_warlord', 'Orc Warlord (the orcs\' last boss; a Calamity herald)', 'src/art/cine/foe-orcWarlord.webp'),
        ('devil_leader', 'Devil Leader (the infernal army\'s boss; a Calamity herald)', 'src/art/cine/foe-devilLeader.webp'),
        ('boar_king', 'Boar King (a boss; a Calamity herald)', 'src/art/cine/foe-boarKing.webp'),
    ]),
    ('Golems and Vaelkhar', 'art/foe-hires-golems', 2, 'sheets drawn soft (little detail for their size): the golems army and Vaelkhar\'s trial', [
        ('golem_stone', 'Stone Golem (the golems)', 'src/art/cine/foe-stoneGolem.webp'),
        ('golem_magma', 'Magma Golem (the golems)', None),
        ('golem_iron', 'Iron Golem (the golems; the Calamity\'s Warden)', None),
        ('eidolon_vaelkhar', 'Vaelkhar, the Shadow King (his trial)', None),
    ]),
]


def measure(sheet):
    l = L[sheet]
    im = np.asarray(Image.open(f'src/art/units/{sheet}.png').convert('RGBA'))
    H, W = im.shape[:2]
    cols = W // l['w']
    idle = l['rows'].index('idle')
    cel = im[idle * l['h']:(idle + 1) * l['h'], :l['w'], 3] > 0
    ys = np.where(cel.any(1))[0]
    return dict(w=l['w'], h=l['h'], cols=cols, rows=l['rows'], W=W, H=H, base=int(ys[-1]), body=int(ys[-1] - ys[0] + 1))


def prompt(sheet, who, ref, branch):
    m = measure(sheet)
    rows = ', '.join(f'row {i + 1} {r}' for i, r in enumerate(m['rows']))
    look = f' and its painting, {ref} (the face, the colours, the armour and the weapon in full detail: keep to it)' if ref else ''
    return (
        f"Repo hpatter9/legends-of-the-fall, branch {branch}. Repaint the foe sprite sheet of the {who} at twice its pixel density, so it "
        f"reads sharp on a phone. Save it as art-source/foe-hires/{sheet}.png: one RGBA PNG, exactly {m['W'] * 2} x {m['H'] * 2} px, a fully "
        f"transparent background. THE GRID, cel for cel as the sheet now: {len(m['rows'])} rows of {m['cols']} cels, each cel "
        f"{m['w'] * 2} x {m['h'] * 2} px (twice the {m['w']} x {m['h']} now), touching, with no gutter: {rows}; a cel that is empty now stays empty. Each cel is the same cel "
        f"of the sheet now, the same pose, timing, facing (to the right) and place in its cel, drawn twice as large and with twice the "
        f"detail. SCALE AND BASELINE: in the idle cels the feet stand on pixel row {m['base'] * 2 + 1} of the cel (the top row is 0) and "
        f"the body is about {m['body'] * 2} px from its top to its feet, twice the sheet's; keep the ground line in every row. "
        f"REFERENCES: the sheet now, src/art/units/{sheet}.png (every cel's pose, the build and the colours){look}. Do not invent a new "
        f"face, expression, weapon or colour. STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard "
        f"pixel edges with no anti-aliased haze, bold dark outlines, rich colour, gilded trim where the sheet has it, a clean silhouette "
        f"on the clear background. Faces, eyes, teeth and hands drawn as real detail, not blocks. No guides, floor shadows, glows, text, "
        f"logos or watermark. Original work."
    )


def main():
    out = ['# FOE-HIRES: prompts for the foe sheets painted again at twice the pixel density', '',
           'The foes read soft or blocky on a phone (docs/notes/foe-hires.md): in a fight the camera stands at about 2.1, so a foe\'s '
           'sheet pixel is two to three device pixels across (a boss\'s three to four), and the smallest sheets (the werewolves, the '
           'skeletons, the satyrs) show their pixels as blocks. Real-ESRGAN was tried on three (docs/samples/foe-hires/esrgan-*.png) and '
           'redrew the faces (the orc archer\'s face became a blank, the skeleton\'s skull lost its eyes), so it is not wired. Each sheet '
           'below is to be painted again at twice the density, on the same grid at twice the size: the builder then halves the scale the '
           'sheet is drawn at, so it stands exactly as large as now and its reach and hit box do not move.', '',
           'Each prompt stands alone: paste everything inside its fence into ChatGPT with the references it names attached. The groups '
           'are in the order to paint them: the foes seen most first. This file is written by `tools/foe-hires/prompts.py`; the same '
           'prompts are in `docs/art-needed.md`.', '']
    block = []
    for title, branch, prio, why, sheets in GROUPS:
        out += [f'## {title} (`{branch}`)', '', f'{why[0].upper()}{why[1:]}.', '']
        block += [f'### Foe sheets sharpened: {title.lower()} (`{branch}`)', '',
                  f'FOE-HIRES (`docs/notes/foe-hires-art-prompts.md`): {why}. Each sheet is painted again at twice the pixel density on the same grid; until it lands, the foe keeps its sheet.', '']
        for sheet, who, ref in sheets:
            m = measure(sheet)
            p = prompt(sheet, who, ref, branch)
            out += [f'### {who}', '', f'`src/art/units/{sheet}.png`, {m["W"]} x {m["H"]} now, cels {m["w"]} x {m["h"]}.', '', '```text', p, '```', '']
            block += [f'#### {who}', '', '```text', p, '```', '']
    open('docs/notes/foe-hires-art-prompts.md', 'w').write('\n'.join(out))
    if '--block' in sys.argv:
        print('\n'.join(block))
    print(sum(len(g[4]) for g in GROUPS), 'prompts written', file=sys.stderr)


main()
