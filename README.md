# DocScan

App Android (Expo SDK 58 + React Native + Expo Router) per scansionare documenti con la fotocamera e salvarli in PDF. Funziona direttamente in **Expo Go**, senza bisogno di build native.

## Avvio

```bash
npm install
npx expo start
```

Scansiona il QR code con l'app **Expo Go** sul telefono Android (telefono e PC sulla stessa rete Wi‑Fi; in alternativa usa `npx expo start --tunnel`).

## Funzionalità

- Fotocamera con cornice guida A4, torcia e acquisizione di più pagine di seguito
- Importazione di immagini dalla galleria
- Revisione delle pagine: ritaglio con angoli trascinabili, rotazione, riordino ed eliminazione
- Filtri: Originale, Grigi, B/N documento (alto contrasto)
- Generazione di un PDF A4 multipagina, con nome personalizzabile
- Archivio dei PDF: apertura nel visualizzatore di sistema, condivisione (Drive, email, WhatsApp…), rinomina ed eliminazione (pressione prolungata o menu ⋮)

## Stile

Gli stili sono scritti con **Tailwind CSS** (v3) tramite **NativeWind** v4, con la stessa configurazione del progetto fantaclub: si usa `className="..."` sui componenti React Native.

- `tailwind.config.js`: colori del tema (`paper`, `ink`, `accent`, `danger`, `night`…)
- `global.css`: direttive Tailwind, importato in `src/app/_layout.tsx`
- `src/lib/theme.ts`: gli stessi colori in JS, per le icone e gli indicatori che non accettano `className`; vanno tenuti allineati a `tailwind.config.js`

Dove i valori sono calcolati a runtime (posizioni del ritaglio, dimensioni delle anteprime) si usa ancora `style`.

## Struttura

```
src/app/            schermate (Expo Router)
  index.tsx         archivio dei PDF
  scan.tsx          fotocamera
  review.tsx        revisione delle pagine e salvataggio
  crop.tsx          editor di ritaglio
src/lib/
  scan-context.tsx  stato della scansione in corso
  images.ts         normalizzazione, rotazione e ritaglio delle immagini
  documents.ts      generazione del PDF e gestione dei file
  import.ts         importazione dalla galleria
src/components/     componenti condivisi
```

I PDF vengono salvati nella cartella privata dell'app (`documents/scansioni`). Per copiarli altrove si usa **Condividi**.

## Limiti di Expo Go

Il riconoscimento automatico dei bordi del documento richiede moduli nativi che non sono inclusi in Expo Go: per questo il ritaglio è manuale. Con una development build (`npx expo run:android`) si può aggiungere ad esempio `react-native-document-scanner-plugin`.
