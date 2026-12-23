// FIX-SPEED 3 (docs/notes/fix-speed-3.md): two mends to the renderer, made as the page starts. A drawn shape (`Graphics`) owns what it draws (its
// context), but lets go of it only when it is destroyed by itself: destroyed with options, as everything taken down with its children is
// (`destroy({ children: true })`), it left its lines and their triangles in the renderer's list. Some 450 of them stayed for every army run. A
// context handed to it from outside is not its own, and stays, as ever.
// And each of its drawing batches has a table of where a picture lies in it, by the picture's number. Emptied for the next frame, the slot of every
// picture it ever held stayed in it: over a megabyte for every army run. The table is begun again once it has that many slots.

import { BatchTextureArray, Graphics } from 'pixi.js';

type Owner = { _ownedContext: { destroy(): void; destroyed: boolean } | null };
type Options = Parameters<Graphics['destroy']>[0];

const destroy = Graphics.prototype.destroy;
Graphics.prototype.destroy = function (this: Graphics, options?: Options): void {
  const own = (this as unknown as Owner)._ownedContext;
  // (its own first, the order the renderer itself keeps when a shape is destroyed by itself)
  if (own && !own.destroyed) own.destroy();
  destroy.call(this, options);
};

/** The slots a batch's table may gather before it is begun again (a batch holds sixteen pictures at the most at one time). */
export const TABLE_SLOTS = 256;
const slots = new WeakMap<BatchTextureArray, number>();
const clear = BatchTextureArray.prototype.clear;
BatchTextureArray.prototype.clear = function (this: BatchTextureArray): void {
  const n = (slots.get(this) ?? 0) + this.count;
  clear.call(this);
  // (counted by pictures cleared, so a table that sees the same few again and again is begun again as well: nothing is lost by it)
  if (n >= TABLE_SLOTS) this.ids = Object.create(null) as Record<number, number>;
  slots.set(this, n >= TABLE_SLOTS ? 0 : n);
};
