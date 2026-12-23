// DEV-PAGE (docs/notes/dev-page.md): the Developer page's grants, and Unlock all Eidolons, which binds every Eidolon through its pact
// chain's own binding (`bindChain`), so the chains, the horn and its choice read the save as after six bindings; pressed twice it does
// nothing more, and a save part-way through a chain is finished from where it stands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startedMeta, stonesOf, type Meta } from '../src/sim/meta';
import { FIXED_PACKS } from '../src/sim/starter';
import { devGrant, unlockAllEidolons } from '../src/sim/devGrant';
import { CHAINS, chains } from '../src/sim/eidolonChainData';
import { activeChain, beginChain, chainDone, chainState, offeredChain, readyToBind } from '../src/sim/eidolonChains';
import { boundOf, chooseEidolon, chosenOf, hornFull, hornHeld, hornReady } from '../src/sim/warHorn';
import { eidolonIds } from '../src/sim/eidolons';
import { recordOf } from '../src/sim/armies';
import { owns } from '../src/sim/unlock';

function fresh(): Meta {
  const m = startedMeta(7);
  m.unlocked = [...FIXED_PACKS[0].heroes];
  m.party = [...m.unlocked];
  return m;
}

test('the grants: crowns, summoning stones, and shards of every hero (a hero not owned may join)', () => {
  const m = fresh();
  const crowns = m.crowns;
  assert.equal(devGrant(m, 'crowns', 1000), '+1000 crowns');
  assert.equal(m.crowns, crowns + 1000);
  const stones = stonesOf(m);
  assert.equal(devGrant(m, 'stones', 100), '+100 ravens');
  assert.equal(stonesOf(m), stones + 100);
  const had = m.unlocked.length;
  assert.match(devGrant(m, 'shards', 1000), /^\+1000 replies from every hero/);
  assert.ok(m.unlocked.length > had, 'heroes joined');
  assert.ok(owns(m, 'knight'));
});

test('Unlock all Eidolons binds all seven through their chains\' own binding: each chain done, its pieces found, the horn given full', () => {
  const m = fresh();
  assert.equal(hornHeld(m), false);
  const said = unlockAllEidolons(m);
  assert.match(said, /^Bound 7 Eidolons/);
  assert.deepEqual([...boundOf(m)].sort(), [...eidolonIds()].sort());
  for (const c of chains()) {
    assert.ok(chainDone(m, c), c.id);
    assert.equal(chainState(m, c.id)?.bound, true, `${c.id} bound by its chain`);
    for (const p of c.parts) assert.ok(m.quests?.pieces?.includes(p.piece.id), `${c.id}: ${p.piece.id}`);
  }
  assert.equal(activeChain(m), undefined, 'no chain left going');
  assert.equal(offeredChain(m), undefined, 'none left to offer');
  assert.equal(readyToBind(m), undefined);
  assert.ok(hornHeld(m) && hornFull(m) && hornReady(m), 'the War Horn handed over full, an Eidolon chosen');
  // (each binding paid its gold chest, as the Summoner's does)
  assert.ok((m.stash ?? []).length > 0 || (m as { chests?: unknown }).chests !== undefined);
});

test('pressed twice it does nothing more; the Eidolon the save had chosen stays chosen', () => {
  const m = fresh();
  unlockAllEidolons(m);
  chooseEidolon(m, 'gorm');
  const snap = JSON.stringify(m);
  assert.equal(unlockAllEidolons(m), 'Every Eidolon is already bound');
  assert.equal(JSON.stringify(m), snap, 'nothing changed');
  assert.equal(chosenOf(m), 'gorm');
});

test('a chain ready to bind, or part-way, is finished from where it stands; an earlier binding and its choice are kept', () => {
  const m = fresh();
  m.armies.orcs = { ...recordOf(m, 'orcs'), clears: 1 };
  // (the first chain bound the Summoner's way, the second begun and part-way)
  const first = CHAINS[0];
  assert.ok(beginChain(m, first.id));
  m.quests!.chains![first.id] = { part: first.parts.length, progress: 0, trialWon: true };
  m.quests!.pieces = first.parts.map((p) => p.piece.id);
  assert.equal(readyToBind(m)?.id, first.id);
  assert.match(unlockAllEidolons(m), /^Bound 7/);
  assert.equal(chosenOf(m), chains().at(-1)!.eidolon, 'none chosen before: the Summoner chooses each as it binds it, so the last is chosen');
  const m2 = fresh();
  const c2 = CHAINS[1];
  m2.quests = { ...(m2.quests ?? {}), chains: { [CHAINS[0].id]: { part: CHAINS[0].parts.length, progress: 0, trialWon: true, bound: true }, [c2.id]: { part: 1, progress: 2 } }, pieces: [CHAINS[0].parts[0].piece.id] } as Meta['quests'];
  m2.eidolons = { horn: 40, bound: [CHAINS[0].eidolon], chosen: CHAINS[0].eidolon };
  assert.equal(activeChain(m2)?.id, c2.id, 'the second chain is going');
  assert.match(unlockAllEidolons(m2), /^Bound 6 Eidolons/);
  assert.equal(chainState(m2, c2.id)?.bound, true);
  assert.equal(boundOf(m2).length, 7);
  assert.equal(chosenOf(m2), CHAINS[0].eidolon);
});
