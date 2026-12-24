# SECOND-ARMY: the second army opens after two wins on the first

The director's call after `docs/notes/first-hour-4.md`: a quick player beat the Orc Warband four times, 35 minutes, before it was sent to
another army.

## The gate

A new save stays with the Orc Warband until its party averages level 8 with the Mage Tower standing, or 12 without it (`firstWin.ts`), **or, now,
until it has beaten it twice and the War Room's own estimate calls the Undead Legion Matched or better** for the party, or three times and
it is a Stretch (`readyForSecond`, `READY_WINS`, `STRETCH_WINS`). The page, the camp and the war table say what the estimate says; the camp points there before the Orc Warband's Hard
(`nextFight`), a Stretch or not. The third army and every one after it are as they were: they open when the one before is beaten. No fight
is made easier.

After the first win the camp says "The Undead Legion comes after." where it said the Mage Tower and a level.

## Measured

`node tools/first-win/secondHour.mjs` (a bot's hands: new saves doing as the camp points, buildings raised and ravens sent as it asks).

With the last wave's second try taken when it is offered (`RETRY=1`):

| A first try at the Undead Legion | Won |
| --- | --- |
| after one win (level 2 to 5; no second try) | 0 of 48, at about wave 4 |
| as soon as the gate opens | **99 of 144, 69%** (on 0.817.0's gathered roads; 92 just before them) |

The gate opens after two wins for 106 of the 144 saves and after three for 37; one waited for a fourth. Nearly all the lost tries fall on the
last wave, the Lich King's. The second army is beaten on run 4 (nine in ten by 5) and the third on run 5 (nine in ten by 7); half the saves
never lose twice running, and nine in ten lose no more than two in a row.

(The first gate, a Stretch or better after two wins, with no second try: 66 of 144 won; called Matched 58 of 111, called Stretch 7 of 32, which
the director found too hard for a second army.)
