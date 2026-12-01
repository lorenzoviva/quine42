# ADR-0326 — I props dei complessi a posteriori: il voxel del tassello non si disegna mai, il posto prende un modello della libreria o niente

Data: 2026-12-01 · Stato: accettato (task T645 del backlog) · Aggiorna: ADR-0302 (i props dai tag, T595) · Riferimenti: ADR-0295 (il set
strutturale), ADR-0297 (masse e tipologie), ADR-0313 (la torre `landmark`)

## Contesto

Con T595 (ADR-0302) i props dei tasselli di un vano all'aperto (`replaceable`) vestono il modello della libreria `prop-<ambientazione>-<tipo>`
e, per posto, una sua variante. Dove il modello manca, però, restava il prop del set: i voxel del tassello. In `neapolis` l'autore (1/12)
vedeva ancora le transenne a strisce rosse e bianche sui tetti (i pali dei panni del set, `laundry`), gli alberi a basso dettaglio e i
cespugli cubici. La causa: la libreria di `neapolis` non ha alcun modello di prop (la generazione ripresa non li ha chiesti: T640), e il gioco
ricadeva sui voxel del tassello; le altre ipotesi (tasselli più grandi di un vano, set di prima di T595) non reggono: i 16 tasselli coi props
di `neapolis` sono tutti di un vano, con il loro posto, e la copia dell'autore ha il set del seme.

L'autore ha detto la via: non togliere i props dalla WFC (lì il posto è coerente con l'edificio, ed è più economico), ma sostituirli o
toglierli dopo: le transenne alte sui tetti diventano fili per i panni, lavatoi, sul grattacielo una grande antenna, o spariscono.

## Decisione

1. **Il voxel del tileset di un prop non si disegna mai** (`dressProps`, `propShown`): di ogni prop di un tipo che la libreria sostituisce
   (tutti quelli con una classe in `PROP_CLASS`) il kernel toglie sempre i voxel delle sue lettere; resta il posto taggato, nella distinta
   (`PropRecord.none` dove non sta niente). Il lucernario, che è del tetto, resta del set. La WFC e i set non cambiano. Togliere i voxel di
   un prop non chiude mai un passaggio: nei tre set del seme ogni tassello coi props, senza di essi, tiene facce, pavimento e cammino.
2. **A ogni posto una variante, compreso il niente** (`PROP_VARIANTS`, `propVariants`, `pickWeighted`): una tabella per tipo e per posto
   (tetto, cortile, giardino, strada, vicolo) di varianti con un peso, `none` fra esse; tirata dal seme del complesso e dal vano, la stessa su
   ogni macchina. Sul tetto il posto della transenna dà i panni stesi, il lavatoio con la tettoia, **l'antenna solo su un edificio alto** (la
   massa `landmark` o da `PROP_TALL` piani) o niente; un tipo senza tabella il suo modello o niente.
3. **Si sceglie fra ciò che c'è**: una variante entra nel sorteggio solo se la libreria ha il suo modello e il modello entra nel vano
   (`propFit`); altrimenti resta `none`. Offline e con i modelli locali, senza modelli, i posti restano vuoti. Alberi e cespugli senza un
   modello proprio prendono quello della libreria della loro classe (`propStandIn`, `PROP_STAND_IN`: il più votato fra gli approvati
   dall'Artista, se no il modello del seme della classe), mai i voxel.
4. **Lo Scultore è chiesto anche delle varianti nuove** (`wantedProps` con le varianti dei posti alti): l'antenna per i tetti delle torri.
5. Se il collaudo del seme perde un passaggio coi modelli, i vani accanto, poi tutti, restano **vuoti** (non più col prop del set).
   `COMPLEX_VERSION` sale a 8: ogni complesso si rifà.

## Conseguenze

- Nessun universo cambia sul disco: nessuna migrazione, nessuna chiamata. I complessi di prima si rifanno col kernel nuovo.
- Un complesso senza la libreria dei props è più spoglio (niente cespugli, panni, lampioni del set) finché il `ModelDirector` non li fa
  scolpire o indossare (T640 ripara la richiesta in `neapolis`).
- `ComplexInfo.props` conta anche i posti vuoti (`none`).
