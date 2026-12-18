# VAELKHAR-CHAIN: Vaelkhar's chain, back as the capstone

The owner: "We also need to add quests in for vaelkhar if they're gone." Vaelkhar's chain (`docs/notes/eidolon-chain-6.md` in git history, at
`cf08b172^`) opened once the old Calamity had been cleared, and CALAMITY-GONE took it out with the Calamity (`calamity-gone.md`). Since
then only the Long Road's twentieth waystone could bind him. The chain is back as the sixth and last, the capstone of the five before it.

## What opens it, and who gives it

- **It opens once the other five are bound** (Askel, Nivra, Aurelan, Voltara, Gorm): a new quest need, `{ kind: 'bound', eidolons }`
  (`questData.ts`, `needMet` in `quests.ts`), the chain's `opens`. The chains still go one at a time, so in play Gorm's binding is what
  opens it, and the need holds it shut against any other way round.
- **The giver is the Summoner**, "Before the sixth alcove". The old giver, the voice in the rift, was the Calamity's own voice and its
  painted face went with it. Now, with five pacts on the altar, the sixth alcove of the Pact Gallery (empty since the pacts broke) cracks
  with violet light, the five Eidolons all face east, and the Summoner names the guest who left his things in the keep. The prologue's
  shots use only the Summoner and the party's first two heroes, so it needs no new art.
- Every word that named the Calamity, the rift, its guardians or its "last door" is rewritten: the pieces' lines, the parts' words, the
  trial's place ("The Black Summit, a day's ride east of the keep") and its challenge and answer ("We bound five of your old friends to
  find you"), and the binding's pieces line (now five pieces). The plaque reads "The sixth alcove has cracked".

## The parts

Four of the old five parts counted Calamity guardians, Calamity fights and Calamity clears, so they are new goals. The second (The Guest
Wing) is the old battle. The parts are set on the Yokai Night Parade, the army after Gorm's Infernal Host.

| Part | Title | Goal | Piece |
| --- | --- | --- | --- |
| `vaelkhar1` | The Parade's Lantern | Beat a Night Parade boss (Nine-Tailed Fox or Oni King) with no hero falling | The Black Scale |
| `vaelkhar2` | The Guest Wing | Win the quest battle The Guest Wing (`guestWing`; Kwame or Minh, any starter stands in) | The Unanswered Letter |
| `vaelkhar3` | A King's Ransom | Deal 200,000 damage across Hard army fights, casting no king's spell in them | The Crown-Tine |
| `vaelkhar4` | The Parade, Properly | Clear the Yokai Night Parade whole with the party never all falling | The Violet Seal |
| `vaelkhar5` | Paid in Kind | Beat 3 army bosses on Hard with no hero falling and no ultimate fired | The Open Ledger |
| trial | The Trial | Win the trial against Vaelkhar on the Black Summit (`vaelkharTrial`) | (the binding) |

A bronze chest a part, a gold chest at the binding, and the chain's campaign crowns and stones at five stars as Voltara's and Gorm's
(`CHAIN_STARS.vaelkhar` in `questPay.ts`). His trial, Voidfire, The Void Collapses, the Court of Night, Doom Scales and his second form are
the old ones, unchanged but for the arena's strength (below).

Restored with the chain: the trial (`eidolonTrials.ts`), the Guest Wing (`chainBattleData.ts`), his boss quote and title (`bossWords.ts`),
his codex lore (`codexLore.ts`), where his breath leaves his mouth (`render/emitRules.ts`), and his painted figure in the trial's films
(`render/paintedRules.ts`). The Eidolons tab's line says six old guardians now.

## Fair at that point: what I measured

Where a player stands as Gorm is bound: Gorm's chain asks for the Infernal Host on Hard. `npm run balance -- --no-tables --deep --tiers-at
1 --levels 55,60,65,70,75 --attempts 8 --talents --only infernal,yokai` (the recruits' party, a maxed castle, gear and talents; mean tries
to clear, and the share that cleared in 25):

| Hard | Lv 55 | Lv 60 | Lv 65 | Lv 70 | Lv 75 |
| --- | --- | --- | --- | --- | --- |
| Infernal Host | 3.3 (100%) | 3.3 (100%) | 1.5 (100%) | 1.8 (100%) | 2.1 (100%) |
| Yokai Night Parade | 25 (0%) | 25 (0%) | 25 (0%) | 15.8 (62.5%) | 16.8 (62.5%) |

So a player binds Gorm at about level 55 to 65, and the Night Parade on Hard is a wall there. Its Normal, at `--tiers-at 0`: 25 tries (0%)
at 58, 19.1 (37.5%) at 62, 12.8 (75%) at 65, 17.6 (62.5%) at 70: the army the player meets next anyway, and hard on Normal by design (its
`start` is tuned to about 11 tries at 65). So the Night Parade parts are on Normal (the first draft had them on Hard), and the Hard
riders are kept for parts 3 and 5, which any army's Hard counts for.

Part 3's ransom: `node tools/vaelkhar-chain/ransom.mjs 4 60,65 ogres,infernal,yokai` (the same party on Hard, casting no spell) deals about
40,000 a won wave on the Ogre Clans and 18,000 on the Host or the Night Parade, at level 60 and 65 alike: 200,000 is 5 to 11 won Hard
waves, about one Hard run.

The two fights, with the rating tool (`npm run quest-rate -- <tries> <lift> --only=<id> [--ease=<x>]`: the cast and starter heroes at the
`like` army's level). A higher `ease` is a harder fight. Gorm's, as the measure: the Buried Foundation 29% (7/24) and his trial 29%
(7/24) at the Host's level, 58. Vaelkhar's are set by the Night Parade (`like` yokai, waves 11 and 13; they were set by the Golem Forge
for a Calamity that had no level), and their `ease` searched to the same share at its level, 65:

| fight | ease | lvl 60 | lvl 65 | lvl 70 |
| --- | --- | --- | --- | --- |
| The Guest Wing | 0.3 | | 4% (1/24) | |
| | 0.25 | | 17% (4/24) | |
| | 0.2 | | 38% (9/24) | |
| | **0.22** | 25% (6/24) | **30% (12/40)** | 42% (10/24) |
| Vaelkhar's trial | 0.4 / 0.5 | | 0% / 0% | |
| | 0.25 | | 0% (0/24) | |
| | 0.2 | | 25% (6/24) | |
| | **0.195** | 29% (7/24) | **30% (12/40)** | 33% (8/24) |

So each is about as hard at the Night Parade's level as Gorm's are at the Host's: the hardest of the six by level, as the capstone.

## Saves

- **A save that bound Vaelkhar keeps him** and is never offered the chain: `chainDone` reads him bound however he was bound (the old
  chain, or the Long Road's twentieth waystone). The waystone gives nothing again to a save whose chain bound him (`holdsPrize`).
- **A save that bound him on the road before Gorm**: his chain is done, so nothing is offered after Gorm's binding; he is in the Pact
  Gallery's sixth alcove.
- **A save from before 0.758 with his chain under way** reads it back where it was (`readChainState` knows the chain again), its pieces
  kept; the parts' ids and order are the old ones, so the part it was on is the same part, with its new goal.
- **VAELKHAR-HEART stays as it is**: the binding takes nothing and notes nothing of the Heart (the old binding took it back when held;
  that was removed with the Calamity and is not restored). A save that returned it keeps the tenth on his strike (`heartGift`).
- **No new save field**: the need is data; the chain's state uses the chains' own (`Meta.quests.chains`, `pieces`).

## The ids, for the films

A builder will film his three films in Blender (in the style of `tools/eidolon-film/` on `claude/eidolon-film`). The ids are the old
ones and stay: the chain `vaelkhar`; the prologue `eid-vaelkhar-prologue` ("The Guest's Things"); the parts `vaelkhar1` to `vaelkhar5`;
the Guest Wing `guestWing` (its stories `qb-guestWing` and `qb-guestWingAfter`); the trial `vaelkharTrial` (boss `vaelkharKing`); the
binding's beats `VAELKHAR_BINDING` (the binding of chain `vaelkhar`).

**The most dramatic part for the part film is The Guest Wing (`vaelkhar2`)**: the only part with a story of its own, a corridor of shut
doors with one straight line in the dust, the Chamberlain's shouted "THE GUEST HAS NOT CHECKED OUT", and the last door opening on the
violet-sealed letter. (The trial on the Black Summit, the sun put out and the wings unfolding, is the grandest fight of the chain, if a
film is wanted for it too.)

## Checked

- `test/vaelkhar-chain.test.ts` (9): the data (the old ids, no Calamity or rift in any word); opened by the five bound and nothing less;
  the Guest Wing's cast; every part in order with its riders, a bronze chest and its piece; the trial (his kit, set by the Night Parade)
  gating the binding; the binding (bound and chosen, a gold chest, the horn and the Heart untouched); the cards; the old saves (bound by
  the old chain or the road, mid-chain from before 0.758, the Heart's gift); once bound, the Pact Gallery's sixth alcove, the War Horn's
  fan and his strike's might, with the Heart's gift on it.
- Updated to the restored chain: `eidolon-chains.test.ts` (six chains; Vaelkhar's offered once the five are bound),
  `eidolon-chain-4` and `-5` (thirty pieces), `cine-painted.test.ts` (333 films a player can meet, ten set in a painted place), `quest-pay.test.ts` (his five stars).
- After the release run: `first-hour.test.ts` and `calamity-gone.test.ts` (which said his chain was gone; now that it is back, opened by
  the five bound and kept by a save part way through it), his second form's scene and lore back in `docs/lines/new-lines.json`, and his
  breath's anchor back in `tools/emit-points/anchors.json`.
- `npm run typecheck`; the full `npm test` (3768 pass); `npm run web`.
- `node tools/vaelkhar-chain/shots.mjs`: the opening card from the Summoner's plaque, the Guest Wing's card before its deploy and the
  binding's card from the Pact Gallery ("6 of 6 Eidolons bound") at 393x852, no film on the page and no page errors:
  `docs/samples/vaelkhar-chain/{prologue,part,binding}-393.png`.

## Left open

- The pieces still borrow gear icons (`relicShard`, `scholarScroll`, `moonPendant`), as they did before the chain was removed.
- Whether the binding should take the Heart back again (VAELKHAR-HEART's old beat) is the owner's call; the task kept the gift as it is.
