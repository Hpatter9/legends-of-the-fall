# Floating runes (RUNE-FLOAT)

The owner's ask: no rune bench. A rune the party holds floats over the bench bar so it is plain that it is there: a turning, glowing
rune with ghost flames in its kind's colour, one glyph a level. Runes merge by dragging one onto another, and are set by dragging one
onto a hero on the field. A worn rune circles its hero, with the hero's feet lit in its colour. Two follow-ups came from the owner
while this was being built: there are six kinds now, not eight, about half as many runes drop, and the bag holds six. Each drop also
has a show: the rune pops out of the fallen foe, floats away, and comes back up from the bottom of the screen at the next deploy.

The rules of runes are `src/sim/runes.ts`. Merging, sockets, signatures and Auto are as [fewer-runes.md](fewer-runes.md) left them,
apart from the kinds and the counts below. The rune bench ([rune-bench.md](rune-bench.md)) and its pull bar are gone.

## Over the bar

- **The band** (`src/runeFloat.ts`, rules in `src/runeFloatRules.ts`, CSS in `src/runeFloat.css`). This is a row just above the hero
  cards, in a rune run's deploy only, never on an auto-replay or in a fight. Each rune in the bag floats there as a cluster of stones,
  one stone per level: level I is a single stone, and level V is five stones turning together on a small ring, the back ones dimmer.
  So a glance tells the level. A soft pool of the kind's colour sits under each rune. At the row's right end are **Auto merge**, as a
  medallion with its count on a badge, and the **Satchel**, which holds the relics, the remedies and every hero's runes (it used to sit
  on the rune bench's head).
- **Room.** The bag holds six (`BAG_MAX`, it was eight). Each rune has its own square slot of 44 px (`bandSlots`), the tap floor, with
  a 3 px gap between slots. The slot is the rune's touch target, and its stones stay inside it at every level and turn (`clusterStones`:
  a level V cluster is no wider than a level I's room). Where a row cannot hold them all, the rest go on in a second row rather than
  overlap: a full bag of six at 360 and 393 wide, beside the two medallions. At 412 they fit in one row. Only the runes take a finger:
  the band's empty room lets taps through, and nothing in it lies over a hero card or its Merge pill (the shots tool checks a tap on each).
- **Merging.** Drag a rune onto another of its kind and level (RUNE-SAME-KIND, `docs/notes/rune-same-kind.md`: only twins merge). It is
  lifted over the finger as a hero is (`HOLD_LIFT`), snaps to a match within reach with a "Merge → Ember II" preview (THUMB-HUD's
  `snapTarget`), and its matches glow. Let go and the two merge with the evolve flash. Two runes that cannot merge are refused: the rune shakes, floats home and a note says why.
  **Auto merge** now merges the rune twins too, free, as the bench's Merge all was. Its count adds them to the heroes' pairs.
- **Setting.** Drag a rune onto a hero on the field. The heroes who can take it glow, the one under the finger gold (or red, with the
  reason, when it cannot). Let go over the field away from a hero and the rune floats back.
- **A rune's card.** Rest a finger on a rune, or tap it, and its card opens (ornate menu): what it gives, its signature, how it merges.
- **Rune Auto** (still earned at 6 stars, `featureUnlocks.ts`): once open, the deploy bar's **Auto** also sets the runes, the best for
  each hero it places. Its unlock card says so and points at Auto.

## On a hero

- **The orbit** (`src/render/runeOrbit.ts`). Each worn rune is its level's stones in a short train on a flat ring round the hero, at its
  waist, turning once in six seconds (`orbitStones`). The runes are spread round the ring. Stones behind the hero are drawn behind its
  body and stones in front over it. The hero's feet are lit in the ghost flame of its strongest rune (`feetColour`). The stones are
  made when a hero's runes change and only moved after that. That is at most 3 runes × 5 stones a hero, all from one atlas, so a frame
  allocates nothing. Reduced motion holds the stones still, face on, with a steady glow.
- **Taking one off, or moving it.** Press a stone circling a hero (`RuneOrbit.hit`), then:
  - drag it back over the bar and it comes off into the bag;
  - drag it onto another hero and it moves there;
  - drag it onto a rune of its level over the bar and they merge;
  - tap it to open that hero's three sockets (each with a tap to take it off), as before.
- **The hero's card lists its runes.** The info card (a finger resting on the hero) has a line for each rune it wears ("Ember rune
  II (this run): +28% attack, kindling"), and the Satchel lists every hero's runes. The old strip of sockets over the bench cards is
  gone: it lay over their Merge pills.

## The drop's show

When a wave's settle puts a rune in the bag (`droppedRunes`), the rune pops out of the body of the foe whose fall gave it. That is the
boss on a boss wave, or else the wave's last foe to fall (`Game.noteFoesDown`). The rune swells out, hangs there for a second glowing in
its colour with a gentle bob, then floats up and fades (`popAt`, about 2.1 s in all). At the next deploy it rises from the bottom of
the screen to its place over the bar and lands with a burst of its colour (`arrivePoint`). With reduced motion it is a short fade in
and out at each end, and nothing moves. It is looks only, on its own clock, and never waited on: the wave's end goes on under it (the
FREEZE-FIX rule). It also takes itself away by a timer if the page's frames stop.

## Six kinds (Warding and the Keystone retired)

The owner asked for six kinds: Ember, Bulwark, Arcana, Wellspring, Hawk and Gale.

- **Warding is folded into Bulwark.** Bulwark I is now +3 defence, +12% hp and **+8% resist**; it was +3 defence and +14% hp. Warding I
  was +15% resist on its own. A Bulwark now carries a little over half of Warding's resist and gives up 2% hp for it. Warding's
  signature (mirror: a blow turned back) and its level V flourish (an ailment shrugged off) are dropped. Bulwark keeps brace and its
  level V ward. Auto's role weights give Bulwark a little more of Warding's old place (`RUNE_ROLE`).
- **The Keystone is retired.** It was only a merge helper: a Keystone dropped on any rune lifted that rune a level, and it was never
  worn. Runes now roll one of the six kinds from the same side stream (`rollRune`), and the first wave's rune no longer needs carving
  again (`openerKind` is gone).
- **Old saves** (`readRunes`, `RETIRED_KINDS`): a saved Warding becomes a Bulwark at its own level, a worn one staying worn. A saved
  Keystone becomes an Ember at its own level, in the bag. `test/runes.test.ts` loads such a run and plays on.

## Fewer drops

- A won wave gives a rune on the first wave, every **eighth** wave and the last (`RUNE_EVERY` 4 → 8). An army of fifteen gives its wave
  runes on waves 1, 8 and 15 (it was 1, 4, 8, 12 and 15). Bosses still give their own rune.
- The Calamity keeps a fight's find as a rune one time in three, as before (`FIND_KEEP.share`). One in six was tried, but the bot's
  full Calamity clears went from 3 seeds in 200 to none in 200 (3 in 400 from seeds 201 to 600). The director kept a third, and with
  it the test that a full clear exists.
- The bag holds **six** (it was eight). A full bag merges a new rune with a twin, else the lowest is broken for gold, as before.

**Runes a run** (`node tools/fewer-runes/count.mjs --runs 30`, 0.672.0 against this branch, the same seeds):

| Run (30 a row) | runes before | runes now | share | worn power a fight before / now | cleared before / now |
| --- | --- | --- | --- | --- | --- |
| Orc Warband, Lv 12 | 7.20 | 5.20 | 72% | 13.8 / 9.8 | 100% / 100% |
| Undead Legion, Lv 18 | 5.60 | 3.83 | 68% | 13.2 / 9.6 | 30% / 40% |
| The Wildwood, Lv 28 | 5.70 | 4.43 | 78% | 15.5 / 12.8 | 50% / 53% |
| The daily | 4.13 | 3.07 | 74% | 9.3 / 7.8 | 37% / 33% |
| A quest battle | 1.37 | 1.43 | (same: one or two waves) | 2.4 / 2.4 | 33% / 37% |
| The Calamity (its finds kept one time in three, as before) | 3.00 | 2.90 | 97% | (not tallied) | (maps 1.07 / 1.07) |

That is about 70% of the runes, not half. The wave runes are about halved (an army's 5.0 to 3.0), but every boss still gives its own
rune (2 of an Orc Warband's 7). The director's call: about 70% is right. The owner asked for fewer, and a boss's own rune is a reward
that is felt, so it stays. (With its finds at one in six, the Calamity had 2.03 runes a run.)

**Clear rates**, 0.672.0 against this branch, the same seeds:

- **The realistic climb** (`CLIMB_ARMIES=4 npm run balance -- --no-tables --climb --saves 120`): mean tries.

  | army | before | now |
  | --- | --- | --- |
  | Orc Warband | 1.6 | 1.7 |
  | Undead Legion | 9.3 | 9.3 |
  | Beast Packs | 6.0 | 5.9 |
  | The Wildwood | 3.3 | 3.3 |

  Cleared: 100 / 97.5 / 96.7 / 96.7% before and 100 / 98.3 / 97.5 / 97.5% now.
- **The daily** (`npm run daily-rate -- --days 120`): with the run's lives, 92% before and 89% now. With no lives (the first lost wave
  ends it), 37% before and 33% now. `test/daily.test.ts` holds the greedy bot's clear rate on 56 dates with the lives. It was at least
  90%, and is now at least **85%**: those dates clear 88% (49 of 56). The requirement changed with the owner's ask for fewer runes, by
  the director's call; the test was not loosened just to pass, and its comment says so.

The runes worn in a fight are about a quarter weaker (fewer runes to merge up), and the clear rates barely move.

## Art

The rune is rendered in Blender (`tools/blender-fx/runes/runes.py`, then `pack.py`). It is a slate rune stone stood on its edge,
turning once about its upright axis in 16 frames (a seamless loop). Its kind's glyph burns on both faces, ghost flames climb behind it
(a looping climb: two noises a whole rise apart, cross-faded), a fainter sheet of flame sits in front, and a soft halo of its colour
sits behind. The strips are packed one row a kind into `src/art/fx/rune/atlas.webp` (72 px cells, 135 KB), bundled into the game, so
nothing new needs adding to the service worker. It reads well at 20 to 38 px, so no ChatGPT prompts were needed.
[rotation.png](../samples/rune-float/rotation.png) is the frame strip of every kind.

| Kind | Ghost flame | Glyph |
| --- | --- | --- |
| Ember | red-orange `#ff5420` | a kenaz with a spark |
| Hawk | gold `#ffb814` | a fletched arrow |
| Gale | lime green `#73ff33` | two gusts |
| Bulwark | spectral teal `#29ebc7` | a shield |
| Wellspring | sky blue `#3899ff` | a drop |
| Arcana | violet `#8c47ff` | a star of three strokes |

## Retired with the bench

- **Code:** `src/runeBench.ts`, `src/benchSlide.ts`, `src/benchSideRules.ts`, `src/runeBench.css`, `src/runeBenchArt.css`, and the
  bench's section 12 of `paintedButtons.css`.
- **Tools:** `tools/rune-bench/` and `tools/fewer-runes/shots.mjs`.
- **Tests:** `test/rune-bench.test.ts`. Its unlock tests moved to `test/rune-float.test.ts`; the pull bar's tests went with the bar.
- **Art:** the bench's paintings, except Rune Auto's medallion, which its unlock card still shows (CREDITS.md says so).
- **The page's other links to it:**
  - the first-rune tip and its pointer (`tips.ts`, `systemTips.ts`);
  - Rune Auto's unlock card (`tutorialRules.ts`);
  - the Satchel's way in from `tools/gear-build/rune-shots.mjs` and `tools/ui-consistency/shots.mjs`;
  - `tools/rune-wave-one/shots.mjs`, which now counts the rune over the bar;
  - `tools/horn-corner/shots.mjs`'s list of parts.

## Checks

- `npm run typecheck` and `npm run web`.
- `npm test -- rune-float runes run-gear unit-info`. `test/rune-float.test.ts` covers:
  - the six colours, far apart;
  - one stone a level;
  - the cluster's and the orbit's turn, and reduced motion;
  - a bag of six fitting the band at 360;
  - arrivals;
  - the orbit and the feet's colour;
  - the hero card's rune lines;
  - every drop (merge, refuse, set, take off, float home) and its preview;
  - Auto merge's count;
  - the drop show's beats;
  - Rune Auto's unlock.

  `test/runes.test.ts` covers the six kinds, the old saves' Warding and Keystone, the eighth-wave rule and the bag of six.
- The recorded fights: the daily's, the tower's and the Calamity's hashes are re-recorded in `test/fixtures/spells-identity.json` and
  `ailment-logs.json`, as FEWER-RUNES did. Theirs are the heroes that wear runes; every other scenario keeps its hash.
- `node tools/rune-float/shots.mjs` (after `npm run web`) runs at 393x852, 360x780 and 412x915 and checks each step did what it should,
  that nothing over the bar covers the hero cards or their Merge pills, that the band's empty room lets a tap through, that there is no
  sideways scroll and that there are no page errors. The steps:
  - six runes of every level over the bar, each in its own 44 px slot with a clear gap, its stones inside it;
  - an Ember I dragged onto the bag's other Ember I (the snap and its preview), then merged (the shots dragged it onto a Hawk I until
    RUNE-SAME-KIND made only twins merge; the bag now holds two Ember Is, and the Hawk is the archer's);
  - a Gale IV dragged onto the samurai, then worn;
  - the heroes' orbits;
  - a worn rune dragged off back over the bar;
  - a rune let go over empty ground, floating home;
  - the drop's show and the rise from the bottom.

  Pictures are in [docs/samples/rune-float/](../samples/rune-float/).
