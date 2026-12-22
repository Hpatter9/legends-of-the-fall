// The Rookery's tab: the raven tower's loft (ROOKERY-TOWER, `rookeryTowerView.ts`: the window on the night, the ravens on their perches,
// the letter desk and its candles), the send buttons and the corner's small buttons. Artwork and controls only; a draw and its showing
// are the gacha's (RAVENS 2: the Rookery's flight, in this same room).

import { openOdds } from './oddsView';
import { warmRookery } from './rookeryView';
import { roomFit } from './rookeryTowerRules';
import { TowerRoom } from './rookeryTowerView';
import { ALL_HEROES } from './sim/units';
import { stoneCost, stonesOf, type Meta } from './sim/meta';
import { ICONS, icon } from './menuArt';
import { summoner } from './summoner';
import { chainsShown, hallPlaque } from './sim/eidolonChains';
import { toolHook } from './toolHooks';
import { sweepImg } from './sweepIcons';
import { ravens } from './ravenWords';

const CSS = `
.hm-recruit, .hm-spells { padding: 0; overflow: hidden; }
.hlWrap { position: absolute; inset: 0; overflow: hidden; background: #0c0b12; }
.hlRoom { position: absolute; inset: 0; }
/* (the room's life rests while another tab is showing) */
.hlWrap.resting .hlRoom * { animation-play-state: paused !important; }
/* (the Summoner stands behind the desk's left end, clear of the perches) */
.hlRoom .summonerActor { left: 3%; top: 49.5%; width: 23%; height: 25%; }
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
#gacha { padding: calc(env(safe-area-inset-top) + 10px) 12px calc(env(safe-area-inset-bottom) + 8px); gap: 0; overflow: hidden; background: linear-gradient(#06110db3, #06110deb), url("ui/rookery-tower/backdrop.webp") center / cover #0c0b12; color: #e8e5d4; }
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
#gacha #gachaClose { display: block; width: 100%; min-height: 48px; margin: 8px 0 0; border: 2px solid #d4ad5f; box-shadow: inset 0 0 0 2px #5b6434, 0 2px 0 #010b06; font: 900 19px var(--display); letter-spacing: 1px; background: linear-gradient(110deg, #17452f, #326648 50%, #17452f); }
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

@media (max-height: 800px) { #gacha .summonHeading > small { font-size: 9px; letter-spacing: 1px; } #gacha #gachaClose { min-height: 44px; margin-top: 6px; } #gacha .gachaActions { padding-top: 7px; } #gacha .summonHeading h2 { font-size: 18px; } }

`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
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
  /** ROOKERY-TOWER: the loft at rest, every raven at home. */
  private room = new TowerRoom();
  private title = el('h2', 'hlTitle', 'The Rookery');
  private ledger = el('div', 'hlLedger');
  private low = el('div', 'hlLow');
  private actor = summoner();
  private count = el('div', 'hlCount');
  private shop = el('button', 'hlShop');
  /** EIDOLON-CHAINS: the Summoner's plaque over the shards' scroll, and the Pact Gallery beside the chest shop. */
  private chain = el('button', 'hlChain');
  private gallery = el('button', 'hlGallery');
  /** IAP (docs/notes/iap.md): the odds of every outcome, as Play asks where stones can be bought; always shown. */
  private oddsBtn = el('button', 'hlOddsBtn');
  private pull1 = el('button', '');
  private pull10 = el('button', 'primary');
  private meta: Meta | null = null;
  private watch: ResizeObserver;

  constructor(private hooks: HallHooks) {
    if (!document.getElementById('hallStyle')) {
      const st = el('style');
      st.id = 'hallStyle';
      st.textContent = CSS;
      document.head.append(st);
    }
    const head = el('div', 'hlHead');
    const title = this.title;
    const ledger = this.ledger;
    const odds = el('button', 'small hlOdds', 'View heroes →');
    ledger.append(this.count, odds);
    // (SANCTUM-TIDY: the chest shop and the Pact Gallery are small buttons in the corner under the ledger, so the room shows)
    const corner = el('div', 'hlCorner');
    corner.append(this.shop, this.oddsBtn, this.gallery);
    head.append(title, ledger, corner);
    odds.addEventListener('click', () => this.hooks.onCollection());
    const bar = el('div', 'hlBar');
    bar.append(this.pull1, this.pull10);
    const low = this.low;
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
    this.room.root.classList.add('hlRoom');
    this.room.behindDesk(this.actor);
    this.root.append(this.room.root, head, low);
    this.root.classList.add('resting');
    this.pull1.addEventListener('click', () => this.hooks.onSummon(1));
    this.pull10.addEventListener('click', () => this.hooks.onSummon(10));
    // (a test page reaches the hall as `window.__hall`)
    toolHook('__hall', this);
    this.watch = new ResizeObserver(() => this.fit());
    this.watch.observe(this.root);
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
    // (the plaque come or gone, the desk's letters are laid again)
    this.fit();

  }

  /** The tab is showing: the room is laid and its life runs. The room's paintings are fetched and decoded as the Rookery opens
   *  (`warmRookery`), so the tab and the first draw open on pictures that are ready. */
  start(): Promise<void> {
    warmRookery();
    this.fit();
    this.root.classList.remove('resting');
    this.room.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.room.live(true);
    return Promise.resolve();
  }

  /** Lay the room without setting its life going (MENU-GLITCH: the page has its picture before it ever slides into view). */
  paintOnce(): void {
    warmRookery();
    this.fit();
  }

  /** Another tab is showing, or a draw is sent (the Rookery's flight takes the screen): the room's life rests. */
  stop(): void {
    this.root.classList.add('resting');
    this.room.live(false);
  }

  private fit(): void {
    const w = this.root.clientWidth;
    const h = this.root.clientHeight;
    if (!w || !h) return;
    // (the room starts under the title's plate; the ledger lies over its rafters)
    const top = Math.round(this.title.getBoundingClientRect().bottom - this.root.getBoundingClientRect().top) - 4;
    this.room.root.style.top = `${Math.max(0, top)}px`;
    this.room.lay(roomFit(w, h - Math.max(0, top)));
    // (the waiting letters laid clear of the send buttons and, while it shows, the Summoner's plaque over them)
    const over = [...this.low.children].filter((e) => !(e as HTMLElement).hidden).map((e) => e.getBoundingClientRect().top);
    this.room.layNotes(Math.min(...over) - this.room.root.getBoundingClientRect().top);
    // (the empty cage hung clear of the ledger's plate and its button)
    this.room.hang(w, this.ledger.getBoundingClientRect().bottom - this.room.root.getBoundingClientRect().top);
  }
}
