"""ARMY-BROKEN-FILMS: finishes a film from its frames with EIDOLON-FILM's own finish (`tools/eidolon-film/post.py`: the grade, the
dips at the cuts, the captions in the game's faces, the sound), run as it is with this set's words and sounds (`script.py`) in place of
Askel's, and only the MP4 (H.264 and AAC) made: the films ship as MP4 alone (the brief), so the WebM's two passes are skipped.

Run: python3 tools/army-broken-films/post.py <army> <frames dir> <out dir>       (writes <out dir>/army-broken-<army>.mp4)
"""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import script

army, frames, out = sys.argv[1:4]
film = f'army-broken-{army}'
# (the kit's finish reads its films from a module called `script`: this set's is put there first)
sys.modules['script'] = script
# (frames are rendered under the army's name; the kit looks for them under the film's)
link = os.path.join(frames, film)
if not os.path.exists(link):
    os.symlink(os.path.abspath(os.path.join(frames, army)), link)
_run = subprocess.run


def run(cmd, *a, **kw):
    # (no WebM: its two VP9 passes are skipped, leaving an empty file the kit's size line can read)
    if 'libvpx-vp9' in cmd:
        target = cmd[-1]
        if target.endswith('.webm'):
            open(target, 'wb').close()
        return subprocess.CompletedProcess(cmd, 0)
    return _run(cmd, *a, **kw)


subprocess.run = run
sys.argv = [os.path.join(HERE, '..', 'eidolon-film', 'post.py'), film, frames, out]
# (the line under the warlord sits high in the sky, clear of his figure, on a darker band: the kit lays a line low, at 82% of the height,
#  which here falls across the warlord's robe and reads faintly (the director's note). The kit's file is read and run with that one
#  place changed, never edited)
src = open(sys.argv[0]).read()
for old, new in (('y = h * 0.82 + lift', 'y = h * 0.15 + lift'), ('bd.rectangle([0, top, w, bottom], fill=150)', 'bd.rectangle([0, top, w, bottom], fill=190)')):
    assert old in src, old
    src = src.replace(old, new)
code = compile(src, sys.argv[0], 'exec')
exec(code, {'__name__': '__main__', '__file__': sys.argv[0]})
webm = os.path.join(out, film + '.webm')
if os.path.exists(webm) and os.path.getsize(webm) == 0:
    os.remove(webm)
