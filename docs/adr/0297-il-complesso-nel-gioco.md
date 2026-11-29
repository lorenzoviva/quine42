# ADR-0297 — Il complesso nel gioco: la massa, l'onda, i due passi del kernel, sul lotto di un luogo e di un blocco

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T592 (M2 della catena delle strutture modulari, `docs/design/strutture-modulari.md` § 11; D/T568 chiusa dall'autore il 29/11:
  D3 A l'altezza dei piani per universo, D4 A le torri sul lotto di un luogo, D5 A le facciate a 16, D7 A le terrazze solo dove arriva una
  scala; le note del 29/11 in `docs/userchats/to-do-2026-11-29.md`)
- **Estende**: ADR-0295 (il set strutturale come modulo), ADR-0206 e ADR-0208 (il lotto di più luoghi), ADR-0214 (lo Scenografo, la via dei
  dati), ADR-0108 (la cache delle forme), ADR-0250 (la regola 10), ADR-0109 (ciò che esce)

## Contesto

T591 ha messo nel kernel il set strutturale come modulo `data` (`bricks`), le facce, il collaudo col cammino, le maschere, le stanze con la
funzione e la distinta (ADR-0295). Mancava tutto il resto della quinta prova (`lab/strutture-modulari/coerenti/`, T568): la massa col livello
degli edifici, l'onda con le maschere, la ricucitura, i voxel nella tavolozza di ogni edificio, le facciate e i tetti, e soprattutto il
complesso **nel gioco**, su un lotto e sul lotto di un blocco, dove il viandante entra in una bottega, sale la tromba delle scale fino al
terrazzo, sale una scala esterna e un soppalco. L'autore ha chiesto anche che le funzioni delle stanze arrivino a chi arreda.

## Decisione

1. **Il pacchetto resta un modulo** (D9, regola 5): accanto a `bricks` il manifest del set ha `massings` (i programmi della massa in
   `massings/<nome>.xml`, ognuno su un terreno, `lot` o `block`, coi suoi strati e il peso; `flow: "ours"` solo per la massa di T543, misurata
   col flusso di prima) e `typologies` (ciò che un edificio sceglie una volta: a che cosa serve, `use`, la tavolozza, le finestre, il ritmo, i
   balconi, la cornice, lo zoccolo, il pian terreno, il tetto, il graticcio, la grana; i valori in inglese), e `bricks.storey`, l'altezza di un
   piano dell'universo (D3 A). Il validatore ne controlla la forma (`complexErrors`); M3 aggiunge i controlli della coerenza, M4 quelli delle
   premesse della massa. Nel seme le masse e le tipologie della quinta prova per `neapolis` (l'isolato di T543 coi bassi, la villetta, la torre
   di dieci piani sul lotto di un luogo, D4 A, il quartiere), `aurora` (le case staccate coi giardini) e lo steampunk (le officine, coi piani di
   34 voxel), scritte da `tools/bricks/massings.ts`.
2. **Il complesso lo fa il kernel** (`src/kernel/complex.ts`, una funzione del modulo, della massa e del seme): la massa nel motore sulla griglia
   che il kernel prepara (l'anello del lotto, la croce di strade del blocco), gli edifici dal livello degli edifici, le maschere (`cellMasks`),
   l'onda col risolutore della `wfc` del motore (`WfcSolver`) dentro i tetti del mondo, la ricucitura con le maschere (mai fra due edifici), i
   voxel nella tavolozza della tipologia di ogni edificio, **i due passi del kernel** (`src/kernel/complexpasses.ts`, D2 A: il programma delle
   facciate su un foglio con tutte le facciate, D5 A a 16 voxel per casella, e un programma per tetto; una terrazza solo dove una scala arriva,
   D7 A), lo stiramento all'altezza dei piani dell'universo (`stretchVoxels`, entro `FORM_LIMITS`: un blocco di cinque strati al più a 34), la
   distinta (`fabricRecord`) con la funzione delle stanze dalla tipologia.
3. **Il collaudo del seme** (D8 A, `proveComplex`): il cammino del kernel sui voxel finali, da fuori, arriva in ogni vano che il grafo delle
   facce raggiunge e in ogni stanza dei pian terreni; un seme che lascia fuori una stanza o non chiude l'onda passa al seguente (`seed + 1000k`,
   `COMPLEX_RETRIES`, dentro `COMPLEX_TIME`); se nessuno regge si tiene il migliore coi suoi problemi (regola 7). Il collaudo di un set
   (`proveSet`) cammina i tasselli anche all'altezza dei piani del suo universo: un gradino di tre voxel, che lo stiramento porterebbe a quattro,
   non passa (il pianerottolo delle scale esterne del seme è stato rifatto per questo).
4. **Il complesso è una forma del gioco** (`FormRequest.complex`): il modello `complex-<ambientazione>-<massa>` non è un programma di
   `models/`; le forme lo conoscono dal modulo (la voce: una struttura del kernel, Enorme sul lotto di un luogo, Gargantuesca su un blocco, a 16
   voxel per casella, otto semi; le sue caselle dalla scatola), `runForm` lo tesse qui e nel worker del browser, la chiave della cache è la
   versione del costruttore (`COMPLEX_VERSION`), il seme, la massa, il programma della massa intero e l'impronta dei file del modulo (due hash e la lunghezza: il testo di un set è troppo lungo
   per la chiave del deposito della pagina). La forma porta `FormResult.complex`: gli edifici con la tipologia, la distinta con le stanze e la
   loro funzione, la prova del seme.
5. **Nel mondo** (finché il Cartografo non li sceglierà per regione, M5): un mondo dice se costruisce complessi (`universe.json → complexes`,
   scritto dalla Genesi per un mondo il cui tema ha un set: medievale → `aurora`, steampunk → `steampunk`, moderno → `neapolis`; il modulo è
   quello col nome dell'universo, altrimenti quello del suo tema); lì un piano nuovo di un abitato (`settles`: l'ambiente dice case, borgo, quartiere; mai un forte, un
   tempio, una torre, un interno) lontano dalla partenza è a volte (`COMPLEX_CHANCE` dal seme del mondo e dal luogo) un complesso: la sua
   struttura va prima nel piano (`structures[].complex`, il nome della massa; il seme dal luogo, `reuseSeed`), e prende il lotto di un blocco
   come una gargantuesca (`claimComplexBlock`): il lotto del luogo stesso, un **blocco di 1 × 1** col lotto di 14 caselle nell'anello di due
   (`LEAST_BLOCK`, `complexShapeFor`), o un blocco di 2 × 2 luoghi col lotto di 30, gli altri tre col piano del kernel; mai fra le taglie rare.
   Il Cartografo non lo scrive (ciò che dicesse si toglie). Gli universi di prima e il seme non lo dicono: niente cambia per loro.
6. **Le funzioni delle stanze arrivano a chi arreda**: la richiesta dello Scenografo per un complesso dice la funzione di ogni stanza
   (`MeasuredSeed.of`, `roomUseAt`) e lo schema la offre (`use`); l'arredo di un complesso (`furnishComplex`) va edificio per edificio su un
   ritaglio con un vano attorno, con la guardia di T409, solo nelle stanze dell'edificio che hanno una funzione, e un mobile sta tutto nei vani
   della funzione della sua regola (mai di traverso nel corridoio accanto); al più `COMPLEX_FURNISHING.buildings` edifici, solo quelli con una
   stanza che una regola può prendere.
7. **Ai client sottili** il manifest di un modulo col set porta `bricks`, `massings`, `typologies`, e vanno i suoi programmi (`bricks/`,
   `massings/`), come i modelli (ADR-0109: un campo nominato in `src/session/files.ts`): il client tesse i complessi che disegna e cammina.
8. Kernel **0.12.8**: un campo facoltativo del manifest e uno dei piani, un lato di blocco in più accettato, un campo di `universe.json`;
   niente cambia per gli universi della 0.12.

## Conseguenze

- Un complesso costa: il lotto di un luogo 1,3-3 s, la torre 5-6 s, il blocco 7-11 s (il collaudo col cammino ne è un terzo), un seme in più se
  il primo non regge; l'arredo di un blocco qualche secondo per edificio. Nel browser nel worker; nei mondi di molti nel processo del mondo, sotto
  i 45 s del suo guardiano (ADR-0110).
- M3 porta le tipologie a dato controllato (le misure della coerenza come soglie) e il Concilio che le scrive; M4 le masse scritte
  dall'Architetto con le premesse; M5 i complessi scelti per regione dal Cartografo e i props sostituiti; i grattacieli restano sul lotto di un
  luogo (D4 A).
- Sicurezza: nessuna superficie nuova (campi di manifest con la forma controllata, programmi MarkovJunior nei tetti del motore, niente a Lua;
  verso i client vanno i programmi del set e della massa, che sono aspetto come i modelli di `models/`).
