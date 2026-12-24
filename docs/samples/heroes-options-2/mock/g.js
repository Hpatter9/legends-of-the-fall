// G. The war table's figures: heroes as painted miniatures on the table's own plinths, the band's metal by rank.
import { card } from './card.js';
export default (c) => { const { v, all, add, bg, fig, nm, up, head, chips, pips, owned, not, plea, I, S, btn, raven, stars, sig } = c;
 const metal = (k) => ['iron', 'copper', 'silver', 'gold', 'gold'][stars(k)];
 const piece = (k, x, y, w, on, big = 0) => { const h = w * (big || 1.42), ph = w * .756; return `<div class=a style="left:${x - w * .5}px;top:${y - ph * .55}px;width:${w * 1.45}px;height:${ph * .75}px;z-index:${Math.round(y) - 2};background:radial-gradient(ellipse at 45% 50%,#000d,#0007 48%,transparent 70%)"></div><img class=a src=/w/plinth-${on ? metal(k) : 'iron'}.png style="left:${x - w / 2}px;top:${y - ph}px;width:${w}px;z-index:${Math.round(y)};filter:brightness(${on ? 1.15 : .75})">` + (on ? fig(k, x, y - ph * .57, h, { z: Math.round(y) + 1, f: 'brightness(1.12) contrast(1.05)' }) : `<img class=a src=/art-source/hero-row/veiled.png style="left:${x - h * .27}px;top:${y - ph * .5 - h * .9}px;height:${h * .9}px;z-index:${Math.round(y) + 1};filter:brightness(.72)">`); };
 if (v !== 'tap') {
  bg('/src/art/war-table/table.webp', 'background-size:480px 720px;background-position:50% 0;filter:brightness(.95)');
  add('<img class=a src=/src/art/war-table/map.webp style="left:-14px;top:70px;width:421px;height:640px;object-fit:cover;filter:brightness(.7) saturate(.8);-webkit-mask:linear-gradient(transparent,#000 6%)">');
  add('<div class=f style="background:radial-gradient(ellipse 300px 360px at 40% 46%,#ffb85a22,transparent 60%,#0008)"></div>');
  const list = all ? owned.slice(0, 16) : [...owned, ...not.slice(0, 2)], ys = [212, 362, 513, 666], ws = [76, 78, 80, 82]; let i = 0;
  for (let r = 0; r < 4; r++) for (let j = 0; j < 4; j++, i++) { const k = list[i], on = owned.includes(k), w = ws[r], x = 196.5 + (j - 1.5) * (90 + r * 2.4), y = ys[r];
   add(piece(k, x, y, w, on, 1.29)); 
   if (on) add(nm(k, x, y - 11, { z: 900, in: 1 }) + up(k, x + 14, y - w * 1.74, 23));
   else add(`<div class=nm style="left:${x - 60}px;width:120px;top:${y - 11}px;z-index:900;color:#dcd8cf">${I[k].name} <span style="font-size:12.5px;color:#cfd4ee">${plea(k)}/14</span></div><span class=a style="left:${x + 12}px;top:${y - w * 1.6}px;z-index:901">${raven(24, 1)}</span>`); }
  head('The War Table'); chips(); pips(0, 681, 393, 5, 0);
 } else {
  const k = 'kitsune';
  bg('/src/art/war-table/table.webp', 'background-size:760px 1140px;background-position:46% 34%;filter:brightness(.8)');
  add('<img class=a src=/src/art/war-table/map.webp style="left:-190px;top:-160px;width:900px;transform:rotate(-7deg);filter:brightness(.55) saturate(.8)">');
  add('<div class=f style="background:radial-gradient(ellipse 230px 260px at 50% 40%,#ffc46a44,transparent 60%,#000a)"></div>');
  add(piece('ranger', 48, 236, 96, true) + piece('paladin', 348, 226, 96, true));
  add('<img class=a src=/src/art/war-table/candle.webp style="left:318px;top:300px;width:84px;z-index:320">');
  add(piece(k, 196, 442, 216, true, 1.42)); add(card(c, k, 452)); add(btn('Back', 8, 10, 112, { img: '/src/art/ui/buttons/g-back.webp' }));
 }
};
