# ADR-0413 — Le vie del campo: i tracciati fuori griglia delle strade maestre e delle ferrovie fuori città

Data: 2026-12-23 · Stato: accettato (task T744 del backlog, tappa C22 della catena delle scale) · Completa: ADR-0390 (il grafo sui confini,
l'appoggio `field`), ADR-0396 (la sede nei luoghi, la firma: ciò che è scritto vince), ADR-0400 (le opere), ADR-0410 (i binari come percorso),
ADR-0411 (le corse di linea), ADR-0412 (le stazioni), ADR-0227 (chi sta su un pianale va con lui), ADR-0250 (regola 10)

## Contesto

La decisione `D/fuori-griglia` dell'autore (15/12, **A**; [`docs/pipeline/domande/fuori-griglia.md`](../pipeline/domande/fuori-griglia.md)):
in città la griglia dei confini resta la regola; fuori città le strade maestre e le ferrovie devono poter lasciare la griglia ortogonale,
con diagonali e curve ampie che seguono il terreno. Gli studi lo prevedevano come ultima tappa
([`catena-delle-scale.md`](../design/catena-delle-scale.md) §§ 6.3, 6.5; [`reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md) §§ 5.1,
5.3, 6.1). Da ADR-0390 un tipo di rete dice il suo appoggio (`support`), e `field` era già il contratto dell'idrografia: un corso tracciato
casella per casella, coi fronti che decidono il bordo e i tratti che riempiono il dentro. Mancava chi tracciasse le reti così. Oggi una
ferrovia fra due contrade è una «L» o una «Z» lungo i lati dei luoghi: una linea che fa due curve di raggio sei per attraversare una valle
dritta, e una strada maestra che costeggia il mare a scalini di diciotto caselle.

Il vincolo che tiene insieme tutto lo strato 3 resta: **due luoghi vicini devono essere d'accordo senza parlarsi**, in qualunque ordine si
carichino. Sui confini lo sono per costruzione; fuori dai confini serve un'altra cosa su cui essere d'accordo.

## Decisione

1. **Un tipo fuori griglia è un tipo del campo col tracciato delle contrade**: `support: "field"` con `route` `wards` o `line`
   (`OFF_GRID_ROUTES`, `NetType.offGrid`, `onBorders`). Solo a terra, la sezione uguale dai due lati, niente acqua né condotte
   (`netErrors`). Il Concilio lo dice con una parola sola, `offGrid`, e `assembleNet` scrive il resto; nel seme lo sono la ferrovia di
   `neapolis` e dello steampunk e la strada maestra delle tre ambientazioni (`universe/modules/world.nets`). Una rete lungo i fiumi
   (`route: "bank"`) resta com'era.
2. **Una tratta è confini, una via, confini.** Lascia il nodo della sua contrada lungo un confine, come sempre, e resta sui confini
   finché sono di una città (un distretto) o di ciò che il mondo tiene (la terra già vista); dal primo angolo con terra aperta davanti
   corre su una **via del campo** fino all'angolo dove cominciano i confini del suo ultimo nodo (`offChosen`, `offJoin`, `launches`). Una
   ferrovia tiene almeno un confine accanto a ogni nodo: lì stanno le banchine e le stazioni (ADR-0412), sempre sulla griglia. Una strada
   maestra, che gira nel nodo e non ha fermate, comincia la via al nodo stesso (`fromNode`, `atNode`). Dove fra i due nodi non c'è terra
   aperta la tratta è sui confini come prima.
3. **La via è una linea del mondo, non un insieme di caselle** (`fieldway.ts`, puro): rettilinei in otto direzioni e archi di un ottavo
   di cerchio, ognuno tangente al successivo. La cerca `traceWay` su un reticolo a celle di 3 caselle (`WAY_CELL`: un luogo ne è un numero
   intero), dove una mossa è un rettilineo, un arco ampio di raggio 12 (`WAY_RADIUS`) o uno stretto di raggio 6 (`WAY_TIGHT`, che costa di
   più e si usa solo dove la terra non lascia posto, e mai sotto il raggio del tipo). **Mai un gomito**: una ferrovia non gira mai su meno
   di 6 caselle. Costa la lunghezza, ciò che il suolo sale oltre la pendenza del tipo, l'acqua (un ponte), passare vicino a un abitato;
   non passa per un luogo che non è aperto, per le sedi e le vie delle reti prima di lei, per un'acqua più larga del ponte che il tipo
   costruisce (`shutWideWater`). Ai due capi parte dritta per almeno 6 caselle lungo il confine che lascia e che raggiunge (`WAY_LEAD`): il
   raccordo con la griglia è un rettilineo, senza scalino.
4. **Due vie non si incontrano mai fuori da un nodo.** Una tratta verso est sta fra le file delle sue contrade, una verso sud fra le sue
   colonne; i tipi si decidono nel loro ordine, e chi viene dopo vede le sedi e le vie di chi c'è già e ne sta fuori; fra le tratte di uno
   stesso tipo **quelle verso est vengono prima** (`kinOf`: una tratta verso sud vede ciò che le quattro tratte est ai suoi due nodi
   prendono da sole, come in ADR-0390 § 4, e lo evita); un confine su cui giace una via è preso per chi viene dopo (`takenBy`,
   `waysOver`). Nessuna tratta aspetta la forma finale di un'altra.
5. **Il profilo** (`wayProfile`): i due angoli della via sono **punti fermi** suoi, in piano, alla quota del suolo portata entro ciò che
   la pendenza lascia dal punto fermo accanto lungo i confini e dall'altro capo lungo la via; fra loro il profilo più dolce entro la
   pendenza, come un tronco di confine (`profileOf`), sul suolo letto sotto la linea per tutta la sezione, con le stesse opere: terrapieno,
   trincea, ponte, ponte alto dove passa una barca, viadotto, galleria. I tratti di confine prima e dopo sono tronchi come tutti gli altri.
6. **Il pezzo è ciò su cui due luoghi sono d'accordo.** La linea si taglia sui lati dei luoghi (`cutWay`); un pezzo (`WayPiece`) è una
   funzione della sua geometria in punto fisso a 1/256 di casella (`WAY_Q`, `wayId`), con la rete, la sezione, le quote e le opere delle
   sue caselle. Un luogo **firma** i pezzi che passano entro 7 caselle dal suo quadrato (`WAY_REACH`, `PlanNets.fields`) e si posa da
   quelli, mai dal grafo. Chi compone accanto a un luogo scritto ne prende i pezzi che gli arrivano vicino e lascia quelli che il vicino
   non ha firmato (`adoptWays`): ciò che è scritto vince, come per i lati e gli angoli.
7. **L'incisione** (`wayRaster` in `placeSeat`): è della via ogni casella il cui centro sta entro mezza sezione dalla linea; la fascia
   dalla distanza dalla linea, la quota e l'opera dal punto della linea più vicino. La regola è del mondo, non del luogo: due luoghi
   leggono la stessa linea e le loro caselle si incontrano sul lato. Le caselle sono tenute come quelle di una sede (ferme per il programma
   dell'ambiente, appuntate alla quota, nessun lotto le prende: i lotti radi della campagna restano accanto alla fascia), e i quadrati dei
   nodi vincono sulla via. Lungo una via non si posa arredo.
8. **Il binario** (`wayTrack`, `TrackPiece.free`): un pezzo di via di una rete su rotaia è un pezzo di binario **libero**, un rettilineo
   di qualunque direzione o un arco, coi vertici al punto dove due pezzi si toccano; agli angoli dove la via lascia e raggiunge i confini
   il vertice è quello del reticolo, e il percorso a una dimensione di ADR-0410 è uno solo da nodo a nodo. Ai client va col luogo
   (`['w', …]` in `ChunkView.track`), letto senza fidarsi. Una corsa di linea percorre le vie (`lineWay`) e si ferma sui confini accanto ai
   nodi; le linee si leggono anche dai pezzi liberi dei luoghi caricati (`PlaceTrack.spans`, `pumpLines`).
9. **Chi sta su un pianale non è fermato dal pianale** (`carryAboard`): ciò che può lasciare a terra chi viaggia è il mondo dove il
   pianale arriva (un muro, un salto, un'opera), mai il veicolo sotto i suoi piedi. Lo ha trovato la prova nel browser: la scatola di un
   corpo girata con una carrozza è più larga nel riferimento della carrozza (`formsUnder`), e su una diagonale chi stava accanto alla
   sponda restava a terra alla prima curva della via.
10. **La prova** (`proveNet`, regola 2): un tipo fuori griglia si prova sul suolo come gli altri; la misura dice quante vie e quante
    caselle di via posa (`NetMeasure.ways`, `wayTiles`). Lua non ha nomi nuovi: `world.net_ask` accetta una tratta di un tipo fuori
    griglia, le altre primitive leggono le sedi dei luoghi caricati come prima.

## Alternative scartate

- **Un cammino di costo minimo casella per casella** (Dijkstra a otto vicini, poi una lisciatura): non garantisce il raggio, e due luoghi
  che lisciano ognuno il suo pezzo non danno la stessa linea. Qui la linea nasce già fatta di rettilinei e archi, e si taglia dopo.
- **Curve di raccordo più ricche** (clotoidi, spline): gli archi di cerchio bastano a un binario a una dimensione, hanno una tangente
  esatta a ogni vertice e una lunghezza chiusa; il resto si può aggiungere senza cambiare il pezzo.
- **Vie anche in città**: l'autore ha scelto A, la griglia resta la regola dove c'è un distretto; e una via che taglia un isolato in
  diagonale toglie ai lotti il fronte su cui sono costruiti.
- **Incroci fra vie fuori dai nodi** (passaggi a livello, bivi in campagna): vorrebbero quote, scambi e precedenze in un punto che nessun
  luogo conosce prima; le fasce di file e colonne li rendono impossibili per costruzione.
- **Scrivere la via intera nel piano di ogni luogo che attraversa**: un luogo firma solo i pezzi vicini, così il segno resta entro i suoi
  tetti (`WAY_LIMITS.pieces`) e un mondo riaperto con altri tipi posa gli stessi luoghi.
- **Rendere esatta la scatola di un corpo nel riferimento di ogni modello girato**: toccherebbe ogni collisione con un modello non
  allineato; chi è portato sta fermo rispetto a ciò che lo porta, e basta non chiedere a quello.

## Conseguenze

- **Il contratto non cambia**: `KERNEL_VERSION` 0.14.33. Un universo della stessa `X.Y` resta buono: un tipo con `support: "field"` e
  `route` `wards` o `line` prima era rifiutato dal validatore, quindi nessuno ne ha; i luoghi scritti si posano dalla loro firma, che non
  ha `fields`. Un universo nuovo di `neapolis`, dello steampunk o di `aurora` nasce con la ferrovia e la maestra fuori griglia.
- **Che cosa non c'è**: una via non entra mai nella terra vista prima delle reti (nessun cantiere per una via: lì la tratta resta sui
  confini, con la scala di ADR-0403), e un tipo aggiunto dopo non entra nei luoghi già scritti; nessun posto né arredo lungo una via; una
  via non si divide con un'altra rete (`shared` vale solo sui confini); solo otto direzioni; le reti sopra e sotto il suolo restano sui
  confini; le stazioni stanno solo sui confini; dove tutti i bracci di un nodo sono di una rete di rango più alto la tratta manca come prima.
- **Il costo**: il grafo di 36 contrade a freddo 25-30 s (è il suolo da leggere); una via cerca al più `WAY_LIMITS.opened` celle; la
  prova di un tipo fuori griglia costa di più di quella di uno sui confini.
- **Le misure** (otto semi per rilievo): sui rilievi di prova 245 tratte fuori griglia su 533 fatte nelle colline (266 pezzi d'arco, 151
  rettilinei di sbieco), 280 su 529 sulle terrazze, 159 su 354 sulla costa; sul rilievo del gioco 60 su 167 nelle colline, 60 su 117 nel
  Far West (53 caselle di linea su viadotto e 50 in galleria), 4 su 10 nell'arcipelago, dove le isole lasciano poche tratte.
- **I test**: `tests/fuori-griglia*.test.ts` (i criteri sul grafo, sui rilievi del gioco, sul mondo che il kernel posa, la forma, la corsa
  di linea da soli e in molti) e `tests/sicurezza/fuori-griglia.test.ts`; il banco e la prova nel browser in
  [`lab/banco/fuori-griglia/`](../../lab/banco/fuori-griglia/README.md). Due test di prima cambiano con la decisione: `tests/reti-fiumi.test.ts`
  (un tipo del campo col tracciato `wards` non è più un errore) e `tests/idrografia-mondo-colline.test.ts` (dopo una Genesi una casella del
  corso di un fiume è acqua, o sta sotto il ponte di una sede: la maestra della Genesi ora può attraversarlo dentro un luogo).
- **Sicurezza**: V-063 nel [registro](../sicurezza/registro.md): i pezzi di via sul filo e nella firma di un piano si leggono senza
  fidarsi, entro i tetti; nessun messaggio nuovo, nessun nome nuovo per Lua.
- I dettagli: [`docs/architettura/reti-del-mondo.md`](../architettura/reti-del-mondo.md#le-vie-del-campo).
