# La rigenerazione dell'idrografia e gli universi nuovi nel browser (T708, I8)

Data: 2026-12-16 · kernel 0.14.6 · Decisione: [ADR-0385](../../../docs/adr/0385-la-rigenerazione-dell-idrografia.md) · Misure: § 8.4
dello [studio](../../../docs/design/idrografia.md#84-le-misure-degli-universi-nuovi-i8).

Preview della build (`npx vite preview --port 4873 --strictPort`), `?skip&offline&universo=<nome>`, universi nel `universes/` del worktree
(fuori da git). Per spostarsi: `k.carpet().active = false; Object.assign(k.carpet(), { ox, oy }); Object.assign(k.wandererPos(), { x: 0, y: 0 })`.

- **`browser/aurora-rigenerata-4-5.jpg`**: una copia di `aurora` della run 4 (`git clone ../beta-run-4/universes/aurora universes/aurora-rigenera`),
  mai aperta dal kernel nuovo, dopo `npm run genera -- aurora-rigenera --rigenera idrografia` (il foglio `0_0_0` fatto in 2 s, 119 luoghi
  visti, 16 acque vecchie; un commit `idrografia rigenerata: nuovi 0_0_0`, il tag `prima-della-rigenerazione-idrografia`). Aperta nel
  browser, `lateHydro()` è vero, il foglio è quello del commit e **il mondo non ne fa nessuno** (`hydroSheets.sheets.made` = 0; nel registro
  «0 acque vecchie che ne escono», perché il foglio c'è già). Al bordo del visto, a (72, 92): l'acqua vecchia del luogo visto 3,5 (a
  sinistra) continua nel fiume nuovo del luogo 4,5 (`hydroInfoAt` dice `river` da x = 72), come nella schermata di T704.
- **`browser/western-fiume-fra-i-laghi.jpg`**: `idro-western` (`lab/scripts/idrografia-nuovi.ts`, Genesi offline del Far West, 121 luoghi):
  a (−42, 64) un fiume esce da un lago dell'idrografia fra i campi e scende al successivo (604 caselle di lago e 55 di fiume nei luoghi
  attorno).
- **`browser/pirati-foce-al-porto.jpg`**: `idro-pirati` (l'arcipelago): a (−36, 15) il ruscello dell'isola arriva al mare accanto al molo
  del porto; il suo pelo scende da 3 a 0 lungo il corso.

Nessun errore nella console.
