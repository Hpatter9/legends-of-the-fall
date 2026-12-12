"""The war camp's places (tools/camp/places.py): the Tower and the Daily board as things standing in the scene, in src/art/camp/.
  tower.png          the Knights watchtower (as the castle uses it: src/art/castle/watchtower.png), copied
  board.png          the Fae ribbon signpost of Chronos's isometric kits (hpatter9/little-town), halved like the camp's other pieces: a board with papers and ribbons pinned to it
Run: python3 tools/camp/places.py"""
import os, shutil
import numpy as np
from PIL import Image
ISO = '/home/user/hpatter9/little-town/src/renderer/art/iso/kits/'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
out = os.path.join(ROOT, 'src', 'art', 'camp')

def half(im):
    a = np.array(im.convert('RGBA')).astype(float)
    h, w = a.shape[0] // 2, a.shape[1] // 2
    a = a[:h * 2, :w * 2].reshape(h, 2, w, 2, 4)
    al = a[..., 3].sum(axis=(1, 3))
    rgb = (a[..., :3] * a[..., 3:4]).sum(axis=(1, 3)) / np.maximum(al, 1)[..., None]
    o = np.zeros((h, w, 4), np.uint8)
    o[..., :3] = rgb.clip(0, 255)
    o[..., 3] = np.where(al >= 510, 255, 0)
    return Image.fromarray(o)

tower = Image.open(os.path.join(ROOT, 'src', 'art', 'castle', 'watchtower.png')).convert('RGBA')
shutil.copy(os.path.join(ROOT, 'src', 'art', 'castle', 'watchtower.png'), os.path.join(out, 'tower.png'))

b = half(Image.open(ISO + 'fae/ribbon_signpost.png'))
b = b.crop(b.getchannel('A').getbbox())
b.save(os.path.join(out, 'board.png'), optimize=True)
print('tower', tower.size, 'board', b.size)
