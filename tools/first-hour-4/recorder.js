// FIRST-HOUR-4: runs in the page. Five times a second it looks at everything raised over the game, and keeps one line for each: when it
// came and went, its words, how much of the screen it covered, whether the fight stood still under it, and the taps made while it was up.
// It also says what each moment was spent on. Reading only.
(() => {
  const R = (window.__rec = { t0: Date.now(), log: [], time: {}, taps: 0, frames: 0, track: [] });
  const vis = (e) => { if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); };
  // (what is always there, or is the game's own picture: never an interruption)
  const BASE = new Set(['sky', 'stage', 'top', 'panel', 'home', 'party', 'loading', 'version', 'turnUp', 'ultDock', 'spellBtn', 'spellFan', 'tacticDock', 'formBtn', 'comboBar', 'synCol', 'synList', 'comboList', 'relicSeal', 'mergeTag', 'recycleZone', 'coach', 'hudSpells', 'deployLive', 'runeHover', 'revealHost']);
  const INNER = ['#twistBanner', '#phaseBanner', '#bossCard', '#hireHint', '#traitHint', '#returnTag', '#spellHint', '#gacha', '#hmSheet', '#settings', '#tip', '#tacticWord', '#result', '#revealHost > *', '#storyCard'];
  const live = new Map();
  const words = (e) => (e.innerText ?? '').replace(/\s+/g, ' ').trim();
  addEventListener('click', () => { R.taps++; for (const x of live.values()) x.taps++; }, true);
  const frame = () => { R.frames++; requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  let last = Date.now(), lastT = -1;
  setInterval(() => {
    if (!document.body) return;
    const now = Date.now(), dt = now - last; last = now;
    const g = window.__game, b = g?.b, phase = document.body.dataset.phase ?? '';
    const moved = b && b.t !== lastT; if (phase === 'fight' && b && b.t > lastT && lastT >= 0) R.battleMs = (R.battleMs ?? 0) + b.t - lastT; lastT = b?.t ?? -1;
    const els = [...[...document.body.children].filter((e) => !BASE.has(e.id) && !/^(SCRIPT|STYLE|LINK)$/.test(e.tagName)), ...INNER.flatMap((s) => [...document.querySelectorAll(s)])];
    const up = new Set();
    for (const e of els) {
      if (!vis(e)) continue;
      const w = words(e);
      const film = e.id === 'filmHost' || e.id === 'cutscene' || !!e.querySelector('video');
      if (!w && !film) continue;
      const title = (e.querySelector('.omTitle, h2, h3')?.textContent ?? '').trim();
      const name = e.id || String(e.className).replace(/ (show|up|on|in|laid|peek)\b/g, '') || e.tagName;
      const key = `${name}|${title || (film ? 'film' : w.replace(/\d+/g, '#').slice(0, 50))}`;
      up.add(key);
      let x = live.get(key);
      if (!x) {
        const boxes = [e, ...e.querySelectorAll('*')].map((k) => k.getBoundingClientRect()).filter((r) => r.width > 40 && r.height > 14 && r.width * r.height < innerWidth * innerHeight * 0.97);
        const big = boxes.sort((p, q) => q.width * q.height - p.width * p.height)[0] ?? e.getBoundingClientRect();
        x = { i: R.log.length, el: name.slice(0, 60), title, words: w.slice(0, 700), at: now - R.t0, end: null, phase, home: !document.getElementById('home')?.hidden, wave: (document.getElementById('status')?.textContent ?? '').trim().slice(0, 40), box: [big.left, big.top, big.width, big.height].map(Math.round), cover: +(big.width * big.height / (innerWidth * innerHeight)).toFixed(2), veil: !!e.matches('.omVeil, #coachCard') || !!e.querySelector(':scope > .omVeil'), film, taps: 0, held: 0, up: 0 };
        R.log.push(x); live.set(key, x);
      }
      x.up += dt; x.words = w.length > x.words.length ? w.slice(0, 700) : x.words;
      if (phase === 'fight' && !moved) x.held += dt;
      x.end = now - R.t0;
    }
    for (const [k, x] of live) if (!up.has(k)) { live.delete(k); void x; }
    const ups = [...live.values()];
    const kind = ups.some((x) => x.film) ? 'film' : ups.some((x) => x.el === 'result') ? 'waveCard' : ups.some((x) => x.veil || x.el === 'tip') ? 'reading' : phase === 'fight' && !g?.homeUp ? (moved ? 'fight' : 'held') : !document.getElementById('home')?.hidden || vis(document.getElementById('party')) ? 'camp' : phase === 'deploy' && !vis(document.getElementById('loading')) && !g?.chain?.active ? 'deploy' : 'wait';
    R.time[kind] = (R.time[kind] ?? 0) + dt;
    const slot = Math.floor((now - R.t0) / 600000); const s = (R.track[slot] ??= {}); s[kind] = (s[kind] ?? 0) + dt;
  }, 200);
})();
