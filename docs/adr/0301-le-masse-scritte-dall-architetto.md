# ADR-0301 — Le masse per ambientazione: le premesse dell'autore, l'Architetto che scrive la massa del suo universo, le scale esterne dove la massa le posa

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T594 (M4 della catena delle strutture modulari, `docs/design/strutture-modulari.md` § 11; D/T568 chiusa dall'autore il 29/11:
  D2 A il Concilio scrive le masse, D4 A la torre sul lotto di un luogo, D6 A i bassi di `neapolis`, D9 A le masse del seme come iniziali
  e il pacchetto un modulo; le note del 29/11 in `docs/userchats/to-do-2026-11-29.md`: troppe scale esterne in `aurora` e nello steampunk)
- **Estende**: ADR-0297 (il complesso nel gioco), ADR-0295 (il set strutturale come modulo), ADR-0239 (lo Scultore a specialità), ADR-0299
  (le tipologie come dato, T593: entrato prima, le sue tipologie e i suoi pesi del set sono la base su cui stanno le scale di questo ADR;
  integrato con T607, che ha portato questo ADR da 0299 a 0301)

## Contesto

T592 ha messo nel gioco il complesso con le masse della quinta prova scritte a mano (`tools/bricks/massings.ts`): l'isolato di T543 coi
bassi, la villetta e la torre di dieci piani per `neapolis`, le case staccate coi giardini per `aurora`, le officine per lo steampunk. Mancava
ciò che la catena dà a M4: le **premesse dell'autore** del 28/11 (i piani, gli edifici staccati o accostati, il verde, l'impronta) come
controlli del kernel, e la massa **scritta dall'Architetto** per il suo universo. Nel browser T592 aveva visto lo steampunk posare le scale
d'emergenza nei cortili e sui terrazzi, a due a due senza porta: il «troppe scale esterne» dell'autore del 29/11, rimandato a M4.

## Decisione

1. **Le premesse sono dati del modulo** (`MassingPremises`, `premisesErrors` in `src/kernel/complex.ts`): `premises` accanto a `massings`,
   quelle dell'autore per l'universo, che ogni massa del modulo tiene, e `massings[].premises`, quelle che una massa promette; ogni premessa un
   limite `{ min, max }`: `storeys` (i piani di stanze di ogni edificio), `footprint` (i vani di ogni edificio), `buildings` (gli edifici di un
   seme) per ogni edificio e ogni seme, `touching` (la quota degli edifici accostati a un altro) e `green` (la quota di giardino della terra
   libera dentro l'anello) in media. Una massa tiene l'intersezione delle due (`premisesFor`): le sue non allargano mai quelle dell'autore.
2. **Le misure sulle lettere della massa** (`src/kernel/massing.ts`, `measureMassing`): quelle della quinta prova (`premisesOf`), lette dal
   kernel sulla massa invece che sui voxel, gli edifici come si vedono (`apartBuildings`: due case lontane con la stessa tipologia sono due).
   Il seme (`tools/bricks/massings.ts`, `PREMISES`): `aurora` mai oltre tre piani, al più 12 vani, mai accostate, almeno metà della terra
   libera a giardino; `neapolis` fino ai dieci piani della torre, l'isolato accostato (almeno metà), la villetta sola nel suo giardino, la
   torre almeno otto piani; lo steampunk da due a quattro piani, al più 16 vani, staccate. Ogni massa del seme le tiene su sei semi.
3. **L'Architetto scrive la massa del suo universo alla Genesi** (`genesis.massing`, `src/kernel/agents/architect.ts`, `Kernel.genesisMassing`):
   in un mondo che costruisce complessi, una chiamata dello Scultore delle strutture con la specialità `architect` e la guida
   `prompts/agents/sculptor/massing.md`: la griglia del lotto di un luogo, le lettere della massa, come sta un edificio, il livello degli
   edifici con una classe `a`-`d` per edificio, le premesse dell'universo, le tipologie, una massa del modulo come esempio; risponde col
   nome, il `concept`, i `layers`, il programma, i pesi delle tipologie e ciò che promette. **La scelta delle tipologie la aggiunge il kernel**
   (`withChoice`, `choiceXml`, lo stesso nodo del seme: i simboli `#100 + 4k + h` nei valori). **Il collaudo** (`proveMassing`): la forma, il
   programma sui sei semi di prova (finisce, lascia solo le lettere della massa, un edificio almeno, un piano in ogni edificio), le premesse,
   l'onda del set sul lotto e il cammino del kernel (`buildComplex` senza i due passi); il nome passa dalla quarta parete. Ciò che non regge
   torna una volta col motivo e le misure; la massa che regge entra nel modulo (il programma in `massings/<nome>.xml`, la voce col peso 1 e le
   premesse che tiene) nel commit della Genesi. I modelli locali scrivono il campione (case di due piani staccate coi giardini, che regge il
   set e le premesse di tutte e tre le ambientazioni). Per ora solo sul lotto di un luogo: il collaudo di un blocco tesserebbe 480 × 480
   voxel; le masse a mondo acceso e per regione sono di M5, quelle di un pianeta di M7.
4. **Le scale esterne solo dove la massa le posa** in `aurora` e nello steampunk (`GroundKit.stairs`, `massing`): il tassello della scala
   esterna sta solo sul piede `x` e sulla testa `u` (le maschere chiedono la porta in cima), mai in un cortile né su un terrazzo; `neapolis` come
   in T543. Con T593 (ADR-0299), entrato prima, le masse sono le sue: `aurora` posa prima le case con la scala dentro, poi al più
   un profferlo in un blocco dove resta posto (nessuno sul lotto di un luogo), lo steampunk prima al più due scale d'emergenza di ferro scuro
   contro un'officina con la porta in cima (nessuna sul lotto); i pesi dei tasselli sono quelli di T593 (`GroundKit.weights`). Questo ADR
   aggiunge che fuori da quei posti la scala esterna non sta.
5. Kernel **0.12.13** (scritto come 0.12.11, portato da T607 dopo T593 e T512): un campo facoltativo del manifest, un compito della Genesi; gli universi della 0.12 restano buoni (i loro moduli del set
   non toccati prendono il seme nuovo al caricamento).

## Conseguenze

- Una Genesi di un mondo con un set costa una chiamata in più allo Scultore delle strutture, e uno-tre secondi di collaudo per risposta.
- Le premesse e le misure sono quelle che M5 userà per le masse che crescono a mondo acceso e per regione, e M7 per i pianeti.
- Sicurezza: nessuna superficie nuova (un campo di manifest con la forma controllata, un programma MarkovJunior nei tetti del motore, niente a
  Lua né al server; le premesse non vanno ai client).
