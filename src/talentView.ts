// The Talents panel of the hero sheet: a line of how many points the hero has, and a button that opens its talent tree in
// place. The tree is the four first-row nodes over the two pairs of tiers 2 and 3, as icon tiles joined by lines; a tile is
// locked, available, learned or ruled out (the other of its pair was chosen). A tap on a tile opens a box over the page with what
// it does, what it costs, and Learn (spend the point) or Back; the bar below has the shard exchange and the Respec (which asks for a
// second tap). Reads and changes the meta only through `talents.ts`; the icons are the talent glyphs (`talentArt.ts`: 32px, drawn
// at 2x, never smoothed), one for each kind of effect (`sim/talentGlyph.ts`). Over the tree, "Auto" (TALENT-AUTO) shows the nodes
// `sim/talentAuto.ts` would learn for the free points, in order, in the same box, and learns them on Confirm.

import { answersSure } from './sureRules';
import { saveMeta, type Meta } from './sim/meta';
import { KITS } from './sim/abilities';
import {
  DEEP_TREE_POINTS, FULL_TREE_POINTS, MAX_SHARD_POINTS, SHARD_POINT_COST, TIER_COST, TIER_LEVEL, TREES, boughtOf, buyPoint, canBuyPoint, costOf, treePaid, learn, nodeOf, picksOf, pointsEarned, pointsFree, pointsSpent, respec, respecCost, shardsToSpend,
  whyNot, type TalentNode,
} from './sim/talents';
import { TALENT_ICONS } from './talentArt';
import { warmIcon } from './menuArt';

// (the talent pictures are decoded as the page loads, so a tree redrawn after a pick shows no empty frame)
for (const u of Object.values(TALENT_ICONS)) warmIcon(u);
import { glyphOf } from './sim/talentGlyph';
import { autoPlan, planCost } from './sim/talentAuto';
import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import { count } from './sim/numWords';
import { heroName } from './sim/heroNames';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const button = (text: string, cls = ''): HTMLButtonElement => {
  const b = el('button', cls, text);
  b.type = 'button';
  return b;
};

/** Where each node sits in the tree, in percent across and in px down (`talents.css` sizes the box to match). */
export const ROW_Y: readonly number[] = [0, 34, 138, 242, 346, 450, 554, 658];
const X_BY_TIER: Record<number, number[]> = { 1: [12.5, 37.5, 62.5, 87.5], 2: [30, 70], 3: [30, 70], 4: [30, 70], 5: [30, 70], 6: [30, 70], 7: [30, 70] };
export const nodeX = (n: TalentNode): number => X_BY_TIER[n.tier][Number(n.id.slice(-1).charCodeAt(0)) - 97];

export type NodeState = 'taken' | 'available' | 'locked' | 'ruled';
/** What a node is now: learned, learnable, ruled out by its pair, or locked behind points or an earlier row. */
export function stateOf(meta: Meta, kind: string, n: TalentNode): NodeState {
  if (picksOf(meta, kind).includes(n.id)) return 'taken';
  const why = whyNot(meta, kind, n.id);
  if (why === null) return 'available';
  return why.startsWith('You chose') ? 'ruled' : 'locked';
}

/** A tile for one node: its icon on a frame that shows the state, with its cost. */
export function nodeTile(n: TalentNode, state: NodeState): HTMLButtonElement {
  const tile = button('', `tNode ${state} t${n.tier}`);
  const img = el('img');
  img.alt = '';
  img.draggable = false;
  img.decoding = 'sync';
  img.src = TALENT_ICONS[glyphOf(n)];
  tile.append(img, el('i', 'tCost', String(TIER_COST[n.tier])));
  tile.title = n.name;
  tile.setAttribute('aria-label', `${n.name}, ${state}`);
  return tile;
}

/** TALENT-AUTO's list of nodes, in the order they would be learned: each one's picture, name, row and cost. */
export function planList(kind: string, ids: readonly string[]): HTMLElement {
  const list = el('ol', 'tPlan');
  for (const id of ids) {
    const n = nodeOf(kind, id);
    if (!n) continue;
    const li = el('li');
    const pic = el('img');
    pic.alt = '';
    pic.draggable = false;
    pic.decoding = 'sync';
    pic.src = TALENT_ICONS[glyphOf(n)];
    li.append(pic, el('b', '', n.name), el('small', '', `Tier ${n.tier} · ${costOf(n)} pt`));
    li.title = n.text;
    list.append(li);
  }
  return list;
}

/** The panel for a hero kind. `changed` is told after anything is learned, bought or respecced; `open` shows the tree at once. */
export function drawTalents(meta: Meta, kind: string, changed: () => void = () => {}, open = false): HTMLElement {
  const panel = el('div', 'tPanel');
  const tree = TREES[kind];
  const commit = () => {
    saveMeta(meta);
    changed();
  };
  let sel: string | undefined;
  let confirming = false;
  let askedAt = 0;
  /** The node just learned: its tile plays a short one-shot pop (no flashing). */
  let popped: string | undefined;

  const overview = () => {
    // (FIX-UI: the tree has its own "‹ Back"; the page's, right under it, steps aside while the tree is open: `tTreeOpen`)
    panel.classList.remove('tTreeOpen');
    panel.replaceChildren(el('h4', '', 'Talents'));
    const taken = picksOf(meta, kind).map((id) => nodeOf(kind, id)).filter((n): n is TalentNode => !!n);
    const free = pointsFree(meta, kind);
    panel.append(el('p', 'tSum', `${free} point${free === 1 ? '' : 's'} to spend · ${taken.length} learned · ${pointsSpent(meta, kind)} of ${FULL_TREE_POINTS + DEEP_TREE_POINTS} points used`));
    const row = el('div', 'tChips');
    for (const n of taken) row.append(nodeTile(n, 'taken'));
    if (taken.length) panel.append(row);
    else panel.append(el('p', 'tSum dim', 'None yet. A hero earns a point every 3 levels, one more at each level milestone from 40, and spare renewed oaths buy more.'));
    const open = button('Open talents', free > 0 ? 'primary' : '');
    open.addEventListener('click', () => {
      sel = undefined;
      view();
    });
    panel.append(open);
  };

  /** The box over the page for a node: its picture, name, cost, what it does, and Learn or Close. A standard ornate menu (INT-386). */
  const ask = (n: TalentNode) => {
    const state = stateOf(meta, kind, n);
    const menu = ornateMenu({
      id: 'talentAsk', eyebrow: `Tier ${n.tier} · ${costOf(n)} point${costOf(n) > 1 ? 's' : ''}`, title: n.name,
      onClose: () => {
        sel = undefined;
        view();
      },
    });
    const well = menuWell(menu.body);
    well.classList.add('tAskWell');
    const pic = el('img', 'tBig');
    pic.decoding = 'sync';
    pic.src = TALENT_ICONS[glyphOf(n)];
    pic.alt = '';
    pic.draggable = false;
    well.append(pic, el('p', '', n.text));
    if (n.tier === 2 || n.tier === 4) {
      const skill = KITS[kind]?.skill;
      // (FIX-WORDS: only a node whose words name that skill; an ultimate's node, or one for skill 2 and the ultimate, changes another)
      if (skill && n.text.includes(skill.name)) menuNote(menu.body, `Changes ${skill.name}.`);
    }
    const free = pointsFree(meta, kind);
    if (state === 'taken') menuNote(menu.body, 'Learned.').classList.add('tGood');
    else if (state === 'available') menuNote(menu.body, `You have ${free} point${free === 1 ? '' : 's'}.`);
    else menuNote(menu.body, whyNot(meta, kind, n.id) ?? '').classList.add('tBad');
    menuFoot(menu, {
      back: { word: 'close' },
      primary: state === 'available' ? {
        label: `Learn (${costOf(n)} point${costOf(n) > 1 ? 's' : ''})`,
        onClick: () => {
          if (learn(meta, kind, n.id)) popped = n.id;
          commit();
          menu.close();
        },
      } : undefined,
    });
    // (a tap outside the box is Close too)
    menu.root.addEventListener('click', (e) => {
      if (e.target === menu.root) menu.close();
    });
  };

  /** TALENT-AUTO: the box over the page with what Auto would learn, in order, and Confirm (learn them, as a tap on each would) or Cancel.
   *  A standard ornate menu (INT-386). */
  const autoAsk = (plan: string[]) => {
    const free = pointsFree(meta, kind);
    const cost = planCost(kind, plan);
    const menu = ornateMenu({ id: 'talentAuto', eyebrow: 'Auto-spend', title: heroName(kind) });
    menuNote(menu.body, `Learns ${plan.length} talent${plan.length === 1 ? '' : 's'} for ${cost} of your ${free} point${free === 1 ? '' : 's'}, chosen to suit the hero and taken down the tree, in this order:`);
    menuWell(menu.body).append(planList(kind, plan));
    if (free > cost) menuNote(menu.body, `${free - cost} point${free - cost === 1 ? '' : 's'} kept for the next row.`);
    const { primary } = menuFoot(menu, {
      back: { word: 'Cancel' },
      primary: {
        label: 'Confirm',
        onClick: () => {
          for (const id of plan) {
            if (!learn(meta, kind, id)) break;
            popped = id;
          }
          menu.close();
          sel = undefined;
          commit();
          view();
        },
      },
    });
    menu.root.addEventListener('click', (e) => {
      if (e.target === menu.root) menu.close();
    });
    primary!.focus();
  };

  const view = () => {
    panel.classList.add('tTreeOpen');
    panel.replaceChildren();
    const free = pointsFree(meta, kind);
    const head = el('div', 'tHead');
    head.append(el('h4', '', `${heroName(kind)} · Talents`), el('b', 'tPoints', `${free} / ${pointsEarned(meta, kind)}`));
    panel.append(head, el('small', 'tSub', 'Points free of points earned. Learn two of the first row to open the second, and one of a row to open the next. The last four rows open at levels 40, 60, 80 and 100.'));
    // (TALENT-AUTO: only when there is something the free points can learn now)
    const plan = autoPlan(meta, kind);
    if (plan.length) {
      const auto = button(`Auto: spend ${planCost(kind, plan)} point${planCost(kind, plan) === 1 ? '' : 's'}`, 'primary tAuto');
      auto.addEventListener('click', () => {
        confirming = false;
        autoAsk(plan);
      });
      panel.append(auto);
    }

    // the tree: lines under the tiles
    const box = el('div', 'tTree');
    const w = 100;
    const h = ROW_Y[7] + 80;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'tLines');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    const states = new Map(tree.nodes.map((n) => [n.id, stateOf(meta, kind, n)]));
    for (const a of tree.nodes) {
      for (const c of tree.nodes) {
        if (c.tier !== a.tier + 1) continue;
        const line = document.createElementNS(ns, 'line');
        line.setAttribute('x1', String(nodeX(a)));
        line.setAttribute('y1', String(ROW_Y[a.tier] + 36));
        line.setAttribute('x2', String(nodeX(c)));
        line.setAttribute('y2', String(ROW_Y[c.tier] + 36));
        const lit = states.get(a.id) === 'taken' && states.get(c.id) !== 'ruled';
        line.setAttribute('class', `tLine ${lit ? 'lit' : states.get(c.id) === 'ruled' ? 'ruled' : ''}`);
        svg.append(line);
      }
    }
    box.style.height = `${h}px`;
    box.append(svg);
    for (const n of tree.nodes) {
      const tile = nodeTile(n, states.get(n.id)!);
      tile.style.left = `${nodeX(n)}%`;
      tile.style.top = `${ROW_Y[n.tier] + 36}px`;
      if (sel === n.id) tile.classList.add('sel');
      if (popped === n.id) tile.classList.add('pop');
      tile.addEventListener('click', () => {
        sel = n.id;
        confirming = false;
        popped = undefined;
        view();
        ask(n);
      });
      box.append(tile);
    }
    for (const [i, label] of ['Stats', 'Choose one', 'Choose one', ...[4, 5, 6, 7].map((t) => `Choose one · level ${TIER_LEVEL[t]}`)].entries()) {
      const tag = el('small', 'tRow', label);
      tag.style.top = `${ROW_Y[i + 1] - 15}px`;
      box.append(tag);
    }
    panel.append(box);

    // shards, respec
    const bar = el('div', 'tBar');
    const bought = boughtOf(meta, kind);
    // (FIX-PAID 2: the oaths' button is shut once the hero's points pay for its whole tree, and the line under it says so in the place of
    // the rank's reassurance, so the bar is no taller)
    const buy = button(`Oaths: ${SHARD_POINT_COST} for a point`, canBuyPoint(meta, kind) ? 'primary' : '');
    buy.disabled = !canBuyPoint(meta, kind);
    buy.addEventListener('click', () => {
      buyPoint(meta, kind);
      commit();
      view();
    });
    const cost = respecCost(meta, kind);
    const re = button(confirming ? `Tap again: ${count(cost, 'crown')}` : cost ? `Respec (${count(cost, 'crown')})` : 'Respec', confirming ? 'primary' : '');
    re.disabled = !cost || meta.crowns < cost;
    re.addEventListener('click', () => {
      if (!confirming) {
        confirming = true;
        askedAt = performance.now();
        view();
        return;
      }
      // (FIX-FINGERS: a finger's bounce is no answer)
      if (!answersSure(askedAt, performance.now())) return;
      respec(meta, kind);
      confirming = false;
      commit();
      view();
    });
    bar.append(buy, re);
    panel.append(bar, el('small', 'tSub', `${shardsToSpend(meta, kind)} spare renewed oath${shardsToSpend(meta, kind) === 1 ? '' : 's'} · ${bought} of ${MAX_SHARD_POINTS} oath points bought. ${treePaid(meta, kind) ? 'Every talent is paid for: no more to buy.' : 'Spending oaths never lowers a rank.'} You have ${count(meta.crowns, 'crown')}.`));
    const back = button('‹ Back');
    back.addEventListener('click', () => {
      confirming = false;
      overview();
    });
    panel.append(back);
  };

  // (TALENT-ARROWS: the Upgrades list's "Spend" opens the tree itself)
  if (open) view();
  else overview();
  return panel;
}
