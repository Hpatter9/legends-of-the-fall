"""MUSIC-REDO: stand-in uploads to test the pipeline end to end (never shipped as music).

    python3 tools/music-redo/standin.py <dir>

Writes <dir>/camp.wav, a "song" made of test tones, shaped as a real piece often is: a soft four-bar intro, then an eight-bar progression
(D minor, B-flat, F, A; a pulse and a tick on every beat) played four times with a little drift in its voicing, then a four-bar
ending that fades out; and <dir>/victory.wav, a "sting": half a second of silence, a rising arpeggio and a held chord ringing out,
then a second of silence. 120 BPM, 48 kHz stereo.
"""
import os, subprocess, sys
import numpy as np

SR = 48000
BPM = 120
BEAT = 60 / BPM
out = sys.argv[1]
os.makedirs(out, exist_ok=True)


def tone(freqs, dur, amp=0.12, attack=0.02, release=0.3):
    t = np.arange(int(dur * SR)) / SR
    x = sum(np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) for f in freqs) / len(freqs)
    env = np.minimum(1, t / attack) * np.minimum(1, (dur - t) / release)
    return amp * x * np.clip(env, 0, 1)


def tick(dur):
    t = np.arange(int(dur * SR)) / SR
    return 0.25 * np.random.default_rng(1).standard_normal(len(t)) * np.exp(-t * 60)


def write(name, mono, width=0.002):
    d = int(width * SR)
    st = np.stack([mono, np.concatenate([np.zeros(d), mono[:-d]])], axis=1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', os.path.join(out, name)], input=st.astype(np.float32).tobytes(), check=True)


hz = lambda m: 440 * 2 ** ((m - 69) / 12)
CHORDS = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [45, 49, 52]]
bar = 4 * BEAT
parts = []
# (the intro: soft held chords)
for c in CHORDS:
    parts.append(tone([hz(m) for m in c], bar, amp=0.05, attack=0.5, release=0.5))
# (the progression, four times, each with a beat's pulse and tick)
for rep in range(4):
    for c in CHORDS * 2:
        b = np.zeros(int(bar * SR))
        for k in range(4):
            s = int(k * BEAT * SR)
            note = tone([hz(c[0] - 12), hz(c[(k + rep) % 3] + 12)], BEAT, amp=0.14, release=0.1)
            b[s:s + len(note)] += note
            tk = tick(0.1)
            b[s:s + len(tk)] += tk
        b += tone([hz(m) for m in c], bar, amp=0.06, attack=0.05, release=0.05)
        parts.append(b)
# (the ending: the first chord held, fading out)
end = tone([hz(m) for m in CHORDS[0]], 4 * bar, amp=0.08, attack=0.05, release=4 * bar)
parts.append(end)
song = np.concatenate(parts)
write('camp.wav', song)

sting = np.concatenate([np.zeros(int(0.5 * SR))] + [tone([hz(m)], 0.25, amp=0.2, release=0.1) for m in (62, 66, 69, 74)] + [tone([hz(m) for m in (62, 66, 69, 74)], 4.0, amp=0.2, release=3.5), np.zeros(SR)])
write('victory.wav', sting)
print('stand-ins in', out)
