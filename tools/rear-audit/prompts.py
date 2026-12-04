#!/usr/bin/env python3
"""REAR-ART 2: the prompts for the art the rears still need, written from the sheets as they stand (every number measured), into
docs/notes/rear-art-prompts.md:

- **The rear attack in-betweens.** The rear sheets whose attacks were drawn again (PR #803, REAR-ART) lost their drawn in-betweens: those
  were painted between the old keys. One prompt a strip: two cels, the left between keys 1 and 2, the right between keys 3 and 4, packed by
  `tools/attack-redraw/pack-hero-inbetweens.py` from `art-source/hero-attack-inbetweens/<name>.png` (`<set>-rear`, `<set>-rear-alternate`).
- **Three sets drawn again**, which still read three-quarter on the live film: the Arc Blade (both forms), the awakened Astral Sphinx and
  Astrax. Each prompt also asks for that sheet's in-between strips, as its keys change again.

    python3 tools/rear-audit/prompts.py
"""
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pack import SETS, layout, measure, place, sheet_path  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/notes/rear-art-prompts.md'
FOLDER = {v: k for k, v in SETS.items()}
NAMES = {
    'barbarian': 'the Barbarian', 'buccaneer': 'the Buccaneer', 'dhampir': 'the Dhampir', 'kunoichi': 'the Kunoichi', 'arc-blade': 'the Arc Blade',
    'astral-sphinx': 'the Astral Sphinx', 'knight': 'the Knight', 'mercenary': 'the Mercenary', 'lancer': 'the Lancer', 'rifle-bot': 'the Rifle Bot',
    'werewolf': 'the Werewolf', 'werewolf-the-red-look': "the Werewolf's red look", 'reaper': 'the Reaper', 'demon-swordsman': 'the Demon Swordsman',
    'vampire-lord': 'the Vampire Lord', 'dread-pirate': 'the Dread Pirate', 'time-witch': 'the Time Witch', 'astrax': 'Astrax', 'archer': 'the Archer',
}
# (the in-between strips the rears lost, by sheet and row)
LOST = {
    'awakened_arcBlade_back': ['attack', 'attack2'], 'awakened_barbarian_back': ['attack', 'attack2'], 'awakened_buccaneer_back': ['attack', 'attack2'],
    'awakened_demonSwordsman_back': ['attack', 'attack2'], 'awakened_dreadPirate_back': ['attack', 'attack2'], 'awakened_knight_back': ['attack', 'attack2'],
    'awakened_kunoichi_back': ['attack', 'attack2'], 'awakened_lancer_back': ['attack', 'attack2'], 'awakened_mercenary_back': ['attack', 'attack2'],
    'awakened_timeWitch_back': ['attack', 'attack2'], 'awakened_werewolf_back': ['attack', 'attack2'], 'hero_res_arc_blade_back': ['attack', 'attack2'],
    'hero_res_astral_sphinx_back': ['attack', 'attack2'], 'hero_res_barbarian_back': ['attack'], 'hero_res_demon_swordsman_back': ['attack', 'attack2'],
    'hero_res_dhampir_back': ['attack', 'attack2'], 'hero_res_dread_pirate_back': ['attack', 'attack2'], 'hero_res_kunoichi_back': ['attack', 'attack2'],
    'hero_res_reaper_back': ['attack', 'attack2'], 'hero_res_rifle_bot_back': ['attack', 'attack2'], 'hero_res_vampire_lord_back': ['attack', 'attack2'],
    'hero_res_werewolf_awakened_back': ['attack', 'attack2'], 'hero_res_werewolf_back': ['attack'], 'hero_samurai_archer_back': ['attack', 'attack2'],
    'hero_soldier_back': ['attack', 'attack2'], 'mythic_astrax_back': ['attack', 'attack2'],
}
# (the sets drawn again; their strips are asked for with them)
REDRAWN = {'hero_res_arc_blade_back', 'awakened_arcBlade_back', 'awakened_astralSphinx_back', 'mythic_astrax_back'}
STYLE = ('Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. Fully transparent background. No guides, '
         'floor shadows, text or effects beyond the hero\'s own. Original work.')


def rel(path):
    return str(path.relative_to(ROOT))


def who(sheet):
    folder = FOLDER[sheet]
    base = folder.removesuffix('-base').removesuffix('-awakened')
    name = NAMES.get(base, base.replace('-', ' '))
    return name, folder.endswith('-awakened') or sheet.startswith('awakened_')


def key(sheet, action, n):
    lay = layout(sheet)
    x, y = place(lay, action, n)
    return measure(Image.open(sheet_path(sheet)).convert('RGBA').crop((x, y, x + lay['w'], y + lay['h'])))


def body(sheet):
    """The body's height in the idle and walk (the audit's measure), lowest and highest, and the baseline."""
    lay = layout(sheet)
    ms = [key(sheet, a, n) for a in ('idle', 'walk') for n in range(1, lay['counts'][a] + 1)]
    ms = [m for m in ms if m]
    return min(m['height'] for m in ms), max(m['height'] for m in ms), max(m['base'] for m in ms)


def strip_name(sheet, action):
    return f"{FOLDER[sheet]}-rear{'-alternate' if action == 'attack2' else ''}"


def strip_prompt(sheet, action):
    lay = layout(sheet)
    w, h = lay['w'], lay['h']
    name, awake = who(sheet)
    form = (f"the awakened {name.removeprefix('the ')}" if awake else name)
    k = [key(sheet, action, n) for n in (1, 2, 3, 4)]
    left = round((k[0]['height'] + k[1]['height']) / 2)
    right = round((k[2]['height'] + k[3]['height']) / 2)
    base = max(m['base'] for m in k)
    row = {'attack': 'attack', 'attack2': 'alternate attack (attack2)'}[action]
    front = sheet.removesuffix('_back')
    suffix = '_attack2' if action == 'attack2' else ''
    front_strip = ROOT / 'src/art/attack-inbetweens' / f'{front}{suffix}.png'
    ref_front = (f" {rel(front_strip)} is the FRONT's two in-betweens for the same row: the motion each makes, to be seen here from behind."
                 if front_strip.exists() else '')
    return (f"Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Save to art-source/hero-attack-inbetweens/{strip_name(sheet, action)}.png: "
            f"one row of two cels, each {w} × {h} transparent RGBA, side by side ({2 * w} × {h} in all). These are {form}'s {row} in-betweens, seen "
            f"from BEHIND exactly as in the {action} row of {rel(sheet_path(sheet))}. REFERENCES (attach them): {rel(sheet_path(sheet))}: its {action} "
            f"row, keys 1 to 4, gives the facing, the build, the scale and the place in the cel to match.{ref_front} The left cel falls between keys "
            f"1 and 2; the right cel falls between keys 3 and 4. FACING: walking away up the board, in the rear-right three-quarter view, exactly as "
            f"the keys: the back of the head, the back and shoulders; no face. SCALE AND BASELINE: the feet stand on pixel row {base} of the cel "
            f"(the top row is 0), as in the keys. The body (crown to soles, a weapon's tip not counted) is about {left} px tall in the left cel "
            f"(between the keys' {k[0]['height']} and {k[1]['height']}) and about {right} px in the right (between {k[2]['height']} and "
            f"{k[3]['height']}): the same size as the keys, never smaller. The body sits where the keys put it, with no shift left or right beyond "
            f"the motion. One opaque pose per cel. {STYLE}")


def redraw_prompt(sheet, facing):
    lay = layout(sheet)
    w, h = lay['w'], lay['h']
    name, awake = who(sheet)
    lo, hi, base = body(sheet)
    front = sheet.removesuffix('_back')
    folder = FOLDER[sheet]
    return (f"Repo Hpatter9/legends-of-the-fall, branch art/rear-art-2. Redraw the rear view of {('the awakened ' + name.removeprefix('the ')) if awake else name} "
            f"so it reads as walking away up the board, seen from behind. {facing} Save under art-source/rear-views/{folder}/<action>-<frame>.png, "
            f"named idle-1 to idle-4, walk-1 to walk-8, attack-1 to attack-4, hurt-1 to hurt-4, dead-1 to dead-4 and attack2-1 to attack2-4 "
            f"(28 PNGs), each {w} × {h} transparent RGBA, one native cel; these take the place of the cels now in that folder. REFERENCES (attach "
            f"them): {rel(sheet_path(front))} (the front sheet in the same order: the build, colours, weapon and each cel's pose and "
            f"timing) and {rel(sheet_path(sheet))} (the current rear: each cel's pose, timing, size and place in the cel; its facing is what to fix). "
            f"SCALE AND BASELINE (keep exactly): the feet stand on pixel row {base} of the cel (the top row is 0) in every standing cel; the body "
            f"is {lo} to {hi} px tall from crown to soles in the idle and walk (a weapon's or a wing's tip not counted), the same as the current rear "
            f"sheet's cels and the front's. The last set came back about a fifth smaller than asked and had to be scaled up: draw it at this "
            f"size. The hurt and dead rows keep the same ground line. FACING: in the rear-right three-quarter view the board's camera sees a hero "
            f"walking away: the back of the head, the back and shoulders, the backs of the arms and legs, the stride going into the distance up "
            f"the board. No face, no eyes, no visor or muzzle, no chest. POSES: each cel is the front sheet's cel of the same name, turned round; "
            f"idle 1 to 4 a slow breathing loop, walk 1 to 8 one stride loop. {STYLE}")


REDRAWS = [
    ('Arc Blade', 'hero_res_arc_blade_back',
     'Today his back and cape face away, but his helmet is turned to the right with its glowing visor at its edge, so he still reads three-quarter. Turn the helmet AWAY with the body: we see the back of the helmet and its crest, never the visor or its glow.'),
    ('Arc Blade (awakened)', 'awakened_arcBlade_back',
     'Today his back and cape face away, but his helmet is turned to the right with its glowing visor at its edge, so he still reads three-quarter. Turn the helmet AWAY with the body: we see the back of the helmet and its crest, never the visor or its glow.'),
    ('Astral Sphinx (awakened)', 'awakened_astralSphinx_back',
     'Today her body faces away, but her head is turned to the right, nearly side-on, her face showing. Turn the head AWAY with the body, up the board: we see the back of her head and crown and the backs of her wings, never her face.'),
    ('Astrax', 'mythic_astrax_back',
     'Today his head is turned away, but his long body still runs across the picture to the right. Turn the WHOLE beast to run up and away: the body foreshortened into the distance, the haunches and tail nearest us, the back and the neck leading up the board, the head and antler crown seen from behind at the far end; never side-on.'),
]


def main():
    out = ['# Rear art 2: the rear attack in-betweens and three sets drawn again (REAR-ART 2)', '',
           'REAR-ART ([rear-art.md](rear-art.md)) wired in the rears of PR #803. Two things are left, both written from the sheets as they now '
           'stand (`python3 tools/rear-audit/prompts.py` measures every number):', '',
           '- **The rear attack in-betweens.** The rear sheets whose attacks were drawn again lost their drawn in-betweens, which were painted '
           'between the old keys; their rear attacks play their four keys. One prompt a strip below.',
           '- **Three sets drawn again**, which still read three-quarter rather than from behind on the live film '
           '(`docs/samples/rear-audit/rear-art-sheet-*.jpg`): the Arc Blade (both forms), the awakened Astral Sphinx and Astrax. Each set\'s '
           'prompt comes with its in-between strips, as its keys change again.', '',
           'Every number is in pixels of the native cel. **Keep the sizes:** most of PR #803 came back about a fifth smaller than asked and had '
           'to be scaled up (`tools/rear-audit/pack.py`). Once a request lands, a builder packs it (`tools/rear-audit/pack.py`, '
           '`tools/attack-redraw/pack-hero-inbetweens.py` with the strip\'s row added to `art-source/hero-attack-inbetweens/sources.json`, then '
           '`register-inbetweens.py`).', '']
    out += ['## Three sets drawn again', '']
    for title, sheet, facing in REDRAWS:
        out += [f'### {title}', '', f'Its rear sheet (`{rel(sheet_path(sheet))}`). Its 28 cels{", then its in-between strips" if sheet in LOST else ""}.', '', '```text', redraw_prompt(sheet, facing), '```', '']
        for action in LOST.get(sheet, []):
            out += [f'{title}: the {action} row\'s in-betweens, drawn between the NEW keys once they land (the numbers below are the current '
                    'keys\'; keep the new keys\' size and place).', '', '```text', strip_prompt(sheet, action), '```', '']
    out += ['## The rear attack in-betweens', '']
    def title_of(sheet):
        name, awake = who(sheet)
        words = name.removeprefix('the ').split(' ')
        plain = ' '.join(w if w in ('red', 'look') else w[0].upper() + w[1:] for w in words)
        return f"{plain}{' (awakened)' if awake else ''}"

    for sheet in sorted((s for s in LOST if s not in REDRAWN), key=lambda s: (title_of(s).removesuffix(' (awakened)'), who(s)[1])):
        actions = LOST[sheet]
        title = title_of(sheet)
        out += [f'### {title}', '']
        for action in actions:
            out += [f'The {action} row (`{strip_name(sheet, action)}.png`):', '', '```text', strip_prompt(sheet, action), '```', '']
    OUT.write_text('\n'.join(out))
    print(OUT, sum(1 for line in out if line == '```text'), 'prompts')


if __name__ == '__main__':
    main()
