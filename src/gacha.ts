// The Rookery's results screen (#gacha): the ravens held, the send buttons and rates, a draw told as the Rookery's flight (`rookeryView.ts`;
// a hero who answers then has its arrival), and the list of every hero with the locked ones shaded. It only reads and changes the Meta through the sim's own functions.

import { glyphWord } from './paintedButton';
import { facedNow, strongTag } from './armyMatchView';
import { setTarget } from './sim/hall';
import { TRAITS } from './sim/traits';
import { ALL_HEROES, UNITS } from './sim/units';
import { heroClassLabel, heroName } from './sim/heroNames';
import { awakenedOf, AWAKEN_SHARDS } from './sim/awaken';
import { LUCKY_ODDS, MAX_RANK, RANK_MULT, RANK_SHARDS, rankOf, saveMeta, stoneCost, stonesOf, takenRank, useStones, type Meta, type Pull } from './sim/meta';
import { haveOf, nearestBegun, needOf } from './sim/unlock';
import { contentCountWord } from './sim/unlockRules';
import { isSecret } from './sim/secretHeroes';
import { secretFigure } from './secretView';
import { portrait } from './render/sheets';
import { queueReveal, revealUnseen, warmReveal } from './summonTarot';
import { drawOrder, HERO_ONWARD_MS } from './render/summonRules';
import { coolRookery, RookeryFlight, rookeryHook, warmRookery } from './rookeryView';
import { wholeLine } from './sim/firstSummon';
import { toolsOn } from './toolHooks';
import { sweepImg } from './sweepIcons';
import { KEPT_RELICS } from './sim/keptRelics';
import { oaths, ravens } from './ravenWords';
import { pityLine } from './summonOdds';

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
    // (RAVENS: "Skip", under the flight, brings every raven home at once)
    $('revealAll').addEventListener('click', () => {
      $('flipFoot').hidden = true;
      this.flight?.skip();
    });
    // (KEPT-RELICS: the Relic Altar stood here, beside the heroes' altar. CASTLE-GATES: its door is the Reliquary now, with the relics it
    // feeds; here a plain line says where it went)
    if (KEPT_RELICS.on) {
      const note = document.createElement('p');
      note.id = 'relicAltarNote';
      note.className = 'krAltarNote';
      note.textContent = 'Ravens for relic shards: the Relic Altar stands in the Reliquary, in the Castle.';
      $('pity').after(note);
    }
  }

  open(): void {
    // (RAVENS: the map, the keep and the seal the flight is drawn from are decoded as the Rookery opens, off the page's own thread)
    warmRookery(this.meta);
    this.clearReveal();
    $('gacha').hidden = false;
    $('gacha').classList.remove('hasResults', 'flipStage');
    $('resultIntro').hidden = true;
    $('flipFoot').hidden = true;
    $('reveal').replaceChildren();
    $('gacha').querySelector('h2')!.textContent = 'The Rookery';
    // (FIX-UI: a full page's way out is "‹ Back"; it said "Back to the Rookery" on a page titled "The Rookery")
    // (FIX-UI: Back wears the brass chevron every Back wears; the medallion beside it means "go on", and is Continue's)
    $('gachaClose').textContent = '‹ Back';
    glyphWord($('gachaClose'));
    // (BATTLE-POLISH: the whole collection starts closed, the director's call; the short row above it shows the heroes nearest to joining,
    // and the full roster is on the Heroes tab)
    ($('collectionPanel') as HTMLDetailsElement).open = false;
    this.refresh();
    // (a hero joined elsewhere and not yet revealed has its reveal before the collection shows it)
    void revealUnseen(this.meta).then(() => this.refresh());
  }

  close(): void {
    this.clearReveal();
    coolRookery();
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
    $('crowns').textContent = ravens(stonesOf(m));
    for (const [id, n] of [['pull1', 1], ['pull10', 10]] as const) {
      const b = $(id) as HTMLButtonElement;
      const price = document.createElement('small');
      // (ART-SWEEP: the stones held with the painted summoning stone)
      price.replaceChildren(sweepImg('stone'), ` ${stonesOf(m).toLocaleString('en-GB')} held`);
      b.replaceChildren(`Send ${ravens(stoneCost(n))}`, price);
      b.disabled = this.busy || stonesOf(m) < stoneCost(n);
    }
    // (FIRST-HOUR-3: while a new save's pulls come whole, the page says so, so the later switch to shards is no surprise)
    $('pity').textContent = wholeLine(m) ?? pityLine(m);
    // (ROOKERY-TOWER: the row is hidden behind a draw's stage: drawn as the draw is told, not as it begins, when its portraits' sheets would
    // be decoded for no one to see)
    if (!$('gacha').classList.contains('flipStage')) this.nearRow();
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
      cell.title = `${heroClassLabel(kind)}: pleas received ${haveOf(m, kind)}/${needOf(m)}`;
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
    bar.title = to ? `${got}/${to} renewed oaths` : `${oaths(got)}, fully awakened`;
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
    warmRookery(this.meta);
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
    this.flight?.stop();
    this.flight = null;
    rookeryHook.flight = null;
    this.busy = false;
  }

  /** RAVENS stage 2 (docs/notes/ravens-2.md): the draw's results as the Rookery's flight (`rookeryView.ts`): the seal pressed, a raven a
   *  pull out over the war table's map and home again, each landing its hero's report and reply; the stage alone on the screen
   *  (`flipStage`: the stones, the rows, the draw buttons and the heading hidden) until every raven is home, "Skip" bringing them all
   *  home at once. Then the heroes who answered arrive, each with its full arrival in the order drawn (all but the last going on by
   *  themselves), and the screen comes back with the map and the reports. Pulls are already saved. */
  private reveal(got: Pull[]): void {
    this.clearReveal();
    this.busy = true;
    const batch = ++this.batch;
    const order = drawOrder(got);
    const box = $('reveal');
    $('gacha').classList.add('hasResults', 'flipStage');
    $('gacha').querySelector('.gachaBody')!.scrollTop = 0;
    $('gacha').querySelector('h2')!.textContent = 'The ravens return';
    $('gachaClose').textContent = 'Continue';
    $('gachaClose').classList.remove('pbGlyphed');
    $('resultIntro').hidden = true;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('flipFoot').hidden = reduced;
    ($('collectionPanel') as HTMLDetailsElement).open = false;
    ($('summonRules') as HTMLDetailsElement).open = false;
    box.replaceChildren();
    box.className = 'rookery';
    // (SUMMON-SMOOTH: the answering heroes' own sheets and paintings are decoded while the ravens fly, ahead of their arrivals)
    for (const i of order.heroes) warmReveal(got[i].kind);
    const body = $('gacha').querySelector<HTMLElement>('.gachaBody')!.getBoundingClientRect();
    this.flight = new RookeryFlight(box, this.meta, got, {
      salt: (this.meta.pulls ?? 0) - got.length,
      reduced,
      onDone: () => {
        if (batch !== this.batch) return;
        $('flipFoot').hidden = true;
        this.revealTimers.push(window.setTimeout(() => void this.playJoins(got, batch), order.heroes.length ? 300 : 0));
      },
    }, { w: Math.max(280, body.width - 8), h: Math.max(400, body.height - 64) });
    rookeryHook.flight = this.flight;
    this.refresh();
  }

  /** The flight on show (null with none). */
  private flight: RookeryFlight | null = null;

  /** Every hero of the batch who answered arrives in turn (all but the last go on by themselves). Then the stage is let go: the
   *  heading and the rest of the screen come back, the map and the reports staying, and the screen is free again. */
  private async playJoins(got: Pull[], batch: number): Promise<void> {
    const order = drawOrder(got);
    for (const i of order.heroes) {
      const p = got[i];
      await queueReveal(this.meta, p.kind, { lucky: p.lucky, force: true, onward: i === order.held ? undefined : HERO_ONWARD_MS });
      if (batch !== this.batch) return;
    }
    if (batch !== this.batch) return;
    $('gacha').classList.remove('flipStage');
    $('resultIntro').hidden = false;
    this.busy = false;
    this.done(got);
  }

  /** The summary line once a draw has been shown in full. */
  private done(got: Pull[]): void {
    const fresh = got.filter(p => p.isNew).length;
    const p = got[0];
    $('resultSummary').textContent = got.length === 1
      ? p.lucky && p.isNew ? 'Lucky! A whole hero answers your call' : p.lucky && !p.shards && p.crowns ? 'Lucky! A great tribute for your kingdom' : p.lucky ? 'Lucky! A great store of renewed oaths' : p.isNew ? 'A new ally answers your call' : p.unlock ? 'Another plea received' : p.crowns ? 'A tribute for your kingdom' : 'Your company grows stronger'
      : `${got.length} ravens returned${fresh ? ` · ${fresh} new ${fresh === 1 ? 'ally' : 'allies'}` : ''}`;
    this.refresh();
  }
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

// (FIX-PAID: the line above the cards, `pityLine`, is in `summonOdds.ts`, where a test can hold it to the draw)
export { pityLine };

/** The recruit page's short rule: what a stone is, the lucky chance, and why new heroes turn up less as the roster grows. */
export function ratesText(): string {
  return `Each raven you send carries the keep's plea to one hero. A new hero answers your call when its pleas are all received; one you have renews its oath and earns rank (+${Math.round((RANK_MULT - 1) * 100)}% hp and attack a rank, up to ${MAX_RANK}, then awakening): tap Rank up on its sheet to take it. One raven in ${LUCKY_ODDS} is a lucky one: a whole hero you do not have answers at once. The more heroes you have, the more ravens fly to them rather than to a new one. Ravens come in chests: buy them in the chest shop with crowns, or win them from armies and the daily. ${contentCountWord()} heroes answer only when word of your deeds reaches them, never by raven: see the Heroes tab.`;
}

/** The plain line under the summon buttons. */
export const luckyLine = (): string => `1 raven in ${LUCKY_ODDS} is a lucky one: a whole new hero answers at once`;
