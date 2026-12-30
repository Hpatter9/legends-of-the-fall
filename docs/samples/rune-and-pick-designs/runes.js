// Design mock-ups only (not game code): the three simpler rune designs, laid over the real deploy screen.
window.M = (() => {
  const I = (p) => `/m/src/art/${p}`;
  const rune = (k) => I(`gear/ui/runes/${k}.webp`);
  const face = (k) => I(`party-faces/${k}.webp`);
  const R = {
    ember: { n: 'Ember', c: '#ff7a4d', w: 'Hits harder', v: ['+14% attack', '+28% attack'] },
    bulwark: { n: 'Bulwark', c: '#b9c4d0', w: 'Harder to kill', v: ['+12% health', '+24% health'] },
    arcana: { n: 'Arcana', c: '#c08bff', w: 'Stronger skills', v: ['+15% skill power', '+30% skill power'] },
    gale: { n: 'Gale', c: '#7fe08a', w: 'Faster', v: ['+10% speed', '+20% speed'] },
    hawk: { n: 'Hawk', c: '#ffd75e', w: 'More criticals', v: ['+12% critical chance', '+24% critical chance'] },
    wellspring: { n: 'Wellspring', c: '#6fb8ff', w: 'Heals over time', v: ['mends every second', 'mends faster'] },
  };
  const css = `
  #mock { position: fixed; inset: 0; z-index: 9999; color: #f1ead9; font: 400 14px/1.3 var(--body); }
  #mock.see { pointer-events: none; }
  #mock .omVeil { position: absolute; }
  #mock .om { box-sizing: border-box; }
  #mock .omHead .omCrest { display: none; }
  .mRow { display: flex; align-items: center; gap: 12px; box-sizing: border-box; width: 100%; padding: 10px 12px; margin: 0 0 8px; border: 1px solid #6b5c40; border-radius: 6px; background: #12171499; text-align: left; }
  .mRow.on { border-color: #ffdf8a; box-shadow: 0 0 0 1px #ffdf8a, 0 0 18px #ffc75a66; background: #3a2f1499; }
  .mRune { position: relative; flex: none; width: 60px; height: 60px; display: grid; place-items: center; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--c) 55%, #0000), #0000 68%); }
  .mRune img { width: 82%; height: 82%; object-fit: contain; filter: drop-shadow(0 0 5px var(--c)); }
  .mRune u { position: absolute; right: -2px; bottom: -3px; min-width: 19px; height: 19px; border-radius: 10px; background: #14100a; border: 1px solid #d6ad55; font: 700 13px/19px var(--body); text-align: center; text-decoration: none; color: #ffe9b0; }
  .mT b { display: block; font: 700 19px/1.15 var(--body); color: #fff4d6; } .mT span { display: block; font-size: 15px; color: var(--c, #d8cfb6); font-weight: 700; } .mT small { display: block; font-size: 13.5px; color: #cfc6ae; }
  .mFace { position: relative; flex: none; width: 58px; height: 58px; border: 1px solid #a88a50; border-radius: 4px; background: #20180f center / cover; }
  .mGet { margin-left: auto; text-align: right; font: 700 14.5px/1.25 var(--body); color: #9fe39a; } .mGet small { display: block; font-weight: 400; font-size: 13px; color: #cfc6ae; }
  .mStrip { position: absolute; left: 10px; right: 10px; bottom: 322px; display: flex; justify-content: space-between; gap: 6px; }
  .mCard { position: relative; flex: 1; height: 62px; border: 1px solid #a88a50; border-radius: 6px; background: linear-gradient(#17201bee, #0d120fee); display: flex; align-items: center; justify-content: center; gap: 1px; }
  .mCard .mFace { width: 40px; height: 40px; } .mCard .mRune { width: 42px; height: 42px; }
  .mCard.none .mRune { background: none; border: 1.5px dashed #a88a50; width: 30px; height: 30px; margin: 0 5px; }
  .mSock { display: flex; gap: 5px; margin-left: auto; } .mSock .mRune { width: 44px; height: 44px; } .mSock .mRune.no, .mBag .mRune.no { background: none; border: 1.5px dashed #6b5c40; box-sizing: border-box; }
  .mBag { display: flex; gap: 7px; justify-content: space-between; padding: 8px 10px; border: 1px solid #6b5c40; border-radius: 6px; background: #0b0f0dcc; } .mBag .mRune { width: 48px; height: 48px; } .mBag .on { box-shadow: 0 0 0 2px #ffdf8a, 0 0 14px #ffc75a; }
  .mLab { margin: 10px 2px 6px; font: 700 14px/1.2 var(--body); color: #e8c987; } .mLab small { font-weight: 400; color: #cfc6ae; font-size: 13.5px; }
  .mBtn { position: absolute; left: 10px; bottom: 328px; display: flex; align-items: center; gap: 8px; padding: 5px 14px 5px 6px; border: 1px solid #d6ad55; border-radius: 28px; background: #14100aee; box-shadow: 0 0 16px #ffc75a77; } .mBtn .mRune { width: 40px; height: 40px; } .mBtn b { font-size: 16px; } .mBtn small { display: block; color: #ffdf8a; font-size: 13px; }
  @media (max-height: 800px) { #mock .omSheet .mRow { padding-top: 4px !important; padding-bottom: 4px !important; } #mock .omSheet .mFace { width: 52px; height: 52px; } }
  @media (max-width: 380px) { .mStrip { gap: 4px; } .mCard .mFace { width: 34px; height: 34px; } .mCard .mRune { width: 38px; height: 38px; } .mCard.none .mRune { width: 26px; height: 26px; } }
  .mFoot { font-size: 14px; color: #d8cfb6; text-align: center; margin: 4px 0 2px; }
  `;
  const st = (k, lv) => `<span class="mRune${k ? '' : ' no'}" style="--c:${k ? R[k].c : '#555'}">${k ? `<img src="${rune(k)}">` : ''}${lv > 1 ? `<u>${lv}</u>` : ''}</span>`;
  const fc = (k) => `<span class="mFace" style="background-image:url(${face(k)})"></span>`;
  const card = (kind, eyebrow, title, sub, body, foot) => `<div class="omVeil ${kind}"><div class="om"><header class="omHead"><small class="omEyebrow">${eyebrow}</small><h2 class="omTitle">${title}</h2><p class="omSub">${sub}</p><i class="omRule"></i></header><div class="omBody">${body}</div><footer class="omFoot">${foot}</footer></div></div>`;
  const back = '<button class="omBack">Close</button>', go = (t) => `<button class="primary omPrimary">${t}</button>`;
  const NAMES = { knight: 'Kwame', archer: 'Natsu', wizard: 'Ravi', cleric: 'Selam' }, FOUR = ['knight', 'archer', 'wizard', 'cleric'];

  // the rose window: six petals of leaded glass set in stone, five steps a petal, lit from the heart out
  const rose = (lv, size, o = {}) => {
    const ks = Object.keys(R), N = 640, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), im = g.createImageData(N, N), hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return v - Math.floor(v); };
    const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return (h2(i, j) * (1 - p) + h2(i + 1, j) * p) * (1 - q) + (h2(i, j + 1) * (1 - p) + h2(i + 1, j + 1) * p) * q; };
    const seeds = ks.map((_, i) => { const L = []; [[33, 1], [56, 2], [79, 3], [103, 4], [127, 3]].forEach(([r, n], j) => { for (let m = 0; m < n; m++) L.push([r + (h2(i * 9 + j, m) - 0.5) * 7, ((m + 0.5) / n - 0.5) * Math.min(r * 1.0, 84) + (h2(m, i * 5 + j) - 0.5) * 6, j, h2(i + 3, j * 7 + m)]); }); return L; });
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x / 2 - 160, Y = y / 2 - 160, r = Math.hypot(X, Y); let q = [0, 0, 0], A = 255;
      if (r > 158) A = 0;
      else {
        const i = ((Math.round((Math.atan2(Y, X) + Math.PI / 2) / (Math.PI / 3)) % 6) + 6) % 6, t = -Math.PI / 2 + (i * Math.PI) / 3, u = X * Math.cos(t) + Y * Math.sin(t), v = -X * Math.sin(t) + Y * Math.cos(t);
        // (a petal: a wedge from the heart, closed by a round head)
        const wedge = Math.max(u * -0.44 + Math.abs(v) * 0.9, u - 98), d = Math.max(Math.min(wedge, Math.hypot(u - 98, v) - 43), 27 - r);
        const bt = t + ((v > 0 ? 1 : -1) * Math.PI) / 6, e = Math.hypot(X - 129 * Math.cos(bt), Y - 129 * Math.sin(bt)) - 9.5;
        const tex = 0.78 + 0.3 * ns(x / 34, y / 34) + 0.16 * ns(x / 8, y / 8);
        if (d < 0) {
          let a1 = 1e9, at, a2 = 1e9; for (const s of seeds[i]) { const k = Math.hypot(u - s[0], v - s[1]); if (k < a1) { a2 = a1; a1 = k; at = s; } else if (k < a2) a2 = k; }
          const lit = at[2] < lv[ks[i]], next = o.pick === ks[i] && at[2] === lv[ks[i]], k = hx(R[ks[i]].c), w = at[3];
          q = lit || next ? k.map((z) => (z * (0.72 + 0.4 * w) + (next ? 75 : 22 * w)) * tex * (1.22 - a1 / 70)) : k.map((z, n) => (z * 0.12 + [10, 15, 26][n]) * (0.7 + 0.6 * w) * tex);
          const lead = Math.min(a2 - a1, -d * 1.4); if (lead < 2.6) { const z = lead < 1.3 ? 44 : 14; q = [z, z, z + 4]; }
        } else if (e < 0) { const z = e > -1.6 ? 0.15 : 1; q = [58 * z * tex, 84 * z * tex, 150 * z * tex]; }
        else { // the stone, its edges catching the light from the upper left
          const edge = Math.min(d, e), lg = 0.5 - (X + Y) / 700, bev = edge < 3 ? 0.55 + edge * 0.12 : 1, rim = r > 146 ? 1.18 - Math.abs(r - 152) * 0.09 : r > 143 ? 0.5 : 1;
          const z = (92 + 70 * lg) * bev * rim * (0.72 + 0.32 * ns(x / 5, y / 5) + 0.2 * ns(x / 40, y / 40)); q = [z, z * 0.98, z * 1.02];
        }
        if (r < 27) { const z = r < 20 ? 1.15 - r / 50 : r < 21.5 ? 0.1 : 0.75 + (0.35 * -(X + Y)) / 30; q = r < 21.5 ? [255 * z, 214 * z * tex, 128 * z * tex] : [205 * z, 160 * z, 78 * z]; }
        if (r > 156.5) A = (158 - r) * 170;
      }
      im.data.set([...q, A], (y * N + x) * 4);
    }
    g.putImageData(im, 0, 0);
    const ic = ks.map((k, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 3, z = o.small ? 25 : 17, x = 50 + 34 * Math.cos(a), y = 50 + 34 * Math.sin(a); return `<img src="${rune(k)}" style="position:absolute;left:${x - z / 2}%;top:${y - z / 2}%;width:${z}%;height:${z}%;object-fit:contain;filter:drop-shadow(0 0 3px #000) ${lv[k] || o.pick === k ? '' : 'brightness(.75)'}">`; }).join('');
    return `<div style="position:relative;flex:none;width:${size}px;height:${size}px;margin:0 auto;filter:drop-shadow(0 3px 8px #000)"><img src="${c.toDataURL()}" style="width:100%;height:100%">${ic}</div>`;
  };
  const LIT = { ember: 2, bulwark: 1, arcana: 0, gale: 1, hawk: 0, wellspring: 0 };

  // (D: rune tiles; `T` is where two free tiles of the board lie on the screen, found by the shots script)
  const tile = (k, [x, y], on) => { const w = 27, h = 13.5, c = R[k].c; return `<svg style="position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible"><defs><radialGradient id="t${k}"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".45" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity=".3"/></radialGradient><linearGradient id="b${k}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><path d="M${x} ${y - h}l${w} ${h}l${-w} ${h}l${-w} ${-h}z" fill="url(#t${k})" stroke="${c}" stroke-width="2.5" fill-opacity="${on ? 0.4 : 1}" style="filter:drop-shadow(0 0 7px ${c})"/><path d="M${x - w} ${y}l${w} ${h}l${w} ${-h}V${y - (on ? 74 : 46)}H${x - w}z" fill="url(#b${k})" opacity="${on ? 0.3 : 1}"/></svg>` + (on ? '' : `<span class="mRune" style="--c:${c};position:absolute;left:${x - 20}px;top:${y - 45}px;width:40px;height:40px"><img src="${rune(k)}"></span>`) + `<span style="position:absolute;left:${x - 70}px;top:${on ? y - 104 : y + 13}px;width:140px;text-align:center;font:700 ${on ? 16 : 14.5}px/1.15 var(--body);color:${c};text-shadow:0 1px 2px #000,0 0 4px #000,0 0 7px #000">${on ? `${R[k].v[1]}` : R[k].w}</span>`; };
  const say = (t) => `<div style="position:absolute;left:10px;right:10px;bottom:326px;padding:8px 12px;text-align:center;border:1px solid #a88a50;border-radius:6px;background:#0d120fee;font-size:15.5px">${t}</div>`;
  const sayUp = (t) => say(t).replace('bottom:326px', 'bottom:384px');
  const pips = (n, c) => `<span style="display:flex;gap:4px;margin-top:5px">${[0, 1, 2, 3, 4].map((i) => `<i style="width:11px;height:11px;transform:rotate(45deg);margin:0 2px;border:1px solid ${c};background:${i < n ? c : '#0000'};box-shadow:${i < n ? `0 0 6px ${c}` : 'none'}"></i>`).join('')}</span>`;
  const OWN = [['knight', 'bulwark', 2], ['archer', 'hawk', 1], ['wizard', 'arcana', 2], ['cleric', 'wellspring', 0]];
  // (G, H and I: putting on today's floating runes, one a hero. `HP` is where each hero's feet are on the screen, found by the shots script)
  const foot = (k, c, hot) => { const [x, y] = window.HP[k]; return `<span style="position:absolute;left:${x - 27}px;top:${y - 12}px;width:54px;height:25px;border-radius:50%;border:2.5px solid ${c};background:${c}44;box-shadow:0 0 ${hot ? 18 : 8}px ${c}"></span>`; };
  const over = (k, r) => { const [x, y] = window.HP[k]; return `<span style="position:absolute;left:${x - 27}px;top:${y - 88}px;height:27px;width:54px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:2px;border:1.5px solid ${r ? '#a88a50' : '#9fe39a'};border-radius:14px;background:#0d120ff2;font:700 13px/1 var(--body);color:#9fe39a">${r ? `<img src="${rune(r)}" style="width:20px;height:20px;opacity:.75"><b style="color:#ffdf8a">⇄</b>` : 'free'}</span>`; };
  const finger = (x, y) => `<span style="position:absolute;left:${x - 21}px;top:${y - 21}px;width:42px;height:42px;border-radius:50%;border:3px solid #fff;background:#ffffff33;box-sizing:border-box"></span>`;
  const bag = () => { const b = document.querySelector('#runeBand .rfRune[data-kind="ember"]').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const S = {
    g1: () => { const [x, y] = bag(); return `<span style="position:absolute;left:${x - 27}px;top:${y - 27}px;width:54px;height:54px;border-radius:50%;box-shadow:0 0 0 3px #ffdf8a,0 0 20px #ffc75a"></span>` + finger(x + 14, y + 20) + `<div style="position:absolute;left:10px;right:10px;bottom:384px;padding:7px 12px;border:1px solid #a88a50;border-radius:6px;background:#0d120ff2;text-align:center;font-size:15.5px"><b style="color:#ff9a72">Ember: hits harder, +14% attack</b><br>Tap a hero. Its old rune comes back to you</div>` + ['knight', 'archer', 'wizard', 'cleric'].map((k) => foot(k, '#ffdf8a', k === 'archer')).join('') + [['knight', 'bulwark'], ['archer', 'hawk'], ['wizard', 'arcana'], ['cleric', '']].map(([k, r]) => over(k, r)).join(''); },
    g2: () => foot('archer', R.ember.c, 1) + sayUp('<b style="color:#ff9a72">Natsu carries Ember.</b> Hawk is back in your runes'),
    h1: () => { const [x, y] = window.HP.archer, cx = Math.max(112, Math.min(innerWidth - 112, x)), cy = y - 34; return `<span style="position:absolute;left:0;top:0;right:0;bottom:319px;background:radial-gradient(circle at ${cx}px ${cy}px,#0000 60px,#05070a8c 125px)"></span>` + foot('archer', '#ffdf8a', 1) + [['ember', '+14% attack'], ['gale', '+10% speed'], ['bulwark', '+12% health'], ['', 'Take off']].map(([k, w], i) => { const a = [-155, -25, 155, 25][i] * Math.PI / 180, px = cx + 82 * Math.cos(a), py = cy + 74 * Math.sin(a) * 1.05; return `<span style="position:absolute;left:${px - 25}px;top:${py - 25}px;width:50px;height:50px;border-radius:50%;background:#0d120f;border:2px solid ${k ? R[k].c : '#a88a50'};box-sizing:border-box;display:grid;place-items:center;${i ? '' : 'box-shadow:0 0 0 3px #ffdf8a,0 0 18px #ffc75a'}">${k ? `<img src="${rune(k)}" style="width:40px;height:40px;object-fit:contain">` : '<b style="font-size:24px;color:#f1ead9">×</b>'}</span><span style="position:absolute;left:${px - 50}px;top:${py + 26}px;width:100px;text-align:center;font:700 14px/1.1 var(--body);color:${k ? R[k].c : '#f1ead9'};text-shadow:0 1px 2px #000,0 0 5px #000">${w}</span>`; }).join('') + say('Choose Natsu’s rune'); },
    h2: () => foot('archer', R.ember.c, 1) + say('<b style="color:#ff9a72">Natsu carries Ember.</b> Tap any hero to change its rune'),
    i1: () => card('', 'Wave 4 won', 'A rune: Ember', 'Hits harder, +14% attack. Tap who carries it.', `<div style="display:grid;grid-template-columns:1fr 1fr;gap:9px">${[['knight', 'bulwark', 'Swaps Bulwark'], ['archer', 'hawk', 'Swaps Hawk'], ['wizard', 'arcana', 'Swaps Arcana'], ['cleric', '', 'No rune yet']].map(([k, r, w], i) => `<div class="mRow${i === 3 ? ' on' : ''}" style="flex-direction:column;gap:5px;margin:0;padding:10px 4px;text-align:center"><span style="display:flex;align-items:center">${fc(k)}${st(r)}</span><div class="mT"><b style="font-size:17px">${NAMES[k]}</b><small>${w}</small></div></div>`).join('')}</div>`, '<button class="omBack">Keep for later</button>' + go('Give to Selam')),
    i2: () => foot('cleric', R.ember.c, 1) + sayUp('<b style="color:#ff9a72">Selam carries Ember.</b> Tap a hero to move its rune'),
    d1: () => tile('ember', window.T[0]) + tile('bulwark', window.T[1]) + say('Stand a hero on a rune to use it this wave'),
    d2: () => tile('ember', window.T[0], 1) + tile('bulwark', window.T[1]) + say('<b style="color:#ff9a72">Natsu</b> hits harder this wave'),
    e1: () => `<div class="mBtn" style="padding-right:18px">${st('ember', 3).replace('width', 'width')}<div><b>King’s rune: Ember</b><small>Everyone hits harder</small></div></div>`,
    e2: () => card('omSheet', 'Before wave 5', 'The king’s rune', 'One rune for the whole party. Change it before any wave.', `<div style="display:grid;grid-template-columns:1fr 1fr;gap:9px">${[['ember', '+12% attack'], ['bulwark', '+15% health'], ['arcana', '+13% skill power'], ['gale', '+9% speed'], ['hawk', '+10% criticals'], ['wellspring', 'mends each second']].map(([k, v], i) => `<div class="mRow${i ? '' : ' on'}" style="flex-direction:column;gap:3px;margin:0;padding:9px 4px;text-align:center">${st(k)}<div class="mT" style="--c:${R[k].c}"><b style="font-size:17px">${R[k].w}</b><span style="font-size:14.5px">${v}</span></div></div>`).join('')}</div><div class="mFoot" style="margin-top:12px">Every wave won makes all six stronger.</div>`, go('Carry Ember')),
    f1: () => `<div class="mStrip">${OWN.map(([k, r, n], i) => `<div class="mCard" style="min-width:0;flex-direction:column;gap:3px;height:74px;border-color:${R[r].c}">${`<span style="display:flex">${fc(k)}${st(r)}</span>`}<span style="transform:scale(.66);margin:-6px -14px 0">${pips(n + (i ? 0 : 0), R[r].c)}</span></div>`).join('')}</div>`,
    f2: () => card('', 'Wave 4 won', 'Wake a rune', 'Every hero has its own rune. Choose one to strengthen.', OWN.map(([k, r, n], i) => `<div class="mRow${i === 1 ? ' on' : ''}">${fc(k)}<div class="mT" style="flex:1;--c:${R[r].c}"><b style="font-size:17.5px">${NAMES[k]}</b><span>${R[r].w}</span>${pips(n + (i === 1 ? 1 : 0), R[r].c)}</div>${st(r)}</div>`).join(''), go('Wake Natsu’s rune')),
    a1: () => card('', 'Wave 4 won', 'Choose a rune', 'Take one. The others are gone.', ['ember', 'gale', 'wellspring'].map((k, i) => `<div class="mRow${i ? '' : ' on'}">${st(k)}<div class="mT" style="--c:${R[k].c}"><b>${R[k].w}</b><span>${R[k].n}: ${R[k].v[0]}</span><small>Best on ${['Kwame or Natsu', 'Natsu', 'Kwame'][i]}</small></div></div>`).join(''), go('Take Ember')),
    a2: () => card('', 'Ember rune', 'Who carries it?', 'Each hero carries one rune.', [
      ['knight', 'ember', 'Becomes Ember 2', '+28% attack', 1], ['archer', 'hawk', 'Replaces Hawk', '+14% attack', 0], ['wizard', 'arcana', 'Replaces Arcana', '+14% attack', 0], ['cleric', '', 'Free', '+14% attack', 0],
    ].map(([k, r, a, b, on]) => `<div class="mRow${on ? ' on' : ''}">${fc(k)}<div class="mT"><b>${NAMES[k]}</b></div><div class="mGet">${a}<small>${b}</small></div>${st(r)}</div>`).join(''), go('Give to Kwame')),
    a3: () => `<div class="mStrip">${[['knight', 'ember', 2], ['archer', 'hawk', 1], ['wizard', 'arcana', 1], ['cleric', '', 0]].map(([k, r, l]) => `<div class="mCard${r ? '' : ' none'}">${fc(k)}${st(r, l)}</div>`).join('')}</div>`,
    b1: () => `<div class="mBtn">${st('ember')}<div><b>Runes</b><small>2 to place</small></div></div>`,
    b2: () => card('omSheet', 'Between waves', 'Runes', 'Tap a rune, then tap a hero. Two alike join on their own.', [
      ['knight', 'Tougher', [['bulwark', 2], ['', 0], ['', 0]], 0], ['archer', 'More criticals, hits harder', [['hawk', 2], ['ember', 1], ['', 0]], 1], ['wizard', 'Stronger skills', [['arcana', 1], ['', 0], ['', 0]], 0], ['cleric', 'No runes yet', [['', 0], ['', 0], ['', 0]], 0],
    ].map(([k, w, s, on]) => `<div class="mRow${on ? ' on' : ''}" style="padding:7px 9px;gap:9px;margin-bottom:6px">${fc(k)}<div class="mT" style="flex:1"><b style="font-size:16.5px">${NAMES[k]}</b><small>${w}</small></div><div class="mSock" style="margin:0">${s.map(([r, l]) => st(r, l)).join('')}</div></div>`).join('') + `<div class="mLab">Ember: hits harder, +14% attack <small><br>Natsu has one already: they join into Ember 2.</small></div><div class="mBag">${st('ember').replace('mRune"', 'mRune on"')}${st('gale')}${st('')}${st('')}${st('')}</div>`, back + go('Place for me')),
    c1: () => card('omSheet', 'Wave 4 won', 'Light a pane', 'It strengthens your whole party.', `${rose(LIT, innerHeight < 800 ? 236 : 268, { pick: 'ember' })}<div style="height:8px"></div>${['ember', 'gale', 'wellspring'].map((k, i) => `<div class="mRow${i ? '' : ' on'}" style="padding:4px 10px;margin-bottom:6px">${st(k).replace('class="mRune"', 'class="mRune sm"')}<div class="mT" style="--c:${R[k].c}"><b style="font-size:17px">${R[k].w}</b><small>${R[k].n}, pane ${LIT[k] + 1} of 5</small></div></div>`).join('')}`, go('Light Ember')),
    c2: () => `<div style="position:absolute;left:8px;bottom:322px;display:flex;align-items:center;gap:9px">${rose({ ...LIT, ember: 3 }, 104, { small: 1 })}<div style="padding:6px 11px;border:1px solid #a88a50;border-radius:6px;background:#0d120fee;font-size:14px;line-height:1.35"><b style="color:${R.ember.c}">Hits harder 3</b><br><b style="color:${R.bulwark.c}">Harder to kill 1</b><br><b style="color:${R.gale.c}">Faster 1</b></div></div>`,
  };
  return { show(id) {
    if (!document.getElementById('mockCss')) { const s = document.createElement('style'); s.id = 'mockCss'; s.textContent = css + '.mRune.sm{width:46px;height:46px}'; document.head.append(s); }
    document.getElementById('mock')?.remove(); const e = document.createElement('div'); e.id = 'mock'; e.innerHTML = S[id](); document.body.append(e);
    document.getElementById('runeHover').style.visibility = /^(g1|g2|i2)/.test(id) ? '' : 'hidden';
    return Promise.all([...e.querySelectorAll('img')].map((i) => i.decode().catch(() => 0)));
  } };
})();
