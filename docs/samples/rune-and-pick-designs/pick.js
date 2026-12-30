// Design mock-ups only (not game code): three ways to pick the first heroes, at any moment `t` (seconds) of the first one. The windows are
// the Heroes screen's own glass (claude/hero-windows), drawn beforehand; the loft, ravens, letters and seals are the Rookery's paintings.
window.P = (() => {
  const A = (p) => `/m/src/art/${p}`, W = (k, how = '') => `/m/win/${k}${how}.png`;
  const H = {
    paladin: ['Karim', 'Paladin', 'Takes his friends’ wounds', 'My pack is on my shoulder. Show me who stands in the front rank, and I will take my place beside them.'],
    knight: ['Kwame', 'Knight', 'Holds the foes back', 'The young ones have the gate now. I set out in the morning. Put me where the blow will land.'],
    minotaur: ['Asterion', 'Minotaur', 'Slams foes into walls', 'I will come. I will sleep outside, under the sky. But if they try to shut you in, I know what to do with a wall.'],
    mercenary: ['Kian', 'Mercenary', 'Hunts the strongest foe', ''], beastmaster: ['Itzel', 'Beastmaster', 'Calls a wolf pack', ''], banneret: ['Isolde', 'Banneret', 'Charges with the standard', ''],
    cleric: ['Selam', 'Cleric', 'Heals with every bolt', ''], ranger: ['Inti', 'Ranger', 'Sets snares, shoots far', ''], inquisitor: ['Soraya', 'Inquisitor', 'Chains and burns', ''],
  };
  const css = `
  #mock { position: fixed; inset: 0; z-index: 9999; overflow: hidden; background: #0d1018; color: #f1ead9; font: 400 15px/1.35 var(--body); text-align: center; }
  #mock * { box-sizing: border-box; }
  .pS { position: absolute; inset: 0; } .pS > * { position: absolute; }
  .pLoft { inset: 0; background: url(${A('rookery-tower/wall.webp')}) 50% 0 / auto 100%; }
  .pSky { left: 0; right: 0; top: 0; height: 62%; background: url(${A('rookery-tower/sky.webp')}) center / cover; }
  .pStone { inset: 0; background: linear-gradient(#0006, #0000 30%, #000a), url(/m/hw/wall.webp) 0 0 / 252px; }
  .pHead { left: 14px; right: 14px; top: 20px; text-shadow: 0 2px 5px #000, 0 0 12px #000; } .pHead h2 { margin: 0; font: 400 27px/1.15 var(--display); color: #f2dc9f; } .pHead p { margin: 4px 0 0; font-size: 16px; color: #f4ead2; }
  .pWin { background: center / 100% 100% no-repeat; } .pWin i { position: absolute; inset: 0; background: center / 100% 100% no-repeat; }
  .pName { text-shadow: 0 1px 3px #000, 0 0 6px #000; } .pName b { display: block; font: 700 17px/1.15 var(--body); color: #fff4d6; } .pName small { font-size: 13.5px; color: #e6dcc4; display: block; line-height: 1.2; }
  .pPaper { border: 16px solid #0000; border-image: url(${A('ravens/letter-paper.webp')}) 34 fill / 16px / 5px; color: #2e2010; padding: 0 3px; } .pPaper q { display: block; quotes: none; font: italic 400 17px/1.35 Georgia, serif; } .pPaper b { display: block; margin-top: 5px; font: 700 15.5px/1.2 var(--body); color: #6b1717; }
  .pGo { left: 14px; right: 14px; bottom: 16px; } .pGo button { width: 100%; }
  .pBird { width: 104px; height: 104px; background-size: 800% 100%; } .pPerch { width: 86px; height: 86px; background: url(${A('ravens/raven-perch.webp')}) 0 0 / 400% 100%; }
  .pLet { background: url(${A('ravens/letter-sealed.webp')}) center / contain no-repeat; filter: drop-shadow(0 4px 6px #000a); }
  .pTap { width: 46px; height: 46px; border-radius: 50%; border: 3px solid #fff; background: #ffffff44; }
  .pRole { font: 700 14px/1.2 var(--body); color: #e8c987; text-align: center; text-shadow: 0 1px 3px #000; }
  .pDots { display: flex; justify-content: center; gap: 9px; left: 0; right: 0; } .pDots i { width: 9px; height: 9px; border-radius: 50%; border: 1px solid #d6ad55; } .pDots i.on { background: #ffe08c; }
  .pArrow { font: 400 38px/44px var(--display); color: #ffe9b0; text-shadow: 0 0 6px #000, 0 0 10px #000; width: 34px; }
  `;
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (x) => 1 - (1 - cl(x)) ** 3, mix = (a, b, k) => a + (b - a) * k;
  const box = (x, y, w, h, more = '') => `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;${more}`;
  const go = (t, bottom = 16, off) => `<div class="pGo" style="bottom:${bottom}px"><button class="primary omPrimary"${off ? ' disabled' : ''}>${t}</button></div>`;
  const head = (a, b) => `<div class="pHead"><h2>${a}</h2><p>${b}</p></div>`;
  // a window: dark, and its light let in from the middle out (`k` 0 to 1)
  const win = (k, x, y, w, lit, how = '') => { const h = w * 1.43; return `<div class="pWin" style="${box(x, y, w, h, `background-image:url(${W(k, '-dark')})`)}"><i style="background-image:url(${W(k, how)});clip-path:circle(${(lit * 88).toFixed(1)}% at 50% 46%);opacity:${cl(lit * 3)}"></i></div>`; };
  const name = (k, x, y, w, more = '') => `<div class="pName" style="left:${x}px;top:${y}px;width:${w}px"><b>${H[k][0]}</b><small>${H[k][1]}${more}</small></div>`;
  const F = ['knight', 'paladin', 'minotaur'];

  /** 1: three ravens, three letters. t: 0 the ravens come; 3 a letter tapped; 4.2 its window lights; 6.6 another; 8.8 called; 9.6 the three at the end. */
  const ravens = (t) => {
    const vw = innerWidth, vh = innerHeight, cx = [0.18, 0.5, 0.82].map((f) => f * vw), s = vh / 1536, sill = 868 * s; let o = '';
    const a = cl((4.2 - t) / 0.5), c = cl((t - 9.3) / 0.6), b = 1 - Math.max(a, c);
    if (a > 0) {
      o += `<div class="pS" style="opacity:${a}"><div class="pSky"></div><div class="pLoft"></div>${head('The ravens are back', '')}`;
      cx.forEach((x, i) => {
        const k = ease((t - i * 0.35) / 1.5), landed = t - i * 0.35 > 1.5;
        if (!landed) o += `<div class="pBird" style="left:${mix(-120 - i * 40, x - 52, k)}px;top:${mix(vh * 0.2, sill - 84, k) - Math.sin(k * 3.1) * 40}px;background-image:url(${A('ravens/raven-letter.webp')});background-position:${(Math.floor(t * 11 + i * 3) % 8) / 7 * 100}% 0"></div>`;
        else o += `<div class="pPerch" style="left:${x - 43}px;top:${sill - 72}px;background-position:${(Math.floor(t * 1.3 + i) % 4 === 1 ? 1 : 0) / 3 * 100}% 0"></div>`;
        const d = ease((t - i * 0.35 - 1.5) / 0.5), w = vw * 0.27, pick = i === 1 ? cl((t - 3.4) / 0.4) : 0;
        if (d > 0) o += `<div class="pLet" style="${box(x - w / 2, mix(sill + 10, vh * 0.75 - w * 0.55, d) - pick * 26, w, w * 1.5, `opacity:${d}`)}"></div>`;
      });
      o += `<div class="pName" style="left:0;right:0;bottom:14px;opacity:${cl((t - 2.4) / 0.4)}"><b>Three heroes have answered</b><small style="font-size:15.5px">Tap a letter to open it</small></div>`;
      if (t > 3.1 && t < 3.7) o += `<div class="pTap" style="left:${cx[1] - 23}px;top:${vh * 0.76}px"></div>`;
      o += '</div>';
    }
    if (b > 0) {
      const on = t < 6.6 ? 'paladin' : 'knight', w = vw / 3 - 2, y = 104 + (vh - 760) * 0.22, big = vh - 852 > -30 ? 1 : 0.9;
      const since = t < 6.6 ? t - 4.2 : t - 6.6, unfold = ease((since - 0.35) / 0.7);
      o += `<div class="pS" style="opacity:${b}"><div class="pStone"></div>${head('Who holds the line?', 'Choice 1 of 3')}`;
      F.forEach((k, i) => { const lit = k === on ? ease(since / 1.5) : k === 'paladin' && t >= 6.6 ? 1 - cl((t - 6.6) / 0.5) : 0; o += win(k, 3 + i * (w), y, w, lit) + name(k, 3 + i * w, y + w * 1.42, w); });
      const ly = y + w * 1.42 + 62 + (vh - 760) * 0.2; o += `<div class="pPaper" style="left:22px;right:22px;top:${ly + (1 - unfold) * 30}px;opacity:${unfold};transform:scaleY(${mix(0.3, 1, unfold)});transform-origin:top"><q style="font-size:${big < 1 ? 16 : 17.5}px">${H[on][3]}</q><b>${H[on][0]}. ${H[on][2]}.</b></div>`;
      const sy = ly + (big < 1 ? 182 : 215); o += `<div class="pRole" style="left:0;right:0;top:${sy}px">Still to choose: who strikes, and who stands behind</div>`;
      [1, 2, 3].forEach((n, i) => { o += `<div class="pLet" style="${box(vw / 2 + (i - 1) * 66 - 24, sy + 24, 48, 72, i ? 'filter:brightness(.8) drop-shadow(0 3px 4px #000)' : 'opacity:.35')}"></div>`; });
      if ((t > 6.2 && t < 6.75)) o += `<div class="pTap" style="left:${w / 2 - 20}px;top:${y + w * 0.75}px"></div>`;
      if (t > 8.6 && t < 9.2) o += `<div class="pTap" style="left:${vw / 2 - 23}px;top:${vh - 62}px;z-index:3"></div>`;
      o += go(`Call ${H[on][0]}`) + '</div>';
    }
    if (c > 0) {
      const w = vw * 0.5, y = 112; o += `<div class="pS" style="opacity:${c}"><div class="pStone"></div>${head('Three have answered', 'They ride for the Last Keep')}`;
      const q = [['knight', vw / 2 - w / 2, y], ['mercenary', 4, y + w * 1.43 - 8], ['ranger', vw - w - 4, y + w * 1.43 - 8]];
      const ww = Math.min(w, (vh - y - 100) / 2 / 1.55); q[0] = ['knight', vw / 2 - ww / 2, y]; q[1] = ['mercenary', vw / 2 - ww - 2, y + ww * 1.43 + 46]; q[2] = ['ranger', vw / 2 + 2, y + ww * 1.43 + 46];
      q.forEach(([k, x, yy], i) => { o += win(k, x, yy, ww, ease((t - 9.8 - i * 0.45) / 1.1)) + name(k, x, yy + ww * 1.41, ww); });
      o += go('Open the gate') + '</div>';
    }
    return o;
  };
  /** 2: the dark chapel: nine windows, one lit in each row. */
  const chapel = (lit) => {
    const vw = innerWidth, vh = innerHeight, rows = [['Holds the line', F], ['Strikes', ['mercenary', 'beastmaster', 'banneret']], ['Stands behind', ['cleric', 'ranger', 'inquisitor']]];
    const top = 84, rh = (vh - top - 78) / 3, w = Math.min(vw / 3 - 6, (rh - 68) / 1.4), gap = (vw - w * 3) / 4; let o = `<div class="pS"><div class="pStone"></div>${head('Light three windows', 'One hero in each row will answer')}`;
    rows.forEach(([r, ks], j) => { const y = top + j * rh; o += `<div class="pRole" style="left:0;right:0;top:${y + 2}px">${r}</div>`; ks.forEach((k, i) => { const x = gap + i * (w + gap); o += win(k, x, y + 20, w, lit.includes(k) ? 1 : 0) + name(k, x - gap / 2, y + 19 + w * 1.4, w + gap); }); });
    return o + go(lit.length === 3 ? 'Call these three' : `${3 - lit.length} still to light`, 14, lit.length < 3) + '</div>';
  };
  /** 3: today's three bands, each a great window of three lights: swipe between them. */
  const great = (i) => {
    const B = [['The Holy', 'Shield, fire and prayer. They keep each other standing.', ['inquisitor', 'paladin', 'cleric']], ['The Frontier', 'Beast, blade and bow. They strike from every side.', ['mercenary', 'beastmaster', 'ranger']], ['The Knightly', 'Sword, horns and banner. They do not give ground.', ['minotaur', 'knight', 'banneret']]][i];
    const vw = innerWidth, vh = innerHeight, mw = Math.min(vw * 0.6, (vh - 330) / 2 / 1.0), y = 96; let o = `<div class="pS"><div class="pStone"></div>${head(B[0], 'Who answers your call?')}`;
    const mh = mw * 1.43, sw = Math.min(vw * 0.46, (vh - y - mh - 200) / 1.43);
    o += win(B[2][1], vw / 2 - mw / 2, y, mw, 1, '-tall') + name(B[2][1], 0, y + mh - 4, vw);
    o += win(B[2][0], vw / 2 - sw - 4, y + mh + 32, sw, 1) + name(B[2][0], vw / 2 - sw - 4, y + mh + 30 + sw * 1.42, sw) + win(B[2][2], vw / 2 + 4, y + mh + 32, sw, 1) + name(B[2][2], vw / 2 + 4, y + mh + 30 + sw * 1.42, sw);
    o += `<div class="pArrow" style="left:4px;top:${y + mh / 2 - 22}px">‹</div><div class="pArrow" style="right:4px;top:${y + mh / 2 - 22}px">›</div><div class="pName" style="left:16px;right:16px;bottom:98px"><small style="font-size:15.5px">${B[1]}</small></div><div class="pDots" style="bottom:80px">${[0, 1, 2].map((n) => `<i class="${n === i ? 'on' : ''}"></i>`).join('')}</div>`;
    return o + go(`Call this band`) + '</div>';
  };
  const S = { p1: () => ravens(2.95), p2: () => ravens(8.3), p3: () => ravens(12), q1: () => chapel(['knight', 'mercenary']), q2: () => chapel(['knight', 'mercenary', 'ranger']), r1: () => great(0), r2: () => great(2) };
  let e;
  const put = (html) => { if (!e) { const s = document.createElement('style'); s.textContent = css; document.head.append(s); e = document.createElement('div'); e.id = 'mock'; document.body.append(e); } e.innerHTML = html; };
  return { show: (id) => put(S[id]()), at: (t) => put(ravens(t)), all: Object.keys(H).flatMap((k) => [W(k), W(k, '-dark'), W(k, '-tall')]).concat(['raven-letter', 'raven-perch', 'letter-sealed', 'letter-paper'].map((n) => A(`ravens/${n}.webp`)), A('rookery-tower/wall.webp'), A('rookery-tower/sky.webp'), '/m/hw/wall.webp') };
})();
