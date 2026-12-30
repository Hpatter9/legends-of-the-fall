// FIX-SPEED 3 (docs/notes/fix-speed-3.md): paintings under src/art/ that no code asks for any more, by folder and name. They stay in the
// repository; the build does not ship them. `test/unshipped.test.ts` fails if one of them is named in the code again, or is gone.
/** The crown terrace's statues still drawn: these heroes' own cuts in the shadow plays (`TERRACE` in src/render/shadowRules.ts). */
export const STATUES = ['vael', 'astrax', 'ilyra', 'orrun', 'nyxara'];
export const UNSHIPPED = [
  // (the crown terrace's buildings and its other heroes: the Castle tab is the keep's map since KEEP-MAP)
  /^crown-terrace\/(armoury|barracks|chapel|hall|library|mageTower|smithy|stable|treasury|works)-\d\.webp$/,
  new RegExp(`^crown-terrace/hero-(?!(?:${STATUES.join('|')})\\.)`),
  // (the Armies page's old backdrop, before the war table; the retired stone icon; the Decree's crown, DECREES-GONE)
  /^ui\/(war-room|ic-stone|ic-crown)\.png$/,
  // (the Calamity's rift; Hester's stall sign)
  /^eidolons\/eid-rift\.webp$/,
  /^shop\/hester-sign\.webp$/,
  // (the Hero Field's far campfires and silhouettes: HERO-WINDOWS)
  /^ravens\/(campfire-far|silhouettes)\.webp$/,
];
export const ships = (path) => !UNSHIPPED.some((re) => re.test(path));
