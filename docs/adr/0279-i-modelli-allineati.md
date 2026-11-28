# ADR-0279 — I modelli allineati: binari, staccionate, cancellate, siepi, tubi

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T549 (C5 di [`docs/design/terreno-ricco.md`](../design/terreno-ricco.md), § 3.3 e § 7; D4 sì di [`docs/pipeline/domande/T509.md`](../pipeline/domande/T509.md))
- **Estende**: ADR-0037 (un programma per tipo, le istanze sono semi), ADR-0224 (i terreni come dati), ADR-0242 (la mesh dei luoghi in un
  worker), ADR-0239 (lo Scultore a specialità), ADR-0269 e ADR-0275 (la copertura e la sua riparazione dal nome), ADR-0271 (il rientro)

## Contesto

Un modello di terreno ha un verso a caso: gli alberi del bosco, i massi della roccia. I binari invece sono un terreno scuro e piatto, e la
staccionata del seme un muro alto 1,6 caselle come ogni muro. Lo studio di T509 (§ 3.3) ha proposto i **modelli allineati**: un terreno che
si posa in linee disegna su ogni casella un **braccio** verso ogni vicino dello stesso codice, e il Paesaggista scolpisce il braccio, non il
pezzo intero. Il censimento dice che basta: in `orichalcum` i binari sono dritti al 60 %, fini al 25 %, a T al 12 %, curve al 3 %. L'autore
ha detto sì (D4), con la staccionata come modello allineato che resta solida come oggi.

## Decisione

1. **Un campo del terreno**, `TerrainDef.align`: `line` (le sue caselle si disegnano coi bracci) o `none` (il verso a caso di prima, e nessuna
   riparazione dal nome). Si legge senza fidarsi (`readAlign`, `src/kernel/align.ts`, puro e leggero: lo importa il worker del terreno); una
   linea solo sul suolo che si cammina (i binari), su un muro (staccionata, cancellata, tubo) o sulla vegetazione (la siepe), mai sul suolo di
   base `g` né sul sentiero `p`: il validatore dei manifest lo vuole così (`alignErrors`). Il `model` di un terreno allineato è il braccio.
2. **I bracci** (`lineArms`): uno verso ogni lato il cui vicino ha lo stesso codice (due opposti un tratto dritto, due ad angolo una curva,
   tre un incrocio, quattro una croce); una fine il suo braccio e l'opposto, così arriva al cancello, al muro o al bordo dove finisce; una
   casella sola due opposti, lungo x o lungo y come dice il suo hash. I vicini si leggono anche oltre il bordo del luogo (la finestra di
   `CHUNK_MARGIN`), e la firma del luogo tiene già le versioni dei vicini.
3. **Una classe nuova, `arm`** (`src/mj/classes.ts`): mezzo pezzo di una linea, una casella di larghezza, mezza di profondità, una d'altezza
   (20 × 10 × 20 voxel), dal mezzo della casella (y = 0) al suo bordo (y = Y − 1, il davanti); tre semi (`classSeeds`). Del **Paesaggista**
   (`CLASS_SPECIALTY`, `SPECIALTY_CLASSES`), la Fucina non la offre (`FORGE_CLASSES`), la libreria la riusa prima di scolpire (`REUSE_CLASSES`).
4. **Il renderer la gira, il kernel non la legge.** Nel worker del terreno (`chunkArrays`, `terrainmesh.ts`) ogni braccio è un'istanza del
   modello del terreno, a scala 1, nel mezzo del braccio (l'origine della forma è il centro della sua scatola), girata verso il lato
   (`armYaw`: il davanti del modello, il +y, è il +z di three), al seme che l'hash della casella e del lato sceglie. Finché il modello non è
   pronto, o dove non ce n'è uno, **i bracci sostitutivi** (`standInArm`, per ciò che il nome dice: traversine e rotaie, pali e traverse,
   sbarre, una massa di foglie, un tubo; altrimenti una barra). Il muro alto non si disegna più, né gli alberi su una siepe; la staccionata e la
   siepe stanno sul suolo accanto (la cima della casella ha il colore, la parte e la grana del primo vicino di suolo che non è una linea); una
   porta fra due linee di muro non ha architrave (il cancello nella staccionata). Le istanze dei bracci sono una cosa sola col terreno per
   l'inchiostro (`TERRAIN_THING`, come i muri che sostituiscono): niente righe dove due bracci di semi diversi si toccano. La linea viaggia
   nella copia del worker come settimo campo della tavolozza (`ChunkInput.palette`, `TerrainLook.line`), uguale byte per byte alla pagina.
   **Solo aspetto**: la staccionata resta un muro (`solid`, `free` falso, la rete e la regola 10 come prima), i binari suolo che si cammina
   col rientro della massicciata (ADR-0271).
5. **I bracci del seme**, scritti a mano (`universe/models/arm-rails|fence|railing|hedge|pipe.xml`): i binari (una traversina a metà braccio,
   cioè una ogni mezza casella anche attraverso i giunti, due rotaie a scartamento simmetrico), la staccionata (il palo nel mezzo della
   casella, due traverse fino al bordo), la cancellata (palo sottile, correnti al piede e in cima, sbarre ogni tre voxel con le punte, la
   sbarra del bordo doppia dove due pannelli si toccano), la siepe (una massa potata continua, più scura al piede, la cima sfrangiata solo
   dentro il braccio), il tubo (su una sella, gli spigoli smussati, la flangia al giunto). Il seme ruggina, consuma, fiorisce solo dentro.
   La staccionata del seme (`c`) lo dice nel suo manifest: `align: 'line'`, `model: 'arm-fence'`.
6. **La riparazione dal nome** per gli universi di prima (come la copertura, ADR-0275): un terreno che **non dice** `align` e il cui nome dice
   una linea (`alignKind`: binari, ferrovia, rotaie; staccionata, steccato, recinto; cancellata, ringhiera, inferriata; siepe; tubo,
   tubatura, condotta; e in inglese) prende `align: 'line'` e il braccio del seme del suo tipo, se il suo modello non è già un braccio;
   mai un muro di pietra o di mattoni, una palizzata, il suolo di base, il sentiero. La fa il kernel quando legge la tavolozza (`paletteOf`,
   `withAlignByName`), **in memoria, mai scritta**, solo coi bracci che la libreria ha (della classe `arm`, `isArmModel`): ogni lettore la
   vede uguale, il renderer, il worker, il `ModelDirector`, i client sottili. `align: 'none'` la spegne terreno per terreno.
7. **La Genesi e il Paesaggista.** Il Cartografo può dire `align: 'line'` dei terreni in linee (`TERRAIN_SCHEMA`); `toPalette` lo scrive e dà
   al terreno il modello da scolpire (`terreno-<nome>`, come ai boschi). Il `ModelDirector` chiede il braccio di un terreno allineato con la
   classe `arm`, l'aspetto «un braccio, mezzo pezzo dal mezzo della casella al bordo» e il contesto di come il kernel lo gira. La sezione
   «Arms» del Paesaggista dice come si fa (lungo y, centrato in x, la faccia al bordo uguale a ogni seme e dalle due parti, il seme sceglie
   solo dentro, pali e traversine a ritmo fisso); la richiesta dice i numeri (`ARM_LINE`); i controlli (`checkArm`, `ARM_CHECK`) a ogni seme:
   qualcosa a y = 0 e a y = Y − 1, la faccia al bordo uguale da x e da X − 1 − x e a ogni seme, al più 1600 triangoli (un cespuglio del seme ne
   fa 1500, un albero 6800-8500; i bracci del seme 288-1284). Il nucleo e la sezione del Paesaggista salgono di 200 token (4100).

## Conseguenze

- `orichalcum`: i binari (`x`) e la cancellata di ferro (`c`) sono linee dal nome; `neapolis`: i binari (`a`), la siepe (`j`, che aveva il
  cespuglio del seme) e la cancellata (`c`); `mesa`: i binari (`l`) e la staccionata del corral (`c`), che nei suoi luoghi pianificati non
  compaiono (lo diceva già lo studio). Nessuna chiamata e nessun commit: i bracci del seme arrivano agli universi come ogni file nuovo del seme.
- Il seme: la staccionata è una linea; l'impronta delle mesh dei luoghi del seme (`lab/scripts/impronta-terreno.ts`) resta
  `c7fa6196dd6de0c8`, perché nessuno dei 95 luoghi misurati ha una staccionata; sul contratto 0.11 (T562) è `0bac54d776e03d3b`, la stessa
  con e senza i bracci (il cambio è di T533, che tira il caso dei programmi da `System.Random`).
- Le foto in `docs/catture/T549/`.
- Contratto: aggiuntivo (kernel 0.10.48, portato sul contratto 0.11 come 0.11.1 da T562), nessuna migrazione: i cinque bracci del seme
  non dipendono dal flusso di prima (`portProgram` li lascia come sono) e con la semantica dell'originale cambiano solo i tiri del seme
  (l'usura, la ruggine, le foglie), non la forma, e i controlli dei bracci (`checkArm`) passano; un terreno che non dice `align` e il cui nome non dice una linea si disegna come
  prima.
- Non fatto: le curve vere (una curva sono due bracci ad angolo: le rotaie lasciano un piccolo vuoto all'angolo esterno, la siepe una tacca),
  una linea che continua in un codice diverso (binari su un ponte), la striscia di mezzeria della strada come linea piatta, i tubi in un
  universo vero (nessuno ne ha); la prova col Paesaggista vero è C9.
