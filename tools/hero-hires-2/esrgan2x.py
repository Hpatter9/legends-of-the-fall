# HERO-HIRES-2 (docs/notes/hero-hires-2.md): an AI 2x of a battle sheet for comparison, Real-ESRGAN's animevideo v3 x2 model on the CPU
# (ncnn). The colour and the alpha are each doubled by the model (the alpha as a grey picture); the alpha is then made solid inside the
# figure and clear outside with a soft edge one pixel wide, as the sheets are. Each frame's cell is done on its own, so no cell bleeds
# into the next.
#   python3 tools/hero-hires-2/esrgan2x.py <models dir> <sheet.png> <cell w> <cell h> <out.png>
# The models dir holds realesr-animevideov3-x2.param/.bin (the `models/` folder of the realesrgan-ncnn-py wheel on PyPI); the `ncnn`
# package from PyPI runs them.
import os
import sys

import ncnn
import numpy as np
from PIL import Image

models, src, cw, ch, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
net = ncnn.Net()
net.opt.use_vulkan_compute = False
net.opt.num_threads = os.cpu_count() or 4
net.load_param(os.path.join(models, 'realesr-animevideov3-x2.param'))
net.load_model(os.path.join(models, 'realesr-animevideov3-x2.bin'))


def x2(rgb: np.ndarray) -> np.ndarray:
    h, w, _ = rgb.shape
    m = ncnn.Mat.from_pixels(np.ascontiguousarray(rgb), ncnn.Mat.PixelType.PIXEL_RGB, w, h)
    m.substract_mean_normalize([0, 0, 0], [1 / 255.0] * 3)
    ex = net.create_extractor()
    ex.input('data', m)
    _, o = ex.extract('output')
    return np.clip(np.array(o).transpose(1, 2, 0) * 255 + 0.5, 0, 255).astype(np.uint8)


sheet = np.asarray(Image.open(src).convert('RGBA'))
H, W, _ = sheet.shape
res = np.zeros((H * 2, W * 2, 4), np.uint8)
for y in range(0, H, ch):
    for x in range(0, W, cw):
        cell = sheet[y:y + ch, x:x + cw]
        a = cell[..., 3]
        if not a.any():
            continue
        rgb = np.where(a[..., None] > 0, cell[..., :3], 0).astype(np.uint8)
        big = x2(rgb)
        a2 = x2(np.repeat(a[..., None], 3, axis=2))[..., 0].astype(int)
        a2 = np.clip((a2 - 96) * 255 // 64, 0, 255).astype(np.uint8)
        res[y * 2:(y + ch) * 2, x * 2:(x + cw) * 2] = np.dstack([big, a2])
Image.fromarray(res, 'RGBA').save(out, optimize=True)
print('wrote', out, W * 2, 'x', H * 2)
