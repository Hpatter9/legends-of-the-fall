// STORE-KIT / PLAY-LISTING: the save the listing's pictures are taken from (`tools/store-ready/shots.mjs`): the Hall of Heroes' collector (24
// heroes at ranks 1 to 4, every army cleared once, level 70: `tools/hall/saves.ts`), a well-built castle, the Long Road walked to its
// seventh waystone, ravens for a draw of ten, and every tutorial seen.
import { meta as hallMeta } from '../hall/saves';

export function meta() {
  const m = hallMeta();
  m.party = ['knight', 'samurai', 'wizard', 'cleric'];
  m.stones = 40;
  m.crowns = 48000;
  m.castle = { ...m.castle, treasury: 4, barracks: 6, armoury: 5, mageTower: 5, stable: 4, library: 4, chapel: 3, hall: 3 };
  m.longRoad = { best: 79, paid: 7, told: true, filmed: true };
  // (the spell slots its stars opened, already told: no notice over the pictures)
  m.slotsTold = 4;
  return m;
}
