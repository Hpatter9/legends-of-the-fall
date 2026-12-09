"""MUSIC-REDO: one uploaded track made ready for the game (docs/notes/music-redo.md). Called by ingest.mjs beside it:

    python3 tools/music-redo/loop.py <source file> <out.wav> loop|whole|native|once [max seconds]      (prints a JSON line: what it found)

loop: finds a seamless loop in the song and writes the file the page loops a window of (`epicMusic.ts` `loopWindow`):
  - the song's tempo, from its onsets' autocorrelation, so the loop can be a whole number of bars;
  - the end of its steady music (before any fade or ending: the loudness falling 8 dB under the song's middle);
  - the loop [A, B]: B near that end, A after the intro, chosen so the music in the few seconds before B sounds like the few
    seconds before A (their band spectra, frame by frame), B - A as near a whole number of bars as it can be, and at least half the
    song; then each end nudged a few milliseconds to where the two waveforms line up best;
  - the file: 0.1 s of silence (the page plays from `LOOP_START`), the song from its start to B, its last XFADE seconds crossfaded
    (equal power) into the music just before A, then a further 1.2 s of the music from A, so the page's window [A, B] joins itself
    cleanly however a decoder trims the file's ends. The intro before A plays once.
whole: a piece too short to find a loop in, played as written and then again: the silence round it trimmed, its last WHOLE_XF seconds
  crossfaded (equal power) into its first, so the page loops [WHOLE_XF, its end]: it is heard whole the first time, and repeats without
  a gap or a jump after.
native: a piece its composer made as a seamless loop: played whole as made, its end running straight into its start (no crossfade),
  the page looping [0, its end].
once: a sting: the silence before and after it trimmed (under -55 dBFS), a short fade only if it is cut before it rings out; one longer
  than [max seconds] (a whole piece offered as a sting) is cut there, at its quietest moment in the last few seconds before it, with a
  1.5 s fade.

Reads any file ffmpeg reads (WAV, MP3, FLAC, M4A); writes 48 kHz stereo 32-bit float WAV.
"""
import json, subprocess, sys
import numpy as np

SR = 48000
LEAD = 0.1          # the page's LOOP_START
TAIL = 1.2          # music past the loop's end
XFADE = 0.25        # the crossfade at the loop's end (s)
HOP = 0.05          # analysis hop (s)
WIN = 0.1           # analysis window (s)
MATCH = 3.0         # seconds of music compared before each end


def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()


def write(path, x):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'pcm_f32le', path], input=x.astype(np.float32).tobytes(), check=True)


def frames(mono):
    """Band energies (log, 24 bands from 60 Hz to 10 kHz) and the loudness (dB) of each analysis frame."""
    hop, win = int(HOP * SR), int(WIN * SR)
    n = max(1, (len(mono) - win) // hop)
    idx = np.arange(win)[None, :] + hop * np.arange(n)[:, None]
    seg = mono[idx] * np.hanning(win)[None, :]
    spec = np.abs(np.fft.rfft(seg, axis=1)) ** 2
    freqs = np.fft.rfftfreq(win, 1 / SR)
    edges = np.geomspace(60, 10000, 25)
    bands = np.stack([spec[:, (freqs >= lo) & (freqs < hi)].sum(axis=1) for lo, hi in zip(edges[:-1], edges[1:])], axis=1)
    feat = np.log10(bands + 1e-9)
    rms = 10 * np.log10((seg ** 2).mean(axis=1) + 1e-12)
    return feat, rms


def tempo(feat):
    """The beat's length (s), from the onsets' autocorrelation between 60 and 180 BPM."""
    flux = np.maximum(np.diff(feat, axis=0), 0).sum(axis=1)
    flux = flux - flux.mean()
    ac = np.correlate(flux, flux, 'full')[len(flux) - 1:]
    lo, hi = int(60 / 180 / HOP), int(60 / 60 / HOP)
    k = lo + int(np.argmax(ac[lo:hi + 1]))
    return k * HOP


def smooth(v, n):
    return np.convolve(v, np.ones(n) / n, 'same')


def align(mono, a, b, span=0.03, look=0.06):
    """Nudges b (samples) by up to `span` so the waveform just before it lines up with the one just before a."""
    s, w = int(span * SR), int(look * SR)
    ref = mono[a - w:a]
    best, off = -1e9, 0
    for d in range(-s, s + 1, 4):
        seg = mono[b + d - w:b + d]
        if len(seg) != len(ref):
            continue
        c = float(np.dot(ref, seg) / (np.linalg.norm(ref) * np.linalg.norm(seg) + 1e-9))
        if c > best:
            best, off = c, d
    return b + off, best


def find_loop(x):
    mono = x.mean(axis=1)
    feat, rms = frames(mono)
    n = len(rms)
    beat = tempo(feat)
    bar = 4 * beat
    loud = smooth(rms, int(2 / HOP))
    mid = np.median(loud[int(n * 0.2):int(n * 0.8)])
    steady = np.where(loud >= mid - 8)[0]
    end = steady[-1] if len(steady) else n - 1
    m = int(MATCH / HOP)
    z = (feat - feat.mean(axis=0)) / (feat.std(axis=0) + 1e-6)
    best = None
    for bf in range(max(m + 1, end - int(10 / HOP)), end + 1):
        wb = z[bf - m:bf].ravel()
        lo = max(m + 1, int(1.0 / HOP))
        hi = int(bf - max(20.0 / HOP, 0.5 * bf))
        if hi <= lo:
            continue
        cands = np.arange(lo, hi)
        wa = np.stack([z[af - m:af].ravel() for af in cands])
        sim = (wa @ wb) / (np.linalg.norm(wa, axis=1) * np.linalg.norm(wb) + 1e-9)
        bars = (bf - cands) * HOP / bar
        score = sim - 0.6 * np.abs(bars - np.round(bars)) + 0.02 * (bf - cands) * HOP / (n * HOP)
        k = int(np.argmax(score))
        if best is None or score[k] > best[0]:
            best = (float(score[k]), int(cands[k]), bf, float(sim[k]))
    if best is None:
        # (a short or odd song: the whole of its steady part loops, from its start)
        a, b, sim = int(0.5 * SR), int(end * HOP * SR), 0.0
    else:
        _, af, bf, sim = best
        a, b = int(af * HOP * SR), int(bf * HOP * SR)
    b, corr = align(mono, a, b)
    return a, b, beat, sim, corr


def render_loop(x, a, b):
    xf = int(XFADE * SR)
    t = np.linspace(0, np.pi / 2, xf)[:, None]
    head = x[:b].copy()
    head[b - xf:b] = x[b - xf:b] * np.cos(t) + x[a - xf:a] * np.sin(t)
    tail = x[a:a + int(TAIL * SR)]
    return np.concatenate([np.zeros((int(LEAD * SR), 2), np.float32), head, tail])


WHOLE_XF = 1.0


def trim(x, floor=-50):
    peak = np.abs(x).max(axis=1)
    on = np.where(peak > 10 ** (floor / 20))[0]
    if not len(on):
        raise SystemExit('the file is silent')
    return x[on[0]:on[-1] + 1]


def render_whole(x):
    x = trim(x)
    xf = int(WHOLE_XF * SR)
    t = np.linspace(0, np.pi / 2, xf)[:, None]
    head = x.copy()
    head[-xf:] = x[-xf:] * np.cos(t) + x[:xf] * np.sin(t)
    tail = x[xf:xf + int(TAIL * SR)]
    y = np.concatenate([np.zeros((int(LEAD * SR), 2), np.float32), head, tail])
    return y, xf, len(x)


def render_native(x):
    y = np.concatenate([np.zeros((int(LEAD * SR), 2), np.float32), x, x[:int(TAIL * SR)]])
    return y, 0, len(x)


def render_once(x, most=None):
    mono = np.abs(x).max(axis=1)
    on = np.where(mono > 10 ** (-55 / 20))[0]
    if not len(on):
        raise SystemExit('the file is silent')
    s, e = max(0, on[0] - int(0.02 * SR)), min(len(x), on[-1] + int(0.05 * SR))
    y = x[s:e].copy()
    if most and len(y) > most * SR:
        # (too long for a sting: cut at the quietest half second in the four before the limit, faded out over 1.5 s)
        env = np.convolve(np.abs(y).max(axis=1), np.ones(int(0.5 * SR)) / (0.5 * SR), 'same')
        lo, hi = int((most - 4) * SR), int(most * SR)
        cut = lo + int(np.argmin(env[lo:hi]))
        f = int(1.5 * SR)
        y = y[:cut].copy()
        y[-f:] *= np.linspace(1, 0, f)[:, None]
        return y
    # (a sting cut before it rings out: a short fade so it does not click)
    if e < len(x) and mono[e - 1] > 10 ** (-40 / 20):
        f = int(0.06 * SR)
        y[-f:] *= np.linspace(1, 0, f)[:, None]
    return y


def main():
    src, out, kind = sys.argv[1], sys.argv[2], sys.argv[3]
    x = decode(src)
    if kind == 'once':
        y = render_once(x, float(sys.argv[4]) if len(sys.argv) > 4 else None)
        write(out, y)
        print(json.dumps({'kind': 'once', 'seconds': round(len(y) / SR, 4), 'start': 0}))
        return
    if kind in ('whole', 'native'):
        y, a, b = render_whole(x) if kind == 'whole' else render_native(x)
        write(out, y)
        seam = float(np.abs(y[int(LEAD * SR) + b - 1] - y[int(LEAD * SR) + a]).max())
        print(json.dumps({'kind': kind, 'start': round(a / SR, 4), 'seconds': round(b / SR, 4), 'song': round(len(x) / SR, 2), 'seam': round(seam, 4)}))
        return
    a, b, beat, sim, corr = find_loop(x)
    y = render_loop(x, a, b)
    write(out, y)
    # (the seam's jump: the sample before the loop's end against the one at its start again, the most it moves in one step)
    seam = float(np.abs(y[int(LEAD * SR) + b - 1] - y[int(LEAD * SR) + a]).max())
    print(json.dumps({'kind': 'loop', 'start': round(a / SR, 4), 'seconds': round(b / SR, 4), 'song': round(len(x) / SR, 2), 'bpm': round(60 / beat, 1), 'match': round(sim, 3), 'phase': round(corr, 3), 'seam': round(seam, 4)}))


if __name__ == '__main__':
    main()
