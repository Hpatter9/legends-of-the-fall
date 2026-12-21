// What the JRPG results screen shows (JRPG-RECAP), gathered from the game: after a fight (`waveResult`, from what `main.ts` settled)
// and at a run's end (`runResult`, from `run.recap`). The rules are in `sim/jrpgRecap.ts`; the screen is `jrpgRecapView.ts`. This
// file only puts faces, icons and words to them.

import type { Battle } from './sim/battle';
import { awakenedOf } from './sim/awaken';
import { heroGrowth, mvpLine, partyRows, questMoves, resultLines, type QuestMove, type StatMult } from './sim/jrpgRecap';
import { heroRank, type Meta } from './sim/meta';
import { recapMult } from './sim/power';
import type { Run } from './sim/run';
import type { FightStats } from './sim/fightStats';
import { fieldedHero, mvpOf, recapKind } from './sim/fightStats';
import { heroTitle } from './sim/heroNames';
import { mvpKind, type RunRecap } from './sim/runRecap';
import type { WaveMoments } from './sim/waveCard';
import { gainText, type WaveGain } from './sim/waveGains';
import { progressOf } from './sim/quests';
import { questById } from './sim/questData';
import { battleSheet } from './render/awakenLook';
import { portrait, sheetInfo } from './render/sheets';
import { gainIcon } from './waveCardView';
import { ICONS } from './menuArt';
import type { JrCount, JrData, JrHero, JrItem, JrSpoils } from './jrpgRecapView';
import { heroBust, heroFace } from './heroFace';
import { spoilsOf } from './sim/runSpoils';
import { RARITY_NAMES } from './sim/equipment';
import { heroName } from './sim/heroNames';

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** A hero's face on the results screen (RECAP-SPOILS): its painted art cut to the face (`heroFace.ts`, the awakened form's once
 *  awakened), over its sprite portrait until the painting loads. */
const face = (meta: Meta, kind: string, grade = 1): HTMLElement => heroFace(kind, awakenedOf(meta, kind), 112, facePortrait(battleSheet(kind, awakenedOf(meta, kind), grade), grade));

/** The MVP's bigger piece of art: head and shoulders from the painting (`heroBust`), the sprite portrait for one with no painting. */
export function mvpArt(kind: string, awakened: number, fallback: HTMLCanvasElement): HTMLElement {
  const c = heroBust(kind, awakened, 136, 176, fallback);
  if (c !== fallback) c.classList.add('jrMvpArt');
  return c;
}
const mvpFace = (meta: Meta, kind: string, grade = 1): HTMLElement => mvpArt(kind, awakenedOf(meta, kind), facePortrait(battleSheet(kind, awakenedOf(meta, kind), grade), grade));

/** The final recap's spoils page (RECAP-SPOILS): a run's gains and the crowns it paid, with icons, and where each piece of gear went. */
export function spoilsPage(gains: readonly WaveGain[], crowns: number, run?: Run, crownNote?: string): JrSpoils {
  // (run gear worn by a hero of the company: gear name to the hero's name)
  const wornBy: Record<string, string> = {};
  for (const h of run?.roster ?? []) for (const g of Object.values(h.gear ?? {})) if (g) wornBy[g.name] ??= heroName(h.kind);
  const sp = spoilsOf(gains, crowns, wornBy);
  const icon = { crowns: ICONS.crowns, stones: ICONS.stones } as const;
  return {
    money: sp.money.map((m): JrCount => ({ label: m.label, n: m.n, icon: icon[m.id], ...(m.id === 'crowns' && crownNote ? { note: crownNote } : {}) })),
    gear: sp.gear.map((g) => ({ icon: gainIcon(g.gain), name: g.gain.name, rarity: g.gain.rarity ?? 1, rarityName: RARITY_NAMES[g.gain.rarity ?? 1] ?? '', where: g.where, n: g.gain.n })),
    items: gainItems(sp.items),
    none: 'Nothing found this time.',
  };
}

/** A portrait that draws itself again once its sheet has loaded (a sheet still decoding as the card opens would leave it blank). */
export function facePortrait(sheet: string, grade = 1): HTMLCanvasElement {
  const c = portrait(sheet, 64, grade);
  const info = sheetInfo(sheet);
  if (info && info.img.complete && info.img.naturalWidth) return c;
  let tries = 0;
  const again = (): void => {
    const now = sheetInfo(sheet);
    if (now && now.img.complete && now.img.naturalWidth) {
      c.getContext('2d')?.drawImage(portrait(sheet, 64, grade), 0, 0);
      return;
    }
    if (++tries < 40) setTimeout(again, 250);
  };
  setTimeout(again, 250);
  return c;
}

/** A kind's lasting stats' multiplier besides its level: its rank, its talents' and the Hall's shares and its scores, as the fight has
 *  them (`recapMult`, FIX-PAID: the rank alone left the level-up's numbers short of the hero sheet's). */
const lastingMult = (meta: Meta, kind: string): StatMult => recapMult(meta, kind);

/** The items a fight brought in, as chips with their icons. */
export function gainItems(gains: readonly WaveGain[]): JrItem[] {
  return gains.map((g) => ({ icon: gainIcon(g), text: gainText(g), cls: `${g.kind}${g.rarity ? ` r${g.rarity}` : ''}` }));
}

/** The quests' progress, to compare before and after a fight. */
export const questSnap = (m: Meta): Record<string, number> => Object.fromEntries((m.quests?.active ?? []).map((a) => [a.id, a.progress]));

/** The quests a fight moved: finished, found, advanced. */
export function questsMoved(m: Meta, before: Record<string, number>, done: readonly string[], found: readonly string[]): QuestMove[] {
  const after = Object.fromEntries((m.quests?.active ?? []).map((a) => [a.id, progressOf(a)]));
  return questMoves(before, after, done, found, (id) => questById(id)?.title ?? id);
}

/** What `main.ts` settled for a fight. */
export interface FightResultIn {
  meta: Meta;
  run: Run;
  b: Battle;
  stats: FightStats;
  won: boolean;
  card: WaveMoments;
  /** The fighters' XP and the bench's, by kind (lasting levels). */
  gains: Record<string, number>;
  bench: Record<string, number>;
  gold: number;
  /** Crowns paid; null for a fight that pays none (a quest battle). */
  crowns: number | null;
  crownNote?: string;
  notes: string[];
  quests: QuestMove[];
}

/** The screen after a fight. `sub` is the card's heading; the page keeps it up to date (`setSub`). */
export function fightResult(i: FightResultIn, sub: string, hint?: string): JrData {
  const { meta, run, b, won } = i;
  const fighters = b.units.filter(fieldedHero);
  const kinds = [...new Set(fighters.map((u) => u.def))];
  const grade = (k: string) => Math.max(1, ...fighters.filter((u) => u.def === k).map((u) => u.grade ?? 1));
  const fell = new Set(won ? i.card.fell : fighters.filter((u) => !u.alive).map((u) => u.def));
  const mvp = mvpOf(i.stats);
  const rows: JrHero[] = [];
  for (const k of kinds) {
    const xpTo = meta.xp[k] ?? 0;
    const got = (i.gains[k] ?? 0) + (i.bench[k] ?? 0);
    rows.push({ kind: k, growth: heroGrowth(k, xpTo - got, xpTo, 'lasting', lastingMult(meta, k), heroRank(meta, k)), face: face(meta, k, grade(k)), fell: fell.has(k), mvp: mvp?.kind === k });
  }
  for (const k of Object.keys(i.bench)) {
    if (kinds.includes(k)) continue;
    const xpTo = meta.xp[k] ?? 0;
    rows.push({ kind: k, growth: heroGrowth(k, xpTo - i.bench[k], xpTo, 'lasting', lastingMult(meta, k), heroRank(meta, k)), face: face(meta, k), bench: true });
  }
  const heroes = partyRows(rows);
  const benchKinds = Object.keys(i.bench).filter((k) => !heroes.some((h) => h.kind === k));
  const benchEach = benchKinds.length ? i.bench[benchKinds[0]] : 0;
  const standing = fighters.filter((u) => u.alive).length;
  // (RECAP-SPOILS: this screen ends a run, so its spoils are the run's, from every wave (a quest battle's, the fight's own); no gold,
  // the owner: "Gold doesn't matter at the end since it is only for the waves")
  const whole = run.recap?.spoils;
  const spoils = spoilsPage(whole ?? i.card.gains ?? [], i.crowns === null ? 0 : i.crowns, run, i.crownNote);
  const ms = i.stats.find((s) => s.kind === mvp?.kind);
  return {
    won,
    title: won ? 'VICTORY' : 'DEFEAT',
    sub,
    facts: [
      { label: 'Time', value: clock(b.t) },
      { label: 'Foes felled', value: String(b.units.filter((u) => u.side === 'foe' && !u.alive && u.owner === undefined).length) },
      { label: 'Standing', value: `${standing}/${fighters.length}` },
    ],
    heroes,
    ...(mvp && ms ? { mvp: { face: mvpFace(meta, mvp.kind, grade(mvp.kind)), name: heroTitle(mvp.kind), line: mvpLine(ms) } } : {}),
    counts: [],
    items: [],
    spoils,
    lines: resultLines(i.card, { bench: { n: benchKinds.length, each: benchEach }, quests: i.quests }),
    notes: i.notes,
    ...(hint ? { hint } : {}),
  };
}

/** The top of a run's end recap: the run's XP for each hero that fought in it (from where it began the run), its MVP, and the
 *  run's gold, crowns and chests counted up. The rest of the recap (the wave strip, the company's figures) follows it. */
export function runResult(meta: Meta, recap: RunRecap, head: { title: string; tone: 'won' | 'lost'; line: string }, figures: { cleared: number; hearts: number }, run?: Run): JrData {
  const kinds = Object.keys(recap.heroes).filter(recapKind);
  const work = (k: string) => recap.heroes[k].dealt + recap.heroes[k].healed + recap.heroes[k].taken / 2;
  kinds.sort((a, b) => work(b) - work(a));
  const mvp = mvpKind(recap);
  const heroes: JrHero[] = kinds.map((k) => {
    const xpTo = meta.xp[k] ?? 0;
    const xpFrom = recap.xpAt?.[k] ?? xpTo - (recap.xp[k] ?? 0);
    return { kind: k, growth: heroGrowth(k, xpFrom, xpTo, 'lasting', lastingMult(meta, k), heroRank(meta, k)), face: face(meta, k, recap.heroes[k].grade), mvp: k === mvp };
  });
  const t = mvp ? recap.heroes[mvp] : undefined;
  // (RECAP-SPOILS: the run's spoils page: its crowns and stones, gear and items; no gold, the owner: it is only for the waves)
  const spoils = spoilsPage(recap.spoils ?? [], recap.crowns, run);
  return {
    won: head.tone === 'won',
    title: head.tone === 'won' ? 'VICTORY' : 'DEFEAT',
    sub: head.title,
    facts: [
      { label: 'Waves cleared', value: String(figures.cleared) },
      { label: 'Time fought', value: clock(recap.ms) },
      { label: 'Gold spent', value: Math.round(recap.spent).toLocaleString('en-GB') },
      ...(figures.hearts ? [{ label: 'Lives spent', value: String(figures.hearts) }] : []),
    ],
    heroes,
    ...(mvp && t ? { mvp: { face: mvpFace(meta, mvp, t.grade), name: heroTitle(mvp), line: mvpLine(t) } } : {}),
    counts: [],
    items: [],
    spoils,
    lines: [],
  };
}
