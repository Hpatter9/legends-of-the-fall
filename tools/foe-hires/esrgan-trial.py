# FOE-HIRES (docs/notes/foe-hires.md): the Real-ESRGAN trial on a few blocky foe sheets. One frame of each sheet's idle is upscaled 4x
# by the anime model on the CPU (ncnn; the models from the realesrgan-ncnn-py wheel, as tools/hero-hires/upscale.py), the alpha as a
# grey picture, and laid beside the frame as the phone shows it (nearest, three device pixels a sheet pixel) at the same size, to judge
# whether the model keeps the figure or redraws it. Nothing is wired from it.
#   python3 tools/foe-hires/esrgan-trial.py <models dir> <out dir> [sheet ...]
import json, os, sys
import ncnn
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

models, out = sys.argv[1], sys.argv[2]
sheets = sys.argv[3:] or ['werewolf_black', 'skeleton_warrior', 'hk_orc_archer']
os.makedirs(out, exist_ok=True)
L = json.load(open('src/art/units/sheets.json'))
net = ncnn.Net()
net.opt.use_vulkan_compute = False
net.opt.num_threads = os.cpu_count() or 4
net.load_param(os.path.join(models, 'realesrgan-x4plus-anime.param'))
net.load_model(os.path.join(models, 'realesrgan-x4plus-anime.bin'))

def x4(rgb):
    h, w, _ = rgb.shape
    m = ncnn.Mat.from_pixels(np.ascontiguousarray(rgb), ncnn.Mat.PixelType.PIXEL_RGB, w, h)
    m.substract_mean_normalize([0, 0, 0], [1 / 255.0] * 3)
    ex = net.create_extractor()
    ex.input('data', m)
    _, o = ex.extract('output')
    return np.clip(np.array(o).transpose(1, 2, 0) * 255 + 0.5, 0, 255).astype(np.uint8)

def upscale(im):
    a = np.asarray(im)
    alpha = a[..., 3]
    rgb = a[..., :3].copy()
    clear = alpha < 128
    for _ in range(4):
        grown = np.asarray(Image.fromarray(rgb).filter(ImageFilter.MaxFilter(3)))
        rgb = np.where(clear[..., None], grown, rgb)
    big = x4(rgb)
    a4 = x4(np.repeat(alpha[..., None], 3, axis=2))[..., 0].astype(int)
    a4 = np.clip((a4 - 96) * 255 // 64, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([big, a4]), 'RGBA')

for s in sheets:
    l = L[s]
    sheet = Image.open(f'src/art/units/{s}.png').convert('RGBA')
    row = l['rows'].index('idle')
    frame = sheet.crop((0, row * l['h'], l['w'], (row + 1) * l['h']))
    big = upscale(frame)
    K = 3
    phone = frame.resize((l['w'] * K, l['h'] * K), Image.NEAREST)
    model = big.resize((l['w'] * K, l['h'] * K), Image.LANCZOS)
    pad = 12
    board = Image.new('RGBA', (l['w'] * K * 2 + pad * 3, l['h'] * K + pad * 2 + 16), (54, 66, 48, 255))
    board.alpha_composite(phone, (pad, pad + 16))
    board.alpha_composite(model, (pad * 2 + l['w'] * K, pad + 16))
    d = ImageDraw.Draw(board)
    d.text((pad, 4), f'{s}: as the phone shows it (x{K} nearest)', fill=(255, 255, 255))
    d.text((pad * 2 + l['w'] * K, 4), 'Real-ESRGAN anime x4, shown at the same size', fill=(255, 255, 255))
    board.save(os.path.join(out, f'esrgan-{s}.png'))
    print('wrote', s)
