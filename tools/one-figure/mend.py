#!/usr/bin/env python3
"""ONE-FIGURE (docs/notes/one-figure.md): three heroes' battle sheets put back to one figure each.

`tools/heroes-20/pack-sheets.py` lets single painted frames (`art-source/heroes-20/sprites/<hero>/`) override a hero's whole painted sheet
(`art-source/heroes-20/sheets/<hero>/`). For three heroes the single frames were of another figure and never finished, so the packed sheet changed
figure from pose to pose: Soraya the Inquisitor (idle and walk), the Sea Reaver (idle and parts of the walk and both attacks) and the
Nightstalker (idle and walk, from the front). The whole sheets hold every pose of the figure their portraits and awakened forms show, so the wrong cels are
taken from them, into the packed sheet's present cels: every other cel, the cel's size and the feet stay as they were.

The Sea Reaver's fuller attack (`src/art/swings/`) and his first attack's in-betweens had been made from the other man: both are laid again here from his own
painted cels (his attack, and the second attack's painted in-betweens, which are of him). Nothing is generated.

    python3 tools/one-figure/mend.py             mend the sheets and strips (running it again changes nothing)
    python3 tools/one-figure/mend.py --check     fail if any is not as this makes it
Then: python3 tools/summon-smooth/idle-boxes.py; python3 tools/calm-idles/audit.py; python3 tools/emit-points/reach.py
"""
import importlib.util
import io
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
UNITS = ROOT / 'src/art/units'
INBETWEENS = ROOT / 'src/art/attack-inbetweens'
SWINGS = ROOT / 'src/art/swings'
spec = importlib.util.spec_from_file_location('pack_sheets', ROOT / 'tools/heroes-20/pack-sheets.py')
ps = importlib.util.module_from_spec(spec)
sys.modules['pack_sheets'] = ps
spec.loader.exec_module(ps)

WALK = [('walk', n) for n in range(1, 9)]
STAND = [('idle', n) for n in range(1, 5)]
#: The rows whose cels are taken from the whole sheet (the rest already were, pixel for pixel).
MEND = {
    ('inquisitor', 'front'): STAND + WALK, ('inquisitor', 'back'): STAND + WALK,
    ('nightstalker', 'front'): STAND + WALK, ('nightstalker', 'back'): STAND + WALK,
    ('seaReaver', 'front'): ps.FRAMES, ('seaReaver', 'back'): ps.FRAMES,
}
#: The awakened Inquisitor from behind: walk 7 and 8 were drawn later as a slimmer figure. Her own 3 and 4 close the stride (1 to 4 is a whole step).
AGAIN = {'awakened_inquisitor_back': [(('walk', 3), ('walk', 7)), (('walk', 4), ('walk', 8))]}
AWAKENED = ROOT / 'src/art/awakened'
LAYOUT = json.loads((UNITS / 'sheets.json').read_text())


def cel_at(e: dict, row: str, n: int) -> tuple[int, int]:
    return (n - 1) % e['perRow'] * e['w'], (e['rows'].index(row) + (n - 1) // e['perRow']) * e['h']


def cut(im: Image.Image, e: dict, row: str, n: int) -> Image.Image:
    x, y = cel_at(e, row, n)
    return im.crop((x, y, x + e['w'], y + e['h']))


def mended(hero: str, view: str) -> tuple[str, Image.Image, dict]:
    name = ps.sheet_name(hero, view)
    e = LAYOUT[name]
    im = Image.open(UNITS / f'{name}.png').convert('RGBA')
    frames, _, faults = ps.gather(hero, view)
    assert not faults, faults
    for row, n in MEND[(hero, view)]:
        f = frames[(row, n)]
        assert f.source.startswith(f'{view}.png'), f'{name} {row}-{n} is not from the whole sheet: {f.source}'
        cel = Image.new('RGBA', (e['w'], e['h']))
        cel.paste(f.im, (e['w'] // 2 - round(f.ax), e['h'] - 1 - round(f.ay)))
        solid = lambda x: sum(x.getchannel('A').histogram()[1:])
        assert solid(cel) == solid(f.im), f'{name} {row}-{n} does not fit its cel'
        im.paste(cel, cel_at(e, row, n))
    return name, im, e


def side_by_side(cels: list[Image.Image]) -> Image.Image:
    out = Image.new('RGBA', (cels[0].width * len(cels), cels[0].height))
    for i, c in enumerate(cels):
        out.paste(c, (i * c.width, 0))
    return out


def main() -> int:
    check = '--check' in sys.argv
    out: dict[Path, Image.Image] = {}
    for hero, view in MEND:
        name, im, e = mended(hero, view)
        out[UNITS / f'{name}.png'] = im
        if hero == 'seaReaver':
            second = Image.open(INBETWEENS / f'{name}_attack2.png').convert('RGBA')
            up, down = (second.crop((i * e['w'], 0, (i + 1) * e['w'], e['h'])) for i in (0, 1))
            out[INBETWEENS / f'{name}.png'] = side_by_side([up, down])
            # (lifted, drawn back over the head, coming over; then his third key, the blow, from the sheet; then down, and low: `SWINGS`' before 3, after 2)
            out[SWINGS / f'{name}.png'] = side_by_side([cut(im, e, 'attack', 1), cut(im, e, 'attack', 2), up, down, cut(im, e, 'attack', 4)])
    awake = json.loads((AWAKENED / 'manifest.json').read_text())['layouts']
    for name, pairs in AGAIN.items():
        im = Image.open(AWAKENED / f'{name}.png').convert('RGBA')
        for src, to in pairs:
            im.paste(cut(im, awake[name], *src), cel_at(awake[name], *to))
        out[AWAKENED / f'{name}.png'] = im
    bad = 0
    for path, im in out.items():
        now = Image.open(path).convert('RGBA') if path.exists() else None
        if now is not None and now.size == im.size and now.tobytes() == im.tobytes():
            continue
        bad += 1
        print(('not as made: ' if check else 'mended: ') + path.relative_to(ROOT).as_posix())
        if not check:
            im.save(path, optimize=True)
    print(f'{len(out)} pictures, {bad} {"wrong" if check else "changed"}')
    return 1 if check and bad else 0


if __name__ == '__main__':
    sys.exit(main())
