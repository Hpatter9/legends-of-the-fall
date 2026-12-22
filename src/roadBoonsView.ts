// ROAD-BOONS (docs/notes/road-boons.md): the pick of three Boons at a Long Road mid-boss's win. LONG-ROAD 5 (docs/notes/long-road-5.md):
// the owner, "it feels like a small thing with the lacklustre popup": a full-screen moment, still the standard ornate menu (a sheet the
// screen's height). Three large painted Boon cards are dealt in, one after another, each framed by its rarity (an Eidolon's hoard in its
// Eidolon's colour, a Storied Boon in gold that shimmers, standing out); a tap lifts one and lays its rule, price and story out under them;
// "Take" sweeps the card into the king's seal, the others falling away; "Skip" takes none. Reduced motion: dealt and taken without
// movement. The paintings for the frames, the seal and the backdrop drop in by file name as they land (`__ROAD_ART__`,
// `docs/notes/long-road-5-art-prompts.md`); drawn in the stylesheet until then. It changes the run only through `takeBoon`.

import { menuFoot, menuWell, ornateMenu } from './ornateMenu';
import { RELICS } from './sim/relics';
import { setOf } from './sim/relicSets';
import { takeBoon } from './sim/roadBoons';
import { twoTap } from './twoTap';
import { relicIcon } from './render/items';
import { openRelicCard } from './relicCard';
import type { Run } from './sim/run';
import type { Meta } from './sim/meta';
import { play } from './render/sound';

/** The card's last line: which hoard a Boon is of, or Storied. */
export const boonKin = (id: string): string => {
  const set = setOf(id);
  return set ? set.name : RELICS[id]?.rarity === 'storied' ? 'Storied: a rare find' : '';
};

/** The rarity a card is framed by: an Eidolon's hoard or a Storied Boon. */
export const boonFrame = (id: string): 'eidolon' | 'storied' => (RELICS[id]?.rarity === 'storied' ? 'storied' : 'eidolon');

/** The deal: each card's delay after the screen opens (ms), and the sweep into the seal's length (ms). */
export const DEAL_MS = [180, 420, 660] as const;
export const SWEEP_MS = 760;

/** The owner's paintings for the screen, by file name under `ui/long-road/`, once landed (`tools/long-road/pack.py`). */
const HAVE: readonly string[] = typeof __ROAD_ART__ !== 'undefined' ? __ROAD_ART__ : [];
const art = (name: string): string | null => (HAVE.includes(name) ? `ui/long-road/${name}.webp` : null);

/** Each card's deal delay (ms). */
const dealDelay = (i: number): number => DEAL_MS[Math.min(i, DEAL_MS.length - 1)];

const calm = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** Show the run's offer (`Run.boons`); `done` runs once it is taken or skipped, with the Boon taken. */
export function openBoonPick(run: Run, meta: Meta, done: (took?: string) => void): void {
  const offer = run.boons ?? [];
  if (!offer.length) return done();
  let picked: string | undefined;
  let settled = false;
  /** Set while the Boon taken is on its way into the seal: ends the pick with it, once. */
  let sealing: (() => void) | undefined;
  const finish = (id: string | null): void => {
    if (settled) return;
    settled = true;
    done(takeBoon(run, meta, id));
  };
  const menu = ornateMenu({
    id: 'roadBoons',
    kind: 'sheet',
    eyebrow: 'The Long Road',
    title: 'Spoils of the mid-boss',
    sub: 'Choose one Boon for the rest of this run',
    // (closed any other way than its buttons, it is skipped: the offer never waits behind another card; FIX-FINGERS: closed by the phone's
    // Back with a Boon already on its way into the seal, that Boon is the run's there and then, never a second later in the next fight)
    onClose: () => (sealing ? sealing() : finish(null)),
  });
  menu.root.classList.add('rbScreen');
  if (calm()) menu.root.classList.add('rbCalm');
  const backdrop = art('boon-backdrop');
  if (backdrop) menu.card.style.setProperty('--rb-backdrop', `url(${backdrop})`);
  // (the frames and the king's seal are one set: painted together, or drawn together where a build has none)
  const painted = [['--rb-frame-eidolon', art('boon-frame-eidolon')], ['--rb-frame-storied', art('boon-frame-storied')], ['--rb-seal', art('king-seal')]] as const;
  if (painted.every(([, url]) => url)) {
    menu.root.classList.add('rbPainted');
    for (const [name, url] of painted) menu.root.style.setProperty(name, `url(${url})`);
  }

  // (the three cards, dealt in from the seal's side, one after another)
  const stage = el('div', 'rbStage');
  const cards = offer.map((id, i) => {
    const c = el('button', `rbCard rb-${boonFrame(id)}`);
    c.type = 'button';
    c.dataset.boon = id;
    c.style.setProperty('--i', String(i));
    c.style.animationDelay = `${dealDelay(i)}ms`;
    const hoard = setOf(id);
    if (hoard) c.style.setProperty('--rb-hue', hoard.colour);
    const pic = el('span', 'rbArt');
    const icon = relicIcon(id);
    if (icon) pic.append(Object.assign(document.createElement('img'), { src: icon, alt: '', draggable: false }));
    c.append(pic, el('b', 'rbName', RELICS[id]?.name ?? id), el('small', 'rbKin', boonFrame(id) === 'storied' ? 'Storied' : hoard?.name ?? ''));
    c.addEventListener('click', () => choose(id));
    stage.append(c);
    return c;
  });
  // (the king's seal the chosen Boon is swept into)
  const seal = el('div', 'rbSeal');
  seal.setAttribute('aria-hidden', 'true');
  // (the chosen card's whole rule, price and story, laid out under the cards)
  const detail = menuWell(menu.body);
  detail.classList.add('rbDetail');
  const hint = el('p', 'rbHint', 'Tap a card to read it.');
  detail.append(hint);
  menu.body.prepend(stage, seal);

  const choose = (id: string): void => {
    if (settled) return;
    picked = id;
    for (const c of cards) c.classList.toggle('on', c.dataset.boon === id);
    detail.replaceChildren();
    const r = RELICS[id];
    const name = el('b', 'rbDetailName', r?.name ?? id);
    const kin = el('small', `rbDetailKin rb-${boonFrame(id)}`, boonKin(id));
    const rule = el('p', 'rbRule', r?.text ?? '');
    detail.append(name, kin, rule);
    if (r?.price) detail.append(el('p', 'rbPrice', `But ${r.price}.`));
    if (r?.lore) detail.append(el('p', 'rbLore', r.lore));
    const more = el('button', 'rbMore', 'The whole story');
    more.type = 'button';
    more.addEventListener('click', () => openRelicCard(run, id));
    detail.append(more);
    foot.primary!.disabled = false;
  };

  /** Take the chosen Boon: the card sweeps into the seal (the others fall away), the seal flares, and the screen closes. */
  const take = (): void => {
    const id = picked;
    if (!id || settled) return;
    settled = true;
    play('runeMerge');
    foot.primary!.disabled = true;
    if (foot.back) foot.back.disabled = true;
    const card = cards.find((c) => c.dataset.boon === id)!;
    const close = (): void => {
      if (!sealing) return;
      sealing = undefined;
      menu.close();
      done(takeBoon(run, meta, id));
    };
    sealing = close;
    if (calm() || typeof card.animate !== 'function') return close();
    // (the deal's delays are spent: the others fall away together)
    for (const c of cards) {
      c.style.animationDelay = '0ms';
      if (c !== card) c.classList.add('rbAway');
    }
    const a = card.getBoundingClientRect();
    const b = seal.getBoundingClientRect();
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    card.classList.add('rbTaken');
    const run1 = card.animate(
      [
        { transform: 'translate(0, -10px) scale(1.06)', opacity: 1 },
        { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 30}px) scale(0.7) rotate(-6deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.12) rotate(-14deg)`, opacity: 0 },
      ],
      { duration: SWEEP_MS, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' },
    );
    run1.onfinish = () => {
      seal.classList.add('rbSealed');
      setTimeout(close, 520);
    };
  };

  const foot = menuFoot(menu, {
    back: { word: 'Skip', onClick: () => undefined },
    primary: { label: 'Take', disabled: true, onClick: take },
  });
  // (FIX-FINGERS: the Boons are given up for good, so Skip asks first; the phone's Back puts the same question and never answers it. With a
  // Boon already on its way into the seal there is nothing to ask)
  const ask = twoTap(foot.back!, 'Leave them? Tap again', () => menu.close());
  menu.root.addEventListener('omback', (e) => {
    if (settled) return;
    e.preventDefault();
    ask();
  });
}
