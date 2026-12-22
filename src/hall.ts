// The Rookery's tab: a painted chamber with live ritual light, the send buttons and the corner's small buttons. Artwork and controls only;
// a draw and its showing are the gacha's (RAVENS 2: the Rookery's flight; the altar's own summoning show, unreached since, is gone).

import { openOdds } from './oddsView';
import { warmRookery } from './rookeryView';
import { ALL_HEROES } from './sim/units';
import { stoneCost, stonesOf, type Meta } from './sim/meta';
import { ICONS, icon } from './menuArt';
import { loadUntilIn } from './render/loadImage';
import { onSettings, saverOn } from './settings';
import { hallLayout, MIN_H, ROOM_W, type HallLayout } from './render/hallSpots';
import { flicker, motionPlan } from './render/ambient';
import { LifePainter } from './render/ambientPaint';
import { SCENE_LIFE } from './render/ambientScenes';
import sanctumUrl from './art/hall/sanctum.png';
import { summoner } from './summoner';
import { chainsShown, hallPlaque } from './sim/eidolonChains';
import { toolHook } from './toolHooks';
import { FrameGate, loopFps } from './coolRules';
import { sweepImg } from './sweepIcons';
import { ravens } from './ravenWords';

const ART: Record<string, string> = { sanctum: sanctumUrl };
let art: Record<string, HTMLImageElement> | null = null;
async function loadArt(): Promise<Record<string, HTMLImageElement>> {
  if (art) return art;
  const got: Record<string, HTMLImageElement> = {};
  await Promise.all(Object.entries(ART).map(async ([k, url]) => (got[k] = await loadUntilIn(url))));
  return (art = got);
}


const CSS = `
.hm-recruit, .hm-spells { padding: 0; overflow: hidden; }
.hlWrap { position: absolute; inset: 0; overflow: hidden; background: #140c1c; }
.hlRoom { position: absolute; top: 0; image-rendering: pixelated; }
.hlHead { position: absolute; top: 10px; left: 14px; right: 14px; text-align: center; }
.hlTitle { position: relative; margin: 0 8px; padding: 9px 3px; font: 900 clamp(16px, 4.5vw, 21px) var(--display); letter-spacing: 1px; color: #ffdf95; text-shadow: 0 2px #080e0d; background: linear-gradient(110deg, #10251e, #204b36 50%, #10251e); border: 2px solid #d3a34d; outline: 2px solid #21190e; box-shadow: inset 0 0 0 2px #614721, 0 4px 12px #000b; }
.hlTitle::before, .hlTitle::after { content: '◆'; position: absolute; top: 50%; transform: translateY(-50%); color: #ffdb86; font-size: 18px; text-shadow: 0 0 8px #d9a745; }
.hlTitle::before { left: -12px; } .hlTitle::after { right: -12px; }
.hlHead::before { content: '◆'; display: block; position: absolute; left: calc(50% - 9px); top: -12px; z-index: 1; color: #b1efc6; font-size: 19px; text-shadow: -2px 0 #b28a45, 2px 0 #b28a45, 0 -2px #b28a45, 0 2px #b28a45; }
.hlLedger { display: flex; align-items: center; justify-content: space-between; margin: 7px 16px 0; padding: 0 8px; background: #0b1719eb; border: 1px solid #9a773d; box-shadow: 0 2px 5px #000a; }
.hlCount { color: #f4d993; font: 700 12px var(--body); }
.hlOdds { min-height: 44px; padding: 4px 6px; font: 700 12px var(--body); color: #e8e1cc; background: transparent; border: 0; box-shadow: none; }
.hlLow { position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; gap: 9px; padding: 0 14px 12px; background: linear-gradient(transparent, #080e10cc 40%); pointer-events: none; }
.hlLow > * { pointer-events: auto; }
/* SANCTUM-TIDY: the corner's small buttons (the chest shop, and the Pact Gallery in eidolonChains.css), and nothing hidden left showing */
.hlWrap [hidden] { display: none !important; }
.hlCorner { display: flex; gap: 8px; margin: 8px 16px 0; pointer-events: none; }
.hlCorner > button { pointer-events: auto; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; width: 54px; min-height: 52px; padding: 3px 2px; font: 700 11px var(--body); color: #ffe3a2; border: 1px solid #b28a45; border-radius: 3px; box-shadow: inset 0 0 0 1px #2e251c, 0 2px 6px #000b; }
.hlShop { background: linear-gradient(#244e3ae6, #122b22f2); }
.hlCorner > button:disabled { opacity: .5; }
.hlOddsBtn { background: linear-gradient(#3b3550e6, #1d1a2bf2); }
.hlOddsBtn i { font: 900 19px/24px var(--display); font-style: normal; color: #f2dc9f; }
.hlShopIco { width: 24px; height: 24px; image-rendering: pixelated; }
.hlBar { display: flex; gap: 10px; width: 100%; max-width: 390px; }
.hlBar button { flex: 1; min-height: 59px; padding: 7px 3px; font: 900 17px var(--display); color: #ffe3a2; border: 2px solid #d0a452; border-radius: 3px; background: linear-gradient(135deg, #684b2b, #382a1d); box-shadow: inset 0 0 0 2px #846638, inset 0 0 0 4px #2e251c, 0 3px 0 #080e10; }
.hlBar button.primary { background: linear-gradient(135deg, #286846, #103e30); box-shadow: inset 0 0 0 2px #a38b43, inset 0 0 0 4px #173c2b, 0 3px 0 #080e10; }
.hlBar button:disabled { filter: saturate(0.35); color: #b5b6a6; opacity: 0.72; }
.hlBar button:not(:disabled):active { transform: translateY(2px); }
.hlBar button small { display: block; margin-top: 3px; font: 700 12px var(--body); }
.hlWrap button:focus-visible { outline: 3px solid #c2ffe0; outline-offset: 3px; }
@media (max-height: 800px) { .hlHead { top: 7px; } .hlTitle { padding: 6px 2px; } .hlLedger { margin-top: 5px; } .hlLow { gap: 7px; padding-bottom: 8px; } .hlBar button { min-height: 54px; font-size: 15px; } }
#gacha:not([hidden]) ~ #version { display: none; }
#gacha { padding: calc(env(safe-area-inset-top) + 10px) 12px calc(env(safe-area-inset-bottom) + 8px); gap: 0; overflow: hidden; background: linear-gradient(#06110db3, #06110deb), url("${sanctumUrl}") center / cover; color: #e8e5d4; }
#gacha header { flex: none; display: flex; align-items: center; justify-content: space-between; padding: 0 3px 12px; gap: 8px; border-bottom: 1px solid #aa8745; box-shadow: 0 2px 0 #070f0b; }
#gacha .summonHeading { min-width: 0; }
#gacha .summonHeading > small { font: 700 10px var(--body); letter-spacing: 2px; color: #bfa978; }
#gacha h2 { margin: 5px 0 0; padding: 0; border: none; box-shadow: none; background: none; color: #ffe0a1; font: 900 clamp(18px, 5vw, 23px)/1.2 var(--display); letter-spacing: .5px; }
#gacha #crowns { flex: none; padding: 7px 8px; background: #10231cd9; border: 1px solid #8b733e; color: #f4d69a; font: 700 12px var(--body); white-space: nowrap; }
#gacha .gachaBody { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 0 2px 12px; scrollbar-width: thin; scrollbar-color: #9a7c45 #0b1b15; touch-action: pan-y; }
#gacha #resultIntro { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; padding: 6px 0; }
#gacha #resultIntro[hidden] { display: none; }
#gacha #resultSummary { margin: 0; font: 14px/1.3 var(--body); color: #d9e4d8; text-align: center; }
#gacha button { border-image: none; border: 1px solid #b28a45; border-radius: 2px; background: linear-gradient(#244e3a, #122b22); color: #ffe3a2; }
#gacha button:disabled { opacity: .5; }
#gacha #revealAll { flex: none; padding: 5px 10px; min-height: 36px; font: 700 12px var(--body); }
#gacha .gachaActions { flex: none; padding: 9px 2px 0; border-top: 1px solid #ad8948; background: linear-gradient(#081710df, #081710); box-shadow: 0 -9px 15px #05100ca6; }
#gacha #gachaClose { display: block; width: 100%; min-height: 48px; margin-bottom: 8px; border: 2px solid #d4ad5f; box-shadow: inset 0 0 0 2px #5b6434, 0 2px 0 #010b06; font: 900 19px var(--display); letter-spacing: 1px; background: linear-gradient(110deg, #17452f, #326648 50%, #17452f); }
#gacha .pulls { gap: 8px; }
#gacha .pulls button { min-height: 46px; padding: 5px; font: 700 14px var(--display); background: linear-gradient(#4e402a, #29271c); }
#gacha .pulls button small { margin-top: 3px; color: #c6cdbb; font: 12px var(--body); }
#gacha #rates { color: #c3cec5; font: 13px/1.45 var(--body); padding: 0 8px; }
#gacha #pity { margin-top: 12px; padding: 9px 10px; background: #10251edb; border: 1px solid #8e733e; color: #c9d8c5; font: 13px/1.35 var(--body); }
#gacha summary { padding: 12px 8px; color: #e7ce95; font: 700 14px var(--body); cursor: pointer; border-bottom: 1px solid #6b5c35; }
#gacha details[open] summary { margin-bottom: 10px; }
#gacha #collection { gap: 8px; }
#gacha #collection .hero { border: 1px solid #8c7442; border-radius: 2px; background: linear-gradient(#1c3028e8, #0a1816); padding: 6px 2px; }
#gacha button:focus-visible, #gacha summary:focus-visible { outline: 2px solid #c1ffd1; outline-offset: 2px; }

@media (max-height: 800px) { #gacha .summonHeading > small { font-size: 9px; letter-spacing: 1px; } #gacha #gachaClose { min-height: 44px; margin-bottom: 6px; } #gacha .gachaActions { padding-top: 7px; } #gacha .summonHeading h2 { font-size: 18px; } }

`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const rand = (a: number, b: number) => a + Math.random() * (b - a);

interface Spark {
  x: number;
  y: number;
  vy: number;
  life: number;
  max: number;
  col: string;
}

export interface HallHooks {
  /** A pull button was pressed. */
  onSummon(count: 1 | 10): void;
  /** The collection control opens the heroes and summon rules. */
  onCollection(): void;
  /** The chest shop button: crowns buy chests, and chests hold stones. */
  onShop(): void;
  /** EIDOLON-CHAINS: the Summoner's plaque (a chain to hear, one going, one to bind), and the Pact Gallery's button. */
  onChain?(): void;
  onGallery?(): void;
}

export class SummoningHall {
  readonly root = el('div', 'hlWrap');
  private canvas = el('canvas', 'hlRoom');
  private actor = summoner();
  private ctx = this.canvas.getContext('2d')!;
  private count = el('div', 'hlCount');
  private shop = el('button', 'hlShop');
  /** EIDOLON-CHAINS: the Summoner's plaque over the shards' scroll, and the Pact Gallery beside the chest shop. */
  private chain = el('button', 'hlChain');
  private gallery = el('button', 'hlGallery');
  /** IAP (docs/notes/iap.md): the odds of every outcome, as Play asks where stones can be bought; always shown. */
  private oddsBtn = el('button', 'hlOddsBtn');
  private pull1 = el('button', '');
  private pull10 = el('button', 'primary');
  private still: HTMLCanvasElement | null = null;
  private glow: HTMLCanvasElement | null = null;
  /** ALIVE: the hall's own life: its candles gutter, its banners stir, the shards float, green light breathes (`ambientPaint.ts`). */
  private life = new LifePainter(SCENE_LIFE.sanctum, true);
  private lay: HallLayout = hallLayout(MIN_H);
  private scale = 2;
  private meta: Meta | null = null;
  private sparks: Spark[] = [];
  private raf = 0;
  private last = 0;
  private now = 0;
  private running = false;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private saver = saverOn();
  private gate = new FrameGate();
  private watch: ResizeObserver;

  constructor(private hooks: HallHooks) {
    if (!document.getElementById('hallStyle')) {
      const st = el('style');
      st.id = 'hallStyle';
      st.textContent = CSS;
      document.head.append(st);
    }
    const head = el('div', 'hlHead');
    const title = el('h2', 'hlTitle', 'The Rookery');
    const ledger = el('div', 'hlLedger');
    const odds = el('button', 'small hlOdds', 'View heroes →');
    ledger.append(this.count, odds);
    // (SANCTUM-TIDY: the chest shop and the Pact Gallery are small buttons in the corner under the ledger, so the room shows)
    const corner = el('div', 'hlCorner');
    corner.append(this.shop, this.oddsBtn, this.gallery);
    head.append(title, ledger, corner);
    odds.addEventListener('click', () => this.hooks.onCollection());
    const bar = el('div', 'hlBar');
    bar.append(this.pull1, this.pull10);
    const low = el('div', 'hlLow');
    this.shop.addEventListener('click', () => this.hooks.onShop());
    this.oddsBtn.addEventListener('click', () => this.meta && openOdds(this.meta));
    this.oddsBtn.title = this.oddsBtn.ariaLabel = 'Odds: the chance of every raven’s reply';
    this.oddsBtn.replaceChildren(el('i', '', '%'), el('span', '', 'Odds'));
    this.chain.addEventListener('click', () => this.hooks.onChain?.());
    this.gallery.addEventListener('click', () => this.hooks.onGallery?.());
    this.chain.hidden = this.gallery.hidden = true;
    this.shop.title = this.shop.ariaLabel = 'Chest shop: buy ravens with crowns';
    this.gallery.title = this.gallery.ariaLabel = 'Pact Gallery: the Eidolons bound';
    this.shop.replaceChildren(icon(ICONS.stones, 'hlShopIco'), el('span', '', 'Shop'));
    this.gallery.replaceChildren(el('i'), el('span', '', 'Pacts'));
    low.append(this.chain, bar);
    this.root.append(this.canvas, this.actor, head, low);
    this.pull1.addEventListener('click', () => this.hooks.onSummon(1));
    this.pull10.addEventListener('click', () => this.hooks.onSummon(10));
    this.ctx.imageSmoothingEnabled = false;
    onSettings(() => {
      this.saver = saverOn();
    });
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (e) => (this.reduced = e.matches));
    // (a test page reaches the hall as `window.__hall`)
    toolHook('__hall', this);
    this.watch = new ResizeObserver(() => this.fit());
    this.watch.observe(this.root);
    document.addEventListener('visibilitychange', () => (document.hidden ? this.halt() : this.running && this.start()));
  }

  /** Redraw the plaques and the buttons for the meta (crowns, odds, heroes recruited). */
  update(meta: Meta): void {
    this.meta = meta;
    const have = ALL_HEROES.filter((k) => meta.unlocked.includes(k)).length;
    this.count.textContent = `${have} / ${ALL_HEROES.length} Heroes`;
    const busy = false;
    this.shop.disabled = this.oddsBtn.disabled = busy;
    for (const [b, n] of [[this.pull1, 1], [this.pull10, 10]] as const) {
      // (ART-SWEEP: the stones held with the painted summoning stone)
      const held = el('small', '');
      held.append(sweepImg('stone'), ` ${stonesOf(meta).toLocaleString('en-GB')} held`);
      b.replaceChildren(`Send ${ravens(stoneCost(n))}`, held);
      b.disabled = busy || stonesOf(meta) < stoneCost(n);
    }
    // (the shards' scroll, the hero nearest to joining, is gone: the owner's "unnecessary")
    // (EIDOLON-CHAINS: the Summoner's plaque while a chain is to be heard, going or ready to bind; the gallery once the chains have begun)
    const plaque = hallPlaque(meta);
    this.chain.hidden = !plaque;
    if (plaque) {
      this.chain.className = `hlChain ${plaque.kind}`;
      this.chain.replaceChildren(el('b', '', plaque.title), el('small', '', plaque.line));
      this.chain.ariaLabel = `${plaque.title}: ${plaque.line}`;
      this.chain.disabled = busy;
    }
    this.gallery.hidden = !chainsShown(meta);

  }

  /** Start drawing (the tab is showing); resolves once the room is drawn and moving. */
  start(): Promise<void> {
    this.running = true;
    // (RAVENS stage 2: the summoning show's sheets are no longer loaded here: a draw is the Rookery's flight, and its pictures (the map,
    // the keep, the seal) are fetched and decoded as the Rookery opens, so the first draw does not decode the map as it starts)
    if (this.meta) warmRookery(this.meta);
    if (this.raf || document.hidden) return Promise.resolve();
    return loadArt().then(() => {
      if (!this.running || this.raf) return;
      this.fit();
      this.last = performance.now();
      this.raf = requestAnimationFrame((t) => this.frame(t));
    });
  }

  /** Paint one still picture without starting the loop (MENU-GLITCH: the page has its picture before it ever slides into view). */
  paintOnce(): void {
    if (this.raf || document.hidden) return;
    void loadArt().then(() => {
      if (this.raf) return;
      this.fit();
      this.draw();
    });
  }

  /** Stop drawing (another tab is showing, or a draw is sent: the Rookery's flight takes the screen). */
  stop(): void {
    this.running = false;
    this.halt();
  }

  private halt(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private fit(): void {
    const w = this.root.clientWidth;
    const h = this.root.clientHeight;
    if (!w || !h || !art) return;
    const s = w / ROOM_W;
    const lay = hallLayout(Math.floor(h / s));
    // Match the altar platform in the approved chamber artwork.
    lay.circle = { x: Math.round(ROOM_W * 0.54), y: Math.round(lay.h * 0.545) };
    if (s === this.scale && this.still && this.canvas.height === Math.floor(lay.h * s) && this.lay.h === lay.h) {
      this.canvas.style.left = `${Math.round((w - ROOM_W * s) / 2)}px`;
      return;
    }
    this.scale = s;
    this.lay = lay;
    this.canvas.width = ROOM_W * s;
    this.canvas.height = lay.h * s;
    this.canvas.style.width = `${ROOM_W * s}px`;
    this.canvas.style.height = `${lay.h * s}px`;
    this.canvas.style.left = `${Math.round((w - ROOM_W * s) / 2)}px`;
    this.ctx.imageSmoothingEnabled = false;
    this.still = this.paintStill(art, s);
    this.life.layout(this.still, this.still.width, this.still.height, { x: 0, y: 0, w: this.still.width, h: this.still.height });
    this.glow = this.paintGlow(s);
  }

  /** The approved chamber, priest and altar, painted once for this viewport. */
  private paintStill(a: Record<string, HTMLImageElement>, s: number): HTMLCanvasElement {
    const c = el('canvas');
    c.width = ROOM_W * s;
    c.height = this.lay.h * s;
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.drawImage(a.sanctum, 0, 0, c.width, c.height);

    return c;
  }

  /** Soft brazier and crystal light; brightness stays steady at rest. */
  private paintGlow(s: number, tint?: string): HTMLCanvasElement {
    const { h, braziers, pillars } = this.lay;
    const c = el('canvas');
    c.width = ROOM_W * s;
    c.height = h * s;
    const g = c.getContext('2d')!;
    const lamp = (x: number, y: number, r: number, rgb: string, al: number) => {
      const rg = g.createRadialGradient(x * s, y * s, 0, x * s, y * s, r * s);
      rg.addColorStop(0, `rgba(${rgb}, ${al})`);
      rg.addColorStop(1, `rgba(${rgb}, 0)`);
      g.fillStyle = rg;
      g.fillRect(0, 0, c.width, c.height);
    };
    for (const b of braziers) lamp(b.x, b.y - 38, tint ? 64 : 46, tint ?? '255, 150, 60', tint ? 0.6 : 0.34);
    for (const p of pillars) lamp(p.x, p.y - 56, tint ? 44 : 30, tint ?? '65, 205, 139', tint ? 0.45 : 0.22);
    return c;
  }

  // ---- drawing ----

  private frame(t: number): void {
    this.raf = requestAnimationFrame((n) => this.frame(n));
    // (COOL-RUN: 60 frames a second at the most, never the screen's 120; 30 on the battery saver: `coolRules.ts`)
    if (!this.gate.pass(t, loopFps(this.saver))) return;
    const dt = Math.min(100, t - this.last);
    this.last = t;
    this.now += dt;
    this.tick(dt);
    this.draw();
  }

  /** The sparks lifting off the circle at rest (none with reduced motion). */
  private tick(dt: number): void {
    const cx = this.lay.circle.x;
    const cy = this.lay.circle.y;
    if (!this.reduced) {
      for (let n = 5 * (dt / 1000); n > 0; n--) {
        if (n < 1 && Math.random() > n) break;
        const a = rand(0, Math.PI * 2);
        const r = Math.sqrt(Math.random());
        const col = Math.random() < 0.5 ? '#ffd86a' : '#8cebb6';
        this.sparks.push({ x: cx + Math.cos(a) * 34 * r, y: cy + Math.sin(a) * 16 * r, vy: rand(14, 34), life: 0, max: rand(700, 1500), col });
      }
    }
    for (const p of this.sparks) {
      p.life += dt;
      p.y -= p.vy * (dt / 1000);
    }
    this.sparks = this.sparks.filter((p) => p.life < p.max).slice(-160);
  }

  /** A filled ellipse made of whole-pixel rows (so it keeps hard pixel edges). */
  private ellipse(cx: number, cy: number, rx: number, ry: number): void {
    const g = this.ctx;
    const s = this.scale;
    for (let dy = -ry; dy <= ry; dy++) {
      const half = Math.round(rx * Math.sqrt(1 - (dy / ry) * (dy / ry)));
      g.fillRect((cx - half) * s, (cy + dy) * s, half * 2 * s, s);
    }
  }

  private draw(): void {
    const g = this.ctx;
    const s = this.scale;
    const a = art;
    if (!a || !this.still) return;
    const { circle } = this.lay;
    g.globalAlpha = 1;
    g.drawImage(this.still, 0, 0);
    const life = motionPlan({ reduced: this.reduced, saver: this.saver, hidden: false });
    const lt = this.now / 1000;
    this.life.regions(g, lt, life);

    // the circle's glow, breathing (ALIVE; steady with reduced motion), and its runes orbiting the rim slowly
    g.globalCompositeOperation = 'lighter';
    const breathe = life.run ? 0.5 + 0.5 * Math.sin(lt * 1.4) : 0.5;
    g.fillStyle = `rgba(65, 205, 139, ${0.1 + 0.08 * breathe})`;
    this.ellipse(circle.x, circle.y, 30, 14);
    g.fillStyle = `rgba(255, 220, 130, ${0.06 + 0.04 * breathe})`;
    this.ellipse(circle.x, circle.y, 14, 6);
    const spin = this.reduced ? 0 : this.now / 2600;
    g.fillStyle = 'rgba(255, 224, 140, 0.55)';
    for (let i = 0; i < 10; i++) {
      const ang = spin + (i * Math.PI * 2) / 10;
      g.fillRect((Math.round(circle.x + Math.cos(ang) * 36) - 1) * s, (Math.round(circle.y + Math.sin(ang) * 17) - 1) * s, 2 * s, 2 * s);
    }
    g.globalCompositeOperation = 'source-over';

    // the sparks
    for (const p of this.sparks) {
      const k = 1 - p.life / p.max;
      g.globalAlpha = Math.min(1, k * 1.6);
      g.fillStyle = p.col;
      g.fillRect(Math.round(p.x) * s, Math.round(p.y) * s, s, s);
    }
    g.globalAlpha = 1;

    // the braziers and crystals glow, guttering (ALIVE)
    if (this.glow) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.6 * (life.run ? flicker(lt, 17, 'fire') : 1);
      g.drawImage(this.glow, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    }
    this.life.lights(g, lt, life);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  }
}
