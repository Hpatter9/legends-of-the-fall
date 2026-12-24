import { landOf } from './sim/board';
// Painted War Room campaign selection. Battle rules, rewards and tier gates remain in sim/.
// WAR-TABLE (docs/notes/war-table.md): the page is a campaign map on a war-room table (`warTableView.ts`); a tap on an army's camp opens
// its full page (`openArmyPage`), with everything the swipe card and its information showed.
import { twoTap } from './twoTap';
import { menuFoot, menuNote, menuPick, menuSection, menuWell, ornateMenu } from './ornateMenu';
import { WarTableView } from './warTableView';
import { matchBlock } from './armyMatchView';
import { trophyPicture } from './trophyArt';
import { armyChallenge, suggestedArmyTier } from './sim/armyChallenge';
import { overmatchAdvice } from './campAdviceRules';
import { powerText } from './sim/power';
import { glyphWord } from './paintedButton';
import { armyOreRow } from './oreView';
import { progressLine } from './sim/modeUnlock';
import { ARMIES, armyBefore, armyCleared, armyNeed, armyStars, armyUnlocked, bossOf, bossesOf, firstClearTotal, landsOf, recordOf, replayTotal, tierOpen, tierStars, type Army } from './sim/armies';
import { nextFight } from './nextFightRules';
import { newcomer } from './sim/firstWin';
import { AUTO_COUNTS, AUTO_TICKETS, canAutoReplay, ticketsLeft } from './sim/autoReplay';
import { todayKey } from './modes';
import { armyRules, chestKind, chestsOf, type StarResult } from './sim/armyStars';
import { ARMY_STARS, MILESTONES, TIERS, tierRange } from './sim/tiers';
import { armyRelicWords } from './relicLookRules';
import { relicIcon } from './relicLook';
import { KEPT_RELICS } from './sim/keptRelics';
import { LEGEND_TIER } from './sim/armyStars';
import { UNITS } from './sim/units';
import type { Meta } from './sim/meta';
import { AREA_NAMES, ICONS, icon } from './menuArt';
import { CHEST_NAME, chestPicture } from './chestStash';
import { clearHeroWaits } from './sim/clearHero';
import { heroName } from './sim/heroNames';
import { iconEl, iconNodes } from './sweepIcons';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export interface ArmiesHooks {
  /** Pick the party and start this army from wave 1, on a difficulty tier. */
  onFight(id: string, tier: number, auto?: number): void;
  /** Carry on with the run in progress. */
  onContinue(): void;
  /** Close the screen. */
  onBack(): void;
  /** WAR-TABLE: the keep was tapped: the Castle tab. */
  onCastle?(): void;
  /** HERO-FIELD: the quest board's bundle by the keep was tapped: the full list. */
  onQuestBoard?(): void;
  /** An army to open on (the one just cleared, with a chest waiting); the furthest unlocked when unset. */
  focus?: string;
  /** WAR-TABLE-BACK: an army whose camp the table opens on, its page not opened (Back from the War Council). */
  centre?: string;
  /** The run saved and not over, if any: the army it fights (none for a daily, tower or older run), and the stage it is on. */
  running: { army?: string; stage: number; label: string } | null;
}

/** The locked card's line: the army to beat first (named once it is open, else "the army before") and the stars it opens at. */
export const unlockLine = (a: Army, m: Meta): string => {
  const before = armyBefore(a.id);
  if (!before) return `Opens at ${armyNeed(a.id)} stars`;
  const who = armyUnlocked(m, before.id) ? `the ${before.name.replace(/^The /, '')}` : 'the army before';
  return armyCleared(m, before.id) ? `Opens at ${armyNeed(a.id)} stars` : `Beat ${who} · ${armyNeed(a.id)} stars`;
};

/** The field troops, kept available to previews and army inspection tools. */
export function crewOf(a: Army): string[] {
  const bosses = new Set(bossesOf(a).map((b) => b.id));
  return [...new Set(a.waves.flatMap((w) => w.foes).filter((k) => !bosses.has(k)))];
}

// ---- the screen -------------------------------------------------------------------------------------------------------

/** The tier last picked on each army's page, kept while the page lives. */
const picked: Record<string, number> = {};

/** WAR-TABLE: the Armies screen's body: the campaign map on the war table, panned and pinched, the keep at its heart and every army's
 *  camp round it. A tap on a camp opens the army's page; the one just cleared (`hooks.focus`) opens at once. */
export function drawArmies(body: HTMLElement, m: Meta, hooks: ArmiesHooks): void {
  body.classList.add('wtBody');
  const root = el('div', 'wtRoot');
  body.append(root);
  const table = new WarTableView({
    centre: hooks.centre,
    camp: (id) => openArmyPage(id, m, hooks),
    keep: () => {
      table.stop();
      hooks.onCastle?.();
    },
    ...(hooks.onQuestBoard ? { board: () => hooks.onQuestBoard!() } : {}),
  });
  const head = el('div', 'wtHead');
  head.append(el('small', 'wrEyebrow', 'THE WAR ROOM'), el('h1', 'wrTitle', 'Armies'));
  const back = el('button', 'asBack wtBack', '‹ Back');
  glyphWord(back);
  back.addEventListener('click', () => {
    table.stop();
    hooks.onBack();
  });
  root.append(table.root, head, back);
  table.update(m);
  requestAnimationFrame(() => table.start());
  // (the tools' look at the table, and their way to an army's page)
  Object.assign(root, { table, open: (id: string) => openArmyPage(id, m, hooks) });
  if (hooks.focus && ARMIES.some((a) => a.id === hooks.focus)) openArmyPage(hooks.focus, m, hooks);
}

/** WAR-TABLE: an army's full page, a standard ornate page over the table: its banner (the boss's keepsake, its name, its stars) and
 *  everything its information showed, on two pages that never scroll (the owner's rule): "Overview" (the keepsake, the strength, Weak to
 *  and Resists, the suggested challenge, Prepare Battle) and "Tiers & rewards" (the tiers, the rewards, the star track and its chests, the
 *  conditions). An army not met is a mystery: its name and details hidden, with what opens it. */
export function openArmyPage(id: string, m: Meta, hooks: ArmiesHooks): void {
  const a = ARMIES.find((x) => x.id === id);
  if (!a) return;
  const open = armyUnlocked(m, a.id);
  const menu = ornateMenu({
    id: 'armyPage',
    kind: 'sheet',
    asked: true,
    eyebrow: 'The War Room',
    title: open ? a.name : 'An unknown army',
    sub: open ? `★ ${armyStars(m, a).got}/${ARMY_STARS}${armyCleared(m, a.id) ? ' · beaten' : ''}` : 'Not yet met',
  });
  menu.root.classList.add('wtPage');
  if (open) {
    const tabs = menuSection(menu.body, undefined, undefined, 2);
    tabs.classList.add('wtTabs');
    const PAGES = ['overview', 'tiers'] as const;
    menu.root.dataset.tab = 'overview';
    menuPick(tabs, PAGES, 'overview', (p) => ({ title: p === 'overview' ? 'Overview' : 'Tiers & rewards' }), (p) => {
      menu.root.dataset.tab = p;
    }).forEach((b, i) => (b.dataset.tab = PAGES[i]));
  }
  const banner = el('div', `wrBanner selected wtBanner${open ? '' : ' locked'}`);
  if (open) banner.append(trophyPicture(bossOf(a), true));
  else banner.append(el('b', 'wtMystery', '?'));
  menu.body.append(banner);
  // (WAR-TABLE-FIX: the page is laid over the whole document, not the home screen: a Continue or a fight closes it first, so the War
  //  Council (or the run) comes up on its own and not under it; Back from there finds the war table as it was)
  const leave = <A extends unknown[]>(then: (...args: A) => void) => (...args: A): void => {
    menu.close();
    then(...args);
  };
  const pageHooks: ArmiesHooks = { ...hooks, onFight: leave(hooks.onFight), onContinue: leave(hooks.onContinue) };
  if (open) infoOf(a, m, pageHooks, menu.body);
  else {
    menuNote(menu.body, 'Scouts have not found this army yet. Its banner, its lands and its strength are unknown.');
    menuNote(menu.body, unlockLine(a, m));
    menuNote(menu.body, progressLine(m, armyNeed(a.id)));
  }
  menuFoot(menu, { back: { word: 'back' } });
}

const crowns = (n: number): HTMLElement => {
  const s = el('span', 'armyCrowns');
  s.append(icon(ICONS.crowns, 'ico'), document.createTextNode(String(n)));
  return s;
};

/** What the Auto toggle was last set to (it is kept while the cards are redrawn). */
const autoPick = { on: false, count: 3 as number };

/** An army's information, under its card: a well of its own, put in `host`. */
function infoOf(a: Army, m: Meta, hooks: ArmiesHooks, host: HTMLElement): HTMLElement {
  const open = armyUnlocked(m, a.id);
  const rec = recordOf(m, a.id);
  const done = armyCleared(m, a.id);
  const boss = UNITS[bossOf(a)];
  const info = menuWell(host);
  info.classList.add('asInfo');
  info.dataset.army = a.id;
  if (!open) info.classList.add('shut');
  const running = hooks.running?.army === a.id ? hooks.running : null;
  const stars = armyStars(m, a);
  const tiers = TIERS.map((_, t) => ({ open: open && tierOpen(m, a, t), got: tierStars(rec, t) }));
  // (NEXT-FIGHT: unpicked, the page opens on the fight the party is most ready for when it is this army's; else its first tier not starred)
  const ready = nextFight(m);
  // (FIRST-WIN: a newcomer's first army opens on Normal, which they win, not on the Hard they do not)
  let tier = picked[a.id] ?? (ready?.army.id === a.id ? ready.tier : a.id === ARMIES[0].id && newcomer(m) ? 0 : tiers.findIndex((t) => t.open && t.got < TIERS[tiers.indexOf(t)].stars));
  if (tier < 0 || !tiers[tier]?.open) tier = Math.max(0, tiers.map((t) => t.open).lastIndexOf(true));
  const draw = (): void => {
    info.replaceChildren();
    const advice = armyChallenge(m, a, tier);
    const summary = el('div', 'wrStrength');
    summary.append(el('span', '', 'Party Strength'), el('b', '', powerText(advice.strength)), el('strong', 'wrAssessment', open ? advice.label : 'Sealed'));
    summary.title = `Estimated target strength ${powerText(advice.target)}. Formation, spells and castle bonuses can change the outcome.`;
    // (WAR-TABLE: the page's own title names the army; the strength leads the Overview)
    info.append(summary, el('p', 'asHint wtEst', 'Challenge estimate · review your party before marching'));
    const bosses = bossesOf(a);
    info.append(el('p', 'asBlurb', a.blurb), el('p', 'asMeta', `${a.waves.length} waves · led by ${open ? `the ${boss.name}` : 'a hidden boss'}${bosses.length > 2 ? ` · ${bosses.length} bosses` : ''}${open ? ` · best wave ${Math.min(rec.best, a.waves.length)}` : ` · ${landsOf(a).map((l) => AREA_NAMES[landOf(l)]).join(' and ')}`}`));
    // (ARMY-WEAKNESS: the classes the army is weak to and resists, with their sigils, `armyMatchView.ts`)
    const match = matchBlock(a.id, true, m.unlocked);
    if (match) info.append(match);
    // the tier picks
    const picks = el('div', 'asTiers');
    TIERS.forEach((t, ti) => {
      const b = el('button', `asTier${ti === tier ? ' on' : ''}${tiers[ti].open ? '' : ' shut'}`);
      b.setAttribute('aria-pressed', String(ti === tier));
      b.setAttribute('aria-disabled', String(!tiers[ti].open));
      b.title = tiers[ti].open ? `${t.name}: ${armyChallenge(m, a, ti).label}` : `Requires ${t.need} stars`;
      b.append(el('b', '', t.name), iconEl('small', '', tiers[ti].open ? `${tiers[ti].got}/${t.stars} ★` : `needs ${t.need} ★`));
      b.addEventListener('click', () => {
        if (!tiers[ti].open) return;
        picked[a.id] = tier = ti;
        draw();
      });
      picks.append(b);
    });
    // (WAR-TABLE: the tiers, the star track, the conditions and the rewards are the "Tiers & rewards" page: `.wtT`)
    picks.classList.add('wtT');
    info.append(picks);
    // (FIRST-HOUR-2: an Overmatched pick says so below; a suggestion that is the same Overmatched pick says nothing more)
    const pickRisk = open && !!overmatchAdvice(m, a, tier);
    if (open && m.party.length && !(pickRisk && suggestedArmyTier(m, a) === tier)) {
      const suggested = suggestedArmyTier(m, a);
      const words = `Suggested challenge · ${TIERS[suggested].name} · ${armyChallenge(m, a, suggested).label}`;
      // (FIX-RUNS: the tier suggested is the one picked already: a line with a tick, not a button that did nothing)
      const same = suggested === tier;
      const suggest = same ? iconEl('div', 'wrSuggest wrPicked', `✓ ${words}`) : el('button', 'wrSuggest', words);
      if (!same) suggest.addEventListener('click', () => { picked[a.id] = tier = suggested; draw(); });
      info.append(suggest);
    }
    // the 11-star track, with a chest under the 3rd, 5th, 10th and 11th star
    const track = el('div', 'asStars');
    const chests = chestsOf(m, a);
    for (let s = 1; s <= ARMY_STARS; s++) {
      const ti = TIERS.findIndex((_, k) => s >= tierRange(k)[0] && s <= tierRange(k)[1]);
      const lit = s - tierRange(ti)[0] < tiers[ti].got;
      const col = el('div', `asStarCol${ti === tier ? ' pick' : ''}${s === tierRange(ti)[0] && ti > 0 ? ' gap' : ''}`);
      col.append(iconEl('span', `asStar${lit ? ' on' : ''}`, lit ? '★' : '☆'));
      const ch = chests.find((c) => c.at === s);
      if (ch) {
        // (earned chests wait in the stash on the Battle tab: the card only marks the milestone as earned)
        const pic = el('div', `asChest ${ch.kind} ${ch.state}${s === MILESTONES[MILESTONES.length - 1] ? ' end' : ''}`);
        pic.setAttribute('aria-label', `${CHEST_NAME[ch.kind]}, ${ch.state === 'earned' ? (ch.waiting ? 'earned, in your stash' : 'earned') : `at ${ch.at} stars`}`);
        pic.append(chestPicture(ch.kind, 1).root, iconEl('small', 'countMark', ch.state === 'earned' ? '✓' : `${ch.at}★`));
        col.append(pic);
      }
      track.append(col);
    }
    track.classList.add('wtT');
    info.append(track, el('p', 'asHint wtT', `${stars.got}/${ARMY_STARS} stars · chests at ${MILESTONES.join(', ')} stars`));
    // the conditions of the picked tier (three stars a tier, the first and last tier's the same words)
    const rules = el('div', 'asRules');
    const earned = rec.met?.[String(tier)] ?? 0;
    armyRules(a, tier).forEach((r, k) => {
      const got = !!(earned & (1 << k));
      rules.append(iconEl('span', `asRule${got ? ' on' : ''}`, `${got ? '★' : '☆'} ${r.text}`));
    });
    rules.classList.add('wtT');
    info.append(rules);
    // the rewards of the picked tier
    const t = TIERS[tier];
    const tierDone = tier === 0 ? done : (rec.hard?.[String(tier)]?.clears ?? 0) > 0;
    const pay = el('div', 'asPay');
    // (FIRST-HOUR 3: the first two armies' first clear gives a new save a whole hero, `clearHero.ts`: said on the first clear's own line,
    // since a row of its own pushed the card's last line under the tab bar at 360 wide)
    const hero = open && !tierDone && clearHeroWaits(m, a);
    pay.append(...iconNodes(tierDone ? 'Cleared ✓ · ' : 'First clear '), tierDone ? '' : crowns(firstClearTotal(a, tier)), ...(hero ? [' · ', el('b', 'asHero', 'a new hero joins')] : []), tierDone ? 'Replay ' : ' · Replay ', crowns(replayTotal(a, tier)));
    info.append(pay);
    // (CASTLE-GATES: the relic a first clear pays, the army's own (and a Legendary's on Legendary), so a player chasing a relic knows where)
    const relic = open && !tierDone && KEPT_RELICS.on ? armyRelicWords(a.id, tier, LEGEND_TIER) : null;
    if (relic) {
      const line = el('p', 'asRelic wtT');
      line.append(relicIcon(relic.id, 1, { px: 20, room: true }), el('span', '', relic.line));
      info.append(line);
    }
    // (the rift ores it drops, so a player knows where to look for a class's: `awakenMats.ts`)
    const ores = open ? armyOreRow(a.id) : null;
    if (ores) info.append(Object.assign(ores, { className: `${ores.className} wtT` }));
    if (tier > 0) info.append(el('p', 'asHint wtT', `Tougher foes that hit harder, ×${t.speed} speed${t.extra ? `, ${t.extra} more in every wave` : ''}${t.phaseAt ? ', a boss that turns sooner and hits harder' : ''} · crowns ×${t.pay} · XP ×${t.xp}`));
    if (hooks.running && !hooks.running.army) {
      const cont = el('button', 'small asCont', `Continue ${hooks.running.label}`);
      cont.addEventListener('click', () => hooks.onContinue());
      info.append(cont);
    }
    // (a tier already cleared can be farmed: the Auto toggle beside Fight! repeats it for a count of runs)
    // (also with a run of this army going, on any tier: Auto then starts afresh, after a second tap to say the run in progress is lost)
    const farm = open && canAutoReplay(m, a.id, tier);
    const auto = farm && autoPick.on;
    // (FIRST-HOUR-2: an Overmatched fight says so plainly, with what to do instead, and Prepare Battle steps down to the second button)
    const risk = open && !running && !hooks.running ? overmatchAdvice(m, a, tier, todayKey()) : null;
    // (FIX-RUNS: with the warning on it the page was taller than the phone: at 360 Prepare Battle lay half under Back, and the Auto counts
    // wholly; the picture and the lore step aside for the warning, `asTight`)
    info.classList.toggle('asTight', !!risk);
    if (risk) {
      const box = el('div', 'asRisk');
      box.setAttribute('role', 'note');
      box.append(el('b', '', risk.warn));
      for (const tip of risk.tips.slice(0, 2)) {
        const row = el('p', '', `· ${tip.text}`);
        if (tip.kind === 'tier' && tip.army === a.id && tip.tier !== undefined) {
          const pick = tip.tier;
          row.addEventListener('click', () => { picked[a.id] = tier = pick; draw(); });
        }
        box.append(row);
      }
      info.append(box);
    }
    const go = el('button', open && !risk ? 'primary asFight' : risk ? 'asFight asFightRisk' : 'asFight', !open ? 'Locked' : running ? `Continue · wave ${running.stage}` : rec.best > 0 || done ? `Prepare Battle · ${t.name}` : 'Prepare Battle');
    // (starting another army while a run is going would lose it: a second tap says yes)
    // (auto runs are limited to AUTO_TICKETS a day: the count asked for is cut to what is left)
    const left = farm ? ticketsLeft(m, todayKey()) : 0;
    const count = Math.min(autoPick.count, Math.max(...AUTO_COUNTS.filter((n) => n <= left), 0));
    if (auto) go.textContent = count ? `Auto-fight ×${count}` : 'No auto runs left';
    // (FIX-LATE-GAME: beside Auto the tier stands under the words: "Prepare Battle · Legendary" on one line lost its end at 360 and 393)
    else if (farm && open && !running) {
      const words = el('span', 'asFightTwo', 'Prepare Battle ');
      words.append(el('small', '', t.name));
      go.replaceChildren(words);
    }
    const runs = auto ? count : undefined;
    if (!open || (auto && !count)) go.disabled = true;
    else if (running && auto) twoTap(go, 'Lose the run in progress?', () => hooks.onFight(a.id, tier, runs));
    else if (running) go.addEventListener('click', () => hooks.onContinue());
    else if (hooks.running) twoTap(go, `Leave ${hooks.running.label}?`, () => hooks.onFight(a.id, tier, runs));
    else go.addEventListener('click', () => hooks.onFight(a.id, tier, runs));
    if (farm) {
      const toggle = iconEl('button', `asAuto${auto ? ' on' : ''}`, auto ? 'Auto ✓' : 'Auto');
      toggle.title = 'Repeat this army on its own';
      toggle.setAttribute('aria-pressed', String(auto));
      toggle.addEventListener('click', () => {
        autoPick.on = !autoPick.on;
        draw();
      });
      const row = el('div', 'asGo');
      row.append(go, toggle);
      if (auto) {
        const counts = el('div', 'asCounts', 'Runs');
        for (const n of AUTO_COUNTS) {
          const c = el('button', n === count ? 'on' : '', String(n));
          c.disabled = n > left;
          c.addEventListener('click', () => {
            autoPick.count = n;
            draw();
          });
          counts.append(c);
        }
        info.append(counts, el('p', 'asHint', `Auto runs left today: ${left}/${AUTO_TICKETS} · more at midnight`));
      }
      info.append(row);
    } else info.append(go);
    // (the rewards head the Tiers & rewards page, the battle's buttons close the Overview)
    pay.classList.add('wtT');
    info.insertBefore(pay, picks);
    const action = info.querySelector('.asGo') ?? go;
    info.querySelectorAll('.asBlurb, .asMeta').forEach((line) => info.insertBefore(line, picks));
    const tierName = el('p', 'asHint wtTierNow', `${t.name} · ${tiers[tier].got}/${t.stars} stars · change it on Tiers & rewards`);
    info.insertBefore(tierName, picks);
    const suggest = info.querySelector('.wrSuggest');
    if (suggest) info.insertBefore(suggest, picks);
    // (the warning is read before the button it warns of)
    const warnBox = info.querySelector('.asRisk');
    if (warnBox) info.insertBefore(warnBox, picks);
    info.insertBefore(action, picks);
    if (running) {
      const again = el('button', 'small armyAgain', 'Restart from wave 1');
      twoTap(again, 'Lose this run and restart?', () => hooks.onFight(a.id, tier));
      info.append(again);
    }
  };
  draw();
  return info;
}

/** The army stars of a cleared run, on the result screen: the three conditions, which are new, the total, and any chests it reached. `tierName` is the difficulty. */
export function drawRunStars(root: HTMLElement, res: StarResult | null, tierName: string): void {
  root.replaceChildren();
  root.hidden = !res;
  if (!res) return;
  root.append(el('h4', '', `${tierName} stars · ${res.total}/${ARMY_STARS}${res.gained ? ` (+${res.gained})` : ''}`));
  res.rules.forEach((r, i) => {
    const fresh = res.fresh.includes(i);
    const row = el('div', `armyStarRow${r.earned ? ' on' : ''}${fresh ? ' fresh' : ''}`);
    row.append(iconEl('span', '', r.earned ? '★' : '☆'), el('b', '', r.text), ...(fresh ? [el('em', '', 'NEW')] : []));
    root.append(row);
  });
  if (res.hero) root.append(el('div', 'armyChestNote armyHeroNote', `A new hero joins: ${heroName(res.hero)}!`));
  if (res.firstClear) root.append(el('div', 'armyChestNote', `First ${tierName} clear! A ${CHEST_NAME[chestKind(res.firstClear)].toLowerCase()} was added to your stash on the Battle tab!`));
  for (const at of res.chests) root.append(el('div', 'armyChestNote', `A ${CHEST_NAME[chestKind(at)].toLowerCase()} was added to your stash on the Battle tab!`));
}
