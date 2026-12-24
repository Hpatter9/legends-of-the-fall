# The kings' casts (KING-CASTS)

(BATTLE-FX, `docs/notes/battle-fx.md`: the pieces that fly and land are painted now (the sigils are as they were), and a spell whose own strike shows on the board sends no piece after it.)

The owner likes the kings on their discs. The one change they asked for: the spells the kings cast "all look the same, a laser streak
from the king to the target". They want them varied, so no two kings feel alike.

Every cast now travels its own way, chosen by its school and, where a spell has an identity of its own, by the spell. Each king also adds
a flourish of its own. The streak from the hand is gone.

This is looks only. The sim, the damage and the timing are untouched: the spell's own effect still lands where and when the sim casts it
(`fx.ts`). What this adds is the king sending it.

## How each school's spells travel

The rules are in `src/kingCastRules.ts` (`CAST_LOOKS`, one entry for each of the 80 spells); `src/render/kingCast.ts` draws them.

| School | Its attacks | How |
| --- | --- | --- |
| Fire (Ash Empress, Ember Sovereign) | Ember, Meteor, Cinders, Inferno, Meteor Shower, Flame Leap | A fireball lobbed on an arc, leaving a trail of flame, bursting where it lands. Cinders and the shower throw several. |
| Ice (Frost Witch) | Ice Shard, Frost Nova, Hail, Shatter, Deep Freeze, Absolute Zero | Shards forming over the target, then dropped onto it, with a frost ring. Hail drops five. |
| Storm (Storm Corsair) | Spark, Chain Lightning, Static, Thunderclap, Eye of the Storm, Smite | A forked bolt struck down from the sky. The king only raises a hand, sending a glint up. |
| Thorns (Rose Duchess) | Thorn Snare, Wilt, Poison Cloud, the Garden's Due | Vines racing out from the disc along the ground, bursting up under the target. |
| Stars (Moon Oracle, Starlit Empress) | Falling Star, Blink | A small fall of glints streaking down at an angle, from the king's side. |
| Death (Gilded Necromancer) | Grave Bolt, Drain Life, Death Mark, Corpse Burst | Soul wisps curling out from the king, to either side, and closing on the target. |
| Steel (Iron Stag) | Spear Throw, Shield Bash | Thrown straight and fast: a spear of light, or a shield. |
| Sun (Sun Viper) | Sunspark, Viper Strike, Venom Fang | A mote of light weaving there like a snake. |

**Heals and blessings come down from above.** Heal, Hearthfire, Rosewater, Mending Frost, Renewal, Squall, Cleanse, Radiance, Dawn,
Resurrect, Phoenix Ash and Moonbeam are a pillar of light onto the tile or onto each hero. A ring rises under the tile, in the spell's
own colour (a heal's green, Hearthfire's warmth, Rosewater's pink).

**Spells with an identity of their own** each have their own look, not just their school's:

| Look | Spells |
| --- | --- |
| A wall rising tile by tile out from its middle | Wall of Fire (bursts of flame), Ice Wall (shards), Bone Wall (bone shards), Pike Wall (pikes of light) |
| A shell of light rising round each one it guards | Shield, Bulwark, Iron Skin, Frost Armour, Thorn Mantle, Heat Haze, Foresight, Sea Spray |
| A sweep down the spell's row or column, striking each tile as it passes | Light Lance and Sunbeam (pillars), Glacier and Bone Spear (shards), Briar Lash (vines), Comet (a glint), Ball Lightning (a crackling orb) |
| A whirl on the ground drawing in | Gravity Well, Hex, Eclipse |
| A summoning: a whirl with wisps or glints circling into it | Call the Wolves, Raise Dead, Army of the Dead, Mirage, Charm |
| A gust blowing through | Gale, Haste |
| A ring rolling out from the disc, and a ring under each one reached | Rally, Battle Cry, Time Slip, Unbroken, Earthquake (a burst on each foe), the Decree |

Each spell over the whole field goes to the foes or heroes it reaches, nearest first, up to its count (six bolts for the Eye of the
Storm, five shells for Bulwark). It never goes to a tile no one tapped.

## Each king's flourish

The same spell looks different from two kings (`RULER_STYLE`):

- **A sigil** laid on the disc in the king's colour, turning, through the cast. Each king's glyph is its own:
  - Iron Stag: antlers over a shield;
  - Sun Viper: a coiled serpent;
  - Frost Witch: a snowflake;
  - Ash Empress: a flame;
  - Rose Duchess: a rose;
  - Moon Oracle: a crescent cradling an eye;
  - Storm Corsair: a compass star and a bolt;
  - Gilded Necromancer: a crowned skull;
  - Ember Sovereign: a crown of flames;
  - Starlit Empress: an eight-pointed star in its orbit.
- **A gesture.** The hand's light, and the body a little, follow the king's gesture through the wind-up (`gestureAt`):
  - raised overhead: Frost Witch, Moon Oracle, Starlit Empress;
  - drawn back and thrust at the target: Iron Stag, Ash Empress, Storm Corsair;
  - swept across from the far side: Ember Sovereign, Sun Viper, Rose Duchess, Gilded Necromancer.
- **A tint.** A spell's colour is pulled 30% towards the king's (`castTints`). Pieces painted in their own colours (fire, ice, vines,
  the spear, the orb) are tinted only lightly, so Frost Witch's fire is still fire, edged cold. Each piece in flight also carries a glow in
  the king's own colour under it. The test holds that a tinted cast stays nearer its school's colour than its king's.
- **A personal touch.** The specks the king's disc sheds are thrown off each cast in flight and as it lands:
  - Gilded Necromancer: green wisps;
  - Iron Stag: forge sparks;
  - Rose Duchess: petals;
  - Storm Corsair: sea spray;
  - Sun Viper: gold glints;
  - Moon Oracle: lilac motes;
  - Starlit Empress: stardust;
  - Ember Sovereign and Ash Empress: cinders;
  - Frost Witch: snow.

## The pieces, rendered in Blender

`tools/blender-fx/king-casts/casts.py` renders the pieces, and `pack.py` packs them into `src/art/fx/king-casts/`. The build copies them
to `ui/king-casts/` and lists them in the service worker's files.

| File | What | Size |
| --- | --- | --- |
| `elements.webp` | 13 pieces, 8 frames each, 64 px cells: fireball, burst, shard, ring, vine, glint, wisp, flare, dome, vortex, spear, gust, orb | 61 KB |
| `beams.webp` | four forked bolts and a pillar of light, 48x192 px | 11 KB |
| `sigils.webp` | the ten sigils, 96 px | 43 KB |

That is **113 KB** in all, against the 1.5 MB allowed.

- **Colour.** Most pieces are rendered near white and tinted by the page, so one sheet serves every school and king. Fire, ice, vines and
  the spear keep their own colours.
- **The touch.** It reuses the discs' trail sheet, so it costs nothing more.
- **Drawing.** A cast is a handful of sprites from a pool: moved, framed and faded each frame, never made anew. There are at most four
  casts and 60 trail pieces at once.

## Timing

- **When it leaves the hand.** The cast leaves the king's hand at its release (`RELEASE_AT` of the cast pose, 0.3 s in). Each way then
  takes its own time to land (`WAY_MS`: 0.16 s for a bolt from the sky up to 0.5 s for a sweep). Its landing plays for 0.4 to 0.7 s.
  Every cast is done within 2 s (the test holds it).
- **The spell lands first.** The sim's spell has already landed as it was cast, so the king's piece arrives a little after the spell's
  own effect on the tile. The streak it replaced arrived late in the same way. Changing that would mean delaying the sim's spell, and
  this work changes no timing.

## Reduced motion

Nothing travels. The hand holds a still glow, the sigil a steady glow, and each target a still flash of the landing, fading. No trail
and no thrown specks.

## Frame cost

`node tools/king-casts/cost.mjs` steps a real fight at 393x852 (device pixel ratio 2) by hand and times each frame's work in the page
(the game's frame and the draw, waited for). It runs 300 frames with the king casting a spell every 0.7 s, cycling through 16 spells
that cover every way, and 300 frames with no cast. Each is run twice. `ROOT=` measures main, whose casts are its streak.

This container draws WebGL in software, so the numbers are far slower than a phone's and only the comparison means anything.

| ms a frame | casting: mean | casting: 95th | casting: worst | no casts: worst |
| --- | --- | --- | --- | --- |
| This branch | 147, 163 | 178, 205 | 397, 299 | 851, 287 |
| Main (the streak) | 142, 155 | 170, 202 | 399, 270 | 823, 197 |

- **Worst frame:** at or under main's within this machine's noise (397 against 399, and 299 against 270).
- **The longest frames are not the casts':** frames with no cast at all reached 851 ms here and 823 ms on main.
- **Mean:** about 3 to 6% more while casting.

The wave-delay tool's whole-run fights did not move here on main or on this branch (their battle clock stayed at 0 s), so this smaller
tool measures the casts instead.

## Checks

- `npm run typecheck` and `npm run web`.
- `npm test -- king-casts combat-king king-disc king-first spell`. `node tools/king-casts/cost.mjs` (and with `ROOT=` main) for the
  frame cost. `test/king-casts.test.ts` holds:
  - every spell has a look in its own school, and a spell over the whole field goes to those it reaches;
  - each school's attacks travel one way, and no two schools share one;
  - the walls, shields, heals, pull, gust, cries, summonings and sweeps each have their own look;
  - each king has its own sigil, colour, touch and one of the three gestures, and the same spell is tinted apart for two kings;
  - a king's tint never loses the school;
  - the paths: the lob, the drop, the swarm, the weave and the fall;
  - the gesture and the sigil, with reduced motion;
  - the sheets in the build and the service worker.
- `node tools/king-casts/shots.mjs` films each cast on the real page, stepped a thirtieth of a second at a time, and writes these to
  [docs/samples/king-casts/](../samples/king-casts/):
  - `schools.webp`: every school's cast from two different kings, six moments each;
  - `identities.webp`: the spells with a look of their own;
  - `still.webp`: reduced motion;
  - `field-393/360/412.webp`: the field at each phone, a cast on its way.

  It checks every strip draws and the page throws nothing. `ONLY=ember,heal` films only those.
- `node tools/king-casts/clips.mjs` is the owner's montage: each of the ten kings casting two of its spells. It is committed only on
  the `claude/king-casts-clips` branch.
