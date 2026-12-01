# HERO-HIRES (docs/notes/hero-hires.md): the 45 blocky awakened pictures redrawn at four times their real resolution by Real-ESRGAN's
# anime model, on the CPU (ncnn). Each `src/art/heroes/awakened-<kind>.webp` that is a 4x nearest blow-up (`blocky.py`) is taken back to
# its real pixel figure, the colour and the alpha are each upscaled 4x by the model (the alpha as a grey picture, as Real-ESRGAN's own
# tool does), the alpha is made solid where the figure is (the twenty newer heroes' pictures are solid figures on clear ground), and the
# result is written at the same size as before, so every face box and crop that reads the picture stays where it was.
#
#   python3 tools/hero-hires/upscale.py <models dir> <out dir> [kind ...]
#
# The models dir holds realesrgan-x4plus-anime.param/.bin (from the realesrgan-ncnn-py wheel on PyPI, its `models/` folder); the
# `ncnn` package from PyPI runs them. With no kinds, every blocky picture is done.
import glob
import os
import sys

import ncnn
import numpy as np
from PIL import Image

models, out = sys.argv[1], sys.argv[2]
want = sys.argv[3:]
os.makedirs(out, exist_ok=True)

net = ncnn.Net()
net.opt.use_vulkan_compute = False
net.opt.num_threads = os.cpu_count() or 4
net.load_param(os.path.join(models, 'realesrgan-x4plus-anime.param'))
net.load_model(os.path.join(models, 'realesrgan-x4plus-anime.bin'))


def blocky(im: Image.Image) -> bool:
    """Whether a picture is an exact 4x nearest blow-up of a picture a quarter its size."""
    W, H = im.size
    if W % 4 or H % 4:
        return False
    back = im.resize((W // 4, H // 4), Image.NEAREST).resize((W, H), Image.NEAREST)
    return float(np.abs(np.asarray(back).astype(int) - np.asarray(im).astype(int))[..., :3].mean()) < 2


def x4(rgb: np.ndarray) -> np.ndarray:
    """An RGB picture (uint8, h x w x 3), four times as wide and tall."""
    h, w, _ = rgb.shape
    m = ncnn.Mat.from_pixels(np.ascontiguousarray(rgb), ncnn.Mat.PixelType.PIXEL_RGB, w, h)
    m.substract_mean_normalize([0, 0, 0], [1 / 255.0] * 3)
    ex = net.create_extractor()
    ex.input('data', m)
    _, o = ex.extract('output')
    a = np.array(o).transpose(1, 2, 0)
    return np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)


def redo(path: str) -> Image.Image:
    im = Image.open(path).convert('RGBA')
    W, H = im.size
    small = np.asarray(im.resize((W // 4, H // 4), Image.NEAREST))
    alpha = small[..., 3]
    # (the colour under clear pixels bled out from the figure's edge, so the model does not draw a dark rim round it)
    rgb = small[..., :3].copy()
    clear = alpha < 128
    if clear.any() and (~clear).any():
        from PIL import ImageFilter
        fill = Image.fromarray(rgb)
        for _ in range(4):
            fill = Image.composite(fill, fill.filter(ImageFilter.MaxFilter(3)), Image.fromarray(np.where(clear, 0, 255).astype(np.uint8)))
            fill_a = np.asarray(fill)
            rgb = np.where(clear[..., None], fill_a, rgb)
            fill = Image.fromarray(rgb)
    big = x4(rgb)
    a4 = x4(np.repeat(alpha[..., None], 3, axis=2))[..., 0].astype(int)
    # (solid inside, clear outside, a one-pixel soft edge)
    a4 = np.clip((a4 - 96) * 255 // 64, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([big, a4]), 'RGBA')


files = sorted(glob.glob('src/art/heroes/awakened-*.webp'))
done = 0
for f in files:
    kind = f.split('awakened-')[1][:-5]
    if want and kind not in want:
        continue
    im = Image.open(f).convert('RGBA')
    if not blocky(im):
        continue
    redo(f).save(os.path.join(out, f'awakened-{kind}.webp'), lossless=False, quality=92, method=6)
    done += 1
    print('redrawn', kind, im.size)
print(done, 'pictures')
