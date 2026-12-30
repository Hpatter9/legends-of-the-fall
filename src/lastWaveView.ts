// LAST-WAVE RETRY (docs/notes/last-wave-retry.md): the try's button, on the loss card and on the camp's card that asks again: what it does, and under
// that its price in ravens and how many the player has. The rule is `src/sim/lastWave.ts`'s, the words `lastWaveRules.ts`'s.

import { AGAIN_WORD, againPrice, againShortWord } from './lastWaveRules';
import { ICONS, icon } from './menuArt';
import { againShort, LAST_WAVE } from './sim/lastWave';
import type { Meta } from './sim/meta';

/** Write the try's button. With too few ravens it says how many more, and is dimmed: a tap on it then leaves the run waiting at the camp. */
export function drawAgain(button: HTMLElement, m: Meta): void {
  const short = againShort(m);
  const have = m.stones ?? 0;
  const word = document.createElement('span');
  word.textContent = short ? againShortWord(short) : AGAIN_WORD;
  const price = document.createElement('small');
  price.className = 'lwPrice';
  price.append(icon(ICONS.stones, ''), againPrice(LAST_WAVE.RAVENS, have));
  button.replaceChildren(word, price);
  button.classList.add('lwAgain');
  button.classList.toggle('lwShort', short > 0);
}
