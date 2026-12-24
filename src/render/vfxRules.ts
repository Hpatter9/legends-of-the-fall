// The rules behind the fight's little effects, kept free of Pixi and the DOM so the tests can check them: how
// many puffs the battery saver lets through.

/** The sheets a blow's slash can be (`vfxArt.ts`). */
export type SlashSheet = 'slashLight' | 'slashEarth' | 'slashWind' | 'darkSlash';

/** How many puffs to ask for (a share of the usual) and the most that can be on screen at once: battery saver halves both. */
export function particleBudget(saver: boolean): { density: number; cap: number } {
  return saver ? { density: 0.5, cap: 110 } : { density: 1, cap: 200 };
}
