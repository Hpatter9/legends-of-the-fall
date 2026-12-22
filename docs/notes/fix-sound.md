# FIX-SOUND: a hunt for the sound's faults

The director's ask: find, as a player would meet them, the moments that should sound and do not, the sounds that pile up, the music's slips, the
phone's life (locked, a call, the first tap, the mute, volume 0), and what the sound costs; and fix them.

**Nobody here can hear.** Everything below was measured (the page's own state in Chromium at 393x852, its own sounds rendered and metered) or read in
the code. What only an ear can judge is in the listening list at the foot.

## What was wrong, and what was done

| What a player met | Why | Now |
| --- | --- | --- |
| **A new player's first taps made no sound**, nor any music, if they missed what the coach had lit (six taps in a row, silent) | the page's tap guards swallow such a tap before the sound's own listener | the sound listens before the guards (`listenForTaps`), to every kind of event a phone may count as the player's own, a finger's lift among them |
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

## Not checked

- A real phone: iOS's own rule for the first tap, a real call, headphones pulled out. They were acted out in Chromium, or only read in the code.
- Offline was not played again; the service worker's list of sound files has not changed.
- The battery saver changes nothing in the sound.

## For the owner to listen to

1. **A critical hit.** Is it now a satisfying crack over the blow, or too sharp?
2. **The king's Decree.** The great horn is new there. Does it suit, or is it one horn too many?
3. **"Weakness!" on a boss.** Two bell notes. Pleasant after the fifth time?
4. **A boss's entrance.** The drone, the name, then the boss's track straight through into the fight.
5. **An army beaten.** The fanfare alone, with no second jingle under it.
6. **The scenes' whoosh** at a hard cut or flash: there now, and not too much?
7. **The boss's track after about a minute:** can you hear it loop?
8. **On the phone:** lock it mid-fight and come back; take a call; pull the headphones out; mute and unmute.
