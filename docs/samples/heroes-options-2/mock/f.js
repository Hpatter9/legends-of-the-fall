// F. The windows: a cathedral wall, a leaded window a hero; one not yet won stands dark, leads only.
import { card } from './card.js';
export default (c) => { const { v, all, add, bg, nm, up, head, chips, pips, owned, not, plea, I, S, btn, raven, sig } = c;
 // (a window: the hall's own painted arch round the glass, the glass's light on its stone)
 const win = (k, x, y, w, on, g, q = {}) => { const s = w / 450, H = 556 * s, u = `/w/glass-${g}-${k}.png`; return `<div class=a style="left:${x}px;top:${y}px;width:${w}px;height:${H + 36 * s}px">
  <div class=a style="left:${46 * s}px;top:${50 * s}px;width:${358 * s}px;height:${508 * s}px;background:url(${u}) 50% 50%/cover;-webkit-mask:url(/w/hole.png) ${-46 * s}px ${-50 * s}px/${w}px ${H}px no-repeat"></div>
  <img class=a src=/w/arch.png style="left:0;top:0;width:${w}px;height:${H}px;filter:brightness(${on ? 1.2 : .95}) ${on ? '' : 'saturate(.5)'}"><img class=a src=/w/ledge.png style="left:0;top:${H}px;width:${w}px;height:${36 * s}px;filter:brightness(${on ? 1.05 : .9})">
  ${on ? `<div class=f style="background:url(${u}) 50% 60%/160% 130%;mix-blend-mode:color-dodge;opacity:.34;filter:blur(${16 * s}px);-webkit-mask:url(/w/arch.png) 0 0/${w}px ${H}px no-repeat"></div>` : ''}</div>`; };
 const cols = { guardian: '#5a94ff', bulwark: '#e09040', blade: '#ff5a4a', marksman: '#5ade92', gunner: '#ffc04a', caster: '#c070ff', arcanist: '#6ac0ff', support: '#ffd470', beast: '#ff8a3a', assassin: '#a080ff', trickster: '#ff70b0', warden: '#5ae0b0', vanguard: '#5ac0f0' };
 add('<div class=f style="background:url(/w/stonewall.png) 0 0/170px;filter:brightness(.8)"></div>');
 if (v !== 'tap') {
  const W = 98.5, rows = 4, list = all ? owned : [...owned, ...not]; let i = 0;
  for (let r = 0; r < rows; r++) for (let j = 0; j < 4; j++, i++) { const k = list[i], on = owned.includes(k), x = -.5 + j * W, y = 80 + r * 147;
   add(win(k, x, y, W, on, on ? 'list' : 'dark'));
   if (on) add(`<div class=a style="left:${x - 6}px;top:${y + 118}px;width:${W + 12}px;height:34px;background:radial-gradient(ellipse at 50% 0,${cols[I[k].cls]}cc,transparent 70%);mix-blend-mode:screen"></div>` + nm(k, x + W / 2, y + 123, { z: 600 }).replace('<small>', '<small style="margin-top:-1px">') + up(k, x + W - 29, y + 5, 25));
   else add(`<div class=nm style="left:${x}px;width:${W}px;top:${y + 123}px;color:#b9bccb;z-index:600">${I[k].name}<small style="color:#aeb4d6">${plea(k)} of 14 pleas</small></div><span class=a style="left:${x + W / 2 - 15}px;top:${y + 92}px;z-index:610">${raven(28, i % 4)}</span>`); }
  head('The Windows'); chips(); pips(0, 681, 393, 5, 0, all ? '' : '');
 } else {
  const k = 'archer', w = 372, x = 10;
  add(win(k, x, 6, w, true, 'big'));
  add(`<div class=f style="background:linear-gradient(178deg,transparent 58%,${cols[I[k].cls]}55 75%,transparent);mix-blend-mode:screen"></div>`);
  add(card(c, k, 452)); add(btn('Back', 8, 10, 112, { img: '/src/art/ui/buttons/g-back.webp' }));
 }
};
