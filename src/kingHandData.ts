// ART-WIRE-5: each ruler's casting hand at the cast's release, measured from its painted cast sheet by tools/combat-king/cut-art.py
// (written by it; do not edit by hand): [across, down] as shares of the king's frame from the middle of its bottom edge, where the field
// anchors it (facing east; mirrored to face west). KING-CASTS' spell leaves from here (`render/kingField.ts`).
export const CAST_HAND: Readonly<Record<string, readonly [number, number]>> = {"ash_empress": [0.339, -0.914], "ember_sovereign": [0.417, -0.862], "frost_witch": [0.344, -0.917], "gilded_necromancer": [0.323, -0.932], "iron_stag": [0.297, -0.909], "moon_oracle": [0.333, -0.909], "rose_duchess": [0.328, -0.938], "starlit_empress": [0.286, -0.792], "storm_corsair": [0.24, -0.935], "sun_viper": [0.271, -0.911]};
