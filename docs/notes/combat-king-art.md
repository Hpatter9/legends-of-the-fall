# The king's painted sheets and magic disc (COMBAT-KING-ART, KING-DISC)

The owner's COMBAT-KING sheets landed on main (PR #768): 80 paintings in `art-source/king-field/`. That is ten rulers with eight sheets
each:
- an idle in each of the four facings, 8 frames;
- a cast, 6 frames;
- a kneel, 6 frames;
- a revive, 6 frames;
- a party-wide rise, 6 frames.

Each frame is a 224 px cell. This wires them into the field's king ([combat-king.md](combat-king.md)). It also makes the owner's addition:
"I want the kings to float on a blue glowy magic disc. It hovers over the field behind the heroes' starting line, then follows the heroes
as they move to the next spot ... like the ice one is dripping snow as it floats, leaving a trail of frost as it moves. They need to pulse
with magical aura." The disc took the place of the dais.

## The sheets

- **Cut and lined up** (`tools/combat-king/cut-art.py`). Every sheet was checked: 80 strips, the idles 1792 px wide and the rest 1344.
  The paintings put their feet on one line (211 to 212 px down), but they stand their rulers at different sizes: Ember Sovereign's
  south-west idle is 147 px tall where most are 200, Iron Stag's rise 146. They also stand them at different places: Ash Empress's cast
  is 37 px left of the middle. Each sheet is therefore:
  - scaled (Lanczos, never repainted) so its standing height comes to 196 px, measured by an idle's median frame or a moment's first
    frame (the ruler still standing before the pose), within 0.9× to 1.36×;
  - moved so its feet stand at the middle of the frame's foot, with one offset per sheet so it does not jitter;
  - given an alpha that fades out over each frame's last 14 px, so a glow carried past the edge by the scaling (Iron Stag's rise) ends
    softly, not in a square.

  They are written as WebP at a 192 px cell and quality 70, to `src/art/king-field/<ruler>-<sheet>.webp`.
  [beats-iron_stag.webp](../samples/combat-king-art/beats-iron_stag.webp) and [beats-frost_witch.webp](../samples/combat-king-art/beats-frost_witch.webp)
  are every frame of every beat on the ruler's disc, as the field draws them (`tools/combat-king/beats.py`).
- **The beats** (`render/kingField.ts`, rules `kingRigRules.ts`):
  - the idle by the king's facing (towards the middle of the foes);
  - the cast, towards the spell's target, with its streak of light;
  - the kneel, under the loss card (`Game.kneelShot`);
  - the revive: the hand raised and a thread of light running out to the hero, reaching it as it stands, timed to the sim's own
    `REVIVE_MS` (`reviveBeats`);
  - the rise: both arms up and a thread to each hero when the whole party rises.

  The moments are painted facing up and to the right, so turned to the west they are mirrored. The loader takes a strip's cell from its
  height, so the sheets need not be the paintings' 224 px.
- **The rise.** As painted, it is the ruler raising both arms high with light in its hands. That is what the prompt asked for, the
  whole party's rise, and that is where it plays. It is not a getting-up after the kneel. A king getting to its feet as a lost wave is
  tried again would need a sheet of its own.
- **The fallback.** The build serves `src/art/king-field/` only. Before this, `build.mjs` also took the 36 MB of source PNGs in
  `art-source/king-field/` as a fallback and served them all. A sheet that is missing now falls back to the ruler's own sheet.

## The disc

- **Made in Blender** (`tools/blender-fx/king-disc/disc.py`, then `pack.py`).
  - **The same for every ruler:** the same blue disc of light at heart. It is a thin slab of deep blue glass with a ring of runes
    burning on its top, turning an eighth of a turn over a 16-frame loop (the runes repeat eight times round, so the loop is seamless),
    and a soft glow under it.
  - **Each ruler's own:** its rim, its ornaments and what it sheds, every speck on a life that loops with the strip. This is my reading
    of each ruler's sheets:

    | Ruler | Rim and ornaments | Sheds |
    | --- | --- | --- |
    | Frost Witch | rimed ice, icicles hanging | snow, dripping down |
    | Ash Empress | cinder stone with glowing cracks | cinders, rising |
    | Ember Sovereign | blackened gold, flame tongues | cinders |
    | Gilded Necromancer | gold filigree | green wisps |
    | Iron Stag | forged iron, a pair of antlers | gold motes |
    | Moon Oracle | silver, a standing crescent | lilac motes |
    | Starlit Empress | night blue and silver | stars that twinkle |
    | Rose Duchess | rose gold, buds and leaves | petals, falling |
    | Storm Corsair | brass, crackling sparks | sea spray |
    | Sun Viper | sun-gold scales, rays | gold motes |

  - **The trail:** each ruler also has a trail sheet, one shed speck's life as it is left behind on the march.
  - **The files:** `src/art/fx/king-disc/<ruler>.webp` (144 px cells) and `trails.webp`. The build copies them to `ui/king-disc/` and
    lists them for the service worker.
- **Its colour.** The owner: "a disc's glow can be a colour that matches the king's style". The director's calls: tint the glow where it
  reads, and keep blue where blue already is the ruler.
  - **Blue:** Frost Witch, Moon Oracle, Starlit Empress and Storm Corsair.
  - **Tinted:** Ember Sovereign ember orange, Ash Empress a deep smouldering red, Sun Viper sun gold, Gilded Necromancer a sickly green,
    Iron Stag steel grey with a forge-orange glow under it, Rose Duchess a deep saturated rose (not the washed pastel of the look round's
    tinted try, [look-blue-or-tint.webp](../samples/combat-king-art/look-blue-or-tint.webp)).
  - **One family:** the rune ring burns near white on every one.
  - **In the data:** `disc.py`'s `core` and `glow` set each disc's glass and the glow under it; `discs.json`'s `aura` gives the field's
    breathing pool of light the same colour.
- **On the field** (`render/kingField.ts`, rules `kingDiscRules.ts`):
  - **Hover:** it hovers 16 world px over the ground at the dais's old spot, with a slow 3 px bob and a soft shadow on the ground that
    shrinks and fades as it rises. The king's feet stand on its top face.
  - **Aura:** it breathes on a 2.2 s beat, brighter as the king casts, and during a revive or the party's rise (`auraAt`).
  - **The march:** the king is shown through the march now (`kingShown`). Its disc glides after the party with an eased glide, no
    faster than 260 px a second (`glide`), to a point 64 px behind the marching party's rear hero (`ChainView.partyFeet`,
    `followSpot`), so it stands in front of no hero.
  - **The hand-over:** at the next deploy's hand-over it picks up from where it was on the screen and drifts to its new spot behind the
    new line.
  - **The trail:** as it moves it sheds a speck every 45 ms, each living about 1.1 s, at most 26 at once (`sheds`).
  - **Reduced motion:** the disc is still, with a steady glow, no bob and no trail.
  - **Looks only:** the sim never sees it.
- **Light on the frame:**
  - the disc is one sprite whose picture changes with its loop's frame;
  - the shadow and the aura are drawn once and only moved, sized and faded;
  - the trail's specks are a few sprites from one sheet.

## Livelier kings (LIVELY)

The owner: "We should add more frames to the kings so they seem more alive and not so stiff, with clear animations and idle." The painted
sheets are timed, not ticked at one even pace (`kingRigRules.ts` `frameAt`).

- **The idle** is one breath of 2.3 s, whatever its frames, lingering at the top and the foot of the breath.
- **The cast** quickens through its wind-up, holds the release frame (the one painted on the release) for a beat at the moment the spell
  goes, then eases back.
- **The kneel** eases into its last pose and holds it. It is now played from its own start: before, it was timed from the page's clock and
  so jumped straight to its last frame.
- **The revive and the party's rise** ease up into the raised pose and hold it. A fuller revive loops its last four frames while the hero
  is raised.
- **Carried and swaying.** The body rides the disc's bob. It also sways a little on it, a slow lean about the feet and a drift across
  (`swayAt`). The breath, the bob and the sway run on periods that never meet (2.3 s, 2.6 s, 3.1 s), so the king never ticks in step.
- **Reduced motion** holds one frame and no sway.
- [lively-iron_stag.webp](../samples/combat-king-art/lively-iron_stag.webp) and [lively-frost_witch.webp](../samples/combat-king-art/lively-frost_witch.webp)
  sample an idle and a cast at even steps of time, before (one even pace, the body still) and after (`tools/combat-king/lively.py`).

**Fuller sheets.** The prompts are `combat-king-art-prompts.md`, "Fuller sheets", one row in `art-needed.md`:
- an idle of 16 frames front and back (a breath, a weight shift with the cloak, a glance, a small gesture);
- a cast of 12;
- a kneel of 10;
- a revive of 12;
- a rise of 10.

They drop in by name. The game reads a strip's frame count from its width. With fuller idles it draws the back view (north-east) for
both back facings and the front (south-east) for both front ones, mirrored (`sheetFrame`'s `flip`), so two idles a ruler are painted, not
four. About 2.1 MB more for all ten rulers, 0.6 MB for the three starting ones (Iron Stag, Ash Empress, Sun Viper), which go first.

## Size

- The 80 sheets are 5.96 MB and the discs and trails 0.53 MB.
- The build is **354 MB against main's 382 MB**: 28 MB smaller, because main served the 36 MB of source PNGs.

## Frame cost

`node tools/combat-king/cost.mjs [--cpu 4]` measures three stretches at 393x852 (device pixel ratio 2.75): a few seconds of the deploy,
of a fight, and of the march. It runs once with the king on and once switched off; `ROOT=` measures another build. This container draws
WebGL in software, so its frame times are far slower than a phone's and only the comparison means anything. At 4× CPU every run sits at
about 4 frames a second, too slow to compare.

Unthrottled (`--cpu 1`), frame time (95th percentile):

| | deploy | fight | march |
| --- | --- | --- | --- |
| This branch | 194 ms (267) | 207 ms (267) | 62 ms (100) |
| Main, its stand-in king on a dais | 185 ms (233) | 191 ms (267) | 66 ms (83) |
| King switched off | 172 ms | 185 ms | 55 ms |

On main the king is hidden through the march.

That is about 5 to 8% more than main in this software renderer, mostly the two large sprites drawn with see-through edges. On a
phone's graphics card that is a few draws a frame. It sheds at most 26 trail specks, and showed 12 to 19 live in the march. The
long-task counts are the same with the king on or off.

## Checks

- `npm run typecheck` and `npm run web`.
- `npm test -- king-disc king-first-8 combat-king store-credits`. `test/king-disc.test.ts` covers:
  - the hover and bob, and reduced motion;
  - the aura's beat and its brightening;
  - the glide's speed and arrival;
  - when the trail is shed;
  - the king shown through the march;
  - every ruler's disc, trail and eight cut sheets present.

  `test/combat-king.test.ts` covers the livelier timing (LIVELY):
  - the idle lingering at the breath's turn;
  - the cast holding its release, at 6 frames and at 12;
  - the kneel easing into its last pose and holding it;
  - a fuller revive looping its last four;
  - the fuller idle mirrored for its twin view;
  - the sway, and reduced motion.

  `test/king-first-8.test.ts` now expects the king through the march (the owner's ask).
- `node tools/combat-king/disc.mjs` runs at 393x852, 360x780 and 412x915 for Frost Witch, Ember Sovereign and Rose Duchess. Its
  photographs:
  - the deploy (`hover-*`, `hover-close-*`);
  - a strip of the march round the disc, showing the trail (`march-*`);
  - the next deploy (`arrive-*`).

  It checks:
  - the king's painted sheet stands on its disc;
  - the king and disc cover no hero;
  - they are clear of the spell fan, the Horn and Advance;
  - the disc is shown in the march and glides with the party;
  - it settles behind the new line;
  - there are no page errors.
- `node tools/combat-king/king.mjs` (RULERS=iron_stag,frost_witch) runs at the three sizes and plays each beat on the real field. It
  checks:
  - the painted sheet is on its disc on two lands;
  - the king faces the foes on either side;
  - a spell cast plays the cast;
  - a hero raised plays the revive, with its thread (the sim's own revive);
  - the whole party raised plays the rise;
  - the lost party plays the kneel under the card.

  Its photographs are `king-<ruler>-<beat>-<size>` (made as PNG, kept as WebP).
- The photographs are in [docs/samples/combat-king-art/](../samples/combat-king-art/).
