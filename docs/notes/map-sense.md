# MAP-SENSE: every battlefield a place

The owner: "Clean up the terrain so it makes more sense. Right now there are rocks, trees, bales of hay stacked around randomly. Let's fix
this on all maps." And: "What about the connected long run battlefield for the army waves."

Samples: `docs/samples/map-sense/<land>.jpg` (before over after, the same seeds, three shapes) and `road-*.jpg`.

## What was wrong

Each column round a board drew one thing from its land's list by a hash, so a meadow was a shelf of haystacks, firs, wells and sheep side
by side. The indoor lands carried their coffins and furnaces on top of their walls. Water, tall grass and boulders were each rolled alone.
An army's road drew the land beside it tile by tile from a noise, the same mix from the first wave to the last, and stepped at every tile.

## The single battlefields

- **Scenes** (`src/render/landScenes.ts`, `PLANS`). Each land says in one line what place it is, and has three scenes written out as little
  maps of letters, three rows deep. The seed picks which two stand on a board's two far edges. The corner between them has its own map.
- **The track** (`src/render/trackRules.ts`). One worn track crosses the board and runs on out through the scene behind the foes, to a gate,
  a crypt or an altar where the land has one.
- **The walled lands** (caves, crypt, forge) have a ledge at the wall's foot where their things stand. The wall tops are bare.
- **The board's own things** (`LOOKS`): each land's own tall growth and totem, and where its sheets have them its own wall, barrel and shrine.
- **Ground**: the second ground lies in a few large shapes; bare rock shows only on the lands of rock. Only a stream that crosses the board
  pours off it (`streamsOf`).
- **The ground put in order** (`src/sim/landSense.ts`). This is a rule of the fight, behind its own switch (`LAND_SENSE`), and it is
  **OFF**: see "Why the ground rule is off". It evens odd single-tile steps, gathers scraps of water, ice, lava and tall growth into bodies of three or more, and
  moves a lone boulder to the foot of a height. It draws from no random stream, and holds `boardOk` after every step.

### Why the ground rule is off

With it on, the hero balance test (`test/hero-balance.test.ts`) put the Knight 8.0 points from the roster's average, and 7.2 at level 30, where 6
is the most allowed. The table below looks at lands and foes, not at single heroes, and did not show it. The scenes, the looks and the roads need
none of it. It comes back once it is cut down to what leaves every hero within the test: `node tools/map-sense/heroes.mjs` measures each of its
parts by itself.

### Win rates with it on

`node tools/land-identity/flip.mjs --only sense --games 2400`, traps and terrain on in both passes. One standard error is about a point.

| Land | As rolled | In order | Change |
| --- | --- | --- | --- |
| autumn | 59.0% | 59.3% | 0.3 |
| crystal | 55.6% | 55.7% | 0.0 |
| desert | 55.4% | 56.8% | 1.4 |
| dungeon | 62.5% | 64.1% | 1.6 |
| forest | 59.2% | 58.6% | -0.5 |
| forge | 64.8% | 65.2% | 0.4 |
| graveyard | 58.8% | 59.5% | 0.7 |
| highlands | 59.5% | 58.5% | -1.0 |
| oasis | 61.8% | 60.4% | -1.4 |
| plains | 59.9% | 58.1% | -1.8 |
| ruins | 60.6% | 59.3% | -1.4 |
| shrine | 56.9% | 58.8% | 1.9 |
| snow | 56.3% | 55.5% | -0.8 |
| swamp | 61.7% | 62.3% | 0.6 |
| temple | 60.3% | 60.7% | 0.3 |
| volcano | 66.5% | 65.8% | -0.8 |
| warcamp | 61.6% | 62.5% | 0.8 |

A single band on a single land moves more (its standard error is about 3 points): the largest are +10.9 (demons in the war camp) and -9.7 (skeletons on the plains).

## An army's road

Looks only: no rule, height or tile of the road is changed, so saved runs and win rates are as they were.

- **Chapters** (`src/render/roadScenes.ts`, `ROADS`). Each army's road is five places in the order a host marching on it would meet them,
  written as strips down each side of the road. A strip's place is counted from the road's start, so a fence or a palisade goes on through
  a join, and two chapters mingle over a section.
- **One track** the whole way, from the edge the heroes came in by to the edge they leave by (a test walks every join).
- Nothing tall stands on the side nearer the screen, or by a join.
- **Slopes**: a step of one between two tiles of plain ground is drawn as a bank of that ground, so a road that climbs a tile at a time
  is a hillside and not a staircase. Two steps and more still show a cut face.
- **Water**: only a stream's own tiles and a lake are drawn as water (`dryLand`); a stream comes down a step as a run of water. It falls off
  the land's edge on the fourth wave alone.
- **The section behind** is kept at full sharpness while it is the one beside the fight; the ones further back go down to half (`softenOld`).
  It was half from the first, and looked blocky.
- The dark of a dark land lies on the road's own tiles, not in a box round them, and on the sections behind as on the one fought on.

| Army | Waves 1 to 3 | 4 to 6 | 7 to 9 | 10 to 12 | 13 to 15 |
| --- | --- | --- | --- | --- | --- |
| orcs | Farms the warband has not reached: hay in its rows, sheep, a mill. | Farms it has: burnt walls, burnt trees, the fences broken down. | Its outworks: the wood felled for stakes, the watchtowers, the engines. | Its camp behind the palisade: tents about their fires, spears, meat hung to dry. | The warlord's own yard: longhouses, his banners, torches in skulls the whole way in. |
| undead | A village nobody answers in, dark houses along the road. | Its churchyard, graves in their rows, the chapel over them. | The barrows and the crypts, dug open. | The catacombs: pillars, coffins by the wall, candles somebody lit. | The way to the throne, cold torches at each side. |
| beasts | Pasture, the flock still on it, the fence down in one place. | The killing ground: what the packs have left. | The wood they hunt in, trees thick on both sides. | Their camp: hides stretched, meat hung, low fires. | The den's own country, its totems and its bones. |
| wildwood | The edge of the wood, where men still cut. | The old wood, nobody's axe in it. | The lit wood: rings of toadstools, bushes that shine, wisps. | The wood folk's halls behind their hedge, lamps in the trees. | The grove of stones, older than the wood. |
| labyrinth | Olive groves and cypress, the last farms before the maze. | The villas it has emptied, a column standing here and there. | The outer walls, vines on them, half of them down. | The maze itself: a wall each side, torches in it. | The bull's own way in, his banners, his likeness, his fires. |
| ogres | The last sheep walks under the mountain. | Pine woods, climbing. | The bare pass and what has come down on to it. | The ogres' camp: hide halls, pots big enough for a man. | The old stones they hold their moots by. |
| infernal | Country the host has burnt behind it. | The field where the last army met it. | The pens: what it takes alive. | Its forges, working day and night. | The last mile, walled in iron and lit red. |
| yokai | A quiet wood, tall stems close together. | A path somebody lights every night. | A village of small houses, lanterns strung between them. | The pale wood, lights moving in it. | The shrine way: gates, foxes, blossom. |
| golems | The quarry: cut rock, carts, the picks put down. | The veins, crystal standing out of the ground. | The mills, wheels and pipes turning for nobody. | The foundry: furnaces in a row, hot bar in the racks. | The great works, where they are made. |

## Tools

- `node tools/map-sense/shots.mjs <web dir> <out dir> <tag> [--lands plains] [--army orcs --stage 2,5 [--back]]`: the pictures.
- `sh tools/map-sense/pairs.sh`, `python3 tools/map-sense/sheet.py`: them side by side.
- `python3 tools/map-sense/pieces.py <hold|lands> <out.png>`: every piece of a sheet with its name, to write a scene from.

## Left

- `LAND_SENSE`: cut back until the Knight is within the balance test, then on. Until then a board may have a single puddle or an odd step.
- The road's ground still climbs a step nearly every tile. That was asked for (`world-001.md`), and it is the fight's, so only its look changed.
- An army keeps the one land its seed picked, so a chapter changes what stands there, not the ground's colour.
- The daily's road and any army without a big map of its own (`buildChain`) keep their old joins: their sections have the new scenes and
  looks, but no chapters and no track from one to the next, and their ground is not put in order.
