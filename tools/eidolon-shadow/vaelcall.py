"""EIDOLON-CALLS: Vaelkhar's three calls in his own glass (`vaelcall.js`), rendered with their sound into docs/samples/eidolon-calls-3/ (the sound by the shadow plays' own mixer).
          python3 tools/eidolon-shadow/vaelcall.py [hunt|king|last ...]    # after prep_night.py and prep_call.py
"""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..')); sys.path.insert(0, os.path.join(ROOT, 'tools/shadow-play'))
import make
W = os.path.join(HERE, 'work'); OUT = os.path.join(ROOT, 'docs/samples/eidolon-calls-3')
FILMS = {
    'hunt': dict(length=10.0, music=[['solemn', 0, 0, 1.6, 0.4, 0.1, 0.5], ['villain', 5, 1.3, 5.0, 0.75, 0.4, 0.2], ['boss', 12, 6.3, 1.35, 0.5, 0.05, 0.15], ['villain', 10, 8.4, 1.6, 0.5, 0.3, 0.5]],
        cues=[[0.05, 'frostCrack-1', 0.4, 0.6], [0.45, 'frostCrack-1', 0.4, 0.55], [0.85, 'frostCrack-2', 0.4, 0.55], [1.2, 'frostCrack-1', 0.4, 0.5], [0.1, 'steps-1', 0.35], [1.35, 'shadowHum-2', 0.9, 0.45], [1.45, 'bossImpact-1', 0.7, 0.4], [2.0, 'runeSlide-1', 0.6, 0.6], [2.05, 'boneClatter-1', 0.6, 0.6],
              *[[round(h, 2), f'hitSword-{1 + n % 3}', 0.75, 0.6] for n, h in enumerate((2.35, 2.65, 2.95, 3.25, 3.55, 3.85, 4.15))], *[[round(h + 0.22, 2), 'gateHit-1', 0.5, 0.9] for h in (2.35, 2.95, 3.55, 4.15)], [2.7, 'boneClatter-1', 0.6, 0.7], [3.4, 'boneClatter-1', 0.6, 0.65], [4.3, 'boneClatter-1', 0.8, 0.8], [4.5, 'tugSwing-2', 0.6, 0.7],
              [5.33, 'gateHit-1', 1.1, 0.65], [5.35, 'tugSwing-1', 0.8, 0.7], [5.4, 'earthRumble-1', 0.8, 0.6], [6.35, 'cineWhoosh-1', 1.0, 0.5], [6.6, 'gateBreak-1', 0.8, 0.5], [6.9, 'frostShatter-1', 0.6, 0.6], [7.45, 'slam-1', 1.0, 0.5], [7.95, 'poisonHiss-1', 0.4, 0.8], [8.38, 'shadowHum-2', 0.8, 0.4], [8.75, 'fireWhoosh-1', 0.8, 0.5]]),
    'king': dict(length=9.6, music=[['battle', 20, 0, 2.1, 0.45, 0.1, 0.1], ['villain', 5, 2.9, 3.6, 0.8, 0.5, 0.15], ['villain', 10, 7.6, 1.9, 0.5, 0.4, 0.5]],
        cues=[[0.0, 'steps-1', 0.7], [0.0, 'drumHit-1', 0.5, 0.8], [0.6, 'steps-2', 0.7], [0.75, 'drumHit-2', 0.5, 0.8], [1.2, 'steps-1', 0.7], [1.5, 'drumHit-1', 0.5, 0.8], [1.8, 'steps-2', 0.7], [2.05, 'cineHit-1', 0.4, 0.5], [2.4, 'steps-1', 0.5], [3.0, 'windGust-1', 0.6, 0.5], [3.1, 'rustle-1', 0.5, 0.5], [3.6, 'shadowHum-1', 0.8, 0.5],
              [4.3, 'windGust-2', 0.9, 0.4], [4.4, 'swingHeavy-1', 0.6, 0.35], [5.05, 'bossImpact-1', 0.7, 0.4], [5.9, 'cineWhoosh-2', 0.7, 0.45], [6.45, 'swingHeavy-2', 0.9, 0.5], [6.72, 'slam-1', 1.3, 0.45], [6.73, 'gateBreak-2', 0.9, 0.5], [6.78, 'boneClatter-1', 1.0, 0.7], [6.95, 'deathThud-1', 0.8, 0.8], [7.05, 'hitSword-2', 0.4, 0.7], [7.75, 'fireWhoosh-1', 0.8, 0.5], [7.9, 'shadowHum-2', 0.7, 0.4]]),
    'last': dict(length=9.8, music=[['villain', 0, 0, 3.4, 0.55, 0.1, 0.6], ['villain', 5, 3.3, 2.5, 0.7, 0.4, 0.2], ['boss', 12, 5.95, 1.7, 0.7, 0.1, 0.1], ['solemn', 0, 8.0, 1.8, 0.45, 0.3, 0.6]],
        cues=[[0.2, 'swingHeavy-1', 0.7, 0.35], [0.3, 'steps-1', 0.7, 1.3], [0.8, 'steps-2', 0.7, 1.3], [1.1, 'windGust-1', 0.8, 0.45], [1.3, 'swingHeavy-2', 0.7, 0.35], [1.5, 'steps-1', 0.7, 1.3], [2.0, 'steps-2', 0.7, 1.3], [2.4, 'swingHeavy-1', 0.8, 0.35], [2.6, 'steps-1', 0.6, 1.2], [3.3, 'windGust-2', 0.8, 0.4], [3.5, 'earthRumble-1', 0.6, 0.5], [4.0, 'bossImpact-1', 0.8, 0.4], [4.05, 'shadowHum-2', 0.8, 0.45],
              [5.95, 'fireWhoosh-1', 1.0, 0.5], [6.1, 'fireBoom-1', 0.7, 0.5], [6.5, 'crackle-1', 0.8], [6.7, 'fireWhoosh-3', 0.8, 0.5], [7.05, 'frostShatter-1', 1.0, 0.8], [7.1, 'gateBreak-1', 0.9, 0.7], [7.25, 'frostShatter-1', 0.8, 0.65], [7.6, 'fireBoom-1', 1.0, 0.4], [8.3, 'windGust-1', 0.5, 0.4], [8.4, 'fireWhoosh-1', 0.5, 0.5]]),
}
for name in sys.argv[1:] or FILMS:
    c = FILMS[name]; L = c['length']; f = 'vaelcall-' + name; n = 4; cut = [round(L * 24 * i / n) / 24 for i in range(n + 1)]; part = [os.path.join(W, f'{f}-{i}.mp4') for i in range(n)]
    ps = [subprocess.Popen(['node', os.path.join(HERE, 'render.mjs'), '--film', f, '--from', str(cut[i]), '--to', str(cut[i + 1]), '--out', part[i]]) for i in range(n)]
    if any([p.wait() for p in ps]): sys.exit('a render failed')
    open(os.path.join(W, f + '.txt'), 'w').write(''.join(f"file '{os.path.basename(p)}'\n" for p in part)); whole, small = (os.path.join(W, f + e) for e in ('-all.mp4', '-small.mp4'))
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', os.path.join(W, f + '.txt'), '-c', 'copy', whole])
    for p in '12': subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', whole, '-c:v', 'libx264', '-preset', 'slower', '-b:v', '2600k', '-pass', p, '-passlogfile', os.path.join(W, f + '-x264'), '-pix_fmt', 'yuv420p', '-an', '-f', 'mp4', small])
    d = os.path.join(W, f); os.makedirs(os.path.join(d, 'work'), exist_ok=True); out = os.path.join(OUT, f'vaelkhar-glass-{name}.mp4'); make.sound(d, c, small, out); print(out, os.path.getsize(out), make.loudness(out), 'LUFS', flush=True)
