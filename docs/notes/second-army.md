# SECOND-ARMY: the second army opens after two wins on the first

The director's call after `docs/notes/first-hour-4.md`: a quick player beat the Orc Warband four times, 35 minutes, before it was sent to
another army.

## The gate

A new save stays with the Orc Warband until its party averages level 8 with the Mage Tower standing, or 12 without it (`firstWin.ts`), **or, now,
until it has beaten it twice and the War Room's own estimate calls the Undead Legion a Stretch or better** for the party (`readyForSecond`,
`READY_WINS`). The page, the camp and the war table say what the estimate says; the camp points there before the Orc Warband's Hard
(`nextFight`), a Stretch or not. The third army and every one after it are as they were: they open when the one before is beaten. No fight
is made easier.

After the first win the camp says "The Undead Legion comes after." where it said the Mage Tower and a level.

## Measured

`node tools/first-win/secondHour.mjs` (a bot's hands: new saves doing as the camp points, buildings raised and ravens sent as it asks).

| A first try at the Undead Legion | Won |
| --- | --- |
| after one win (level 2 to 5) | 0 of 48, at about wave 4 |
| after two, or as soon as the gate opens (run 3 for nine in ten) | 66 of 144, 46% |
| of those, called Matched | 58 of 111 |
| of those, called Stretch | 7 of 32 |

Four in five of the lost ones fall on the last wave, the Lich King's. (Under the old gate the first tries came a run later and were won 75% of the time.) The
second army is beaten on run 4, as before, and the third on run 5 where it was run 6; the longest run of losses in a row is one for half the
saves and three for nine in ten, where it was none and two. A run lost on its last wave may now fight that wave once more
(LAST-WAVE RETRY), which these figures do not count: they are the first loss.
