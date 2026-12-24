// "How to come back stronger": after a real defeat (no life left), a few short pointers drawn from the save itself,
// each with a way to the screen that does it. The town's voice, but brief: what is wrong, and what to tap. At most four, the
// most useful first; never fewer than two (the plain advice fills in when the save has nothing else to say).
//
// Pure rules: no Pixi, no DOM, no randomness. The page shows them on the run recap (`recapView.ts`).

import { armyById, type Army } from './armies';
import { armyChallenge } from './armyChallenge';
import { powerText } from './power';
import { BUILDING_IDS, BUILDINGS, nextCost } from './castle';
import { dailyTheme } from './dailyThemes';
import { FAIR_THEMES } from './firstWin';
import { levelOfKind, MAX_LEVEL } from './levels';
import { stonesOf, type Meta } from './meta';
import { shopPrice } from './chestShop';
import { modeOpen } from './modeUnlock';
import { readyToRise } from './rankUp';
import { ravensHelp } from './unlock';
import { CLASS_OF } from './starter';
import { roleOf } from './suggest';
import { canLearn, pointsFree, TREES } from './talents';
import { countTraits, traitsOf } from './traits';
import { TIERS, tierOf } from './tiers';
import { UNITS } from './units';
import { count } from './numWords';

/** Where a pointer's button goes: a tab of the home screen, a hero's sheet (on a tab), or the armies (on a card). */
export type ComebackGo =
  | { to: 'heroes'; hero?: string; tab?: 'progression' }
  | { to: 'armies'; army?: string }
  | { to: 'recruit' }
  | { to: 'castle' }
  | { to: 'chests' }
  | { to: 'party' };

export interface ComebackTip {
  /** What kind of pointer it is (one of each at most). */
  id: 'train' | 'easier' | 'rank' | 'talents' | 'chests' | 'castle' | 'summon' | 'synergy' | 'front' | 'ground' | 'again' | 'runes' | 'merge' | 'king' | 'day' | 'own';
  text: string;
  /** The button's words and where it goes (none for the plain advice). */
  button?: string;
  go?: ComebackGo;
}

export interface ComebackContext {
  /** The army the run fought, if it was an army's. */
  army?: string;
  /** The tier it was fought on (Normal when unset). */
  tier?: number;
  /** The party that fell (hero kinds). */
  party: readonly string[];
  /** FIX-FIRST-HOUR: what is still shut in a new save (CASTLE-GATES: 'heroes' until the Hall of Heroes stands, 'summoning' until the
   *  Rookery does): no pointer sends the player to a place not built yet. The first loss told a new player to spend a talent point and
   *  to train "at Heroes", and both buttons led to "Not yet built". */
  shut?: readonly string[];
  /** The run was a Daily: fought by the day's five, so nothing done to the player's own heroes answers it. Its date, the runes left lying
   *  in its bag, and the army the camp points the player's own heroes to. */
  daily?: { date: number; runes: number; grow: string };
  /** The camp's own next fight (`nextFight`, `pointedArmy`): where the loss sends the player, so it and the camp never name two. */
  next?: { army: string; tier: number };
}

/** How many days ahead a kinder Daily is looked for. */
const LOOK_AHEAD = 6;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** The next kind Daily after a date that is not one itself (`FAIR_THEMES`): its theme, and "tomorrow" or its day of the week. */
export function kinderDay(date: number): { name: string; when: string } | null {
  const kind = (d: number) => FAIR_THEMES.includes(dailyTheme(d)?.id ?? '');
  if (!dailyTheme(date) || kind(date)) return null;
  for (let n = 1; n <= LOOK_AHEAD; n++) {
    const d = new Date(Date.UTC(Math.floor(date / 10000), (Math.floor(date / 100) % 100) - 1, (date % 100) + n));
    const key = d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    if (kind(key)) return { name: dailyTheme(key)!.name, when: n === 1 ? 'tomorrow' : `on ${DAYS[d.getUTCDay()]}` };
  }
  return null;
}

/** The pointers after a lost Daily: how the day's five are fought better, the day that suits, and where the player's own heroes grow. */
function dailyTips(d: NonNullable<ComebackContext['daily']>, spells: boolean): ComebackTip[] {
  const out: ComebackTip[] = [];
  if (d.runes > 0) out.push({ id: 'runes', text: `${count(d.runes, 'rune')} lay unused. Before a wave, drag one onto a hero: the day's five start small and need them.` });
  out.push({ id: 'merge', text: 'Hire the day\'s heroes and merge two of a kind. Sturdy ones in front, shooters behind them on high ground.' });
  // (CASTLE-GATES: only a king with spells to cast: none before the Mage Tower stands)
  if (!d.runes && spells) out.push({ id: 'king', text: 'The king fights in the Daily too: cast his spells as the mana comes back.' });
  const next = kinderDay(d.date);
  out.push({ id: 'day', text: next ? `Today's was a hard one. A kinder Daily, ${next.name}, comes ${next.when}. Another try today is practice, with no reward.` : 'Another try today is practice, with no reward. A new Daily comes tomorrow.' });
  const army = armyById(d.grow);
  if (army) out.push({ id: 'own', text: `The Daily trains the day's five. To raise your own band, fight ${the(army)}.`, button: 'Armies', go: { to: 'armies', army: army.id } });
  return out;
}

/** The party's level: the average of its heroes' lasting levels, rounded down (1 for an empty party). */
export function partyLevel(m: Meta, party: readonly string[]): number {
  const kinds = party.filter((k) => UNITS[k]);
  if (!kinds.length) return 1;
  return Math.floor(kinds.reduce((n, k) => n + levelOfKind(m, k), 0) / kinds.length);
}

const nameOf = (kind: string): string => UNITS[kind]?.name ?? kind;
/** "the Undead Legion", but "The Wildwood" keeps its own article. */
const the = (a: Army, start = false): string => (/^The /.test(a.name) ? (start ? a.name : a.name.replace(/^The /, 'the ')) : `${start ? 'The' : 'the'} ${a.name}`);

/** The pointers for a defeat, most useful first: at most `max` (four), at least two. */
export function comebackTips(m: Meta, ctx: ComebackContext, max = 4): ComebackTip[] {
  if (ctx.daily) return dailyTips(ctx.daily, !ctx.shut?.includes('spells'));
  const out: ComebackTip[] = [];
  const party = ctx.party.filter((k) => UNITS[k]);
  const army = ctx.army ? armyById(ctx.army) : undefined;
  const tier = Math.max(0, Math.min(TIERS.length - 1, ctx.tier ?? 0));
  const heroesOpen = !ctx.shut?.includes('heroes');
  const rookeryOpen = !ctx.shut?.includes('summoning');

  // (the fight is beyond the party: train first, and the fight to go to. SECOND-HOUR: by the War Room's own word and sum
  //  (`armyChallenge`). It went by a level a tier is meant for, 25 for every Hard, and told a party of level 14 so of a fight the War Room
  //  called a Stretch, and that such parties win)
  if (army) {
    const { strength, target, label } = armyChallenge(m, army, tier, party);
    if (label === 'Stretch' || label === 'Overmatched') {
      const on = `${the(army)}${tier ? ` on ${tierOf(tier).name}` : ''}`;
      out.push({ id: 'train', text: `Train your heroes: ${on} is ${label === 'Stretch' ? 'a Stretch' : 'Overmatched'} for your party, strength ${powerText(strength)} against ${powerText(target)}.`, ...(heroesOpen ? { button: 'Heroes', go: { to: 'heroes' } as ComebackGo } : {}) });
      const next = ctx.next && (ctx.next.army !== army.id || ctx.next.tier !== tier) ? armyById(ctx.next.army) : undefined;
      if (next) out.push({ id: 'easier', text: `Fight ${the(next)}${ctx.next!.tier ? ` on ${tierOf(ctx.next!.tier).name}` : ''} first: it is the fairer fight, and its XP will make this one easier.`, button: 'Armies', go: { to: 'armies', army: next.id } });
      else if (tier > 0) out.push({ id: 'easier', text: `Go back to ${tierOf(tier - 1).name} for a while. The XP counts there too, and your heroes will be ready sooner.`, button: 'Armies', go: { to: 'armies', army: army.id } });
    }
  }

  // (strength the save has earned but not taken: a rank or an awakening, talent points)
  const rise = heroesOpen ? party.find((k) => readyToRise(m, k)) : undefined;
  if (rise) out.push({ id: 'rank', text: `${nameOf(rise)} has a rank-up waiting. Take it: it costs nothing more.`, button: 'Rank up', go: { to: 'heroes', hero: rise, tab: 'progression' } });
  const thinker = heroesOpen ? party.find((k) => TREES[k] && pointsFree(m, k) > 0 && TREES[k].nodes.some((n) => canLearn(m, k, n.id))) : undefined;
  if (thinker) out.push({ id: 'talents', text: `${nameOf(thinker)} has ${pointsFree(m, thinker)} talent ${pointsFree(m, thinker) === 1 ? 'point' : 'points'} unspent. Spend them before the next march.`, button: 'Talents', go: { to: 'heroes', hero: thinker, tab: 'progression' } });

  // (things bought with what the save holds: chests at the camp, a castle upgrade, a summon)
  if (m.stash.length) out.push({ id: 'chests', text: `${m.stash.length} unopened ${m.stash.length === 1 ? 'chest waits' : 'chests wait'} at the camp, bottom left of the Battle tab. Open them before you march.`, button: 'Chests', go: { to: 'chests' } });
  if (modeOpen(m, 'castle') && !m.works) {
    const build = BUILDING_IDS.filter((id) => {
      const c = nextCost(m.castle, id);
      return c !== null && m.crowns >= c;
    }).sort((a, b) => (nextCost(m.castle, a) ?? 0) - (nextCost(m.castle, b) ?? 0))[0];
    if (build) out.push({ id: 'castle', text: `You can afford the next ${BUILDINGS[build].name}. Every run after this one gets it.`, button: 'Castle', go: { to: 'castle' } });
  }
  // (summoning stones waiting, or crowns enough for the cheapest chest of stones)
  // (FIX-LATE-GAME: only while a raven can bring a hero something: with every hero owned and its oaths full, each comes home with crowns)
  const stones = stonesOf(m);
  if (!rookeryOpen || !ravensHelp(m)) {
    /* (no Rookery yet: nowhere to send a raven from; or nothing left for one to bring) */
  } else if (stones > 0) out.push({ id: 'summon', text: `${stones} ${stones === 1 ? 'raven is' : 'ravens are'} sitting in the Rookery. Send them: a new hero may answer.`, button: 'Send ravens', go: { to: 'recruit' } });
  else if (m.crowns >= shopPrice(m, 'bronze')) out.push({ id: 'summon', text: `${count(m.crowns, 'crown')} unspent. A chest of ravens may bring a new hero to the keep.`, button: 'Send ravens', go: { to: 'recruit' } });

  // (the party itself: a synergy one hero short, with an owned hero who would wake it; no one at the front)
  const benched = m.unlocked.filter((k) => !party.includes(k) && UNITS[k]);
  for (const c of countTraits(party)) {
    const next = c.trait.tiers[c.tier + 1];
    if (!next || next.need - c.count !== 1) continue;
    const who = benched.find((k) => traitsOf(k).includes(c.trait.id));
    if (!who) continue;
    out.push({ id: 'synergy', text: `One more ${c.trait.name} hero wakes "${next.text}". ${nameOf(who)} is on the bench and has it.`, button: 'Party', go: { to: 'party' } });
    break;
  }
  // (FIRST-HOUR-4: a hero the game calls a Front-liner stands at the front, whatever else it does: the Paladin counts as a support to the party's
  //  suggester, and a new player's Holy band, with him in it, was told "Nobody stood at the front")
  if (party.length && !party.some((k) => roleOf(k) === 'front' || CLASS_OF[k] === 'front')) out.push({ id: 'front', text: 'Nobody stood at the front. Bring a sturdy hero to take the blows, and keep the shooters behind them.', button: 'Party', go: { to: 'party' } });

  // (the plain advice, when the save has little else to say)
  out.push({ id: 'ground', text: 'Tanks in the front row, shooters on high ground. Shots from above hit harder.' });
  // (FIX-LATE-GAME: a party at the top level has no XP left to earn: the last pointer says what is still theirs to change)
  if (party.length && party.every((k) => levelOfKind(m, k) >= MAX_LEVEL)) out.push({ id: 'again', text: 'Your heroes are as strong as levels make them. What is left to change is who marches, where they stand, and when the king casts.' });
  else out.push({ id: 'again', text: 'Your heroes keep every level they earned. Even a lost battle leaves them stronger.' });
  return out.slice(0, Math.max(2, max));
}
