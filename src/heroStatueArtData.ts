// HERO-ROW: written by tools/hero-row/pack.py from the owner's paintings (art-source/hero-row/): the statues' plinth (its sunken
// panel, where the words and bar are laid, as shares of its size), the stone laid over each statue, and the veiled statue the secret
// heroes share (served as ui/hero-field/statue-*.webp).
export const STATUE_ART = {
  plinth: { url: 'ui/hero-field/statue-plinth.webp', w: 384, h: 112, panel: [0.1458, 0.4286, 0.8516, 0.7768] },
  stone: { url: 'ui/hero-field/statue-stone.webp', w: 256, h: 256 },
  veiled: { url: 'ui/hero-field/statue-veiled.webp', w: 192, h: 320 },
} as const;
