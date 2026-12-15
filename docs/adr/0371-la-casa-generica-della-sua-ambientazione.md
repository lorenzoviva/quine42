# ADR-0371 — La casa generica della sua ambientazione

Data: 2026-12-15 · Stato: accettato (task T712 del backlog, dall'esito di T640 e dal quadro dello step 44) · Riferimenti: ADR-0366 (il
fantasma), ADR-0134 (le case comuni del mondo), ADR-0310 (`setting`), ADR-0037 e ADR-0041 (ogni aspetto è un programma), lo studio di T700
(`docs/design/taglia-minima-abitabile.md`)

## Contesto

Dopo ADR-0366 un edificio che aspetta il suo modello è il fantasma ciano; il generico del seme (la «Casa a graticcio» `structure`, la «Casetta»
`building`, medievali) si vede ancora dove **non si aspetta niente**: un lotto senza struttura chiesta in un mondo senza casa comune sua, una casa
delle imprese, un modulo di classe edificio che non nomina un modello. La misura di T712 (`lab/scripts/generico-setting.ts`): nei sei universi
della run 4, entro 3 luoghi, il generico c'è solo in **aurora** (13 lotti: 11 Casette, 2 Case a graticcio), dove è giusto (le sue case sono
quelle del seme, ADR-0134); ma **ogni Genesi offline** lo mostra, in ogni ambientazione, perché i modelli locali non scrivono `common_houses` e il
mondo non ha casa comune sua: una Genesi moderna, futuristica o del vuoto nasce con le case a graticcio medievali. E tutte e due sono sotto la
soglia abitabile di T700 (la Casetta 1,60 × 0,80 caselle, piena; la Casa a graticcio 3,8 caselle² di pavimento).

## Decisione

1. **Un generico per classe e ambientazione nel seme** (regola 11): `structure-<ambientazione>` e `building-<ambientazione>` in
   `universe/models/` per le sei ambientazioni della Genesi che non sono medievali (`GENERIC_SETTINGS`: steampunk, moderno, futuristico, western,
   pirates, space), dodici programmi scritti da `tools/generici/` (il generatore riscrive i file; `--prova` e il test dicono se il seme li ha così):
   scatole di poche parti, i colori e la forma dell'età (mattoni e ardesia col comignolo; intonaco col tetto piano, gli scuri e la tenda; pannelli
   bianchi con la fascia di vetro; assi col falso fronte e il portico; calce coi coppi e la veranda; lamiera a botte con gli oblò e la lampada).
   L'ambientazione medievale tiene `structure` e `building` del seme: aurora resta com'è.
2. **Si entrano** (la soglia dello studio di T700): un piano dalla porta, la porta alta 1,875 caselle e più larga di un corpo, una stanza di
   almeno 3 × 3 caselle sotto un soffitto alto un piano, a 16 voxel per casella; la piccola è di 3,25 caselle (sui lotti di 3 sporge di 1/8 per
   lato, come il fantasma tiene tutto il lotto), la grande di 4,375, sui lotti di 5 e più. Il piano di sopra delle grandi a due piani è chiuso
   (si vedono le sue finestre, non ci si sale).
3. **Le sceglie `Forms.resolve`**: un edificio che non aspetta niente veste `<classe>-<ambientazione>` se la libreria ce l'ha, altrimenti il
   generico della classe; ciò che aspetta il suo modello resta il fantasma (ADR-0366). L'ambientazione (`genericSettingOf`) è il tema della Genesi
   se è uno dell'elenco parola per parola, altrimenti quella del set dei complessi che l'universo dice (`universe.json → setting`: aurora il
   medievale, neapolis il moderno, steampunk), altrimenti nessuna (un tema scritto a mano senza set: il seme, come oggi).
4. **Sono generici** (`GENERIC` di `modeldirector.ts`): non si rigenerano, lo Scenografo non li arreda come un tipo, il modello vero li
   sostituisce; non sono esempi dello Scultore né modelli da riusare (`isSettingGeneric`), perché sono case di un'età.
5. Arrivano negli universi di oggi come ogni modello nuovo del seme (`upgradeFromSeed`); il contratto non cambia: kernel 0.13.54.

## Alternative scartate

- **La risposta locale della Genesi con `common_houses`**: offline il mondo avrebbe una casa comune che nessuno scolpisce, e i lotti sarebbero
  fantasmi per sempre; e il modulo che non nomina un modello resterebbe medievale.
- **Un generico per `setting` (i tre set dei complessi)**: lascia fuori quattro ambientazioni su sette (futuristico, western, pirati, spazio).
- **Il fantasma anche per ciò che non aspetta niente**: un mondo offline sarebbe tutto di blocchi ciano, e il fantasma dice «arriva», non «è così».
- **Programmi scritti a mano uno per uno**: dodici file da tenere coerenti (soglia, porta, scale); il generatore li tiene uguali e misurabili.
