// IAP (docs/notes/iap.md): the Shop, a standard ornate sheet reached by the coin medallion beside the trophy on the home screen. Four sections
// (Stones, Crowns, Bundles and Starter, Cosmetics), each item with its picture, contents and the local price the store reports; "Restore
// purchases" in the foot. Only a build with a provider shows it (`providerFor`: the Play app, or the web build with `?shop=fake` under the tools' automation); the web
// page and the GitHub release's app have no Shop at all. Offline, it says it needs a connection; the game itself plays on.
//
// A purchase is granted here, in the page: `grantPurchase` adds to the meta (once per transaction) and the guarded save keeps it at once.
// Nothing here touches a fight.

import { sweepUrl } from './sweepIconRules';
import { setSetting } from './settings';
import stones1 from './art/treasury/shop_stones_1.webp';
import stones2 from './art/treasury/shop_stones_2.webp';
import stones3 from './art/treasury/shop_stones_3.webp';
import stones4 from './art/treasury/shop_stones_4.webp';
import crowns1 from './art/treasury/shop_crowns_1.webp';
import crowns2 from './art/treasury/shop_crowns_2.webp';
import crowns3 from './art/treasury/shop_crowns_3.webp';
import starterArt from './art/treasury/shop_starter.webp';
import recruitArt from './art/treasury/shop_bundle_recruit.webp';
import warlordArt from './art/treasury/shop_bundle_warlord.webp';
import regaliaArt from './art/treasury/costume_regalia.png';
import knightArt from './art/treasury/costume_knight.png';
import lanternArt from './art/treasury/costume_lantern.png';
import emberArt from './art/treasury/ruler_ember.webp';
import starlitArt from './art/treasury/ruler_starlit.webp';
import starfallArt from './art/treasury/starfall_cardback.webp';
import { offerPageTutorials } from './tutorialView';
import { menuChoice, menuFoot, menuNote, menuSection, menuWell, ornateMenu, type OrnateMenu } from './ornateMenu';
import { saveMeta, type Meta } from './sim/meta';
import { STORE, inApp } from './appUpdate';
import { ICONS, icon } from './menuArt';
import {
  bonusOf,
  contentsOf,
  grantBought,
  lookForMissed,
  meetStore,
  noteStarter,
  OWNED_KEY,
  ownedFrom,
  PRODUCT_IDS,
  PRODUCTS,
  productOwned,
  providerFor,
  readOwned,
  recoverMissed,
  starterLeft,
  starterState,
  type Grant,
  type Owned,
  type Product,
} from './iapRules';
import { fakeProvider, RC_KEY, revenueCatProvider, type Customer, type PurchasesProvider, type StoreItem } from './purchases';
import { toolsOn } from './toolHooks';

let provider: PurchasesProvider | null | undefined;

/** This build's provider, made once (null: no Shop in this build). */
export function shopProvider(): PurchasesProvider | null {
  if (provider === undefined) {
    // (RELEASE-TRIM: the fake store, `?shop=fake`, where every purchase succeeds, answers only under automation, as the test page's other
    //  flags do: a player's address bar cannot open it, `toolHooks.ts`)
    const which = providerFor(STORE, inApp(), typeof location === 'undefined' || !toolsOn() ? '' : location.search, RC_KEY);
    provider = which === 'revenuecat' ? revenueCatProvider() : which === 'fake' ? fakeProvider({ delay: 250 }) : null;
  }
  return provider;
}
/** Whether this build has a Shop. */
export const shopOn = (): boolean => !!shopProvider();

/** What the store says is owned for good, as last heard (kept on the device apart from the save). */
export function ownedNow(): Owned {
  try {
    return readOwned(localStorage.getItem(OWNED_KEY));
  } catch {
    return { entitlements: [] };
  }
}
/** COSMETICS: the event the page hears when what is owned for good changes (a purchase, a restore, a refund): Duchess's battle sheet is
 *  dressed again for it (`main.ts`). */
export const OWNED_CHANGED = 'legends-owned';
function keepOwned(c: Customer): void {
  const was = ownedNow().entitlements.join();
  const now = ownedFrom(c.entitlements);
  try {
    localStorage.setItem(OWNED_KEY, JSON.stringify(now));
  } catch {
    /* (a full storage: the store tells us again next time) */
  }
  if (now.entitlements.join() !== was) window.dispatchEvent(new Event(OWNED_CHANGED));
}

const online = (): boolean => typeof navigator === 'undefined' || navigator.onLine !== false;

/** At start (a Shop build, online): the store's record is read, the cosmetics kept in step, and a purchase the app closed before granting is
 *  granted now. `changed` is told when the save gained something (the page redraws its top bar). */
export async function startPurchases(m: Meta, changed: () => void): Promise<void> {
  const p = shopProvider();
  if (!p || !online()) return;
  try {
    await p.start();
    // (FIX-PAID: the save's first meeting with the store is kept at once, before anything can be bought: see `meetStore`)
    if (meetStore(m, Date.now())) saveMeta(m);
    const c = await p.customer();
    keepOwned(c);
    const got = recoverMissed(m, c.txns, Date.now());
    if (got.length) {
      saveMeta(m);
      changed();
      showGranted(got, 'A purchase from before has arrived');
    }
  } catch {
    /* (no store just now: the next start tries again) */
  }
}

/** The page's look at the starter pack: its 72 hours begin once the second army is cleared. True if they began now. */
export function lookStarter(m: Meta): boolean {
  if (!shopOn()) return false;
  const from = m.purchases?.starterFrom;
  const began = noteStarter(m, Date.now());
  // (FIX-LATE-GAME: saved too when a start written by a clock that was ahead is brought back to now)
  if (began || m.purchases?.starterFrom !== from) saveMeta(m);
  return began;
}
/** The Shop's medallion wears the "new" pip while the starter pack is on offer. */
export const starterOnOffer = (m: Meta): boolean => shopOn() && starterState(m, ownedNow(), Date.now()) === 'open';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The item's picture, from the round-2 art (`art-source/round2/`, cut by `tools/iap/art.py` into `src/art/treasury/`): a pile, a chest, a
 *  costume, a ruler; the starter and the bundles are wide banners behind their card (`bannerOf`). */
const ART: Record<string, string> = {
  shop_stones_1: stones1, shop_stones_2: stones2, shop_stones_3: stones3, shop_stones_4: stones4,
  shop_crowns_1: crowns1, shop_crowns_2: crowns2, shop_crowns_3: crowns3,
  shop_starter: starterArt, shop_bundle_recruit: recruitArt, shop_bundle_warlord: warlordArt,
  costume_regalia: regaliaArt, costume_knight: knightArt, costume_lantern: lanternArt,
  ruler_ember: emberArt, ruler_starlit: starlitArt, starfall_cardback: starfallArt,
};
/** The wide banners: the starter pack and the bundles. */
const bannerOf = (p: Product): string | undefined => (p.kind === 'starter' || p.kind === 'bundle' ? ART[p.art] : undefined);

function pictureOf(p: Product): HTMLElement {
  const box = el('span', `iapPic iap-${p.kind}`);
  const url = ART[p.art];
  if (url) {
    const im = el('img', `iapArt${/^costume_/.test(p.art) ? ' pixel' : ''}`);
    im.src = url;
    im.alt = '';
    im.draggable = false;
    box.append(im);
  } else box.append(icon(p.kind === 'crowns' ? ICONS.crowns : p.kind === 'stones' ? ICONS.stones : sweepUrl('coin-pile'), 'iapIco'));
  return box;
}

/** The card after a purchase (or a recovered one): what was added. */
function showGranted(gs: Grant[], title = 'Thank you'): void {
  const menu = ornateMenu({ id: 'iapDone', eyebrow: 'The Treasury', title, sub: 'added to your keep', asked: true });
  const well = menuWell(menu.body);
  for (const g of gs) {
    const lines = contentsOf(g.product);
    well.append(el('p', '', `${g.product.name}: ${lines.length ? lines.join(', ') : 'yours for good'}`));
  }
  // (COSMETICS: a look bought can be put on at once; it can always be taken off in Settings, Ruler and Duchess)
  const wear = gs.map((g) => wearOf(g.product.id)).find((w) => w);
  menuFoot(menu, { back: { word: 'close' }, ...(wear ? { primary: { label: 'Wear it now', onClick: () => { wear(); menu.close(); } } } : {}) });
}

/** What putting on a bought look does (the wardrobe puts on its first costume); none for anything else. */
function wearOf(id: string): (() => void) | undefined {
  const costume = ({ look_duchess_regalia: 'regalia', look_duchess_knight: 'knight', look_duchess_lantern: 'lantern', bundle_wardrobe: 'regalia' } as const)[id as 'look_duchess_regalia'];
  if (costume) return () => setSetting('duchessHat', costume);
  if (id === 'look_starfall') return () => setSetting('starfall', true);
  // (COSMETICS: a bought ruler takes the throne; their school is a free ruler's, so the spells re-fit as on any change of ruler)
  if (id === 'ruler_ember' || id === 'ruler_starlit') return () => {
    setSetting('rulerPicked', true);
    setSetting('ruler', id === 'ruler_ember' ? 'ember_sovereign' : 'starlit_empress');
  };
  return undefined;
}

/** Open the Shop over the home screen. `changed` is told after a purchase (the page redraws its top bar). */
export function openTreasury(m: Meta, changed: () => void): OrnateMenu | null {
  const p = shopProvider();
  if (!p) return null;
  // (FIX-PAID: a save that was offline at the start meets the store here, and that is saved before a purchase can be made)
  if (meetStore(m, Date.now())) saveMeta(m);
  lookStarter(m);
  const menu = ornateMenu({ id: 'iapShop', eyebrow: 'The Treasury', title: 'Shop', sub: 'ravens, crowns and new looks', kind: 'sheet', asked: true, onClose: () => {
    window.removeEventListener('online', redraw);
    window.removeEventListener('offline', redraw);
  } });
  menu.root.classList.add('iapShop');
  let prices: Map<string, string> | null = null;
  let trouble = '';
  let busy = false;
  /** (FIX-PAID: the purchases begun since the Shop opened: a look at the store's record that a purchase overtook is thrown away) */
  let buys = 0;
  let restored = '';

  const priceOf = (id: string): string => prices?.get(id) ?? (trouble ? '—' : '…');

  function item(grid: HTMLElement, pr: Product, extra: (string | [string, 'pay' | 'lock'])[] = [], sold = false): void {
    const owned = productOwned(pr, ownedNow());
    const lines: (string | [string, 'pay' | 'lock'])[] = [...contentsOf(pr), ...(pr.blurb && pr.kind === 'cosmetic' ? [pr.blurb] : [])];
    const bonus = bonusOf(pr);
    if (bonus) lines.push([`+${bonus}% more`, 'pay']);
    lines.push(...extra);
    if (!pr.ready) lines.push(['Coming soon', 'lock']);
    // (COSMETICS: a look bought is worn from Settings, Ruler and Duchess)
    else if (owned || sold) lines.push([pr.kind === 'cosmetic' ? 'Owned · wear it in Settings, Ruler and Duchess' : 'Owned', 'pay']);
    const b = menuChoice(grid, { title: pr.name, lines, disabled: busy || !pr.ready || owned || sold || !prices?.has(pr.id) });
    b.classList.add('iapItem');
    b.dataset.product = pr.id;
    const banner = bannerOf(pr);
    if (banner) {
      // (a whole row: the banner across its top, the words under it)
      b.classList.add('iapWide');
      const im = el('img', 'iapBanner');
      im.src = banner;
      im.alt = '';
      im.draggable = false;
      b.prepend(im);
    } else b.prepend(pictureOf(pr));
    if (pr.ready && !owned && !sold) b.append(el('span', 'iapPrice', priceOf(pr.id)));
    b.addEventListener('click', () => void buy(pr));
  }

  function draw(): void {
    menu.body.replaceChildren();
    if (!online()) {
      menuWell(menu.body).append(el('p', '', 'The Shop needs a connection. Everything else in the game plays offline as ever.'));
      menuFoot(menu, { back: { word: 'back' }, primary: { label: 'Restore purchases', onClick: () => {}, disabled: true } });
      return;
    }
    if (trouble) menuNote(menu.body, trouble);
    if (restored) menuNote(menu.body, restored);
    const o = ownedNow();
    const now = Date.now();
    const stones = menuSection(menu.body, 'Ravens', 'each raven carries one plea', 2);
    for (const pr of PRODUCTS.filter((x) => x.kind === 'stones')) item(stones, pr);
    const crowns = menuSection(menu.body, 'Crowns', 'for chests, the castle and more', 2);
    for (const pr of PRODUCTS.filter((x) => x.kind === 'crowns')) item(crowns, pr);
    const bundles = menuSection(menu.body, 'Bundles and starter', 'more for less', 2);
    const st = starterState(m, o, now);
    const starter = PRODUCTS.find((x) => x.kind === 'starter')!;
    if (st === 'open') item(bundles, starter, [[starterLeft(m, now), 'pay']]);
    else if (st === 'bought') item(bundles, starter, [], true);
    for (const pr of PRODUCTS.filter((x) => x.kind === 'bundle')) item(bundles, pr);
    if (st === 'waiting') menuNote(bundles.parentElement!, 'A one-time starter pack is offered for 72 hours once you clear your second army.');
    const looks = menuSection(menu.body, 'Cosmetics', 'new looks only: everything you can earn stays free', 2);
    for (const pr of PRODUCTS.filter((x) => x.kind === 'cosmetic')) item(looks, pr);
    menuNote(menu.body, 'Everything here has fixed contents. The ravens’ odds are on the Odds button in the Rookery. The game is whole without buying anything.');
    menuFoot(menu, { back: { word: 'back' }, primary: { label: 'Restore purchases', onClick: () => void restore(), disabled: busy } });
  }
  const redraw = (): void => {
    if (online() && !prices) void load();
    draw();
  };
  window.addEventListener('online', redraw);
  window.addEventListener('offline', redraw);

  async function load(): Promise<void> {
    try {
      await p!.start();
      const items: StoreItem[] = await p!.products(PRODUCT_IDS);
      prices = new Map(items.map((x) => [x.id, x.price]));
      trouble = '';
    } catch (e) {
      trouble = `The Shop could not reach the store just now (${(e as Error).message || 'no answer'}). Try again later.`;
    }
    if (document.getElementById('iapShop')) draw();
    if (!trouble) await lookBack();
  }

  /** FIX-PAID: a purchase left half done is looked for here too, as the prices load, not only at the start and on Restore: a player who
   *  was offline at the start need not start the app again. Never while a purchase is being made, nor from an answer one overtook. */
  async function lookBack(): Promise<void> {
    if (busy) return;
    const began = buys;
    try {
      const seen = await lookForMissed(m, p!, Date.now, () => busy || buys !== began);
      if (!seen) return;
      keepOwned(seen.customer);
      if (!seen.got.length) return;
      saveMeta(m);
      changed();
      if (document.getElementById('iapShop')) draw();
      showGranted(seen.got, 'A purchase from before has arrived');
    } catch {
      /* (no answer just now: Restore, or the next start, looks again) */
    }
  }

  async function buy(pr: Product): Promise<void> {
    if (busy) return;
    busy = true;
    buys++;
    draw();
    if (meetStore(m, Date.now())) saveMeta(m);
    const r = await p!.buy(pr.id);
    busy = false;
    if (r.ok) {
      keepOwned(r.customer);
      // (FIX-PAID: granted by the store's own record of the account, so the next start's look at that record finds nothing owed: `grantBought`)
      const got = grantBought(m, r.txn, r.customer.txns, Date.now());
      saveMeta(m);
      changed();
      draw();
      showGranted(got);
    } else {
      restored = r.why === 'cancelled' ? '' : `The purchase did not go through${r.message ? ` (${r.message})` : ''}. Nothing was charged here.`;
      draw();
    }
  }

  async function restore(): Promise<void> {
    if (busy) return;
    busy = true;
    draw();
    try {
      const c = await p!.restore();
      keepOwned(c);
      const got = recoverMissed(m, c.txns, Date.now());
      if (got.length) {
        saveMeta(m);
        changed();
      }
      restored = c.entitlements.length ? 'Your purchases are restored.' : 'Nothing to restore on this account.';
    } catch {
      restored = 'The store could not be reached to restore purchases. Try again later.';
    }
    busy = false;
    draw();
  }

  draw();
  if (online()) void load();
  // (the Shop's tutorial, the first time it opens: fixed contents, the odds, Restore)
  offerPageTutorials('shop');
  return menu;
}
