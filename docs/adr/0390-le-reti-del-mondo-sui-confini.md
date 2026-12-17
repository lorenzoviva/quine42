# ADR-0390 — Le reti del mondo sui confini: il tipo di rete come modulo, il grafo puro, la sede di un confine, il profilo e le opere, le curve senza gomiti, l'appoggio `border` e `field`

Data: 2026-12-17 · Stato: accettato (task T729 del backlog, tappa C7 della catena delle scale) · Completa: ADR-0342 (l'IA scrive la
libreria, il kernel compone il mondo), ADR-0345 (le contrade), ADR-0370 e ADR-0376 (il foglio idrografico e il corso nel luogo), ADR-0386 (il
foglio che gli strati condividono) · Prepara: la sede nei luoghi (C8), che sostituirà nei luoghi nuovi le strade larghe (ADR-0271) e le reti
del sottosuolo sotto i soli complessi (ADR-0316, ADR-0321)

## Contesto

Strade, rotaie, metropolitane e fogne non sono mai entrate nel gioco: ogni tentativo ha lavorato dentro un luogo o dentro la forma di un
complesso, e nessuno ha deciso **prima dei luoghi** dove passa una rete (lo studio di T679,
[`docs/design/reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md), § 4: dieci cause, tutte violazioni di «uno strato non legge lo
strato sotto né ciò che è caricato»). Lo studio propone il **demanio del mondo**: le reti sui confini fra i luoghi, i lotti dentro. L'autore
l'ha accolto (6/12, D1 A di T679), ha chiesto le strade larghe il doppio (D4) e che la griglia in città sia «una primitiva del kernel con
implementazione variabile gestita tramite modulo indipendente dell'universo», senza «limitarlo in potenza» (D5: i tubi pneumatici di
`sidera` a metà partita). Lo studio di T696 ([`docs/design/catena-delle-scale.md`](../design/catena-delle-scale.md), §§ 6, 8.2) l'ha
messo nella catena delle scale come strato 3 e ne ha fatto la tappa C7: **il grafo, puro**, prima che un luogo cambi. Il 15/12
(`D/fuori-griglia`, A) l'autore ha aggiunto due vincoli: **i binari e le linee veloci non girano a gomito** (raggio di almeno 6 caselle,
tagliando l'angolo del luogo del nodo, che lo riserva prima), e il contratto dell'**appoggio** (`border` o `field`) va tenuto pulito e
aperto a qualunque rete: compatibile con l'idrografia (i fiumi sono già una rete del campo) e pronto per le strade e le ferrovie organiche
fuori città (C22).

## Decisione

1. **Il tipo di rete è un modulo** (`src/kernel/worldnet.ts`): un modulo dati `net.<nome>` col campo `net` nel manifest (`NetSpec`, regola
   5), letto senza fidarsi entro `NET_LIMITS` (`netErrors` nel validatore, regola 2; `readNet`, `netTypes`): l'appoggio (`support`), il
   livello (`above`, `ground`, `under`, `deep`), il rango, il tracciato (`route`), la sezione con le fasce (`section`; `narrow`, `station`,
   `shared`), la pendenza in livelli a casella, il raggio, le opere che costruisce e quanto lunghe, il passo dal suolo di ciò che non sta a
   terra, e ciò che i task dopo useranno (`spots`, `supports`, `service`: letti e limitati). Uno scritto male resta fuori. **Il kernel non
   ha il nome di nessuna cosa di un universo**: sa che cosa è una fascia, una pendenza, un raggio.
2. **Le sezioni doppie** (`SECTIONS`, § 6.1 dello studio): la via 2 · 4 · 2, la via col tram 2 · 1 · 2 · 1 · 2, il viale 2 · 1 · 6 · 1 · 2,
   la maestra 1 · 4 · 1, la ferrovia 1 · 2 · 1 e la stazione 2 · 2 · 2, il canale 2 · 4 · 2, il sentiero 2, le strette. Le fasce sono un asse
   chiuso (`STRIPS`); una sezione è larga un numero pari di caselle, metà per luogo, al più 12; quella di una rete col raggio è uguale dai
   due lati.
3. **Il grafo** (`WorldNets`) è una funzione del seme, dei tipi e di una **sorgente del suolo** (`NetSource`: il livello e che cosa è una
   casella, la densità del distretto di un luogo, i confini che il mondo tiene già). Un **nodo per contrada** (l'angolo della sua cella
   più vicino al suo punto che sta all'asciutto); una **tratta** dal nodo di una contrada a quello accanto, lungo i confini, **intera o
   assente**; una **linea** sono le tratte di una fila o di una colonna di contrade. Tre tracciati li fa il kernel: `wards` (fra tutte le
   contrade vicine), `line` (su file e colonne tirate dal seme, una ogni `every`), `grid` (i confini di un distretto abitato, ognuno o uno
   su due).
4. **Il tracciato a programma** (`route: { program }`, il secondo livello della primitiva dello studio, § 6.3): un programma MarkovJunior
   della libreria sul **foglio del distretto** (`src/kernel/districtsheet.ts`, sopra il foglio di ADR-0386), a maglia doppia: una cella un
   luogo, fra due celle il confine, agli incroci l'angolo. Un foglio copre una cella del reticolo delle contrade con un anello di contesto;
   **ogni confine è di un foglio solo** (quello del luogo che gli dà il nome), quindi nessun foglio ne aspetta un altro. Il kernel prepara
   ciò che sa (`ROUTE_SHEET`: terra, abitato, acqua; confini liberi, con un ponte, non costruibili, di una rete prima, di un altro foglio;
   angoli, nodi delle contrade, dove passa una rete prima), il programma lascia la sua lettera sui confini che prende, il kernel controlla
   e costruisce. Gira a scalini (i semi seguenti); se non finisce il tipo lì non posa niente.
5. **Il profilo e le opere**: la quota di una sede è intera, casella per casella. Fra due **punti fermi** (i nodi, le svolte, gli incontri)
   il profilo più dolce entro la pendenza (il mezzo fra i due inviluppi del suolo, come nella prova di T679), in piano attorno a ogni punto
   fermo, mai sotto un'acqua che attraversa. Ogni casella dice ciò che chiede al suolo (`WORKS`: niente, terrapieno, trincea, ponte,
   viadotto, galleria). Un'opera più lunga di quanto il tipo costruisce, due punti fermi troppo distanti in quota, un confine di altri: il
   tracciato non regge; se nessuno regge la tratta **non c'è e dice perché** (`NET_WHY`): è un rifiuto, uguale per tutti, mai una strada
   contro un dirupo. Per `grid` e per i programmi un pezzo di meno di sei confini che non tocca nient'altro non si posa: **mai uno spezzone**.
6. **L'accordo fra ciò che si incontra, senza ordine**: (a) il rango è una gerarchia, un tipo sa solo di quelli prima; (b) chi viene dopo
   prende la quota di chi c'è già dove lo incontra a terra, e non la prende se quello passa sopra o sotto; (c) una sede sola per confine a
   ogni livello: chi arriva dopo lo lascia o lo divide con la sezione che ha scritto per i due (`shared`), sul profilo che c'è, dove la sede
   sta a terra per tutto il confine; (d) le
   tratte di uno stesso tipo hanno un punto fermo a ogni angolo dove i loro tracciati si incontrano o si separano, alla quota che vi ha la
   prima di loro tracciata da sola; i tracciati che lo decidono sono quelli che ogni tratta prende da sola, costruiti o no dopo. Così un
   tronco condiviso ha un profilo solo, e nessuna tratta aspetta la forma finale di un'altra.
7. **Mai un gomito**: un binario (una sezione con una fascia `track`) e ciò che corre su linee hanno un raggio di almeno 6 caselle, anche
   se non lo dicono; chi ne dice uno più piccolo torna col motivo. Dove una rete col raggio svolta, e dove due suoi confini ad angolo retto
   si incontrano da soli, c'è un **arco** (`NetCurve`) che taglia l'angolo del luogo dentro la svolta: il nodo è un punto fermo, la curva
   è in piano, e il luogo riceve l'angolo riservato fra ciò che gli dice il grafo, prima di comporsi.
8. **La sede su un luogo** (`src/kernel/netseat.ts`, `placeSeat`): ciò che C8 scriverà. Per ogni livello le caselle tenute (la rete, la
   fascia, la quota, l'opera), i quadrati dei nodi, gli archi, ciò che passa sopra o sotto un'altra sede; i fronti dei quattro lati; il
   testo di ogni lato, uguale per i due luoghi (ciò che un piano firmerà: la firma dello studio, § 5.4).
9. **L'appoggio** (`support`): `border` è questo grafo; `field` un corso tracciato dal terreno. **Il contratto è uno, ed è quello
   dell'idrografia**: i **fronti** sui lati di un luogo, uguali per i due luoghi di un lato (`NetFront` ha la forma di `WaterFront`), e le
   caselle dentro; i fronti decidono il bordo, i tratti riempiono il dentro. L'idrografia si legge già così (`waterPart`), e dà al grafo i
   fronti che attraversano un confine (`waterCrossings`): una sede li passa su un ponte. Un tipo `field` passa il validatore e non ha sedi
   nel grafo finché non c'è chi lo traccia (C22). Lo studio chiamava la sede `course`: è già il corso dell'idrografia, quindi nel codice la
   sede è `seat`.
10. **La prova di un tipo** (`src/kernel/netproof.ts`, `proveNet`, regola 2): la forma, il programma come testo, e il tipo su otto semi e
    due rilievi del kernel fatti dal solo seme (colline con le acque, terrazze coi dirupi), ogni sede camminata. Chi non posa niente, un
    programma che non finisce, un gradino che non si cammina tornano col motivo e le misure.
11. **Puro**: niente scrive un luogo e nessun universo cambia. Il seme non ha tipi di rete; `Kernel.netSource()` legge il rilievo e la
    bozza di ogni luogo e non posa niente; il campo `net` non esce dal server (regola 8f: non è negli elenchi di `src/session/files.ts`).
    Sicurezza: nessuna superficie nuova. `KERNEL_VERSION` sale di `Z` (0.14.12).

## Alternative scartate

- **Un punto fermo a ogni angolo che un'altra tratta del tipo potrebbe attraversare** (il rettangolo dei suoi due nodi), invece che dove i
  tracciati si incontrano davvero: non chiede di tracciare le vicine, ma dimezza le tratte fatte (sui rilievi di prova la ferrovia dal 69 al
  34 % nelle colline, la strada dall'80 al 47 % sulle terrazze).
- **I punti fermi sempre alla quota del suolo**, anche agli incontri fra tratte e alle svolte: semplice, ma un incontro in mezzo a un
  tronco in trincea o in galleria lo spezza. Alla quota della prima tratta, e con le svolte a una quota loro entro la pendenza, la ferrovia
  sulle terrazze passa dal 25 al 41 % e la strada dall'80 all'88 %.
- **Un campo di quote per angolo** (il mezzo degli inviluppi su tutto il reticolo): accordo gratis, ma una montagna accanto alza la sede
  di chi corre nella valle.
- **Decidere i confini contesi a mondo acceso** o per chi arriva prima: è la dipendenza dall'ordine che ha fatto fallire i tentativi di
  prima.

## Conseguenze

- **Le misure** (`npx vite-node lab/scripts/reti-grafo.ts -- colline|far-west --semi 8 --contrade 2 --foto lab/reti/grafo`, in
  [`lab/reti/misure/grafo-colline.txt`](../../lab/reti/misure/grafo-colline.txt) e `grafo-far-west.txt`, le carte in
  [`lab/reti/grafo/`](../../lab/reti/grafo/)): otto semi per rilievo, 25 contrade a seme, sei tipi di riferimento (una ferrovia a linee,
  una maestra fra le contrade che ne divide la sede, le vie e le fogne di una città, un anello e un albero di tubi da programmi). In tutti
  i sedici mondi tre ordini danno lo stesso mondo, ogni casella di sede continua oltre il bordo, un corpo percorre ogni tratta. Nelle
  colline la maestra fa il 91 % delle tratte fra contrade col nodo (261 su 287) e la ferrovia il 71 % (100 su 141), senza viadotti né
  gallerie, con 232 curve e nessun gomito; nel Far West il 54 % (156 su 289) e il 28 % (40 su 142), con viadotti e gallerie sul 9 % delle
  caselle della maestra e sul 20 % di quelle della ferrovia. La maestra da sola, come la misurava la prova di T679, fa il 91 % e il 57 %
  (lì 87-100 % e 57-86 %); la ferrovia ne fa meno (lì 95-100 % e 50-75 %) perché qui nodi e curve sono in piano per sei caselle, una
  svolta non sta nell'acqua e due tratte che si incontrano hanno la stessa quota.

- **I criteri sono test** (`tests/reti-mondo.test.ts`, `tests/reti-mondo-colline.test.ts`, `tests/reti-mondo-far-west.test.ts`): su otto
  semi e due rilievi (quelli del gioco, letti da `Kernel.netSource`, e i due di prova) lo stesso mondo in tre ordini, ogni casella di sede
  che continua oltre il bordo, un corpo da nodo a nodo su ogni tratta, la pendenza, nessun gomito, e l'universo com'era.
- **Il costo è la lettura del suolo**: circa 10 ms a luogo per la bozza e altri 10 per il rilievo vero, e il grafo legge una finestra più
  larga di ciò che si chiede. Chi posa le sedi (C8) lo deve fare nelle pause o scriverlo, come i fogli dell'idrografia.
- **Che cosa non c'è**: nessuna sede in nessun luogo, nessun tipo in nessun universo, nessuna opera come forma, nessun mezzo; il distretto
  è un dato d'ingresso. Le linee vanno da nodo a nodo lungo i confini e svoltano, sugli archi, a ogni contrada: i rettifili lunghi e le
  curve ampie fuori città sono dell'appoggio `field` (C22).

## Non provato

- Nel gioco e nel browser: niente (il task è puro).
- I tipi scritti dal Concilio e i programmi di tracciato scritti dall'IA: i sei tipi di riferimento e i due programmi sono scritti a mano
  nei test.
- La sede scritta nel layout di un luogo, con la quota come terra mossa: `placeSeat` è provato come dato, non posato.
- Il costo dentro il tick di un mondo di molti, e l'acqua letta dai fronti invece che dalle bozze.
- I mondi dell'arcipelago e del vuoto: una tratta non attraversa il vuoto (`TILE_NONE`) e nell'arcipelago le reti restano delle isole, ma
  non sono misurati.
