# Music needed

This file is written by `node tools/music-redo/doc.mjs` from `src/render/musicPlan.json` and `music-source/sources.json`: edit those,
not this file. The owner is redoing the whole score ("I'm not feeling it") with **human-composed music under licences fit for a commercial
game on Google Play**: CC0 first, then CC-BY (credited on the Credits page and in CREDITS.md), never NC or ND (and, to be safe, never
share-alike or GPL). Each track below replaces one or more of the old ones by name as it lands; until a track lands, the old one keeps
playing. The builders' note is `docs/notes/music-redo.md`.

## How to choose (for the owner and the director)

1. `node tools/music-redo/fetch.mjs` downloads every candidate (its page's licence checked again), `node tools/music-redo/candidates.mjs`
   makes each into what the game would play (the loop it would loop, or the sting), and `npm run web && node tools/music-redo/listen.mjs`
   serves the listening page: each track's candidates beside the old track, each with Play, Seam (the loop's end running into its start
   again) and its licence.
2. Pick one per track (or none: a gap). Prefer one or two composers across the set, so the score sounds like one game.
3. A builder lands the pick: copies its source to `music-source/<track>.<ext>`, runs `node tools/music-redo/ingest.mjs <track>`, and, for a
   CC-BY or OGA-BY pick, adds its credit to `CREDITS.md` and the in-game Credits page (`src/data/credits.ts`) in the same change.

## The score's sound

dark gothic fantasy, orchestral with choir: rich low strings, horns and brass, timpani and war drums, wordless choir, cathedral reverb; human-composed and instrumental.

## The list

Priority 1: heard all the time; 2: heard often; 3: heard now and then.

| Priority | Track | File name | Length | Loop or once | Status | Plays for (old tracks) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **The Last Keep (Home)** | `camp` | 2:30 | Loop | 3 candidates | `camp`, `tavern` |
| 1 | **Hold the Line (Battle)** | `battle` | 2:30 | Loop | 3 candidates | `battle` |
| 1 | **The Warlord Comes (Boss)** | `boss` | 2:00 | Loop | 3 candidates | `boss` |
| 1 | **War Council (Deploy)** | `deploy` | 2:00 | Loop | 3 candidates, likely a gap | `deploy` |
| 1 | **The Field Is Ours (Victory)** | `victory` | 0:12 | Once | 3 candidates | `victory` |
| 1 | **The Keep Falls (Defeat)** | `defeat` | 0:12 | Once | 3 candidates | `defeat` |
| 1 | **Banners Raised (Triumph)** | `triumph` | 1:30 | Loop | 3 candidates | `triumph` |
| 2 | **The Calamity's Shadow (Dark Map)** | `calmap` | 2:00 | Loop | 3 candidates | `calmap`, `tower` |
| 2 | **Prologue of the Last Keep (Opening)** | `opening` | 1:30 | Loop | 3 candidates | `opening` |
| 2 | **Embers of the Fallen (Solemn)** | `solemn` | 1:30 | Loop | 3 candidates | `solemn` |
| 2 | **Mischief in the Keep (Wry)** | `comic` | 1:15 | Loop | 3 candidates | `comic` |
| 2 | **Something Stirs (Suspense)** | `spire` | 1:15 | Loop | 3 candidates | `spire` |
| 2 | **When the Last Banner Falls (War's End)** | `warend` | 2:00 | Loop | 3 candidates | `warend` |
| 3 | **Herald of Ash (First Herald)** | `gorvak` | 1:15 | Loop | 3 candidates | `gorvak` |
| 3 | **Thorns and Shadow (Heralds II and III)** | `herald2` | 1:15 | Loop | 3 candidates | `herald2`, `herald3` |
| 3 | **Iron and Ruin (Heralds IV and V)** | `herald4` | 1:15 | Loop | 3 candidates | `herald4`, `herald5` |
| 3 | **The Last Herald (Karnok)** | `herald6` | 1:30 | Loop | 3 candidates | `herald6` |

17 tracks replace the 21 the game has today (the heralds go from six to four: two pairs share one, and the
old tavern and tower themes are no longer needed on their own).

## The tracks and their candidates

### The Last Keep (Home) (`camp`, priority 1)

- **Plays:** The home screen and every tab of it: the camp, the Castle map, Heroes, the War Room, the summoning, the hall, the shop. The music a player hears most.
- **Mood:** Warm but wary: a fire in the hall while the siege waits outside. Hopeful, a little melancholy, never sleepy.
- **Brief:** Warm, wistful home theme for a besieged castle at dusk: solo cello or strings over harp, horns and soft choir answering, gentle drum. Around 80 to 90 BPM, minor with a lift to major, medium-low energy, steady pulse.
- **Length:** loops (any length from about 1:15: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `camp-1` **lead** | [Peaceful Place](https://opengameart.org/content/peaceful-place) | Alexandr Zhelanov | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Zhelanov's peaceful medieval town theme | loop 0:48 (ends match 0.69) |
| `camp-2` | [Campaign (More music inside)](https://opengameart.org/content/campaign-more-music-inside) | Alexandr Zhelanov | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Zhelanov's castle theme from his RPG campaign set | loop 0:29 (ends match 0.51) |
| `camp-3` | [Medieval: Exploration](https://opengameart.org/content/medieval-exploration) | RandomMind | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | a calm medieval menu and exploration theme, CC0 | loop 1:41 (ends match 0.336) |

### Hold the Line (Battle) (`battle`, priority 1)

- **Plays:** Every fight: every wave of an army run, the Daily, the Weekly Trial, a quest, the Last Stand, a Calamity spot. It plays on unbroken from wave to wave and through the breaks between them.
- **Mood:** Driving, heroic, under pressure: the party holding the line. Exciting but never shrill: it sits under the fight's own sounds for minutes at a time.
- **Brief:** Heroic, relentless battle music under pressure: unison horns and trombones over a galloping low-string ostinato, taiko and timpani, choir stabs. Around 120 to 140 BPM, minor, high and even energy with no quiet middle (it plays for minutes under the fight).
- **Length:** loops (any length from about 1:15: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `battle-1` **lead** | [You won the battle but not the war](https://opengameart.org/content/you-won-the-battle-but-not-the-war) | Alexandr Zhelanov | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Zhelanov's battle loop theme | loop 0:48 (ends match 0.85) |
| `battle-2` | [Darkness March](https://opengameart.org/content/darkness-march) | Alexandr Zhelanov | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Zhelanov's epic dark orchestral march | loop 1:59 (ends match 0.507) |
| `battle-3` | [Determined Pursuit (epic orchestra loop)](https://opengameart.org/content/determined-pursuit-epic-orchestra-loop) | Emma_MA | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | frantic strings, horns and drums, made as a loop, CC0 | loop 0:54 (ends match 1) |

**Note:** The lead loops cleanly but is short (48 s) for music that plays for minutes; Determined Pursuit (CC0) loops perfectly (54 s) and is the alternative.

### The Warlord Comes (Boss) (`boss`, priority 1)

- **Plays:** A boss's wave in any battle (it takes over from the battle track for that wave, then gives way back to it); a boss's entrance lands on it.
- **Mood:** The same fight, heavier and darker: dread, weight and fury.
- **Brief:** The battle music heavier and darker: huge low brass, full choir, pounding war drums, hammering strings, perhaps organ and anvils. Around 130 to 150 BPM, minor, very high and relentless energy, menacing.
- **Length:** loops (any length from about 1:00: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `boss-1` **lead** | [Uncatchable](https://opengameart.org/content/uncatchable) | Alexandr Zhelanov | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Zhelanov's dark epic track | loop 1:33 (ends match 0.972) |
| `boss-2` | [Clash Defiant](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600003) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod's battle music: war horn, brass, choir | loop 2:00 (ends match 0.754) |
| `boss-3` | [Boss Battle Music](https://opengameart.org/content/boss-battle-music) | Juhani Junkala (SubspaceAudio) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | an epic boss battle in the God of War manner, seamlessly looping, CC0 | loop 1:49 (ends match 0.545) |

### War Council (Deploy) (`deploy`, priority 1)

- **Plays:** The board before a battle: placing heroes, merging, choosing spells, before the first wave. The War Council's moments before marching.
- **Mood:** Tense planning: maps on the table, the enemy near. Focused and quietly building, not yet fighting.
- **Brief:** Tense war-council underscore: muted horns, low winds, pizzicato strings, a ticking snare and a low drone, a distant war drum. Around 90 to 110 BPM, minor or Dorian, medium-low energy that never climaxes.
- **Length:** loops (any length from about 1:00: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `deploy-1` | [Dark Quest](https://opengameart.org/content/dark-quest) | Alexandr Zhelanov | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Zhelanov's Diablo-style dark quest theme | loop 1:59 (ends match 0.416) |
| `deploy-2` **lead** | [Crusade](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100884) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod's dark, sombre travelling music for a game | loop 2:39 (ends match 0.381) |
| `deploy-3` | [Medieval Standoff](https://opengameart.org/content/medieval-standoff) | Umplix | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | a tense medieval standoff, CC0 | loop 0:21 (ends match 0) |

**Note:** A likely gap: none of the three loops cleanly by the measures (their ends match 0.42, 0.38 and 0: Medieval Standoff is a 24 s piece too short to find a loop in). Crusade is the lead on fit alone; if it does not hold up by ear, this is the track for an open model (ACE-Step or Stable Audio Open) or a further search.

### The Field Is Ours (Victory) (`victory`, priority 1)

- **Plays:** Once, the moment a battle is won (it leads into the Triumph loop under the results).
- **Mood:** A short burst of glory.
- **Brief:** A short burst of glory as a battle is won: brass and choir, cymbal swell, timpani roll, ending on a bright held major chord that rings out. 8 to 15 seconds.
- **Length:** plays once, about 0:12.

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `victory-1` **lead** | [fanfare](https://opengameart.org/content/fanfare-2) | Alexandr Zhelanov | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Zhelanov's grand orchestral fanfare | sting 12.0 s |
| `victory-2` | [Medieval: Victory Theme](https://opengameart.org/content/medieval-victory-theme) | RandomMind | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | a medieval victory theme, CC0 | sting 15.2 s |
| `victory-3` | [The Curtain Rises](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500011) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod's short brass fanfare | sting 14.9 s |

### The Keep Falls (Defeat) (`defeat`, priority 1)

- **Plays:** Once, when a battle is lost for good.
- **Mood:** Loss, but not despair: a sombre bow, a promise to return.
- **Brief:** A sombre bow as a battle is lost: a sorrowful horn and low strings, a choir sigh, a last tolling bell, ending on a dark held minor chord. 8 to 15 seconds.
- **Length:** plays once, about 0:12.

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `defeat-1` | [Medieval: Defeat Theme](https://opengameart.org/content/medieval-defeat-theme) | RandomMind | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | a medieval and fantasy defeat theme, CC0 | sting 14.1 s |
| `defeat-2` **lead** | [Death of Kings](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100876) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod's brass piece of remembrance (its opening, cut short) | sting 17.0 s |
| `defeat-3` | [Credits/ Game Over (Short Loop)](https://opengameart.org/content/credits-game-over-short-loop) | Umplix | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | a short game-over loop, CC0 | sting 16.9 s |

### Banners Raised (Triumph) (`triumph`, priority 1)

- **Plays:** Under the results after a won battle; the victory and clear story scenes, an oath, a hero earned.
- **Mood:** Pride and relief: banners up, the keep stands. Celebratory but calm enough to sit under a results screen.
- **Brief:** Proud, warm hall theme under the results of a win: broad strings and horns, warm choir, bells, a steady processional drum. Around 90 to 100 BPM, major, medium energy, calm enough to sit under a screen of words.
- **Length:** loops (any length from about 0:45: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `triumph-1` | [For the king](https://opengameart.org/content/for-the-king) | Alexandr Zhelanov | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Zhelanov's epic medieval theme | loop 2:44 (ends match 0.83) |
| `triumph-2` **lead** | [Heroes Theme](https://opengameart.org/content/heroes-theme) | Alexandr Zhelanov | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Zhelanov's orchestral heroic motif | loop 1:01 (ends match 0.926) |
| `triumph-3` | [Forgotten Victory](https://opengameart.org/content/forgotten-victory) | yd | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | a slow victory march, CC0 | loop 2:58 (ends match 0.667) |

### The Calamity's Shadow (Dark Map) (`calmap`, priority 2)

- **Plays:** The Calamity's map between its fights, the Last Hold's table, and the old tower map.
- **Mood:** Ominous and vast: a cursed land with something watching. Slow dread, exploration.
- **Brief:** Ominous exploration over a cursed map: distant low brass, whispering choir, a deep drone, slow strings, eerie bowed metal, a heartbeat drum. Around 60 to 80 BPM, minor, low-medium energy, no climax.
- **Length:** loops (any length from about 1:00: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `calmap-1` | [Mystery Manor](https://opengameart.org/content/mystery-manor) | Alexandr Zhelanov | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Zhelanov's dark minimal theme | loop 0:32 (ends match 0.356) |
| `calmap-2` **lead** | [Oppressive Gloom](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100885) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod's moody dark death march, made to loop | loop 2:08 (ends match 0.653) |
| `calmap-3` | [Dark Castle - Part I](https://opengameart.org/content/dark-castle-part-i) | Umplix | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | an ominous dark castle theme, CC0 | loop 1:32 (ends match 0.881) |

### Prologue of the Last Keep (Opening) (`opening`, priority 2)

- **Plays:** The opening story film (the start of a new save).
- **Mood:** Legend and scale: the story begins. Mysterious, then heroic.
- **Brief:** The legend begins: a mysterious opening (solo voice or harp) growing with strings, horns and choir to a noble, heroic swell. Around 70 to 90 BPM, minor to major, rising energy.
- **Length:** loops (any length from about 0:45: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `opening-1` **lead** | [Rise of Spirit](https://opengameart.org/content/rise-of-spirit) | Alexandr Zhelanov | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Zhelanov's epic trailer and menu theme | loop 1:05 (ends match 0.696) |
| `opening-2` | [Inevitability](https://opengameart.org/content/inevitability) | Alexandr Zhelanov | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Zhelanov's epic story track | loop 2:05 (ends match 0.628) |
| `opening-3` | [Unexplored (short ver.) [Orchestra Music]](https://opengameart.org/content/unexplored-short-ver-orchestra-music) | TAD | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | an orchestral title theme, CC0 | loop 0:22 (ends match 0) |

**Note:** Unexplored (TAD) is a 39 s piece too short to find a loop in; it would play as written and repeat.

### Embers of the Fallen (Solemn) (`solemn`, priority 2)

- **Plays:** The quiet story scenes: a hero's awakening, the act scenes between chapters, losses and remembrance.
- **Mood:** Reverent and sad, with a glow of hope.
- **Brief:** Reverent elegy for awakenings and remembrance: solo cello, soft choir, string pads, low organ, a distant bell. Around 60 to 70 BPM, minor, low and intimate energy.
- **Length:** loops (any length from about 0:45: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `solemn-1` **lead** | [Rejected](https://opengameart.org/content/rejected) | Alexandr Zhelanov | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Zhelanov's sad epic track | loop 1:13 (ends match 0.842) |
| `solemn-2` | [Laments of the War](https://opengameart.org/content/laments-of-the-war) | Cethiel | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | an orchestral lament of war, CC0 | loop 2:42 (ends match 0.615) |
| `solemn-3` | [Fantasy: Lament for a Warrior's Soul](https://opengameart.org/content/fantasy-lament-for-a-warriors-soul) | RandomMind | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | a sad fantasy lament for a fallen warrior, CC0 | loop 2:13 (ends match 0.675) |

### Mischief in the Keep (Wry) (`comic`, priority 2)

- **Plays:** The lighter story scenes: the first loss's wry talk, the Duchess joining, the castle scenes.
- **Mood:** Wry and playful, dark fantasy with a grin: a sneaking, tongue-in-cheek march.
- **Brief:** Wry, playful dark-fantasy scherzo: staccato bassoon, pizzicato strings, harpsichord or lute, clarinet trills, light tambourine. Around 100 to 120 BPM, minor, bouncy medium energy.
- **Length:** loops (any length from about 0:38: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `comic-1` **lead** | [WTF! Ghost!](https://opengameart.org/content/wtf-ghost) | Alexandr Zhelanov | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Zhelanov's tongue-in-cheek ghost theme | loop 0:45 (ends match 0.786) |
| `comic-2` | [Pippin the Hunchback](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400005) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod's bouncy, mysterious medieval jig | loop 1:55 (ends match 0.704) |
| `comic-3` | [Medieval: Minstrel Dance](https://opengameart.org/content/medieval-minstrel-dance) | RandomMind | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | a medieval minstrel dance, looped, CC0 | loop 0:28 (ends match 0.323) |

### Something Stirs (Suspense) (`spire`, priority 2)

- **Plays:** Suspense scenes: an elite's first meeting, the Daily's boss of the day, the spire scenes.
- **Mood:** Suspense and mystery: a threat sensed before it is seen.
- **Brief:** Suspense, a threat sensed before it is seen: tremolo strings, muted horn, a low pulsing drum, glassy harp, whispered choir swells. Around 80 to 100 BPM, Phrygian or minor, tense medium energy, no climax.
- **Length:** loops (any length from about 0:38: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `spire-1` | [Full of memories](https://opengameart.org/content/full-of-memories) | Alexandr Zhelanov | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Zhelanov's thriller theme, nearly loopable | loop 0:57 (ends match 0.281) |
| `spire-2` **lead** | [Interloper](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100401) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod's dark, eerie suspense cue that builds | loop 2:24 (ends match 0.522) |
| `spire-3` | [Kokopelli's Graveyard Theme](https://opengameart.org/content/kokopellis-graveyard-theme) | CleytonKauffman | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | an ominous graveyard and haunted-church theme, CC0 | loop 0:48 (ends match 0.617) |

**Note:** Full of memories loops poorly (ends match 0.28).

### When the Last Banner Falls (War's End) (`warend`, priority 2)

- **Plays:** The Nemesis War's end: the scene after the Last Hold falls and the Council's end card.
- **Mood:** The main theme told as an ending: bittersweet, earned, grand.
- **Brief:** The war ends: bittersweet and grand, the full orchestra and choir, then tender on a solo horn, rising again. Around 70 to 80 BPM, major with minor shadows, medium-high energy.
- **Length:** loops (any length from about 1:00: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `warend-1` | [Return](https://opengameart.org/content/return) | Alexandr Zhelanov | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Zhelanov's epic film theme | loop 1:18 (ends match 0.634) |
| `warend-2` **lead** | [Long Road Ahead](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100588) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod: the aftermath of a battle between good and evil, ending in triumph | loop 1:08 (ends match 0.666) |
| `warend-3` | [Gladiator's Lament - Epic Tragic Music](https://opengameart.org/content/gladiators-lament-epic-tragic-music) | Sorth | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | an epic, tragic lament, CC0 | loop 0:29 (ends match 0.966) |

### Herald of Ash (First Herald) (`gorvak`, priority 3)

- **Plays:** The Calamity opening, its first herald Gorvak the Ashen, and the villains' arrival scenes.
- **Mood:** A villain arrives: fire, threat, a swagger of menace.
- **Brief:** A villain arrives in fire and ash: menacing low brass, roaring choir, pounding drums, low strings. Around 100 BPM, minor, high menacing energy.
- **Length:** loops (any length from about 0:38: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `gorvak-1` **lead** | [Corruption](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600004) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod's dark war-horn and choir battle loop | loop 2:24 (ends match 0.722) |
| `gorvak-2` | [Confrontation](https://opengameart.org/content/confrontation-0) | Alexandr Zhelanov | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Zhelanov's epic medieval confrontation (its version without voice) | loop 1:40 (ends match 0.555) |
| `gorvak-3` | [Project Mass(Cinematic)](https://opengameart.org/content/project-masscinematic) | Umplix | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | a cinematic villain's theme, CC0 | loop 2:06 (ends match 0.636) |

**Note:** Project Mass's seam steps hard (0.14): hear it before choosing it.

### Thorns and Shadow (Heralds II and III) (`herald2`, priority 3)

- **Plays:** The Calamity's second and third heralds: the Thorn Warden and Malphas.
- **Mood:** Uncanny, creeping, cruel: thorns and shadow magic.
- **Brief:** Uncanny, creeping cruelty, thorns and shadow: bass clarinet, col legno strings, horns, dissonant choir, bowed cymbal, low taiko. Around 90 to 100 BPM, minor, medium-high sinister energy.
- **Length:** loops (any length from about 0:38: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `herald2-1` **lead** | [Leshy](https://opengameart.org/content/leshy) | Alexandr Zhelanov | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Zhelanov's Leshy, the living-tree spirit of Slavic folklore: the Thorn Warden | loop 1:30 (ends match 0.836) |
| `herald2-2` | [Witch Hunt](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100444) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod's dark, unnerving orchestral piece | loop 1:39 (ends match 0.566) |
| `herald2-3` | [Mystery Forest](https://opengameart.org/content/mystery-forest) | Alexandr Zhelanov | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Zhelanov's mysterious forest city | loop 3:02 (ends match 0.704) |

### Iron and Ruin (Heralds IV and V) (`herald4`, priority 3)

- **Plays:** The Calamity's fourth and fifth heralds: Hrungar and Vorgrath.
- **Mood:** Brutal weight: iron, giants, ruin.
- **Brief:** Brutal weight of iron and ruin: hammered low brass, male choir, anvils, huge war drums, driving low strings. Around 110 to 130 BPM, minor, heavy high energy.
- **Length:** loops (any length from about 0:38: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `herald4-1` | [Crusade - Heavy Industry](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1800022) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod's heavy brass and anvils | loop 1:52 (ends match 0.515) |
| `herald4-2` **lead** | [Volatile Reaction](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400039) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod's blasting brass and pounding percussion | loop 1:46 (ends match 0.862) |
| `herald4-3` | [Epic Trial](https://opengameart.org/content/epic-trial) | Eldritch Grim | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | an epic, heavy trial theme, CC0 | loop 0:36 (ends match 0.516) |

### The Last Herald (Karnok) (`herald6`, priority 3)

- **Plays:** The Calamity's last herald, Karnok, before its final fight.
- **Mood:** The final threat: apocalyptic, regal, time itself against the keep.
- **Brief:** The last herald, apocalyptic and regal: pipe organ, full choir, low brass, ticking percussion, swirling strings. Around 80 to 90 BPM, minor, very high energy.
- **Length:** loops (any length from about 0:45: the game cuts its own loop).

| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
| `herald6-1` **lead** | [Final Count](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100657) | Kevin MacLeod | [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) | MacLeod's epic funeral march: choir, pipe organ, orchestra | loop 3:15 (ends match 0.531) |
| `herald6-2` | [The Final Boss(Cutscene)](https://opengameart.org/content/the-final-bosscutscene) | Umplix | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | a final boss's cutscene theme, CC0 | loop 1:44 (ends match 1) |
| `herald6-3` | [A Darkness Opus](https://opengameart.org/content/a-darkness-opus) | Alexandr Zhelanov | [OGA-BY 3.0](https://static.opengameart.org/OGA-BY-3.0.txt) | Zhelanov's ten-minute Diablo-style dark opus | loop 2:21 (ends match 0.669) |

## Today's music (what each new track replaces)

| Old track | Where it plays now | Mood | Loop or once | New track |
| --- | --- | --- | --- | --- |
| `camp` | The home screen and all its tabs (camp, Castle map, Heroes, War Room, summoning, hall, shop) | Warm, wistful gothic town theme | Loop | `camp` |
| `tavern` | Nowhere now (the tavern became a camp tab; its place still names it) | Lighter town theme | Loop | `camp` |
| `deploy` | The board before and between fights (placing, merging, spells) | Tense planning | Loop | `deploy` |
| `battle` | Every fight, unbroken wave to wave: armies, the Daily, the Trial, quests, the Last Stand, Calamity spots | Heroic, driving: the main theme | Loop (4-bar intro once) | `battle` |
| `boss` | A boss's wave (crossfades in, back to `battle` after); a boss entrance's impact | The main theme, heavier and faster | Loop (intro once) | `boss` |
| `victory` | Once, as a battle is won (leads into `triumph`) | Fanfare | Once | `victory` |
| `defeat` | Once, as a battle is lost for good | Sombre sting | Once | `defeat` |
| `triumph` | Under the results of a won battle; the victory, clear, oath and hero-earned scenes; the Calamity's end | Proud, warm | Loop | `triumph` |
| `calmap` | The Calamity's map; the Last Hold's table | Dark, ominous | Loop | `calmap` |
| `tower` | The old tower map (a climb can no longer be started: only an old save's map) | Mysterious ascent | Loop | `calmap` |
| `opening` | The opening story film | Legend, scale | Loop (until the scene ends) | `opening` |
| `solemn` | Fourteen quiet story scenes: awakenings, the act scenes, remembrance | Reverent, sad | Loop | `solemn` |
| `comic` | The first loss's scene, the Duchess joining, the castle scenes | Wry, playful | Loop | `comic` |
| `spire` | An elite's first meeting, the Daily's boss, the spire scenes | Suspense | Loop | `spire` |
| `warend` | The Nemesis War's end scene and the Council's end card | The main theme as an ending | Loop | `warend` |
| `gorvak` | The Calamity opening; Gorvak the Ashen; villain arrival scenes | Fire, menace | Loop | `gorvak` |
| `herald2` | The Thorn Warden's scene | Uncanny | Loop | `herald2` |
| `herald3` | Malphas's scene | Shadowy | Loop | `herald2` |
| `herald4` | Hrungar's scene | Brutal | Loop | `herald4` |
| `herald5` | Vorgrath's scene | Heavy | Loop | `herald4` |
| `herald6` | Karnok's scene (the last herald) | Apocalyptic | Loop | `herald6` |

Every battle plays `battle` unbroken from wave to wave, and a boss's wave `boss` (crossfading in, and back after); a won battle rings
`victory` and then holds `triumph` under its results. Those rules stay as they are: only the files behind the names change.
The short sound cues (a boss arriving in a scene, a victory chime, the summoning's flourishes) are sound effects, not music, and are not
part of this list.

## Landing a track (for builders)

1. Copy the chosen candidate's source (`music-source/candidates-src/<candidate>.<ext>`, fetched by `fetch.mjs`) to `music-source/<track>.<ext>`.
2. `node tools/music-redo/ingest.mjs <track>` (`--dry` tries it without changing the game).
3. `npm run web`, then `node tools/music-redo/listen.mjs`: hear the landed loop's seam against the old track.
4. A CC-BY or OGA-BY track: its credit in `CREDITS.md` and `src/data/credits.ts` (`PLAYER_CREDITS`), as `sources.json`'s `credit` gives it.
5. Run the music's tests (`npm test -- music`) and commit `music-source/<track>.<ext>`, `src/audio/redo/`, `src/render/redoManifest.ts`,
   `tools/music-redo/ingested.json` and this file.
