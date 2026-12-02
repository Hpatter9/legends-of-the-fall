export const KEEP_ART_RES = 1.5;
export const KEEP_ART: Readonly<Record<string, readonly [number, number, number, number]>> = {};
export type KeepFx = readonly [kind: 'flag' | 'smoke' | 'fire' | 'wheel', u: number, v: number];
export const KEEP_FX: Readonly<Record<string, readonly KeepFx[]>> = {};
