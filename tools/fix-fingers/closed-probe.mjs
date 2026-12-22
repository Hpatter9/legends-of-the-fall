// FIX-FINGERS: what `closed.mjs` lays in the page before the game loads (`window.__cl`): who asks for frames and timers and how often
// (by the stack that asked), which canvases are painted, which looping sounds were started and not stopped, and what the page holds.
export function probe([layers]) {
  const cl = (window.__cl = { sites: new Map(), canv: new Map(), loops: new Set(), listeners: new Map(), layers });
  const native = { raf: window.requestAnimationFrame.bind(window), st: window.setTimeout.bind(window), si: window.setInterval.bind(window) };
  cl.native = native;
  // (the stack that asked: the first four frames of the game's own code)
  const site = () => {
    const s = new Error().stack.split('\n').slice(3, 9).map((l) => (l.match(/game\.js:(\d+:\d+)/) || [])[1]).filter(Boolean).slice(0, 4).join('<');
    return s || 'page';
  };
  const count = (kind, key) => {
    const k = `${kind} ${key}`;
    cl.sites.set(k, (cl.sites.get(k) ?? 0) + 1);
  };
  window.requestAnimationFrame = (fn) => { const k = site(); return native.raf((t) => { count('raf', k); fn(t); }); };
  window.setInterval = (fn, ms, ...a) => { const k = site(); return native.si(typeof fn === 'function' ? (...b) => { count('interval', k); fn(...b); } : fn, ms, ...a); };
  window.setTimeout = (fn, ms, ...a) => { const k = site(); return native.st(typeof fn === 'function' ? (...b) => { count('timeout', k); fn(...b); } : fn, ms, ...a); };
  // (the canvases painted: a canvas on the page, by what it is)
  const nameOf = (c) => {
    if (!c || !c.isConnected) return null;
    const one = (e) => (e.id ? `#${e.id}` : e.className && typeof e.className === 'string' ? `.${e.className.trim().split(/\s+/)[0]}` : e.tagName.toLowerCase());
    return `${c.parentElement?.parentElement ? `${one(c.parentElement.parentElement)} ` : ''}${c.parentElement ? `${one(c.parentElement)} ` : ''}${one(c) === 'canvas' ? 'canvas' : `canvas${one(c)}`}`;
  };
  const mark = (c) => { const n = nameOf(c); if (n) cl.canv.set(n, (cl.canv.get(n) ?? 0) + 1); };
  for (const P of [window.WebGLRenderingContext?.prototype, window.WebGL2RenderingContext?.prototype]) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const f = P?.[k]; if (!f) continue; P[k] = function (...a) { mark(this.canvas); return f.apply(this, a); };
  }
  const C = CanvasRenderingContext2D.prototype;
  for (const k of ['drawImage', 'fillRect', 'clearRect', 'fill', 'stroke', 'putImageData', 'fillText']) { const f = C[k]; C[k] = function (...a) { mark(this.canvas); return f.apply(this, a); }; }
  // (looping sounds: every source started with `loop` on and not yet stopped or ended)
  const B = window.AudioBufferSourceNode?.prototype;
  if (B) {
    const start = B.start, stop = B.stop;
    B.start = function (...a) {
      if (this.loop) { const rec = { src: this, secs: +(this.buffer?.duration ?? 0).toFixed(2), at: performance.now(), stopAt: null }; this.__rec = rec; cl.loops.add(rec); this.addEventListener('ended', () => cl.loops.delete(rec)); }
      return start.apply(this, a);
    };
    B.stop = function (...a) { if (this.__rec) this.__rec.stopAt = performance.now() + Math.max(0, ((a[0] ?? 0) - this.context.currentTime) * 1000); return stop.apply(this, a); };
  }
  let media = 0;
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a) { media++; return play.apply(this, a); };
  // (listeners on the window, the document and the body, by type)
  for (const [nm, T] of [['window', window], ['document', document]]) {
    const add = T.addEventListener, rem = T.removeEventListener;
    T.addEventListener = function (type, fn, o) { if (fn && !(o && o.once)) { const k = `${nm}.${type}`; const set = cl.listeners.get(k) ?? cl.listeners.set(k, new Map()).get(k); const cap = !!(o === true || o?.capture); const id = `${cap}`; let m = set.get(fn); if (!m) set.set(fn, (m = new Set())); m.add(id); } return add.call(this, type, fn, o); };
    T.removeEventListener = function (type, fn, o) { const set = cl.listeners.get(`${nm}.${type}`); const cap = !!(o === true || o?.capture); const m = set?.get(fn); if (m) { m.delete(`${cap}`); if (!m.size) set.delete(fn); } return rem.call(this, type, fn, o); };
  }
  const shown = (e) => {
    if (!(e instanceof HTMLElement) || !e.isConnected || e.hidden || e.closest('[hidden]')) return false;
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  cl.shown = shown;
  /** The counts so far (the tool takes two and divides by the time between). */
  cl.take = () => ({ t: performance.now(), sites: Object.fromEntries(cl.sites), canv: Object.fromEntries(cl.canv) });
  /** What sounds. */
  cl.sound = () => {
    const d = window.__audioDebug?.() ?? {};
    const now = performance.now();
    const live = [...cl.loops].filter((r) => r.stopAt === null || r.stopAt > now + 50).map((r) => r.secs).sort((a, b) => a - b);
    return { started: !!d.started, state: d.state, track: d.track, sounding: d.sounding, sting: d.sting ?? null, place: d.place, battle: d.battle, fighting: d.fighting, victory: d.victory, sceneMusic: d.sceneMusic, scene: d.scene, bed: d.bed, beds: d.beds, ducked: d.ducked, loops: live, media };
  };
  /** What the page holds. */
  cl.dom = () => {
    const cs = [...document.querySelectorAll('canvas')];
    let fixed = 0;
    for (const e of document.body.querySelectorAll('body > *, body > * > *')) if (getComputedStyle(e).position === 'fixed') fixed++;
    return {
      canvases: cs.length, area: cs.reduce((n, c) => n + c.width * c.height, 0), names: cs.map(nameOf).sort(),
      nodes: document.getElementsByTagName('*').length, bodyKids: document.body.children.length, fixed,
      listeners: Object.fromEntries([...cl.listeners].map(([k, v]) => [k, [...v.values()].reduce((n, s) => n + s.size, 0)])),
      veils: [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].length,
    };
  };
  /** The layers Back knows that are open, and what is uppermost at the screen's middle. */
  cl.open = () => {
    const out = [];
    for (const sel of cl.layers) for (const e of document.querySelectorAll(sel)) if (shown(e)) out.push(`${sel}${e.id && !sel.includes(e.id) ? `#${e.id}` : ''}`);
    return out;
  };
  cl.face = () => {
    const g = window.__game;
    const at = (x, y) => { const e = document.elementFromPoint(innerWidth * x, innerHeight * y); if (!e) return 'none'; let p = e; const path = []; while (p && p !== document.body && path.length < 3) { path.push(p.id ? `#${p.id}` : `.${String(p.className).trim().split(/\s+/)[0]}`); p = p.parentElement; } return path.join('<'); };
    const outs = [...document.querySelectorAll('button')].filter((b) => shown(b) && !b.disabled && /^(‹\s*back|close)\b/i.test((b.textContent || '').trim()) && (() => { const r = b.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h && (h === b || b.contains(h)); })()).map((b) => `${b.id ? `#${b.id}` : `.${String(b.className).split(' ')[0]}`}"${b.textContent.trim().slice(0, 12)}"`);
    return {
      open: cl.open(), mid: at(0.5, 0.5), top: at(0.5, 0.08), low: at(0.5, 0.75), outs,
      tab: document.querySelector('.hmTab.on, .hmTab[aria-selected="true"]')?.textContent?.trim() ?? null,
      homeUp: !!g?.homeUp, phase: g?.b?.phase ?? null, paused: g?.paused ?? null,
      cls: [...document.body.classList].sort().join(' '),
    };
  };
}
