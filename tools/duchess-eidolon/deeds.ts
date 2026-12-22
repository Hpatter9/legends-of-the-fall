// DUCHESS-EIDOLON: "What the Goat Carries" played, not set: a bot fights real army runs, settled in the save as the page settles them, until each of the five deeds has counted
// itself done, then walks the Old Road until it is won. Each wave's count is held to a second reading of the deed, made here from the fight alone, and the
// save is written and read again after every wave.   node tools/duchess-eidolon/deeds.mjs [seed]
import { fight, stepBattle, type Battle } from '../../src/sim/battle';
import { armyById } from '../../src/sim/armies';
import { autoDeploy, autoEvent, pickSquad } from '../../src/sim/autoplay';
import { bindChain, beginChain, currentPart, offeredChain, partNeed, partText, piecesOf, readyToBind, trialDue } from '../../src/sim/eidolonChains';
import { DUCHESS_CHAIN } from '../../src/sim/duchessChain';
import { EIDOLON_IDS } from '../../src/sim/eidolons';
import { autoMerge } from '../../src/sim/merge';
import { loadMeta, saveMeta, type Meta } from '../../src/sim/meta';
import { settleRun } from '../../src/sim/modes';
import { isBossRun, livesLeft, noteFight, armyRun, finish, startStage, summon, type Run } from '../../src/sim/run';
import { questBattleById } from '../../src/sim/questBattles';
import { startQuestBattle } from '../../src/sim/questRun';
import { ratingOf } from '../../src/sim/stars';
import { SEVENTH } from '../../src/sim/seventh';
import { UNITS } from '../../src/sim/units';
import { bindEidolon } from '../../src/sim/warHorn';
import { savedAt } from '../autoplay';
import { LIVES_RULE } from '../../src/sim/lives';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)), removeItem: (k: string) => void store.delete(k) } });
SEVENTH.on = true;
LIVES_RULE.on = true;
const seed = Number(process.argv[2]) || 1;
const HEROES = ['knight', 'samurai', 'archer', 'peasant', 'kunoichi', 'cleric', 'wizard', 'paladin', 'ranger', 'druid', 'barbarian', 'lancer', 'priestess', 'gunslinger', 'mummy', 'sage'];
// (at the level the Old Road is set for: a save with six bound is about there)
let m = savedAt(armyById(questBattleById('oldRoad')!.like.army)!.level, HEROES, seed);
m.unlocked = [...HEROES];
for (const id of EIDOLON_IDS) bindEidolon(m, id);
let faults = 0;
const fault = (s: string): void => void (faults++, console.log(`  !! ${s}`));
if (offeredChain(m)?.id !== 'duchess' || !beginChain(m, 'duchess')) fault('the chain is not offered');
const reread = (x: Meta): Meta => (saveMeta(x), loadMeta(seed));
const state = () => m.quests!.chains!.duchess;

/** What a run's waves were, by this tool's own eyes. */
interface Seen { down: Set<string>; every: Set<string> | null }
/** One wave: played, settled, the deed's count held to a second reading. */
function wave(run: Run, seen: Seen, size: number): { b: Battle; won: boolean } {
  autoEvent(run);
  autoMerge(run);
  while (summon(run)) autoMerge(run);
  run.squad = pickSquad(run, m, []).slice(0, size).map((h) => h.id);
  const b = startStage(run);
  autoDeploy(b, run, m);
  fight(b);
  const fell = new Set<string>();
  while (b.phase === 'fight') {
    // (a whole party's fall is raised in the tick it fell in: a life spent on a hero is a fall too)
    for (const e of stepBattle(b)) if (e.kind === 'life') for (const id of e.to) fell.add(b.units.find((u) => u.id === id)!.def);
    for (const u of b.units) if (u.side === 'hero' && !u.alive && !UNITS[u.def].summon) fell.add(u.def);
  }
  const won = (b.phase as string) === 'won';
  const mine = b.units.filter((u) => u.side === 'hero' && !UNITS[u.def].summon);
  const up = mine.filter((u) => u.alive).map((u) => u.def);
  const stage = run.stage;
  const stars = ratingOf(b, isBossRun(run)).stars;
  noteFight(run, b);
  finish(run, won, stars);
  const cur = currentPart(m);
  const was = { index: cur?.index, n: state().progress, roll: [...(state().roll ?? [])] };
  settleRun(m, run, { won, stage, stars, battle: b });
  if (won) seen.every = new Set(mine.map((u) => u.def).filter((k) => !seen.every || seen.every.has(k)));
  if (run.mode?.kind === 'army' && cur) {
    const add = !won ? 0 : [
      // (one who fell in an earlier wave is on the field in this one, however it ends for it; or one fell in this and is up again)
      mine.some((u) => seen.down.has(u.def)) || up.some((k) => fell.has(k)) ? 1 : 0,
      run.cleared && livesLeft(run) <= 3 ? 1 : 0,
      run.cleared && up.some((k) => seen.every!.has(k)) ? 1 : 0,
      up.length === 1 ? 1 : 0,
      mine.filter((u) => !was.roll.includes(u.def)).length,
    ][cur.index];
    const want = Math.min(partNeed(m, cur.part), was.n + add);
    const got = currentPart(m)?.index === cur.index ? state().progress : partNeed(m, cur.part);
    if (got !== want) fault(`${cur.part.title}, wave ${stage}: counted ${got}, but by the fight it should be ${want}`);
  }
  fell.forEach((k) => seen.down.add(k));
  m = reread(m);
  return { b, won };
}

const TIER_FOR = [3, 3, 0, 0, 0];
for (let part = 0; part < 5; part++) {
  const name = DUCHESS_CHAIN.parts[part];
  console.log(`${name.title}: ${partText(m, name)}`);
  const tried: string[] = [];
  let runs = 0;
  let waves = 0;
  let tier = TIER_FOR[part];
  let size = part === 3 ? 1 : 5;
  while (currentPart(m)?.index === part && runs < 40) {
    runs++;
    const from = part === 4 ? ((runs - 1) * 5) % 15 : 0;
    const run = armyRun(seed * 1000 + part * 100 + runs, 'orcs', HEROES.slice(from, from + 5), m.castle, tier);
    const seen: Seen = { down: new Set(), every: null };
    // (the crown: a few waves with five, then five others, as a player would)
    while (!run.over && currentPart(m)?.index === part && !(part === 4 && run.stage > 2)) {
      wave(run, seen, size);
      waves++;
    }
    if (part === 1) tried.push(`tier ${tier + 1}, ${size} heroes: ${run.cleared ? `cleared, ${livesLeft(run)} lives` : `fell at ${run.stage}`}`);
    // (the shoe, as a player would go about it: a run cleared with lives to spare is tried again a hero short, one fallen with a hero more, or a tier down)
    if (part === 1 && currentPart(m)?.index === 1) {
      if (run.cleared) size = Math.max(1, size - 1);
      else if (size < 5) size++;
      else tier = Math.max(0, tier - 1);
    }
  }
  if (currentPart(m)?.index === part) fault(`${name.title} was not done in ${runs} runs (${state().progress})`);
  console.log(`  done in ${runs} run${runs > 1 ? 's' : ''}, ${waves} waves; ${piecesOf(m, DUCHESS_CHAIN).length} of 5 found`);
  if (tried.length) console.log(`    ${tried.join(' · ')}`);
  if (faults) break;
}
if (!faults) {
  let tries = 0;
  while (trialDue(m) && tries < 40) {
    tries++;
    m.party = HEROES.slice(0, 5);
    const run = startQuestBattle(m, 'oldRoad', m.party)!;
    while (!run.over) wave(run, { down: new Set(), every: null }, 5);
  }
  console.log(`The Old Road: ${trialDue(m) ? 'not won' : 'won'} at try ${tries}; ${state().lost ?? 0} lost`);
  if ((state().lost ?? 0) !== tries - (trialDue(m) ? 0 : 1)) fault('the losses are miscounted');
  if (!readyToBind(m) || !bindChain(m, 'duchess')) fault('she did not come in');
  else if (reread(m).eidolons?.chosen !== 'duchess') fault('she is not chosen');
}
console.log(faults ? `${faults} FAULTS` : 'every deed counted as it was done, and she came in');
process.exit(faults ? 1 : 0);
