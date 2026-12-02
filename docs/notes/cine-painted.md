# CINE-PAINTED: the story films as painted motion comics

The owner: "The cut scenes are still terrible. How can we make them better? We still have the ones for the Eidolon." The pixel player
(`render/sceneView.ts`) filmed the battle's small sprites on a stage zoomed into big blocks, a small picture in a sea of black with
small words at the foot. The shots that looked good were the painted ones: a hero's portrait close up, and the Eidolon chains' painted
scenes (the binding in the Summoning Sanctum, `docs/samples/eidolon-chain1-bind-rise.png`). So the films are now shown that way.

## What changed

- **A new presentation of the same scripts** (`render/paintedView.ts`, its pure rules `render/paintedRules.ts`, its files
  `render/paintedArt.ts`). The scripts, the director (`sim/cineDirector.ts`), the clock (`sceneClock.ts`), the beats, the voices and
  blips, the music and stings, the once-per-save rules, the Cinematics setting and Skip are all unchanged.
- **Full screen, upright.** Every directed shot is a painted panel filling the screen, no letterbox: the land's painting, and over it
  the shot's subject as a painting (`panelOf`): a narrator's wide is the land alone (`vista`), a line said is its speaker from the waist up
  with the land thrown out of focus (`solo`), a pair framed together face each other (`two`), a boss's low shot rises from below
  (`arrival`), a Dutch angle tilts (`dutch`). The figures stand nearer than the land, so they move a little more (parallax).
- **The camera glides over the painting** (`kenOf`, `kenAt`): the director's push in, pull out, pan, track, drift and snap zoom become
  gentle moves across the panel (a push of 12%, a pan of 6% of the width); a rumble or shake judders it. Panels come in by the
  director's cut: a cross-fade, a smash through black, a flash through white, and a quick cross-fade when the speaker changes inside a shot.
- **The air and the light** over it: the land's weather (embers, snow, ash, motes, dust, rain, leaves) on a canvas of its own, the
  painting's own ALIVE life where it has one (the Battle Overlook's clouds, falls and fires on a vista), the darken and glow tints,
  fades in and out, the flash, a vignette, the chapter caption and the boss's title card.
- **The words** are in the standard ornate card at the foot (`.om`: the double brass rim, the slate), 17 px text (18 px shouted), the
  speaker's name in brass and their painted face in an arched brass frame beside the line (`speakerKey`: a hero's portrait cropped to
  its head, found from the picture, a herald's painting, a giver's face); the narrator's lines in italics with no face. Typed at the
  pace of their punctuation, ▾ when a tap goes on.
- **No pixel sprite is ever shown.** Where a painting is missing a plain stand-in takes its place until it lands: a land is its own
  parallax layers laid over the upright panel, blurred and dimmed (its colours, never its pixels); a foe is a dark horned shape against
  the light with burning eyes; the ruler the same shape with a crown and no eyes; the dialogue box shows a brass medallion with the
  speaker's initial. When a painting arrives it goes in `src/art/cine/` and is named in `paintedArt.ts`; nothing else changes.
- **Which player a film plays in** (the director, after the pilot: the stand-in foe read worse than the pixel orcs). Each film
  chooses for itself as it starts (`playsPainted` in `paintedRules.ts`, asked by `ScenePlayer.painted`): it plays painted only when
  every figure it shows (each panel's figures and each speaker's face, `figuresOf`) has its painting (`hasPainting` in `paintedArt.ts`).
  A land may still be its blurred stand-in. A film short of any figure plays in the old pixel player, and it switches by itself once
  its paintings are named in `paintedArt.ts`. **Today 296 of the 340 films a player can meet play painted** (`test/cine-painted.test.ts`
  holds the count): every kindred-pair tale, awakening, hero earned in play, oath, castle build and the forms of painted bosses. The 44
  that wait are the nine armies' marches, first bosses and first clears (27), the opening and the first loss (the ruler and the Orc
  Warlord), Gorrak, the Daily's Boar King, Mythic, Duchess's first fight, the War's end and ten bosses' second forms. Quest battles'
  and Eidolon chains' stories choose the same way (Askel's prologue, the Summoner and two heroes, plays painted). `PAINTED_SCENES` turns
  the painted player off for every film; `__game.scenes.style = 'painted'` or `'pixel'` forces one for tools (`'auto'` is the default).
- **Reduced motion**: the camera holds still, nothing tilts, every cut is a cross-fade, the words come whole, the air is still. A
  battery saver: fewer specks, the land dimmed instead of blurred, 30 frames a second (`FrameGate`).

## The pilot

The Orc Warband's march (`intro:orcs`) and its first boss (`boss:orcs`), every beat at 393 x 852, 360 x 780 and 412 x 915, old (pixel)
and new (painted): `docs/samples/cine-painted/<film>-<pixel|painted>-<n>-<width>.png`, with the contact sheets
`docs/samples/cine-painted/contact-393.png` (and `-360`, `-412`): each film's pixel row over its painted row. The painted ones under
reduced motion are `<film>-painted-calm-<n>-393.png`. `node tools/cine-painted/shots.mjs` takes them (and fails on a page error,
a page wider than the screen, a pixel canvas on a painted film, or a held finger that does not skip); `python3 tools/cine-painted/sheet.py`
lays out the sheet. The pilot uses the knight's portrait (painted) and stand-ins for the warcamp, the Orc Warlord, the Orc Grunt and the
Orc Chieftain: those four paintings are the first prompts. Under the per-film choice the pilot now **plays in the pixel player** until
its three foes are painted (the warcamp may stay a stand-in); its painted shots above show what it becomes.

As the game chooses (`--styles=auto`), `docs/samples/cine-painted/auto-393.png` (and `-360`, `-412`) has four films: Askel's chain
prologue (`chain_askel`, painted) and a kindred pair's tale (`bond_knight_peasant_1`, painted), then the pilot's two (pixel, for now).

## The audit

`node tools/cine-painted/audit.mjs` plays every film a player can meet through the painted rules and lists, for each, its directed shots,
its lines, its lands and which of its figures (panels and speakers' faces) are painted. The hidden Calamity's and the Last Stand's films
(14) are left out. Quest battles' and Eidolon chains' stories are made on the spot by the page and are not in the table; their speakers
are the givers (painted faces), heroes (portraits) and Eidolons (figures), with their lands as below.

**340 films.** Every figure is already painted in **296** of them (the heroes' portraits, the heralds, the Eidolons, the givers'
faces, Duchess's face): those need only their land. **29** are painted through and through today (the highlands' films whose cast is
all heroes). The films still short of a figure are the armies' (march, first boss, first clear), the opening and first loss (the
ruler), and a few firsts (Gorrak, the Daily's Boar King, Mythic, Duchess's first fight, the War's end).

| Family | Films | Shots (directed) | Lines | Every figure painted | Painted through |
|---|---|---|---|---|---|
| bond (kindred pairs) | 175 | 350 | 706 | 175 | 4 |
| awaken | 70 | 280 | 280 | 70 | 12 |
| form (a boss's second form) | 21 | 42 | 21 | 11 | 1 |
| earned (a hero earned in play) | 15 | 30 | 45 | 15 | 1 |
| intro (an army's march) | 9 | 72 | 45 | 0 | 0 |
| clear (an army's first clear) | 9 | 72 | 63 | 0 | 0 |
| oath / oath cut-in | 18 | 72 | 54 | 18 | 4 |
| firstBoss | 9 | 40 | 27 | 0 | 0 |
| castle | 7 | 49 | 49 | 7 | 7 |
| the opening, first loss, elite, Daily boss, Mythic, Duchess joins, War's end | 7 | 52 | 63 | 0 | 0 |

### Missing paintings: 54, grouped

1. **One painted backdrop per land: 16.** Only the highlands have one (the Battle Overlook). Missing, by the films that use them:
   warcamp (121), forest (34), volcano (23), dungeon (22), snow (20), desert (17), temple (12), shrine (10), graveyard (8), plains (8),
   forge (8), ruins (6), crystal (5), autumn (4), oasis (3), swamp (1). These sixteen finish 267 more films on their own.
2. **One painted figure per army warlord: 9.** Orc Warlord, Lich King, Boar King, Grove Spearlord, Minotaur Champion, Horned Ogre,
   Demon Lord, Oni King, Forge Titan (each in its march, its first clear, and some firsts).
3. **One per army first boss (mid-boss): 9.** Orc Chieftain, Bone Captain, Alpha Werewolf, Thorn Warden, Gorgon Queen, Shaman King,
   Devil Leader, Nine-Tailed Fox, Sapphire Colossus.
4. **One per army escort (the warlord's underling, who speaks the aside): 9.** Orc Grunt, Skeleton, White Werewolf, Grove Satyr,
   Minotaur, Ogre, Imp, Fox Spirit, Stone Golem.
5. **The elite Gorrak: 1.**
6. **The ruler: 10** (one per ruler the player can pick; the opening and the first loss show the player's own).

Key panels (a painting made for one moment rather than a land) are not needed by the rules as they stand; the opening's highlands is
the Battle Overlook. A painted title panel of the Last Keep for the opening's first shot would be the first of them (prompt K1).

The full table, a row a film (lands in bold are painted; "figures painted" counts the panels' and the faces' paintings):

| Scene | Family | Shots | Lines | Lands (painted / stand-in) | Figures painted | Figures missing |
|---|---|---|---|---|---|---|
| `opening` The Road Begins | starter | 11 | 15 | **highlands** | 4 | king, Orc Warlord |
| `firstLoss` A Matter of Geometry | firstLoss | 4 | 9 | **highlands** | 4 | king |
| `eliteMet` Unsolicited Stand-Up | elite | 10 | 8 | **highlands** | 2 | Gorrak |
| `dailyBoss` The Daily Bulletin | dailyBoss | 9 | 8 | **highlands** | 2 | Boar King |
| `mythicOpens` A Very Grand Helmet | mythic | 8 | 8 | volcano | 1 | Orc Warlord, Orc Grunt |
| `duchessJoins` An Unregistered Entry | duchessJoins | 3 | 6 | **highlands** | 2 | Orc Grunt |
| `intro:orcs` The Red Tusk Rides | intro | 8 | 5 | warcamp | 1 | Orc Grunt, Orc Warlord |
| `intro:undead` The Frozen Crown | intro | 8 | 5 | graveyard | 1 | Skeleton, Lich King |
| `intro:beasts` The Thundering Herd | intro | 8 | 5 | plains | 1 | White Werewolf, Boar King |
| `intro:wildwood` The Wood Remembers | intro | 8 | 5 | forest | 1 | Grove Satyr, Grove Spearlord |
| `intro:labyrinth` The Maze Comes Calling | intro | 8 | 5 | temple | 1 | Minotaur, Minotaur Champion |
| `intro:ogres` The Clans Come Down | intro | 8 | 5 | **highlands** | 1 | Ogre, Horned Ogre |
| `intro:infernal` Terms and Conditions | intro | 8 | 5 | volcano | 1 | Imp, Demon Lord |
| `intro:yokai` The Night Parade | intro | 8 | 5 | shrine | 1 | Fox Spirit, Oni King |
| `intro:golems` The Forge Wakes | intro | 8 | 5 | forge | 1 | Stone Golem, Forge Titan |
| `clear:orcs` Orc Warband: Routed | clear | 8 | 7 | warcamp | 3 | Orc Warlord, Orc Grunt |
| `clear:undead` Undead Legion: Taking a Number | clear | 8 | 7 | graveyard | 3 | Lich King, Skeleton |
| `clear:beasts` Beast Packs: Dispersed | clear | 8 | 7 | plains | 3 | Boar King, White Werewolf |
| `clear:wildwood` The Wildwood: Trimmed | clear | 8 | 7 | forest | 3 | Grove Spearlord, Grove Satyr |
| `clear:labyrinth` The Labyrinth: Solved | clear | 8 | 7 | temple | 3 | Minotaur Champion, Minotaur |
| `clear:ogres` Ogre Clans: Luncheon | clear | 8 | 7 | **highlands** | 3 | Horned Ogre, Ogre |
| `clear:infernal` Infernal Host: Appealed | clear | 8 | 7 | volcano | 3 | Demon Lord, Imp |
| `clear:yokai` Night Parade: Concluded | clear | 8 | 7 | shrine | 3 | Oni King, Fox Spirit |
| `clear:golems` Golem Forge: Cooling | clear | 8 | 7 | forge | 3 | Forge Titan, Stone Golem |
| `awaken:knight` Knight: Awakening | awaken | 4 | 4 | **highlands** | 3 | - |
| `awaken:samurai` Samurai: Awakening | awaken | 4 | 4 | forest | 3 | - |
| `awaken:kunoichi` Kunoichi: Awakening | awaken | 4 | 4 | snow | 3 | - |
| `awaken:archer` Archer: Awakening | awaken | 4 | 4 | desert | 3 | - |
| `awaken:wizard` Fire Wizard: Awakening | awaken | 4 | 4 | volcano | 3 | - |
| `awaken:peasant` Peasant: Awakening | awaken | 4 | 4 | dungeon | 3 | - |
| `awaken:ninjaMonk` Ninja Monk: Awakening | awaken | 4 | 4 | **highlands** | 3 | - |
| `awaken:wanderer` Wanderer: Awakening | awaken | 4 | 4 | forest | 3 | - |
| `awaken:lightningMage` Lightning Mage: Awakening | awaken | 4 | 4 | snow | 3 | - |
| `awaken:kitsune` Kitsune: Awakening | awaken | 4 | 4 | desert | 3 | - |
| `awaken:karasu` Karasu Tengu: Awakening | awaken | 4 | 4 | volcano | 3 | - |
| `awaken:yamabushi` Yamabushi Tengu: Awakening | awaken | 4 | 4 | dungeon | 3 | - |
| `awaken:werewolf` Werewolf: Awakening | awaken | 4 | 4 | **highlands** | 3 | - |
| `awaken:minotaur` Minotaur: Awakening | awaken | 4 | 4 | forest | 3 | - |
| `awaken:satyr` Satyr: Awakening | awaken | 4 | 4 | snow | 3 | - |
| `awaken:gorgon` Gorgon: Awakening | awaken | 4 | 4 | desert | 3 | - |
| `awaken:samuraiCommander` Samurai Commander: Awakening | awaken | 4 | 4 | volcano | 3 | - |
| `awaken:paladin` Paladin: Awakening | awaken | 4 | 4 | dungeon | 3 | - |
| `awaken:cleric` Cleric: Awakening | awaken | 4 | 4 | **highlands** | 3 | - |
| `awaken:druid` Druid: Awakening | awaken | 4 | 4 | forest | 3 | - |
| `awaken:barbarian` Barbarian: Awakening | awaken | 4 | 4 | snow | 3 | - |
| `awaken:ranger` Ranger: Awakening | awaken | 4 | 4 | desert | 3 | - |
| `awaken:warlock` Warlock: Awakening | awaken | 4 | 4 | volcano | 3 | - |
| `awaken:illusionist` Illusionist: Awakening | awaken | 4 | 4 | dungeon | 3 | - |
| `awaken:gunslinger` Gunslinger: Awakening | awaken | 4 | 4 | **highlands** | 3 | - |
| `awaken:shambler` Shambler: Awakening | awaken | 4 | 4 | forest | 3 | - |
| `awaken:rifleBot` Rifle Bot: Awakening | awaken | 4 | 4 | snow | 3 | - |
| `awaken:mercenary` Mercenary: Awakening | awaken | 4 | 4 | desert | 3 | - |
| `awaken:mummy` Mummy: Awakening | awaken | 4 | 4 | volcano | 3 | - |
| `awaken:buccaneer` Buccaneer: Awakening | awaken | 4 | 4 | dungeon | 3 | - |
| `awaken:wolfBard` Wolf Bard: Awakening | awaken | 4 | 4 | **highlands** | 3 | - |
| `awaken:beastmaster` Beastmaster: Awakening | awaken | 4 | 4 | forest | 3 | - |
| `awaken:kraken` Kraken Mate: Awakening | awaken | 4 | 4 | snow | 3 | - |
| `awaken:lancer` Lancer: Awakening | awaken | 4 | 4 | desert | 3 | - |
| `awaken:reaper` Reaper: Awakening | awaken | 4 | 4 | volcano | 3 | - |
| `awaken:timeWitch` Time Witch: Awakening | awaken | 4 | 4 | dungeon | 3 | - |
| `awaken:arcBlade` Arc Blade: Awakening | awaken | 4 | 4 | **highlands** | 3 | - |
| `awaken:dreadPirate` Dread Pirate: Awakening | awaken | 4 | 4 | forest | 3 | - |
| `awaken:siegeBot` Siege Bot: Awakening | awaken | 4 | 4 | snow | 3 | - |
| `awaken:priestess` High Priestess: Awakening | awaken | 4 | 4 | desert | 3 | - |
| `awaken:dragoon` Queen Dragoon: Awakening | awaken | 4 | 4 | volcano | 3 | - |
| `awaken:juggernaut` Juggernaut: Awakening | awaken | 4 | 4 | dungeon | 3 | - |
| `awaken:sage` Great Sage: Awakening | awaken | 4 | 4 | **highlands** | 3 | - |
| `awaken:demonSwordsman` Demon Swordsman: Awakening | awaken | 4 | 4 | forest | 3 | - |
| `awaken:tyrant` Tyrant: Awakening | awaken | 4 | 4 | snow | 3 | - |
| `awaken:vampireLord` Vampire Lord: Awakening | awaken | 4 | 4 | desert | 3 | - |
| `awaken:hemomancer` Hemomancer: Awakening | awaken | 4 | 4 | volcano | 3 | - |
| `awaken:nightstalker` Strigoi: Awakening | awaken | 4 | 4 | dungeon | 3 | - |
| `awaken:bloodGargoyle` Blood Gargoyle: Awakening | awaken | 4 | 4 | **highlands** | 3 | - |
| `awaken:dhampir` Dhampir: Awakening | awaken | 4 | 4 | forest | 3 | - |
| `awaken:warDrummer` War Drummer: Awakening | awaken | 4 | 4 | snow | 3 | - |
| `awaken:geomancer` Geomancer: Awakening | awaken | 4 | 4 | desert | 3 | - |
| `awaken:bellWarden` Bell Warden: Awakening | awaken | 4 | 4 | volcano | 3 | - |
| `awaken:falconer` Falconer: Awakening | awaken | 4 | 4 | dungeon | 3 | - |
| `awaken:banneret` Banneret: Awakening | awaken | 4 | 4 | **highlands** | 3 | - |
| `awaken:astralSphinx` Astral Sphinx: Awakening | awaken | 4 | 4 | forest | 3 | - |
| `awaken:mirageDancer` Mirage Dancer: Awakening | awaken | 4 | 4 | snow | 3 | - |
| `awaken:plagueDoctor` Plague Doctor: Awakening | awaken | 4 | 4 | desert | 3 | - |
| `awaken:bombardier` Bombardier: Awakening | awaken | 4 | 4 | volcano | 3 | - |
| `awaken:astrologer` Astrologer: Awakening | awaken | 4 | 4 | dungeon | 3 | - |
| `awaken:inquisitor` Inquisitor: Awakening | awaken | 4 | 4 | **highlands** | 3 | - |
| `awaken:seraph` Seraph: Awakening | awaken | 4 | 4 | forest | 3 | - |
| `awaken:corsairSurgeon` Corsair Surgeon: Awakening | awaken | 4 | 4 | snow | 3 | - |
| `awaken:harpooner` Harpooner: Awakening | awaken | 4 | 4 | desert | 3 | - |
| `awaken:seaReaver` Sea Reaver: Awakening | awaken | 4 | 4 | volcano | 3 | - |
| `awaken:vael` Eclipse Sovereign: Awakening | awaken | 4 | 4 | dungeon | 3 | - |
| `awaken:astrax` Last Star: Awakening | awaken | 4 | 4 | **highlands** | 3 | - |
| `awaken:ilyra` Unburied Saint: Awakening | awaken | 4 | 4 | forest | 3 | - |
| `awaken:orrun` Worldroot: Awakening | awaken | 4 | 4 | snow | 3 | - |
| `awaken:nyxara` Fateweaver: Awakening | awaken | 4 | 4 | desert | 3 | - |
| `castle:treasury` The Vault Arises | castle | 7 | 7 | **highlands** | 2 | - |
| `castle:barracks` The Bunks Arranged | castle | 7 | 7 | **highlands** | 2 | - |
| `castle:armoury` The Racks Assembled | castle | 7 | 7 | **highlands** | 2 | - |
| `castle:mageTower` The Spire Completed | castle | 7 | 7 | **highlands** | 2 | - |
| `castle:stable` The Stalls Partitioned | castle | 7 | 7 | **highlands** | 2 | - |
| `castle:library` The Shelves Plumbed | castle | 7 | 7 | **highlands** | 2 | - |
| `castle:chapel` The Belfry Mounted | castle | 7 | 7 | **highlands** | 2 | - |
| `form:orcWarlord` Orc Warlord: The Warlord Unchained | form | 2 | 1 | warcamp | 0 | Orc Warlord |
| `form:lichKing` Lich King: The Crown Unburied | form | 2 | 1 | graveyard | 0 | Lich King |
| `form:boarKing` Boar King: The Stampede Royal | form | 2 | 1 | plains | 0 | Boar King |
| `form:forestBoss3` Grove Spearlord: The Grove in Wrath | form | 2 | 1 | forest | 0 | Grove Spearlord |
| `form:minotaurChampion` Minotaur Champion: The Maze Made Flesh | form | 2 | 1 | temple | 0 | Minotaur Champion |
| `form:hornedOgre` Horned Ogre: The Crag Awake | form | 2 | 1 | **highlands** | 0 | Horned Ogre |
| `form:demonLord` Demon Lord: Clause Nine | form | 2 | 1 | volcano | 0 | Demon Lord |
| `form:oniKing` Oni King: The Thunder Drum | form | 2 | 1 | shrine | 0 | Oni King |
| `form:forgeTitan` Forge Titan: White-Hot | form | 2 | 1 | forge | 0 | Forge Titan |
| `form:calBoss1` Gorvak the Ashen: The Flaring Ember | form | 2 | 1 | volcano | 1 | - |
| `form:calBoss2` The Thorn Warden: The Briar Awake | form | 2 | 1 | forest | 1 | - |
| `form:calBoss3` Malphas: The Court Convened | form | 2 | 1 | dungeon | 1 | - |
| `form:calBoss4` Hrungar the Mountain: The Striding Crag | form | 2 | 1 | snow | 1 | - |
| `form:calBoss5` Vorgrath the Hellbringer: The Final Cinder | form | 2 | 1 | desert | 1 | - |
| `form:calBoss6` Karnok the Calamity: Beyond the Horizon | form | 2 | 1 | volcano | 1 | - |
| `form:nivraWyrm` Nivra: The Long Winter | form | 2 | 1 | snow | 1 | - |
| `form:aurelanLion` Aurelan: The Sun Comes Down | form | 2 | 1 | **highlands** | 1 | - |
| `form:voltaraGoddess` Voltara: The Arc Unbroken | form | 2 | 1 | crystal | 1 | - |
| `form:gormTitan` Gorm: The Hill Comes Down | form | 2 | 1 | ruins | 1 | - |
| `form:vaelkharKing` Vaelkhar: Torrent of Night | form | 2 | 1 | volcano | 1 | - |
| `form:warchief` The Warchief: The Warchief Unbowed | form | 2 | 1 | warcamp | 0 | Orc Chieftain |
| `oath:holyOrder` The Holy Order: Last Oath | oath | 6 | 5 | **highlands** | 5 | - |
| `oath:arcaneCouncil` The Arcane Council: Last Oath | oath | 6 | 5 | dungeon | 5 | - |
| `oath:shadowClan` The Shadow Clan: Last Oath | oath | 6 | 5 | forest | 5 | - |
| `oath:fleet` The Black Fleet: Last Oath | oath | 6 | 5 | snow | 5 | - |
| `oath:wildHunt` The Wild Hunt: Last Oath | oath | 6 | 5 | forest | 5 | - |
| `oath:nightParade` The Night Parade: Last Oath | oath | 6 | 5 | forest | 5 | - |
| `oath:ironVanguard` The Iron Vanguard: Last Oath | oath | 6 | 5 | **highlands** | 5 | - |
| `oath:dreadCourt` The Dread Court: Last Oath | oath | 6 | 5 | dungeon | 5 | - |
| `oath:bloodCourt` The Night Kin: Last Oath | oath | 6 | 5 | dungeon | 5 | - |
| `oathcut:holyOrder` The Holy Order: Last Oath (short) | oathcut | 2 | 1 | **highlands** | 1 | - |
| `oathcut:arcaneCouncil` The Arcane Council: Last Oath (short) | oathcut | 2 | 1 | dungeon | 1 | - |
| `oathcut:shadowClan` The Shadow Clan: Last Oath (short) | oathcut | 2 | 1 | forest | 1 | - |
| `oathcut:fleet` The Black Fleet: Last Oath (short) | oathcut | 2 | 1 | snow | 1 | - |
| `oathcut:wildHunt` The Wild Hunt: Last Oath (short) | oathcut | 2 | 1 | forest | 1 | - |
| `oathcut:nightParade` The Night Parade: Last Oath (short) | oathcut | 2 | 1 | forest | 1 | - |
| `oathcut:ironVanguard` The Iron Vanguard: Last Oath (short) | oathcut | 2 | 1 | **highlands** | 1 | - |
| `oathcut:dreadCourt` The Dread Court: Last Oath (short) | oathcut | 2 | 1 | dungeon | 1 | - |
| `oathcut:bloodCourt` The Night Kin: Last Oath (short) | oathcut | 2 | 1 | dungeon | 1 | - |
| `boss:orcs` The Chieftain’s Banner | firstBoss | 5 | 3 | warcamp | 1 | Orc Chieftain |
| `boss:undead` Fall In | firstBoss | 5 | 3 | graveyard | 1 | Bone Captain |
| `boss:beasts` The Moon Is Up | firstBoss | 4 | 3 | plains | 1 | Alpha Werewolf |
| `boss:wildwood` The Path Closes | firstBoss | 4 | 3 | forest | 1 | Thorn Warden |
| `boss:labyrinth` A Garden of Statues | firstBoss | 4 | 3 | temple | 1 | Gorgon Queen |
| `boss:ogres` Faces in the Smoke | firstBoss | 5 | 3 | **highlands** | 1 | Shaman King |
| `boss:infernal` Sulphur and Paperwork | firstBoss | 4 | 3 | volcano | 1 | Devil Leader |
| `boss:yokai` Nine Lanterns | firstBoss | 4 | 3 | shrine | 1 | Nine-Tailed Fox |
| `boss:golems` The Blue Vein | firstBoss | 5 | 3 | forge | 1 | Sapphire Colossus |
| `earned:vael` Vael, the Eclipse Sovereign | earned | 2 | 3 | ruins | 1 | - |
| `earned:astrax` Astrax, the Last Star | earned | 2 | 3 | crystal | 1 | - |
| `earned:ilyra` Ilyra, the Unburied Saint | earned | 2 | 3 | graveyard | 1 | - |
| `earned:orrun` Orrun, the Worldroot | earned | 2 | 3 | forest | 1 | - |
| `earned:nyxara` Nyxara, Queen of the Unwritten | earned | 2 | 3 | temple | 1 | - |
| `earned:werewolf` Werewolf Enlists | earned | 2 | 3 | forest | 1 | - |
| `earned:reaper` Reaper Enlists | earned | 2 | 3 | dungeon | 1 | - |
| `earned:demonSwordsman` Demon Swordsman Enlists | earned | 2 | 3 | volcano | 1 | - |
| `earned:samuraiCommander` Samurai Commander Enlists | earned | 2 | 3 | **highlands** | 1 | - |
| `earned:juggernaut` Juggernaut Enlists | earned | 2 | 3 | dungeon | 1 | - |
| `earned:dreadPirate` Dread Pirate Enlists | earned | 2 | 3 | snow | 1 | - |
| `earned:tyrant` Tyrant Enlists | earned | 2 | 3 | dungeon | 1 | - |
| `earned:timeWitch` Time Witch Enlists | earned | 2 | 3 | desert | 1 | - |
| `earned:dragoon` Queen Dragoon Enlists | earned | 2 | 3 | volcano | 1 | - |
| `earned:sage` Great Sage Enlists | earned | 2 | 3 | forest | 1 | - |
| `bond:knight\|peasant:1` Margaret | bond | 2 | 5 | plains | 2 | - |
| `bond:kunoichi\|samurai:1` Two Kinds of Quiet | bond | 2 | 4 | shrine | 2 | - |
| `bond:archer\|lightningMage:1` Who Hit It First | bond | 2 | 4 | **highlands** | 2 | - |
| `bond:wanderer\|wizard:1` A Map With No Edges | bond | 2 | 5 | autumn | 2 | - |
| `bond:cleric\|paladin:1` The Same Hymn | bond | 2 | 4 | temple | 2 | - |
| `bond:barbarian\|werewolf:1` Who Howled | bond | 2 | 5 | forest | 2 | - |
| `bond:rifleBot\|siegeBot:1` Calibration | bond | 2 | 4 | forge | 2 | - |
| `bond:karasu\|kitsune:1` Feathers and Foxfire | bond | 2 | 4 | shrine | 2 | - |
| `bond:knight\|paladin:1` Oaths, Compared | bond | 2 | 4 | warcamp | 2 | - |
| `bond:archer\|ranger:1` Fletching | bond | 2 | 5 | forest | 2 | - |
| `bond:ninjaMonk\|yamabushi:1` The Mountain Path | bond | 2 | 4 | **highlands** | 2 | - |
| `bond:samurai\|samuraiCommander:1` The Old Banner | bond | 2 | 4 | warcamp | 2 | - |
| `bond:cleric\|priestess:1` Two Prayers | bond | 2 | 4 | temple | 2 | - |
| `bond:druid\|satyr:1` The Grove Song | bond | 2 | 4 | forest | 2 | - |
| `bond:druid\|wolfBard:1` A Song for the Wood | bond | 2 | 4 | autumn | 2 | - |
| `bond:werewolf\|wolfBard:1` Full Moon Ballad | bond | 2 | 4 | graveyard | 2 | - |
| `bond:beastmaster\|minotaur:1` Not a Pet | bond | 2 | 4 | ruins | 2 | - |
| `bond:gorgon\|minotaur:1` The Labyrinth Remembers | bond | 2 | 4 | temple | 2 | - |
| `bond:buccaneer\|kraken:1` Old Sea Debts | bond | 2 | 4 | oasis | 2 | - |
| `bond:buccaneer\|dreadPirate:1` Two Flags | bond | 2 | 4 | desert | 2 | - |
| `bond:mercenary\|samuraiCommander:1` Paid in Respect | bond | 2 | 4 | warcamp | 2 | - |
| `bond:warlock\|wizard:1` Two Kinds of Fire | bond | 2 | 4 | crystal | 2 | - |
| `bond:demonSwordsman\|paladin:1` The Sword Remembers | bond | 2 | 4 | volcano | 2 | - |
| `bond:priestess\|reaper:1` The Last Rites | bond | 2 | 4 | graveyard | 2 | - |
| `bond:knight\|tyrant:1` An Oath and a Crown | bond | 2 | 4 | ruins | 2 | - |
| `bond:ranger\|werewolf:1` The Hunter and the Hunted | bond | 2 | 4 | forest | 2 | - |
| `bond:dreadPirate\|lancer:1` Boarding the Charge | bond | 2 | 4 | oasis | 2 | - |
| `bond:arcBlade\|gunslinger:1` Quickest Draw | bond | 2 | 4 | desert | 2 | - |
| `bond:cleric\|mummy:1` Unquiet Rest | bond | 2 | 4 | dungeon | 2 | - |
| `bond:illusionist\|timeWitch:1` Seen It Before | bond | 2 | 4 | temple | 2 | - |
| `bond:mummy\|shambler:1` Old Bones | bond | 2 | 4 | graveyard | 2 | - |
| `bond:demonSwordsman\|reaper:1` Two Edges | bond | 2 | 4 | volcano | 2 | - |
| `bond:sage\|timeWitch:1` The Long View | bond | 2 | 4 | temple | 2 | - |
| `bond:illusionist\|wizard:1` Real Fire | bond | 2 | 4 | crystal | 2 | - |
| `bond:tyrant\|warlock:1` Terms of Service | bond | 2 | 4 | ruins | 2 | - |
| `bond:gunslinger\|rifleBot:1` Trick Shots | bond | 2 | 4 | desert | 2 | - |
| `bond:dragoon\|lancer:1` Up and Through | bond | 2 | 4 | **highlands** | 2 | - |
| `bond:juggernaut\|siegeBot:1` Walls | bond | 2 | 4 | forge | 2 | - |
| `bond:kunoichi\|ninjaMonk:1` Quiet Feet | bond | 2 | 4 | shrine | 2 | - |
| `bond:peasant\|ranger:1` Snares and Supper | bond | 2 | 4 | plains | 2 | - |
| `bond:priestess\|sage:1` The Old Texts | bond | 2 | 4 | temple | 2 | - |
| `bond:kitsune\|yamabushi:1` Fox on the Mountain | bond | 2 | 4 | snow | 2 | - |
| `bond:arcBlade\|lightningMage:1` Spark | bond | 2 | 4 | crystal | 2 | - |
| `bond:gunslinger\|mercenary:1` Rates | bond | 2 | 4 | warcamp | 2 | - |
| `bond:lancer\|paladin:1` The Charge | bond | 2 | 4 | plains | 2 | - |
| `bond:barbarian\|juggernaut:1` Bigger | bond | 2 | 4 | snow | 2 | - |
| `bond:sage\|wanderer:1` Roads and Books | bond | 2 | 4 | autumn | 2 | - |
| `bond:beastmaster\|ranger:1` Tracks | bond | 2 | 4 | forest | 2 | - |
| `bond:karasu\|yamabushi:1` Two Tengu | bond | 2 | 4 | snow | 2 | - |
| `bond:druid\|kitsune:1` The Fox in the Grove | bond | 2 | 4 | forest | 2 | - |
| `bond:dragoon\|kraken:1` Sky and Sea | bond | 2 | 4 | oasis | 2 | - |
| `bond:ninjaMonk\|samurai:1` The Open Hand | bond | 2 | 4 | shrine | 2 | - |
| `bond:barbarian\|minotaur:1` Horns and Axes | bond | 2 | 4 | ruins | 2 | - |
| `bond:satyr\|shambler:1` The Dance | bond | 2 | 4 | swamp | 2 | - |
| `bond:juggernaut\|rifleBot:1` Covering Fire | bond | 2 | 4 | forge | 2 | - |
| `bond:knight\|peasant:3` Squire Margaret | bond | 2 | 5 | plains | 2 | - |
| `bond:kunoichi\|samurai:3` The Shadow at His Back | bond | 2 | 4 | shrine | 2 | - |
| `bond:archer\|lightningMage:3` Storm Arrow | bond | 2 | 4 | **highlands** | 2 | - |
| `bond:wanderer\|wizard:3` The Last Page | bond | 2 | 4 | autumn | 2 | - |
| `bond:cleric\|paladin:3` One Shield, One Prayer | bond | 2 | 4 | temple | 2 | - |
| `bond:barbarian\|werewolf:3` The Pack of Two | bond | 2 | 4 | forest | 2 | - |
| `bond:rifleBot\|siegeBot:3` Linked Systems | bond | 2 | 4 | forge | 2 | - |
| `bond:karasu\|kitsune:3` A Feather Returned | bond | 2 | 4 | shrine | 2 | - |
| `bond:knight\|paladin:3` A New Oath | bond | 2 | 5 | warcamp | 2 | - |
| `bond:archer\|ranger:3` The Shared Quiver | bond | 2 | 4 | forest | 2 | - |
| `vengeance:knight>peasant` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:peasant>knight` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:kunoichi>samurai` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:samurai>kunoichi` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:archer>lightningMage` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:lightningMage>archer` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:wanderer>wizard` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:wizard>wanderer` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:cleric>paladin` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:paladin>cleric` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:barbarian>werewolf` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:werewolf>barbarian` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:rifleBot>siegeBot` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:siegeBot>rifleBot` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:karasu>kitsune` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:kitsune>karasu` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:knight>paladin` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:paladin>knight` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:archer>ranger` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:ranger>archer` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:ninjaMonk>yamabushi` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:yamabushi>ninjaMonk` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:samurai>samuraiCommander` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:samuraiCommander>samurai` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:cleric>priestess` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:priestess>cleric` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:druid>satyr` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:satyr>druid` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:druid>wolfBard` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:wolfBard>druid` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:werewolf>wolfBard` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:wolfBard>werewolf` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:beastmaster>minotaur` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:minotaur>beastmaster` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:gorgon>minotaur` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:minotaur>gorgon` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:buccaneer>kraken` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:kraken>buccaneer` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:buccaneer>dreadPirate` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:dreadPirate>buccaneer` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:mummy>shambler` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:shambler>mummy` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:demonSwordsman>reaper` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:reaper>demonSwordsman` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:sage>timeWitch` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:timeWitch>sage` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:illusionist>wizard` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:wizard>illusionist` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:tyrant>warlock` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:warlock>tyrant` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:gunslinger>rifleBot` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:rifleBot>gunslinger` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:dragoon>lancer` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:lancer>dragoon` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:juggernaut>siegeBot` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:siegeBot>juggernaut` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:kunoichi>ninjaMonk` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:ninjaMonk>kunoichi` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:peasant>ranger` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:ranger>peasant` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:priestess>sage` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:sage>priestess` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:kitsune>yamabushi` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:yamabushi>kitsune` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:arcBlade>lightningMage` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:lightningMage>arcBlade` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:gunslinger>mercenary` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:mercenary>gunslinger` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:lancer>paladin` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:paladin>lancer` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:barbarian>juggernaut` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:juggernaut>barbarian` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:sage>wanderer` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:wanderer>sage` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:beastmaster>ranger` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:ranger>beastmaster` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:karasu>yamabushi` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:yamabushi>karasu` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:druid>kitsune` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:kitsune>druid` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:mercenary>samuraiCommander` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:samuraiCommander>mercenary` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:warlock>wizard` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:wizard>warlock` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:demonSwordsman>paladin` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:paladin>demonSwordsman` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:priestess>reaper` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:reaper>priestess` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:knight>tyrant` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:tyrant>knight` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:ranger>werewolf` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:werewolf>ranger` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:dreadPirate>lancer` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:lancer>dreadPirate` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:arcBlade>gunslinger` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:gunslinger>arcBlade` Vengeance: For You | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:cleric>mummy` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:mummy>cleric` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:illusionist>timeWitch` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:timeWitch>illusionist` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:dragoon>kraken` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:kraken>dragoon` Vengeance: A Debt Paid | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:ninjaMonk>samurai` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:samurai>ninjaMonk` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:barbarian>minotaur` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:minotaur>barbarian` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:satyr>shambler` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:shambler>satyr` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:juggernaut>rifleBot` Vengeance: It Is Done | bond | 2 | 4 | warcamp | 2 | - |
| `vengeance:rifleBot>juggernaut` Vengeance: Quiet Now | bond | 2 | 4 | warcamp | 2 | - |
| `warEnd` The War’s End | warEnd | 7 | 9 | warcamp | 4 | Orc Warlord |


## CINE-BACKDROPS: a film set in a painted place

A film can name the painted place it is set in (`Scene.place`); the painted player then shows that painting behind every panel,
with its own ALIVE life on the wide views, in place of the land's (`landAt` gives `place:<id>`; `paintedArt.ts` `PLACES`). The pixel
player keeps the land, so a film playing pixel looks as before. The places are the paintings the game already has that a film is
actually set in (`PAINTED_PLACES`):

- **The Summoning Sanctum** (`src/art/hall/sanctum.png`): the six Eidolon chains' prologues (Askel, Nivra, Aurelan, Voltara, Gorm,
  Vaelkhar), told by the Summoner in the Sanctum (they were on the temple's blurred layers).
- **The throne hall** (`src/art/castle-remake/throne-hall.webp`): "The Appeal" (the Tyrant's tale, "the throne room, the court in
  session") and "The Usurper at the Door" (the royal quest, "the great hall"), before and after each fight.

**Ten films gained a painted place; eight show it today.** The six prologues and the two films after a court fight play painted.
The two before them (Gorm the Appellant and the Usurper are foes not painted yet) play pixel until their foes are, and then show
the hall by themselves. `test/cine-painted.test.ts` holds both counts. The contact sheet of the eight, every beat at 393 x 852:
`docs/samples/cine-painted/places-393.png`.

Looked at and left: the camp's overlook already backs every highlands film (the opening, the first loss, the castle builds); the
castle courtyard (`castle-remake/courtyard.webp`) is a layout, not a painting; the tavern, the Spell study, the Dark Council, the
altar's and the rift's sanctuaries and the crown terraces have no film set in them (the Unwritten Library is a crystal hall of
endless shelves, not the study; the vengeance and War's end films are at the war camp, not the Council's table).

## CINE-WIRE: the paintings are in

The 55 paintings of `cine-painted-art-prompts.md` landed (the owner's PR #725, `art-source/cine/`) and are wired: each converted to WebP
at quality 85 at its own 1024 x 1536 (`src/art/cine/`, 24 MB in all; the lands and the Last Keep's panel full paintings, the foes and
rulers cutouts with their alpha kept), imported in `render/paintedArt.ts` (`LANDS`, `FOES`, `RULERS`, and the Last Keep in `PLACES`), so
the build bundles each as a file and lists it in the service worker (all 55 are in `sw.js`), and credited in CREDITS.md. Their rows in
`docs/art-needed.md` moved to Done.

- **Every one of the 340 films a player can meet now plays painted** (`node tools/cine-painted/audit.mjs`: no land, foe or ruler
  without a painting; `test/cine-painted.test.ts` reads the files and holds it at 340, and keeps the old 296 as the rule's check). No
  film waits. The stand-ins stay only for a figure added later without its painting, which would play pixel until it has one.
- **The opening opens on the Last Keep's title panel**: a shot can now name a painted place for itself alone (`Shot.place`; `landAt`
  asks the shot's own place first), and the opening's first shot is set at `lastKeep`; the rest of the opening is on the highlands.
- **The ruler** is the player's own (`RULERS[settings().ruler]`), so the opening and the first loss show whichever of the ten is chosen.
- Contact sheet at 393 x 852, every beat, as the game chooses: `docs/samples/cine-painted/wired-393.png` (the pilot's two films, the
  opening, the first loss and the Orc Warband's first clear; all painted). The "phone working hard" notice in a few frames is the
  cool-mode toast fired by the headless browser's software drawing, not part of the films.
<<<<<<< HEAD

### The band at the top (the king builder's report)

KING-FIRST 7's shots (`docs/samples/king-first-7/story-*.webp` on its branch) showed a blank block over the top of a story film's picture
on the lands without a painted panel. Those frames are the old pixel player's (the films fell back to it then, their rulers and foes
not yet painted); with the paintings wired they play painted. It could not be made to happen again on this branch in either player.
`node tools/cine-painted/bands.mjs` now checks it: one film on each of the seventeen lands, every beat, in the painted player with the
lands' paintings and again with every land forced to its stand-in (`__game.scenes.standIns = true`, tools only: the fallback for a land
without a painting), at 393 x 852, 360 x 780 and 412 x 915, failing on a flat white row across the top third of the picture. **588
frames, no band.** (A flat black row is only noted: the shrine's night sky, blurred in its stand-in, is that dark and even; six frames.)
The stand-ins' first wides: `docs/samples/cine-painted/standins-393.png`.
=======
>>>>>>> origin/main
