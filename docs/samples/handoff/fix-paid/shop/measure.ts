// Throwaway: a million draws through the game's own draw functions.
import { newMeta, pickStarter, pullOnce, startedMeta, saveMeta, loadMeta, type Meta } from '../../../../../src/sim/meta';
import { PULL_HEROES, pityAt, LUCKY_ODDS } from '../../../../../src/sim/unlockRules';
import { toCollect, ownedCount, closest, haveOf, pityDue } from '../../../../../src/sim/unlock';
import { stoneOdds, chestOdds } from '../../../../../src/summonOdds';
import { buyChest, shopPrice, SHOP, peekShopChest } from '../../../../../src/sim/chestShop';
import { altarPull, ALTAR_ODDS, ALTAR_PITY, CHEST_BUNDLES, reliquaryOf } from '../../../../../src/sim/keptCollection';
import { KEPT } from '../../../../../src/sim/keptRelics';
import { TOME_DROPS } from '../../../../../src/sim/tomes';
import { CHEST_BOOK_ODDS } from '../../../../../src/sim/books';
import { SHARD_CAP, OVERFLOW_CROWNS } from '../../../../../src/sim/awakenRules';

const N = 1_000_000;
const pc = (x: number) => (100 * x).toFixed(4) + '%';
const fresh = (seed: number): Meta => { const m = newMeta(seed); pickStarter(m, 0); return m; };

// 1. A fixed state, the stream stepped a million times (m.pulls is the stream's step): each draw against the odds sheet's table.
function fixedState(label: string, make: () => Meta) {
  const base = make();
  const o = stoneOdds(base);
  const want = new Map<string, number>();
  for (const x of o.outcomes) want.set(`${x.what}:${x.kind}`, (want.get(`${x.what}:${x.kind}`) ?? 0) + x.chance);
  const got = new Map<string, number>();
  const snap = JSON.stringify(base);
  let lucky = 0;
  for (let i = 0; i < N; i++) {
    const m = JSON.parse(snap) as Meta;
    m.pulls = i;
    const p = pullOnce(m);
    if (p.lucky) lucky++;
    const what = p.lucky ? (p.isNew ? 'whole' : 'rank10') : 'shard';
    const k = `${what}:${p.kind}`;
    got.set(k, (got.get(k) ?? 0) + 1);
  }
  let worst = 0, worstK = '', unlisted = 0;
  for (const [k, n] of got) if (!want.has(k)) unlisted += n;
  for (const [k, w] of want) { const d = Math.abs((got.get(k) ?? 0) / N - w); const sd = Math.sqrt(w * (1 - w) / N); const z = sd ? d / sd : 0; if (z > worst) { worst = z; worstK = k; } }
  const whole = [...got].filter(([k]) => !k.startsWith('shard')).reduce((a, [, n]) => a + n, 0);
  console.log(`${label}: N=${N} outcomes listed ${want.size}; lucky stated ${pc(o.lucky)} measured ${pc(lucky / N)}; lucky-kind outcomes ${pc(whole / N)}; unlisted outcomes ${unlisted}; worst z ${worst.toFixed(2)} at ${worstK} (stated ${pc(want.get(worstK) ?? 0)}, measured ${pc((got.get(worstK) ?? 0) / N)})`);
  const shard = [...want].filter(([k]) => k.startsWith('shard'));
  const ex = shard[0];
  console.log(`   each of ${shard.length} shard heroes stated ${pc(ex[1])}; measured min ${pc(Math.min(...shard.map(([k]) => (got.get(k) ?? 0) / N)))} max ${pc(Math.max(...shard.map(([k]) => (got.get(k) ?? 0) / N)))}`);
}
fixedState('fresh save (3 owned)', () => fresh(11));
fixedState('30 owned', () => { const m = fresh(12); for (const k of PULL_HEROES) if (ownedCount(m) < 30 && !m.unlocked.includes(k)) m.unlocked.push(k); return m; });
fixedState('all pullable owned', () => { const m = fresh(13); for (const k of PULL_HEROES) if (!m.unlocked.includes(k)) m.unlocked.push(k); return m; });
fixedState('pity due', () => { const m = fresh(14); const k = toCollect(m)[4]; (m.unlock ??= {})[k] = 1; m.unlockDry = pityAt(ownedCount(m)); return m; });
fixedState('old save: 5 owned + all content owned', () => startedMeta(15));

// 2. One save pulling a million stones in a row: the pity, the dry streak, what is given at the end.
{
  const m = fresh(21);
  let lucky = 0, pity = 0, maxOver = -1e9, joined = 0, unlock = 0, rank = 0, crowns = 0, nothing = 0, luckyRank = 0, pityWrong = 0, lineBroken = 0, lineSeen = 0;
  let allAt = -1, capAt = -1;
  // (the Rookery's line: "its pleas are sure within N ravens", of the nearest hero)
  let watch: { kind: string; left: number } | null = null;
  for (let i = 0; i < N; i++) {
    const dryBefore = m.unlockDry ?? 0, at = pityAt(ownedCount(m)), due = pityDue(m), near = closest(m);
    if (!watch && near) { watch = { kind: near, left: Math.max(1, at - dryBefore) }; lineSeen++; }
    const c0 = m.crowns;
    const p = pullOnce(m);
    if (p.lucky) { lucky++; if (!p.isNew) luckyRank++; }
    if (p.pity) { pity++; if (!due || p.kind !== near && haveOf(m, near!) === 0 && !m.unlocked.includes(near!)) pityWrong++; }
    if (due && !p.pity && !p.lucky) pityWrong++;
    maxOver = Math.max(maxOver, dryBefore + 1 - at);
    if (p.isNew) joined++;
    unlock += p.unlock ?? 0; rank += p.shards; crowns += m.crowns - c0;
    if (!p.isNew && !p.unlock && !p.shards && m.crowns === c0) nothing++;
    if (watch) {
      if (p.kind === watch.kind && (p.unlock || p.isNew)) watch = null;
      else if (--watch.left <= 0) { lineBroken++; watch = null; }
    }
    if (allAt < 0 && toCollect(m).length === 0) allAt = i + 1;
    if (capAt < 0 && allAt > 0 && m.unlocked.every((k) => (m.shards[k] ?? 0) >= SHARD_CAP)) capAt = i + 1;
  }
  console.log(`one save, ${N} stones in a row: lucky ${pc(lucky / N)} (${lucky}); pity pulls ${pity}; pity mis-steps ${pityWrong}; longest (dry+1 - pityAt) ${maxOver} (0 = the pity came exactly at N, never later); joined ${joined}; unlock shards ${unlock}; rank shards ${rank}; crowns ${crowns}; pulls that gave nothing ${nothing}`);
  console.log(`   every hero owned after ${allAt} stones; every hero at the shard cap (${SHARD_CAP}) after ${capAt} stones; lucky with all owned ${luckyRank}; overflow ${OVERFLOW_CROWNS} crowns a shard`);
  console.log(`   the line "nearest hero's pleas are sure within N ravens": watched ${lineSeen} times, broken ${lineBroken} (${pc(lineBroken / lineSeen)})`);
  // save/load round trip mid pity
  const s = fresh(22); for (let i = 0; i < 40; i++) pullOnce(s);
}
// 2b. the line, on fresh saves' first 60 stones (where players read it)
{
  let seen = 0, broken = 0;
  for (let s = 0; s < 3000; s++) {
    const m = fresh(5000 + s);
    let watch: { kind: string; left: number } | null = null;
    for (let i = 0; i < 60; i++) {
      const near = closest(m);
      if (!watch && near) { watch = { kind: near, left: Math.max(1, pityAt(ownedCount(m)) - (m.unlockDry ?? 0)) }; seen++; }
      const p = pullOnce(m);
      if (watch) { if (p.kind === watch.kind && (p.unlock || p.isNew)) watch = null; else if (--watch.left <= 0) { broken++; watch = null; } }
    }
  }
  console.log(`the line over 3000 fresh saves x 60 stones: watched ${seen}, broken ${broken} (${pc(broken / seen)})`);
}

// 3. The chest shop: a million chests bought with the sim's own function.
for (const c of SHOP) {
  const n = Math.ceil(N / 3);
  const m = startedMeta(31);
  const tally: Record<string, number> = {};
  let badPrice = 0, badStones = 0, badLoot = 0, peekDiff = 0;
  for (let i = 0; i < n; i++) {
    m.crowns = 10_000_000; m.shop = undefined; m.stones = 0; m.tomes = {}; m.books = undefined;
    const price = shopPrice(m, c.kind);
    const peek = i % 1000 === 0 ? JSON.stringify(peekShopChest(m, c.kind).items) : '';
    const crowns0 = m.crowns;
    const relBefore = JSON.stringify(m.reliquary ?? null);
    const loot = buyChest(m, c.kind, 20260101)!;
    if (peek && peek !== JSON.stringify(loot.items)) peekDiff++;
    // (crowns: the price off, plus any overflow of relic shards past rank V)
    const relic = loot.items.find((x) => x.type === 'relic') as { relic?: string; n: number } | undefined;
    const crownItems = loot.items.filter((x) => x.type === 'crowns').reduce((a, x) => a + (x.n ?? 0), 0);
    const paid = crowns0 - m.crowns;
    if (paid > price || (paid !== price - crownItems && JSON.stringify(m.reliquary ?? null) !== relBefore && paid > price)) badPrice++;
    if ((m.stones ?? 0) !== c.stones) badStones++;
    const tomes = m.tomes ?? {};
    const key = (k: string) => (tally[k] = (tally[k] ?? 0) + 1);
    const d = TOME_DROPS[c.kind];
    for (const size of ['small', 'medium', 'large'] as const) {
      const have = tomes[size] ?? 0;
      if (have < d[size].n || have > d[size].n + 1) badLoot++;
      if (have === d[size].n + 1) key(`extra ${size} tome`);
    }
    if (m.books && Object.keys(m.books).length) key('rare book');
    if (relic?.relic) key(`relic ${KEPT[relic.relic as keyof typeof KEPT].rarity}`);
    else key('no relic');
    if (relic && relic.n !== CHEST_BUNDLES[c.kind].n) key(`relic n=${relic.n}`);
  }
  const stated: string[] = [];
  for (const size of ['small', 'medium', 'large'] as const) if (TOME_DROPS[c.kind][size].extra) stated.push(`extra ${size} tome: stated ${pc(TOME_DROPS[c.kind][size].extra)} measured ${pc((tally[`extra ${size} tome`] ?? 0) / n)}`);
  stated.push(`rare book: stated ${pc(CHEST_BOOK_ODDS[c.kind] ?? 0)} measured ${pc((tally['rare book'] ?? 0) / n)}`);
  const odds = CHEST_BUNDLES[c.kind].odds as Record<string, number>; const tot = Object.values(odds).reduce((a, b) => a + b, 0);
  for (const [r, w] of Object.entries(odds)) stated.push(`relic ${r}: table ${pc(w / tot)} measured ${pc((tally[`relic ${r}`] ?? 0) / n)}`);
  console.log(`${c.name}: N=${n}; price over-charged ${badPrice}; stones wrong ${badStones}; tome counts outside the table ${badLoot}; peek != buy ${peekDiff}; no relic bundle ${tally['no relic'] ?? 0}\n   ` + stated.join('\n   '));
}

// 4. The Relic Altar: a million pulls.
{
  const m = startedMeta(41);
  m.stones = N;
  const tally: Record<string, number> = {}; let pity = 0, pityNotLegend = 0, wrongSpot = 0, shards = 0, crowns0 = m.crowns;
  const CH = 10000;
  let done = 0;
  while (done < N) {
    const got = altarPull(m, CH);
    got.forEach((g, j) => {
      const idx = done + j + 1; const r = KEPT[g.id].rarity;
      if (g.pity) { pity++; if (r !== 'legendary') pityNotLegend++; if (idx % ALTAR_PITY) wrongSpot++; }
      else { tally[r] = (tally[r] ?? 0) + 1; if (idx % ALTAR_PITY === 0) wrongSpot++; }
      shards += g.n;
    });
    done += got.length;
  }
  const non = N - pity; const tot = Object.values(ALTAR_ODDS).reduce((a, b) => a + (b ?? 0), 0);
  console.log(`Relic Altar: N=${N}; stones left ${m.stones}; pity pulls ${pity} (every ${ALTAR_PITY}th: misplaced ${wrongSpot}, not Legendary ${pityNotLegend}); shards given ${shards} (2 a pull = ${2 * N}); crowns from overflow ${m.crowns - crowns0}`);
  for (const [r, w] of Object.entries(ALTAR_ODDS)) console.log(`   ${r}: stated ${pc((w ?? 0) / tot)} measured (of the ${non} non-pity pulls) ${pc((tally[r] ?? 0) / non)}`);
}
console.log(JSON.stringify(chestOdds()));
