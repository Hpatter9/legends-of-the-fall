# Music needed (for the owner, made in Suno)

This file is written by `node tools/music-redo/doc.mjs` from `src/render/musicPlan.json`: edit the plan, not this file. The owner is
redoing the whole score ("I'm not feeling it") and makes the new tracks in Suno, on a paid plan (so the game may use them), the way
ChatGPT paints the art (`docs/art-needed.md`). Each track below replaces one or more of the old ones by name as it lands; until a
track lands, the old one keeps playing. The builders' note is `docs/notes/music-redo.md`.

## How to make and upload (for the owner)

1. In Suno, choose **Custom**, turn **Instrumental** on, and paste the track's **Style** into the style box and its **Exclude** into
   the exclude-styles box (under the advanced options). Give it the track's **Title**. Leave the lyrics empty.
2. Make **two takes**, listen to both, and keep the better one. A take longer than the target is fine: the game cuts its own loop out of
   it. A take shorter than the target can be lengthened with Suno's **Extend**. If one fades out at its end, that is fine too: the loop is
   cut before the fade.
3. **Download it as WAV** (or MP3 if WAV is not offered).
4. Name the file exactly as the table says (`camp.wav`, `battle.wav`...) and upload it to `music-source/<file name>` in the
   repository `hpatter9/legends-of-the-fall`, on a branch `music/<name>` (for example `music/camp`), and open a pull request
   **"Music: <name>"**. Several tracks may go on one branch. **Change nothing else.**
5. A builder then runs `node tools/music-redo/ingest.mjs`: the loop is found and its seam smoothed, the track is levelled to the
   game's loudness, encoded small for phones and offline play, and wired in. It can be heard on a listening page before it ships.

## The whole score

One game, one sound: **dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel**. Every track is built on one shared figure, so they all feel related:
**the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A)**. Each prompt names its own instruments, tempo, key or mode, and energy. Loops have no fade-out and end as steady as
they begin, so they can loop.

## The list

Priority 1: heard all the time; 2: heard often; 3: heard now and then.

| Priority | Track | File name | Length | Loop or once | Status | Plays for (old tracks) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **The Last Keep (Home)** | `camp.wav` | 2:30 | Loop | Needed | `camp`, `tavern` |
| 1 | **Hold the Line (Battle)** | `battle.wav` | 2:30 | Loop | Needed | `battle` |
| 1 | **The Warlord Comes (Boss)** | `boss.wav` | 2:00 | Loop | Needed | `boss` |
| 1 | **War Council (Deploy)** | `deploy.wav` | 2:00 | Loop | Needed | `deploy` |
| 1 | **The Field Is Ours (Victory)** | `victory.wav` | 0:12 | Once | Needed | `victory` |
| 1 | **The Keep Falls (Defeat)** | `defeat.wav` | 0:12 | Once | Needed | `defeat` |
| 1 | **Banners Raised (Triumph)** | `triumph.wav` | 1:30 | Loop | Needed | `triumph` |
| 2 | **The Calamity's Shadow (Dark Map)** | `calmap.wav` | 2:00 | Loop | Needed | `calmap`, `tower` |
| 2 | **Prologue of the Last Keep (Opening)** | `opening.wav` | 1:30 | Loop | Needed | `opening` |
| 2 | **Embers of the Fallen (Solemn)** | `solemn.wav` | 1:30 | Loop | Needed | `solemn` |
| 2 | **Mischief in the Keep (Wry)** | `comic.wav` | 1:15 | Loop | Needed | `comic` |
| 2 | **Something Stirs (Suspense)** | `spire.wav` | 1:15 | Loop | Needed | `spire` |
| 2 | **When the Last Banner Falls (War's End)** | `warend.wav` | 2:00 | Loop | Needed | `warend` |
| 3 | **Herald of Ash (First Herald)** | `gorvak.wav` | 1:15 | Loop | Needed | `gorvak` |
| 3 | **Thorns and Shadow (Heralds II and III)** | `herald2.wav` | 1:15 | Loop | Needed | `herald2`, `herald3` |
| 3 | **Iron and Ruin (Heralds IV and V)** | `herald4.wav` | 1:15 | Loop | Needed | `herald4`, `herald5` |
| 3 | **The Last Herald (Karnok)** | `herald6.wav` | 1:30 | Loop | Needed | `herald6` |

17 tracks replace the 21 the game has today (the heralds go from six to four: two pairs share one, and the
old tavern and tower themes are no longer needed on their own).

## The prompts (copy these)

### The Last Keep (Home) (`camp.wav`, priority 1)

- **Plays:** The home screen and every tab of it: the camp, the Castle map, Heroes, the War Room, the summoning, the hall, the shop. The music a player hears most.
- **Mood:** Warm but wary: a fire in the hall while the siege waits outside. Hopeful, a little melancholy, never sleepy.
- **Length:** about 2:30 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
The Last Keep (Home)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Home theme of a besieged castle at dusk, warm and wistful. Built on the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A), first on solo cello over harp, then horns and soft choir answer. Celesta and harp glints, gentle frame drum. 84 BPM, D minor with a lift to F major in the middle, medium-low energy, steady pulse throughout, the same energy at the end as the start, no fade out, ends mid-phrase ready to loop
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### Hold the Line (Battle) (`battle.wav`, priority 1)

- **Plays:** Every fight: every wave of an army run, the Daily, the Weekly Trial, a quest, the Last Stand, a Calamity spot. It plays on unbroken from wave to wave and through the breaks between them.
- **Mood:** Driving, heroic, under pressure: the party holding the line. Exciting but never shrill: it sits under the fight's own sounds for minutes at a time.
- **Length:** about 2:30 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
Hold the Line (Battle)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Heroic battle theme, relentless and driving. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) stated boldly by unison horns and trombones over galloping low string ostinato and taiko and timpani; choir stabs on the off-beats. 132 BPM, D minor, high and steady energy from start to finish with no breakdown and no quiet middle, no big ending, ends at full energy ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### The Warlord Comes (Boss) (`boss.wav`, priority 1)

- **Plays:** A boss's wave in any battle (it takes over from the battle track for that wave, then gives way back to it); a boss's entrance lands on it.
- **Mood:** The same fight, heavier and darker: dread, weight and fury.
- **Length:** about 2:00 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
The Warlord Comes (Boss)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Boss battle theme, heavier and darker than the battle theme. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) in C minor, slowed and huge on low brass and full choir, over pounding war drums, hammering string ostinato, anvil hits and pipe organ. 140 BPM, C minor, very high relentless energy, menacing, no quiet section, no ending, ends at full force ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### War Council (Deploy) (`deploy.wav`, priority 1)

- **Plays:** The board before a battle: placing heroes, merging, choosing spells, before the first wave. The War Council's moments before marching.
- **Mood:** Tense planning: maps on the table, the enemy near. Focused and quietly building, not yet fighting.
- **Length:** about 2:00 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
War Council (Deploy)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Tactical war-council underscore, tense and focused. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) on muted horns and low clarinet over pizzicato strings and a soft ticking snare, a low pedal drone, occasional distant war drum. 100 BPM, D Dorian, medium-low energy that never builds to a climax, steady throughout, ends as it began ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### The Field Is Ours (Victory) (`victory.wav`, priority 1)

- **Plays:** Once, the moment a battle is won (it leads into the Triumph loop under the results).
- **Mood:** A short burst of glory.
- **Length:** about 0:12 or more. **Plays once.** It rings out on its last chord.

**Title**

```text
The Field Is Ours (Victory)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Short victory fanfare, triumphant brass and full choir, cymbal swell, timpani roll, the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) in D major as a rising fanfare, ending on a bright held major chord that rings out. 110 BPM, D major, high energy, about 12 seconds long
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### The Keep Falls (Defeat) (`defeat.wav`, priority 1)

- **Plays:** Once, when a battle is lost for good.
- **Mood:** Loss, but not despair: a sombre bow, a promise to return.
- **Length:** about 0:12 or more. **Plays once.** It rings out on its last chord.

**Title**

```text
The Keep Falls (Defeat)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Short defeat sting, sorrowful solo horn and low strings play the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) slowly and broken, a soft choir sigh, a last low tolling bell, ending on a dark held minor chord. 60 BPM, D minor, low energy, about 12 seconds long
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### Banners Raised (Triumph) (`triumph.wav`, priority 1)

- **Plays:** Under the results after a won battle; the victory and clear story scenes, an oath, a hero earned.
- **Mood:** Pride and relief: banners up, the keep stands. Celebratory but calm enough to sit under a results screen.
- **Length:** about 1:30 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
Banners Raised (Triumph)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Triumphant hall theme, proud and noble. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) in D major, broad and singing on strings and horns, choir in warm aahs, ringing bells, steady processional drum. 96 BPM, D major, medium energy, warm and glowing, steady throughout, no big ending, ends ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### The Calamity's Shadow (Dark Map) (`calmap.wav`, priority 2)

- **Plays:** The Calamity's map between its fights, the Last Hold's table, and the old tower map.
- **Mood:** Ominous and vast: a cursed land with something watching. Slow dread, exploration.
- **Length:** about 2:00 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
The Calamity's Shadow (Dark Map)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Dark exploration theme over a cursed map. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) in B minor on distant low brass and whispering choir, over a deep drone, slow col legno strings, eerie bowed metal, a heartbeat drum. 72 BPM, B minor, low-medium energy, ominous and steady, no climax, ends as it began ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### Prologue of the Last Keep (Opening) (`opening.wav`, priority 2)

- **Plays:** The opening story film (the start of a new save).
- **Mood:** Legend and scale: the story begins. Mysterious, then heroic.
- **Length:** about 1:30 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
Prologue of the Last Keep (Opening)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Epic prologue theme, the legend of a last fortress. Opens with the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) on solo boy-soprano-like wordless voice and harp, grows with strings, horns and choir to a noble heroic swell. 80 BPM, D minor to F major, medium energy rising, steady in its second half, ends on the theme ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### Embers of the Fallen (Solemn) (`solemn.wav`, priority 2)

- **Plays:** The quiet story scenes: a hero's awakening, the act scenes between chapters, losses and remembrance.
- **Mood:** Reverent and sad, with a glow of hope.
- **Length:** about 1:30 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
Embers of the Fallen (Solemn)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Solemn elegy, reverent and tender. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) slowly on solo cello and soft choir, string pads, low organ, a distant bell. 66 BPM, D minor, low energy, intimate, steady throughout, ends ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### Mischief in the Keep (Wry) (`comic.wav`, priority 2)

- **Plays:** The lighter story scenes: the first loss's wry talk, the Duchess joining, the castle scenes.
- **Mood:** Wry and playful, dark fantasy with a grin: a sneaking, tongue-in-cheek march.
- **Length:** about 1:15 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
Mischief in the Keep (Wry)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel, lighter. Playful mischievous fantasy scherzo, sneaky and wry. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) turned playful on staccato bassoon and pizzicato strings, harpsichord, clarinet trills, light tambourine. 112 BPM, G minor, medium energy, bouncy and steady throughout, ends ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### Something Stirs (Suspense) (`spire.wav`, priority 2)

- **Plays:** Suspense scenes: an elite's first meeting, the Daily's boss of the day, the spire scenes.
- **Mood:** Suspense and mystery: a threat sensed before it is seen.
- **Length:** about 1:15 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
Something Stirs (Suspense)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Suspense theme, mysterious and coiled. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) fragmented on tremolo strings and muted horn, low pulsing drum, glassy harp harmonics, whispered choir swells. 90 BPM, E Phrygian, medium energy, tense and steady, no climax, ends ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### When the Last Banner Falls (War's End) (`warend.wav`, priority 2)

- **Plays:** The Nemesis War's end: the scene after the Last Hold falls and the Council's end card.
- **Mood:** The main theme told as an ending: bittersweet, earned, grand.
- **Length:** about 2:00 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
When the Last Banner Falls (War's End)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Finale theme, bittersweet and grand. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) in full, slow and majestic, on full orchestra and choir, then tender on solo horn, then rising again. 76 BPM, D major with D minor shadows, medium-high energy, steady in its last half, ends on the theme ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### Herald of Ash (First Herald) (`gorvak.wav`, priority 3)

- **Plays:** The Calamity opening, its first herald Gorvak the Ashen, and the villains' arrival scenes.
- **Mood:** A villain arrives: fire, threat, a swagger of menace.
- **Length:** about 1:15 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
Herald of Ash (First Herald)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Villain arrival theme of fire and ash. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) twisted into a menacing call on low brass, roaring choir, pounding drums, low strings, crackling percussion. 104 BPM, A minor, high and steady menacing energy, ends ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### Thorns and Shadow (Heralds II and III) (`herald2.wav`, priority 3)

- **Plays:** The Calamity's second and third heralds: the Thorn Warden and Malphas.
- **Mood:** Uncanny, creeping, cruel: thorns and shadow magic.
- **Length:** about 1:15 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
Thorns and Shadow (Heralds II and III)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Uncanny villain theme, creeping and cruel. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) on bass clarinet and col legno strings, then horns, dissonant choir clusters, bowed cymbal, low taiko. 96 BPM, F minor, medium-high energy, steady and sinister, ends ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### Iron and Ruin (Heralds IV and V) (`herald4.wav`, priority 3)

- **Plays:** The Calamity's fourth and fifth heralds: Hrungar and Vorgrath.
- **Mood:** Brutal weight: iron, giants, ruin.
- **Length:** about 1:15 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
Iron and Ruin (Heralds IV and V)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Brutal villain theme of iron and ruin. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) hammered on low brass and male choir, anvils, huge war drums, driving low strings. 120 BPM, C minor, high heavy energy, steady and crushing, ends ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

### The Last Herald (Karnok) (`herald6.wav`, priority 3)

- **Plays:** The Calamity's last herald, Karnok, before its final fight.
- **Mood:** The final threat: apocalyptic, regal, time itself against the keep.
- **Length:** about 1:30 or more. **Loops.** No fade-out: it must end as steady as it began.

**Title**

```text
The Last Herald (Karnok)
```

**Style** (Instrumental on)

```text
dark gothic fantasy orchestral game score, instrumental, cinematic, rich low strings, French horns, timpani, deep wordless choir (ooh and aah only, no words), cathedral reverb, hand-made orchestral feel. Apocalyptic final villain theme, regal and terrifying. the Last Keep motif: a slow five-note call, first on low horns or wordless choir: the home note, up a minor third, down a step, back home, then a fall of a fourth to the low fifth, like a bell tolling across a besieged keep (in D minor: D, F, E, D, low A) inverted and enormous on pipe organ, full choir and low brass, ticking clock-like percussion, swirling strings. 88 BPM, B-flat minor, very high steady energy, ends ready to loop, no fade out
```

**Exclude styles**

```text
vocals with words, lyrics, rap, pop beat, EDM, synth bass, electric guitar, trap hi-hats, applause, fade out, silence at the end
```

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

1. `node tools/music-redo/ingest.mjs <id>` (or no ids for every file in `music-source/`); `--dry` tries it without changing the game.
2. `npm run web`, then `node tools/music-redo/listen.mjs`: hear the seam of each loop (the last seconds into the first again) against
   the old track.
3. Run the music's tests (`npm test -- music`), commit `src/audio/redo/`, `src/render/redoManifest.ts`, `tools/music-redo/ingested.json`
   and this file (its status), and move nothing else. The source files stay in `music-source/`.
