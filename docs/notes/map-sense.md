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
- **The ground put in order** (`src/sim/landSense.ts`). This is a rule of the fight, behind its own switch (`LAND_SENSE`), and it is on:
  scraps of water, ice and tall growth are gathered into bodies of three or more, and a ford lies level with its river. It draws from no random
  stream, and holds `boardOk` after every step. An army's road has a rule of its own (below). Three more parts are built and off: `levels` (odd steps),
  `rocks` (lone boulders to the foot of a height) and `lava`.

### What is on, and why the rest is off

- **Heights and boulders**: with every part on, the Knight stood 8.0 points from the roster's average, where the hero balance test allows 6. The
  heights moved heroes the most, and the soft banks already hide an odd step.
- **Lava**: gathered, it made the ashlands 2.6 points harder, 7.5 against the orcs. Left as rolled, they are 0.1 off. So a single tile of
  lava can still lie by itself in the ashlands and the forge.
- **The Knight's health is 300 to 291** (3%, `units.ts`). With the rule and no retune he stood 6.7 on the balance test's fights.
  With it he stands 5.7 there, which passes but is close; on 24,000 fresh fights on the same land he stands 3.6, so 4.3 over the 36,000 together.
  Over all lands he stands 5.0 at level 1.

**The hero balance test sees one land.** Its fights name no land, so all of them are on the highlands. The tool now takes lands as well
(`node tools/map-sense/heroes.mjs 1 5 off,water+tall 24000 0 all`), and the tables below have both.

### The whole roster, before and after

Points from the roster's average: the rule off and the Knight at 300, then the game as it is now. Highlands: 36,000 fights at level 1 and 12,000 at
level 30 (stage 92). All lands: 24,000 each. One standard error is about 0.8 points at 36,000, 1 at 24,000 and 1.4 at 12,000, so most of the small
changes are chance. The highlands at level 1 are the test's own 12,000 with 24,000 on fresh seeds.

| Hero | Highlands, level 1 | All lands, level 1 | Highlands, level 30 | All lands, level 30 |
| --- | --- | --- | --- | --- |
| average win | 57.4 to 57.5 | 58.1 to 57.6 | 60.9 to 61.7 | 60.8 to 61.1 |
| dragoon | 6.2 to 5.4 | 6.0 to 4.8 | -0.2 to -0.1 | -1.7 to -1.4 |
| paladin | 2.3 to 3.3 | 5.5 to 4.9 | 3.5 to 4.8 | 6.2 to 5.4 |
| knight | 4.9 to 4.3 | 5.1 to 5.0 | 4.6 to 2.7 | 2.0 to 3.0 |
| illusionist | 3.3 to 3.7 | 4.9 to 3.9 | 2.1 to 1.8 | 5.4 to 5.1 |
| seaReaver | 4.1 to 3.9 | 4.9 to 4.5 | 1.0 to 0.2 | -1.0 to -0.0 |
| minotaur | 4.1 to 3.6 | 4.1 to 3.8 | -0.1 to -0.0 | -1.8 to -0.2 |
| mirageDancer | 3.3 to 3.9 | 3.6 to 4.9 | 3.3 to 0.6 | 2.6 to 2.5 |
| samurai | 1.7 to 1.5 | 3.1 to 2.4 | -1.1 to -2.0 | -3.6 to -1.7 |
| gunslinger | 3.3 to 2.7 | 2.8 to 4.0 | 2.6 to 1.7 | -0.2 to 0.1 |
| lancer | 1.1 to 2.1 | 2.7 to 1.3 | -1.5 to -1.2 | -0.7 to -0.8 |
| kunoichi | 3.5 to 3.8 | 2.5 to 2.0 | 4.2 to 4.7 | 3.3 to 3.0 |
| samuraiCommander | 2.7 to 3.0 | 2.3 to 2.1 | -0.0 to 0.4 | 2.4 to 3.0 |
| falconer | 3.0 to 1.5 | 1.9 to 1.5 | 0.4 to -3.3 | -0.6 to -1.2 |
| archer | -0.8 to 0.8 | 1.8 to 2.2 | 0.6 to -0.3 | -0.4 to -0.8 |
| siegeBot | 2.8 to 1.0 | 1.8 to 2.3 | -3.1 to -4.6 | -3.4 to -4.4 |
| demonSwordsman | 1.6 to 1.9 | 1.6 to 0.2 | -4.7 to -4.6 | -2.9 to -1.2 |
| lightningMage | 1.7 to 0.9 | 1.4 to 2.3 | -3.7 to -3.0 | -1.3 to -0.1 |
| nightstalker | -0.2 to -0.4 | 1.3 to -0.2 | -4.0 to -2.8 | -2.1 to -2.5 |
| harpooner | 1.4 to 0.5 | 1.3 to 1.8 | -1.2 to -2.1 | -2.2 to -2.6 |
| juggernaut | 2.9 to 2.4 | 1.0 to 1.4 | -1.2 to -1.8 | 0.9 to 0.9 |
| dhampir | 0.1 to 0.8 | 0.9 to 0.0 | -1.8 to -3.5 | -1.3 to -0.1 |
| timeWitch | -1.2 to -1.7 | 0.8 to -0.2 | -4.4 to -3.8 | -0.0 to 0.1 |
| seraph | 3.2 to 4.0 | 0.7 to 0.5 | -0.7 to 1.4 | -0.2 to 0.3 |
| werewolf | -0.1 to -0.6 | 0.5 to -0.1 | -3.5 to -2.2 | -0.6 to -3.6 |
| dreadPirate | -0.5 to -0.7 | 0.5 to 0.8 | -0.7 to 0.4 | 0.0 to -0.2 |
| mercenary | -0.8 to 0.7 | 0.5 to 0.2 | 1.7 to 4.7 | -0.5 to 0.5 |
| shambler | 0.3 to -0.6 | 0.1 to -0.4 | 5.7 to 4.5 | 3.1 to 2.5 |
| plagueDoctor | -0.3 to 0.0 | 0.1 to -0.4 | -0.1 to -0.9 | 1.2 to -0.2 |
| druid | -0.5 to -0.0 | 0.0 to -0.3 | 1.1 to 1.4 | 0.2 to 0.8 |
| rifleBot | 2.1 to 2.3 | -0.1 to 1.2 | -2.9 to -2.7 | 1.0 to 0.8 |
| buccaneer | -1.8 to -0.7 | -0.2 to -0.1 | -2.4 to 0.1 | -0.0 to -1.3 |
| kraken | -2.5 to -2.5 | -0.2 to -0.8 | -0.1 to 0.4 | 0.1 to -1.7 |
| astralSphinx | 0.0 to -0.4 | -0.3 to 1.5 | 2.2 to 1.4 | -1.1 to -1.5 |
| mummy | -0.5 to 0.6 | -0.4 to 0.5 | -0.0 to -0.7 | 3.5 to 2.3 |
| satyr | -0.9 to -1.0 | -0.4 to -1.4 | -1.7 to -0.0 | -0.1 to -0.3 |
| bloodGargoyle | 0.8 to 0.7 | -0.5 to -0.2 | -3.0 to -1.7 | -5.3 to -3.4 |
| warDrummer | -0.7 to -0.2 | -0.5 to -0.8 | 1.1 to 2.9 | 1.4 to 1.1 |
| astrologer | -1.1 to -1.9 | -0.5 to 0.2 | 0.1 to 1.3 | 1.1 to 0.6 |
| karasu | -1.3 to -1.3 | -0.6 to 1.2 | 1.8 to 2.6 | 2.6 to 0.4 |
| banneret | 0.7 to 1.0 | -0.8 to 0.2 | -0.5 to 0.2 | -0.6 to -0.7 |
| arcBlade | -2.4 to -2.2 | -0.8 to -0.4 | 0.1 to 1.0 | -2.8 to -1.6 |
| vampireLord | 1.3 to 1.4 | -0.9 to -0.9 | 2.1 to -2.3 | 0.2 to -0.5 |
| inquisitor | -1.8 to -1.4 | -0.9 to -1.8 | -2.8 to -5.1 | -2.9 to -2.4 |
| bombardier | -1.4 to -0.6 | -0.9 to -0.1 | -0.4 to -0.5 | 0.8 to -0.3 |
| tyrant | -1.7 to -2.4 | -0.9 to -1.3 | 1.4 to 0.9 | 2.5 to 3.4 |
| ninjaMonk | -1.3 to -2.4 | -1.0 to -2.3 | -1.4 to -3.1 | -1.6 to -2.0 |
| kitsune | -0.8 to -0.7 | -1.1 to -3.0 | -2.5 to -1.8 | -1.6 to -1.9 |
| corsairSurgeon | -1.2 to -1.1 | -1.2 to -1.1 | -2.1 to -0.2 | -0.4 to -1.7 |
| hemomancer | -0.5 to -1.5 | -1.3 to -0.7 | 0.7 to 1.1 | 0.8 to 0.2 |
| sage | -4.3 to -3.3 | -1.4 to -2.0 | -2.0 to -1.4 | -3.3 to -2.4 |
| priestess | -1.1 to -0.2 | -1.9 to -1.4 | -2.6 to 0.9 | -2.0 to 0.2 |
| wolfBard | -0.6 to -1.5 | -2.2 to -2.7 | 2.6 to 2.4 | 1.9 to 1.2 |
| geomancer | -2.5 to -2.1 | -2.3 to -2.6 | 1.1 to 1.8 | 1.4 to 1.0 |
| wanderer | -2.5 to -2.9 | -2.3 to -2.9 | 5.5 to 2.0 | 4.5 to 4.6 |
| ranger | -3.1 to -2.4 | -2.3 to -2.1 | -0.3 to -0.9 | -1.5 to -0.6 |
| peasant | -2.7 to -2.1 | -2.5 to -1.3 | 4.2 to 4.3 | 3.1 to 3.2 |
| yamabushi | -2.3 to -2.0 | -2.6 to -1.5 | -1.0 to -1.2 | -3.0 to -1.4 |
| bellWarden | -2.2 to -1.9 | -3.1 to -3.5 | -1.1 to -3.3 | -2.1 to -3.2 |
| cleric | 0.4 to -0.7 | -3.3 to -2.2 | -0.2 to -0.3 | -0.0 to 0.4 |
| warlock | -0.3 to -1.2 | -3.5 to -2.5 | 1.0 to 0.9 | -0.3 to 0.6 |
| reaper | -4.1 to -4.2 | -3.5 to -4.4 | 5.2 to 4.7 | 5.0 to 4.2 |
| wizard | -1.9 to -3.0 | -3.9 to -2.6 | -2.4 to -0.8 | -1.2 to -2.4 |
| gorgon | -3.3 to -2.8 | -3.9 to -4.2 | 0.1 to 2.1 | -2.7 to -2.2 |
| barbarian | -4.0 to -3.9 | -5.0 to -4.6 | 0.1 to -1.1 | -1.9 to -1.4 |
| beastmaster | -3.6 to -3.2 | -6.4 to -4.7 | 1.5 to 3.2 | 1.9 to 2.1 |

### Win rates, land by land

`node tools/land-identity/flip.mjs --only sense --games 4800`, traps and terrain on in both passes, the Knight at 291 in both. One standard error is
about 0.7 of a point for a land and 2.2 for one band on one land. The largest band moves 4.3 (ogres in the autumn wood and the war camp, minotaurs in the oasis).

| Land | As rolled | In order | Change |
| --- | --- | --- | --- |
| autumn | 58.7% | 58.7% | 0.1 |
| crystal | 55.5% | 56.3% | 0.8 |
| desert | 55.2% | 55.9% | 0.8 |
| dungeon | 62.4% | 62.7% | 0.3 |
| forest | 58.6% | 58.5% | -0.1 |
| forge | 65.3% | 65.0% | -0.3 |
| graveyard | 58.8% | 58.9% | 0.1 |
| highlands | 60.4% | 59.3% | -1.1 |
| oasis | 62.0% | 60.4% | -1.6 |
| plains | 59.0% | 58.6% | -0.4 |
| ruins | 60.1% | 59.4% | -0.6 |
| shrine | 57.3% | 57.8% | 0.4 |
| snow | 55.7% | 55.6% | -0.1 |
| swamp | 61.6% | 61.2% | -0.5 |
| temple | 60.2% | 59.8% | -0.4 |
| volcano | 66.6% | 66.5% | -0.1 |
| warcamp | 61.9% | 62.3% | 0.4 |

### Tests moved

`quest-battle-rules`, the race: its team beats those foes on about half of all boards, with the rule or without (55.5% and 52.5% over 400 seeds), and the
board of its one seed went from a win to a loss. It fights them at half health now, so it holds the clock's rule and not the toss.

The recorded fights (`spells-identity`, `ailments-identical`, `nemesis-regression`) play with the rule off and the Knight's 300 put back, and every hash
is the old one: nothing else moved. Three proofs of a spell's or a shield's share of health read it off the Knight's 300, which divided evenly: the still
arena of `fix-paid-king` gives its heroes 3,000, and the Vigil's shield in `fix-paid-castle` is held to half a point of health.

## An army's road

The scenes, the track and the slopes are looks only. The road's own ground is put in order for runs begun since (below).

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

### The road's ground put in order

Every army's road had tiles alone on it: a tuft of growth, a tile of ice or lava. They are gathered into bodies as on the single battlefields
(`senseRoad`), behind a switch of its own (`ROAD_SENSE`, on, its lava with it). Only the road's own tiles between the arenas are touched: the rivers, the
arenas and every height are as they were planned. A run keeps the road it began on (`Run.roadSense`, set by `armyRun` and `startRoad`), so a run
under way when the update comes walks the road it had; the Long Road's stretches follow the same rule. It adds 3 to 8 ms to laying a road.

`node tools/map-sense/roads.mjs --heroes`: tiles alone on a road of fifteen waves (a mean of 40 roads), and the share of fights won, 4,800 an army, on
the road's own sections with the army's own bands, the foes' strength set for each wave so that about half are won. One standard error is 0.7 of
a point for a rate and about 1 for a change.

| Army | Ice alone | Growth alone | Lava alone | As planned | In order | Change |
| --- | --- | --- | --- | --- | --- | --- |
| orcs | none | 11.1 to 0.0 | none | 58.3% | 58.4% | 0.1 |
| undead | none | 42.8 to 0.0 | none | 52.6% | 52.4% | -0.2 |
| beasts | none | 52.2 to 0.0 | none | 59.8% | 59.1% | -0.7 |
| wildwood | none | 52.5 to 0.0 | none | 59.6% | 59.2% | -0.4 |
| labyrinth | none | 42.4 to 0.0 | none | 57.1% | 57.0% | -0.2 |
| ogres | 20.1 to 0.0 | 38.6 to 0.0 | none | 54.2% | 52.5% | -1.7 |
| infernal | none | 18.8 to 0.0 | 13.3 to 2.1 | 57.0% | 57.1% | 0.1 |
| yokai | none | 43.8 to 0.0 | none | 57.7% | 57.1% | -0.5 |
| golems | 15.0 to 0.0 | 11.3 to 0.0 | 11.2 to 4.3 | 56.2% | 55.7% | -0.5 |

The ogres' -1.7 was fought again on 9,600 fresh fights: 55.4% to 55.5%. Over both, -0.5. The lava left alone had no level place near by.

**The roster on the roads is wider than on the single battlefields**, and was before this: at level 1, placed at random, the Lightning Mage stands 8.5 above the
average and the Karasu Tengu 10.5 below, with several past 6 on either side. The balance test does not look there. The gathering moves nobody by more
than about 2 points, but it does not mend it either. Points from the average, as planned and in order (43,200 fights; one standard error about 0.8):

| Hero | On the roads |
| --- | --- |
| lightningMage | 8.5 to 7.6 |
| warlock | 8.3 to 7.4 |
| wanderer | 6.9 to 7.0 |
| wizard | 6.7 to 6.7 |
| astrologer | 5.8 to 4.2 |
| druid | 5.2 to 4.3 |
| hemomancer | 4.9 to 3.9 |
| falconer | 4.9 to 4.5 |
| dragoon | 4.7 to 4.3 |
| buccaneer | 4.5 to 4.7 |
| astralSphinx | 4.4 to 4.4 |
| inquisitor | 4.3 to 4.1 |
| rifleBot | 4.3 to 4.0 |
| timeWitch | 3.8 to 5.2 |
| shambler | 3.8 to 4.7 |
| harpooner | 3.8 to 3.0 |
| plagueDoctor | 3.8 to 2.8 |
| geomancer | 2.8 to 2.0 |
| gunslinger | 2.7 to 3.5 |
| archer | 2.4 to 1.6 |
| wolfBard | 2.4 to 2.6 |
| dhampir | 2.2 to 1.9 |
| samuraiCommander | 2.1 to 2.7 |
| juggernaut | 2.1 to 2.0 |
| sage | 1.9 to 2.3 |
| priestess | 1.6 to 1.9 |
| gorgon | 1.2 to 1.9 |
| knight | 0.9 to 0.5 |
| seraph | 0.7 to 1.0 |
| minotaur | 0.7 to 1.5 |
| siegeBot | 0.4 to -0.3 |
| banneret | 0.3 to -0.3 |
| demonSwordsman | 0.1 to -1.7 |
| peasant | 0.1 to -1.3 |
| dreadPirate | -0.1 to 2.1 |
| illusionist | -0.1 to -0.0 |
| ranger | -0.3 to -0.5 |
| bloodGargoyle | -0.6 to -0.1 |
| bombardier | -0.7 to -0.9 |
| bellWarden | -0.8 to -0.6 |
| seaReaver | -0.9 to -0.1 |
| satyr | -1.0 to -1.1 |
| cleric | -1.5 to -0.4 |
| kraken | -1.7 to -1.4 |
| paladin | -1.8 to -0.8 |
| mirageDancer | -1.9 to -2.0 |
| reaper | -1.9 to -1.6 |
| mummy | -2.3 to -3.1 |
| samurai | -2.5 to -3.8 |
| mercenary | -2.6 to -1.2 |
| corsairSurgeon | -2.6 to -1.5 |
| kunoichi | -3.1 to -2.8 |
| tyrant | -3.3 to -3.1 |
| vampireLord | -4.2 to -3.3 |
| yamabushi | -4.4 to -3.9 |
| warDrummer | -4.9 to -3.7 |
| nightstalker | -5.7 to -5.9 |
| kitsune | -5.7 to -6.4 |
| werewolf | -6.3 to -6.6 |
| arcBlade | -6.6 to -6.5 |
| barbarian | -7.6 to -6.7 |
| beastmaster | -8.4 to -9.2 |
| lancer | -9.1 to -7.7 |
| ninjaMonk | -10.0 to -10.2 |
| karasu | -10.5 to -11.2 |

**The balance test stays on one land.** 12,000 fights take it about 276 seconds in the full suite, so 20 seconds more would buy about 900: some 75 a hero, a
standard error near 6 points, as wide as the band itself.

## Tools

- `node tools/map-sense/shots.mjs <web dir> <out dir> <tag> [--lands plains] [--army orcs --stage 2,5 [--back]]`: the pictures.
- `node tools/map-sense/roads.mjs [--games 4800] [--armies ogres] [--ways 0,1,2] [--heroes]`: the armies' roads as planned and in order.
- `sh tools/map-sense/pairs.sh`, `python3 tools/map-sense/sheet.py`: them side by side.
- `python3 tools/map-sense/pieces.py <hold|lands> <out.png>`: every piece of a sheet with its name, to write a scene from.

## Left

- An odd single step, a boulder in the open and a single tile of lava are still there on a single battlefield (`levels`, `rocks`, `lava` are off).
- A tile of lava alone is still on the infernal and golem roads here and there (2 and 4 a road).
- Where a body of ice lies over steps, each tile still shows its own rim, so on the snow road it is a patch of squares, not one sheet.
- The heroes' spread on the army roads (above) is wider than the balance test allows on the highlands.
- `road-orcs-above.jpg`, `road-orcs-joins.jpg` and `road-orcs-crossing.mp4` are from before the road's ground was put in order.
- The Knight is the hero nearest the balance test's line (5.7 of 6 on its own seeds).
- The road's ground still climbs a step nearly every tile. That was asked for (`world-001.md`), and it is the fight's, so only its look changed.
- An army keeps the one land its seed picked, so a chapter changes what stands there, not the ground's colour.
- The daily's road and any army without a big map of its own (`buildChain`) keep their old joins: their sections have the new scenes and
  looks, but no chapters and no track from one to the next, and their ground is not put in order.
