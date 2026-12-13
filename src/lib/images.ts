import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { Page } from './scan-context';

/** Lato lungo massimo delle pagine: ~240 dpi su A4, buon compromesso qualità/peso. */
const MAX_SIDE = 2000;
const JPEG_QUALITY = 0.82;

let counter = 0;
export const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

type Crop = { originX: number; originY: number; width: number; height: number };

/**
 * Normalizza un'immagine: applica rotazione/ritaglio opzionali, ridimensiona
 * a MAX_SIDE e la ricodifica in JPEG. Restituisce una Page con dimensioni reali.
 */
export async function processImage(
  uri: string,
  opts: { rotate?: number; crop?: Crop; id?: string } = {},
): Promise<Page> {
  const ctx = ImageManipulator.manipulate(uri);
  if (opts.crop) ctx.crop(opts.crop);
  if (opts.rotate) ctx.rotate(opts.rotate);

  let image = await ctx.renderAsync();
  const longSide = Math.max(image.width, image.height);
  if (longSide > MAX_SIDE) {
    const resize =
      image.width >= image.height ? { width: MAX_SIDE, height: null } : { width: null, height: MAX_SIDE };
    image = await ImageManipulator.manipulate(image).resize(resize).renderAsync();
  }
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
  return { id: opts.id ?? newId(), uri: saved.uri, width: saved.width, height: saved.height };
}
