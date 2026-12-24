# Where each hero's face is on its painted cut-out: the party face is a crop of a painting, found again by its likeness.
import cv2, json, sys, glob, os, numpy as np
out = {}
for f in sorted(glob.glob('src/art/party-faces/*.webp')):
    k = os.path.basename(f)[:-5]
    if k.startswith('awakened'): continue
    t = cv2.imread(f, cv2.IMREAD_UNCHANGED); best = {}
    for name, path in (('portrait', f'src/art/heroes/{k}-portrait.webp'), ('art', f'src/art/heroes/{k}.webp')):
        p = cv2.imread(path, cv2.IMREAD_UNCHANGED)
        b = None
        g = p[:, :, :3].astype('float32')
        if p.shape[2] == 4: a = p[:, :, 3:] / 255.; g = (g * a).astype('float32')
        g = cv2.resize(g, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
        c = t[12:92, 28:108, :3].astype('float32'); m = None
        if t.shape[2] == 4 and t[:, :, 3].min() < 250: m = np.repeat((t[12:92, 28:108, 3:] > 200).astype('float32'), 3, 2); c = c * m
        for s in np.linspace(.4, 2.4, 41):
            tt = cv2.resize(c, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
            if tt.shape[0] >= g.shape[0] or tt.shape[1] >= g.shape[1]: continue
            r = cv2.matchTemplate(g, tt, cv2.TM_CCOEFF_NORMED); _, v, _, l = cv2.minMaxLoc(r)
            if b is None or v > b[0]: b = (v, (l[0] + tt.shape[1] / 2) * 2, (l[1] + tt.shape[0] / 2) * 2, tt.shape[0] * 2)
        best[name] = [round(float(x), 2) for x in b]
    out[k] = best
json.dump(out, open(sys.argv[1] + '/faces.json', 'w')); 
for k, b in out.items(): print(k, b)
