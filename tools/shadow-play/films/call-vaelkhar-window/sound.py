#!/usr/bin/env python3
"""CALL-VAELKHAR-WINDOW: his voice, and the drop under the burst, into roar.opus and sub.opus beside this (python3 -I tools/shadow-play/films/call-vaelkhar-window/sound.py). The roar is laid from CC0 packs the
game credits already (tools/cc0-sounds/sources.mjs: `roar`, Deep monster roar by trazzz123; `creature`, 80 CC0 creature SFX by rubberduck); `node tools/cc0-sounds/fetch.mjs` puts them in the cache. The drop is a falling
sine, made here."""
import os, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); C = os.path.join(HERE, '..', '..', '..', '..', 'out/cc0-sounds/cache'); go = lambda *a: subprocess.check_call(['ffmpeg', '-v', 'error', '-y', *a])
slow = lambda k: f'aformat=channel_layouts=stereo:sample_rates=48000,asetrate={round(48000 * k)},aresample=48000'
go('-i', C + '/roar/monster_roar.wav', '-i', C + '/roar/monster_roar.wav', '-i', C + '/creature/monster_04.ogg', '-i', C + '/creature/monster_07.ogg', '-filter_complex',
   f"[0]{slow(0.86)},atrim=0.12:3.4,asetpts=PTS-STARTPTS[a];[1]{slow(0.56)},atrim=0.2:3.4,asetpts=PTS-STARTPTS,volume=0.8[b];[2]{slow(0.42)},volume=0.7,lowpass=2600[c];[3]{slow(0.5)},volume=0.55,adelay=140|140,lowpass=3200[d];"
   "[a][b][c][d]amix=inputs=4:normalize=0,volume=1.6,asoftclip=type=tanh,equalizer=f=90:t=q:w=1:g=4,afade=t=in:d=0.02,afade=t=out:st=2.2:d=0.9,atrim=0:3.1,alimiter=limit=0.9:level=false[o]", '-map', '[o]', '-c:a', 'libopus', '-b:a', '96k', HERE + '/roar.opus')
# (from 88 Hz down to 27, a little of its octave over it, so that a phone's small speaker has something of it too)
F = '2*PI*(27*t+61*(1-exp(-3.2*t))/3.2)'
go('-f', 'lavfi', '-i', f"aevalsrc='tanh(1.7*sin({F}))*0.75*exp(-1.5*t)+0.3*sin(2*{F})*exp(-2.6*t)':s=48000:d=1.9", '-af', 'afade=t=in:d=0.004,afade=t=out:st=1.4:d=0.5', '-ac', '2', '-c:a', 'libopus', '-b:a', '64k', HERE + '/sub.opus')
