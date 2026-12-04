#!/usr/bin/env python3
"""CALM-IDLES: the prompts for calm standing idles, painted, for the heroes the audit calmed in code (`tools/calm-idles/audit.py`,
`tools/calm-idles/record.json`): breathing, one blink and at most a small turn of the head, the weapon in the same hand in every frame.
Written from the sheets as they stand (each cel size, baseline and body height measured), into docs/notes/calm-idles-art-prompts.md, the
two the owner named (Kian and Itzel) first.

    python3 tools/calm-idles/prompts.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
# (rear-audit has an audit.py of its own: ours must come first)
sys.path.insert(0, str(ROOT / 'tools/rear-audit'))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from audit import frames, layout, path_of  # noqa: E402
from pack import measure  # noqa: E402

OUT = ROOT / 'docs/notes/calm-idles-art-prompts.md'
RECORD = json.loads((ROOT / 'tools/calm-idles/record.json').read_text())
UNITS_TS = (ROOT / 'src/sim/units.ts').read_text()
NAMES_TS = (ROOT / 'src/sim/heroNames.ts').read_text()
FORMS = json.loads((ROOT / 'src/art/awakened/manifest.json').read_text())['forms']
BY_SHEET = {sheet: (kind, name) for kind, name, sheet in re.findall(r"^\s+(\w+): \{ id: '\w+', name: '([^']+)', side: 'hero', sheet: '(\w+)'", UNITS_TS, re.M)}
PERSONAL = dict(re.findall(r"^\s+(\w+): \{ name: '([^']+)'", NAMES_TS, re.M))
OTHER = {'hero_res_treant': ('druid', "the Druid's treant form"), 'hero_res_treant2': ('druid', "the Druid's second treant form"),
         'hero_res_treant3': ('druid', "the Druid's third treant form"), 'hero_res_werewolf_brute': ('werewolf', "the Werewolf's brute look"),
         'hero_res_werewolf_awakened': ('werewolf', "the Werewolf's red look")}
FIRST = ('mercenary', 'beastmaster')
STYLE = ('Dark gothic fantasy painted pixel art matching the production sprites, crisp edges. One fully isolated sprite per PNG on a fully '
         'transparent background. No guides, floor shadows, text or effects beyond the hero\'s own. Original work.')


def who(sheet):
    """The hero kind, and how to name this sheet's figure: its personal name, the hero, the form and the view."""
    base = sheet.removesuffix('_back')
    back = sheet.endswith('_back')
    awake = False
    if base in OTHER:
        kind, title = OTHER[base]
    else:
        plain = next((p for p, a in FORMS.items() if a == base), None)
        awake = plain is not None
        kind, hero = BY_SHEET.get(plain or base, (base, base))
        personal = PERSONAL.get(kind)
        title = f"{personal}, the {'awakened ' if awake else ''}{hero}" if personal else f"the {'awakened ' if awake else ''}{hero}"
    return kind, title, back


def prompt(sheet):
    lay = layout(sheet)
    w, h = lay['w'], lay['h']
    m = measure(frames(sheet)[0])
    kind, title, back = who(sheet)
    rel = path_of(sheet).relative_to(ROOT)
    view = ('seen from BEHIND, walking-away view, exactly as frame 1 of the reference faces: the back of the head and shoulders, no face'
            if back else 'facing as frame 1 of the reference: the same three-quarter front view')
    blink = ('No blink (no face shows); the head may turn a very little, a degree or two, and back.' if back else
             'One slow blink in frame 3 (the eyes closed or half closed in that frame only); the head may turn a very little, a degree or '
             'two, and back.')
    return (f"Repo Hpatter9/legends-of-the-fall, branch art/calm-idles. Draw a calm standing idle for {title} ({sheet}). Save "
            f"art-source/calm-idles/{sheet}/idle-1.png to idle-4.png: four PNGs, each {w} × {h} transparent RGBA, one native cel. REFERENCE "
            f"(attach it): {rel}: its idle row's FIRST frame is the pose to keep: the stance, the build, the colours and, above all, which "
            f"hand holds the weapon and where. The other idle frames of that row are restless (the weapon vanishes or changes hands, the pose "
            f"swings): do not copy them. The hero simply stands there, {view}. MOTION: a slow, gentle breathing loop: the chest and "
            f"shoulders rise a pixel or two through frames 1 to 3 and settle in 4; hair and cloth stir a little. {blink} The weapon stays in "
            f"the SAME hand, in the same place, in all four frames: no swing, no flourish, no change of grip. SCALE AND BASELINE (keep "
            f"exactly): the feet stand on pixel row {m['base']} of the cel (the top row is 0) in all four frames, planted, never moving; the "
            f"body is {m['height']} px tall from crown to soles (a weapon's tip not counted), as in the reference's first frame, and the figure "
            f"sits where that frame puts it in the cel. {STYLE}")


def main():
    flagged = [s for s, r in RECORD.items() if r['weapon'] or r['motion']]
    flagged.sort(key=lambda s: (who(s)[0] not in FIRST, FIRST.index(who(s)[0]) if who(s)[0] in FIRST else 0, who(s)[1], s))
    out = ['# Calm standing idles (CALM-IDLES)', '',
           'The owner: "some of the characters\' idles need to be calmed down and more uniform. Especially noticeable in the heroes tab, like '
           'Kian and Itzel. Their weapons disappear or show up in other hands. They should just be standing there: breathing, blinking, and '
           'maybe looking around."', '',
           f'`tools/calm-idles/audit.py` measured every hero idle and calmed {len(flagged)} in code ([calm-idles.md](calm-idles.md)): they '
           'play their steady frames, or hold one, and breathe by a small squash and stretch. The real thing is painted: one prompt a sheet '
           'below, the two the owner named first. The rest of the cast already stands still enough, so no prompts are asked for them.', '',
           'Every number is measured from the sheet\'s first idle frame (`python3 tools/calm-idles/prompts.py`). **Keep the sizes and the '
           'baseline exactly**, or the hero jumps when the idle starts. Once a sheet lands, a builder lays its four frames into the idle row '
           'and takes it off the calmed list.', '']
    last = None
    for sheet in flagged:
        kind, title, back = who(sheet)
        if kind != last:
            head = title.split(',')[0] if ',' in title else title.removeprefix('the ').capitalize()
            out += [f'## {head} ({kind})', '']
            last = kind
        out += [f"{title} ({'rear' if back else 'front'}, `{sheet}`):", '', '```text', prompt(sheet), '```', '']
    OUT.write_text('\n'.join(out))
    print(OUT, len(flagged), 'prompts')


if __name__ == '__main__':
    main()
