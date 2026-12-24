"""The brass frame with its leather cut out, so a painting shows through it. frame.py WORK"""
import sys, cv2, numpy as np
im = cv2.imread('src/art/ui/hero-brass-frame.png', -1)
if im.shape[2] == 3: im = np.dstack([im, np.full(im.shape[:2], 255, 'uint8')])
H, W = im.shape[:2]; Y = cv2.GaussianBlur(cv2.cvtColor(im[:, :, :3], cv2.COLOR_BGR2GRAY), (0, 0), 3)
dark = (Y < 62).astype('uint8'); dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((9, 9), 'uint8')); n, lab = cv2.connectedComponents(dark); m = (lab == lab[H // 2, W // 2]).astype('uint8')
cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE); m = np.zeros_like(m); cv2.drawContours(m, [max(cs, key=cv2.contourArea)], -1, 1, -1)
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((41, 41), 'uint8')); ys, xs = np.where(m); print('opening', xs.min() / W, xs.max() / W, ys.min() / H, ys.max() / H, im.shape)
a = im[:, :, 3] * (1 - cv2.GaussianBlur(m.astype('float32'), (0, 0), 1.5)); im[:, :, 3] = a.astype('uint8'); cv2.imwrite(f'{sys.argv[1]}/frame.png', im); cv2.imwrite(f'{sys.argv[1]}/frame-hole.png', np.dstack([im[:, :, :3] * 0 + 255, cv2.GaussianBlur(cv2.dilate(m, np.ones((9, 9), 'uint8')) * 255, (0, 0), 1)]))
