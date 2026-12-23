// The Eidolon chains on the page (EIDOLON-CHAINS, batch 5, `docs/notes/eidolon-chains.md`): a piece's sigil and its card, the quest
// log's Eidolons tab, the Pact Gallery, and the Summoner's plaque in the Sanctum. The rules are in `sim/eidolonChains.ts`; the binding's
// ceremony is `eidolonBinding.ts`.
//
// The pieces have no paintings of their own yet: a piece's sigil is the painted gear icon its data names (`PieceDef.art`, from
// `src/art/gear/`), set in a ring of its Eidolon's colour. Unbound Eidolons show as their card's silhouette with a "?".

import { autoButton } from './autoAsk';
import { menuFoot, ornateMenu } from './ornateMenu';
import { canAutoQuest } from './sim/autoReplay';
import { showWhenPainted } from './paintReady';
import gearIndex from './art/gear/index.json';
import { cardUrl, figureUrl } from './eidolonCall';
import { CHAIN_FILMS } from './eidolonCineRules';
import { filmOf } from './eidolonFilmRules';
import { eidolonById, type Eidolon } from './sim/eidolons';
import { boundOf, chooseEidolon, chosenOf, HORN, HORN_FULL, hornFull, hornHeld, hornOf } from './sim/warHorn';
import { hornStateLine } from './eidolonRules';
import type { Meta } from './sim/meta';
import { chainById, chains, hiddenChain, opensWith, type ChainDef, type PieceDef } from './sim/eidolonChainData';
import { activeChain, chainDone, chainState, currentPart, offeredChain, partBlocked, partLocked, piecesOf, readyToBind, stepsOf, trialDue, lastStepOf, type PieceFound, sixDone, partNeed, partText } from './sim/eidolonChains';
import { placeWords, SUMMONER_ON_IT } from './sim/duchessChain';
import { castOf, questBattleById } from './sim/questBattles';
import { battleWon } from './sim/questRun';
import { heroName } from './sim/heroNames';
import { play } from './render/sound';
import { destinationOf, type Destination } from './sim/questGoto';
import { takeMeThere } from './questGo';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
const img = (src: string, cls: string): HTMLImageElement => {
  const i = el('img', cls);
  i.alt = '';
  i.decoding = 'async';
  i.draggable = false;
  i.src = src;
  return i;
};

const eidolonOf = (c: ChainDef): Eidolon => eidolonById(c.eidolon)!;
/** The Eidolon's full name: "Askel, the Cinderhound". */
const fullName = (e: Eidolon): string => `${e.name}, ${e.title}`;

/* ------------------------------------------------------------------ a piece's sigil and card */

/** A piece's sigil: its borrowed painting (the big gear atlas, 128 px cells) in a ring of the Eidolon's colour; a missing piece is a dim
 *  ring with "?". */
export function pieceSigil(piece: PieceDef | null, cls = ''): HTMLElement {
  const s = el('span', `ecnSigil${piece ? ' got' : ''}${cls ? ` ${cls}` : ''}`);
  if (!piece) {
    s.append(el('b', '', '?'));
    return s;
  }
  const n = (gearIndex.items as Record<string, number>)[piece.art];
  const art = el('i', 'ecnSigilArt');
  // (DUCHESS-EIDOLON: the five things from the hay, the owner's paintings in one strip)
  const hay = /^hay:(\d)$/.exec(piece.art);
  if (hay) {
    art.style.backgroundImage = 'url(eidolons/duchess-pieces.webp)';
    art.style.backgroundSize = '500% 100%';
    art.style.backgroundPosition = `${(Number(hay[1]) / 4) * 100}% 0`;
  }
  if (n !== undefined) {
    const { cols, rows } = gearIndex;
    art.style.backgroundImage = 'url(gear/gear-128.webp)';
    art.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
    art.style.backgroundPosition = `${((n % cols) / (cols - 1)) * 100}% ${(Math.floor(n / cols) / (rows - 1)) * 100}%`;
  }
  s.append(art);
  s.title = piece.name;
  return s;
}

/** Where a piece belongs: its chain and the part that finds it. */
export function pieceInfo(id: string): PieceFound | undefined {
  for (const c of chains()) {
    const i = c.parts.findIndex((p) => p.piece.id === id);
    if (i >= 0) return { chain: c.id, part: i, piece: c.parts[i].piece };
  }
  return undefined;
}

let cardLayer: HTMLElement | null = null;

/** A piece's card over the page (the victory card, the log): its sigil, name and two lines, and what comes next. A tap on Continue (or
 *  outside it) closes it. `next` is the line under it ("Part 2 of 3 begins: The Kennel Fires"). */
export function showPieceCard(found: PieceFound, opts: { next?: string; onClose?: () => void } = {}): void {
  closePieceCard();
  const c = chainById(found.chain);
  if (!c) return;
  const e = eidolonOf(c);
  const layer = el('div', 'ecnLayer');
  const card = el('div', `ecnPiece el-${e.element}`);
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', `A piece found: ${found.piece.name}`);
  card.append(
    el('small', 'ecnKicker', c.noGiver ? `Found in the hay · ${found.part + 1} of ${c.parts.length}` : `A piece of ${e.name}'s pact · ${found.part + 1} of ${c.parts.length}`),
    pieceSigil(found.piece, 'big'),
    el('b', 'ecnPieceName', found.piece.name),
    el('p', 'ecnPieceLine', found.piece.lines[0]),
    el('p', 'ecnPieceLine dim', found.piece.lines[1]),
  );
  if (opts.next) card.append(el('p', 'ecnNext', opts.next));
  const go = el('button', 'primary', 'Continue');
  card.append(go);
  layer.append(card);
  const close = () => {
    closePieceCard();
    opts.onClose?.();
  };
  go.addEventListener('click', close);
  layer.addEventListener('click', (ev) => ev.target === layer && close());
  document.body.append(layer);
  cardLayer = layer;
  play('setChime3');
}
export function closePieceCard(): void {
  cardLayer?.remove();
  cardLayer = null;
}

/** The line under a piece's card: the next part, or the binding. */
export function nextWords(m: Meta, found: PieceFound): string {
  const c = chainById(found.chain);
  const cur = currentPart(m);
  if (c?.noGiver) return cur?.chain.id === c.id ? 'There is something else in the straw.' : 'She is at the north gate.';
  if (c && cur?.chain.id === c.id) return `Part ${cur.index + 1} of ${stepsOf(c)} begins: ${cur.part.title}`;
  // (EIDOLON-TRIAL: the last piece found, the Eidolon tests the keep first)
  const due = trialDue(m);
  if (c && due?.chain.id === c.id) return `Part ${stepsOf(c)} of ${stepsOf(c)} begins: ${due.trial.part.title}. ${eidolonOf(c).name} waits to test the keep.`;
  if (c && readyToBind(m)?.id === c.id) return `Every piece is found. Take them to the Summoner in the Rookery to bind ${eidolonOf(c).name}.`;
  return '';
}

/* ------------------------------------------------------------------ the quest log's Eidolons tab */

export interface ChainHooks {
  /** Fight a chain's quest battle (the party with its cast locked in). */
  fight?(battle: string, auto?: number): void;
  /** The quest battle saved part-way, if one is. */
  saved?(): string | null;
  /** Go to the Summoner (the Recruit tab's Sanctum). */
  summoner?(): void;
  /** Play a chain's prologue again. */
  story?(chain: string): void;
  /** "Take me there": where a part's goal is done (`sim/questGoto.ts`). */
  goTo?(dest: Destination): void;
}

/** A chain's Eidolon as a picture: its card when bound, its silhouette with "?" otherwise. */
function eidolonFace(c: ChainDef, m: Meta, cls: string): HTMLElement {
  const e = eidolonOf(c);
  const done = chainDone(m, c);
  const box = el('span', `${cls} el-${e.element}${done ? ' bound' : ' sleeping'}`);
  // (the card is a painting with its ground; the silhouette is the figure's, which stands on nothing)
  box.append(img(done ? cardUrl(e.id) : figureUrl(e.id), 'ecnFaceArt'));
  if (!chainDone(m, c)) box.append(el('b', 'ecnQ', '?'));
  return box;
}

/** A chain's pieces as a row of sigils (found lit, the rest "?"). */
function pieceRow(c: ChainDef, m: Meta, onPiece?: (p: PieceDef, i: number) => void): HTMLElement {
  const row = el('div', 'ecnPieces');
  const got = piecesOf(m, c).map((p) => p.id);
  c.parts.forEach((p, i) => {
    const has = got.includes(p.piece.id);
    const s = pieceSigil(has ? p.piece : null);
    if (has && onPiece) {
      const b = el('button', 'ecnPieceBtn');
      b.setAttribute('aria-label', p.piece.name);
      b.append(s);
      b.addEventListener('click', () => onPiece(p.piece, i));
      row.append(b);
    } else row.append(s);
  });
  return row;
}

/** The Eidolons tab: the six chains, easiest first, each as far as the save has gone. */
export function drawEidolonsTab(list: HTMLElement, m: Meta, hooks: ChainHooks): void {
  list.append(el('p', 'ecnIntro', `Six old guardians once answered the keep's War Horn. Find the pieces of a pact and the Summoner binds its Eidolon. One chain at a time.`));
  const going = activeChain(m);
  const offer = offeredChain(m);
  let at: HTMLElement | undefined;
  for (const c of chains()) {
    // (DUCHESS-EIDOLON: the seventh is told of nowhere in the log until the six are bound)
    if (hiddenChain(c, sixDone(m)) && !chainDone(m, c)) continue;
    const e = eidolonOf(c);
    const done = chainDone(m, c);
    const st = chainState(m, c.id);
    const card = el('div', `ecnChain el-${e.element}${done ? ' bound' : going === c ? ' going' : ''}`);
    const body = el('div', 'ecnBody');
    const known = done || !!st || offer === c;
    body.append(el('b', 'ecnName', c.noGiver && !done ? c.title : known ? fullName(e) : 'Something sleeps here'));
    if (done) {
      body.append(el('small', 'ecnState', chosenOf(m) === e.id ? 'Bound · answers the War Horn' : 'Bound'));
      if (c.parts.length) body.append(pieceRow(c, m, (p, i) => showPieceCard({ chain: c.id, part: i, piece: p })));
    } else if (offer === c) {
      body.append(el('small', 'ecnState', c.noGiver ? 'There is a light in the stable, and nobody has lit it.' : c.giver.told ? `${c.giver.name} stands by the altar, waiting to be followed.` : `${c.giver.name} has something to tell you.`));
      if (hooks.summoner) {
        const go = el('button', 'primary ecnGo', c.noGiver ? 'Go and see' : 'To the Rookery');
        go.addEventListener('click', () => hooks.summoner!());
        body.append(go);
      }
    } else if (st && readyToBind(m) === c) {
      body.append(pieceRow(c, m, (p, i) => showPieceCard({ chain: c.id, part: i, piece: p })), el('small', 'ecnState', c.noGiver ? 'She is at the door of the Rookery.' : 'Every piece found: the Summoner can bind it.'));
      if (hooks.summoner) {
        const go = el('button', 'primary ecnGo', c.noGiver ? 'To the Rookery' : 'Bind at the Rookery');
        go.addEventListener('click', () => hooks.summoner!());
        body.append(go);
      }
    } else if (st && trialDue(m)?.chain === c) {
      // (EIDOLON-TRIAL: every piece found, and the Eidolon tests the keep before it is bound)
      const t = trialDue(m)!.trial;
      body.append(pieceRow(c, m, (pc, i) => showPieceCard({ chain: c.id, part: i, piece: pc })));
      body.append(el('small', 'ecnPart', `Part ${stepsOf(c)} of ${stepsOf(c)}: ${t.part.title}`), el('small', 'ecnGoal', t.part.text));
      body.append(el('small', 'ecnSaid', c.noGiver ? t.part.begin : `${e.name}: “${t.part.begin}”`));
      const qb = questBattleById(t.id);
      if (qb && hooks.fight) {
        const cast = castOf(m, qb);
        if (!cast) body.append(el('small', 'ecnWarn', `Needs ${[...new Set(qb.cast.flatMap((sl) => [...sl.heroes, ...(sl.standIns ?? [])]))].map(heroName).join(' or ')}: recruit one to take this on`));
        else {
          const go = el('button', 'primary ecnGo', hooks.saved?.() === qb.id ? `Continue: ${qb.title}` : `Fight: ${qb.title}`);
          go.addEventListener('click', () => hooks.fight!(qb.id));
          body.append(go);
        }
      }
    } else if (st) {
      const cur = currentPart(m)!;
      const p = cur.part;
      body.append(pieceRow(c, m, (pc, i) => showPieceCard({ chain: c.id, part: i, piece: pc })));
      body.append(el('small', 'ecnPart', `Part ${cur.index + 1} of ${stepsOf(c)}: ${p.title}`), el('small', 'ecnGoal', partText(m, p)));
      if (p.hint) body.append(el('small', 'ecnSaid', p.hint));
      const bar = el('i', 'qlBar');
      const fill = el('span');
      fill.style.width = `${Math.round((cur.progress / partNeed(m, p)) * 100)}%`;
      bar.append(fill);
      body.append(bar, el('small', 'ecnSaid', c.giver.told ? p.begin : `${c.giver.name}: “${p.begin}”`));
      const blocked = partBlocked(m, p);
      const locked = partLocked(m, p);
      if (locked) body.append(el('small', 'ecnWarn', locked));
      else if (blocked) body.append(el('small', 'ecnWarn', `Needs ${[...new Set(blocked)].map(heroName).join(' or ')}: recruit one to take this on`));
      else if (p.goal.kind === 'battle' && hooks.fight) {
        const qb = questBattleById(p.goal.battle)!;
        const go = el('button', 'primary ecnGo', hooks.saved?.() === qb.id ? `Continue: ${qb.title}` : `Fight: ${qb.title}`);
        go.addEventListener('click', () => hooks.fight!(qb.id));
        body.append(go);
      } else if (p.goal.kind !== 'battle' && hooks.goTo) {
        // (UI batch 1: a way to where the part's goal is done)
        const go = takeMeThere(p.title, destinationOf(m, p.goal), hooks);
        go.classList.add('ecnGo');
        body.append(go);
      }
    } else {
      body.append(el('small', 'ecnState', `Opens with ${opensWith(c)}.`));
    }
    // (the story so far, to read again: the prologue, and a replay of the chain's battle once won)
    if ((st || done) && c.prologue) {
      const more = el('div', 'ecnMore');
      if (hooks.story) {
        const story = el('button', 'ecnLink', 'Story');
        story.addEventListener('click', () => hooks.story!(c.id));
        more.append(story);
      }
      for (const p of c.parts) {
        if (p.goal.kind !== 'battle' || !battleWon(m, p.goal.battle) || !hooks.fight || going?.id === c.id && currentPart(m)?.part === p) continue;
        const battle = p.goal.battle;
        const again = el('button', 'ecnLink', `Replay ${questBattleById(battle)!.title}`);
        again.title = 'Fight it again for practice: no reward';
        again.addEventListener('click', () => hooks.fight!(battle));
        more.append(again);
        if (canAutoQuest(m, battle)) more.append(autoButton(m, questBattleById(battle)!.title, (n) => hooks.fight!(battle, n), 'ecnLink auto'));
      }
      // (EIDOLON-TRIAL: the trial too, once won, for practice)
      const t = lastStepOf(c);
      if (t && battleWon(m, t.id) && hooks.fight) {
        const again = el('button', 'ecnLink', `Replay ${questBattleById(t.id)!.title}`);
        again.title = 'Fight it again for practice: no reward';
        again.addEventListener('click', () => hooks.fight!(t.id));
        more.append(again);
        if (canAutoQuest(m, t.id)) more.append(autoButton(m, questBattleById(t.id)!.title, (n) => hooks.fight!(t.id, n), 'ecnLink auto'));
      }
      if (more.childElementCount) body.append(more);
    }
    card.append(c.noGiver && !done ? stableFace() : eidolonFace(c, m, 'ecnFace'), body);
    list.append(card);
    if (going === c || offer === c) at = card;
  }
  // (DUCHESS-EIDOLON: the seventh is the last of a long list: hers is brought into view as the tab opens)
  if (at && (going ?? offer)?.noGiver) requestAnimationFrame(() => at!.scrollIntoView({ block: 'nearest' }));
}

/** DUCHESS-EIDOLON: her chain shows the bare place, never her figure, until she has come. */
function stableFace(): HTMLElement {
  const box = el('span', 'ecnFace');
  box.append(img('eidolons/duchess-place-bare.webp', 'ecnFaceArt'));
  return box;
}

/* ------------------------------------------------------------------ the Summoner's plaque in the Sanctum */

// (SANCTUM-TIDY: the plaque's words are pure now, in `sim/eidolonChains.ts`, so a test can say what a bound save shows)
export { hallPlaque } from './sim/eidolonChains';

/* ------------------------------------------------------------------ the Pact Gallery */

let gallery: HTMLElement | null = null;

/** The seventh place's words for this save (`placeWords`). */
const placeOf = (c: ChainDef, m: Meta): { head: string; words: string } => placeWords(boundOf(m).filter((id) => id !== c.eidolon).length, chainState(m, c.id) ? piecesOf(m, c).length : undefined, chainDone(m, c));

/** DUCHESS-EIDOLON: the seventh place, wide under the six: bare, with hoof prints before it, until Duchess lies down in it. */
function seventhPlace(c: ChainDef, m: Meta, onTap: () => void): HTMLElement {
  const e = eidolonOf(c);
  const done = chainDone(m, c);
  const a = el('button', `ecnAlcove ecnSeventh el-${e.element}${done ? ' bound' : ''}${chosenOf(m) === e.id ? ' chosen' : ''}`);
  a.setAttribute('aria-label', done ? fullName(e) : 'A seventh place');
  a.append(img(`eidolons/duchess-place-${done ? 'filled' : 'bare'}.webp`, 'ecnPlaceArt'));
  const label = el('span', 'ecnLabel');
  const w = placeOf(c, m);
  label.append(el('b', '', w.head), ...(done ? [] : [el('small', '', w.words)]));
  a.append(label);
  a.addEventListener('click', onTap);
  return a;
}

export interface GalleryHooks {
  save(): void;
  /** Watch an Eidolon's binding again. */
  watch?(chain: string): void;
}

/** HORN-QUIET: the War Horn's state in the Pact Gallery, its home now it shows on no menu: its painting at its fill, how full it is, and
 *  how it fills (`hornState` words). */
function hornLine(m: Meta): HTMLElement {
  const row = el('div', 'ecnHorn');
  row.dataset.state = hornFull(m) ? 'full' : 'filling';
  row.style.setProperty('--fill', String(Math.min(1, hornOf(m) / HORN_FULL)));
  const art = el('span', 'ecnHornArt');
  art.append(img(`eidolons/horn-empty.webp`, 'ecnHornEmpty'), img(`eidolons/horn-light.webp`, 'ecnHornLit'));
  row.append(art, el('span', 'ecnHornWords', hornStateLine(hornOf(m), HORN.BOSS, HORN.FOE)));
  return row;
}

/** The Pact Gallery: six alcoves, the bound Eidolons in theirs with their card and line, the rest as silhouettes with "?". A tap on one
 *  opens its card (a bound one may be chosen to answer the horn, and its binding watched again). */
export function openPactGallery(m: Meta, hooks: GalleryHooks): void {
  closePactGallery();
  // (DUCHESS-EIDOLON: the seventh is not counted until she has come: the count would give her away)
  const listed = chains().filter((c) => c.eidolon !== 'duchess' || chainDone(m, c));
  const bound = listed.filter((c) => chainDone(m, c)).length;
  // (LOOSE-ENDS: the standard ornate card, `#pactGallery`, as the Sanctum's other cards are; Close at its foot)
  // (HORN-QUIET: the Eidolon Shrine's page, and the War Horn's home now it is on no menu: how full it is, how it fills, who answers it)
  const menu = ornateMenu({ id: 'pactGallery', eyebrow: 'The Eidolon Shrine', title: 'Pact Gallery', sub: `${bound} of ${listed.length} Eidolons bound`, onClose: () => void (gallery = null) });
  menu.card.classList.add('ecnGalleryMenu');
  const box = menu.body;
  box.append(el('p', 'ecnIntro', 'The one chosen fights beside you: it answers the War Horn when the horn is full in a fight.'));
  if (hornHeld(m)) box.append(hornLine(m));
  const grid = el('div', 'ecnAlcoves');
  for (const c of chains()) {
    if (c.eidolon === 'duchess') {
      // (her place shows once the first Eidolon is bound)
      if (hornHeld(m)) grid.append(seventhPlace(c, m, () => detail(c)));
      continue;
    }
    const e = eidolonOf(c);
    const done = chainDone(m, c);
    const a = el('button', `ecnAlcove el-${e.element}${done ? ' bound' : ''}${chosenOf(m) === e.id ? ' chosen' : ''}`);
    a.setAttribute('aria-label', done ? fullName(e) : 'An Eidolon not yet bound');
    a.append(eidolonFace(c, m, 'ecnNiche'));
    const label = el('span', 'ecnLabel');
    if (done) label.append(el('b', '', e.name), el('small', '', e.title));
    else {
      const st = chainState(m, c.id);
      label.append(el('b', '', '?'), el('small', '', st ? `${piecesOf(m, c).length} of ${c.parts.length} pieces` : 'Something sleeps here'));
    }
    a.append(label);
    a.addEventListener('click', () => detail(c));
    grid.append(a);
  }
  box.append(grid);
  const panel = el('div', 'ecnDetail');
  panel.hidden = true;
  box.append(panel);
  const detail = (c: ChainDef) => {
    const e = eidolonOf(c);
    const done = chainDone(m, c);
    panel.hidden = false;
    panel.className = `ecnDetail el-${e.element}`;
    panel.replaceChildren();
    if (!done && c.eidolon === 'duchess') {
      const st = chainState(m, c.id);
      const w = placeOf(c, m);
      panel.append(el('b', '', w.head), el('p', '', w.words), ...(st ? [] : [el('p', '', `The Summoner: “${SUMMONER_ON_IT}”`)]));
    } else if (!done) {
      const st = chainState(m, c.id);
      panel.append(el('b', '', 'Something sleeps here'), el('p', '', st ? `Its pact is being gathered: ${piecesOf(m, c).length} of ${c.parts.length} pieces found.` : `Its chain opens with ${opensWith(c)}.`));
    } else {
      const words = el('div', 'ecnDWords');
      words.append(el('b', '', fullName(e)), el('small', '', `${e.attack} · ${e.element}`), el('span', '', e.rider));
      const top = el('div', 'ecnDTop');
      top.append(img(cardUrl(e.id), 'ecnDArt'), words);
      panel.append(top);
      const line = c.binding?.find((b) => b.who === 'eidolon')?.text ?? e.line;
      panel.append(el('p', 'ecnDLine', e.told ? placeOf(c, m).words : `“${line}”`));
      if (e.told) panel.append(el('p', '', 'Best kept until you need her.'));
      if (c.parts.length) panel.append(pieceRow(c, m, (p, i) => showPieceCard({ chain: c.id, part: i, piece: p })));
      const row = el('div', 'ecnDRow');
      if (chosenOf(m) !== e.id) {
        const choose = el('button', 'primary', 'Answer the horn');
        choose.addEventListener('click', () => {
          if (chooseEidolon(m, e.id)) hooks.save();
          openPactGallery(m, hooks);
        });
        row.append(choose);
      } else row.append(el('span', 'ecnChosen', 'Answers the War Horn'));
      if (hooks.watch && c.binding) {
        // (EIDOLON-CINE-OFF: with the chains' films off the binding is its card, read again; EIDOLON-FILM-WIRE: with the chain's new
        //  binding film in, the film and then its card)
        const watch = el('button', '', CHAIN_FILMS.on || filmOf(c.id, 'binding') ? 'Watch the binding' : c.noGiver ? 'The night she came in' : 'The binding');
        watch.addEventListener('click', () => hooks.watch!(c.id));
        row.append(watch);
      }
      panel.append(row);
    }
    panel.scrollIntoView?.({ block: 'nearest' });
  };
  menuFoot(menu, { back: { word: 'close' } });
  gallery = menu.root;
  // (MENU-GLITCH: the gallery shows once its Eidolons' pictures are decoded, not with empty alcoves that fill in)
  void showWhenPainted(menu.root);
}
export function closePactGallery(): void {
  gallery?.dispatchEvent(new Event('omclose'));
  gallery = null;
}
