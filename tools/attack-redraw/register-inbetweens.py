#!/usr/bin/env python3
"""Register drawn strips and share them when an alternate has the same neighbours."""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'src/art'
UNITS = json.loads((ART / 'units/sheets.json').read_text())
AWAKENED = json.loads((ART / 'awakened/manifest.json').read_text())['layouts']
TONES = json.loads((ROOT / 'tools/heritage/sheets.json').read_text())


def matching_neighbours(sheet):
    layout = (UNITS | AWAKENED)[sheet]
    rows = layout['rows']
    counts = layout['counts']
    if 'attack2' not in rows or counts['attack2'] < 2:
        return False

    width, height, per_row = layout['w'], layout['h'], layout['perRow']
    folder = 'awakened' if sheet in AWAKENED else 'units'
    with Image.open(ART / folder / (TONES.get(sheet, sheet) + '.png')) as source:
        image = source.convert('RGBA')

    def neighbours(row):
        top = rows.index(row)
        count = counts[row]
        poses = []
        for index in [0, 1, count - 2, count - 1]:
            x = index % per_row * width
            y = (top + index // per_row) * height
            cel = image.crop((x, y, x + width, y + height))
            # Transparent pixels need not carry the same hidden RGB values.
            visible = Image.new('RGBA', cel.size)
            visible.alpha_composite(cel)
            poses.append(visible.tobytes())
        return poses

    return neighbours('attack') == neighbours('attack2')


def main():
    assets = {path.stem for path in (ART / 'attack-inbetweens').glob('*.png')}
    sheets = sorted({asset.removesuffix('_attack2') for asset in assets})
    lines = [f"import {asset} from '../art/attack-inbetweens/{asset}.png';" for asset in sorted(assets)]
    lines.extend([
        '',
        "type Rows = Partial<Record<'attack' | 'attack2', string>>;",
        '',
        '/** Drawn transition strips, indexed by battle sheet and attack row. */',
        'export const attackInbetweenUrls: Readonly<Record<string, Rows | undefined>> = {',
    ])
    for sheet in sheets:
        basic = sheet in assets
        alternate = f'{sheet}_attack2'
        rows = [f'attack: {sheet}'] if basic else []
        if alternate in assets:
            rows.append(f'attack2: {alternate}')
        elif basic and matching_neighbours(sheet):
            rows.append(f'attack2: {sheet}')
        lines.append(f"  {sheet}: {{ {', '.join(rows)} }},")
    lines.extend(['};', ''])
    (ROOT / 'src/render/attackInbetweenArt.ts').write_text('\n'.join(lines))


if __name__ == '__main__':
    main()
