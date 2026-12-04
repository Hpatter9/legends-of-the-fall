# AUTO-PLAY-CASTS: an auto-replay casts the king's spells and the heroes' ultimates

The owner: "in auto play, ultimates and spells are automatic."

KING-FIRST 6 ([king-first-6.md](king-first-6.md)) made the king's spells hand-cast only, and an auto-replay ("Auto-fight ×N",
[auto-play.md](auto-play.md)) cast no spell and no Decree. Now, while the game plays the waves for the player, it casts them itself.

## What changed

- **An auto-replay casts on its own.** This covers every kind: an army's (Auto-fight ×N), a quest battle's and the daily's, all of
  which run through `Game.auto`. While one runs, `setAutoOn` hands the fight to the existing chooser (`autoCast.ts`):
  - `autoSpells`: the king's cast list, `kingCastList(meta, ruler)`, the same spells the fan shows;
  - `autoReact = GOOD_REACT` (1.5 s): a spell is cast only once the chooser has wanted it that long;
  - `autoCasts = GOOD_CASTS` (4): no more than four casts a wave.

  That is the pace of KING-FIRST 6's good hand-casting player, the one the tools' bot plays as. The two numbers now live in
  `sim/autoCast.ts`, and `tools/autoplay.ts` re-exports them, so the bot and the auto-replay cannot drift apart.
- **The Decree.** It is armed in every fight but a duel, as before, and `autoCast` casts it by its own rule (`autoDecree`) before any
  spell once it is full.
- **Ultimates.** Every hero's ultimate already fired on its own under an auto-replay, whatever the player's Auto switch
  (`ultAutoOn`: `!!this.auto || ...`); that is unchanged.
- **Hand play is unchanged.** In a fight the player plays (army, quest, daily, Calamity, Trial; and the Last Stand, `standView.ts`) the
  spells and the Decree are cast by hand alone. `setAutoOn` clears `autoSpells`, `autoReact` and `autoCasts` whenever no auto-replay
  runs. ULT Auto in hand play is untouched.
- **Each frame.** `setAutoOn` runs every frame. The cast list is set once a fight (`??=`), so the chooser's own state (its reaction
  timer, its casts this wave) is never reset mid-fight. Each wave is a new `Battle`, so the count starts again at four.

No player-facing text said an auto-replay casts nothing, so no words changed. The ULT Auto card's "It never casts your king's spells"
is about the switch in hand play, which is still true.

## The king's XP (kept as it was; the director's call)

An auto-replayed wave pays the king a third of a hand-fought wave (`AUTO_SHARE` in `sim/king.ts`). It also pays no cast XP, which a
hand-fought wave earns at 1 a cast, four at most (`CAST_XP`, `CASTS_PAID`). The comment beside `AUTO_SHARE` gives the reason as "no
spells are cast in one", which is no longer true.

**Decided (the director agreed): the third stays and cast XP stays for hand play only; only that comment's reason changed.**

- An auto-replay costs the player no attention, and its casts are the game's, not the player's. Paying cast XP for them would reward
  the choice the KING-FIRST design kept for the hand: casting well is how a player levels the king.
- Auto-play is already held to ten tickets a day. Wave pay unchanged keeps the king's level pace measured in `king-first-2` as it is.

The alternative is to pay the cast XP in an auto-replay too, up to +4 a wave. At Normal that more than doubles an auto wave's pay
(1.3 to 5.3 against a hand wave's 8), which would make Auto the better way to level the king. Nothing in `waveXp` changed but the comment.

## Checks

- **`test/auto-play-casts.test.ts`:**
  - the pace is the good player's, and the bot's is the same;
  - a fight set as an auto-replay sets it casts nothing for its 1.5 s reaction, then casts four spells and no more, and casts its
    Decree once full;
  - a fight the player plays casts no spell and no Decree on its own;
  - the page hands the spells over only under an auto-replay, every ultimate fires on its own there, and the Decree is armed.
- **`test/king-first-6.test.ts`:** its "the page never hands the spells to Auto" check is rewritten for the owner's changed rule.
  - The Last Stand never sets them.
  - The page sets them in one place only, guarded by `this.auto`, and clears them out of an auto-replay.
  - No SPELL switch and nothing beside the fan.
- **`test/auto-cast.test.ts`:** its comment now says who sets `autoSpells`; the test itself (no spells handed over, nothing cast) holds as it was.
- **Test runs:** `npm test -- auto-play-casts king-first auto-cast auto-play ult-bar balance`: 99 pass, 0 fail. `npm run typecheck` and
  `npm run web` pass.
- **The clip:** `node tools/auto-play-casts/clip.mjs` writes `docs/samples/auto-play-casts/auto-wave-393.mp4`, 393x852, 21.7 s.
  - The setup: the mid-game save's heroes at level 45, the Orc Warband cleared, Auto-fight ×1 begun on its last wave (the Orc Warlord).
  - The wave cast Shield Bash, Shield, Shield Bash and Rally, the four a wave, and fired four ultimates, with nothing tapped.
  - The Decree did not fill in that 20 s wave. The sim test shows it cast on its own once it does.
  - The tool fails if no spell or no ultimate is cast, or the page throws.
