import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { startActivityAsync } from 'expo-intent-launcher';
import { Platform } from 'react-native';
import type { Page, ScanFilter } from './scan-context';

export type SavedDoc = {
  name: string; // senza estensione
  uri: string;
  size: number;
  modified: number;
};

const docsDir = () => {
  const dir = new Directory(Paths.document, 'scansioni');
  if (!dir.exists) dir.create();
  return dir;
};

const CSS_FILTERS: Record<ScanFilter, string> = {
  color: 'none',
  gray: 'grayscale(1) contrast(1.15)',
  bw: 'grayscale(1) contrast(1.9) brightness(1.12)',
};

/** Nome file sicuro: niente caratteri riservati, niente spazi ai bordi. */
export function sanitizeName(name: string) {
  return name.replace(/[\\/:*?"<>|\n\r\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

export function defaultDocName(date = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `Scansione ${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}.${p(date.getMinutes())}`;
}

/** Restituisce un File libero in cartella, aggiungendo " (2)", " (3)"... se serve. */
function freeFile(dir: Directory, base: string) {
  let candidate = new File(dir, `${base}.pdf`);
  for (let i = 2; candidate.exists; i++) candidate = new File(dir, `${base} (${i}).pdf`);
  return candidate;
}

/**
 * Genera il PDF: una pagina A4 per immagine, centrata e adattata (object-fit: contain).
 * Le immagini vengono incorporate in base64 perché la WebView di stampa non legge file locali in modo affidabile.
 */
export async function createPdf(pages: Page[], filter: ScanFilter, rawName: string): Promise<SavedDoc> {
  if (pages.length === 0) throw new Error('Nessuna pagina da salvare');

  const imgs: string[] = [];
  for (const page of pages) {
    const b64 = await new File(page.uri).base64();
    imgs.push(`<div class="page"><img src="data:image/jpeg;base64,${b64}" /></div>`);
  }

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8" />
<style>
  @page { size: A4; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .page { width: 210mm; height: 296.5mm; display: flex; align-items: center; justify-content: center;
          overflow: hidden; page-break-after: always; break-after: page; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  img { max-width: 100%; max-height: 100%; object-fit: contain; filter: ${CSS_FILTERS[filter]}; }
</style></head><body>${imgs.join('')}</body></html>`;

  // 595 x 842 punti = A4
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });

  const base = sanitizeName(rawName) || defaultDocName();
  const target = freeFile(docsDir(), base);
  const tmp = new File(uri);
  tmp.move(target);
  return toSavedDoc(target);
}

function toSavedDoc(file: File): SavedDoc {
  return {
    name: file.name.replace(/\.pdf$/i, ''),
    uri: file.uri,
    size: file.size,
    modified: file.modificationTime ?? Date.now(),
  };
}

export function listDocs(): SavedDoc[] {
  return docsDir()
    .list()
    .filter((e): e is File => e instanceof File && e.name.toLowerCase().endsWith('.pdf'))
    .map(toSavedDoc)
    .sort((a, b) => b.modified - a.modified);
}

export function deleteDoc(doc: SavedDoc) {
  const f = new File(doc.uri);
  if (f.exists) f.delete();
}

/** Rinomina; restituisce il nome effettivo (può avere un suffisso se già esistente). */
export function renameDoc(doc: SavedDoc, rawName: string): string {
  const base = sanitizeName(rawName);
  if (!base || base === doc.name) return doc.name;
  const target = freeFile(docsDir(), base);
  const file = new File(doc.uri);
  file.move(target);
  return target.name.replace(/\.pdf$/i, '');
}

export async function shareDoc(doc: SavedDoc) {
  await Sharing.shareAsync(doc.uri, {
    mimeType: 'application/pdf',
    dialogTitle: `Condividi "${doc.name}"`,
    UTI: 'com.adobe.pdf',
  });
}

const FLAG_GRANT_READ_URI_PERMISSION = 1;

/** Apre il PDF con il visualizzatore di sistema; se non disponibile ripiega sulla condivisione. */
export async function openDoc(doc: SavedDoc) {
  if (Platform.OS === 'android') {
    try {
      await startActivityAsync('android.intent.action.VIEW', {
        data: new File(doc.uri).contentUri,
        type: 'application/pdf',
        flags: FLAG_GRANT_READ_URI_PERMISSION,
      });
      return;
    } catch {
      // nessuna app per i PDF: ripiega sulla condivisione
    }
  }
  await shareDoc(doc);
}

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDate(ms: number) {
  return new Date(ms).toLocaleString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
