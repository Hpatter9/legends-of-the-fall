// KEPT-RELICS (docs/notes/kept-relics-2.md): the Relic Altar, apart from the heroes' altar, so the heroes' own odds are untouched. A card of
// the standard ornate menu: a stone for two shards of a relic (Common 55%, Rare 30%, Epic 12%, Legendary 3%), every thirtieth pull a
// Legendary's (its own pity, counted on the card). A pull's bundles land and turn one after another, on SUMMON-SMOOTH's stagger
// (`flipAllTimes`); then each relic it unlocked or ranked up plays its reveal (`revealRelics`). CASTLE-GATES: its door is the Reliquary
// (the Sanctum only says where it went); a pull is saved at once and its reveals play as it lands.

import { ravensHelp } from './sim/unlock';
import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { relicIcon } from './relicLook';
import { RARITY_COLOUR } from './relicLookRules';
import { play } from './render/sound';
import { flipAllTimes } from './render/summonRules';
import { revealRelics } from './reliquaryView';
import altarArt from './art/fx/relic/relic-altar.webp';
import { ALTAR_COST, ALTAR_ODDS, ALTAR_PITY, ALTAR_SHARDS, altarPull, altarSpentLine, overWords, pityIn, rankOf, type AltarPull } from './sim/keptCollection';
import { KEPT, KEPT_RELICS } from './sim/keptRelics';
import type { Meta } from './sim/meta';
import { ravens } from './ravenWords';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** CASTLE-GATES: how long after the last bundle lands its relics' reveals begin (the bundles' landing is 0.5 s). */
export const ALTAR_REVEAL_AFTER_MS = 700;

/** The altar's odds in words. */
export const altarOdds = (): string => `${ALTAR_SHARDS} shards a raven · Common ${ALTAR_ODDS.common}%, Rare ${ALTAR_ODDS.rare}%, Epic ${ALTAR_ODDS.epic}%, Legendary ${ALTAR_ODDS.legendary}% · every ${ALTAR_PITY}th pull a Legendary's`;

/** Open the Relic Altar. `onChange` runs after a pull (the page's stones). */
export function openAltar(m: Meta, onChange: () => void, last: readonly AltarPull[] = []): void {
  if (!KEPT_RELICS.on) return;
  const menu = ornateMenu({ id: 'krAltar', eyebrow: 'The Reliquary', title: 'The Relic Altar', sub: 'Ravens for relic shards', asked: true });
  // (SECOND-HOUR: seven ravens went here a tap at a time, and nothing said what else they do)
  const other = ravensHelp(m) ? el('p', 'krLore krAltarElse', 'Sent from the Rookery instead, a raven may bring a hero.') : null;
  const head = el('div', 'krAltarHead');
  const words = el('div');
  words.append(el('p', 'krRule', `${ravens(m.stones ?? 0)} held`), el('p', 'krLore', `A Legendary's shards in ${pityIn(m)} pull${pityIn(m) === 1 ? '' : 's'} at most`));
  // (ART-WIRE-6b: the Relic Altar's own painting, its light breathing)
  const art = el('i', 'krAltarArt');
  art.style.backgroundImage = `url(${altarArt})`;
  head.append(art, words);
  if (other) words.append(other);
  menu.body.append(head);
  if (last.length) {
    // (the bundles land one after another, the heroes' altar's stagger)
    const times = flipAllTimes(last.length);
    const row = el('div', 'krPulls');
    last.forEach((p, i) => {
      const card = el('div', `krPull kr-${KEPT[p.id].rarity}`);
      card.style.setProperty('--d', `${(times[i] ?? 0) / 1000}s`);
      card.style.setProperty('--krCol', RARITY_COLOUR[KEPT[p.id].rarity]);
      // (the relic its shards are of, in its colours, held yet or not)
      card.append(relicIcon(p.id, Math.max(1, rankOf(m, p.id)), { px: 32, room: true }), el('span', 'countMark', `×${p.n}`));
      if (p.to > p.from) card.append(el('small', '', p.from ? 'Rank up' : 'New!'));
      // (FIX-PAID: shards of a relic at its highest rank come as crowns: the card says how many)
      else if (p.crowns) card.append(el('small', '', `+${p.crowns} crowns`));
      card.title = `${KEPT[p.id].name}${overWords(p.crowns)}`;
      row.append(card);
    });
    menu.body.append(row);
  }
  // (FIX-PAID: with every relic at its last rank a pull pays crowns alone: said here, before the raven goes)
  const spent = altarSpentLine(m);
  const well = menuWell(menu.body);
  if (spent) menuNote(well, spent);
  menuNote(well, altarOdds());
  const pull = (n: number): void => {
    const got = altarPull(m, n);
    if (!got.length) return;
    play(got.some((g) => KEPT[g.id].rarity === 'legendary') ? 'star' : 'summon');
    // (CASTLE-GATES: the pull is kept at once (`onChange` saves), and its reveals play as the last bundle has landed, not on Close)
    onChange();
    openAltar(m, onChange, got);
    const landed = Math.max(0, ...flipAllTimes(got.length)) + ALTAR_REVEAL_AFTER_MS;
    window.setTimeout(() => {
      if (document.getElementById('krAltar')) void revealRelics(m).then(onChange);
    }, landed);
  };
  const stones = m.stones ?? 0;
  menuFoot(menu, {
    back: { word: 'close', onClick: () => (menu.close(), void revealRelics(m).then(onChange)) },
    primary: { label: stones >= ALTAR_COST * 10 ? `Pull ×10 · ${ravens(ALTAR_COST * 10)}` : `Pull · ${ravens(ALTAR_COST)}`, disabled: stones < ALTAR_COST, onClick: () => pull(stones >= ALTAR_COST * 10 ? 10 : 1) },
  });
}
