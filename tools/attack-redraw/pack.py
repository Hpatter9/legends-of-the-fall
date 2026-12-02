#!/usr/bin/env python3
"""Pack the approved rear attack redraws into the existing battle sheets."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image
import runpy

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'art-source/attack-redraw'
ART = ROOT / 'src/art'
LAYOUTS = json.loads((ART / 'awakened/manifest.json').read_text())['layouts']


def fit_pose(source, size, scale, anchor):
    """Keep the painted silhouette and align the bottoms of the boots to the cell."""
    source.putalpha(source.getchannel('A').point(lambda value: 255 if value >= 128 else 0))
    source = source.crop(source.getbbox())
    feet = source.crop((0, source.height - 12, source.width, source.height)).getbbox()
    foot_mid = (feet[0] + feet[2]) / 2
    width, height = size
    fitted = source.resize((round(source.width * scale), round(source.height * scale)), Image.Resampling.NEAREST)
    left = round(anchor - foot_mid * scale)
    if left < 0 or left + fitted.width > width or fitted.height > height:
        raise ValueError(f'Pose overflows cell {size}: {fitted.size} at x={left}')
    cell = Image.new('RGBA', size)
    cell.paste(fitted, (left, height - fitted.height))
    return cell


def write_sheet(hero, frames, scale, anchor, plain=None):
    sheet = f'awakened_{hero}_back'
    layout = LAYOUTS[sheet]
    width, height = layout['w'], layout['h']
    top = layout['rows'].index('attack') * height
    path = ART / 'awakened' / f'{sheet}.png'
    base = Image.open(path).convert('RGBA')
    source = Image.open(SOURCE / f'{hero}.png').convert('RGBA')
    for index, box in frames.items():
        pose = fit_pose(source.crop(box), (width, height), scale, anchor)
        base.paste(pose, (index * width, top))
    base.save(path, optimize=True)

    if plain:
        name, tone = plain
        with TemporaryDirectory() as tmp:
            strip = Image.new('RGBA', (width * 4, height))
            for index in frames:
                strip.paste(base.crop((index * width, top, (index + 1) * width, top + height)), (index * width, 0))
            strip_path = Path(tmp) / 'attack.png'
            strip.save(strip_path)
            recolour = runpy.run_path(str(ROOT / 'tools' / hero / 'plain.py'))['plain']
            recoloured = Image.fromarray(recolour(str(strip_path), -1))
        names = ART / 'units' / f'{name}.png', ART / 'units' / f'{name}_{tone}.png'
        plain_sheet = Image.open(names[0]).convert('RGBA')
        for index in frames:
            pose = recoloured.crop((index * width, 0, (index + 1) * width, height))
            plain_sheet.paste(pose, (index * width, top))
        for name in names:
            plain_sheet.save(name, optimize=True)


if __name__ == '__main__':
    write_sheet('knight', {
        0: (0, 0, 545, 724),
        1: (545, 0, 1086, 724),
        2: (1086, 0, 1630, 724),
        3: (1630, 0, 2172, 724),
    }, 0.25, 73, ('hero_soldier_back', 'deep'))
    write_sheet('paladin', {3: (0, 0, 1306, 1205)}, 0.145, 68, ('hero_res_paladin_back', 'olive'))
    write_sheet('buccaneer', {3: (0, 0, 1536, 1024)}, 0.153, 76)
