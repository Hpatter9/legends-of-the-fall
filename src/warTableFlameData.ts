// WAR-TABLE-RANKS: the legendary base's ghostly flame, rendered in Blender by tools/blender-fx/ranks/flame.py and packed by pack.py
// beside it (written by it; do not edit by hand): ui/war-table/legend-flame.webp, row 0 the flames behind the rim, row 1 those
// before it, `frames` square cells of `cell` px along each, one every `ms`; `ring` the rim in a cell (its middle, half-width and
// half-depth, px), laid on each plinth's own rim (`TablePiece.rim`).
export const FLAME = { cell: 192, frames: 16, ms: 150, ring: { x: 96, y: 142.5, rx: 75, ry: 30.5 } } as const;
