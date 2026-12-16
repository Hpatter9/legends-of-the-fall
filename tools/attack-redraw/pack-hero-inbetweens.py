#!/usr/bin/env python3
"""Cut rows of two source drawings into two-cell strips at the neighbouring poses' scale.

    python3 tools/attack-redraw/pack-hero-inbetweens.py [name ...]   (the rows of sources.json to pack; none: every row)
"""
import json
import sys
from pathlib import Path

from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'src/art'
SOURCE = ROOT / 'art-source/hero-attack-inbetweens'
OUTPUT = ART / 'attack-inbetweens'
UNITS = json.loads((ART / 'units/sheets.json').read_text())
AWAKENED = json.loads((ART / 'awakened/manifest.json').read_text())['layouts']


def foot_centre(pose):
    """Use the full width of the boots above the lowest opaque row."""
    _, _, _, bottom = pose.getbbox()
    left, _, right, _ = pose.crop((0, bottom - 5, pose.width, bottom)).getbbox()
    return (left + right) / 2


def body_height(pose):
    """Measure from the boots through the body, ignoring the tallest weapon tips."""
    alpha = pose.getchannel('A').point(lambda value: 255 if value >= 128 else 0)
    target = alpha.histogram()[255] / 10
    area = 0
    for y in range(pose.height):
        area += alpha.crop((0, y, pose.width, y + 1)).histogram()[255]
        if area >= target:
            return pose.getbbox()[3] - y
    raise ValueError('Cannot scale an empty pose')


def fit(drawing, before, after):
    cell_width, cell_height = before.size
    a, b = before.getbbox(), after.getbbox()
    bottom = round((a[3] + b[3]) / 2)
    height = (body_height(before) + body_height(after)) / 2
    anchor = (foot_centre(before) + foot_centre(after)) / 2
    source_x = foot_centre(drawing)
    # Fit inside the atlas slot while preserving the feet's placement.
    scale = min(height / body_height(drawing), bottom / drawing.height, cell_width / drawing.width)
    scaled = drawing.resize((round(drawing.width * scale), round(drawing.height * scale)),
                            Image.Resampling.NEAREST)
    cell = Image.new('RGBA', before.size)
    left = min(cell_width - scaled.width, max(0, round(anchor - source_x * scale)))
    cell.alpha_composite(scaled, (left, bottom - scaled.height))
    return cell


def seams(coverage, slots):
    """Prefer an empty gutter near each expected cell boundary."""
    length = len(coverage)
    cuts = [0]
    for i in range(1, slots):
        middle = round(i * length / slots)
        radius = max(1, round(length / slots / 5))
        cuts.append(min(range(middle - radius, middle + radius + 1),
                        key=lambda pos: (coverage[pos - 1] + coverage[pos], abs(pos - middle))))
    return [*cuts, length]


def pack(name, views):
    raw = Image.open(SOURCE / f'{name}.png').convert('RGBA')
    threshold = {'buccaneer-awakened': 190, 'astrologer': 220, 'seraph': 220, 'illusionist-alternate': 220,
                 'plaguedoctor-alternate': 220, 'seraph-alternate': 220}.get(name, 128)
    raw.putalpha(raw.getchannel('A').point(lambda alpha: 255 if alpha >= threshold else 0))
    if name == 'buccaneer-awakened':
        # The source's figures are off-centre, with detached marks under the boots.
        x, y = [0, 850, 1410], [0, 520, 961]
    else:
        mask = np.asarray(raw.getchannel('A')) > 0
        x = seams(mask.sum(axis=0), 2)
        y = seams(mask.sum(axis=1), len(views))
    kick = None
    if name == 'ninja-monk':
        kick = Image.open(SOURCE / 'ninja-monk-kick.png').convert('RGBA')
        kick.putalpha(kick.getchannel('A').point(lambda alpha: 255 if alpha >= 128 else 0))
    action = 'attack2' if name.endswith('-alternate') else 'attack'
    if len(views) == 1 and views[0] and raw.size == (2 * (UNITS | AWAKENED)[views[0]]['w'], (UNITS | AWAKENED)[views[0]]['h']):
        # (drawn at the cel's own size, in the keys' place, as REAR-ART 2's prompts ask: laid as drawn, the feet on the keys' row and a
        # weapon free to reach the cel's edge as the keys' do)
        suffix = '_attack2' if action == 'attack2' else ''
        raw.save(OUTPUT / f'{views[0]}{suffix}.png', optimize=True)
        return
    for view, sheet in enumerate(views):
        if sheet is None:
            continue
        layout = (UNITS | AWAKENED)[sheet]
        w, h = layout['w'], layout['h']
        top = layout['rows'].index(action) * h
        folder = 'awakened' if sheet in AWAKENED else 'units'
        keys = Image.open(ART / folder / f'{sheet}.png').convert('RGBA')
        strip = Image.new('RGBA', (2 * w, h))
        for column, first in enumerate([0, layout['counts'][action] - 2]):
            source = raw.crop((x[column], y[view], x[column + 1], y[view + 1]))
            if kick and view < 2 and column == 1:
                half = kick.width // 2
                source = kick.crop((view * half, 0, (view + 1) * half, kick.height))
            bounds = source.getbbox()
            if not bounds or bounds[0] == 0 or bounds[1] == 0 or bounds[2] == source.width or bounds[3] == source.height:
                raise ValueError(f'Missing or clipped drawing in {name}, view {view}, cell {column}')
            before = keys.crop((first * w, top, (first + 1) * w, top + h))
            after = keys.crop(((first + 1) * w, top, (first + 2) * w, top + h))
            cel = fit(source.crop(bounds), before, after)
            strip.paste(cel, (column * w, 0))
        suffix = '_attack2' if action == 'attack2' else ''
        strip.save(OUTPUT / f'{sheet}{suffix}.png', optimize=True)


if __name__ == '__main__':
    # (names given: only those rows are packed, so a new strip never repacks the rest)
    only = set(sys.argv[1:])
    for source, views in json.loads((SOURCE / 'sources.json').read_text()).items():
        if not only or source in only:
            pack(source, views)
