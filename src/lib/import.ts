import * as ImagePicker from 'expo-image-picker';
import { processImage } from './images';
import type { Page } from './scan-context';

/** Importa una o più immagini dalla galleria e le normalizza. Restituisce [] se annullato. */
export async function importFromGallery(): Promise<Page[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    quality: 1,
  });
  if (result.canceled) return [];
  const pages: Page[] = [];
  for (const asset of result.assets) pages.push(await processImage(asset.uri));
  return pages;
}
