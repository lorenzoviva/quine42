# Gli ipogei

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

Le miniere e i dungeon di un mondo (lo studio [`design/catena-delle-scale.md`](../design/catena-delle-scale.md) § 6.5, la riga C14 del § 8.2;
[`design/reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md) § 7.5; la decisione [ADR-0406](../adr/0406-gli-ipogei-miniere-e-dungeon-a-blocchi-su-piu-piani.md),
T736; D8 A di [`domande/T679.md`](../pipeline/domande/T679.md)): un **sottosuolo a blocchi senza complesso sopra**, su più piani uniti da
scale e da pozzi, la bocca su un lotto o nel fianco di un colle. Ogni piano è un piano come gli altri della planimetria: le sue unità sono
le sale, i loro tipi sono tipi di unità dell'universo, e ciò che c'è dentro sono posti e Lua. Il codice è in `src/kernel/delve.ts` (puro) e
in `src/kernel/kernel.ts` (il legame, la firma, le cose, i pozzi); gli strati sotto un luogo in `src/kernel/netunder.ts`; il disegno in
`src/render/terrainmesh.ts`; il seme in `universe/modules/world.delves/`.

- **La voce** (`DelveSpec`, il campo `delves` di un modulo dati; `delveErrors`, `delveModuleErrors` nel validatore, `readDelves` per chi
  legge i file): `id`, `name` («le cripte»), `place` (il nome della sua regione sulla carta, dove si posa sulla terra libera), `concept`,
  `kind` (`mine`, `dungeon`), `setting`, `names` (le parole con cui una regione dell'atlante lo dice), `blocks` ([larghezza, altezza] in
  luoghi, 1-3), `floors` (2-5), `plans` (i programmi dei suoi piani per nome fra quelli del modulo, provati in ordine), `halls` (i tipi di
  unità delle sue sale per la regola del kernel, coi pesi), `way` (il tipo di unità dei suoi corridoi, una parte comune), `mouth` (`lot`,
  `hill`), `head` (il modello che sta alla bocca su un lotto), `shafts` (un pozzo accanto a ogni scala), `least` (le sale di un piano
  almeno), `environments`, `tags`. Tetti in `DELVE_LIMITS`.
- **Le sale e i piani sono della planimetria** ([ADR-0386](../adr/0386-la-planimetria-nel-kernel-a-programmi.md),
  [`strutture-modulari.md`](strutture-modulari.md)): accanto a `delves` il modulo ha `units` (tipi di unità, con i **posti** delle loro sale:
  `spots`, `{ at: wall|middle, name, most }`, `DelveSpotSpec`) e `plans` (programmi di piano sul foglio di un piano, `STOREY_SHEET`). Il
  validatore li prova come accanto alle masse dei complessi (`unitsErrors`, `plansErrors`, i programmi con `sheetProgramErrors`); `delves`
  sta in un modulo suo, mai accanto alle masse. Nessuno di questi campi esce ai client (regola 8f).
- **La griglia** (`DELVE_EDGE`, `DELVE_PITCH`, `DELVE_BAYS`, `DELVE_PLACE`): una cella è un vano di 2 × 2 caselle, fra due celle un muro di
  una casella; cinque celle per lato di un luogo di 18 caselle (le caselle 2-15), e fra due luoghi dell'ipogeo la cella del confine (le
  caselle 17 e 0 dei due luoghi). Una griglia sola per tutti i suoi blocchi: `(6w − 1) × (6h − 1)` celle, quelle dove due confini si
  incrociano mai scavate.
- **I piani** (`delveFloors`): il primo `DELVE_DEPTH` (18) livelli sotto il suolo più basso dei suoi luoghi (il rilievo; sotto un'acqua il
  suo letto): sotto la cantina più profonda di un modello e la sua copertura, così un lotto sopra non lo tocca; gli altri `DELVE_RISE` (8)
  livelli l'uno dall'altro.
- **Le scale** fra due piani: quattro celle in fila in un blocco (il davanti della testa, la **testa**, il **piede**, il davanti del
  piede), scelte col seme il più lontano possibile da dove il piano si entra (in un altro blocco, se c'è: le gallerie si percorrono). Sul
  piano di sopra la testa ha il pianerottolo sulla fila verso il suo davanti e il primo gradino sull'altra; il muro fra testa e piede è il
  gradino di mezzo; il piede ha l'ultimo gradino e il pianerottolo; un gradino a casella, due livelli. Il pianerottolo si apre per intero sul
  davanti e di una porta sui fianchi (`Role`, `sideOf`); il muro della scala non si apre mai sui due piani. Ogni gradino sta nello strato del
  piano che non ha un pavimento su quella casella (il primo in quello di sopra, gli altri in quello di sotto), così due strati non si
  pestano.
- **I pozzi** (una miniera, `shafts`): una cella libera sui due piani, lontana dalla scala; sul piano di sopra la cella ha tre caselle e un
  buco, su quello di sotto quattro, il piede coi pioli (`shaft`). Otto livelli, entro la scalata (regola 10); il kernel li offre come i
  tombini (`manholesAround` con `PlaceUnder.climbs`, `Kernel.SHAFT`; `climbOffer`, «Scendi nel pozzo con la scala a pioli», «Risali dal
  pozzo con la scala a pioli», `SHAFT_WORDS`): dal piano di sopra accanto al buco, dal piede.
- **Le gallerie sotto i confini**: su ogni confine fra due blocchi, a ogni piano, una cella del confine scelta col seme dove le celle ai
  suoi due lati vi si aprono.
- **La bocca** (`chooseMouth`, `mouthAt`): una scala da una casella del suolo al primo piano lungo una fila di celle, il piede una cella del
  primo piano, al più `MOUTH_MOST` (13) gradini e dentro un luogo (caselle 2-15). Ogni gradino è un **pozzo a cielo aperto** dove il suolo
  non copre la sua volta con un livello di terra (il terreno stesso posato più in basso, `PlaceUnder.pits`, come la bocca di una stazione),
  il primo sempre (la soglia), gli altri **scavi coperti** (il terreno sopra intatto, ADR-0400). La casella prima della bocca è terra che si
  cammina, piana, al più un gradino sopra il primo. **Su un lotto** si cerca dove il suolo è piano e basso, due pozzi; il modello della voce
  sta accanto alla casella prima della bocca, girato verso chi arriva (le cripte: la colonna, `monument`). **Nel fianco di un colle** dove il
  suolo sale di almeno quattro livelli in due gradini: la soglia, poi lo scavo coperto, il portale con l'architrave; dove non c'è un colle,
  come su un lotto. Le caselle della bocca e quella prima sono tenute (`PlaceUnder.mouths`): nessun lotto, e nessuna copertura del terreno nei suoi pozzi né davanti (`coverBare`; la prova nel browser la trovava nella buca).
- **Lo scheletro** (`skeletonOf`): i corridoi dalla cella da cui il piano si entra (il piede della bocca, il piede della scala da sopra) a
  ogni pianerottolo, pozzo e galleria, il più vicino per primo, sulle celle libere: ciò che è di tutti lo disegna il kernel.
- **Il programma del piano** (`floorSheet`, `readFloor`): MarkovJunior sul foglio di un piano, `T` i pianerottoli e i pozzi, `S` le
  gallerie, `O` lo scheletro, `e` una cella libera accanto dove può stare la porta di una sala, `U` le altre, `X` la roccia e l'anello del
  foglio. Ogni parte di una sua lettera è un'unità del tipo che la lettera tira (`drawOrder` col sale), `O` scritto dal programma è altro
  corridoio, ciò che lascia libero è roccia.
- **Ciò che vale qualunque sia il programma** (`settle`): una sala oltre i vani del suo tipo si divide in sale del suo tipo (da una cella
  accanto a un corridoio, quanti vani il tipo prende, poi di nuovo), una sotto è roccia; i muri dentro un'unità e fra due corridoi (lo
  scheletro, un corridoio del programma, un pianerottolo, una galleria) si aprono; ogni sala **una porta**, su un corridoio prima, poi un
  pianerottolo, poi una galleria (una sala senza porta è roccia); ogni cella scavata raggiunta dalla cella da cui il piano si entra; le sale
  di un piano almeno `least`.
- **Il ripiego** (`composeFloor`, `stepDown`): il seme seguente, il programma seguente, poi **la regola del kernel** (`ruleFloor`: lo
  scheletro e le sale cresciute dalle celle accanto, dei tipi di `halls`, al più quattro vani): un mondo senza programmi è più spoglio, mai
  rotto. Perché i programmi non hanno retto lo dice il composto (`DelveLayout.whys`).
- **Le caselle** (`floorTiles`): ogni cella scavata ha le sue quattro caselle, i muri aperti per intero o di una casella (la porta), gli
  angoli dentro un'unità; le sale e i corridoi di un dungeon sono `hall` e `way`, di una miniera `stope` e `adit`.
- **I posti** (gli `spots` dei tipi di unità): contro la roccia (una casella della sala con la terra da un lato, mai accanto a una porta) o
  nel mezzo (la sala tutt'attorno), al più `most` a sala; «niente» su una quota fissa (`DELVE_NOTHING`), poi una cosa della libreria fatta
  per quel posto (`spot` nel manifest, coi pesi); mai dove taglierebbe la sala in due (`hallStaysWhole`); girata lontano dalla roccia
  (`sideYaw`).
- **Il legame** (`Kernel.bindDelves`, `prepareDelves`, `delveVoices`, `delvesBound`, `delveAt`, `delveLayout`, `delveSite`): una volta a
  sessione, all'inizio del primo `develop` (non su uno specchio, un universo di sola lettura o d'un altro mondo), le voci dell'ambientazione
  detta dall'universo non ancora legate: sotto una regione dell'atlante che la dice (`regionSays` degli impianti; non del master, non
  un'isola), con l'impronta mai vista, fuori città dove il mondo ha le reti (`districtAt` è `none`), mai sotto un impianto o un altro
  ipogeo; se no sotto la terra libera (`freeLand`) con una regione sua `delve-<id>` (il nome `place`, l'ambiente a cui il suo centro era
  destinato). Composto lì e allora (`composeDelve`; un'impronta dove non regge passa alla seguente); il registro `world/delves.json`
  (`DELVES_FILE`, `readDelvesBound`, `writeDelvesBound`: `{ delves: [{ id, x, y, w, h, region, marks }] }`) e l'atlante li scrive e li
  committa il kernel; il registro non esce ai client.
- **La firma** (`PlanDelve`, `ChunkPlan.delve`, `readPlanDelve`): di un luogo, la voce, l'impronta, il blocco, i livelli dei piani, gli
  strati a un carattere per casella (`t`: la bocca, poi un piano ciascuno; `DELVE_TILES`), i livelli delle caselle non al livello del loro
  strato (`s`), i pozzi a cielo aperto (`p`), le caselle tenute (`o`), i pozzi (`c`), le cose (`k`: strato, casella, modulo, lato), ciò
  che sta alla bocca (`h`). Il luogo la copia dal registro quando è composto (`finishPlan`) ed è posato di nuovo da lì (`delveOn`,
  `withDelve`, in `Kernel.underOf`). Un luogo di un ipogeo non ha un complesso (`askComplex`) né è un blocco (`blockFree`, `blockCellOf`).
  Una casella di un ipogeo entro la copertura di una galleria delle reti cede (il kernel lo scrive nel registro dei messaggi).
- **Sul luogo** (`PlaceUnder.more`, `PlaceUnder.climbs`): gli strati dell'ipogeo sono scavi coperti come le gallerie delle reti (ADR-0404):
  `workFloor` col pavimento più vicino ai piedi, `worksBox`, il salto, `Kernel.dig`, il taglio di chi sta sotto (`boreUnder`, `boresAt`),
  il terreno sopra posato solo dove un gradino della bocca è vicino al suolo (`pinnedLevels`). Ai client sottili `ChunkView.under` porta
  `d` (gli strati) e `c` (i pozzi), letti senza fidarsi (`readUnder`).
- **Le cose** (`Kernel.placeDelveThings`): come dice la firma, ognuna sul pavimento della sua sala (`pos.z`, `below` per uno specchio; il
  tick le tiene sul pavimento dello scavo), con la sua origine `<luogo>#d<n>`; ciò che sta alla bocca, se la libreria ha il modello
  (`#dh`).
- **Restano alla Genesi** (T831, [ADR-0448](../adr/0448-un-mondo-nasce-intero-gli-esempi-che-i-moduli-di-base-nominano.md)): le cose dei posti `delve.*` sono esempi del seme, ma i posti li dicono i moduli di base: la Genesi le lascia, e una cosa del mondo con lo stesso posto passa davanti. Un ipogeo legato quando mancavano (nessuna cosa in nessuna firma) si ricompone dov'è, una volta (`Kernel.furnishDelves`): se lo scavo è uguale alla casella le cose entrano in `world/delves.json`, e un luogo già scritto le legge da lì.
- **Come si vedono** (`drawUnder`, `UnderAt.deeper`, `UnderAt.shaft`): le lastre del dungeon, la roccia della miniera con le armature di
  legno ogni due caselle lungo le gallerie dritte, il pozzo coi suoi pioli, le pareti fino al piano di sopra e il parapetto attorno al
  buco; il resto come le gallerie (i muri dove la casella accanto non ha un pavimento entro un gradino, le volte, le pedate delle scale).
- **Il seme** (`world.delves`): **le cripte** di `aurora` (2 × 1 blocchi, tre piani, la bocca su un lotto con la colonna; `piano-cripte`:
  cripte coi sarcofagi e una torcia, ossari con le torce, celle, i corridoi) e **la miniera** dello steampunk (un blocco, tre livelli, la
  bocca nel fianco di un colle, i pozzi; `piano-miniera`: sale delle vene coi filoni e una torcia, depositi col carrello, le gallerie), il
  minerale grezzo (che una ricetta fa chiodi: il suo uso) e i bottini `sepolcro` e `carrello`. Le cose, coi nomi dei loro posti:
  `object.sarcophagus` (`delve.tomb`, il sarcofago, contenitore, «Leggi l'iscrizione» in Lua), `object.wall-torch` (`delve.torch`, la
  torcia, `light`, accesa e spenta in Lua), `object.ore-vein` (`delve.vein`, la vena, «Scava la vena»: tre pezzi di minerale, poi esausta
  e di nuovo buona dopo dieci minuti del mondo, lo stato nel componente `vein`), `object.mine-cart` (`delve.cart`, il carrello,
  contenitore). I modelli
  `sarcofago`, `torcia`, `vena`, `carrello`.
- **Il Concilio li scrive** (T795, [ADR-0454](../adr/0454-il-concilio-scrive-impianti-e-ipogei.md); `src/kernel/delvegenesis.ts`, `writeDelve` in `src/kernel/agents/grounds.ts`), come gli impianti
  ([`impianti.md`](impianti.md#il-concilio-li-scrive)): i generi di ogni ambientazione in `delvePremises` di `world.delves` (le cripte, le cave, i rifugi: ognuno `like` le cripte o la miniera del seme), chiesti da una regione o da una
  promessa che li nomina, poi uno del mondo; `genesis.delves` e `library.delve` (il genere `delves`). La risposta dice le sale (nome, lettera, vani, posti fra quelli per cui la libreria ha qualcosa) e il programma di un piano; il kernel ne fa un modulo
  `delve.<nome>`: una sala è un tipo di unità con la stanza di sempre (`HALL_PROGRAM`), i corridoi la parte comune `way`. **La prova** (`judgeDelve`): la forma, poi l'ipogeo composto intero su otto semi, in piano e fra i colli, almeno tre
  piani su quattro stesi dal suo programma, e sotto la terra di chi lo chiede. Se due volte è solo il programma a non reggere, le sale restano e i piani li stende la regola del kernel; se non reggono nemmeno le sale, la voce del seme del genere.
  Un ipogeo non prende il suolo della grande opera della sua terra: le cripte di un castello stanno accanto alle mura (`delveFree`).
- <a id="il-sotterraneo"></a>**Il sotterraneo non è un ipogeo** (ADR-0446). Il «Sotterraneo» del seme (`dungeon`), la «Tana del drago» e le miniere che il Cartografo ne fa sono
  **ambienti**: sale scavate in un masso di roccia al livello del suolo, a cielo aperto per chi guarda, disegnate da un timbro sulla terra di un luogo
  ([`geografia.md`](geografia.md#timbri-a-programma)). Costano niente, stanno in ogni luogo che ha quell'ambiente, e danno a una regione il suo aspetto. Un ipogeo è **uno**: sta sotto,
  su più piani e più luoghi, ha una bocca, un registro, posti per le cose. I due convivono e non si conoscono: un ipogeo può legarsi sotto una regione di sotterranei, le caselle
  della sua bocca sono tenute, e il timbro disegna attorno. Dicono tutti e due per quali ambientazioni sono (`setting`). Per un mondo che vuole una miniera da esplorare si scrive un ipogeo;
  per una contrada di cave, un ambiente.
- **I test**: `tests/ipogei.test.ts` (le voci e i loro motivi; la composizione pura su 24 semi, coi programmi del seme su ogni piano, le sale
  entro i loro vani, le scale e i pozzi; la regola senza programmi, criterio 10; una voce nuova che non cambia il composto, criterio 11;
  le cripte di aurora legate sotto la regione del castello, ogni casella raggiunta dalla bocca, il corpo del kernel che scende fino al
  terzo piano, due ordini di caricamento, il filo, le cose sul pavimento; la miniera dello steampunk, i pozzi saliti e scesi, la vena
  scavata). La prova nel browser: [`lab/banco/ipogei/`](../../lab/banco/ipogei/README.md).
- **Che cosa non fa**: il vestito del set dell'universo, le bestie, le persone e le trappole, i carrelli sui binari, un ipogeo sotto la terra già vista, la bocca dentro una struttura.
