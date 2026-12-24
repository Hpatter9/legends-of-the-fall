// I. The castle's rooms: the keep cut open, each hero at home by class; the Rookery at the top holds those still to win.
import { card } from './card.js';
export default (c) => { const { v, all, add, bg, fig, nm, up, head, chips, pips, owned, near, not, plea, I, S, btn, raven, sig, D } = c;
 const A = '/src/art/', R = [
  ['Rookery', [], 0, 0, 158, 0], ['Battlements', ['marksman', 'gunner'], 166, 0, 227, `${A}castle-remake/barracks.webp) 0 26%/227px auto`],
  ['Chapel', ['warden', 'support'], 0, 1, 236, `${A}hall/sanctum.png) 50% 58%/236px auto`], ['Library', ['caster', 'arcanist'], 244, 1, 149, `${A}castle-remake/library.webp) 58% 78%/192px auto`],
  ['Armoury', ['guardian', 'bulwark'], 0, 2, 188, `${A}castle-remake/armoury.webp) 60% 96%/192px auto`], ['Sword hall', ['blade', 'assassin'], 196, 2, 197, `/art-source/castle-remake/throne-hall.png) 12% 40%/330px auto`],
  ['Tavern', ['trickster'], 0, 3, 200, `/art-source/tavern/living/room.png) 50% 30%/200px auto`], ['Stables', ['vanguard', 'beast'], 208, 3, 185, `${A}castle-remake/stable.webp) 50% 92%/192px auto`]];
 const Y0 = 83, H = 141, P = 152;
 if (v !== 'tap') {
  add('<div class=f style="background:url(/w/stonewall.png) 0 0/170px;filter:brightness(.95)"></div>');
  for (const [name, cl, x, r, w, pic] of R) { const y = Y0 + r * P, z = 10, fl = y + H - 17;
   const mine = owned.filter((k) => cl.includes(I[k].cls)), of = D.kinds.filter((k) => cl.includes(I[k].cls)).length;
   add(`<div class=a style="left:${x}px;top:${y}px;width:${w}px;height:${H}px;overflow:hidden;z-index:${z};box-shadow:0 0 0 1.5px #0c0a09,0 0 7px 2px #000b"><div class=f style="background:${pic ? `url(${pic}` : `url(${A}rookery-tower/backdrop.webp) 50% 27%/158px auto`};${name === 'Sword hall' ? 'filter:brightness(1.5)' : ''}"></div>${pic ? '' : `<div class=a style="left:44px;top:8px;width:73px;height:75px;border-radius:50% 50% 0 0/52% 52% 0 0;background:url(${A}rookery-tower/sky.webp) 50% 20%/110px auto;box-shadow:inset 0 0 8px #000c"></div>`}<div class=f style="background:linear-gradient(#0b0806bb,transparent 24%,transparent 62%,#0b0806aa)"></div><div class=f style="box-shadow:inset 0 0 22px #000c"></div></div>`);
   add(`<div class=a style="left:${x + 6}px;top:${y + 3}px;width:${w - 12}px;z-index:700;display:flex;align-items:center;gap:4px;font:700 14px Aleg;color:#f8e6b4;text-shadow:0 1px 2px #000,0 0 4px #000">${cl.map((s) => sig(s, 17)).join('')}<span>${name}</span><span style="margin-left:auto;font-size:13px;color:#e6dcc2">${pic ? `${mine.length}/${of}` : ''}</span></div>`);
   if (!pic) { add([[24, 60, 0], [104, 60, 1], [120, 34, 2], [18, 34, 3]].map(([a, b, f]) => `<span class=a style="left:${x + a - 6}px;top:${y + b - 14}px;z-index:30">${raven(23, f)}</span>`).join('') + (all ? '' : [0, 1].map((i) => `<div class=nm style="left:${x + 4 + i * 76}px;top:${y + 91}px;width:74px;z-index:600">${I[near[i]].name}<small>${plea(near[i])}/14</small></div>`).join(''))); add(`<div class=a style="left:${x}px;top:${y + 122}px;width:${w}px;text-align:center;font:700 13px Aleg;color:#dfe4ff;text-shadow:0 1px 2px #000,0 0 3px #000;z-index:601">${all ? 'All have answered' : '56 to win'}</div>`); continue; }
   const n = Math.min(mine.length, w > 215 ? 4 : w > 180 ? 3 : 2), h = 97; mine.slice(0, n).forEach((k, i) => { const fx = x + w * (i + .5) / n + (n === 1 ? 14 : 0), fy = fl - (n > 2 && i % 2 ? 0 : 0); add(fig(k, fx, fy, h, { z: 100 + i, f: 'brightness(1.08)' }) + nm(k, fx, fl + 1, { z: 650, in: 1 }) + up(k, Math.min(fx + 12, x + w - 23), fl - h - 3, 21, 660)); });
  }
  for (let r = 0; r < 4; r++) add(`<div class=a style="left:0;top:${Y0 + r * P + H}px;width:393px;height:${P - H + 1}px;background:url(/w/ledge.png) 0 0/150px 100%;filter:brightness(1.35);z-index:640;box-shadow:0 3px 5px #000a"></div>`);
  head('The Keep'); chips();
 } else {
  const k = 'kunoichi'; bg('/art-source/tavern/living/room.png', 'background-size:auto 640px;background-position:58% 0;top:-20px;filter:brightness(.92)');
  add('<div class=f style="background:linear-gradient(#0004,transparent 25%,transparent 55%,#000b 80%)"></div>');
  add(fig('kitsune', 338, 392, 176, { f: 'brightness(.8)' }));
  add(`<img class=a src=${A}heroes/${k}-portrait.webp style="left:170px;transform:translateX(-50%);top:14px;height:540px;z-index:500;filter:drop-shadow(0 5px 12px #000c)">`);
  add(card(c, k, 452)); add(btn('Tavern', 8, 10, 126, { img: A + 'ui/buttons/g-back.webp' }));
 }
};
