// THE DARK CHAPEL (docs/notes/dark-chapel.md): a new save's first heroes lit by touch, for the walks that only need to get past them. `n` picks
// the three (0 the default); the button is left to the caller.
export const TRIOS = [['paladin', 'mercenary', 'cleric'], ['minotaur', 'beastmaster', 'ranger'], ['knight', 'banneret', 'inquisitor']];
export async function lightThree(page, n = 0) {
  await page.waitForSelector('#starter .stWin', { timeout: 60000 });
  for (const kind of TRIOS[n % TRIOS.length]) {
    const b = await page.locator(`#starter .stWin[data-kind=${kind}]`).boundingBox();
    const at = [b.x + b.width / 2, b.y + b.height / 2];
    // (a page opened without touch is clicked)
    await page.touchscreen.tap(...at).catch(() => page.mouse.click(...at));
    await page.waitForTimeout(250);
  }
}
