"""SCENES-ALIVE: a generated clip packed into the loop the painted films play (docs/notes/scenes-alive.md).

  python3 tools/scenes-alive/pack.py <key> [<key> ...] [--sheet]

Reads art-source/scenes-alive/<name>/raw.mp4 (gen.py's) and writes src/art/cine/alive/<name>.mp4:
- every frame's colours matched to the still painting (the clip's first frame against it), so the still the page shows while the loop
  loads, and in its place when it may not play, is the loop's own first frame;
- the last frame (the painting again, the end image) dropped and the last few frames eased back into the first, so the seam does not show;
- a land: the frame as it is, at the painting's own shape (2:3);
- a figure: keyed from its flat ground to clear (the distance from the ground's colour, the ground's spill taken out of the edges, held to
  the painting's own outline grown a little so hair and glows can move, and solid inside it), then stacked: the colour on top, the
  coverage as grey below. The page draws it through `render/aliveLoop.ts`, which turns the lower half back into clear.
H.264 (every browser and the phone's own decoder play it), 16 frames a second, no sound, the index at the front.

`--sheet` also writes docs/samples/scenes-alive/<name>-key.jpg: six keyed frames on black, white and the land, to check the edges.
"""
import json, os, subprocess, sys

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(__file__))
from paintings import ROOT, is_land, name_of, source_of  # noqa: E402

OUT = os.path.join(ROOT, 'src', 'art', 'cine', 'alive')
SAMPLES = os.path.join(ROOT, 'docs', 'samples', 'scenes-alive')
FPS = 16
# (the long side of a packed loop: the Space's frames are no larger, so they are never scaled up)
LONG = 768
# (frames eased back into the first at the end of the loop)
SEAM = 5
# (a figure's coverage: none this close to the ground's colour, whole this far from it (0..441))
NEAR, FAR = 70.0, 150.0


def frames_of(path: str):
    probe = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
                                                '-of', 'json', path]))
    w, h = probe['streams'][0]['width'], probe['streams'][0]['height']
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.float32)


def size_for(still: Image.Image, fw: int, fh: int):
    """The loop's size: the still's own shape, its long side no more than the clip's, LONG or the still's own (512 at least), even."""
    sw, sh = still.size
    long = min(LONG, max(fw, fh), max(512, sw, sh))
    s = long / max(sw, sh)
    return int(round(sw * s / 2) * 2), int(round(sh * s / 2) * 2)


def resize(fr: np.ndarray, w: int, h: int, mode=Image.LANCZOS) -> np.ndarray:
    return np.asarray(Image.fromarray(np.clip(fr, 0, 255).astype(np.uint8)).resize((w, h), mode)).astype(np.float32)


def match(frames: np.ndarray, still: np.ndarray, mask: np.ndarray | None) -> np.ndarray:
    """Each channel's level and spread matched to the still's (over the mask, when there is one)."""
    f0 = frames[0]
    sel = mask > 0.5 if mask is not None else np.ones(f0.shape[:2], bool)
    out = frames.copy()
    for c in range(3):
        a, b = f0[..., c][sel], still[..., c][sel]
        g = (b.std() + 1e-3) / (a.std() + 1e-3)
        g = float(np.clip(g, 0.8, 1.25))
        out[..., c] = (frames[..., c] - a.mean()) * g + b.mean()
    return out


def close_seam(frames: np.ndarray) -> np.ndarray:
    """The end image dropped, and the last SEAM frames eased into the first."""
    f = frames[:-1].copy() if len(frames) > SEAM + 2 else frames.copy()
    n = len(f)
    for i in range(SEAM):
        w = (i + 1) / (SEAM + 1)
        f[n - SEAM + i] = f[n - SEAM + i] * (1 - w) + f[0] * w
    return f


def grow(a: np.ndarray, px: int, shrink=False) -> np.ndarray:
    im = Image.fromarray((a * 255).astype(np.uint8))
    for _ in range(max(1, px // 4)):
        im = im.filter(ImageFilter.MinFilter(9) if shrink else ImageFilter.MaxFilter(9))
    return np.asarray(im).astype(np.float32) / 255


def key_frame(fr: np.ndarray, key: np.ndarray, outer: np.ndarray, inner: np.ndarray):
    """A frame's colour (the ground's spill taken out) and coverage."""
    d = np.sqrt(((fr - key) ** 2).sum(-1))
    a = np.clip((d - NEAR) / (FAR - NEAR), 0, 1)
    a = np.maximum(a * outer, inner)
    # (the spill: the part of each pixel along the ground's colour beyond what its other channels allow)
    k = key / 255
    if k[1] > 0.9 and k[0] < 0.1:  # green
        lim = np.maximum(fr[..., 0], fr[..., 2])
        fr = fr.copy()
        fr[..., 1] = np.minimum(fr[..., 1], lim)
    elif k[0] > 0.9 and k[2] > 0.9:  # magenta
        lim = fr[..., 1]
        spill = np.clip(np.minimum(fr[..., 0], fr[..., 2]) - lim, 0, None)
        fr = fr.copy()
        fr[..., 0] -= spill
        fr[..., 2] -= spill
    else:  # blue
        lim = np.maximum(fr[..., 0], fr[..., 1])
        fr = fr.copy()
        fr[..., 2] = np.minimum(fr[..., 2], lim + 20)
    return fr, a


def encode(frames: np.ndarray, path: str, crf: int) -> None:
    n, h, w, _ = frames.shape
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-profile:v', 'main',
                          '-movflags', '+faststart', '-an', path], stdin=subprocess.PIPE)
    p.communicate(np.clip(frames, 0, 255).astype(np.uint8).tobytes())
    if p.returncode:
        raise SystemExit(f'ffmpeg failed on {path}')


def pack(key: str, sheet: bool) -> dict:
    name = name_of(key)
    src_dir = os.path.join(ROOT, 'art-source', 'scenes-alive', name)
    gen = json.load(open(os.path.join(src_dir, 'gen.json'))) if os.path.exists(os.path.join(src_dir, 'gen.json')) else {}
    frames = frames_of(os.path.join(src_dir, 'raw.mp4'))
    still_img = Image.open(source_of(key))
    w, h = size_for(still_img, frames.shape[2], frames.shape[1])
    frames = np.stack([resize(f, w, h) for f in frames])
    os.makedirs(OUT, exist_ok=True)
    out = os.path.join(OUT, f'{name}.mp4')
    if is_land(key):
        still = np.asarray(still_img.convert('RGB').resize((w, h), Image.LANCZOS)).astype(np.float32)
        frames = close_seam(match(frames, still, None))
        encode(frames, out, 26)
        info = {'frames': len(frames)}
    else:
        rgba = np.asarray(still_img.convert('RGBA').resize((w, h), Image.LANCZOS)).astype(np.float32)
        still, alpha = rgba[..., :3], rgba[..., 3] / 255
        m = max(w, h)
        outer = grow(alpha > 0.05, max(4, m // 28))
        outer = np.asarray(Image.fromarray((outer * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(m / 120))).astype(np.float32) / 255
        inner = grow(alpha > 0.95, max(4, m // 40), shrink=True)
        # (the ground's colour as the clip has it: the median of the frame's rim, where the figure is not)
        rim = np.concatenate([frames[0][:4].reshape(-1, 3), frames[0][:, :4].reshape(-1, 3), frames[0][:, -4:].reshape(-1, 3)])
        keyc = np.median(rim, axis=0)
        rgb, cov = [], []
        for fr in frames:
            c, a = key_frame(fr, keyc, outer, inner)
            rgb.append(c)
            cov.append(a)
        # (keyed on the clip's own colours, then matched to the still's)
        rgb, cov = match(np.stack(rgb), still, inner), np.stack(cov)
        rgb, cov = close_seam(rgb), close_seam(cov[..., None])[..., 0]
        stacked = np.concatenate([rgb, np.repeat(cov[..., None] * 255, 3, -1)], axis=1)
        encode(stacked, out, 24)
        info = {'frames': len(rgb), 'keyColour': [int(v) for v in keyc]}
        if sheet:
            os.makedirs(SAMPLES, exist_ok=True)
            land = Image.open(source_of('land:forest')).convert('RGB').resize((w, h))
            grounds = [np.zeros((h, w, 3), np.float32), np.full((h, w, 3), 255, np.float32), np.asarray(land).astype(np.float32)]
            picks = np.linspace(0, len(rgb) - 1, 6).astype(int)
            rows = [np.concatenate([rgb[i] * cov[i][..., None] + g * (1 - cov[i][..., None]) for i in picks], axis=1) for g in grounds]
            Image.fromarray(np.clip(np.concatenate(rows, axis=0), 0, 255).astype(np.uint8)).save(os.path.join(SAMPLES, f'{name}-key.jpg'), quality=85)
    info.update(name=name, size=[w, h], bytes=os.path.getsize(out), seed=gen.get('seed'))
    return info


def main() -> None:
    keys = [a for a in sys.argv[1:] if not a.startswith('--')]
    for k in keys:
        print(json.dumps(pack(k, '--sheet' in sys.argv)))


if __name__ == '__main__':
    main()
