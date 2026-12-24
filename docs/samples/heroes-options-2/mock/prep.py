# The pieces cut from the game's own paintings for the pictures: the page's bars, the hall's arch with its wall taken out, camp pieces, plinths in their
# metals. python prep.py WORK
import cv2, sys, numpy as np
W = sys.argv[1] + '/'; rd = lambda f: cv2.imread(f, cv2.IMREAD_UNCHANGED)
c = rd(W + 'cur.png'); cv2.imwrite(W + 'top.png', c[:170]); cv2.imwrite(W + 'tabs.png', c[1570:])
# the arch
h = rd('art-source/castle-remake/throne-hall.png')[:, :, :3]; hh = cv2.cvtColor(h, cv2.COLOR_BGR2BGRA).astype('float32')
yy, xx = np.mgrid[0:h.shape[0], 0:h.shape[1]].astype('float32'); r = 235.7; sp = 285
inside = np.where(yy > sp, (xx > 594) & (xx < 946), (np.hypot(xx - 829.7, yy - sp) < r) & (np.hypot(xx - 710.3, yy - sp) < r) & (yy > 40)) & (yy < 556)
m = cv2.GaussianBlur(inside.astype('float32'), (0, 0), 1.2); arch = hh.copy(); arch[:, :, 3] *= 1 - m; cv2.imwrite(W + 'arch.png', arch[0:556, 545:995].astype('uint8')); cv2.imwrite(W + 'hole.png', (np.dstack([m * 255] * 4))[0:556, 545:995].astype('uint8'))
cv2.imwrite(W + 'ledge.png', h[556:592, 545:995]); cv2.imwrite(W + 'stonewall.png', h[290:550, 600:940])
# camp pieces
def cut(src, x0, y0, x1, y1, out):
    a = rd(src)[y0:y1, x0:x1]; ys, xs = np.where(a[:, :, 3] > 20); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; cv2.imwrite(W + out, a); print(out, a.shape)
P = 'art-source/assault/orc/orc-10-camp-props.png'; Q = 'art-source/assault/orc/orc-09-camp.png'
cut(P, 0, 0, 256, 256, 'tentA.png'); cut(P, 256, 0, 512, 256, 'tentB.png'); cut(P, 768, 512, 1024, 768, 'fireA.png'); cut(P, 0, 768, 256, 1024, 'rackA.png'); cut(Q, 0, 0, 512, 512, 'tentC.png')
cut('art-source/assault/yokai/yok-10-props.png', 512, 512, 768, 768, 'pot.png')
# the plinth: the brass "?" lifted off its base, the wood mended over, and the brass graded to copper, silver and gold
p = rd('art-source/war-table/mystery.png'); cv2.imwrite(W + 'mys.png', p); print(p.shape)
