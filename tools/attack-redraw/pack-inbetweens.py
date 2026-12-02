#!/usr/bin/env python3
"""Pack Kwame's drawn in-betweens and derive the plain equipment palette."""
from pathlib import Path
from tempfile import TemporaryDirectory
import runpy

from PIL import Image

HERE = Path(__file__).resolve().parent
packer = runpy.run_path(str(HERE / 'pack.py'))
fit_pose = packer['fit_pose']
root = packer['ROOT']
source = packer['SOURCE']
output = root / 'src/art/attack-inbetweens'
plain = runpy.run_path(str(root / 'tools/knight/plain.py'))['plain']

for suffix, scale, anchors, shield_side in [
    ('', 0.182, (80, 66), 1),
    ('_back', 0.186, (73, 73), -1),
]:
    raw = Image.open(source / f'knight-inbetweens{suffix.replace("_", "-")}.png').convert('RGBA')
    middle = raw.width // 2
    strip = Image.new('RGBA', (304, 116))
    for index, (left, right) in enumerate([(0, middle), (middle, raw.width)]):
        pose = fit_pose(raw.crop((left, 0, right, raw.height)), (152, 116), scale, anchors[index])
        strip.paste(pose, (index * 152, 0))
    strip.save(output / f'awakened_knight{suffix}.png', optimize=True)
    with TemporaryDirectory() as tmp:
        path = Path(tmp) / 'strip.png'
        strip.save(path)
        Image.fromarray(plain(str(path), shield_side)).save(output / f'hero_soldier{suffix}.png', optimize=True)
