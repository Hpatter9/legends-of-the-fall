// KING-FIRST 3b (docs/design/king-first.md section 10; docs/notes/king-first-3.md): the King page, in the Spells tab's place of the spellbook.
// The king's plate (name, school, level, XP, points), the three slots, the tree that scrolls sideways (its four bands: Basic, Core, Tactic and
// Ward, Grand; each spell a node with its rank and Enhancement, the passives between, the Key Passive at the end) and the well that tells and
// acts on the node picked. Upright, no scroll up and down: only the tree's band slides sideways. Built from the standard ornate menu's pieces.
//
// The rules are `src/sim/kingTree.ts`; this file only draws them and calls them.

import { chosenPassive, choosePassive, passiveBlock as spellPassiveBlock, SPELL_PASSIVES, type PassiveN } from './sim/spellPassives';
import { nodeFrame, useKingFrames } from './kingFrames';
import { menuFoot, menuNote, menuSection, menuTitle, menuWell, ornateMenu, type OrnateMenu } from './ornateMenu';
import { spellIconHtml } from './spellIcons';
import { rulerOf, type RulerId } from './rulerRules';
import { RULER_HEADS } from './rulerHeads';
import { showKingMoment } from './kingMoment';
import { twoTap } from './twoTap';
import { learnMoment } from './kingMomentRules';
import type { Meta } from './sim/meta';
import { kingLevel, kingProgress } from './sim/king';
import {
  enhance, enhanceBlock, KEY_NEED, KEYS, keyBlock, KING_ROW, KING_SLOTS, learn, learnBlock, passiveBlock, PASSIVE_RANKS, passiveUp, passiveWords, PASSIVES, pointsIn, pointsFree, pointsSpent, rankBlock,
  kingFxOf, rankUp, refund, refundCost, respec, respecCost, slotSpell, takeKey, treeOf, unslot, FREE_RESPEC_BELOW, RESET_TIMES, RESPEC_CROWNS,
} from './sim/kingTree';
import { schoolOf } from './sim/schools';
import { TOWER_ROW } from './sim/spellSources';
import { RIDERS, SPELLS, TREE_RANK_MAX, type SpellId } from './sim/spells';
import { spellCard } from './sim/spellStats';
import { iconEl, sweepImg } from './sweepIcons';
import { DECREE_ART, openDecreeCard } from './decreeCard';
import { DECREE_WHY, decreeLine, decreeOfRuler } from './decreeWords';
import { DECREES } from './sim/decrees';
import { panHints } from './treePanRules';
import { count } from './sim/numWords';
import { play } from './render/sound';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export interface KingHost {
  meta(): Meta;
  save(): void;
  ruler(): string | undefined;
  /** The week's key, for the free respec (Monday to Monday in Mountain time, `weekClock.ts`). */
  week(): string;
}

/** The four bands of the tree: the places of the school's ten in each, and the passives (by index) beside them. */
export const BANDS: readonly { name: string; places: readonly number[]; passives: readonly number[]; key?: true }[] = [
  { name: 'Basic', places: [0, 3], passives: [0, 1] },
  { name: 'Core', places: [2, 4, 7], passives: [2, 3] },
  { name: 'Tactic & Ward', places: [1, 5, 6, 8], passives: [4, 5] },
  { name: 'Grand', places: [9], passives: [], key: true },
];

type Pick = { spell: SpellId } | { passive: string } | { key: string } | null;

export function kingView(host: KingHost): { root: HTMLElement; redraw(): void } {
  useKingFrames();
  const root = el('div', 'kgPage');
  const plate = el('div', 'kgPlate');
  const slotsGrid = menuSection(root, 'Battle slots', 'tap a slot, then a learnt spell');
  slotsGrid.parentElement!.classList.add('kgSlots');
  const treeSec = el('div', 'kgTreeWrap');
  const tree = el('div', 'kgTree');
  // (LOOSE-ENDS: the tree is wider than the phone; an arrow at each edge with more of it past, a tap pans a band, `panHints`)
  const panL = el('button', 'kgPan kgPanL', '‹');
  const panR = el('button', 'kgPan kgPanR', '›');
  panL.type = panR.type = 'button';
  panL.setAttribute('aria-label', 'Earlier spells');
  panR.setAttribute('aria-label', 'More spells');
  const hints = () => {
    const h = panHints(tree.scrollLeft, tree.scrollWidth, tree.clientWidth);
    panL.hidden = !h.left;
    panR.hidden = !h.right;
  };
  const band = () => (tree.querySelector<HTMLElement>('.kgBand')?.offsetWidth ?? tree.clientWidth / 2);
  panL.addEventListener('click', () => tree.scrollBy({ left: -band(), behavior: 'smooth' }));
  panR.addEventListener('click', () => tree.scrollBy({ left: band(), behavior: 'smooth' }));
  tree.addEventListener('scroll', hints, { passive: true });
  new ResizeObserver(hints).observe(tree);
  treeSec.append(tree, panL, panR);
  const well = menuWell(root);
  well.classList.add('kgWell');
  const foot = el('div', 'kgFoot');
  root.prepend(plate);
  root.insertBefore(treeSec, well);
  root.append(foot);
  let picked: Pick = null;
  let slotAim: number | null = null;

  const school = () => schoolOf(host.ruler());
  /** FIX-SOUND: a point well spent, heard: as a rune set. */
  const spent = (ok: boolean): boolean => {
    if (ok) play('runeSet');
    return ok;
  };
  const act = (fn: () => boolean) => {
    if (fn()) host.save();
    redraw();
  };

  function drawPlate(m: Meta): void {
    const s = school();
    const p = kingProgress(m);
    const free = pointsFree(m, s.id);
    plate.replaceChildren();
    // (KING-FIRST 8: the ruler's own head in the plate's arched window)
    const crest = el('div', 'kgCrest');
    const head = document.createElement('img');
    head.className = 'kgHead';
    head.alt = '';
    head.src = RULER_HEADS[host.ruler() as RulerId] ?? RULER_HEADS.iron_stag;
    crest.append(head);
    const words = el('div', 'kgWords');
    // (a short phone's narrower plate drops "School of", so the longest title still fits its line: `kingPage.css`)
    const title = el('b', 'kgName', `${rulerOf(host.ruler()).name} · `);
    title.append(el('span', 'kgSchoolOf', 'School of '), s.name);
    title.title = `${rulerOf(host.ruler()).name} · School of ${s.name}`;
    words.append(title);
    const bar = el('div', 'kgBar');
    const fill = el('i');
    fill.style.width = `${p.need ? Math.round((100 * p.into) / p.need) : 100}%`;
    bar.append(fill);
    words.append(el('span', 'kgLevel', p.need ? `King level ${p.level} · ${p.into} / ${p.need} XP` : `King level ${p.level} · the crown's height`), bar);
    // (DECREE-EXPLAIN: the ruler's Decree, its crown and name; a tap opens its card: what it does, how it fills, why to use it)
    const dc = DECREES[decreeOfRuler(host.ruler())];
    const chip = el('button', 'kgDecree');
    chip.type = 'button';
    const crown = el('img');
    crown.src = DECREE_ART;
    crown.alt = '';
    chip.append(crown, el('span', '', `Decree · ${dc.name}`));
    chip.setAttribute('aria-label', `Your Decree: ${dc.name}. What is it?`);
    chip.addEventListener('click', () => openDecreeCard(dc.id));
    words.append(chip);
    const pts = el('div', `kgPoints${free ? ' kgHas' : ''}`, `◆ ${free}`);
    pts.title = `${free} skill point${free === 1 ? '' : 's'} to spend`;
    pts.setAttribute('aria-label', pts.title);
    plate.append(crest, words, pts);
  }

  function drawSlots(m: Meta): void {
    const t = treeOf(m, school().id);
    const body = slotsGrid;
    body.replaceChildren();
    for (let i = 0; i < KING_SLOTS; i++) {
      const id = t.slots[i];
      const b = el('button', `kgSlot${slotAim === i ? ' kgAim' : ''}`);
      b.innerHTML = `${id ? spellIconHtml(id) : '<span class="kgEmpty" aria-hidden="true">+</span>'}<b>${id ? SPELLS[id].name : 'Empty'}</b>`;
      b.setAttribute('aria-label', id ? `Slot ${i + 1}: ${SPELLS[id].name}` : `Slot ${i + 1}: empty`);
      b.addEventListener('click', () => {
        if (picked && 'spell' in picked && t.nodes[picked.spell]) return act(() => slotSpell(host.meta(), school().id, (picked as { spell: SpellId }).spell, i));
        slotAim = slotAim === i ? null : i;
        if (id) picked = { spell: id };
        redraw();
      });
      body.append(b);
    }
  }

  function spellNode(m: Meta, id: SpellId, place: number): HTMLElement {
    const t = treeOf(m, school().id);
    const node = t.nodes[id];
    const can = !node && !learnBlock(m, school().id, id);
    const b = el('button', `kgNode${node ? ' kgLearnt' : can ? ' kgOpen' : ' kgShut'}${picked && 'spell' in picked && picked.spell === id ? ' kgPicked' : ''}`);
    b.dataset.spell = id;
    b.innerHTML = `${spellIconHtml(id)}`;
    const label = el('small', 'kgNodeName', SPELLS[id].name);
    const pips = el('span', 'kgPips', node ? `${node.r}/${TREE_RANK_MAX}${node.e ? ' ◆' : ''}` : place < 2 ? '' : `Lv ${KING_ROW[place]} · `);
    if (!node && place >= 2) {
      // (FIX-UI: the Mage Tower's own picture and its level, where a text glyph of a house stood in for it)
      const tower = el('img', 'kgTower');
      tower.src = 'ui/castle/mageTower.webp';
      tower.alt = 'Mage Tower level';
      pips.append(tower, String(TOWER_ROW[place]));
    }
    // (KING-FIRST art: the painted ring round the spell, by its state)
    b.append(nodeFrame('spell', node ? (node.r >= TREE_RANK_MAX ? 'maxed' : 'learnt') : can ? 'open' : 'locked'), pips, label);
    b.setAttribute('aria-label', `${SPELLS[id].name}${node ? `, rank ${node.r}${node.e ? ', enhanced' : ''}` : ', not learnt'}`);
    b.addEventListener('click', () => {
      if (slotAim !== null && node) return act(() => {
        const ok = slotSpell(host.meta(), school().id, id, slotAim!);
        slotAim = null;
        return ok;
      });
      picked = { spell: id };
      redraw();
    });
    return b;
  }

  function passiveNode(m: Meta, pid: string): HTMLElement {
    const p = PASSIVES[school().id]!.find((x) => x.id === pid)!;
    const r = treeOf(m, school().id).passives[pid] ?? 0;
    const shut = !!passiveBlock(m, school().id, pid) && r === 0 && pointsIn(treeOf(m, school().id), school().id) < p.need;
    const b = el('button', `kgPassive${r ? ' kgLearnt' : shut ? ' kgShut' : ''}${picked && 'passive' in picked && picked.passive === pid ? ' kgPicked' : ''}`, `${r}/${PASSIVE_RANKS}`);
    b.append(nodeFrame('passive', r >= PASSIVE_RANKS ? 'maxed' : r ? 'learnt' : shut ? 'locked' : 'open'), el('small', 'kgNodeName', p.name));
    b.setAttribute('aria-label', `${p.name}, rank ${r} of ${PASSIVE_RANKS}`);
    b.addEventListener('click', () => {
      picked = { passive: pid };
      redraw();
    });
    return b;
  }

  function keyNode(m: Meta, kid: string): HTMLElement {
    const k = KEYS[school().id]!.find((x) => x.id === kid)!;
    const taken = treeOf(m, school().id).key === kid;
    const b = el('button', `kgKey${taken ? ' kgLearnt' : ''}${picked && 'key' in picked && picked.key === kid ? ' kgPicked' : ''}`);
    b.append(sweepImg('mark', 'swIco kgMark'));
    b.append(nodeFrame('key', taken ? 'maxed' : 'open'), el('small', 'kgNodeName', k.name));
    b.setAttribute('aria-label', `Key Passive: ${k.name}${taken ? ', taken' : ''}`);
    b.addEventListener('click', () => {
      picked = { key: kid };
      redraw();
    });
    return b;
  }

  function drawTree(m: Meta): void {
    const s = school();
    const scroll = tree.scrollLeft;
    tree.replaceChildren();
    for (const band of BANDS) {
      const col = el('div', 'kgBand');
      col.append(el('h4', 'kgBandName', band.name));
      const spells = el('div', 'kgBandSpells');
      for (const place of band.places) {
        const id = s.spells[place];
        if (id) spells.append(spellNode(m, id, place));
      }
      col.append(spells);
      const ps = PASSIVES[s.id];
      if (ps && band.passives.length) {
        const row = el('div', 'kgBandPassives');
        for (const i of band.passives) if (ps[i]) row.append(passiveNode(m, ps[i].id));
        col.append(row);
      }
      if (band.key && KEYS[s.id]) {
        const row = el('div', 'kgBandPassives');
        for (const k of KEYS[s.id]!) row.append(keyNode(m, k.id));
        col.append(row);
      }
      tree.append(col);
    }
    tree.scrollLeft = scroll;
  }

  /** FIX-PAID: a point back's button, with what it costs (nothing below the level where a respec stops being free). */
  const backWord = (m: Meta): string => {
    const cost = refundCost(m);
    return cost ? `Point back · ${count(cost, 'crown')}` : 'Point back';
  };

  function button(label: string, why: string | null, fn: () => boolean, primary = false): HTMLButtonElement {
    const b = el('button', `kgAct${primary ? ' kgMain' : ''}`, label);
    b.disabled = !!why;
    if (why) b.title = why;
    b.addEventListener('click', () => act(fn));
    return b;
  }

  /** KING-FIRST 9: a spell's three passives: each its name and line, and chosen, open to choose, or what it still asks. A tap chooses one;
   *  a tap on the chosen one sets the spell back to none. Free, at any time out of a fight. */
  function passiveRow(m: Meta, school: string, id: SpellId, learnt: boolean): HTMLElement {
    const box = el('div', 'kgPassBox');
    const chosen = chosenPassive(m, school, id);
    box.append(el('p', 'kgPassHead', learnt ? (chosen ? 'Passive · tap the chosen one to set it aside' : 'Passive · choose one') : 'Passives · learn the spell first'));
    const row = el('div', 'kgPassRow');
    SPELL_PASSIVES[id]!.forEach(([name, text], i) => {
      const n = (i + 1) as PassiveN;
      const why = spellPassiveBlock(m, id, n);
      const on = chosen === n;
      const b = el('button', `kgPass${on ? ' kgPassOn' : why ? ' kgPassShut' : ''}`);
      b.dataset.n = String(n);
      b.append(el('b', 'kgPassName', name), el('span', 'kgPassText', text), el('small', 'kgPassState', on ? 'Chosen' : why ?? (learnt ? 'Tap to choose' : 'Open')));
      b.disabled = !learnt || (!!why && !on);
      b.setAttribute('aria-label', `${name}: ${text}. ${on ? 'Chosen' : why ?? 'Open'}`);
      b.addEventListener('click', () => act(() => choosePassive(host.meta(), school, id, on ? 0 : n)));
      row.append(b);
    });
    box.append(row);
    return box;
  }

  function drawWell(m: Meta): void {
    const s = school();
    well.replaceChildren();
    if (!picked) {
      // (DECREE-EXPLAIN: with nothing picked, the well tells the ruler's Decree too: what it does and why to use it)
      menuNote(well, `Tap a spell or a passive in the tree. ${pointsFree(m, s.id) ? 'Your points are waiting.' : 'Each king level brings a point.'}`);
      menuNote(well, `Decree · ${decreeLine(decreeOfRuler(host.ruler()))} ${DECREE_WHY}`).classList.add('kgDecreeNote');
      return;
    }
    const acts = el('div', 'kgActs');
    if ('spell' in picked) {
      // (KING-FIRST 10, the owner's rule: no scrolling: a spell's node opens as a card over the tree, `drawNode`)
      menuNote(well, `Tap a spell or a passive in the tree. ${pointsFree(m, s.id) ? 'Your points are waiting.' : 'Each king level brings a point.'}`);
      return;
    } else if ('passive' in picked) {
      const pid = picked.passive;
      const p = PASSIVES[s.id]!.find((x) => x.id === pid)!;
      const r = treeOf(m, s.id).passives[pid] ?? 0;
      well.append(el('h3', 'kgWellTitle', `${p.name} · ${r}/${PASSIVE_RANKS}`));
      well.append(el('p', 'kgWellText', `Passive: ${passiveWords(p)}.${p.need ? ` Opens at ${p.need} points spent.` : ''}`));
      acts.append(button('Raise · 1 point', passiveBlock(m, s.id, pid), () => spent(passiveUp(host.meta(), s.id, pid)), true));
      // (FIX-PAID: the button says what the point back costs, as a spell's does; it took the crowns unsaid)
      if (r) acts.append(button(backWord(m), m.crowns < refundCost(m) ? 'Not enough crowns' : null, () => refund(host.meta(), s.id, { passive: pid })));
    } else {
      const kid = picked.key;
      const k = KEYS[s.id]!.find((x) => x.id === kid)!;
      const taken = treeOf(m, s.id).key === kid;
      well.append(el('h3', 'kgWellTitle', `Key Passive · ${k.name}`));
      well.append(el('p', 'kgWellText', `${k.text}. One of two; opens at ${KEY_NEED} points spent.`));
      if (taken) acts.append(button(backWord(m), m.crowns < refundCost(m) ? 'Not enough crowns' : null, () => refund(host.meta(), s.id, { key: true })));
      else acts.append(button('Take · 1 point', keyBlock(m, s.id, kid), () => spent(takeKey(host.meta(), s.id, kid)), true));
    }
    well.append(acts);
  }

  /** KING-FIRST 10, the owner's rule (no scrolling): a picked spell's node, a card over the tree: its rank, cost and words, its
   *  Enhancement, its buttons (learn, rank up, enhance, the slot, a point back) and its three passives; closed by "Close" or a tap
   *  outside it, which sets the pick aside. Filled afresh after each change while it is open. */
  let node: OrnateMenu | null = null;
  function drawNode(m: Meta): void {
    if (!picked || !('spell' in picked)) {
      if (node) {
        const n = node;
        node = null;
        n.close();
      }
      return;
    }
    const s = school();
    const id = picked.spell;
    const sp = SPELLS[id];
    const nd = treeOf(m, s.id).nodes[id];
    const sub = nd ? (nd.r >= TREE_RANK_MAX ? 'Max rank' : `Rank ${nd.r} of ${TREE_RANK_MAX}`) : 'Not learnt';
    if (!node) {
      node = ornateMenu({ id: 'kgNodeCard', title: sp.name, eyebrow: `School of ${s.name}`, asked: true, onClose: () => {
        node = null;
        if (picked && 'spell' in picked) {
          picked = null;
          redraw();
        }
      } });
      node.card.classList.add('kgNodeCard');
      menuFoot(node, { back: { word: 'close' } });
      // (a tap outside the card, on its veil, closes it too)
      const veil = node.root;
      const close = node.close;
      veil.addEventListener('click', (e) => {
        if (e.target === veil) close();
      });
    }
    menuTitle(node, sp.name, sub);
    const body = node.body;
    body.replaceChildren();
    const top = el('div', 'kgNodeTop');
    const ic = el('span', 'kgNodeIcon');
    ic.innerHTML = spellIconHtml(id);
    const words = el('div', 'kgNodeWords');
    words.append(el('p', 'kgWellText', sp.text), el('p', 'kgWellRider', `Enhancement: ${RIDERS[id]}${nd?.e ? ' (taken)' : ''}`));
    top.append(ic, words);
    body.append(top, statBlock(m, s.id, id, !!nd));
    const acts = el('div', 'kgActs');
    if (!nd) {
      const why = learnBlock(m, s.id, id);
      acts.append(button('Learn · 1 point', why, () => {
        if (!learn(host.meta(), s.id, id)) return false;
        // (KING-FIRST 8: the first time a spell is learnt, the king's moment: the ruler and the spell's emblem)
        const k = host.meta().king;
        if (k) showKingMoment(learnMoment(k, id, sp.name, treeOf(host.meta(), s.id).slots.includes(id)), host.ruler() as RulerId);
        return true;
      }, true));
      if (why) acts.append(el('span', 'kgWhy', why));
    } else {
      acts.append(button('Rank up · 1', rankBlock(m, s.id, id), () => spent(rankUp(host.meta(), s.id, id)), true));
      if (!nd.e) acts.append(button('Enhance · 1', enhanceBlock(m, s.id, id), () => spent(enhance(host.meta(), s.id, id))));
      const t = treeOf(m, s.id);
      if (t.slots.includes(id)) acts.append(button('Take out', null, () => unslot(host.meta(), s.id, id)));
      else acts.append(button('Put in a slot', t.slots.length >= KING_SLOTS ? 'Tap a slot above to swap it' : null, () => slotSpell(host.meta(), s.id, id, t.slots.length)));
      acts.append(button(backWord(m), m.crowns < refundCost(m) ? 'Not enough crowns' : null, () => refund(host.meta(), s.id, { spell: id })));
    }
    body.append(acts);
    // (KING-FIRST 9: the spell's three passives side by side, one chosen; each opened by the king's level and the spell's casts)
    if (SPELL_PASSIVES[id]) body.append(passiveRow(m, s.id, id, !!nd));
  }

  /** KING-FIRST 10: the spell's numbers as the fight reads them, and what a Rank up makes of them ("Blow 50 → 56 ▲"), or "Max rank";
   *  read from the sim's own tables (`spellStats.ts`), never typed here. A spell not yet learnt shows its first rank's. */
  function statBlock(m: Meta, sid: string, id: SpellId, known: boolean): HTMLElement {
    const card = spellCard(kingFxOf(m, sid), id);
    const box = el('div', 'kgStats');
    for (const l of card.lines) {
      const row = el('span', `kgStat${l.next && known ? ' kgStatUp' : ''}`);
      row.append(el('b', '', l.label), document.createTextNode(` ${l.now}`));
      if (l.next && known) row.append(iconEl('span', 'kgStatNext', ` → ${l.next} ${l.mark}`));
      box.append(row);
    }
    if (known) box.append(el('span', 'kgStatHead', card.max ? 'Max rank' : `Rank up · rank ${card.rank} → ${card.rank + 1}`));
    return box;
  }

  function drawFoot(m: Meta): void {
    const s = school();
    foot.replaceChildren();
    const spent = pointsSpent(treeOf(m, s.id), s.id);
    const cost = respecCost(m, host.week(), s.id);
    const b = el('button', 'kgAct kgRespec', cost ? `Respec · ${count(cost, 'crown')}` : 'Respec · free');
    b.disabled = spent === 0 || m.crowns < cost;
    // (FIX-UI: it asks first: the free one acted at once on a stray tap, and the next one costs crowns)
    const level = kingLevel(m);
    const later = level >= FREE_RESPEC_BELOW ? RESET_TIMES * RESPEC_CROWNS * level : 0;
    const ask = cost ? `Take back all points for ${count(cost, 'crown')}?` : later ? `Take back all points? The next costs ${count(later, 'crown')}` : 'Take back all points? Tap again';
    twoTap(b, ask, () => act(() => respec(host.meta(), s.id, host.week())));
    foot.append(el('span', 'kgSpent', `${spent} point${spent === 1 ? '' : 's'} spent`), b);
  }

  function redraw(): void {
    const m = host.meta();
    drawPlate(m);
    drawSlots(m);
    drawTree(m);
    drawWell(m);
    drawFoot(m);
    drawNode(m);
    requestAnimationFrame(hints);
  }

  return { root, redraw };
}
