"""INTRO-SHADOW: a contact sheet of a film, so many frames a second, for looking hard at it.

    python3 tools/intro-shadow/sheet.py film.mp4 sheet.jpg [fps=4] [cols=12] [from] [to]
"""
import subprocess, sys
src, out = sys.argv[1], sys.argv[2]
fps = sys.argv[3] if len(sys.argv) > 3 else '4'
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 12
cut = (['-ss', sys.argv[5]] if len(sys.argv) > 5 else []) + (['-to', sys.argv[6]] if len(sys.argv) > 6 else [])
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]))
if len(sys.argv) > 6: dur = float(sys.argv[6]) - float(sys.argv[5])
rows = -(-int(dur * float(fps) + 0.5) // cols)
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', *cut, '-i', src, '-vf', f'fps={fps},scale=180:-1,tile={cols}x{rows}', '-frames:v', '1', '-q:v', '3', out])
print(out, cols, rows)
