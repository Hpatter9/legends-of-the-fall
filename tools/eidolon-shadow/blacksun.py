"""BLACK-SUN: Vaelkhar's call (`blacksun.js`), rendered with its rough sound (the shadow plays' own mixer) as docs/samples/vaelkhar-black-sun/moving-cut.mp4.
          python3 tools/eidolon-shadow/blacksun.py [--sound: the sound alone, over the pictures already drawn]     # after prep_sun.py, prep_range.py and prep_call.py
"""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..')); sys.path.insert(0, os.path.join(ROOT, 'tools/shadow-play'))
import make
W = os.path.join(HERE, 'work'); OUT = os.path.join(ROOT, 'docs/samples/vaelkhar-black-sun/moving-cut.mp4'); F = 'blacksun-call'; L = 9.8
C = dict(length=L, hush=[7.66, 8.14], fade=0.12,
    music=[['solemn', 0, 0, 1.8, 0.6, 0.05, 0.5], ['villain', 5, 1.4, 4.2, 0.7, 0.5, 0.2], ['boss', 12, 5.45, 2.2, 0.65, 0.1, 0.05], ['villain', 10, 8.3, 1.5, 0.5, 0.3, 0.05]],
    cues=[[0.0, 'holyChime-1', 0.45, 0.55], [0.2, 'windGust-1', 0.5, 0.6], [0.3, 'rustle-1', 0.5, 0.6], [0.45, 'shadowHum-2', 0.9, 0.42], [0.95, 'shadowHum-1', 0.8, 0.4],
          *[[round(0.75 + 0.115 * i, 2), f'frostCrack-{1 + i % 2}', 0.28 + 0.02 * i, 0.5 + 0.03 * (i % 4)] for i in range(11)], [1.57, 'bossImpact-1', 0.9, 0.42], [1.6, 'fireWhoosh-1', 0.8, 0.45], [1.9, 'cineWhoosh-1', 0.7, 0.7],                            # the day, and its going
          [2.28, 'runeSlide-1', 0.9, 0.45], [2.34, 'swingHeavy-1', 0.6, 0.35], [2.52, 'shadowHum-2', 0.7, 0.5], [2.82, 'drumHit-1', 1.0, 0.45], [2.83, 'tugSwing-2', 0.4, 0.6],                                                                                    # the eye
          [3.22, 'earthRumble-1', 1.2, 0.42], [3.24, 'wallBreak-1', 0.9, 0.45], [3.75, 'gateBreak-1', 1.0, 0.42], [3.78, 'earthRumble-2', 1.0, 0.45], [4.0, 'deathStone-1', 0.8, 0.55], [4.02, 'wallBreak-2', 0.7, 0.55], [4.1, 'frostShatter-1', 0.4, 0.45], [4.15, 'windGust-2', 1.1, 0.32],
          [4.26, 'deathStone-2', 0.8, 0.5], [4.4, 'wallBreak-1', 0.8, 0.5], [4.55, 'deathStone-1', 0.7, 0.45], [4.59, 'bossImpact-1', 1.0, 0.36], [4.85, 'earthRumble-1', 0.7, 0.5], [5.0, 'windGust-1', 0.6, 0.38],                                             # he stands
          *[c for t, v in ((5.72, 0.8), (5.98, 1.0), (6.24, 1.3)) for c in ([t, 'gateHit-1', v, 0.65], [t + 0.02, 'tugSwing-1', 0.8 * v, 0.7], [t + 0.07, 'hitSword-1', 0.5 * v, 0.6], [t + 0.13, 'hitSword-2', 0.45 * v, 0.55])],
          [6.05, 'bossSkill-1', 0.9, 0.42], [6.24, 'wallBreak-1', 1.0, 0.6], [6.34, 'earthRumble-1', 1.1, 0.5], [6.5, 'boneClatter-1', 0.6, 0.6], [6.6, 'gateBreak-2', 0.7, 0.55],                                                                               # the chains, and his jaws
          [6.42, 'bossImpact-1', 1.1, -1.3], [6.62, 'wallBreak-1', 0.9, -1.45], [7.2, 'cineWhoosh-2', 0.9, -1.1],                                                                                                                                                 # all of it drawn in
          [8.18, 'shadowHum-1', 0.7, 0.5], [8.40, 'gateHit-2', 1.0, 0.5], [8.42, 'crackle-1', 0.7, 0.8], [8.5, 'fireWhoosh-2', 0.6, 0.45], [8.95, 'swingHeavy-2', 1.0, 0.4], [9.12, 'cineWhoosh-1', 0.8, 0.8],
          [9.40, 'slam-1', 1.5, 0.45], [9.40, 'bossImpact-1', 1.2, 0.5], [9.41, 'gateBreak-2', 0.9, 0.55], [9.46, 'fireBoom-1', 1.0, 0.5], [9.55, 'holyChime-1', 0.4, 0.4]])                                                                                   # the blow, and the light
whole, small = (os.path.join(W, F + e) for e in ('-all.mp4', '-small.mp4'))
if '--sound' not in sys.argv:
    n = 4; cut = [round(L * 24 * k) / 24 for k in (0, 0.31, 0.50, 0.68, 1)]; part = [os.path.join(W, f'{F}-{i}.mp4') for i in range(n)]
    ps = [subprocess.Popen(['node', os.path.join(HERE, 'render.mjs'), '--film', F, '--from', str(cut[i]), '--to', str(cut[i + 1]), '--out', part[i]]) for i in range(n)]
    if any([p.wait() for p in ps]): sys.exit('a render failed')
    open(os.path.join(W, F + '.txt'), 'w').write(''.join(f"file '{os.path.basename(p)}'\n" for p in part)); subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', os.path.join(W, F + '.txt'), '-c', 'copy', whole])
    for p in '12': subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', whole, '-c:v', 'libx264', '-preset', 'slower', '-b:v', '3600k', '-pass', p, '-passlogfile', os.path.join(W, F + '-x264'), '-pix_fmt', 'yuv420p', '-an', '-f', 'mp4', small])
d = os.path.join(W, F); os.makedirs(os.path.join(d, 'work'), exist_ok=True); make.sound(d, C, small, OUT); print(OUT, os.path.getsize(OUT), make.loudness(OUT), 'LUFS')
