# La rete e le enclavi (la regola 10 dei gradini)

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

ADR-0250 (T474, la riga 1 dello studio di T459, `docs/design/terreno-3d.md` § 2). Il modulo puro è `src/kernel/network.ts`; il kernel lo usa
in tre punti: la collisione, la rete di ogni luogo quando il suo piano si stende, i piazzamenti.

- **La regola 10 per intero**, col suo «come», senza i veicoli e ciò che porta un corpo, che sono in [`#veicoli`](veicoli.md) (il nucleo, [`AGENTS.md`](../../AGENTS.md#regole-inviolabili), ne tiene la norma): 10. **Ciò che sembra invalicabile lo è, ciò che sembra percorribile lo è** (ADR-0250): il terreno blocca a caselle, i modelli con i loro voxel (ADR-0041); fra due caselle vicine un dislivello fino a mezza casella (il **gradino**, `STEP`, 2 livelli) si cammina sempre, oltre mai, né in salita né in discesa (`free`, `bodyFree`, il passo del server, le vie delle persone, che non saltano né si arrampicano), oltre una casella non si salta (`JUMP`), oltre tre non si arrampica nessuno (`CLIMB`; fino a tre si arrampica chi ha il mezzo, la corda o lo stato che «Altro…» dà, o dove il luogo ha una scala a pioli appoggiata alla parete, che si sale senza mezzo, ADR-0305, «Arrampicati» nel menu della casella, `climbTo`, e in molti il salto e l'arrampicata li fa il server, ADR-0252); l'acqua (`w`, `o`) si nuota in ogni universo, la lava no (`cross`, ADR-0224); nei piani col segno dell'idrografia una cascata oltre il salto non si risale a nuoto e ci si butta solo se sotto l'acqua è profonda, ciò che solo una cascata univa alla rete resta dietro di lei (un'enclave tenuta, raggiunta arrampicando o col mezzo: accanto non si posa né sentiero né scala), e le persone passano i fiumi sui guadi e sulle passerelle che il kernel posa (ADR-0379, qui sotto); il vuoto (`~`, solo nei mondi del vuoto) non si cammina, non si nuota, non si salta, non si scava e non è mai un varco: fra due terre del vuoto si va solo con la capsula: ogni terra ha il suo approdo dal seme (`dockOf`), con la terra al portello raggiunta dai varchi, e il kernel vi mette la capsula del seme quando il suo luogo entra nel mondo (ADR-0233, ADR-0234); così ogni pianeta (una fascia lontana dello stesso piano) ha il suo spazioporto con la capsula, con le sue caselle camminate, libere e piane (`planetDock`, `padTiles`, ADR-0236; `PAD_BOX`, T695); l'ambientazione Spazio porta il vuoto e i pianeti (ADR-0332);
  ogni luogo ha la sua **rete**, connessa a piedi o a nuoto a gradini (varchi, porte, l'orlo del lotto di un blocco e di un approdo, la partenza, sentieri e moli; lì sta ciò che il mondo dà per raggiungibile), con i sentieri e le **rampe** che il kernel scava e pareggia (`placeNetwork`, `Chunk.ramps`: la terra che muovono, derivata dal piano, mai salvata, ai client sul filo) e lo **scavo del layout** dove un terreno lo dice (`TerrainDef.cut`, 1-2 livelli nei piani col segno `cuts`, mai più di un gradino sotto un vicino aperto a cui era unito, `cutLevels`; la sua terra con quella delle rampe, l'acqua che riempie il fosso sotto la sua superficie, ADR-0284); oltre la rete solo le **enclavi** che l'**asprezza** del luogo concede (misurata dal rilievo, o della regione del master, `Region.roughness`: piana e collinare nessuna, montuosa fino al 15 % delle caselle col valico entro un salto e un'arrampicata, impervia fino al 35 % con ogni valico), il posto `enclave` del Cartografo; col rilievo collinare di prima (`Hills`) nessun dislivello supera il gradino e la rete è quella di prima, mentre col **rilievo vero** (`nature.relief: 'true'`, `generate_relief`, ADR-0256: Far West, Pirati, Spazio) i massicci, le terrazze, i dirupi e il letto sotto l'acqua vengono dal generatore entro `[-RELIEF_DEPTH, RELIEF_PEAK]`, i varchi si allineano fra luoghi (`gateEdgeLevel`), le buche piccole si chiudono (`mendPits`), ogni luogo si livella da solo per la rete e per i piedi, la sua acqua al più basso delle sue caselle e mai a quella dei vicini (fra due luoghi una cascata, che l'acqua che scorre non passa, ADR-0258), sotto l'acqua nuotabile si disegna il **fondale** con gli strati (`Kernel.bedAt`, `SEA_MAT.clear`, `where: 'underwater'` con `below`, `ChunkView.bed`, ADR-0259), `k` è roccia camminabile e i lotti si posano sulle terrazze (`onTerrace`, mai a cavallo di un dirupo; il lotto di un blocco è un altopiano); ogni luogo è **connesso a piedi o a nuoto** (varchi + sentieri scavati dal kernel nella terra, mai nell'acqua che si nuota per i piani col segno di T438, i piani di prima restano scavati; ogni riva che si cammina è un approdo; in un arcipelago le isole del kernel, dal seme, unite alle vicine da acqua mai più lunga di 144 caselle, 8 luoghi (`MAX_STRAIT`, misurato sul corpo che nuota: sotto l'energia con cui si nasce anche nel mare più faticoso), con un isolotto a metà dove sarebbe più lunga, ADR-0229; gli NPC non nuotano, per ora; porte delle strutture sul sentiero; niente cose solide su punti di articolazione né davanti alle porte, ADR-0064;
  il lotto di un blocco di luoghi, 2 × 2 o 3 × 3 quanto la struttura chiede, ha attorno un anello che si cammina, raggiunto dai varchi di ognuno, ADR-0206, ADR-0208;
  a 16 i timbri non si coprono, i loro muri non toccano il bordo e i loro ingressi danno su caselle raggiungibili, le case delle regole del seme hanno un anello libero, ADR-0211;
  il molo di un porto va da una riva che si cammina fin dentro l'acqua profonda e la sua testa tocca l'acqua, o il kernel lo allunga di una casella o non lo posa, ADR-0230).
  Dentro una struttura ogni stanza a terra si raggiunge dalla porta (i controlli dello Scultore, `closedRoomErrors`, col salto di `walkIn` che guarda la via come quello del mondo) e una cosa solida posata dentro non chiude il cammino (`shutsInside`, la collisione del mondo su un ottavo di casella, ADR-0260); un mobile di un interno non sta mai in una porta né sulla casella davanti, da entrambi i lati (`keepDoors`, ADR-0359).
- **I gradini**: `STEP` (2 livelli, mezza casella) si cammina, oltre no, in salita e in discesa; `JUMP` (4) è il salto della terra;
  `CLIMB` (12, tre caselle) l'arrampicata (R3). Due caselle nuotate si uniscono qualunque sia il loro livello; nei piani col segno
  dell'idrografia solo entro il salto (le cascate, qui sotto).
- **Le cascate, i guadi e le passerelle** (T703, ADR-0379, I3 di [`design/idrografia.md`](../design/idrografia.md) § 5; D3 A senza sentiero e
  D4 A dell'autore). Valgono nei piani col segno `hydro` (`Kernel.hydroRules`: in un client sottile, che non ha i piani, dove la natura del
  mondo dice `hydro` o il server dice il segno del luogo, `ChunkView.hydro`: un universo nato prima, ADR-0381).
  - **La rete** (`NetworkRules.falls`): due caselle nuotate si uniscono solo entro `JUMP` (le rapide nei due sensi); una cascata oltre il salto
    non unisce mai: la rete è di ciò che si percorre nei due sensi. Ciò che solo una cascata univa (l'acqua lo univa a ogni livello) sta
    **dietro la cascata** (`Enclave.fall`): tenuto qualunque sia l'asprezza, nessuna rampa vi entra né lo attraversa, i suoi bersagli non sono
    isolati (`stranded`); ci si arriva arrampicando o col mezzo. Lo dicono `markBehind` (l'acqua a ogni livello dalla rete com'è, di nuovo
    dopo ogni rampa) e `leftBehind` (un bersaglio che nessuna rampa unisce, dove la rete con l'acqua a ogni livello lo raggiunge: il luogo
    con una cascata fa la sua rete due volte, gli altri una). Misurato attorno alle cascate alte di due fogli del Far West: le caselle
    isolate restano quelle di prima (0 e 1).
  - **Il corpo** (`fallStops`, `Kernel.fallStopsAt`): il mezzo del corpo non passa da una casella d'acqua a una più del salto sopra, né a una
    più del salto sotto che non sia **acqua profonda** (`Kernel.deepWaterAt`: il terreno profondo, o il letto a `DEEP_WATER` livelli sotto il
    pelo, quello di un fiume largo `DEEP_WIDTH` caselle; mai una secca); la scatola si appoggia alla cascata, i piedi non la passano. Nel
    passo del server (`bodyFree` con `from`), nel cammino di Lua (`freeReal`, dalla posizione del viandante), nella corrente, nel salto
    (`shallowFall`). Nell'acqua profonda così detta chi porta troppo non entra (il carico, `SWIM_LOAD`).
  - **I guadi e le passerelle** (`src/kernel/crossings.ts`, `placeCrossings`, chiamato da `Kernel.crossed` in `layoutOf` con i livelli del
    luogo da solo, `aloneLevels`, gli stessi della rete): un **guado** (`fordTerrain`: acqua che si cammina al pelo, a metà passo, per tutti)
    dove un sentiero arriva di fronte a un ruscello (al più `FORD_WIDTH` caselle) e lo passa dritto fino a una riva entro un gradino, uno ogni
    `FORD_APART` caselle; una **passerella** (`footbridgeTerrain`: assi al pelo) dove il **collaudo di un luogo abitato** (una casa, un blocco,
    una persona del piano) trova una parte della sua terra a piedi con un varco, una porta, l'orlo di un lotto o un sentiero che solo il nuoto
    univa alla parte della partenza: la traversata dritta più corta (al più `FOOTBRIDGE_SPAN` caselle, Prim sulle parti), un guado se è tutta
    ruscello e corta. Mai sul bordo, mai su una cascata né accanto (`atFall`), coi capi entro un gradino. Sono terreni del kernel, nella
    tavolozza dei mondi nati con l'idrografia ai primi codici liberi di `CROSSING_CODES` (`crossingCodes`), non rimodellabili dal Fisico;
    stanno in `LayoutResult.crossings` e in `piers` (niente vi si posa), la rete ne unisce i capi come vie, i piazzamenti li contano per
    i punti di articolazione. Il kernel non posa niente per una cascata: nessun sentiero, nessuna scala.
  - **Come si prova**: `tests/rete-cascate.test.ts` (la rete, il corpo e le traversate su luoghi fatti apposta),
    `tests/idrografia-regola10.test.ts` (un Far West nuovo: nessuna cascata si risale, niente accanto; le colline coi borghi: le persone
    passano). Nel browser e misure: `lab/banco/idrografia-regola10/`.
- **La collisione** (`free`, `bodyFree`, `freeReal`): una scatola a cavallo di due caselle vicine (un lato, non la diagonale) più di un
  gradino lontane è bloccata (`acrossRise`, `riseBetween`), come davanti a una casella solida; il ponte di un veicolo porta chi vi sta. La
  usano il passo del server (`stepWanderer`), Lua (`world.free`, `world.free_real`), il controllo del passo delle vie delle persone
  (`stepFree` con `NpcHost.riseOnStep`: le persone vanno solo sulla rete) e ciò che spezzerebbe un luogo (`stepsBetween`). Il percorso
  veloce: i livelli di un luogo dicono se vi è un dislivello oltre il gradino (`steep`, `steepOf`); se no, una scatola dentro il luogo non
  chiede altro. Per la collisione i livelli sono gli ultimi fatti finché caselle, lotti, rampe e rialzo non cambiano (`quickLevels`): il
  campo del mondo caricato non si richiede a ogni scatola.
- **I livelli di un luogo** (`placeLevels`, dietro `groundAt`): il campo del mondo caricato (`worldLevels`; col rilievo vero il luogo da solo, gli stessi livelli della sua rete, ADR-0258), i lotti piani
  (`chunkLevels`), il rialzo sintetico se c'è, la terra mossa dalle rampe del luogo (`addMoved`, `Chunk.ramps`). Uguali nel client sottile, che
  riceve la terra mossa.
- **La rete di un luogo** (`networkOf` → `placeNetwork`), fatta in `applyPlan` e nel modellino, mai salvata (`Chunk.network`): i livelli
  del luogo da solo (come il modellino: la sua acqua, i lotti, nessuno scavo, il rialzo), le caselle camminate e nuotate (nuotate solo nei piani
  col segno `swim`), fermi il bordo, i lotti e l'acqua; dal primo varco (`LayoutResult.start`) si uniscono sui gradini i bersagli: gli altri
  varchi, le porte, l'orlo del lotto di un blocco e dell'approdo (`LayoutResult.mustReach`), le caselle di sentiero e di molo, l'angolo della
  partenza nei quattro luoghi attorno a 0, 0; solo ciò che le caselle da sole uniscono alla partenza (il resto è del layout). Un bersaglio
  staccato ha la sua **rampa**: la via più corta (in caselle) fra quelle non raggiunte; le caselle ferme si passano come appoggi (con
  l'estremo sulla rete, e il bersaglio se è fermo), ogni tratto fra due appoggi lungo abbastanza per la loro differenza di livello; `evenRamp`
  tiene i due appoggi di un tratto e porta ogni casella in mezzo il più vicino possibile al suo livello con ogni gradino entro `STEP`; un
  bersaglio muovibile e da solo (una casella di sentiero) si pareggia dall'altro estremo fino a lui (`free`). La rete tiene la terra mossa
  casella per casella (`Network.moved`), che diventa `Chunk.ramps`. Ciò che nessuna rampa raggiunge (`stranded`) il kernel lo dice nel
  registro. Al più `MAX_RAMPS` rampe. `Network.ramps` dice ogni rampa come i livelli sono alla fine (T671): se il risagomare di T475 ripassa
  le caselle di una rampa di prima, quella si elenca come la via più corta che i gradini fanno ora dal suo primo capo all'ultimo, fra le caselle
  raggiunte; ogni rampa elencata si cammina, e la rete è la stessa ogni volta che il luogo si ricompone o si ricarica.
- **Lo scavo del layout** (ADR-0284, T550, la C6 di `docs/design/terreno-ricco.md` § 3.2 B): un terreno del suolo che si cammina dice
  `cut` (1 o 2 livelli, `CUT_LIMITS`; `src/kernel/cut.ts`: `readCut`, `cutOf`, `cutErrors`; mai `g`, alla Genesi mai `p`, `cutField`). Nei
  piani col segno `ChunkPlan.cuts` (ogni piano che il kernel fa) la rete scava per prima (`PlaceGround.cut`, `cutLevels`): ogni casella
  camminata del codice, non ferma (bordo, lotti, acqua), scende di quanto dice, ma mai sotto un gradino da un vicino aperto a cui era unita;
  il minimo si trova alzando, casella per casella, ciò che è troppo fondo per i vicini, mai sopra dov'era. Così ogni coppia unita prima resta
  unita (la regola 10 per costruzione), un fosso che scende il pendio più ripido (un gradino a casella) non si scava, uno di traverso a un
  pendio si scava di meno. L'asprezza resta quella del rilievo; le rampe vengono dopo e possono riprendere la sua terra. `Network.cut` è lo
  scavo da solo, `Network.moved` lo scavo e le rampe, che diventa `Chunk.ramps` e va sul filo come le rampe (`ChunkView.ramps`, nessun campo
  nuovo). `placeLevels` aggiunge la terra mossa tranne che all'acqua (`addMoved` col filtro: un fosso riempito sta alla sua superficie). Una
  casella che cambia codice tiene la terra mossa finché il luogo non si posa di nuovo. Un terreno che si scava non prende il rientro del suo
  nome (`insetOf`). Misurato con `rete-gradini.ts --scavo N` (il sentiero del seme incassato: il caso più duro, perché i sentieri sono le vie
  della rete e arrivano ai varchi) prima e dopo, in `lab/terreno-ricco/misure/scavo.md`.
- **Le enclavi**: le parti camminate per `ENCLAVE_TILES` (4) caselle o più che solo un dislivello stacca dalla rete, col **valico** (il
  dislivello più piccolo verso la rete) e il mezzo (`meansOf`: `jump`, `climb`, `build`). Tenute se l'asprezza lo concede
  (`keptPass`, `ROUGHNESS_QUOTA`: montuosa fino al 15 % delle caselle camminate col valico entro un salto, impervia fino al 35 % con ogni
  valico; piana e collinare nessuna; da T477 ogni mondo arrampica, `climb: true`, e la montuosa tiene i valichi fino a `CLIMB`, ADR-0252), unite con una rampa altrimenti (dalle caselle del loro orlo, `RAMP_SOURCES`). `Network.apart` sono le
  caselle che un riempimento delle sole caselle unirebbe e i gradini no.
- **L'asprezza** (`roughnessOf`): la quota dei lati fra caselle aperte oltre un gradino (`ROUGH_EDGES`: montuosa dal 2 %, impervia dal 10 % o
  con un lato oltre `CLIMB`), piana se la terra non varia più di `FLAT_SPAN`. Quella del master vince: `Region.roughness` (una regione sua,
  non trattenuta; `masterRegion` la legge, il modulo «Dichiara regione» la offre, il messaggio `region` la porta), scritta in
  `ChunkPlan.roughness` quando un luogo nuovo si pianifica nella regione (anche il riempitivo): i luoghi pianificati prima restano come sono.
- **I piazzamenti** (`placementsOf`): dalle caselle raggiungibili del layout si tolgono quelle di `apart`; `where: 'enclave'` sceglie fra
  le caselle delle enclavi tenute (fuori dai lotti), altrimenti dovunque. Col rilievo di oggi `apart` è vuoto e ogni cosa sta dove stava.
- **Il Cartografo** (`draftRelief`; **fino a T668**: da ADR-0352 i luoghi li compone il kernel, che non mette niente in un'enclave, e `draftRelief`, `PlanContext.relief` e `reliefLine` non ci sono più; `where: enclave` resta per i piani di prima): dalla bozza del luogo da sola (i suoi livelli, il rialzo, il layout nudo) la rete con l'asprezza del
  master o del rilievo; se tiene enclavi, `PlanContext.relief` porta l'asprezza, quante, quanta parte e il mezzo più duro, la richiesta ha
  la riga (`reliefLine`) e lo schema `enclave` fra i posti; altrimenti la richiesta e lo schema sono quelli di prima. I modelli locali vi
  mettono un forziere.
- **Sul filo**: `ChunkView.ramps` dal server al client, la terra mossa (`readMoved`: caselle del luogo e livelli interi entro `MAX_MOVED`;
  il resto si scarta), che il client aggiunge ai suoi livelli; nessun messaggio nuovo dal client.
- **Il rialzo sintetico** (`Kernel.syntheticRise(fn)`): dei test e della console, `fn(col, row)` livelli (al più 64) sulla terra dei luoghi
  caricati, mai sull'acqua né sui lotti; i luoghi caricati rifanno la loro rete (rampe ed enclavi; ciò che vi sta resta dov'è) e si ridisegnano;
  senza funzione si toglie. Mai salvato, mai da Lua, mai sul filo (un client sottile ha il suo). Per vedere un dirupo dalla console:
  `quine.syntheticRise((c, r) => (c >= 3 && c <= 8 && r >= 3 && r <= 8 ? 8 : 0))`, poi `quine.chunkAt(4, 4).network`.
- **Inerte col rilievo collinare, attiva col rilievo vero**: col rilievo di prima (`Hills`), misurato su 328 luoghi pianificati offline, nessuna coppia di caselle vicine aperte oltre il gradino su 165 395 (`lab/scripts/rete-gradini.ts`; con `--rialzo 8` 434 rampe su 327 luoghi, 21 enclavi tenute, nessuna casella staccata; da T477, con l'arrampicata nel mondo, 318 rampe e 140 enclavi tenute, nessuna staccata); `tests/rete-kernel.test.ts` lo tiene, con `tests/luoghi-campione.test.ts`. R1 è fatto (T475, ADR-0256, `→ #rilievo`): il rilievo vero conserva i dirupi, allinea i varchi e posa i lotti sulle terrazze, e `placeNetwork` evita i fissi asciutti nel primo passaggio e può risagomare con rollback le caselle interne già raggiunte davanti a un varco allineato su un dirupo (da T671 il rollback scatta se si stacca qualunque casella già raggiunta, non solo un bersaglio, e la rampa ripassata si elenca com'è ora: `tests/rampe-ripassate.test.ts`, sui luoghi aspri (4,-1) e (4,0) del Far West offline). R3 è fatto (ADR-0252):
  l'arrampicata (→ `#regole-effetti`) e il salto e l'arrampicata fatti dal server in molti (→ `#multigiocatore`).
- **La rete, le enclavi e lo scavo del layout**: il gradino nella collisione, nel passo del server e nelle vie; la rete di ogni luogo con le rampe che il kernel pareggia, `Chunk.ramps` e `ChunkView.ramps`; le enclavi dove l'asprezza le concede, `ChunkPlan.roughness`, `Region.roughness`; il posto `enclave` del Cartografo; il rialzo sintetico `syntheticRise`; inerte col rilievo collinare, attiva col rilievo vero, ADR-0250, ADR-0256; **lo scavo del layout**: un terreno che dice `cut` scende di 1-2 livelli dove il layout di un piano col segno `cuts` lo scrive, un fosso, una trincea, una strada incassata, mai oltre un gradino sotto un vicino aperto a cui era unito (`cutLevels`), la sua terra con quella delle rampe e sul filo come loro, l'acqua che riempie il fosso sotto la sua superficie (`cutGround`, `fillCut`), alla Genesi facoltativo per il Cartografo, mai `g` né `p`, nessuna riparazione dal nome, ADR-0284
