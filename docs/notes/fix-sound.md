# FIX-SOUND: a hunt for the sound's faults

The director's ask: find, as a player would meet them, the moments that should sound and do not, the sounds that pile up, the music's slips, the
phone's life (locked, a call, the first tap, the mute, volume 0), and what the sound costs; and fix them.

**Nobody here can hear.** Everything below was measured (the page's own state in Chromium at 393x852, its own sounds rendered and metered) or read in
the code. What only an ear can judge is in the listening list at the foot.

## What was wrong, and what was done

| What a player met | Why | Now |
| --- | --- | --- |
| **A player's first taps made no sound**, nor any music, if they missed what the coach had lit (six taps in a row, silent) | the page's tap guards swallow such a tap before the sound's own listener | the sound listens before the guards (`listenForTaps`), to every kind of event a phone may count as the player's own, a finger's lift among them |
| **The boss's track came in as its name landed, then went away again** half a second later, and started over when the fight began | the track was put on the player behind the rules' back, so the next redraw put the battle's back; and it came in at full level, not the battle's | `bossArrives` tells the rules: it plays on into the fight, at the battle's level |
| **Two endings at once**: a battle won rang the short victory stinger and the fanfare together (a defeat likewise) | the fight's `end` had a cue of its own as well | one sound: the fanfare or the defeat's piece; the stinger only for a wave won with more to come, a duel lost, a player with the music at 0, or a file that will not play |
| **Two musics at once** after the game was put away while the fanfare rang | the wait under the fanfare was counted on the wall's clock, which runs while the sound is held | counted on the sound's own clock |
| **A fight heard at the camp** (10 blows in 5 seconds) when the camp was opened over a fight still running | its cues never asked where the player was; its music did | silent off the board, as its music is |
| **After a call the sound stayed off** until the next tap | nothing gave the sound's clock back with the game still in sight | given back when the phone says it changed, or the game is in front again |
| Explosions went missing while a meteor fell, and sounds piled up behind a delayed one | the mixer remembered only the last start of a cue, even one still to come, and a delayed cue made it forget all that rang now | it knows each sound's start and end (`Mixer`) |
| The battle's music came back louder after the Music slider had been to 0 | it was started again at full level | at the level it had |
| **A critical hit was quieter than a plain one** (-29 against -26 LUFS) | the recordings' sharp first crack held their level down | both takes pushed up under the same peak: -23 to -24 |
| The scenes' whoosh was not to be heard (24 dB under the hit it goes with); an ultimate's sword cut the same | their gains were never set | -34 and -33 LUFS |
| One take of the bones' hit and one of a stone death were 5 to 6 dB under the others | the same crack | within 3 dB |
| A boss's weakness struck ("Weakness!") and the king's Decree had no sound of their own | no cue was asked for | the weak point's two notes (at most every 2.5 s), and the great horn, both already in the game |
| A Decree sounded hard to one side | it is cast on no tile, and was placed at the board's corner | in the middle |
| Buttons that keep their click to themselves (the hero stats' "‹ Skills", a hero's row) made no tick | the page listened too late | every button ticks |
| The Effects slider could not be set by ear | nothing sounded | a blow as it is let go |

## What it costs

- **Muted, or both sliders at 0:** the sound's clock now rests, and a game that starts muted fetches and decodes nothing until it is unmuted. Before, the
  whole mix ran on unheard.
- **Music at 0:** the ambience's oscillators and noises rest too. They ran on.
- **The library's read-back loop** ran on every frame of the screen for as long as the game was open, for a feature the page does not use. It is
  stopped (0 turns a second).
- **20 recordings nothing plays** (the withdrawn Assault's and the old rune bench's) are no longer fetched or decoded: 132 files, not 152. The files stay
  in the game's offline list.

## Measured

`node tools/fix-sound/probe.mjs` plays each case in the built page (`ROOT=` an older build for the before).

24 fights with the king casting (the same fights, old mixer and new): the time the mix was over its ceiling (more than 21 voices) at x1, x2 and x3
went from 5, 43 and 148 ticks to 1, 17 and 46 of 6,204, and 216, 188 and 164 of 275 explosions were heard, where 205, 171 and 144 were.

`node tools/audio-mix/measure.mjs` works again (it waited for a sample bank removed long ago, and heard only the synth): it now plays each cue as the page
does and meters every take.

- **The master:** four whole fights over their music peak at -2.7 to -3.8 dBFS: the limiter (-1.5) is never reached in them. King's spells and
  ultimates were not in those fights.
- **The music:** every loop plays between -22.7 and -25.0 LUFS, but the old `villain` file.
- **The loops' joins:** no join has a step or a click beyond what the music round it has. The boss's is the largest.

## Every cue nothing calls

`gateHit wallHit ramHit gateBreak wallBreak ladderUp ladderDown trebLoose fuse drumSilenced keepFall hostMarch lastHold` (the Assault's) and `runeSlide`:
`UNCALLED` in `cueSamples.ts`; a test fails if one is called and still on the list. `swingLight`, `swingSpear` and `swingFist` are in the rules but muted in a
fight on purpose. `kingCast` and `kingSpell` only hold a place in the mix.

## Fight events with no sound, left so

`duchess` (her card and cinematic show it), `fade`, `look`, `style`, `ultLapse`, `ultQueued`, `spellfx`, `haste` (bookkeeping, or heard through the skill that made them); `relic`, `kept`, `frenzy`, `saved`,
`lineMet` (small marks, many in a fight); `phase`, `life` and `eidolon` have their sounds from the page itself.
Of the perks' beats, the small ones (a plating, a pin, a sling, a crown passing, a Wanted mark) are quiet, as `trait-perks.md` says.
The maps (the war table, the castle, the hero field) make no tick as something painted on them is tapped; the page it opens does.

## The second batch

**A brand-new player's title, king's pick and first heroes were silent to every tap**, and no music played there: the sound was set up only once
they were behind. The first batch's "first tap" held only for a save already past them. It is set up before the game loads now (`setup`, at the foot of
`main.ts`), so Begin starts it, and the camp's music comes in under the king's pick as the film ends. A sound clock made while a film or a pause
holds the sound is put to rest at once: such a clock starts by itself, and the game's music would have played under the film
(`probe.mjs filmEarly filmLate`).

**The master bus** (`node tools/fix-sound/master.mjs`; the louder side, before the limiter at -1.5 dBFS; both sides of the fight made to outlast it):

| What | Highest peak | Loudest 0.7 s (RMS) | Over the limiter |
| --- | --- | --- | --- |
| Blows alone, 10 s | -4.4 dBFS | -23.9 dB | never |
| Ultimates tapped, their full shows | -3.0 | -18.9 | never |
| Five full ultimates at once under Auto | -0.8 | -17.8 | in 5 of 36 looks, by 0.7 dB |
| Two of the king's loudest spells at once, every second or so, with no mana asked | +1.9 | -10.4 | in 19 of 38 looks, by up to 3.4 dB |
| The Eidolons' calls | -5.4 Askel, -5.3 Nivra, -5.3 Aurelan, -3.2 Voltara, -3.8 Gorm, -3.4 Vaelkhar | -18 to -24 | never |

Nothing clips: what passes the limiter's line it holds, and only a storm of spells no player has the mana for asks it for more than a decibel.
No level was changed.

**Ten fights in a row** (`node tools/fix-sound/memory.mjs`: spells in each, a boss's every third, the camp between): 108 to 123 audio nodes and 106 to 111 MB
of decoded sound after every one of them, the page's heap levelling at 46 to 49 MB: nothing leaks. Of the decoded sound, three tracks are most.
Two tracks are decoded afresh each run, as three at most are kept.

**On a plane:** `probe.mjs offline`: with every sound in the worker's keeping and the server gone, all 220 sound files decoded, the page took its 132
recordings, and all twelve tracks played from their own files. The whole offline tour (`tools/fix-first-hour/offline.mjs`): passes, on 0.799.0 with the first batch in it: 3,320 files kept, 1,232 asked for with the server stopped, none failed.

## The quiet moments

Every button ticked, and these moments had nothing more. Each now plays a sound the game had already (the director's yes; no new cue was made):

| Moment | Its sound |
| --- | --- |
| The king's level, and a spell learnt (`kingMoment.ts`) | `levelUp`, as a hero's level has; a level waits 0.9 s, as it comes with a wave won |
| A spell ranked up or enhanced, a passive raised, a key taken (`kingView.ts`) | `runeSet` |
| A Boon taken at a road mid-boss (`roadBoonsView.ts`) | `runeMerge` |
| The waystones' card at the camp (`roadView.ts`) | `setChime3`, and `coinClaim` as it closes |
| A trait set claimed in the Hall (`hallView.ts`) | `coinClaim` |
| "Unlocked" after a scene (`revealCard.ts`) | `setChime2` |
| The heroes' plates after a wave (`main.ts` `showKindsRisen`) | `sparkle`, once for them all |
| A trait's perk waking on the deploy | `shieldHum`, soft; once, not again at each wave's deploy, nor in an auto-replay |
| The king chosen (`kingPick.ts`) | the great horn at half its level |
| A camp, a building, a hero or a waystone tapped on a painted map | the button's tick at half its level (`mapTick`) |

Left quiet on purpose: Settings, the codex, the odds, credits, tutorials, the daily's card.

## Films

The 53 films (the rulers' nine endings among them) were made from -16.1 (Gorm's trial) to -28.3 LUFS (Nivra's trial): one twice as loud as another, and
most of them 3 to 6 LU over the game's music. `src/filmLoudness.json` holds each one's measure (`node tools/fix-sound/films.mjs`; `--check` holds the files
to it) and `filmGain` (`src/filmGainRules.ts`) says how far to turn each down, to -24 LUFS. The player (`run` in
`src/eidolonFilm.ts`) sets the film's volume to that times the player's own (`filmLevel`), by the name of the film that really plays: a ruler's cut
of the ending and the fallback that may stand in for it each have their own.

- **Too quiet to be helped so:** a video can only be turned down. `nivra-trial` (-28.3), `nivra-binding` (-26.4) and `vaelkhar-part` (-25.0) play as they
  are, and are to be put right (to -24 LUFS) when those films are next made again.
- **For an iPhone version:** Safari on an iPhone does not let a page set a video's volume, so the table does nothing there. The way then is to level the
  films' sound as a release is built: the picture copied as it is, the sound alone encoded at the table's gain (ffmpeg on the machine that builds), nothing
  added to the repository. It would lift the three quiet films too. Every film's file changes once, so an installed game fetches them all again.
  The director's choice for now is the table alone: the owner plays on Android.

## Not checked

- A real phone: iOS's own rule for the first tap, a real call, headphones pulled out. They were acted out in Chromium, or only read in the code.
- The battery saver changes nothing in the sound.
- Settings opened over a fight holds it, and all sound with it (FIX-FINGERS), so the volumes cannot be set by ear there; at the camp they can.

## For the owner to listen to

1. **A critical hit.** Is it now a satisfying crack over the blow, or too sharp?
2. **The king's Decree.** The great horn is new there. Does it suit, or is it one horn too many?
3. **"Weakness!" on a boss.** Two bell notes. Pleasant after the fifth time?
4. **A boss's entrance.** The drone, the name, then the boss's track straight through into the fight.
5. **An army beaten.** The fanfare alone, with no second jingle under it.
6. **The scenes' whoosh** at a hard cut or flash: there now, and not too much?
7. **The king chosen, the king's level, a perk waking, taps on the maps:** the table of quiet moments above. Any that nags?
8. **The boss's track after about a minute:** can you hear it loop?
9. **On the phone:** lock it mid-fight and come back; take a call; pull the headphones out; mute and unmute.
