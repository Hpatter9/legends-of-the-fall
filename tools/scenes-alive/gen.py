"""SCENES-ALIVE: one seamless loop of a painting on the free Wan 2.2 image-to-video Space (docs/notes/scenes-alive.md).

  python3 tools/scenes-alive/gen.py <key> [--seed N] [--dur 4] [--prompt "..."] [--dry]

<key> is a painting as the painted films name it: `land:forest`, `giver:kWitch`, `foe:forestBoss3`, `king:frost_witch` (a ruler's figure),
`hero:knight`, `awake:knight`, `duchess`, `eidolon:askel`. The painting goes in as both the first frame (input_image) and the last
(end_image), so the clip ends where it began and loops. A land goes in as it is, with a still camera and ambient motion only; a figure goes
in on a flat key colour (the one furthest from its own hues) for pack.py to key back to clear.

Writes art-source/scenes-alive/<name>/: input.png, raw.mp4 and gen.json (the key, prompt, seed, key colour, the time it took). `--dry`
writes the input and prints the prompt without calling the Space (it spends no quota). The Space reads the owner's Hugging Face token from
the environment's network secret: the proxy puts it in the Authorization header, so the token here is a stand-in.
"""
import argparse, json, os, shutil, sys, time

from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from paintings import ROOT, keyed_source, name_of, prompt_of, source_of, is_land  # noqa: E402

SPACE = 'https://upsampler-wan-2-2-14b-image-to-video.hf.space/'
NEG = ('camera movement, zoom, pan, camera shake, scene cut, transition, new objects, new people, morphing, deformed, distorted face, '
       'extra limbs, melting, blurry, low quality, text, subtitles, watermark, flicker, colour shift, background change')
# (the Space makes frames of at most 832 on the long side in steps of 16; a 2:3 painting goes in at 544 x 816 so nothing is cropped)
LONG = 816


def fit(img: Image.Image) -> Image.Image:
    w, h = img.size
    s = LONG / max(w, h)
    nw, nh = max(16, round(w * s / 16) * 16), max(16, round(h * s / 16) * 16)
    return img.resize((nw, nh), Image.LANCZOS)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('key')
    ap.add_argument('--seed', type=int)
    ap.add_argument('--dur', type=float, default=4.0)
    ap.add_argument('--prompt')
    ap.add_argument('--dry', action='store_true')
    a = ap.parse_args()
    name = name_of(a.key)
    out = os.path.join(ROOT, 'art-source', 'scenes-alive', name)
    os.makedirs(out, exist_ok=True)
    src = source_of(a.key)
    meta = {'key': a.key, 'source': os.path.relpath(src, ROOT)}
    if is_land(a.key):
        img = fit(Image.open(src).convert('RGB'))
    else:
        img, key = keyed_source(Image.open(src).convert('RGBA'))
        img = fit(img)
        meta['keyColour'] = '#%02x%02x%02x' % key
    inp = os.path.join(out, 'input.png')
    img.save(inp)
    prompt = a.prompt or prompt_of(a.key, meta.get('keyColour'))
    meta.update(prompt=prompt, negative=NEG, seconds=a.dur, size=list(img.size))
    print(name, img.size, meta.get('keyColour', ''), '\n ', prompt)
    if a.dry:
        return
    from gradio_client import Client, handle_file
    # (the client would move a token to x-hf-authorization, which the proxy leaves alone; the proxy fills Authorization)
    c = Client(SPACE, headers={'Authorization': 'Bearer hf_placeholder'}, verbose=False)
    t = time.time()
    v, seed = c.predict(handle_file(inp), prompt, 6, NEG, a.dur, 1, 1, a.seed if a.seed is not None else 42, a.seed is None,
                        handle_file(inp), api_name='/generate_video')
    p = v['video'] if isinstance(v, dict) else v
    shutil.copy(p, os.path.join(out, 'raw.mp4'))
    meta.update(seed=int(seed), took=round(time.time() - t))
    with open(os.path.join(out, 'gen.json'), 'w') as f:
        json.dump(meta, f, indent=1)
    print(name, 'done', meta['took'], 's, seed', meta['seed'])


if __name__ == '__main__':
    main()
