// CASTLE-GATES (docs/notes/castle-gates.md): the cards of the gates, each the standard ornate menu.
// - The shut card: a feature whose building does not stand yet ("Not yet built · Summoning Sanctum · what it opens · how to raise it"),
//   with "To the Castle" (the map glides to its plot) and Close. Never a dead end: every locked tab and button opens it.
// - The opened card: a building just raised ("The Mage Tower stands · what it opens"), with the way to its page.
// - The first relic: as the Reliquary is first built, the one sentence of what a relic is, the three the king carries, the shards owed
//   paid and revealed, and "See the Reliquary".
// The rules (which building, the stars, the words) are `sim/castleGates.ts`.

import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { relicIcon } from './relicLook';
import { RARITY_COLOUR } from './relicLookRules';
import { play } from './render/sound';
import { gateOf, gateWords, settleNote, type GateFeature } from './sim/castleGates';
import { reliquaryOf } from './sim/keptCollection';
import { KEPT, type KeptId } from './sim/keptRelics';
import type { Meta } from './sim/meta';
import type { SiteId } from './sim/castle';
import { lookPicture } from './castle';
import { isGateArt } from './castleArt';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** ART-WIRE-7: a gate's building at the head of its card: its painting, greyed while it is not built yet. */
function gatePic(site: SiteId, shut: boolean): HTMLElement {
  const box = el('div', `gatePicBox${shut ? ' shut' : ''}`);
  const pic = el('img', `gatePic${isGateArt(site) ? ' crCutout' : ''}`);
  pic.src = lookPicture(site, 1);
  pic.alt = '';
  pic.draggable = false;
  box.append(pic);
  return box;
}

/** What a relic is, in the game's one sentence (told as the Reliquary is first built). */
export const RELIC_SENTENCE =
  'A relic is a treasure the king keeps for good and carries into every battle, three at a time, each giving the whole party a lasting edge, and each growing from Rank I to V as you gather its shards.';

/** A feature not open yet: its building's card, and the way to the Castle. */
export function openShutCard(m: Meta, f: GateFeature, toCastle: () => void): void {
  play('tap');
  const w = gateWords(m, f);
  const menu = ornateMenu({ id: 'gateShut', eyebrow: w.eyebrow, title: w.title, sub: w.line });
  menu.root.dataset.gate = f;
  menu.root.addEventListener('click', (e) => e.target === menu.root && menu.close());
  // (ART-WIRE-7: the building as it will stand, greyed until it does)
  menu.body.append(gatePic(gateOf(f).site, true));
  menuNote(menuWell(menu.body), w.how);
  menuFoot(menu, { back: { word: 'close' }, primary: { label: 'To the Castle', onClick: () => (menu.close(), toCastle()) } });
}

/** A gate building just raised: what it has opened, and the way to its page. */
export function openOpenedCard(f: GateFeature, go: () => void, then: () => void = () => {}): void {
  play('levelUp');
  const g = gateOf(f);
  const menu = ornateMenu({ id: 'gateOpened', eyebrow: 'Built', title: `The ${g.name} stands`, sub: g.opens, onClose: then });
  menu.root.dataset.gate = f;
  menu.body.append(gatePic(g.site, false));
  menuNote(menu.body, OPENED_LINE[f]);
  menuFoot(menu, { back: { word: 'close' }, primary: { label: GO_LABEL[f], onClick: () => (menu.close(), go()) } });
}

/** What each building's opening says, and where its button goes. */
const OPENED_LINE: Readonly<Record<GateFeature, string>> = {
  summoning: 'Ravens fly from here to heroes across the land. The Rookery tab is open.',
  heroes: 'Your heroes gather here between battles, their ranks and skills a tap away. The Heroes tab is open.',
  spells: 'The king can learn spells and cast them in battle. The Spells tab is open.',
  relics: 'The king’s relics are kept here.',
  eidolons: 'The Eidolons can be sought and bound here, and the War Horn that calls them kept.',
};
const GO_LABEL: Readonly<Record<GateFeature, string>> = { summoning: 'To the Rookery', heroes: 'To the Hall', spells: 'To the spells', relics: 'See the Reliquary', eidolons: 'To the Shrine' };

/** The first relic: the Reliquary just built. The one sentence, the three the king carries (the starters, set), and the Reliquary. */
export function openFirstRelic(m: Meta, see: () => void, then: () => void = () => {}): void {
  play('summon');
  const set = reliquaryOf(m).set.filter((x): x is KeptId => !!x);
  const menu = ornateMenu({ id: 'gateFirstRelic', eyebrow: 'The Reliquary stands', title: 'The king’s relics', sub: 'Three relics for the whole party, in every battle', onClose: then });
  menu.body.append(el('p', 'gtSentence', RELIC_SENTENCE));
  const row = el('div', 'gtRelics');
  for (const id of set) {
    const cell = el('div', 'gtRelic');
    cell.style.setProperty('--krCol', RARITY_COLOUR[KEPT[id].rarity]);
    cell.append(relicIcon(id, 1, { px: 56, room: true }), el('b', '', KEPT[id].name));
    row.append(cell);
  }
  menu.body.append(row);
  menuNote(menu.body, 'The king carries these three from now on. More are won in chests, first clears, at Hester’s and at the Relic Altar.');
  menuFoot(menu, { back: { word: 'close' }, primary: { label: 'See the Reliquary', onClick: () => (menu.close(), see()) } });
}

/** An old save's one-time note: the buildings raised for the features it already used, so it lost nothing. */
export function openSettledCard(raised: readonly GateFeature[], toCastle: () => void): void {
  const menu = ornateMenu({ id: 'gateSettled', eyebrow: 'Your castle', title: 'Each feature has its building', sub: 'Nothing you had is lost' });
  menu.body.append(el('p', 'gtSentence', settleNote(raised)));
  const list = el('ul', 'gtRaised');
  for (const f of raised) {
    const li = el('li');
    li.append(el('b', '', gateOf(f).name), document.createTextNode(` · ${gateOf(f).opens}`));
    list.append(li);
  }
  menu.body.append(list);
  menuFoot(menu, { back: { word: 'close' }, primary: { label: 'To the Castle', onClick: () => (menu.close(), toCastle()) } });
}
