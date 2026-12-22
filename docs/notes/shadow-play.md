# SHADOW-PLAY: the story films made again as shadow plays

The owner's ask, after the intro (`intro-shadow.md`) and the Frost Witch's sample: every cinematic in the game made this
way, each with a look and colours of its own. How one is made, the rules, the lessons and the table of looks already taken are in
[`tools/shadow-play/README.md`](../../tools/shadow-play/README.md); this note is what each film is.

Each keeps its old file name, story and length, so the game plays it with no other change (`src/storyFilmRules.ts`, `film-wire-2.md`). The
finished files are in `src/films/`; copies and contact sheets for the owner in `docs/samples/shadow-play/` (on the branch alone).

| Film | What happens | Seconds |
| --- | --- | --- |
| `orcs-warlord` | "Drums." Bones beat a drum whose laced skin is the sun; the war band marches across it. "Smoke on the horizon." The Orc Warlord between the fires, his roar in profile, and his axe swung into the sun | 15 |
| `undead-warlord` | A drowned graveyard in the rain. "The graves were opened." The dead stand up in the water's reflection before they stand on the ground. "From the inside." The rain turns to snow, the water to ice; the Lich King hangs beneath it, breaks it, and stands | 15 |
| `beasts-warlord` | "The grass lies flat." The packs at a run over the harvest fields. "It points at the keep." They pour over a hill with a ruin on it, and the hill opens an eye: it was the Boar King's back, the ruin his crown | 15 |
| `wildwood-warlord` | Under the ground: a ranger walks above, and each step rings along the roots. "The roots are listening." They take him; the picture turns upside down, and what hung as roots stands as antlers. "The old grove has waited long for this spear." The Grove Spearlord strikes the ground, and it answers | 14.5 |
| `labyrinth-warlord` | The maze cut through like a doll's house. "The walls move." A knight runs it with a torch while something keeps pace on the floor below; an axe comes up through the floor. Every stone slides into one face: "No one leaves the maze. No one." The Minotaur Champion breaks out of it | 15 |
| `ogres-warlord` | The watch's supper over its fire. "The ground knows him first." The broth jumps at each footfall; a hand comes down and takes the pot, and he drinks it. "Mountains do not step aside. Neither do I." The Horned Ogre goes through the wall, which is the window | 14 |
| `yokai-warlord` | A fan snaps open; the parade walks across it under the moon. "Where the parade walks, the blossom dies." The fan snaps shut, and the Oni King comes through his gate | 14 |
| `infernal-warlord` | An imp's quill writes the host's contract and signs it; the signature burns, and the page, which was the picture, burns away. "My imps are hungry, little king. Feed them." The Demon Lord unfolds his wings | 14 |
| `golems-warlord` | Dark, and only a hammer's sparks to see by. "Deep under the forge, the stone remembers." The Forge Titan is put together piece by piece, by nobody, and breaks the chains that built him | 14 |

## The armies broken (`army-broken-<army>`, 7.5 s each)

Each answers its warlord's film: the same figure before the same glass, struck once, and what becomes of him. They share his figures and
glass from `films/<army>-warlord/cast.js`.

| Army | What becomes of it |
| --- | --- |
| Orc Warband: routed | The drum's skin tears from top to bottom, and the morning and the keep are behind it; the two bones that beat it land crossed over him |
| Undead Legion: laid to rest | The ice opens and he goes down into his own reflection; the dead lie down, the stones stand straight, the crown floats |
| Beast Packs: dispersed | He lies down, and is a hill again; the eye shuts, the grass stands up, a white wolf sits on top |
| The Wildwood: felled | He takes root and is a tree in blossom; the ground gives the ranger back, who hangs a lantern on the spear |
| The Labyrinth: broken | He goes down at the heart of it, and the walls go up one after another; the lost who were shut in there follow the knight's light out |
| Ogre Clans: turned back | He sways, goes down, and does not rise; the watch hang their own pot in the breach for the clans, who turn for the crags |
| Night Parade: ended | He comes undone into petals, which are the cherries' blossom again; one lantern is left burning |
| Infernal Host: cast down | The pit takes him and shuts; his sword is left standing, the contract burns out on it, and the sun comes through the ash |
| Golem Forge: cold | Taken apart as he was put together; the furnace dies, daylight comes in, a bird tries his helm |

## The keep grows (`keep-grows-1` to `5`), the Long Road, the ending

| Film | What happens | Seconds |
| --- | --- | --- |
| `keep-grows-1` | Spring morning: a crane lets the new stones down one by one | 6.5 |
| `keep-grows-2` | Summer noon: four towers come up out of the hill | 7 |
| `keep-grows-3` | Autumn evening: the cloth over the work drops, and the setting sun stays in the rose window | 8 |
| `keep-grows-4` | Winter: the keep is a paper one, folded flat; it stands up, and the spires run out like spyglasses | 9 |
| `keep-grows-5` | Midsummer night, the town out with torches: a star comes down on to the spire and is gold | 10 |
| `the-long-road` | The party walk and do not stop; each waystone turns the glass into another land's. Then the road is the lead in the window, up out of sight | 14.1 |
| `the-ending` | The siege fires go out; nine warlords in nine lights go dark; the ravens come home to the heroes on the wall; the ruler and the bells; the sun is a rose window | 36 |

The ending's cuts (`src/films/ending/the-ending-<ruler>.mp4`) are the same film with 20.5 to 28.7 s drawn again (`make.py cuts the-ending`): each
ruler's own figure, the colours of their own glass, and their name. The keep's miniatures are the war table's, and end where the map takes over.

## The kings' quests (`king-<ruler>`)

One film for each of the five kings who are won by a quest chain, about 25 seconds, told from the chain's own letters (`src/sim/questData/kings.ts`) and
played once, as the last part's paper is claimed, before the Quest complete card (`kingFilm` in `src/storyFilmRules.ts`, `kingTaleFirst` in `src/storyFilm.ts`).

| Film | The tale | Its look, and its surprise |
| --- | --- | --- |
| `king-frost_witch` | The Book of Winter: the wood came for the book; one page was left, and she wrote her own name upon it | cut ice, blue and violet, snow; the picture is the page |
| `king-gilded_necromancer` | Six hundred men were promised graves; he went down to keep his word | a barrow cut in green and gold bricks; every light in the dark is a pair of eyes, one of the six hundred; they turn on the captain and take him down themselves, and go gold as they are counted |
| `king-rose_duchess` | The maze took her court; forty roses, forty people of stone, and one thorn kept | a grey maze whose only red is her roses, until it runs through the whole window; the first to wake is a child, who takes her hand |
| `king-storm_corsair` | The clans had his crew: the moor, the shaman's snow, the chief's fire; thirty-one | sea scales, rain; the moon is his mate's coin, and each time it turns it is another place |
| `king-moon_oracle` | Thirty years of one dream; the fox who sent it; the night with no stars | an astrolabe in lilac; the stars draw what she foresees, and the paper beneath them does otherwise |

The sound is each film's own mix of the game's `battle` and `boss` music and the CC0 cues, set to -23 LUFS in the file. Nobody has heard them on
a phone yet.
