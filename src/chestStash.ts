// The chest stash: every chest earned from an army's star milestones waits here (a vertical stack on the left of the Battle
// tab) until it is tapped; the tap plays the opening and pays the rewards, and the chest leaves the stash. Kept in its own
// small module so the home screen can mount it anywhere: `drawChestStash(host, meta, onChange)` fills a host element, and
// `showChest` is the opening moment. The rules (what is in a chest, opening it once) are in `src/sim/armyStars.ts`.

import { bookIcon } from './bookArt';
import { bookById } from './sim/bookData';
import { ORE_ICON } from './oreView';
import { ORES } from './sim/awakenMats';
import { bestChest, chestKind, openAll, openChest, sumLoot, type ChestKind, type Loot, type LootItem } from './sim/armyStars';
import { TOME_SIZES } from './sim/tomes';
import { TOME_ICON } from './tomeArt';
import { spellIcon } from './spellIcons';
import { armyById } from './sim/armies';
import { saveMeta, type Meta } from './sim/meta';
import { tierOf } from './sim/tiers';
import { play } from './render/sound';
import { ICONS, icon } from './menuArt';
import { ravenWord } from './ravenWords';
import { sweepUrl, type SweepIcon } from './sweepIconRules';

import { openScreen } from './screens';
import { iconEl } from './sweepIcons';
import { relicIcon } from './relicLook';
import { revealRelics } from './reliquaryView';
import { midArmy } from './sim/armies';
import { count } from './sim/numWords';
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** CASTLE-GATES: what a chest's Collect does next: the reveal of every relic it unlocked or ranked up, there and then (not held back until
 *  the Reliquary is next opened), saved once seen, and then `then`. */
export const thenReveal = (m: Meta, then: () => void) => (): void => {
  void revealRelics(m).then(() => {
    saveMeta(m);
    then();
  });
};

/** Fill `host` with the stash: nothing when it is empty. A tap on a chest opens it; `onChange` runs after the meta changes (and the opening is closed). */
export function drawChestStash(host: HTMLElement, m: Meta, onChange: () => void): void {
  host.replaceChildren();
  host.classList.toggle('empty', m.stash.length === 0);
  if (!m.stash.length) return;
  // (one chest stands for the whole pile: the best one waiting, with how many there are beside it; a tap opens that best one)
  const i = bestChest(m.stash);
  const c = m.stash[i];
  const army = armyById(c.army);
  const kind: ChestKind = c.daily !== undefined ? 'daily' : chestKind(c.at);
  const b = el('button', `csChest ${kind}`);
  b.setAttribute('aria-label', `${CHEST_NAME[kind]}${c.daily !== undefined ? '' : ` from ${midArmy(army?.name ?? 'army')}`}${c.first ? ` (first ${tierOf(c.tier).name} clear)` : ''}${m.stash.length > 1 ? `, ${m.stash.length} chests waiting` : ''}: tap to open`);
  b.append(chestPicture(kind, 1).root, iconEl('small', 'countMark', c.daily !== undefined ? 'Daily' : c.first ? `${tierOf(c.tier).name}` : `${c.at}★`));
  b.addEventListener('click', () => {
    // (FIX-FINGERS: the chest this button shows, wherever it lies in the pile now; opened already, the tap is nothing)
    const loot = openChest(m, m.stash.indexOf(c));
    if (!loot) return;
    saveMeta(m);
    showChest(loot, thenReveal(m, onChange));
  });
  host.append(b);
  // (OWNER-LIST A: the count in the standard's readable mark, cream on a dark pill with a gold rim, on the chest's shoulder)
  if (m.stash.length > 1) host.append(el('i', 'csCount countMark pill', `×${m.stash.length}`));
  // (several chests waiting: one tap opens them all, with one summary of what they held)
  if (m.stash.length > 1) {
    const all = el('button', 'csAll', 'Open all');
    all.type = 'button';
    all.setAttribute('aria-label', `Open all ${count(m.stash.length, 'chest')}`);
    all.addEventListener('click', () => {
      const loots = openAll(m);
      if (!loots.length) return;
      saveMeta(m);
      showChestSummary(loots, thenReveal(m, onChange));
    });
    host.append(all);
  }
}

/** The chest sprite (Craftpix platformer tileset, tinted bronze, silver and gold; the daily chest's wood is tinted violet): two frames side by side, closed then open with its treasure showing. */
const CHEST_W = 42;
const CHEST_H = 39;
/** (ART-SWEEP: the owner's painted chests, shut and open; the mythic chest wears the gold one) */
const CHESTS: Record<ChestKind, SweepIcon> = { bronze: 'chest-bronze', silver: 'chest-silver', gold: 'chest-gold', mythic: 'chest-gold', daily: 'chest-daily' };
export const CHEST_NAME: Record<ChestKind, string> = { bronze: 'Bronze chest', silver: 'Silver chest', gold: 'Gold chest', mythic: 'Mythic chest', daily: 'Daily chest' };

/** A chest picture at a whole-number scale: the shut chest, and the open one (shown when the root has the class `burst`). */
export function chestPicture(kind: ChestKind, scale: number): { root: HTMLElement } {
  const root = el('div', 'chestPic');
  root.style.width = `${CHEST_W * scale}px`;
  root.style.height = `${CHEST_H * scale}px`;
  for (const [cls, name] of [['chestShut', CHESTS[kind]], ['chestOpen', `${CHESTS[kind]}-open` as SweepIcon]] as const) {
    const f = el('div', cls);
    f.style.cssText = `position:absolute;inset:0;background:url(${sweepUrl(name)}) center / contain no-repeat`;
    root.append(f);
  }
  return { root };
}

/** MENU-GLITCH: the light burst behind an opening chest, painted once into a 520 px canvas: rays of 7 degrees every 20, in the chest's
 *  light (violet for the daily), at half strength, fading out from the middle as the old radial mask did (solid to 8% of the way to a
 *  corner, gone by 68%). A canvas's texture is its own 520 px whatever the screen's pixel ratio, where the masked gradient it
 *  replaces cost a phone two full-resolution layers. */
function raysCanvas(kind: ChestKind): HTMLCanvasElement {
  const size = 520;
  const c = el('canvas', 'chestRays');
  c.width = c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;
  const rgb = getComputedStyle(document.documentElement).getPropertyValue(kind === 'daily' ? '--p4-rgb' : '--e8-rgb').trim() || '255 184 120';
  g.fillStyle = `rgb(${rgb} / 0.5)`;
  const mid = size / 2;
  const far = mid * Math.SQRT2;
  const deg = Math.PI / 180;
  for (let a = 0; a < 360; a += 20) {
    // (a CSS conic gradient's 0 degrees is straight up, the canvas's is to the right)
    g.beginPath();
    g.moveTo(mid, mid);
    g.arc(mid, mid, far, (a - 90) * deg, (a + 7 - 90) * deg);
    g.closePath();
    g.fill();
  }
  g.globalCompositeOperation = 'destination-in';
  const fade = g.createRadialGradient(mid, mid, 0, mid, mid, far);
  fade.addColorStop(0.08, 'rgb(0 0 0)');
  fade.addColorStop(0.68, 'rgb(0 0 0 / 0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, size, size);
  return c;
}

/** The reward line's picture: the crown, the stones, a tome, an ore, a spell, a book or a relic. */
function lootIcon(it: LootItem): HTMLElement {
  if (it.type === 'crowns') return icon(ICONS.crowns, 'lootIco');
  if (it.type === 'stones') return icon(ICONS.stones, 'lootIco');
  if (it.type === 'tomes') return icon(TOME_ICON[it.size ?? 'small'], 'lootIco');
  if (it.type === 'ores') return icon(ORE_ICON[it.trait ?? ''] ?? '', 'lootIco');
  if (it.type === 'spell' && it.spell) return spellIcon(it.spell);
  if (it.type === 'book' && it.book && bookById(it.book)) return bookIcon(bookById(it.book)!, 48);
  // (KEPT-RELICS: a bundle of relic shards: the relic's own icon at the rank they took it to)
  if (it.type === 'relic' && it.relic) return relicIcon(it.relic, it.rank ?? 0, { px: 36, room: true }) /* (FIX-UI: its frame inside its row: it hid the count beside it) */;
  return el('span', 'lootIco');
}

/** The chest-opening moment: the chest shakes, its lid bursts off in a flood of light, and the rewards fly out into a row of cards. `then` runs when it is closed. */
export function showChest(loot: Loot, then: () => void): void {
  const root = el('div', `chestShow ${loot.kind}`);
  root.setAttribute('role', 'dialog');
  root.append(raysCanvas(loot.kind), el('div', 'chestGlow'));
  const title = el('div', 'chestTitle', CHEST_NAME[loot.kind]);
  const stage = el('div', 'chestStage');
  const pic = chestPicture(loot.kind, 4);
  pic.root.classList.add('shaking');
  stage.append(pic.root);
  const spark = el('div', 'chestSparks');
  for (let i = 0; i < 14; i++) {
    const s = el('i');
    s.style.setProperty('--a', `${i * 25.7}deg`);
    s.style.setProperty('--r', `${70 + (i % 4) * 26}px`);
    s.style.setProperty('--d', `${(i % 5) * 0.04}s`);
    spark.append(s);
  }
  stage.append(spark);
  const list = el('div', 'chestLoot');
  const go = el('button', 'primary chestGo', 'Collect');
  go.hidden = true;
  root.append(title, stage, list, go);
  const timers: number[] = [];
  const at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
  let fast = false;
  // (CLOSE-SCREENS: a finished screen under it (the run's recap, a result card) is closed as the chest opens; Collect closes it for good)
  const done = openScreen('chest', () => {
    timers.forEach(clearTimeout);
    root.remove();
    then();
  });
  document.body.append(root);
  go.addEventListener('click', done);
  // (a tap before the end hurries the rest along)
  root.addEventListener('click', (e) => {
    if (e.target !== go) fast = true;
  });
  at(900, () => {
    play('star');
    pic.root.classList.remove('shaking');
    pic.root.classList.add('burst');
    root.classList.add('lit');
  });
  loot.items.forEach((it, i) => {
    at(1500 + i * 520, () => {
      const card = el('div', `lootCard ${it.type}${it.prize ? ' prize' : ''}`);
      card.append(lootIcon(it), el('span', '', it.text));
      list.append(card);
      play(it.prize ? 'merge' : 'summon');
    });
  });
  const end = 1500 + loot.items.length * 520 + 500;
  at(end, () => (go.hidden = false));
  // (hurry: show everything now)
  const tick = window.setInterval(() => {
    if (!fast) return;
    clearInterval(tick);
    timers.forEach(clearTimeout);
    root.classList.add('lit');
    pic.root.classList.remove('shaking');
    pic.root.classList.add('burst');
    list.replaceChildren(
      ...loot.items.map((it) => {
        const card = el('div', `lootCard ${it.type}${it.prize ? ' prize' : ''}`);
        card.style.animation = 'none';
        card.append(lootIcon(it), el('span', '', it.text));
        return card;
      }),
    );
    go.hidden = false;
  }, 80);
  timers.push(tick as unknown as number);
}


/** The best chest kind among several (for the summary's picture and light): Mythic over gold over silver over the daily over bronze. */
const KIND_ORDER: readonly ChestKind[] = ['bronze', 'daily', 'silver', 'gold', 'mythic'];

/**
 * Open all's moment: one chest (the best of the pile) bursts once, then one summary of everything the chests held: the totals of
 * crowns, stones and each size of tome, then the spells, books and relic shards. No chest-by-chest animation; a tap hurries it along, and with
 * reduced motion everything is simply there. `then` runs when it is closed.
 */
export function showChestSummary(loots: readonly Loot[], then: () => void): void {
  const sum = sumLoot(loots);
  const kind = loots.reduce<ChestKind>((k, l) => (KIND_ORDER.indexOf(l.kind) > KIND_ORDER.indexOf(k) ? l.kind : k), 'bronze');
  const root = el('div', `chestShow chestAll ${kind}`);
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', `${count(sum.chests, 'chest')} opened`);
  root.append(raysCanvas(kind), el('div', 'chestGlow'));
  const title = el('div', 'chestTitle', `${count(sum.chests, 'chest')} opened`);
  const stage = el('div', 'chestStage');
  const pic = chestPicture(kind, 3);
  pic.root.classList.add('shaking');
  stage.append(pic.root);
  // (the totals: a tile each, the crowns, the stones and the tomes by size)
  const tiles = el('div', 'allTotals');
  const tile = (src: string, n: number, label: string) => {
    const t = el('div', 'allTile');
    t.append(icon(src, 'lootIco'), el('b', '', n.toLocaleString('en-GB')), el('small', '', label));
    tiles.append(t);
  };
  tile(ICONS.crowns, sum.crowns, 'crowns');
  // (OWNER-LIST D: the Rookery's own word; this tile said "stones" long after the currency became ravens)
  tile(ICONS.stones, sum.stones, ravenWord(sum.stones));
  for (const size of TOME_SIZES) if (sum.tomes[size]) tile(TOME_ICON[size], sum.tomes[size]!, `${size} tome${sum.tomes[size] === 1 ? '' : 's'}`);
  for (const d of sum.ores) tile(ORE_ICON[d.trait], d.n, ORES[d.trait].name);
  const found = [sum.spells.length ? `Spells learnt: ${sum.spells.length}` : '', sum.books.length ? `Books found: ${sum.books.length}` : '', sum.relics.length ? `Relic shards: ${sum.relics.length} bundle${sum.relics.length === 1 ? '' : 's'}` : ''].filter(Boolean);
  const gearHead = el('div', 'allGearHead', found.length ? found.join(' · ') : 'No spells, books or relics this time');
  const list = el('div', 'chestLoot allGear');
  for (const it of [...sum.spells, ...sum.books, ...sum.relics]) {
    const card = el('div', `lootCard spell${it.type !== 'relic' || it.prize ? ' prize' : ''}`);
    card.append(lootIcon(it), el('span', '', it.text));
    list.append(card);
  }
  const go = el('button', 'primary chestGo', 'Collect all');
  root.append(title, stage, tiles, gearHead, list, go);
  const timers: number[] = [];
  // (CLOSE-SCREENS: as one chest's opening)
  const done = openScreen('chest', () => {
    timers.forEach(clearTimeout);
    root.remove();
    then();
  });
  document.body.append(root);
  const reveal = () => {
    timers.forEach(clearTimeout);
    pic.root.classList.remove('shaking');
    pic.root.classList.add('burst');
    root.classList.add('lit', 'shown');
  };
  // (one burst, then everything at once; the tiles and cards slide in with a short stagger in CSS)
  timers.push(window.setTimeout(() => {
    play('star');
    reveal();
    timers.push(window.setTimeout(() => play(sum.relics.some((g) => g.prize) || sum.tomes.large || sum.spells.length ? 'merge' : 'summon'), 300));
  }, 700));
  root.addEventListener('click', (e) => {
    if (e.target !== go && !root.classList.contains('shown')) reveal();
  });
  go.addEventListener('click', done);
}

