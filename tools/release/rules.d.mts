export interface ReleaseWords { title: string; notes: string[] }
export const bumpMinor: (version: string) => string;
export const faultsOf: (words?: Partial<ReleaseWords>) => string[];
export const withEntry: (source: string, entry: ReleaseWords & { version: string; date: string }) => string;
