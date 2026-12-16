# ADR-0381 — L'idrografia oltre il visto: gli universi nati prima ricevono i fiumi senza che cambi ciò che hanno visto

Data: 2026-12-16 · Stato: accettato (task T704 del backlog, I4 dello studio [`idrografia.md`](../design/idrografia.md), § 7 e § 8; risposta
dell'autore **D1 B** in [`domande/T698.md`](../pipeline/domande/T698.md): tutti gli universi ricevono l'idrografia oltre ciò che si è visto,
dentro il visto i fiumi restano quelli di oggi) · Completa: [ADR-0370](0370-il-foglio-idrografico.md) (il foglio, i muri e gli ingressi),
[ADR-0376](0376-il-corso-nel-luogo.md) (il corso nel luogo, il segno `hydro`), [ADR-0379](0379-la-regola-10-coi-fiumi.md) (la regola 10
coi fiumi), [ADR-0136](0136-la-versione-del-kernel.md) (si sale di `Z`)

## Contesto

Con I2 un universo ha l'idrografia se la sua natura lo dice (`nature.hydro`, scritto solo dalla Genesi): i sei universi della beta, nati
prima, restavano coi fiumi del rumore per sempre. L'autore ha scelto la via B: l'idrografia anche a loro, oltre ciò che hanno visto, col
visto come un muro e i fiumi vecchi che ne escono come sorgenti dei fiumi nuovi; dentro il visto niente cambia (criterio 16). I1 aveva già
i muri (`blocked`) e gli ingressi senza lato (`old`), non chi li calcola; I2 aveva lasciato detto che `nature.hydro` vuol dire «nato con
l'idrografia» e che I4 non deve scriverlo né ricavarlo, e che il rilievo vero non sapeva quali luoghi sono di prima.

## Decisione

1. **Chi la riceve** (`Kernel.lateHydro`, `hydroWorld`): un universo la cui natura non dice `hydro`, la cui Genesi è nel registro
   (`needsGenesis` falso: il mondo d'esempio aspetta la sua), che non si legge soltanto, aperto da un kernel che non è uno specchio, e il cui
   **visto si sa**: i luoghi con un piano, dall'elenco delle mappe (`listMaps`) o dalle chiavi del magazzino dei piani
   (`ChunkStore.keys`, nuovo e facoltativo). Senza elenco, o con un elenco vuoto, niente (un universo che non ha visto niente ci riprova
   alla prossima apertura): mai un foglio fatto senza i suoi muri. `universe.json` non cambia: né `nature.hydro` né le premesse (vengono
   dalla natura e dal tema, come in `hydroPremises`). `hydroWorld()` («nato con l'idrografia, o la riceve») prende il posto di
   `nature.hydro` dove il kernel chiedeva se il mondo ha l'idrografia; `nature.hydro` resta «nato con lei» dove decide la firma del mondo
   (i piani registrati) e le regole dei luoghi senza piano.
2. **All'avvio** (`prepareLateHydro`, prima di posare un luogo): il visto, e per i fogli non ancora scritti **le acque vecchie**
   (`oldExits`): di ogni luogo visto sul bordo del visto, letto col suo piano sulla bozza e sul rilievo di prima, ogni tratto d'acqua (non il
   mare aperto) sul lato verso un luogo senza piano, col livello della sua acqua (il più basso dell'acqua ferma o del rilievo sotto il suo
   corpo nel luogo; quello del mare se lo tocca) e la casella del lato dove il fronte nuovo resta sul tratto.
3. **Il foglio** (`HydroHost.seen`): i luoghi visti nella sua cornice sono muri e **si scrivono col foglio** (`HydroSheet.seen`, facoltativo:
   i fogli di prima non lo hanno); ogni acqua vecchia è un ingresso con `from` (la cella del visto accanto, per un lato di due luoghi) e `at`
   (la casella del lato), di `OLD_STREAMS` = 2 ruscelli di portata, al livello dell'acqua vecchia. Il fronte di un ingresso vecchio sta dove
   passava l'acqua vecchia, anche sul varco e fino all'angolo (`Crossing.old`, `StrandNode.at`, `frontAt(…, corner)`): dal lato visto lì c'è
   acqua. La versione del foglio non cambia: i campi nuovi sono facoltativi e un foglio scritto senza di loro si legge com'era.
4. **I luoghi visti** (`Kernel.ofBefore`: il foglio del luogo li dice visti; una cosa scritta, non l'elenco di oggi) si posano come i loro
   piani li hanno: la bozza di prima (il generatore vede la natura senza `hydro`), nessun corso, nessun argine, il rilievo vero del
   generatore di prima (`genLand(…, before)`). Nel rilievo vero un luogo legge i vicini (i varchi allineati, l'acqua ferma che passa il
   confine): **il mondo di prima** (`TrueRelief.seen`, `Kernel.seenRelief`) è un secondo rilievo dal generatore senza idrografia, da cui un
   luogo visto legge sé, i suoi varchi e la sua acqua ferma, e da cui un luogo nuovo legge un vicino visto (lo stesso rilievo crudo: il
   suo). Un piano rifatto di un luogo visto non prende il segno.
5. **I luoghi nuovi** hanno il segno e la bozza del foglio (`nature()` dà `hydro` al generatore che disegna un luogo nuovo di un universo
   nato prima), le regole dei fiumi (`hydroRules`: il segno del piano), i guadi e le passerelle nella tavolozza. **Il client sottile**: il
   server dice il segno di ogni luogo (`ChunkView.hydro`), lo specchio lo tiene (`Chunk.hydro`) e ci applica le regole; ha sempre i guadi
   nella tavolozza e le colline con `HydroHills` (senza i livelli del server sono le colline di sempre).
6. **La versione**: il contratto con gli universi non cambia (i campi nuovi del foglio sono facoltativi, nessun piano né file di prima si
   legge diversamente): si sale di `Z`, 0.14.3.

## Conseguenze

- Misurato sulle copie dei sei universi della run 4 (`lab/scripts/idrografia-visto.ts`, uscite in
  [`lab/idrografia/misure/visto-t704.txt`](../../lab/idrografia/misure/visto-t704.txt)): nei sei, ogni luogo visto (243 di `neapolis`, 111 di `orichalcum`, 107 di `sidera`, 119 di `aurora`, 135 di `thalassa`, 280 di `astra` con le
  fasce dei pianeti) caricato da solo ha la stessa bozza, le stesse caselle e gli stessi livelli (criterio 16); coi luoghi nuovi accanto
  alle acque vecchie caricati cambiano 8 livelli di un luogo solo di `neapolis` (−2,−4), la terra che scende verso l'acqua del vicino
  come verso ogni acqua di un luogo caricato accanto. Le acque vecchie che escono dal visto: 20 in `neapolis` (12 al mare, 5 in un lago,
  3 al lato del foglio, dove il foglio accanto le riceve), 24 in `orichalcum` (13 · 9 · 2), 28 in `sidera` (17 · 9 · 2), 16 in `aurora`
  (15 al mare, 1 al lato), 10 sul pianeta Ocra Bassa di `astra` (tutte al mare), nessuna in `thalassa` (i ruscelli vecchi delle isole non
  toccano il bordo del visto); nessuna si secca né resta senza fine; tutte e 98 incontrano il fiume nuovo sul bordo, allo stesso pelo o
  un livello sopra (16 volte), tranne una di `astra` che cade di 32 livelli (una cascata nel luogo nuovo: il rilievo vero lì scende). Il
  kernel apre un universo di prima in 1,2-2,8 s in tutto (il visto e le acque vecchie compresi); il foglio, scritto, non si rifà. Nel browser: `lab/banco/idrografia-visto/` (le copie di `neapolis` e `aurora`, l'acqua vecchia che continua nel fiume nuovo al bordo del visto).
- Nei test (`tests/idrografia-visto.test.ts`): nelle colline e nel Far West ogni luogo visto ha la stessa bozza, le stesse caselle e gli
  stessi livelli da solo e coi luoghi nuovi accanto caricati; ogni acqua vecchia diventa un fiume che arriva da qualche parte e incontra il
  fiume nuovo sul bordo entro un livello.
- Due acque vecchie nella stessa cella: va avanti la più larga, l'altra finisce sul bordo come finiva prima. Un'acqua vecchia che esce dal
  visto verso un luogo di un altro foglio (il visto sul lato di un foglio) non diventa un ingresso.
- Il visto è quello dell'avvio: un luogo pianificato da un kernel di prima dopo che un foglio è scritto non è un muro di quel foglio (non
  succede: un kernel nuovo non pianifica senza il segno dove il mondo ha l'idrografia).
- Dove il segnale della Genesi manca dal registro (il server ne manda gli ultimi 300 commit) l'universo non riceve l'idrografia finché non
  lo ha: è la stessa domanda che decide se lanciare la Genesi.
- Sicurezza: nessuna superficie nuova. `ChunkView.hydro` è un booleano che lo specchio legge solo se `true`; i campi nuovi del foglio si
  leggono senza fidarsi (`sheetErrors`: `from` accanto a `cell` per un lato di due luoghi, da un luogo visto a uno nuovo; `seen` in ordine e
  dentro il foglio); nessuna rotta nuova.
