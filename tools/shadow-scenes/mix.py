# SHADOW-SCENES: a clip's sound: python3 tools/shadow-scenes/mix.py <what sounded when>.json <silent.mp4> <out.mp4>
# The scene's music (the game's own track), quieter under the words, and each cue where the player called for it, brought to -20 LUFS.
import json, os, subprocess, sys
import numpy as np
R = 48000
job = json.load(open(sys.argv[1]))
def read(path, raw=False):
    src = ['-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', path] if raw else ['-i', path]
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', *src, '-f', 'f32le', '-ac', '1', '-ar', str(R), '-'], capture_output=True, check=True).stdout, np.float32)
n = int((job['s'] + 0.1) * R)
mix = np.zeros(n, np.float32)
music = read(f"src/audio/{job['music']}.opus")[int(0.05 * R):][:n]
fade = np.minimum(1, np.minimum(np.arange(len(music)) / (0.8 * R), (n - np.arange(len(music))) / (1.2 * R))).clip(0)
mix[:len(music)] += music * fade * 0.5
kept = {}
for name, at in job['cues']:
    if name not in kept:
        f = f'src/sfx/cues/{name}-1.opus'
        kept[name] = read(f) if os.path.exists(f) else read(f'out/shadow-scenes/cues/{name}.f32', True)
    s = kept[name] * (0.45 if name.startswith('blip') else 0.9)
    i = int(at * R)
    if i < n: mix[i:i + len(s)] += s[:n - i]
p = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', sys.argv[2], '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:v', 'copy', '-af', 'loudnorm=I=-20:TP=-1.5', '-c:a', 'aac', '-b:a', '128k', '-ar', str(R), '-shortest', '-movflags', '+faststart', sys.argv[3]], input=mix.tobytes())
sys.exit(p.returncode)
