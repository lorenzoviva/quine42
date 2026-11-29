# ADR-0307 — I pianeti e le stazioni coi complessi

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T597 (M7 della catena delle strutture modulari, `docs/design/strutture-modulari.md` § 11 e § 9; D11 A di D/T568: masse e
  tipologie per pianeta, il set strutturale condiviso, la stazione del vuoto come complesso; la risposta dell'autore a D7 di T543:
  «all'arrivo su un pianeta un set va bene, poi crescono; più tipi di edificio sullo stesso pianeta»)
- **Estende**: ADR-0302 (i quartieri delle regioni), ADR-0297 (il complesso nel gioco), ADR-0299 (le tipologie come dato), ADR-0236 (i pianeti,
  i livelli di dettaglio del globo), ADR-0233 (le stazioni e gli asteroidi del vuoto)

## Contesto

Con M5 i complessi di un mondo stanno nei quartieri delle sue regioni, ma un mondo del vuoto coi pianeti li tirava tutti dagli stessi quartieri:
le città di Aldora e quelle di Velmar erano le stesse della terra, diverse solo per seme (la B di D11, che l'autore non ha scelto). Le stazioni
dell'orbita restavano una superellisse di pavimento su cui gli ambienti del Cartografo posano ciò che posano, mai un complesso. E il globo di un
pianeta, da lontano, non mostrava le sue città: i livelli di dettaglio leggono solo il generatore del terreno. Lo studio (§ 9) diceva che la massa
è una funzione del seme e del luogo, quindi il globo la può dipingere senza tessere niente.

## Decisione

1. **I quartieri di una fascia** (`QuarterSpec.band`, `quartersOfBand`): un quartiere può dire la sua fascia (0 l'orbita, 1-8 un pianeta;
   `quartersErrors` la vuole intera e in quell'intervallo). In un mondo coi pianeti un luogo tira solo i quartieri della sua fascia; in un mondo
   senza, solo quelli senza fascia: un quartiere di un pianeta non scende mai sulla terra e non passa a un altro pianeta. Il set strutturale
   resta uno, condiviso (D11 A); ciò che cambia da un pianeta all'altro sono le masse e le tipologie che i suoi quartieri pesano, e ciò che vi
   cresce (le tipologie, le masse e le varianti dei vani di ADR-0302, dentro le strutture nuove dell'ora).
2. **Il quartiere di un pianeta** (`quarterFor`, `bandRegion`): una regione su un pianeta ha il quartiere della sua fascia che il Cartografo le
   sceglie (`region.quarter`, fra quelli della fascia, o uno nuovo, che prende la fascia); un luogo del pianeta fuori da ogni regione ha il primo
   quartiere del pianeta, scritto la prima volta che un suo luogo è un complesso, chiedendo al Cartografo il quartiere del pianeta come di una
   regione (il nome del pianeta, la sua natura). Ciò che il Cartografo non dà, e i modelli locali, è la **regola del kernel** (`bandQuarterRule`):
   un quartiere della terra tirato dal seme del pianeta, coi pesi tirati di nuovo (mai 0 dove erano, mai sopra 1), della fascia, col nome del
   quartiere e della fascia; scritto nel modulo con un commit del Concilio come ogni quartiere nuovo. Al Cartografo vanno solo i quartieri della
   fascia e le masse delle città (un nome già preso nel modulo si rinomina, `simpleName`).
3. **La stazione del vuoto come complesso** (`MassingSpec.body: 'station'`, `MASSING_BODIES`): una massa di una stazione sta solo sul lotto di un
   luogo (`massingsErrors`), solo su una stazione, e su una stazione solo lei (`massingFor(…, body)`: le masse delle città mai, i pesi del quartiere
   non contano). In `askComplex`, nell'orbita di un mondo del vuoto, un luogo tutto di pavimento di una stazione (nessuna casella del vuoto nella
   bozza), lontano dalla partenza, tira il complesso come un abitato (`complexDrawn`) e indossa la massa della stazione, qualunque ambiente il
   Cartografo gli abbia dato; un asteroide e il vuoto mai. Il seme (`stationXml` in `tools/bricks/massings.ts`, la massa `station` di ogni modulo):
   la **sala** di 3 × 3 vani e due piani con la tromba delle scale dentro e la **cupola** per tetto, i **moduli dello scafo** (uno o due, di un
   piano e col tetto basso, staccati) dove l'ambientazione lascia un edificio di un piano (non nello steampunk, che ne vuole due), e le
   **passerelle** che da un edificio vanno dritte al bordo del lotto, sul pavimento della stazione; in `aurora` la terra libera sono i giardini
   della stazione (le premesse dell'autore valgono anche lì). Le tipologie `stazione-cupola` e `stazione-modulo`, nei colori di ogni
   ambientazione, stanno in coda alle altre (gli indici dei programmi di prima non cambiano) e reggono `typologyErrors` e `proveTypology`. Gli
   approdi delle capsule restano quelli del kernel sul bordo della stazione (ADR-0234): le passerelle non sono moli.
4. **La cupola** (`roof: 'dome'`, `ROOF_SHAPES`; `domeXml`, `DOME` in `src/kernel/complexpasses.ts`): un tetto di una tipologia che il passo dei
   tetti alza, come gli altri, con un programma MarkovJunior del kernel sul ritaglio dell'edificio: l'impronta è l'ellisse dentro il contorno della
   cima (un voxel dentro), il tamburo sale dritto, il guscio si chiude ripido (un voxel dentro ogni due su), poi a 45°, poi più piatto in cima, a
   fasce dei due colori del tetto; il solaio attorno resta un solaio. L'Architetto può darla a una tipologia che scrive.
5. **I complessi nel globo da lontano** (`Kernel.planetComplexAt`, `complexRise` in `planets.ts`, `levelGeometry` in `src/render/planet.ts`): il
   primo tiro di `askComplex` è una funzione pura del seme e del luogo (`complexDrawn`, `COMPLEX_DRAW`: la quota dei luoghi, quella dei blocchi,
   la distanza dalla partenza e, su un pianeta, dal suo approdo). Il globo chiede, per il punto che ogni cella campiona, la massa che il luogo ha
   (il piano di un luogo pianificato e caricato) o avrebbe (il tiro del seme su una parte `GLOBE_SETTLED` dei luoghi, perché da lontano non si sa
   quali saranno abitati, coi pesi del primo quartiere del pianeta): i piani e il colore del muro della tipologia più pesata. La cella si alza
   sopra il suo suolo: vicino (celle fino a `COMPLEX_NEAR` caselle) quanto il complesso è alto, più lontano un gradino sopra la roccia; il colore è
   quello del muro. Solo disegno: niente nella cache dei livelli (`LOD_VERSION` non cambia), niente sul filo, il kernel non lo legge.
6. Kernel **0.12.19** (0.12.15 nel branch, portato a 0.12.19 da T622): campi facoltativi del manifest (`band`, `body`, il tetto `dome`); gli universi della 0.12 restano buoni (un mondo senza
   pianeti e senza stazioni ha i complessi di prima; un pianeta di un universo di prima prende il suo quartiere la prima volta che serve).

## Conseguenze

- Il primo complesso di un pianeta costa una chiamata al Cartografo (come una regione), e ciò che chiede di crescere dentro il tetto orario.
- Una sala della stazione si tesse in 1,4-2,8 s (il collaudo del seme pieno in tutti i semi provati), come un lotto di una città.
- Le misure e le foto: `npx vite-node lab/scripts/strutture-stazione.ts -- --foto`, in `lab/strutture-modulari/stazione/`.
- Non provato: le chiamate vere al Cartografo per un pianeta (solo i modelli locali, la regola del kernel); il globo nel browser (il task
  non chiede la verifica nel browser); il primo complesso di un pianeta lontano dalle città che il seme dipinge da lontano coincide col tiro del
  seme, ma da lontano non si sa se il luogo sarà un abitato (`GLOBE_SETTLED` è una stima).
- Sicurezza: nessuna superficie nuova (campi del manifest con la forma controllata, programmi MarkovJunior del kernel nei tetti del motore, il
  Concilio che scrive solo nel modulo, `councilMayWrite`; niente a Lua né al server; il globo solo nel client).
