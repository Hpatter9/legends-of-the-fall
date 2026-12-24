"""THE CATHEDRAL IS HIM: what is done to a picture after the light is worked out: its glow, its grade, a little grain.   /opt/bvenv/bin/python post.py in.exr out.png"""
import sys
import numpy as np
from PIL import Image, ImageFilter


def exr(path):
    import bpy
    i = bpy.data.images.load(path); i.colorspace_settings.name = 'Non-Color' if False else i.colorspace_settings.name; a = np.array(i.pixels[:], np.float32).reshape(i.size[1], i.size[0], 4)[::-1, :, :3]; bpy.data.images.remove(i); return a


def blur(a, r):
    k = max(1, int(r / 3)); h, w = a.shape[:2]; s = a[:h // k * k, :w // k * k].reshape(h // k, k, w // k, k, 3).mean((1, 3)); x = np.arange(-9, 10); g = np.exp(-(x / 3.0) ** 2 / 2 * 1.0); g /= g.sum()
    for ax in (0, 1): s = np.apply_along_axis(lambda m: np.convolve(np.pad(m, 9, 'edge'), g, 'valid'), ax, s)
    return np.dstack([np.asarray(Image.fromarray(s[..., c].astype(np.float32), 'F').resize((w, h), Image.BICUBIC)) for c in range(3)])


def grade(a, exposure=1.0, bloom=0.5, seed=1, vig=0.55):
    a = np.nan_to_num(np.clip(a, 0, 60)) * exposure; hot = np.minimum(np.maximum(a - 0.55, 0), 6); a = a + bloom * np.array([1.0, 0.86, 0.92]) * (0.50 * blur(hot, 5) + 0.32 * blur(hot, 18) + 0.26 * blur(hot, 52)); h, w = a.shape[:2]
    warm = np.clip((a[..., 1] - a[..., 2]) / (a.max(2) + 1e-4) * 2, 0, 1); a[..., 1] *= 1 - 0.13 * warm      # (gold, never green)
    # (a film's shoulder, the colour kept as it goes over)
    l = a.max(2, keepdims=True) + 1e-6; m = l * (1 + l / 9) / (1 + l * 0.86); c = a / l; c = c + (1 - c) * np.clip((l - 1.6) / 9, 0, 0.75); a = c * m; y, x = np.mgrid[0:h, 0:w]; d = np.hypot((x / w - 0.5) * 0.9, y / h - 0.5); a *= (1 - vig * np.clip((d - 0.22) / 0.5, 0, 1) ** 1.6)[..., None]
    a = np.clip((a - 0.010) / 0.99, 0, 1) ** (1 / 2.2); s = a * a * (3 - 2 * a); a = a * 0.62 + s * 0.38; a = a + (np.random.default_rng(seed).normal(0, 0.011, (h, w, 1))) * (0.4 + a); return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))


if __name__ == '__main__':
    grade(exr(sys.argv[1]), float(sys.argv[3]) if len(sys.argv) > 3 else 1.0).save(sys.argv[2])
