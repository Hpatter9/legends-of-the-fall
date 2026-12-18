"""ANIME-PILOT: one clip from one start frame on the free Wan 2.2 image-to-video Space.
python3 tools/anime-pilot/gen.py <frame name> "<prompt>" [seconds] [seed]
The Space reads the owner's Hugging Face token from the environment's network secret (the proxy puts it in; the token here is a stand-in)."""
import sys, time, shutil, os
from gradio_client import Client, handle_file
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
START = os.path.join(ROOT, 'docs', 'samples', 'anime-pilot', 'start')
OUT = os.path.join(ROOT, 'docs', 'samples', 'anime-pilot', 'clips')
NEG = 'static, still picture, frozen, blurry, low quality, deformed, extra limbs, distorted face, morphing, text, subtitles, watermark, flicker'
name, prompt = sys.argv[1], sys.argv[2]
dur = float(sys.argv[3]) if len(sys.argv) > 3 else 3.5
# The client would move a token to x-hf-authorization, a header the proxy leaves alone; the proxy fills Authorization, so the stand-in goes there.
c = Client('https://upsampler-wan-2-2-14b-image-to-video.hf.space/', headers={'Authorization': 'Bearer hf_placeholder'}, verbose=False)
t = time.time()
v, seed = c.predict(handle_file(os.path.join(START, f'{name}.png')), prompt, 6, NEG, dur, 1, 1, int(sys.argv[4]) if len(sys.argv) > 4 else 42, len(sys.argv) <= 4, None, api_name='/generate_video')
p = v['video'] if isinstance(v, dict) else v
os.makedirs(OUT, exist_ok=True)
shutil.copy(p, os.path.join(OUT, f'{name}.mp4'))
print(name, 'done', round(time.time() - t), 's, seed', seed)
