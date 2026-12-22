// DUCHESS-EIDOLON (docs/design/duchess-eidolon.md): "What the Goat Carries", the seventh chain. A secret until the six are bound: nobody gives it. Data only,
// in the chains' own shape (`eidolonChainData.ts`), and in the game only while `SEVENTH` is on.

import type { ChainDef } from './eidolonChainData';

/** The chain (no parts yet: never offered). */
export const DUCHESS_CHAIN: ChainDef = {
  id: 'duchess',
  eidolon: 'duchess',
  order: 7,
  title: 'What the Goat Carries',
  giver: { name: 'Duchess', title: 'The goat of the keep' },
  opens: { kind: 'bound', eidolons: ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'] },
  opensWords: 'the other six Eidolons bound',
  trial: true,
  parts: [],
};
