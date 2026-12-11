import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ARMIES } from '../src/sim/armies';
import { loadMeta, newMeta, pickStarter, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import {
  coachOn,
  currentStep,
  finishStep,
  placeCoach,
  replayFirstSteps,
  RUN_ORDER,
  runPartOn,
  settleFirstSteps,
  settleScreen,
  skipFirstSteps,
  STEPS,
  stepOf,
  type CoachEvent,
  type CoachScreen,
  type FirstSteps,
} from '../src/firstStepsRules';

/** A new save, settled as its first load does. */
const fresh = (): Meta => {
  const m = newMeta(1);
  assert.equal(settleFirstSteps(m), true);
  return m;
};

// (the screens of a first run)
const deploy = (o: Partial<CoachScreen> = {}): CoachScreen => ({ where: 'deploy', clear: true, armyRun: true, bench: 0, placed: 0, canHire: true, ...o });
const fight = (o: Partial<CoachScreen> = {}): CoachScreen => ({ where: 'fight', clear: true, armyRun: true, fightMs: 2000, spellReady: true, ...o });
const home = (o: Partial<CoachScreen> = {}): CoachScreen => ({ where: 'home', clear: true, tab: 'battle', runOn: false, claimable: 0, stones: 0, castleOpen: false, ...o });

/** The step shown on this screen (after the screen is settled), by id. */
const at = (fs: FirstSteps | undefined, s: CoachScreen): string | null => {
  settleScreen(fs, s);
  return currentStep(fs, s)?.id ?? null;
};
/** Do what the step on show asks: the event, or the state it waits for. */
const doIt = (fs: FirstSteps, s: CoachScreen, ev: CoachEvent | null, after?: CoachScreen): void => {
  const st = currentStep(fs, s);
  assert.ok(st, 'a step is on show');
  assert.equal(finishStep(fs, st, ev, after), true, st.id);
};

describe('FIRST-STEPS: the guided first run', () => {
  it('every step has an id of its own, a short title and one or two short sentences', () => {
    assert.equal(new Set(STEPS.map((s) => s.id)).size, STEPS.length);
    for (const s of STEPS) {
      assert.ok(s.title.length > 0 && s.title.length <= 24, s.id);
      const sentences = s.line.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length;
      assert.ok(sentences >= 1 && sentences <= 2, `${s.id}: ${s.line}`);
      assert.ok(s.line.length <= 140, `${s.id}: ${s.line}`);
      // (each waits for something: an event, a state, or its Next)
      assert.ok(s.doneOn?.length || s.doneWhen || s.next, s.id);
    }
  });

  it('a new save is guided; the old tips it covers stay quiet; skipping ends it', () => {
    const m = fresh();
    assert.ok(coachOn(m.firstSteps));
    assert.ok(runPartOn(m.firstSteps));
    skipFirstSteps(m);
    assert.equal(coachOn(m.firstSteps), false);
    assert.equal(at(m.firstSteps, deploy()), null);
    assert.equal(at(m.firstSteps, home({ claimable: 3 })), null);
  });

  it('the first deploy: Hire, drag to a tile, Hire again, drag again, Fight!', () => {
    const fs = fresh().firstSteps!;
    assert.equal(at(fs, deploy()), 'hire');
    // (the wrong thing done does nothing: a merge is not a hire)
    assert.equal(finishStep(fs, currentStep(fs, deploy())!, 'merge'), false);
    doIt(fs, deploy(), 'hire');
    assert.equal(at(fs, deploy({ bench: 1 })), 'place');
    // (the state reached finishes it: the hero stands on a tile)
    doIt(fs, deploy({ bench: 1 }), null, deploy({ placed: 1 }));
    assert.equal(at(fs, deploy({ placed: 1 })), 'hire2');
    doIt(fs, deploy({ placed: 1 }), 'hire');
    assert.equal(at(fs, deploy({ placed: 1, bench: 1, canHire: false })), 'place2');
    doIt(fs, deploy({ placed: 1, bench: 1, canHire: false }), null, deploy({ placed: 2, bench: 0, canHire: false }));
    assert.equal(at(fs, deploy({ placed: 2, canHire: false })), 'fight');
    doIt(fs, deploy({ placed: 2, canHire: false }), 'fight');
    assert.deepEqual(fs.done, ['hire', 'place', 'hire2', 'place2', 'fight']);
  });

  it('a second hire with no gold for it is passed over, and so is a drag with no hero left on the bench', () => {
    const fs = fresh().firstSteps!;
    doIt(fs, deploy(), 'hire');
    doIt(fs, deploy({ bench: 1 }), null, deploy({ placed: 1 }));
    assert.equal(at(fs, deploy({ placed: 1, canHire: false })), 'fight');
    assert.ok(fs.done.includes('hire2') && fs.done.includes('place2'));
  });

  // (FIRST-HOUR-2: the first fight has one card, the spell's; the skills wait for the second fight, after Again; "Spells by your hand" and the
  //  Decree's mark are gone, the Decree told by its own card the first time it fills)
  it('the first fight: the spell holds the fight and waits for a cast, and is its one card', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'place2', 'fight'] };
    // (not before the fight has run a moment, nor while no spell can be cast)
    assert.equal(at(fs, fight({ fightMs: 200 })), null);
    assert.equal(at(fs, fight({ spellReady: false })), null);
    const spell = currentStep(fs, fight())!;
    assert.equal(spell.id, 'spell');
    assert.equal(spell.pause, true);
    assert.match(spell.line, /Free spell comes back/);
    assert.equal(finishStep(fs, spell, 'next'), false, 'no Next: it waits for the cast');
    doIt(fs, fight(), 'spell');
    assert.equal(at(fs, fight({ fightCards: ['spell'], fightCap: 1 })), null, 'nothing more over the first fight');
    assert.equal(at(fs, deploy({ placed: 2 })), 'lives');
    for (const id of ['spellAuto', 'decree']) assert.equal(stepOf(id), undefined, id);
  });

  // (FIRST-HOUR-2, with CASTLE-GATES: the spell's mark waits, loose, for a fight with the spells open and a spell ready; it no longer
  //  goes at the next deploy, so a save whose spells open late still meets it)
  it('a fight that ends before its spell was cast keeps it for a later fight; the deploy goes on to the lives', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'place2', 'fight'] };
    assert.equal(at(fs, deploy({ placed: 2 })), 'lives');
    assert.equal(fs.done.includes('spell'), false);
    assert.equal(at(fs, fight()), 'spell');
  });

  it('with the spells shut the spell\'s mark waits, never on a fixed wave, and the run goes on without it', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'place2', 'fight'] };
    assert.equal(stepOf('spell')!.needs, 'spells');
    assert.equal(RUN_ORDER.includes('spell'), false);
    assert.equal(at(fs, fight({ shut: ['spells'] })), null);
    assert.equal(at(fs, deploy({ placed: 2, shut: ['spells'] })), 'lives');
    // (a later run, the Mage Tower built: the first fight with a spell ready)
    const later: FirstSteps = { done: [...RUN_ORDER], ran: true };
    assert.equal(at(later, fight({ armyRun: false, shut: ['spells'] })), null);
    assert.equal(at(later, fight({ armyRun: false })), 'spell');
  });

  it('the second deploy: the lives, a hire with the winnings, the drag, the traits, Fight!; the skills in the second fight; the road ahead', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'place2', 'fight', 'spell'] };
    const s = deploy({ placed: 2 });
    assert.equal(at(fs, s), 'lives');
    doIt(fs, s, 'next');
    assert.equal(at(fs, s), 'hire3');
    doIt(fs, s, 'hire');
    assert.equal(at(fs, deploy({ placed: 2, bench: 1 })), 'place3');
    doIt(fs, deploy({ placed: 2, bench: 1 }), null, deploy({ placed: 3 }));
    assert.equal(at(fs, deploy({ placed: 3 })), 'traits');
    doIt(fs, deploy({ placed: 3 }), 'next');
    assert.equal(at(fs, deploy({ placed: 3 })), 'fight2');
    doIt(fs, deploy({ placed: 3 }), 'fight');
    const skills = currentStep(fs, fight())!;
    assert.equal(skills.id, 'skills');
    assert.equal(skills.pause, undefined, 'the second fight runs unheld');
    // (a fight that already had its one card (the Decree's, here) keeps the skills for the next)
    assert.equal(at(fs, fight({ fightCards: ['decree'], fightCap: 1 })), null);
    doIt(fs, fight(), 'skillInfo');
    assert.equal(at(fs, deploy({ placed: 3 })), 'onward');
    doIt(fs, deploy({ placed: 3 }), 'next');
    assert.equal(runPartOn(fs), false);
    assert.deepEqual(fs.done.filter((id) => RUN_ORDER.includes(id)), [...RUN_ORDER]);
  });

  it('a hero no tile will take (one of its kind stands at another grade) is passed over, not waited for', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'place2', 'fight', 'spell', 'lives', 'hire3'] };
    assert.equal(at(fs, deploy({ placed: 1, bench: 1, fits: false })), 'traits');
    assert.ok(fs.done.includes('place3'));
    // (the first drag too: it waits rather than asking for what cannot be done)
    const first: FirstSteps = { done: ['hire'] };
    assert.equal(at(first, deploy({ bench: 1, fits: false })), null);
  });

  it('a pair ready to merge is shown before the next step in order, whenever it first comes in the run, once', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2'] };
    const s = deploy({ placed: 1, bench: 1, pair: true });
    assert.equal(at(fs, s), 'merge');
    // (a drag to a tile is not a merge)
    assert.equal(finishStep(fs, currentStep(fs, s)!, null, deploy({ placed: 2, pair: true })), false);
    doIt(fs, s, 'merge');
    assert.equal(at(fs, deploy({ placed: 1, pair: true })), 'fight');
    // (and in a fight nothing of the deploy shows)
    assert.equal(at(fs, fight({ pair: true })), 'spell');
  });

  it('nothing shows while something else is over the screen, nor in a run that is not an army run', () => {
    const fs = fresh().firstSteps!;
    assert.equal(at(fs, deploy({ clear: false })), null);
    assert.equal(at(fs, deploy({ armyRun: false })), null);
    assert.equal(at(fs, deploy()), 'hire');
  });

  it('home mid-run: Continue is pointed at; the camp waits for the first run to end', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'place2', 'fight'] };
    assert.equal(at(fs, home({ runOn: true, claimable: 2, stones: 4 })), 'campContinue');
    doIt(fs, home({ runOn: true }), 'tap');
    assert.equal(at(fs, home({ runOn: true, claimable: 2, stones: 4 })), null);
    assert.equal(fs.ran, undefined);
  });

  it('the first run ends (lost, won or left): its steps are over and the camp tour begins, one mark at a time', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'place2', 'fight', 'spell'] };
    settleScreen(fs, deploy({ runOver: true }));
    assert.equal(fs.ran, true);
    assert.equal(runPartOn(fs), false);
    assert.equal(at(fs, deploy()), null, 'a later run is not guided');
    // (FIRST-HOUR-3, under CASTLE-GATES: the Castle's free Sanctum first, from the camp's call; nothing points at a locked tab)
    const shut = ['summoning', 'heroes', 'spells', 'relics', 'eidolons'] as const;
    const s = home({ claimable: 2, stones: 0, castleOpen: true, gateCall: 'summoning', shut });
    assert.equal(at(fs, s), 'campCastle');
    assert.equal(stepOf('campCastle')!.target, 'gateCall');
    doIt(fs, s, 'tap');
    // (achievements pay stones)
    assert.equal(at(fs, s), 'campTrophy');
    doIt(fs, s, 'tap');
    // (stones held, the Sanctum still going up: Recruit waits for it; the War Room and the Daily meanwhile, on the Battle tab only)
    const waiting = home({ stones: 3, castleOpen: true, shut });
    assert.equal(at(fs, home({ tab: 'heroes', stones: 3, shut })), null);
    assert.equal(at(fs, waiting), 'campBattle');
    doIt(fs, waiting, 'tap');
    assert.equal(at(fs, waiting), 'campDaily');
    doIt(fs, waiting, 'next');
    assert.equal(at(fs, waiting), null);
    // (the Sanctum stands: Recruit and the first summon)
    const sanctum = home({ stones: 3, castleOpen: true, shut: shut.filter((f) => f !== 'summoning') });
    assert.equal(at(fs, sanctum), 'campRecruit');
    doIt(fs, sanctum, 'tap');
    assert.equal(at(fs, sanctum), null, 'the Heroes tab is still shut');
    // (each later tab as its building goes up)
    const hall = home({ shut: ['spells', 'relics', 'eidolons'] });
    assert.equal(at(fs, hall), 'campHeroes');
    doIt(fs, hall, 'tap');
    assert.equal(at(fs, hall), null);
    const tower = home({ shut: ['relics', 'eidolons'] });
    assert.equal(at(fs, tower), 'campSpells');
    doIt(fs, tower, 'tap');
    assert.equal(at(fs, home({ stones: 3, claimable: 3 })), null);
  });

  it('no camp step points at a tab whose building is not standing', () => {
    const tabOf: Record<string, string> = { tabRecruit: 'summoning', tabHeroes: 'heroes', tabSpells: 'spells' };
    for (const st of STEPS) if (st.target in tabOf) assert.equal(st.needs, tabOf[st.target], st.id);
    assert.equal(STEPS.some((st) => st.target === 'tabCastle'), false);
  });

  it('the camp waits while a run is under way', () => {
    const fs: FirstSteps = { done: ['fight'], ran: true };
    assert.equal(at(fs, home({ runOn: true, claimable: 2 })), null);
    assert.equal(at(fs, home({ claimable: 2 })), 'campTrophy');
  });

  it('home with no run waiting after the first fight counts as the first run over', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'fight'] };
    settleScreen(fs, home({ runOn: false }));
    assert.equal(fs.ran, true);
    // (but not before the first fight: a player who left the first deploy is still to be guided)
    const early: FirstSteps = { done: ['hire'] };
    settleScreen(early, home({ runOn: false }));
    assert.equal(early.ran, undefined);
  });

  it('replay starts it all again, from the next army run, on a save that skipped it or never had it', () => {
    const m = startedMeta(3);
    m.armies[ARMIES[0].id] = { best: 15, won: 15, clears: 1, stars: {} };
    settleFirstSteps(m);
    assert.equal(coachOn(m.firstSteps), false);
    replayFirstSteps(m);
    assert.ok(coachOn(m.firstSteps));
    assert.equal(at(m.firstSteps, home({ claimable: 2 })), null, 'the camp waits for the run');
    // (a run already under way: heroes stand, none waits on the bench; the guide picks up where it can)
    assert.equal(at(m.firstSteps, deploy({ placed: 3, canHire: true })), 'hire2');
    skipFirstSteps(m);
    replayFirstSteps(m);
    assert.deepEqual(m.firstSteps, { done: [] });
  });
});

describe('FIRST-STEPS: old saves', () => {
  it('a save at its starter pick, or with nothing done, is guided', () => {
    const m = newMeta(5);
    delete m.firstSteps;
    assert.equal(settleFirstSteps(m), true);
    assert.deepEqual(m.firstSteps, { done: [] });
    const picked = newMeta(6);
    pickStarter(picked, 0);
    assert.equal(settleFirstSteps(picked), true);
    assert.deepEqual(picked.firstSteps, { done: [] });
  });

  it('a save from before that has played past its first run never sees it: a hero with XP, a star, a stone pulled or an army beaten', () => {
    const withXp = newMeta(7);
    pickStarter(withXp, 0);
    withXp.xp[withXp.unlocked[0]] = 40;
    const pulled = newMeta(8);
    pickStarter(pulled, 1);
    pulled.pulls = 1;
    const beaten = startedMeta(9);
    beaten.armies[ARMIES[0].id] = { best: 15, won: 15, clears: 1, stars: {} };
    for (const m of [withXp, pulled, beaten]) {
      settleFirstSteps(m);
      assert.equal(coachOn(m.firstSteps), false);
      assert.equal(at(m.firstSteps, deploy()), null);
    }
  });

  it('settles once: a save with the field keeps it, and it is kept through a save and a load', () => {
    const m = fresh();
    m.firstSteps!.done.push('hire', 'place');
    assert.equal(settleFirstSteps(m), false);
    const store = new Map<string, string>();
    const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    saveMeta(m, ls as unknown as Storage);
    const back = loadMeta(1, ls as unknown as Storage);
    assert.deepEqual(back.firstSteps, { done: ['hire', 'place'] });
  });

  it('a stored record that is not one is dropped, and settled afresh', () => {
    const m = fresh();
    (m as unknown as { firstSteps: unknown }).firstSteps = { done: 'nope' };
    const store = new Map<string, string>();
    const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    saveMeta(m, ls as unknown as Storage);
    const back = loadMeta(1, ls as unknown as Storage);
    assert.equal(back.firstSteps, undefined);
  });
});

describe('FIRST-STEPS: where the card goes', () => {
  const view = { w: 393, h: 852 };
  const size = { w: 340, h: 150 };
  const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
    it(`never over the lit thing, inside the screen, clear of the tiles where it can be (${w}x${h})`, () => {
      const v = { w, h };
      const card = { w: Math.min(340, w - 16), h: 150 };
      // (Hire at the foot, a bench card with the tiles above it, Fight! at the foot, the hearts at the top, a tab, the spell orb)
      const cases = [
        { anchor: { x: 8, y: h - 52, w: 172, h: 44 }, keep: [] },
        { anchor: { x: 8, y: h - 220, w: 70, h: 90 }, keep: [{ x: 0, y: 220, w, h: 200 }] },
        { anchor: { x: 8, y: h - 110, w: w - 16, h: 52 }, keep: [] },
        { anchor: { x: 6, y: 4, w: 100, h: 48 }, keep: [] },
        { anchor: { x: 80, y: h - 70, w: 72, h: 66 }, keep: [] },
        { anchor: { x: 175, y: 124, w: 48, h: 48 }, keep: [{ x: 0, y: 440, w, h: 160 }] },
      ];
      for (const c of cases) {
        const p = placeCoach(c.anchor, c.keep, card, v, 40);
        const box = { x: p.x, y: p.y, ...card };
        assert.ok(!overlaps(box, c.anchor), JSON.stringify(c.anchor));
        assert.ok(p.x >= 0 && p.y >= 0 && p.x + card.w <= w && p.y + card.h <= h, JSON.stringify(p));
        for (const k of c.keep) assert.ok(!overlaps(box, k), `clear of ${JSON.stringify(k)}`);
      }
    });
  }

  it('with no clean place, it covers the least, and never the lit thing', () => {
    const p = placeCoach({ x: 0, y: 300, w: 393, h: 252 }, [{ x: 0, y: 0, w: 393, h: 300 }, { x: 0, y: 552, w: 393, h: 300 }], size, view, 14);
    assert.ok(!overlaps({ x: p.x, y: p.y, ...size }, { x: 0, y: 300, w: 393, h: 252 }));
  });
});

describe('FIRST-STEPS 2: a lone copy (neither placed nor merged)', () => {
  const lone = (o: Partial<CoachScreen> = {}): CoachScreen => deploy({ placed: 2, bench: 1, fits: false, lone: true, ...o });

  it('is told the first time it happens in the guided run, before the next step in order', () => {
    const fs: FirstSteps = { done: ['hire', 'place', 'hire2', 'place2', 'fight', 'spell', 'lives', 'hire3'] };
    assert.equal(at(fs, lone()), 'lone');
    // (the drag it cannot do is passed over, not waited for)
    assert.ok(fs.done.includes('place3'));
    doIt(fs, lone(), 'next');
    assert.equal(at(fs, lone()), 'traits');
  });

  it('is told after the guided run too, in any run (most players meet it then), and only once a save', () => {
    const fs: FirstSteps = { done: [...RUN_ORDER, 'campTrophy'], ran: true };
    assert.equal(at(fs, lone({ armyRun: false })), 'lone');
    doIt(fs, lone({ armyRun: false }), 'next');
    assert.equal(at(fs, lone()), null);
    assert.equal(at(fs, lone({ armyRun: false })), null);
  });

  it('goes by itself once the copy is put right (merged, recycled or placed), and counts as told', () => {
    const fs: FirstSteps = { done: [...RUN_ORDER], ran: true };
    const st = currentStep(fs, lone())!;
    assert.equal(st.id, 'lone');
    assert.equal(finishStep(fs, st, null, lone()), false);
    assert.equal(finishStep(fs, st, null, deploy({ placed: 2 })), true);
    assert.equal(at(fs, lone()), null);
    // (a merge done while it is up finishes it too)
    const fs2: FirstSteps = { done: [...RUN_ORDER], ran: true };
    doIt(fs2, lone(), 'merge');
  });

  it('nothing on a hero that can be placed or merged, nor off the deploy, nor while something else is up', () => {
    const fs: FirstSteps = { done: [...RUN_ORDER, 'spell'], ran: true };
    assert.equal(at(fs, deploy({ placed: 2, bench: 1 })), null);
    assert.equal(at(fs, fight({ lone: true })), null);
    assert.equal(at(fs, lone({ clear: false })), null);
  });

  it('a skipped tutorial and an old save never show it; Replay shows it again', () => {
    const m = fresh();
    skipFirstSteps(m);
    assert.equal(at(m.firstSteps, lone()), null);
    const old = startedMeta(11);
    old.armies[ARMIES[0].id] = { best: 15, won: 15, clears: 1, stars: {} };
    settleFirstSteps(old);
    assert.equal(at(old.firstSteps, lone()), null);
    replayFirstSteps(old);
    old.firstSteps!.done.push(...RUN_ORDER);
    assert.equal(at(old.firstSteps, lone()), 'lone');
  });
});
