// SWING-READY (docs/notes/swing-ready.md): a loaded picture decoded again off the page's own thread, for the moment it is needed. A plain picture
// handed to the graphics card is decoded there and then on the page's thread, whatever was decoded of it before (`img.decode()` changes
// nothing: 68 ms a sheet at four times CPU throttle, and 69 after it). Made a bitmap from its file, it is 2 ms to ask for and 10 to hand over.

/** The picture as a bitmap, from its own file (the browser's cache or the offline worker answers); null where that cannot be had. The caller
 *  closes it. */
export async function decodeApart(img: HTMLImageElement): Promise<ImageBitmap | null> {
  if (typeof createImageBitmap !== 'function' || typeof fetch !== 'function') return null;
  try {
    const r = await fetch(img.currentSrc || img.src, { cache: 'force-cache' });
    if (!r.ok) return null;
    const pic = await createImageBitmap(await r.blob());
    if (pic.width === img.naturalWidth && pic.height === img.naturalHeight) return pic;
    pic.close();
    return null;
  } catch {
    return null;
  }
}
