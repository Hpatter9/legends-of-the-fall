// The recruiting screen (#gacha): the stones, the pull buttons and rates, a tarot card for each pull (`summonTarot.ts`; a hero
// who joins then has its first-time reveal), and the list of every hero with the locked ones shaded. It only reads and changes the Meta through the sim's own functions.

import { facedNow, strongTag } from './armyMatchView';
import { setTarget } from './sim/hall';
import { TRAITS } from './sim/traits';
import { ALL_HEROES, UNITS } from './sim/units';
import { heroClassLabel, heroName, heroTitle } from './sim/heroNames';
import { awakenedOf, AWAKEN_SHARDS } from './sim/awaken';
import { LUCKY_ODDS, MAX_RANK, RANK_MULT, RANK_SHARDS, rankOf, saveMeta, stoneCost, stonesOf, takenRank, useStones, type Meta, type Pull } from './sim/meta';
import { closest, haveOf, nearestBegun, needOf, ownedCount } from './sim/unlock';
import { pityAt } from './sim/unlockRules';
import { isSecret } from './sim/secretHeroes';
import { secretFigure } from './secretView';
import { portrait, sheetDecoded } from './render/sheets';
import { heroCard, pullInfo, queueReveal, revealUnseen, tarotBack, tarotFace, warmReveal } from './summonTarot';
import { deckOf, drawOrder, flipAllTimes, HERO_ONWARD_MS, shardTotals, spreadFit, stageHeld } from './render/summonRules';
import { wholeLine } from './sim/firstSummon';
import { play } from './render/sound';
import { cardFlourish, loadSummonFx } from './summonFx';
import { modesHidden } from './sim/hiddenModes';
import { toolsOn } from './toolHooks';
import { sweepImg } from './sweepIcons';
import { KEPT_RELICS } from './sim/keptRelics';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** BATTLE-POLISH: the collection's portraits (72 before: the list of every hero took the screen), and the row of the nearest to joining:
 *  how many and how big. */
const COLLECTION_PX = 48;
const NEAR_ROW = 5;
const NEAR_PX = 48;

/** The debug hook for the lucky roll: a screenshot script sets `window.__forceLucky = true` to make the next summons lucky (under automation only, RELEASE-TRIM: `toolHooks.ts`). The sim's own odds are untouched. */
const forced = (): { lucky?: boolean } => (toolsOn() && (window as unknown as { __forceLucky?: boolean }).__forceLucky ? { lucky: true } : {});

export class Gacha {
  private busy = false;
  private revealTimers: number[] = [];
  private revealCards: HTMLElement[] = [];
  /** Counts the batches shown, so a reveal still playing from an older batch does not touch a newer one. */
  private batch = 0;
  /** `onClose` runs when the screen is shut (the run's draw pool follows the unlocks). */
  constructor(
    private meta: Meta,
    private onClose: () => void,
  ) {
    $('pull1').addEventListener('click', () => this.pull(1));
    $('pull10').addEventListener('click', () => this.pull(10));
    $('gachaClose').addEventListener('click', () => this.close());
    $('rates').textContent = ratesText();
    $('collectionPanel').addEventListener('toggle', () => { if (($('collectionPanel') as HTMLDetailsElement).open) this.drawCollection(); });
    // (SUMMON-FLIP: "Flip all", under the cards, turns those still face down one after another, a moment apart (`flipAllTimes`,
    // SUMMON-SMOOTH's stagger), not all in one step; the timers are the draw's own, so they go when it does)
    $('revealAll').addEventListener('click', () => {
      const down = this.revealCards.filter(card => !card.parentElement?.classList.contains('up'));
      $('flipFoot').hidden = true;
      flipAllTimes(down.length).forEach((ms, i) => (ms ? this.revealTimers.push(window.setTimeout(() => down[i].click(), ms)) : down[i].click()));
    });
    // (the cards are sized to the screen: again if it changes while they hold the stage)
    window.addEventListener('resize', () => this.fitStage());
    // (KEPT-RELICS: the Relic Altar stood here, beside the heroes' altar. CASTLE-GATES: its door is the Reliquary now, with the relics it
    // feeds; here a plain line says where it went)
    if (KEPT_RELICS.on) {
      const note = document.createElement('p');
      note.id = 'relicAltarNote';
      note.className = 'krAltarNote';
      note.textContent = 'Stones for relic shards: the Relic Altar stands in the Reliquary, in the Castle.';
      $('pity').after(note);
    }
  }

  open(): void {
    // (SUMMON-SHOW: the show's sheets begin to load as the sanctum opens, off the page's own thread)
    void loadSummonFx();
    this.clearReveal();
    $('gacha').hidden = false;
    $('gacha').classList.remove('hasResults', 'flipStage');
    $('resultIntro').hidden = true;
    $('flipFoot').hidden = true;
    $('reveal').replaceChildren();
    $('gacha').querySelector('h2')!.textContent = 'Summoning Sanctum';
    $('gachaClose').textContent = 'Return to sanctum';
    // (BATTLE-POLISH: the whole collection starts closed, the director's call; the short row above it shows the heroes nearest to joining,
    // and the full roster is on the Heroes tab)
    ($('collectionPanel') as HTMLDetailsElement).open = false;
    this.refresh();
    // (a hero joined elsewhere and not yet revealed has its reveal before the collection shows it)
    void revealUnseen(this.meta).then(() => this.refresh());
  }

  close(): void {
    this.clearReveal();
    $('gacha').hidden = true;
    // (CLOSE-SCREENS: the pull's cards go with the screen; each opening starts empty, as `open` has it)
    $('reveal').replaceChildren();
    $('gacha').classList.remove('hasResults', 'flipStage');
    $('resultIntro').hidden = true;
    $('flipFoot').hidden = true;
    this.onClose();
    // (a join whose cards were closed before its reveal came, by a quick tap on Continue, still has it: over the hall)
    void revealUnseen(this.meta);
  }

  private refresh(): void {
    const m = this.meta;
    $('crowns').textContent = `${stonesOf(m)} stone${stonesOf(m) === 1 ? '' : 's'}`;
    for (const [id, n] of [['pull1', 1], ['pull10', 10]] as const) {
      const b = $(id) as HTMLButtonElement;
      const price = document.createElement('small');
      // (ART-SWEEP: the stones held with the painted summoning stone)
      price.replaceChildren(sweepImg('stone'), ` ${stonesOf(m)} held`);
      b.replaceChildren(`Use ${stoneCost(n)} stone${n === 1 ? '' : 's'}`, price);
      b.disabled = this.busy || stonesOf(m) < stoneCost(n);
    }
    // (FIRST-HOUR-3: while a new save's pulls come whole, the page says so, so the later switch to shards is no surprise)
    $('pity').textContent = wholeLine(m) ?? pityLine(m);
    this.nearRow();
    // (SUMMON-SMOOTH: the collection is a portrait for every hero there is, drawn from every hero's sheet; it was drawn afresh at
    // each refresh, so at the start and the end of every draw, with its panel shut and no one to see it: most of the two seconds a
    // ten-stone draw stood still for on a slow phone. It is drawn when its panel is open, or as it is opened)
    this.collectionStale = true;
    if (($('collectionPanel') as HTMLDetailsElement).open) this.drawCollection();
  }

  private collectionStale = true;
  /** The hero collection's grid, drawn again only when something may have changed since it was last drawn. */
  private drawCollection(): void {
    if (!this.collectionStale) return;
    this.collectionStale = false;
    const m = this.meta;
    const list = $('collection');
    list.replaceChildren();
    for (const kind of ALL_HEROES) {
      const def = UNITS[kind];
      const owned = m.unlocked.includes(kind);
      const begun = !owned && haveOf(m, kind) > 0;
      const cell = document.createElement('div');
      cell.className = `hero${owned ? '' : ' locked'}`;
      const name = document.createElement('b');
      name.textContent = owned || begun ? heroName(kind) : '???';
      // (SECRET-HEROES: a hero earned in play is a dark figure until it joins)
      const secret = isSecret(m, kind);
      cell.append(secret ? secretFigure(COLLECTION_PX) : portrait(def.sheet, COLLECTION_PX), name);
      if (owned) cell.append(this.rankLine(kind));
      else if (begun) cell.append(unlockBar(m, kind));
      else if (secret) cell.append(small('A secret'));
      list.append(cell);
    }
  }

  /** BATTLE-POLISH: the short row over the collection: the heroes you have begun collecting, the nearest to joining first (up to five), each
   *  with its shard bar. Hidden while none is begun. */
  private nearRow(): void {
    const m = this.meta;
    const row = $('nearRow');
    const kinds = nearestBegun(m, NEAR_ROW);
    row.hidden = !kinds.length;
    // (ARMY-WEAKNESS: a hero strong against the army faced is flagged)
    const faced = facedNow(m);
    const cells = kinds.map((kind) => {
      const cell = document.createElement('div');
      cell.className = 'hero';
      cell.title = `${heroClassLabel(kind)}: ${haveOf(m, kind)} of ${needOf(m)} shards to join`;
      const name = document.createElement('b');
      name.textContent = heroName(kind);
      cell.append(portrait(UNITS[kind].sheet, NEAR_PX), name, unlockBar(m, kind));
      const strong = strongTag(faced, kind);
      if (strong) cell.append(strong);
      // (HALL-OF-HEROES: a hero missing from a set begun is a summon target: "Completes the Undead" or "Undead: 2 left")
      const target = setTarget(m, kind);
      if (target) cell.append(Object.assign(document.createElement('small'), { className: 'setTag', textContent: target.left === 1 ? `◆ Completes ${TRAITS[target.trait]?.name ?? target.trait}` : `◆ ${TRAITS[target.trait]?.name ?? target.trait} −${target.left}`, title: target.left === 1 ? `Completes the ${TRAITS[target.trait]?.name ?? target.trait} set` : `${target.left} heroes left of the ${TRAITS[target.trait]?.name ?? target.trait} set` }));
      return cell;
    });
    const head = document.createElement('h3');
    head.textContent = 'Nearest to joining';
    const list = document.createElement('div');
    list.className = 'nearList';
    list.append(...cells);
    row.replaceChildren(head, list);
  }

  /** A hero's rank, and a bar of its shards towards the next rank. */
  private rankLine(kind: string): DocumentFragment {
    const m = this.meta;
    const rank = rankOf(m, kind);
    const got = m.shards[kind] ?? 0;
    // (past the top rank the bar runs on towards the awakening steps)
    const steps = awakenedOf(m, kind);
    const marks = [...RANK_SHARDS, ...AWAKEN_SHARDS];
    const at = rank + steps;
    const from = at ? marks[at - 1] : 0;
    const to = marks[at];
    const frag = document.createDocumentFragment();
    const label = document.createElement('span');
    label.className = 'rank';
    label.textContent = `Rank ${takenRank(m, kind) + steps}${rank > takenRank(m, kind) ? ' · rank up ready' : ''}`;
    const bar = document.createElement('span');
    bar.className = 'bar';
    bar.title = to ? `${got}/${to} shards` : `${got} shards, fully awakened`;
    const fill = document.createElement('i');
    fill.style.width = `${to ? ((got - from) / (to - from)) * 100 : 100}%`;
    bar.append(fill);
    frag.append(label, bar);
    return frag;
  }

  /** A pull started from the summoning hall: the pull is made at once (so it is saved whatever happens), then the cards open. `play` is the hall's part (it stops its drawing); a hero's unlock scene is the cards' own first-time reveal. */
  summon(count: 1 | 10, play: (got: Pull[]) => Promise<void>): void {
    if (this.busy) return;
    const got = useStones(this.meta, count, forced());
    if (!got) return;
    saveMeta(this.meta);
    this.busy = true;
    void play(got).then(() => {
      $('gacha').hidden = false;
      this.refresh();
      this.reveal(got);
    });
  }

  private pull(count: 1 | 10): void {
    if (this.busy) return;
    const got = useStones(this.meta, count, forced());
    if (!got) return;
    saveMeta(this.meta);
    this.busy = true;
    // (SUMMON-SMOOTH: `reveal` ends on the page's refresh; it was done here too, twice over in the turn the draw begins in)
    this.reveal(got);
  }

  /** Stop old reveal timers before leaving or showing another batch. Pulls are already saved. */
  private clearReveal(): void {
    this.revealTimers.forEach(timer => window.clearTimeout(timer));
    this.revealTimers = [];
    this.revealCards = [];
    this.busy = false;
  }

  /** SUMMON-FLIP (docs/notes/summon-flip.md): the draw's results. Every pull is a tarot card, face down, the cards alone on the screen
   *  (`flipStage`: the stones, the rows, the totals, the draw buttons and the heading hidden) and as large as fits (`spreadFit`). Nothing
   *  turns by itself: a tap turns a card, "Flip all" turns the rest one after another. A new hero's card glows gold on its back and turns
   *  to a sealed face (the hero is kept for its reveal). Once every card is turned the new heroes come, each with its full reveal in the
   *  order drawn, the last one held until a tap, its card then showing the hero; then the totals and the rest of the screen come back.
   *  Pulls are already saved. */
  private reveal(got: Pull[]): void {
    this.clearReveal();
    this.busy = true;
    const batch = ++this.batch;
    const order = drawOrder(got);
    const deck = deckOf(got);
    const shards = order.cards.map((i) => got[i]);
    const fresh = order.heroes.length;
    const box = $('reveal');
    $('gacha').classList.add('hasResults', 'flipStage');
    $('gacha').querySelector('.gachaBody')!.scrollTop = 0;
    $('gacha').querySelector('h2')!.textContent = shards.length ? 'The cards are drawn' : 'A new ally answers';
    $('gachaClose').textContent = 'Continue';
    $('resultIntro').hidden = true;
    $('flipFoot').hidden = got.length <= 1;
    ($('collectionPanel') as HTMLDetailsElement).open = false;
    ($('summonRules') as HTMLDetailsElement).open = false;
    box.replaceChildren();
    box.className = got.length === 1 ? 'tarotSingle tarotStage' : 'tarotSpread tarotStage';
    this.stageCount = got.length;
    this.fitStage();
    const px = got.length === 1 ? 230 : 110;
    const totals = got.length > 1 && shards.length ? shardTotalsList(this.meta, got) : null;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let turned = 0;
    /** Every card turned: a moment to see the last, then the reveals; then the screen comes back. */
    const allTurned = (): void => {
      this.revealTimers.forEach(timer => window.clearTimeout(timer));
      this.revealTimers = [];
      $('flipFoot').hidden = true;
      this.revealTimers.push(window.setTimeout(() => void this.playJoins(got, batch, totals), fresh ? order.heroesAfter : REST_MS));
    };
    // (SUMMON-SMOOTH: the new heroes' own sheets and paintings are decoded while the cards are turned, ahead of their reveals)
    for (const i of order.heroes) warmReveal(got[i].kind);
    for (const c of deck) {
      const p = got[c.idx];
      const res = document.createElement('div');
      res.className = `tarotResult hint-${c.hint}${p.lucky ? ' lucky' : ''}${got.length > 1 && p.crowns ? ' dupe' : ''}`;
      res.dataset.kind = c.hero ? '' : p.kind;
      res.dataset.idx = String(c.idx);
      const turn = document.createElement('div');
      turn.className = 'tarotTurn';
      turn.tabIndex = 0;
      turn.setAttribute('role', 'button');
      turn.setAttribute('aria-label', c.hint === 'hero' ? 'Turn the card: it glows gold' : 'Turn the card');
      const back = document.createElement('div');
      back.className = 'tarotSide back';
      back.append(tarotBack());
      const front = document.createElement('div');
      front.className = 'tarotSide front';
      // (a new hero's card turns to a sealed face: who it is waits for its reveal. A shard card's face is drawn from the hero's sheet
      // once that is decoded, off the page's own thread (SUMMON-SMOOTH); a turn asked for before its face is in waits for it)
      let faced = c.hero;
      const ready = c.hero ? Promise.resolve() : sheetDecoded(UNITS[p.kind].sheet).then(() => {
        front.append(tarotFace(p.kind, px));
        faced = true;
      });
      if (c.hero) front.append(sealedFace());
      turn.append(back, front);
      res.append(turn, c.hero ? sealedInfo(p) : pullInfo(this.meta, p));
      const up = (): void => {
        if (res.classList.contains('up') || batch !== this.batch) return;
        if (!faced) {
          void ready.then(up);
          return;
        }
        res.classList.add('up');
        box.querySelector('.tarotTap')?.remove();
        // (SUMMON-FLIP: the turn's sound, a chime for a new ally or a lucky draw; SUMMON-SHOW: the card's own flourish as it turns, none
        // with motion reduced, where the turn is an instant swap)
        play('rustle');
        if (c.hint !== 'plain') play('holyChime');
        if (!reduced) cardFlourish(turn);
        const n = p.unlock ?? p.shards;
        turn.setAttribute('aria-label', c.hero ? 'A new ally: its reveal comes once every card is turned' : `${heroTitle(p.kind)}: ${p.crowns ? `${p.crowns} crowns` : `${n} shard${n === 1 ? '' : 's'}`}${p.unlock && p.need ? `, ${p.have} of ${p.need} to join` : ''}`);
        turned++;
        if (stageHeld(turned, deck.length)) return;
        allTurned();
      };
      turn.addEventListener('click', up);
      turn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); up(); }
      });
      box.append(res);
      this.revealCards.push(turn);
    }
    if (totals) box.append(totals);
    // (FIRST-HOUR-3: a lone card has no "Flip all" under it, so a line says what to do; it goes as the card turns)
    if (got.length === 1) {
      const tap = document.createElement('p');
      tap.className = 'tarotTap';
      tap.textContent = 'Tap the card to turn it';
      box.append(tap);
    }
    this.refresh();
  }

  /** How many cards hold the stage now (0: none). */
  private stageCount = 0;
  /** SUMMON-FLIP: the cards as large as the screen lets them be: their columns and width, from the sanctum's own box less the Flip all
   *  button's room (`spreadFit`). */
  private fitStage(): void {
    const g = $('gacha');
    if (!this.stageCount || !g.classList.contains('flipStage')) return;
    const body = g.querySelector<HTMLElement>('.gachaBody')!.getBoundingClientRect();
    const single = this.stageCount === 1;
    const fit = spreadFit(this.stageCount, Math.min(body.width, 640) - 8, body.height - (single ? 40 : 84), single ? 70 : 44, single ? 0 : 8, single ? 300 : 240);
    const box = $('reveal');
    box.style.setProperty('--cols', String(fit.cols));
    box.style.setProperty('--card-w', `${fit.cardW}px`);
  }

  /** Every new hero of the batch plays its full reveal in turn (all but the last go on by themselves); its card then shows the hero.
   *  Then the stage is let go: the totals and the rest of the screen come back, and the screen is free again. */
  private async playJoins(got: Pull[], batch: number, totals: HTMLElement | null): Promise<void> {
    const order = drawOrder(got);
    const box = $('reveal');
    const single = got.length === 1;
    for (const i of order.heroes) {
      const p = got[i];
      await queueReveal(this.meta, p.kind, { lucky: p.lucky, force: true, onward: i === order.held ? undefined : HERO_ONWARD_MS });
      if (batch !== this.batch) return;
      // (its card in the spread becomes the hero, its figure in the gold frame)
      box.querySelector(`.tarotResult[data-idx="${i}"]`)?.replaceWith(joinedCard(this.meta, p, single ? 230 : 110));
    }
    if (batch !== this.batch) return;
    // (SUMMON-FLIP: the stage let go: the heading, the stones, the totals, the rows and the draw buttons come back)
    this.stageCount = 0;
    $('gacha').classList.remove('flipStage');
    $('resultIntro').hidden = false;
    if (totals) totals.hidden = false;
    this.busy = false;
    this.done(got);
  }

  /** The summary line once a draw has been shown in full. */
  private done(got: Pull[]): void {
    const fresh = got.filter(p => p.isNew).length;
    const p = got[0];
    $('resultSummary').textContent = got.length === 1
      ? p.lucky && p.isNew ? 'Lucky! A whole hero answers the call' : p.lucky ? 'Lucky! A great store of rank shards' : p.isNew ? 'A new ally joins your company' : p.unlock ? 'Another step towards a new ally' : p.crowns ? 'A tribute for your kingdom' : 'Your company grows stronger'
      : `${got.length} cards drawn${fresh ? ` · ${fresh} new ${fresh === 1 ? 'ally' : 'allies'}` : ''}`;
    this.refresh();
  }
}

/** SUMMON-SMOOTH: a portrait that takes its place once its sheet is decoded (off the page's own thread): a blank of its size stands in
 *  meanwhile. For what a draw builds before it is seen (the totals, hidden until the cards are turned): drawn at once, each was
 *  a sheet decoded on the page's thread in the frame the draw began in. */
function portraitSoon(sheet: string, px: number): HTMLElement {
  const blank = document.createElement('span');
  blank.style.cssText = `display:inline-block;width:${px}px;height:${px}px;flex:none`;
  void sheetDecoded(sheet).then(() => blank.replaceWith(portrait(sheet, px)));
  return blank;
}

/** SUMMON-FLIP: how long a draw of shards only rests on its last turned card before the screen comes back. */
const REST_MS = 700;

/** SUMMON-FLIP: a new hero's card turned: a sealed gold face, who it is kept for its reveal. */
function sealedFace(): HTMLElement {
  const card = tarotBack();
  card.classList.add('sealed');
  card.querySelector('.tarotQ')!.textContent = '★';
  return card;
}

/** SUMMON-FLIP: the words under a new hero's sealed card. */
function sealedInfo(p: Pull): HTMLElement {
  const info = document.createElement('div');
  info.className = 'tarotInfo';
  const name = document.createElement('b');
  name.className = 'tarotName';
  name.textContent = 'A new ally!';
  const gain = document.createElement('em');
  gain.className = 'tarotGain';
  gain.textContent = p.lucky ? 'Lucky! Revealed next' : 'Revealed next';
  info.append(name, gain);
  return info;
}

/** A new hero's card in the spread once its reveal has played: its figure in the gold frame, its name and "Joined your company". */
function joinedCard(m: Meta, p: Pull, px: number): HTMLElement {
  const res = document.createElement('div');
  res.className = `tarotResult joined up${p.lucky ? ' lucky' : ''}`;
  res.dataset.kind = p.kind;
  const turn = document.createElement('div');
  turn.className = 'tarotTurn';
  turn.setAttribute('aria-label', `${heroTitle(p.kind)}: joined your company`);
  turn.append(heroCard(p.kind, px));
  res.append(turn, pullInfo(m, p));
  return res;
}

/** SUMMON-SHOW: the shard totals of a draw, a line a hero ("Ravi ×3: +3 shards, 9/15 to join"), shown once every card is turned. */
function shardTotalsList(m: Meta, got: Pull[]): HTMLElement {
  const box = document.createElement('div');
  box.className = 'tarotTotals';
  box.hidden = true;
  const head = document.createElement('h3');
  head.textContent = 'Shards gained';
  const list = document.createElement('ul');
  for (const t of shardTotals(got)) {
    const li = document.createElement('li');
    const name = document.createElement('b');
    name.textContent = `${heroName(t.kind)}${t.cards > 1 ? ` ×${t.cards}` : ''}`;
    const what = document.createElement('span');
    const parts: string[] = [];
    if (t.unlock) parts.push(`+${t.unlock} shard${t.unlock === 1 ? '' : 's'}${t.joins ? '' : t.need ? ` · ${t.have}/${t.need} to join` : ''}`);
    if (t.rank) {
      const rank = rankOf(m, t.kind);
      const to = RANK_SHARDS[rank];
      parts.push(`+${t.rank} rank shard${t.rank === 1 ? '' : 's'} · ${to ? `rank ${rank + 1}: ${m.shards[t.kind] ?? 0}/${to}` : 'top rank'}`);
    }
    if (t.crowns) parts.push(`+${t.crowns} crowns`);
    what.textContent = parts.join(' · ');
    li.append(portraitSoon(UNITS[t.kind].sheet, 28), name, what);
    if (t.joins) {
      const joins = document.createElement('em');
      joins.textContent = 'joins!';
      li.append(joins);
    }
    if (t.lucky) li.classList.add('lucky');
    list.append(li);
  }
  box.append(head, list);
  return box;
}

const small = (text: string): HTMLElement => {
  const e = document.createElement('small');
  e.className = 'rtag';
  e.textContent = text;
  return e;
};

/** A thin bar, `part` full (0 to 1). */
function barOf(part: number): HTMLElement {
  const bar = document.createElement('span');
  bar.className = 'bar';
  const fill = document.createElement('i');
  fill.style.width = `${Math.min(1, part) * 100}%`;
  bar.append(fill);
  return bar;
}

/** A hero not yet owned: a bar of its unlock shards and "7/15". */
export function unlockBar(m: Meta, kind: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  const need = needOf(m);
  const label = document.createElement('span');
  label.className = 'rank';
  label.textContent = `${haveOf(m, kind)}/${need}`;
  frag.append(label, barOf(haveOf(m, kind) / need));
  return frag;
}

/** The line above the cards: the hero nearest to joining, and when the next sure shard comes. */
export function pityLine(m: Meta): string {
  const near = closest(m);
  if (!near) return 'You have every hero you can recruit';
  const left = Math.max(1, pityAt(ownedCount(m)) - (m.unlockDry ?? 0));
  return `Nearest: ${heroClassLabel(near)} ${haveOf(m, near)}/${needOf(m)} · its shards are sure within ${left} stone${left === 1 ? '' : 's'}`;
}

/** The recruit page's short rule: what a stone is, the lucky chance, and why new heroes turn up less as the roster grows. */
export function ratesText(): string {
  return `Each summoning stone you use gives one shard of one hero. A new hero joins when its bar fills; one you have earns rank (+${Math.round((RANK_MULT - 1) * 100)}% hp and attack a rank, up to ${MAX_RANK}, then awakening): tap Rank up on its sheet to take it. One stone in ${LUCKY_ODDS} is a lucky summon: a whole hero you do not have joins at once. The more heroes you have, the more stones land on them rather than on a new one. Stones come in chests: buy them in the chest shop with crowns, or win them from ${modesHidden() ? 'armies and the daily' : 'armies, the daily, the Last Stand and the Calamity'}. Ten heroes are earned in play, never summoned: see the Heroes tab.`;
}

/** The plain line under the summon buttons. */
export const luckyLine = (): string => `1 in ${LUCKY_ODDS} stones is a lucky summon: a whole new hero at once`;
