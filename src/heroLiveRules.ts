// HERO-LIVE-STATS (docs/notes/hero-live-stats.md): the owner's ask, "click on a hero mid battle so that his personal stats show up on the
// bottom of the screen, where the healthbars and abilities are". What the fight HUD's stats panel shows for the hero picked: who it is, its
// bars (health, its pool, a shield), its ultimate's charge, this fight's numbers (dealt, taken, healed, kills, skills cast), its fighting
// numbers as they stand now (each marked up or down against what it had as the fight began), every buff and ailment on it with the time
// left and a line saying what it does, and the rest worth knowing (a life raising it, a duel, an Avenger's grudge, a shape's time).
// And which hero is picked: a tap on a hero picks it, the same hero again or the empty board puts the skills back.
//
// Pure, and reading only: it never writes to the battle or the unit (the ailments are read from their fields, not through `ailmentsOf`,
// which folds an old `dot` in; the blow numbers are worked out afresh, not through `blowStatsOf`'s cache). No DOM, no Pixi.

import { atkOf, defenceOf, type Battle, type Unit } from './sim/battle';
import { critOf, frenzyOf, kitOf, ULT_LEVEL, ultimateOf } from './sim/abilities';
import { heroKitOf, resOf, SLOT_LEVELS, topOf } from './sim/heroKits';
import { PASSIVES } from './sim/awaken';
import { traitById, traitsOf } from './sim/traits';
import { runeName, runeText, type Rune } from './sim/runes';
import { kitDef, kitQuick } from './sim/kits/effects';
import { speedOf } from './sim/spells';
import { dodgeShareOf, profiled, statInputOf } from './sim/blow';
import { derivedOf, profileOf, BASE_CRIT } from './sim/stats';
import { reviveIn } from './sim/lives';
import { timerOf } from './sim/carry';
import { heroName, HERO_NAMES } from './sim/heroNames';
import { UNITS } from './sim/units';
import { fieldedHero, type HeroStat } from './sim/fightStats';
import { AILMENT_KEYS, type AilmentKey } from './sim/ailmentKeys';
import { poolTag, ultOf } from './fightHudRules';

/* ------------------------------------------------------------------ which hero is picked */

/** Whether a unit can be picked for the panel: a hero the player fielded (not a summon, a foe, the king or Duchess), standing or fallen. */
export const pickable = (u: Unit | undefined): u is Unit => !!u && fieldedHero(u) && !!heroKitOf(u);

/** The pick after a tap: on a pickable hero, that hero (or none, if it was already the one picked); on anything else (the empty board, a
 *  foe), none. `null` means the skills panel. */
export function pickOnTap(cur: number | null, tapped: Unit | undefined): number | null {
  if (!pickable(tapped)) return null;
  return tapped.id === cur ? null : tapped.id;
}

/** The pick as the battle now stands: dropped when its hero has left the battle (a new fight, a fled or removed unit). A fallen hero stays
 *  picked (its panel says when a life raises it). */
export function pickNow(b: Battle, cur: number | null): number | null {
  if (cur === null || b.phase !== 'fight') return null;
  return pickable(b.units.find((u) => u.id === cur)) ? cur : null;
}

/** A hero's mark on the screen for a tap: its body's middle and how far from it a tap still counts (world px). */
export interface TapMark {
  id: number;
  x: number;
  y: number;
  r: number;
}

/** The mark a tap at (x, y) is for: the nearest whose reach it falls in (measured against each mark's reach, so a big hero does not swallow
 *  a small one beside it), or none. */
export function nearestMark(marks: readonly TapMark[], x: number, y: number): number | null {
  let best: number | null = null;
  let bestD = Infinity;
  for (const m of marks) {
    const d = Math.hypot(x - m.x, y - m.y) / m.r;
    if (d <= 1 && d < bestD) {
      bestD = d;
      best = m.id;
    }
  }
  return best;
}

/* ------------------------------------------------------------------ the fighting numbers */

/** A hero's fighting numbers as numbers (for comparing now with the fight's start). Blows and walk are seconds: lower is better. */
export interface StatNumbers {
  attack: number;
  armour: number;
  ac: number;
  toHit: number;
  blows: number;
  walk: number;
  range: number;
  crit: number;
  critMult: number;
  dodge: number;
  /** The share of a blow it is spared (a raised guard, an aura's guard, a comrade near). */
  guard: number;
}

/** Which numbers are better lower. */
const LOWER_BETTER: ReadonlySet<keyof StatNumbers> = new Set(['blows', 'walk']);

/** The hero's numbers now, read as the fight reads them (its haste and slow, frenzy, kit, gear, the side's traits and the floor's twist). */
export function statNumbers(b: Battle, u: Unit): StatNumbers {
  const def = UNITS[u.def];
  const kd = kitDef(b, u, def);
  const prof = profiled(u) ? profileOf(u.def) : undefined;
  const now = prof ? derivedOf(prof, statInputOf(u)) : undefined;
  const one = prof ? derivedOf(prof) : undefined;
  const dexQuick = now && one ? now.blowSpeed / one.blowSpeed : 1;
  const quick = speedOf(b, u) * frenzyOf(b, u) * (1 + (u.eq?.atkSpeed ?? 0)) * kitQuick(b, u) * dexQuick;
  const walkPace = speedOf(b, u) * (1 + (u.eq?.moveSpeed ?? 0)) * (b.heroMove ?? 1) * kitQuick(b, u, true);
  const c = critOf(b, u);
  const on = (t: number | undefined) => t !== undefined && t > b.t;
  let guard = 1;
  if (on(u.guardUntil)) guard *= 0.5;
  if (u.auraGuard && on(u.auraGuard.until)) guard *= 1 - u.auraGuard.share;
  if (u.bondGuard) guard *= 1 - u.bondGuard;
  return {
    attack: atkOf(u),
    armour: defenceOf(u),
    ac: now?.ac ?? 0,
    toHit: now?.toHit ?? 0,
    blows: def.atkMs / Math.max(0.01, quick) / 1000,
    walk: def.moveMs / Math.max(0.01, walkPace) / 1000,
    range: kd.range + (u.eq?.range ?? 0),
    crit: c.chance + (now ? now.crit - BASE_CRIT : 0),
    critMult: c.mult,
    dodge: dodgeShareOf(b, u),
    guard: 1 - guard,
  };
}

/** One line of the panel's numbers: its label, the value now, what it was as the fight began, and whether it has gone up or down
 *  (better or worse: a quicker blow is "up"). */
export interface LiveStat {
  key: keyof StatNumbers;
  label: string;
  value: string;
  was?: string;
  trend: 'up' | 'down' | '';
}

const pct = (v: number): string => `${Math.round(v * 100)}%`;
const secs = (v: number): string => `${v.toFixed(2)}s`;
const signed = (v: number): string => `${v >= 0 ? '+' : ''}${Math.round(v)}`;

/** The panel's number lines, in the hero card's order, each against the fight's start (`base`; none gives no marks). A number that
 *  changes by less than half a per cent is counted unchanged (a share rounding at the edge would flicker). */
export function statLines(now: StatNumbers, base?: StatNumbers): LiveStat[] {
  const shown: [keyof StatNumbers, string, (v: number) => string][] = [
    ['attack', 'Attack', (v) => String(Math.round(v))],
    ['armour', 'Armour', (v) => String(Math.round(v))],
    ['ac', 'AC', (v) => String(Math.round(v * 10) / 10)],
    ['toHit', 'To hit', signed],
    ['blows', 'Blows', secs],
    ['walk', 'Walk', secs],
    ['range', 'Range', String],
    ['crit', 'Crit', pct],
    ['dodge', 'Dodge', pct],
    ['guard', 'Guard', pct],
  ];
  const out: LiveStat[] = [];
  for (const [key, label, fmt] of shown) {
    const v = now[key];
    const w = base?.[key];
    // (a number with nothing in it, now or at the start, is left out: a hero with no dodge or guard has no line for it)
    if ((key === 'dodge' || key === 'guard' || key === 'ac' || key === 'toHit') && !v && !w) continue;
    let trend: LiveStat['trend'] = '';
    if (w !== undefined && Math.abs(v - w) > Math.max(1e-6, Math.abs(w) * 0.005)) {
      const higher = v > w;
      trend = higher !== LOWER_BETTER.has(key) ? 'up' : 'down';
    }
    out.push({ key, label, value: fmt(v), was: trend && w !== undefined ? fmt(w) : undefined, trend });
  }
  return out;
}

/* ------------------------------------------------------------------ buffs and ailments */

/** Where an effect's icon comes from: the ailments' own atlas icon, or one of the painted combat motifs (`COMBAT_ART`). */
export type EffectIcon = { ail: AilmentKey } | { motif: string };

/** One effect on the hero: its name, whether it helps, its time left (ms; none for one that lasts until something happens), stacks, and a
 *  line saying what it does (shown on a tap). */
export interface LiveEffect {
  key: string;
  name: string;
  good: boolean;
  left?: number;
  stacks?: number;
  icon: EffectIcon;
  text: string;
}

/** The twelve ailments' names and meanings, as the panel says them. */
export const AILMENT_WORDS: Readonly<Record<AilmentKey, { name: string; text: string }>> = {
  burn: { name: 'Burning', text: 'Takes fire damage every half second.' },
  poison: { name: 'Poisoned', text: 'Takes damage each second, more for each stack, and is healed less.' },
  freeze: { name: 'Frozen', text: 'Cannot act; a heavy blow or a skill shatters the ice for extra damage.' },
  bleed: { name: 'Bleeding', text: 'Loses health over time.' },
  chill: { name: 'Chilled', text: 'Moves and strikes at half speed; three frost chills close together freeze.' },
  shock: { name: 'Shocked', text: 'Each second a spark leaps from it to a friend close by, hurting and shocking them.' },
  stun: { name: 'Stunned', text: 'Cannot act until it wears off.' },
  weak: { name: 'Weakened', text: 'Deals less damage.' },
  curse: { name: 'Cursed', text: 'Takes damage over time, and healing on it turns partly to harm.' },
  silence: { name: 'Silenced', text: 'Cannot cast its skills.' },
  fear: { name: 'Feared', text: 'Runs from its foes instead of fighting.' },
  blind: { name: 'Blinded', text: 'Dazzled: its blows and skills miss.' },
};

/** Every buff and ailment on the hero at the battle's time, the ailments first (the latest first), then the rest, helpful before harmful. */
export function effectsOf(b: Battle, u: Unit): LiveEffect[] {
  const t = b.t;
  const out: LiveEffect[] = [];
  if (!u.alive) return out;
  const left = (until: number | undefined) => (until !== undefined && until > t ? until - t : undefined);
  const add = (key: string, until: number | undefined, good: boolean, motif: string, name: string, text: string, stacks?: number) => {
    const l = left(until);
    if (l !== undefined) out.push({ key, name, good, left: l, icon: { motif }, text, stacks });
  };
  // (the ailments: its list, read as it stands; an old single `dot`, and a hold, slow or weakening set the old way)
  const seen = new Set<AilmentKey>();
  const ail = (kind: AilmentKey, until: number, stacks?: number) => {
    if (until <= t || seen.has(kind)) return;
    seen.add(kind);
    out.push({ key: kind, name: AILMENT_WORDS[kind].name, good: false, left: until - t, icon: { ail: kind }, text: AILMENT_WORDS[kind].text, stacks: stacks && stacks > 1 ? stacks : undefined });
  };
  const list = u.ail ?? [];
  for (let i = list.length - 1; i >= 0; i--) if (AILMENT_KEYS.includes(list[i].kind)) ail(list[i].kind, list[i].until, list[i].stacks);
  if (u.dot) ail(u.dot.kind, u.dot.until);
  if (u.stunUntil !== undefined && !seen.has('freeze')) ail('stun', u.stunUntil);
  if (u.slowUntil !== undefined) ail('chill', u.slowUntil);
  if (u.weakUntil !== undefined) ail('weak', u.weakUntil);
  const ailN = out.length;
  // (what helps)
  const x = u.kx;
  if (u.shield && u.shield.hp > 0) add('shield', u.shield.until, true, 'shield', `Shield ${Math.round(u.shield.hp)}`, 'Soaks damage before its health is touched.');
  add('guard', u.guardUntil, true, 'shield', 'Guarding', 'Takes half damage.');
  add('haste', u.hasteUntil, true, 'rush', 'Hasted', 'Moves and strikes half as fast again.');
  add('rally', u.rallyUntil, true, 'banner', 'Rallied', 'Hits harder.');
  add('banner', u.banner?.until, true, 'banner', 'War banner', 'Hits harder under the banner.');
  add('auraAtk', u.auraAtk?.until, true, 'drum', 'Aura of might', `Hits ${pct((u.auraAtk?.mult ?? 1) - 1)} harder.`);
  add('auraGuard', u.auraGuard?.until, true, 'shield', 'Aura of guard', `Takes ${pct(u.auraGuard?.share ?? 0)} less damage.`);
  if (u.hot) add('hot', u.hot.until, true, 'heal', 'Mending', `Heals ${Math.round(u.hot.amount)} every ${(u.hot.every / 1000).toFixed(1)}s.`);
  add('ward', u.wardUntil, true, 'prayer', 'Warded', 'No new ailment takes hold.');
  add('hidden', u.hideUntil, true, 'hood', 'Hidden', 'Foes cannot target it.');
  add('safe', u.safeUntil, true, 'angel', 'Just risen', 'A life has raised it: it takes no hurt for a moment.');
  if (u.frenzy && u.frenzy.n > 0) add('frenzy', u.frenzy.until, true, 'fangs', 'Frenzy', 'Its kills quicken its blows.', u.frenzy.n);
  add('form', u.form?.until, true, 'skull', 'Demon form', 'Hits harder in its demon form.');
  add('electrified', u.electrifiedUntil, true, 'lightning', 'Electrified', 'Its arrows carry lightning.');
  if (x) {
    add('parry', x.parry, true, 'parry', 'Parrying', 'Melee blows on it are parried and answered.');
    add('reflect', x.reflect, true, 'wind', 'Wind ward', 'Shots at its friends are blown back.');
    add('vow', x.vow, true, 'shield', 'Vow', 'Takes half its friends’ wounds.');
    add('fury', x.fury, true, 'axe', 'Rage', 'Strikes faster in its rage, drinks from its blows and cannot fall below 1 health.');
    add('tree', x.tree?.until, true, 'treant', 'Wild Shape', 'A treant: more health and more defence.');
    add('guise', x.guise?.until, true, 'fox', 'Alter Self', 'Wears a foe’s shape, with its reach.');
    add('moon', x.moon, true, 'moon', 'Full Moon', 'Has both of its forms’ strengths.');
    add('wolfForm', x.wolfUntil, true, 'paw', x.wolf === 'brute' ? 'Brute form' : 'Hunter form', x.wolf === 'brute' ? 'Takes a quarter less, and its blows splash.' : 'Quicker, and its bites bleed.');
    add('charged', x.charged, true, 'lightning', 'Charged', 'Marked by lightning: a Storm Surge sets it off.');
    add('siege', x.siege, true, 'cannon', 'Anchored', 'Reaches further and splashes, but does not walk.');
    add('angel', x.angel, true, 'angel', 'Death Ward', 'The first blow that would fell it leaves it at 1 health and heals it.');
    add('scales', x.scales, true, 'dragon', 'Scale Ward', 'Takes less, and blows on it burn the striker.');
    add('dawn', x.dawn, true, 'star', 'Hymn of Dawn', 'Cannot fall below 1 health.');
    add('lifesteal', x.lifestealUntil, true, 'blood', 'Lifesteal', 'Drinks some of what it deals.');
    add('shroud', x.shadowShroudUntil, true, 'smoke', 'Shadow shroud', 'Wrapped in shadow.');
    add('dodgeUp', x.bonusDodgeUntil, true, 'feather', 'Evasive', 'Dodges more often.');
    if (x.critNext) out.push({ key: 'critNext', name: 'Next blow crits', good: true, icon: { motif: 'dagger' }, text: 'Its next blow is a critical hit.' });
  }
  if (u.cc?.immune !== undefined) add('ccImmune', u.cc.immune, true, 'shield', 'Unshakeable', 'Immune to stuns, freezes, fear and silence for now.');
  // (what harms, beyond the ailments)
  add('brittle', u.brittleUntil, false, 'ice', 'Brittle', 'Takes extra from every blow.');
  add('charm', u.charmUntil, false, 'fox', 'Charmed', 'Fights its own side.');
  add('rooted', u.rootUntil, false, 'roots', 'Snared', 'Cannot step, but still strikes what is in reach.');
  if (u.taunt) add('taunted', u.taunt.until, false, 'shield', 'Taunted', 'Must go for the one that taunted it.');
  if (x) {
    add('pinned', x.pinned, false, 'aim', 'Pinned', 'Takes a quarter more from shots.');
    add('smoke', x.smoke, false, 'smoke', 'In smoke', 'Misses half its blows.');
    add('poly', x.poly?.until, false, 'fox', 'Polymorphed', 'Turned into something harmless: hits far softer.');
    add('bounty', x.bounty?.until, false, 'pistol', 'Bounty', 'Marked: takes more damage.');
    add('condemned', x.condemned?.until, false, 'chain', 'Condemned', 'Takes more damage.');
    add('stone', x.stone, false, 'golem', 'Turned to stone', 'Cannot act.');
    add('suppressed', x.suppressed, false, 'cannon', 'Suppressed', 'Its skill meter stops filling.');
    add('exposed', x.exposed?.until, false, 'skull', 'Exposed', `Takes ${pct(x.exposed?.mult ?? 0)} more from blows and skills.`);
    add('branded', x.brand, false, 'firewall', 'Branded', 'Marked by a brand.');
    if (x.missNext) out.push({ key: 'missNext', name: 'Next blow misses', good: false, icon: { motif: 'star' }, text: 'Dazzled: its next blow misses.' });
  }
  // (the ailments first, the latest first; then the helpful, then the harmful)
  const rest = out.slice(ailN).sort((a, c) => +c.good - +a.good);
  return [...out.slice(0, ailN), ...rest];
}

/* ------------------------------------------------------------------ the whole panel */

export interface LiveBar {
  now: number;
  max: number;
  share: number;
  text: string;
}

export interface LiveView {
  id: number;
  kind: string;
  name: string;
  title?: string;
  level: number;
  grade: number;
  rank: number;
  awaken: number;
  alive: boolean;
  hp: LiveBar;
  pool: LiveBar & { tag: 'MP' | 'SP'; label: string };
  shield?: LiveBar;
  ult: { name?: string; meter: number; ready: boolean; locked: boolean; text: string };
  /** The tally; none in a deploy (DEPLOY-INSPECT: there is no fight yet). RUN-TALLY: the whole run so far, with the wave being fought
   *  beside it (`wave`) and its heading (`label`, "This run · wave 6"); a fight with no run to count is its own tally ("This fight"). */
  fight?: Tally & { label: string; wave?: Tally };
  /** RUN-TALLY: the runes the hero wears, shown mid-fight read only (they come off between waves). */
  runes?: LiveRune[];
  stats: LiveStat[];
  effects: LiveEffect[];
  /** Anything else worth knowing, a line each: a life raising it, the run's lives, a duel, an Avenger's grudge, a shape's time. */
  notes: string[];
  xp?: { into: number; need: number; share: number; text: string; fight?: number };
  /** DEPLOY-INSPECT: the view between waves, with what the hero brings to the fight: its power, its moves and its runes. */
  deploy?: { power?: number; moves: LiveMove[]; runes: LiveRune[]; sockets?: boolean; recycle?: number };
}

/** The numbers a tally counts. */
export interface Tally {
  dealt: number;
  taken: number;
  healed: number;
  kills: number;
  casts: number;
}

/** RUN-TALLY: what the run had counted for a hero before the wave being fought (by its kind, from the run's recap), and the heading. */
export interface RunSoFar {
  before?: Partial<Tally>;
  label: string;
}

/** What the page can add: the hero's XP into its level (from the save), and the XP this fight has earned it so far; the run's tally before
 *  this wave (RUN-TALLY), and the runes it wears. */
export interface LiveOpts {
  xp?: (u: Unit) => { into: number; need: number; fight?: number } | undefined;
  run?: (u: Unit) => RunSoFar | undefined;
  wornOf?: (u: Unit) => readonly Rune[] | undefined;
}

/** RUN-TALLY: the tally the panel shows: the run's before this wave added to this wave's, with this wave's beside it; with no run, the
 *  fight's alone. Reads only: the recap and the fight's rows are left as they are. */
export function tallyOf(wave: Tally, run?: RunSoFar): Tally & { label: string; wave?: Tally } {
  if (!run) return { ...wave, label: 'This fight' };
  const b = run.before ?? {};
  return {
    dealt: wave.dealt + Math.round(b.dealt ?? 0),
    taken: wave.taken + Math.round(b.taken ?? 0),
    healed: wave.healed + Math.round(b.healed ?? 0),
    kills: wave.kills + (b.kills ?? 0),
    casts: wave.casts + (b.casts ?? 0),
    label: run.label,
    wave,
  };
}

/** RUN-TALLY: the tally's heading: "This run · wave 6" (an army's, the daily's, the Trial's), "This run · fight 4" where the run counts
 *  fights rather than waves. */
export const runLabel = (wave: number | null, fights: number): string => (wave !== null ? `This run · wave ${wave}` : `This run · fight ${fights + 1}`);

/* ------------------------------------------------------------------ DEPLOY-INSPECT: a hero looked at between waves */

/** How far a press may travel (screen px) and still be a tap: past it, the press is a drag (moving a hero, merging it, panning). The page's
 *  pointer code reads this one number, so a tap that opens a hero's stats and a drag that moves it can never both happen. */
export const DRAG_PX = 8;

/** Whether a press that has travelled (dx, dy) so far has become a drag. */
export const pastDrag = (dx: number, dy: number): boolean => Math.hypot(dx, dy) >= DRAG_PX;

/** The hero (by its run id) whose stats show on the deploy screen: the one chosen by a tap, while nothing is held and the board is being
 *  set. A drag hides the panel (the hero is in the hand, not being read), and a fight has its own panel (`pickOnTap`). */
export const deployShown = (phase: string, chosen: string | null, dragging: boolean): string | null => (phase === 'deploy' && !dragging ? chosen : null);

/** One of the hero's moves: a skill, its ultimate, its passive or a trait; `locked` says when a skill or the ultimate opens. */
export interface LiveMove {
  slot: 'Skill 1' | 'Skill 2' | 'Skill 3' | 'Ultimate' | 'Passive' | 'Awakened' | 'Trait';
  name: string;
  text: string;
  locked?: string;
  /** A skill's level by use, above 1. */
  lv?: number;
}

/** A rune the hero wears: its name with its level ("Ember rune II") and what it gives. */
export interface LiveRune {
  /** The rune's id in the run (RUN-TALLY: the panel's Take off names it). */
  id: number;
  kind: string;
  lv: number;
  name: string;
  text: string;
}

/** The hero's moves in the order it uses them: its skills (each locked until its level), its ultimate (locked until `ULT_LEVEL`), its
 *  passive, an awakened hero's second passive, and its traits with what the party has of each. */
export function movesOf(b: Battle, u: Unit): LiveMove[] {
  const out: LiveMove[] = [];
  const level = u.level ?? 1;
  const hk = heroKitOf(u);
  hk?.slots.forEach((sl, i) => {
    const open = SLOT_LEVELS[i] ?? 1;
    out.push({ slot: `Skill ${i + 1}` as LiveMove['slot'], name: sl.skill.name, text: sl.skill.text, ...(level < open ? { locked: `Opens at Lv ${open}` } : {}), ...(sl.lv && sl.lv > 1 ? { lv: sl.lv } : {}) });
  });
  const kit = kitOf(u);
  const ult = kit?.ultimate;
  if (ult) out.push({ slot: 'Ultimate', name: ult.name, text: ult.text, ...(ultimateOf(u) ? {} : { locked: `Opens at Lv ${ult.unlock ?? ULT_LEVEL}` }) });
  if (kit?.passive?.name) out.push({ slot: 'Passive', name: kit.passive.name, text: kit.passive.text });
  const aw = PASSIVES[u.def];
  if (aw && (u.awaken ?? 0) > 0) out.push({ slot: 'Awakened', name: aw.name, text: aw.text });
  // (each trait with how many different heroes of it stand on the board, and the tier that makes: the party's, so it moves as heroes do)
  const kinds = new Set(b.units.filter((x) => x.side === 'hero' && x.alive && x.tag !== undefined && x.u >= 0).map((x) => x.def));
  for (const id of traitsOf(u.def)) {
    const t = traitById(id);
    if (!t) continue;
    const n = [...kinds].filter((k) => traitsOf(k).includes(id)).length;
    const tier = [...t.tiers].reverse().find((x) => n >= x.need);
    const next = t.tiers.find((x) => n < x.need);
    out.push({ slot: 'Trait', name: t.name, text: tier ? `${n} on the board: ${tier.name}, ${tier.text}` : `${n} on the board${next ? `: ${next.need} make ${next.name}` : ''}` });
  }
  return out;
}

/** The runes a hero wears, as the panel names them. */
export const runesOf = (worn: readonly Rune[] | undefined): LiveRune[] => (worn ?? []).map((r) => ({ id: r.id, kind: r.kind, lv: r.lv, name: runeName(r), text: runeText(r) }));

/** What the page adds to the deploy view: the hero's power (as its card reads it) and the runes it wears. */
export interface DeployOpts extends LiveOpts {
  power?: number;
  worn?: readonly Rune[];
  /** Whether its Rune sockets card can be opened from the panel (a hero on the field, while runes can change). */
  sockets?: boolean;
  /** RUN-TALLY: the run's tally before the wave about to be fought. */
  soFar?: RunSoFar;
  /** FIX-FINGERS: the gold this hero recycles for, where it may be (a hero on the bench). */
  recycle?: number;
}

/** DEPLOY-INSPECT: the panel for hero `u` on the deploy screen, the same panel as mid-fight read with no fight: no tally, no marks up or
 *  down (there is no fight's start to hold them against), the ultimate's charge yet to come; and in their place its power, moves and runes. */
export function deployOf(b: Battle, u: Unit, opts: DeployOpts = {}): LiveView {
  const v = liveOf(b, u, undefined, undefined, { xp: opts.xp });
  const locked = !ultimateOf(u);
  // (RUN-TALLY: between waves, the run's tally so far, once it has counted something; no wave beside it, as none is being fought)
  const had = opts.soFar?.before;
  const ran = had && Object.values(had).some((n) => (n ?? 0) > 0);
  return {
    ...v,
    fight: ran ? { ...tallyOf({ dealt: 0, taken: 0, healed: 0, kills: 0, casts: 0 }, opts.soFar), wave: undefined } : undefined,
    ult: { ...v.ult, meter: 0, ready: false, text: locked ? `Opens at level ${ULT_LEVEL}` : 'Fills in the fight' },
    // (what a fight says, the XP it has earned so far, is left out, and the run's lives, which the hearts at the top already count: the
    // rest, a bond or a shape, stands)
    notes: v.notes.filter((n) => !/this fight|^Lives left/.test(n)),
    deploy: { power: opts.power, moves: movesOf(b, u), runes: runesOf(opts.worn), ...(opts.sockets ? { sockets: true } : {}), ...(opts.recycle !== undefined ? { recycle: opts.recycle } : {}) },
  };
}

const bar = (now: number, max: number, text: string): LiveBar => ({ now, max, share: max > 0 ? Math.max(0, Math.min(1, now / max)) : 0, text });

/** The panel for hero `u`: `stat` is its row of the fight's tally (`fightStats.ts`), `base` its numbers as the fight began. */
export function liveOf(b: Battle, u: Unit, stat?: HeroStat, base?: StatNumbers, opts: LiveOpts = {}): LiveView {
  const hk = heroKitOf(u)!;
  const max = Math.floor(topOf(u, hk.pool));
  const res = resOf(u, hk.pool);
  const hpNow = Math.max(0, Math.ceil(u.hp));
  const v = ultOf(b, u);
  const ult = ultimateOf(u);
  const n = HERO_NAMES[u.def];
  const notes: string[] = [];
  const back = reviveIn(b, u);
  if (!u.alive) notes.push(back !== null ? `Fallen: a life raises it in ${Math.max(1, Math.ceil(back / 1000))}s` : 'Fallen');
  // (the run's lives are the hearts at the top of the screen: RUN-TALLY gave this line's place to the tally's heading)
  if (u.lifeRises) notes.push(`Raised by a life ${u.lifeRises} ${u.lifeRises === 1 ? 'time' : 'times'} this fight`);
  if (b.duel && b.duel.hero === u.id) {
    const foe = b.units.find((x) => x.id === b.duel!.nem);
    notes.push(`In a duel${foe ? ` with ${foe.nem?.name ?? UNITS[foe.def].name}` : ''}`);
  }
  if (u.avenge) {
    const foe = b.units.find((x) => x.id === u.avenge!.of);
    if (foe?.alive) notes.push(`Avenger: its skills come round ${pct(u.avenge.cd)} quicker while ${foe.nem?.name ?? UNITS[foe.def].name} stands`);
  }
  const shape = timerOf(u, b.t);
  if (shape?.shape) notes.push(`Shape: ${Math.ceil(shape.left / 1000)}s left`);
  if (b.bonds?.some((p) => p.a === u.id || p.b === u.id)) notes.push(bondLine(b, u));
  const xpv = opts.xp?.(u);
  const shielded = !!u.shield && u.shield.hp > 0 && u.shield.until > b.t;
  if (xpv?.fight) notes.push(`About +${Math.round(xpv.fight)} XP from this fight so far (paid when it ends, before bonuses)`);
  return {
    id: u.id,
    kind: u.def,
    name: n?.name ?? heroName(u.def),
    title: n?.title,
    level: u.level ?? 1,
    grade: u.grade ?? 1,
    rank: u.rank ?? 0,
    awaken: u.awaken ?? 0,
    alive: u.alive,
    hp: bar(hpNow, u.maxHp, `${hpNow}/${u.maxHp}`),
    pool: { ...bar(Math.floor(res), max, `${Math.floor(res)}/${max} ${poolTag(hk)}`), tag: poolTag(hk), label: hk.pool === 'mana' ? 'Mana' : 'Stamina' },
    // (a shield is a bar of its own, its time left in its words; its chip is left out of the effects)
    shield: shielded ? bar(Math.round(u.shield!.hp), u.maxHp, `${Math.round(u.shield!.hp)} · ${((u.shield!.until - b.t) / 1000).toFixed(1)}s`) : undefined,
    ult: {
      name: ult?.name,
      meter: v.meter,
      ready: v.ready,
      locked: v.locked,
      text: v.locked ? `Opens at level ${ULT_LEVEL}` : v.ready ? 'Ready' : v.queued ? 'Coming' : `${Math.floor(v.meter * 100)}%`,
    },
    fight: tallyOf({ dealt: Math.round(stat?.dealt ?? u.dealt ?? 0), taken: Math.round(stat?.taken ?? 0), healed: Math.round(stat?.healed ?? u.healed ?? 0), kills: stat?.kills ?? u.kills ?? 0, casts: stat?.casts ?? 0 }, opts.run?.(u)),
    ...(opts.wornOf ? { runes: runesOf(opts.wornOf(u)) } : {}),
    stats: statLines(statNumbers(b, u), base),
    effects: shielded ? effectsOf(b, u).filter((e) => e.key !== 'shield') : effectsOf(b, u),
    notes,
    xp: xpv ? { ...xpv, share: xpv.need > 0 ? Math.max(0, Math.min(1, xpv.into / xpv.need)) : 1, text: xpv.need > 0 ? `${Math.floor(xpv.into)}/${xpv.need} XP` : 'Top level' } : undefined,
  };
}

/** A bond's line: who the hero is bonded to (or rivals), and whether it is near enough to count now. */
function bondLine(b: Battle, u: Unit): string {
  const p = b.bonds!.find((q) => q.a === u.id || q.b === u.id)!;
  const other = b.units.find((x) => x.id === (p.a === u.id ? p.b : p.a));
  const who = other ? heroName(other.def) : 'a friend';
  return `${p.lv < 0 ? 'Rival of' : 'Bonded with'} ${who}${u.bondAtk && u.bondAtk > 1 ? ': near, and stronger for it' : ''}`;
}

/** An effect's time left in words: "4.2s", "12s"; none for one without a clock. */
export const leftWords = (e: LiveEffect): string => (e.left === undefined ? '' : e.left < 10000 ? `${(e.left / 1000).toFixed(1)}s` : `${Math.ceil(e.left / 1000)}s`);

/** A big number short enough for a narrow cell: 980, 12.3k, 1.2M. */
export function shortNum(n: number): string {
  if (n < 10000) return String(Math.round(n));
  if (n < 1e6) return `${(n / 1000).toFixed(n < 1e5 ? 1 : 0)}k`;
  return `${(n / 1e6).toFixed(1)}M`;
}

/* ------------------------------------------------------------------ the pause while a hero is inspected (ULT-BAR's companion) */

/** Whether the fight is paused for the stats panel (the owner: "Fights pause when you click on a character mid battle so you can inspect
 *  your hero"): a hero picked mid-fight, and the spell fan not aiming (its own pace, or its "Pause while aiming", has the say then). Only
 *  the page's clock stops stepping the battle; nothing in the battle changes, and a show already playing runs on its own clock. */
export function inspectPaused(phase: string, picked: number | null, aiming: boolean, seal = false): boolean {
  // (CASTLE-GATES: the king's seal's card, the relics the fight carries, holds it too)
  return phase === 'fight' && (picked !== null || seal) && !aiming;
}

/** How dark the paused board's shade is (the director: about half): the picked hero stands lit above it. */
export const PAUSE_SHADE = 0.5;

/** The pick after a king's spell is cast: the panel closes and the fight goes on. */
export const pickAfterCast = (_cur: number | null): null => null;
