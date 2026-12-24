// E. The campfire: the strongest five round the fire at dusk, the rest of the warband at the tents behind.
import { card } from './card.js';
export default (c) => { const { v, all, add, bg, fig, nm, up, head, chips, pips, owned, not, plea, I, S, btn } = c;
 const fire = (x, y, w, z) => `<div class=a style="left:${x - w * 1.9}px;top:${y - w * 1.55}px;width:${w * 3.8}px;height:${w * 2.7}px;z-index:${v === "tap" ? z - 1 : 346};background:radial-gradient(#ffb24ccc,#ff7a2466 28%,#ff5a1022 52%,transparent 68%);mix-blend-mode:screen"></div><div class=a style="left:${x - w / 2}px;top:${y - w * .86}px;width:${w}px;height:${w}px;z-index:${z};background:url(/src/art/fx/royal/fire.webp) ${-w}px ${-5 * w}px/400% 700%"></div>`;
 const tent = (n, x, y, w, z, f = '') => `<img class=a src=/w/${n}.png style="left:${x - w / 2}px;bottom:${700 - y}px;width:${w}px;z-index:${z};filter:brightness(.8) ${f}">`;
 const back = (k, x, y, h) => add(fig(k, x, y, h, { f: 'brightness(.86) saturate(.92)', lit: 'linear-gradient(0deg,#ff9a3c,#ffb45a66 60%,transparent)' }));
 const from = (d) => `linear-gradient(${d}deg,#ffb84e,#ff9a3c88 42%,#1a1430cc 88%)`;
 if (v !== 'tap') {
  add('<div class=f style="background:#171a33"></div>');bg('/src/art/cine/land-plains.webp', 'background-size:auto 760px;background-position:64% 0;top:26px;filter:brightness(1.12) saturate(1.05);-webkit-mask:linear-gradient(transparent,#000 60px)');
  add('<div class=f style="background:linear-gradient(#1a103000 30%,#0c081866)"></div>');
  head('The Camp'); chips();
  if (all) { // (further along the camp: fifteen a stretch, by their own small fires)
   add(tent('tentC', 46, 236, 118, 232) + tent('tentA', 196, 206, 76, 206) + tent('tentC', 346, 232, 118, 228).replace('style="', 'style="transform:scaleX(-1);') + tent('tentC', 120, 420, 124, 400) + tent('tentB', 292, 404, 92, 398) + tent('rackA', 374, 420, 62, 400) + tent('pot', 24, 420, 60, 400));
   for (let r = 0; r < 3; r++) for (let j = 0; j < 5; j++) { const k = owned[5 + r * 5 + j], x = [46, 120, 196, 272, 348][j] + (r % 2 ? -6 : 4), y = [246, 432, 624][r], h = [112, 126, 142][r]; add(fig(k, x, y, h, { lit: 'linear-gradient(0deg,#ff9a3c,#ffb45a66 60%,transparent)' }) + nm(k, x, y, { z: 990 }) + up(k, x + 16, y - h - 6, 22)); }
   return pips(0, 677, 393, 6, 1, 'Along the camp');
  }
  const rest = owned.slice(5, 14);
  add(tent('tentC', 40, 226, 112, 222) + tent('tentA', 146, 200, 70, 200) + tent('tentC', 350, 220, 112, 216).replace('style="', 'style="transform:scaleX(-1);') + tent('tentB', 236, 198, 66, 198) + tent('rackA', 28, 336, 54, 300) + tent('pot', 372, 334, 52, 300));
  rest.slice(0, 4).forEach((k, i) => { const x = [92, 160, 230, 298][i]; back(k, x, 212, 84); add(nm(k, x, 212, { z: 640, in: 1 }) + up(k, x + 14, 126, 20)); });
  rest.slice(4).forEach((k, i) => { const x = [44, 119, 196, 274, 350][i]; back(k, x, 326, 92); add(nm(k, x, 326, { z: 640, in: 1 }) + up(k, x + 14, 234, 20)); });
  const P = [[196, 492, 142, 180], [106, 528, 156, 100], [286, 528, 156, 260], [54, 640, 186, 80], [338, 640, 186, 280]];
  add(`<div class=f style="background:radial-gradient(ellipse 230px 170px at 196px 600px,#ff9a3a88,#ff7a2433 55%,transparent);mix-blend-mode:screen;z-index:340"></div>`);
  [0, 1, 2, 3, 4].forEach((o) => { const k = owned[o], [x, y, h, d] = P[o]; add(fig(k, x, y, h, { lit: from(d === 180 ? 0 : d), blend: 'soft-light', f: 'brightness(1.1)' }) + nm(k, x, y + 1, { z: 990 }) + up(k, x + (o === 3 ? 20 : o === 4 ? -46 : 24), y - h - 2)); });
  add(fire(196, 652, 158, 645));
  add(`<span class=a style="left:347px;top:147px;z-index:216">${c.raven(22, 1)}</span>`);
  pips(0, 677, 393, 1, 0, 'Your five, at the fire');
 } else {
  const k = 'knight'; bg('/src/art/cine/land-plains.webp', 'background-size:auto 1000px;background-position:62% 0;top:-60px;filter:brightness(1.05)');
  add('<div class=f style="background:linear-gradient(#0a0608aa,transparent 20%,transparent 55%,#0a0608cc 78%)"></div>');
  add(tent('tentC', 330, 230, 170, 200).replace('style="', 'style="transform:scaleX(-1);'));
  [['samurai', 40, 262, 170], ['archer', 352, 300, 170]].forEach(([q, x, y, h]) => add(fig(q, x, y, h, { f: 'brightness(.62) saturate(.8)', lit: from(100) })));
  add(`<div class=f style="background:radial-gradient(ellipse 260px 230px at 316px 430px,#ff9a3a99,#ff7a2433 55%,transparent);mix-blend-mode:screen;z-index:301"></div>`);
  add(`<div class=a style="left:-8px;top:14px;width:320px;height:480px;z-index:400"><img src=/src/art/heroes/${k}-portrait.webp style="height:480px;filter:drop-shadow(0 6px 10px #000a) brightness(1.04)"><div class=f style="-webkit-mask:url(/src/art/heroes/${k}-portrait.webp) 0 0/100% 100%;background:linear-gradient(-80deg,#ffb048,#ff9a3c55 40%,#1a143088 85%);mix-blend-mode:soft-light"></div></div>`);
  add(fire(326, 474, 168, 410));
  add(card(c, k, 452));
  add(btn('Back', 8, 10, 112, { img: '/src/art/ui/buttons/g-back.webp' }));
 }
};
