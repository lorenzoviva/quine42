# Il banco della metropolitana (T851, ADR-0464)

Tutto offline, su una copia di `neapolis` dei mondi di `T743` clonata in `universes/` (gli originali non si scrivono). L'uso è nella prima riga di ogni file; il mondo lo apre `../gente-cammina/mondo.ts`.

- `gallerie.ts`: ogni linea servita sotto il suolo attorno a una contrada: le fermate, l'orario, quanta terra c'è sopra le rotaie, se un'altra galleria vi passa sopra, dove lo scavo manca.
- `costo.ts`: le stesse due stazioni con e senza il servizio: leggere le linee, le corse e il tick.
- `tunnel.ts`: dove le ferrovie a terra di un universo passano in un tunnel, per guardarci le rotaie.
- `prepara.mjs`: una copia fatta partita di molti, coi due viandanti in strada accanto alla bocca di una stazione.
- `browser.js`: gli aiuti nella pagina (`T851.go`, `down`, `drive`, `runs`, `wait`, `stairs`, `walk`, `film`). La CSP vieta `eval`: con la preview si copia nella cartella servita e si carica con un `<script src>`, e alla fine si toglie.

Dove, in `neapolis`: la bocca in strada a `34.5, -8.5`; la stazione sotto `37.5, 12`, la fermata dopo a `18, -60`.

Imparato (28/12/2026):

- **Le linee si leggono nelle pause**: la metropolitana ha i suoi treni circa un minuto e mezzo dopo l'apertura. `quine.pumpLines(true)` le legge subito, in mezzo minuto.
- La copia tiene il nome del suo `universe.json`: i luoghi composti sono archiviati sotto quel nome.
- La scheda di Claude in Chrome disegna una volta al secondo: `T851.drive()` fa andare il mondo al suo passo. In molti è il server a muoverlo.
- Un viandante messo con `T851.down()` sta sul pavimento della galleria; per provare la scala si parte dalla strada e si cammina (`stairs`, poi `walk`).
- Chi ricarica la pagina stando sotto il suolo si ritrova in strada: la quota non si salva.

Le misure (macchina carica, `costo.ts`): linee lette in 23,1 s senza e 27,1 s con la metropolitana; con fino a quattro carrozze le corse da 0,31 a 0,95 ms a tick (p95 0,69 → 1,87), il tick intero da 21,9 a 23,7. Le gallerie:
almeno dodici livelli di terra sopra le rotaie, nessun'altra galleria sopra, dodici caselle senza scavo su 3272, agli spigoli delle curve.

Le foto: [`docs/catture/T851/`](../../../docs/catture/T851/README.md).
