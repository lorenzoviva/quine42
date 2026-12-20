# ADR-0400 — Le opere delle reti: il viadotto, la galleria con lo scavo coperto, il ponte alto, i fianchi; la quarta via della scala

Data: 2026-12-20 · Stato: accettato (task T734 del backlog, tappa C12 della catena delle scale) · Completa: ADR-0390 (le reti sui confini:
il profilo e le opere che chiede), ADR-0396 (la sede nei luoghi: le quote appuntate, i ponti bassi), ADR-0250 (regola 10), ADR-0091 (i
sotterranei: il taglio di chi sta sotto il suolo), ADR-0257 (il taglio verso la camera)

## Contesto

Il grafo delle reti (ADR-0390) sa già che cosa il profilo di una sede chiede al suolo, casella per casella: in piano, terra mossa, un ponte,
un viadotto (più di quattro livelli sopra), una galleria (più di quattro sotto). Ma finché le opere non erano cose del mondo il kernel dava al
grafo i tipi senza viadotti né gallerie (ADR-0396): una tratta che li chiedeva non c'era. Sul rilievo vero del Far West erano proprio quelle
le tratte che univano le contrade su terrazze diverse. E un ponte era solo basso: il terreno ponte steso sull'acqua, che ferma una barca. Lo
studio di T679 ([`docs/design/reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md) §§ 6.2-6.3, 9.1, 9.4) e quello di T696
([`docs/design/catena-delle-scale.md`](../design/catena-delle-scale.md) §§ 7.2, 8.2, riga C12) chiedono le opere come forme del mondo: il
viadotto con l'impalcato che si cammina e sotto cui si passa, la galleria con lo **scavo coperto** (si entra dai due portali, il terreno
sopra intatto), il ponte alto sotto cui passa una barca, i fianchi di terrapieni e trincee oltre il gradino come muri (regola 10), e la
**quarta via della scala** delle reti sulla terra vista: passare sopra o sotto.

## Decisione

1. **Le opere sono del mondo.** `Kernel.worldNets` dà al grafo i tipi come li scrive l'universo, con le loro lunghezze di viadotti e
   gallerie (`works`): una tratta che le chiede si posa.
2. **Il ponte alto** (`WORKS` ha `high`, l'ottavo valore dell'asse chiuso, `workDeck`, `workApart`): una corsa d'acqua lunga almeno
   `HIGH_RUN` (4) caselle lungo una sede è un'acqua che una barca naviga, e il profilo la passa almeno `HIGH_CLEAR` (8) livelli sopra il
   pelo, se la pendenza glielo lascia (prima la prova alta, poi quella bassa: dove non c'è spazio resta il ponte basso). Le corse di un ponte
   alto contano con quelle dei ponti (`works.bridge`). Le rampe di un ponte alto sono viadotti: un tipo che non ne costruisce resta basso.
3. **Niente pettini** (`WORK_MERGE`, 3): una corsa breve di terra mossa fra due corse della stessa opera ne fa parte (il terrapieno fra due
   viadotti è il viadotto, la trincea fra due gallerie la galleria).
4. **Le opere sul luogo** (`src/kernel/seatworks.ts`, `PlaceWorks`, ricavate dalla firma del piano in `seatGround`, mai salvate):
   - l'**impalcato** (`deck`): le caselle di un viadotto e di un ponte alto, alla quota del profilo; sotto, la terra (o l'acqua) del luogo
     com'è: niente terra ammucchiata, niente codice della fascia, nessun posto, nessun varco. Le **pile** (`pillar`) sulla riga di fuori della
     sede, ogni `PILLAR_EVERY` (6) caselle del mondo lungo il confine (le stesse dai due luoghi), mai nell'acqua;
   - lo **scavo coperto** (`bore`): le caselle di una galleria, il pavimento alla quota del profilo, `BORE_CLEAR` (5) livelli alla volta; il
     terreno sopra intatto (appuntato alla quota del rilievo: non si piega verso la trincea accanto) e camminato come prima;
   - dove la terra non copre la volta di uno scavo (sul fianco di un colle, la fascia va oltre il confine da cui il profilo legge il suolo),
     o arriva alla soletta di un impalcato, la sede sta sulla terra alla stessa quota: una trincea aperta di lato, un terrapieno.
5. **Dove sta un corpo** (`workFloor`): sul pavimento più vicino ai piedi fra il terreno, l'impalcato e lo scavo della casella, mai uno più
   di un gradino sopra di essi; sotto un impalcato che non lascia passare un corpo (`BODY_LEVELS` sotto la soletta, `DECK_THICK`) chi ne
   raggiunge il piano sta sopra. Nel kernel: `floorAt` (il terreno è `worksGround`), `free`, `bodyFree`, `freeReal`, `airFree` e il salto
   (`floorBelow`: si atterra su un impalcato) chiedono `worksBox`: le caselle su un impalcato o in uno scavo non guardano il loro terreno, due
   pavimenti vicini oltre il gradino sono un dirupo, una pila e un impalcato troppo basso sono un muro sul terreno, e **un impalcato o uno
   scavo si entra e si lascia solo lungo la sua sede** (da una casella della sede a terra, entro un gradino): gli altri lati sono il
   parapetto e la parete. Il tick tiene l'altezza dei piedi anche su un impalcato e in uno scavo (`settleHeights`, `worksUnder`).
6. **Ai client sottili** le opere arrivano col luogo (`ChunkView.works`, `WorksView`), lette senza fidarsi (`readWorks`): lo specchio
   cammina come il server.
7. **Come si vedono** (il terreno del luogo, `drawWorks` in `render/terrainmesh.ts`, come il terreno: dai dati del luogo, nei colori della
   tavolozza): l'impalcato col piano nel terreno della sua fascia, la soletta, il parapetto sui lati che non sono della sede, le pile fino al
   terreno; lo scavo col pavimento, le pareti dove incontra la terra, la volta, e ai **portali** l'architrave e i piedritti; sopra la volta
   il fronte di pietra, sotto l'apertura. **I fianchi**: un lato fra una casella della sede a terra e una che non lo è, più alto di un
   gradino, è un muro di sostegno di pietra (`MASONRY`). Niente copertura sotto un impalcato. Chi sta in uno scavo ha il taglio del
   sotterraneo (lo scavo si apre nel taglio come la buca di una cantina, `buildCut`); chi sta sotto un impalcato ha il taglio verso la
   camera (`deckCut`): l'impalcato non nasconde nessuno.
8. **La quarta via della scala** (`WorldNets` con `over`): un confine che il mondo tiene (`NetSource.held`) si passa sotto (prima: una
   galleria, niente in superficie) o sopra (un viadotto, un ponte alto), mai sulla terra; solo un tipo a terra che costruisce viadotti o
   gallerie. Spenta nel mondo di oggi: la accende chi posa una rete sulla terra già vista coi suoi cantieri e le revisioni dei piani (C11).
9. `LEVEL` sta ora in `network.ts` accanto a `STEP` (relief.ts lo riesporta), perché il disegno nel worker lo legga senza il rilievo.

## Conseguenze

- **`KERNEL_VERSION` 0.14.22**: il contratto non cambia. I luoghi scritti si posano dalla loro firma: prima di questo task nessuna firma ha
  un viadotto o una galleria (le tratte che li chiedevano non c'erano), quindi nessun luogo visto cambia; i luoghi composti da qui in poi in
  un universo coi tipi di rete hanno le opere. Il valore `high` è nuovo nei testi delle sedi (`readRuns` lo legge).
- **Misure** (`lab/scripts/reti-opere.ts`, il grafo del gioco; le contrade col nodo entro otto luoghi dalla partenza, come lo studio): nel
  Far West, semi 1337, 2024, 7, la maestra 27 tratte su 50 (al suolo 50-82 %, terra mossa 15-30 %, viadotti fino al 6 %, gallerie fino al
  14 %), la ferrovia 5 su 25 (gallerie 16-20 %); nei numeri del § 6.3 dello studio di T679. Nei colli i ponti alti della maestra dove un
  fiume largo incontra una via che può salire (sei e nove caselle nei semi 42 e 1337).
- **Provato** (`tests/reti-opere.test.ts`): sul Far West del seme 1337 un corpo percorre ogni galleria e ogni viadotto lontano dalle curve
  coi piedi sulla quota della sede, anche col tick; non passa mai da un'opera a una casella fuori dalla sede; passa sotto gli impalcati dove
  la soletta lo lascia; cammina il colle sopra le gallerie; nuota sotto il ponte alto; due ordini di caricamento danno le stesse opere. Nel
  browser (`lab/banco/opere/`): il portale, dentro la galleria, sull'impalcato, sotto l'impalcato, sotto il ponte alto.
- **Non fatto**: le opere tessute dal set dell'universo (qui le disegna il kernel coi colori della tavolozza); le persone non usano
  impalcati e scavi (la rete del luogo vede il terreno); una cosa posata su un impalcato cade a terra; i ponti alti dei canali (C19); i
  sostegni delle reti aeree (C18); la quarta via posata sulla terra vista (C11).
