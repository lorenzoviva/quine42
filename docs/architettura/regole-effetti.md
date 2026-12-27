# Regole, effetti, stati, morte, menu, salto, contenuti

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Regole** (ADR-0019): ogni giudizio in `world/rules.json`, mostrato al Concilio; le azioni possibili si
  imparano (modulo o `ItemDef.actions`); «Altro…» anche nell'inventario e nel crafting (ricette in
  `items.scoperte`, dove vanno anche le combinazioni giudicate, ADR-0349); sessioni del Concilio una al giorno del mondo, chieste dal direttore
  della libreria (ADR-0350). Senza il Concilio (`councilAbsent`, ADR-0349) il menu non ha «Altro…», fabbricazioni libere né combinazioni
  nuove; le regole imparate e le ricette restano, «Esamina» e «Leggi» dicono ciò che è scritto (`world/looks.json`, ciò che si vede e la storia, ADR-0458)
  (→ `concilio.md`).
- **Effetti** (ADR-0014, 0096): insieme chiuso (`messaggio bisogni crea_oggetto consuma distruggi apri contenitore
  terreno rilievo fuoco luce scudo spingi evoca legame ricordo nascita stato togli_stato`), validati dal kernel;
  applicati da `core.effects` (Lua) e, per `rilievo {delta, raggio}`, dal kernel (`kernel.dig`, ADR-0094: persistente
  in `scavi`, sveglia l'acqua che scorre). Usati da azioni libere («Altro…»), azioni imparate (`actions[].effects`)
  e incantesimi. Terreno e rilievo cambiati persistenti. Dal kernel 0.12.10 anche `carry {height, leave}` (ADR-0298, nato inglese), che applica
  il kernel: chi agisce è portato da ciò su cui agisce, finché non scende ([Portato da](portato.md)); in un mezzo col pianale va dentro, sul tetto solo con
  `top`. Dal 0.14 `posture {posture}` (ADR-0451, anche nel manifest di un'azione): chi agisce si siede, si sdraia, cavalca o si alza su ciò su cui agisce
  ([Le pose e i posti](pose.md)). Le azioni di una cosa che nella loro prima parola dicono di sedersi o sdraiarsi lo fanno fare da sé (`restFor`).
  Ciò che cambia l'**aspetto** di una cosa con una forma sua non è un effetto (ADR-0044): il Narratore lo dice in
  `forma`, lo Scultore scrive un'`<action>` sul programma del tipo (`sculptAction`), il kernel la prova sul modello
  (`checkAction`: finisce, cambia qualcosa, non lo svuota) e la mette nella libreria; gli effetti restano per il resto.
- **Giorno e notte** (ADR-0015): `daylight()`, giornata di 10 minuti; luce dai componenti `light` (`luce` fino al contratto 0.4).
- **Stati e meccaniche** (ADR-0026): effetti `stato`/`togli_stato` (velocità, peso, luce, arrampicata, durata) per ciò che
  si usa (cavallo, barca, zaino, la corda legata); componente `states` del viandante (`stati` fino al contratto 0.4; ogni stato `{speed, weight, light, climb, expires}`, `climb` da ADR-0252).
- **Morte e trascendenza** (ADR-0026): a salute zero la sessione finisce (continua nello stesso universo o
  ricomincia dal seme); dopo la corona non si muore e non si perde nulla.
- **Menu delle caselle** (ADR-0029): `E`/clic destro su una casella → azioni dell'entità, della casella, «Altro…»;
  le azioni libere ripetibili si imparano per tipo di terreno (`TerrainDef.actions`). Le `<action>` del modello di una
  cosa sono voci del suo menu (`modello:<nome>`), anche quelle nate da «Altro…» (ADR-0044). Una cosa si trova dal suo centro
  (`nearest`: davanti 1,4 caselle per `E`, 0,75 dalla casella cliccata); se lì non c'è niente, dalla sua impronta (T426,
  `builtAt`): la cosa solida i cui voxel sopra il suolo, come il programma li ha fatti, stanno nella casella cliccata o subito
  davanti al viandante (da 0,3 a 1,2 caselle), così la porta di una struttura Grande, che ha il centro a più di tre caselle, si
  apre e si chiude da fuori e da dentro. La porta chiusa blocca: il corpo urta l'impronta dell'istanza (`groundOf`, con `done`),
  mentre il cammino che il validatore misura nelle forme la apre (`walkIn`). **Per piano** (T431): `E`, il tasto destro, l'azione
  di ciò che si impugna e il cursore trovano solo ciò che sta sul piano del viandante (`onFloor`: l'altezza della cosa, `pos.z` o il piano
  terra, da mezza casella sotto i piedi a meno di 1,5 sopra, `FLOOR_UNDER`, `FLOOR_ABOVE`; un piano è alto 1,9 caselle), così dal piano di
  sopra non si apre la cassa del piano terra; una struttura vale su ogni suo piano. Chi sta su un piano o in cantina (i piedi a più di
  mezza casella dal suolo) punta il cursore sul piano dei suoi piedi (`toReal`, `FEET_OFF`), non sul suolo sotto. Il cursore trova una
  cosa anche dalla sua impronta su quel piano (`builtAt` con i piedi: l'estremità di un bancone) e i mobili che il kernel ha posato in un
  edificio (T410), che sono voxel dell'edificio e non entità: `FormResult.furniture` dà di ogni pezzo l'id e la scatola nella griglia
  (`PieceBox`, da `furnishWithRules`), e `furnitureAt` trova il pezzo la cui scatola sta sulla colonna del cursore e il cui piede è entro
  mezza casella dai piedi: il suo nome della libreria, «Arredo — *concetto dell'edificio*» (`FURNISHING` = 2 nella chiave dell'interno, così
  la cache del browser rifà gli edifici arredati prima, senza le scatole).
- **Il salto** (ADR-0080, T56b): Spazio (`kernel.jump()`) nella simulazione: verso dove si cammina o si guarda, sopra ciò che non va più in alto di `JUMP_UP` (1,05 caselle, `topUnder` sui `Form.levels`) e sopra l'acqua, mai sopra muri, rocce o caselle solide del terreno; atterra nel primo punto da 1 a `JUMP_FAR` (2,6) caselle dove il corpo sta, altrimenti salto sul posto. Con i piani (T70) si salta dal pavimento su cui si sta (`pos.z`), conta il pieno che comincia sotto `JUMP_UP` (non il soffitto) e si atterra sul pavimento più alto che si supera (`floorBelow`). Componente `jump` del viandante (`salto` fino al contratto 0.4) portato da `jumpTick` dopo i sistemi; `kernel.jumping()` per arco e ombra. Nella corona e nello studio Spazio fa ciò che fa `E`. In molti (ADR-0252) lo specchio salta da sé e lo dice al server (`jump {dx, dy}`), che salta sul suo mondo nella stessa direzione: → «Il salto e l'arrampicata tra molti».
- **L'arrampicata** (ADR-0252, T477, R3 di T459; `src/kernel/climb.ts`): un movimento del kernel come il salto, da una casella a una accanto (un lato) oltre un dirupo, più di un gradino (`STEP`) e al più tre caselle (`CLIMB`, 12 livelli), su («Arrampicati») e giù («Calati giù»), voci del menu della casella (`climbOffer`, l'azione `t:_climb`, `CLIMB_ACTION`), spente col motivo di ciò che manca (`ClimbRefusal`, `CLIMB_WORDS`: il mezzo, troppo alto, occupato, le mani impegnate da una cosa del mondo o oltre la portata, troppo stanco sotto 1 di energia, nessun posto in cima). Non dove si cammina, non dai piani di un modello né dal ponte di un veicolo. **Il mezzo**: la portata in livelli è la più grande fra `bonus.climb` di ciò che si indossa o si impugna e `climb` degli stati (`climbOf`, interi entro `CLIMB`); la corda del seme (`item.corda`) si impugna e dà 12; l'effetto `state` ha il campo `climb` (validato, 1-12; la guida degli effetti e lo schema lo dicono al Narratore, `core.effects` lo copia, il kernel lo riscrive), e «Altro…: mi arrampico» su una casella oltre un dirupo dà lo stato e fa cominciare l'arrampicata se ora basta (in molti la chiede il client, quando lo stato è arrivato). **Il moto** (`climbTick`, dopo i sistemi, col salto): al piede della parete sul lato basso, su o giù per la parete (0,42 s a livello in salita, 0,25 in discesa, per la gravità fra 0,5 e 2), oltre il bordo (`climbLine`, `climbPoint`; 0,3 s per il passo prima e dopo); sulla parete l'energia va (1 a livello in salita, 0,4 in discesa); a energia zero, a un colpo (la salute meno dell'ultima volta) o a una spinta (`touchWanderer`) il corpo torna al piede (`fallFromClimb`, «Perdi la presa e scivoli giù.»), senza danno. Intanto niente salto, niente altra arrampicata, niente `E` né menu col tasto destro; non nuota. A schermo i piedi seguono la parete (`kernel.climbing()`), gli arti si muovono, la camera non sale con la parete. Le persone non si arrampicano.
- **La scala a pioli** (ADR-0305, T610; `src/kernel/climb.ts`, `Kernel.ladderSeat`, `ladderFace`, `climbTarget`): un mezzo del luogo per l'arrampicata. Un modulo `entity` col campo `ladder` del manifest (`true` o `{ reach }`, i livelli che raggiunge, interi oltre il gradino ed entro `CLIMB`; il validatore rifiuta una scala più alta di tre caselle, e una scala che si prende, solida, una persona, un veicolo o che il vento porta), nel seme `object.ladder` col programma `models/ladder.xml` (classe `monument`, tre caselle). **La posa**: dovunque nasca (un piano del luogo, `world.spawn` di Lua, `spawnModuleEntity`) il kernel la appoggia alla parete più vicina entro 1,6 caselle (`LADDER_SEAT`): al piede, sul bordo della casella (`LADDER_GAP`, 0,1), girata verso la parete di un quarto di giro (`form.yaw`, `ladderYaw`, `ladderSide`); i due lati camminati, non solidi, non porte, il dislivello oltre il gradino ed entro la sua portata. Dove nessuna parete è vicina, Lua non la mette (`world.spawn` dà nil) e un piano nemmeno: fino a T668 il Cartografo la vedeva nel catalogo col tipo `ladder` e la riga `LADDER_LINE` (ADR-0352: un luogo composto la mette solo per la sua regola di comparsa; i piani di prima la tengono), e `placementsOf` le dà una casella fuori dagli edifici al piede di una parete del luogo, di preferenza una che porta a un'enclave tenuta (ciò che solo l'arrampicata raggiunge), deterministica col piano; il Cartografo dei modelli locali la tiene fuori dalle sue estrazioni (i mondi offline restano quelli di prima) e la mette dove il luogo tiene un'enclave. Una scala che il kernel non ha appoggiato (non sul bordo, non girata a un quarto) non è un mezzo. **L'uso**: `climbOffer` cerca la scala appoggiata sul lato fra le due caselle (`ladderBetween`, da una parte o dall'altra) che raggiunge il dislivello: la sua portata vale per chiunque stia lì, qualunque cosa impugni; il corpo sale e scende lungo la scala (la linea passa dal suo punto del bordo), con i tempi della corda e metà dell'energia (`LADDER_FATIGUE`, `startClimb` con `fatigue`); la caduta, le mani impegnate, la stanchezza e il posto in cima come per la corda. Nel menu della casella sopra o sotto, e in quello della scala stessa dal piede o dalla cima (`climbTarget`: l'altro capo), «Sali la scala» e «Scendi la scala» (`LADDER_WORDS`). A schermo il modello è alto quanto la parete (`ladderScale`). **In molti** il client riceve del manifest solo `ladder.reach` (`files.ts`, regola 8f), trova la parete come il server e chiede al server l'altro capo; il server rifà l'arrampicata sul suo mondo con le sue scale (V-047). **Le persone** non la usano: vanno sulla rete, che non conta le scale. Sulle pareti del terreno; sui voxel di una forma solo il **tombino** di un complesso (T612, ADR-0314, → `strutture-modulari.md`): la forma dice la faccia dei suoi pioli, il camminamento ai piedi e la strada in cima (`ManholeClimb`), il kernel la porta nello spazio del tappeto (`manholesAround`) e `climbOffer` la offre per prima, come mezzo del luogo (`manholeWay`, «Apri il tombino e scendi», «Sali la scala e apri il tombino», `MANHOLE_WORDS`).
- **Contenuti** (ADR-0012): `ItemDef` in pacchetti; bottino per tag; contenitori; ricette; bisogni
  (`needs` sul giocatore, `sys.needs`); uso generico in `core.items`; menu azioni (`E`).
- **Ogni oggetto ha un uso** (ADR-0251, T489): gli usi di un oggetto si leggono dai dati (`src/kernel/itemuse.ts`, puro: `usesOf(def,
  world)`, con `Kernel.useWorld()` che raccoglie ricette, programmi dei mestieri, le azioni con `requires` di cose, terreni e oggetti, i
  posti delle schede delle meccaniche, `tagliabile`, i materiali dei cantieri, ciò che le missioni aspettano, il respiro): si consuma con
  effetti, si accende, borsa, addosso (una zona del corpo, o un posto di una scheda per il suo posto o, con un bonus, per categoria o
  etichetta), un'azione propria con effetti o un modulo che reagisce, ciò che un'azione del mondo chiede, ciò che taglia, una ricetta
  (consumato o attrezzo), un mestiere (`with`, `take`, `eat`), un cantiere, una missione; uscire da una ricetta è come si ottiene
  (`madeBy`), non un uso. **Da tenere** è il segno `ItemDef.decoration`. Il Narratore dà a ogni oggetto un uso in `content.define` e
  `content.items` (`use` fra `DECLARED_USES`, con `effects`, `slot`, `container`, `action` con effetti del suo insieme chiuso, `recipe`
  coi nomi esatti; la regola è `useRule`, coi posti del mondo e 40 nomi che una ricetta può dire; ciò che una ricetta fa e non esiste lo
  definisce nella stessa risposta; `declaredRecipes` le porta ad `assemblePack`). Il kernel prova le azioni con `validateEffects`
  (`settleActions`: di sole parole non è un uso), poi il validatore (`validateItemUses`, `useError`) rifiuta col motivo ciò che non ha un
  uso: `introduceItems` lo rimanda una volta al Narratore (`content.define` col `feedback`), poi lo lascia fuori con una mancanza, o, con
  `keep` (fabbricato, combinato, nato da un'azione, ricompensa, cosa affidata), lo tiene da tenere; in un pacchetto esce con le ricette e
  il bottino in cui era (`dropRefused`). All'avvio `markDecorations` marca da tenere gli oggetti dei pacchetti dell'universo senza uso
  (non quelli in `seed.json`), in un commit del kernel, senza chiamate, una volta. Le parole del mondo (`useWords`, `Kernel.itemUseWords`)
  stanno nell'inventario sotto la descrizione, dopo «Esamina» su un oggetto a terra (il Narratore riceve l'uso per la descrizione) e al
  posto del «non si usa così» di `core.items` («Usa» e i tasti 1-6; `USE_FALLBACK`). Le combinazioni si leggono dove si tiene l'oggetto:
  «Crea» mostra solo le ricette che ciò che si porta apre, con ciò che manca (`recipes().opened`); un oggetto dice con che cosa fa che
  cosa e cosa si ha già, con «Fai …» per la ricetta pronta; un oggetto preso a terra o da un contenitore che completa una ricetta fa
  pensare il viandante («Con X e Y potresti fare: Z.», `hintRecipes`, una volta a sessione per ricetta). Il rapporto di un universo sul
  disco: `lab/scripts/oggetti-uso.ts` (quello della prima run in `lab/banco/run-1/oggetti.md`).
- **Posare sui mobili** (ADR-0150, T291): nel menu di una cosa (`E`, tasto destro) chi impugna qualcosa ha «Posa *X* qui sopra»
  (`perform(id, 'posa')` → `kernel.placeOn`; su ciò che è già posato «Posa *X* accanto», sullo stesso mobile). Un **mobile** è una
  cosa ferma e solida di classe `mobile` (non `pushable`, non una persona né una struttura); il **ripiano** è un pavimento della sua
  forma sopra il suo suolo (`Form.levels`, con le azioni fatte), da `PLACE_DOWN` (1) sotto a `PLACE_UP` (1,5 caselle) sopra i piedi,
  entro `PLACE_REACH` (2) da chi posa. `findSpot` (`src/kernel/placing.ts`, funzioni pure) prova le quattro quarte di giro dell'oggetto
  (girato come il mobile): ogni colonna del suo modello visto dall'alto sta su legno alla stessa altezza con lo spazio per la sua
  altezza, il rettangolo della sua **impronta** non tocca quello di ciò che c'è già né il disco di chi ci sta in piedi; sceglie il
  ripiano più largo (poi il più alto) e, riga per riga, l'angolo più vicino a chi posa. Quanti oggetti stanno su un ripiano lo dicono
  le impronte (la cassapanca del seme tiene due oggetti generici, il banco con gli attrezzi uno). Altrimenti una frase del mondo
  (`placeRefusal`: non è un mobile, si muove, non ha un piano, non arrivi, avvicinati, non c'è più posto, c'è già qualcuno). L'oggetto
  è un `pickup` senza luogo con il componente `posato {z}` (l'altezza del ripiano): `settleHeights` lo posa sul pavimento più alto
  non sopra `z` (`floorBelow`), quindi sul ripiano o, se il mobile non c'è più o non è ancora pronto, su ciò che sta sotto, e non si
  perde; non è solido e non cambia pavimenti (regola 10); si raccoglie come da terra. Il salvataggio lo tiene in `world/state.json →
  posati` (oggetto, quanti, x, y, z, yaw, la borsa; al più `MAX_PLACED`), letto con validazione; la Genesi lo toglie. In
  multigiocatore `placed` (`posato` fino al contratto 0.4) è in `ENTITY_PARTS` e il kernel specchio lo posa sulla sua copia del mobile; l'azione viaggia in `action`
  (nessun messaggio nuovo). Il renderer lo disegna fermo, all'altezza del ripiano, girato come lo si è posato.
- **Prendere e spostare i mobili** (ADR-0168, T292): una cosa il cui manifest dice `takeable` (assente vale no: nel seme credenza,
  cassapanca, letto, banco, cassa; non il pozzo né il cartello) ha «Prendi» nel menu (`perform(id, 'prendi')` → `kernel.takeThing`).
  Non si prende, con una frase del mondo (`takeRefusal` in `src/kernel/moving.ts`), se dentro c'è qualcosa (un contenitore mai aperto
  si riempie come l'aprirebbe: si vuota prima, niente borse dentro borse), se sopra c'è qualcosa di posato o qualcuno, se non c'è posto,
  oltre `TAKE_REACH`. Presa, l'entità esce dal mondo ed entra in mano come l'oggetto `thing:<modulo>` (`Content.things`: dal manifest,
  pila 1, impugnabile, peso metà della massa tra 2 e 20; fuori da pacchetti, bottino e nomi) con la **cosa portata** (`Slot.thing`:
  l'origine, il seme dell'aspetto, lo stato, cioè i componenti che non sono del kernel, `readParts`, al più 4096 caratteri); l'origine
  va in `consumed`, il contenitore vuoto in `savedContainers`, le azioni del modello in `savedForms`. Si muove solo intera: mai in
  una borsa, in un contenitore o in un pannello; a un altro viandante passa intera. Si posa a terra dal menu della casella («Posa *X* qui»,
  `t:_posa`), con F o «Posa davanti a te» (la casella a 1,2 caselle davanti): `placeCarried` aspetta la sua forma, poi decide
  (`putCarried`, `spotFailure`): chi posa è a terra, la casella entro `PUT_REACH`, sotto ogni colonna della sua impronta il terreno
  la regge (non l'acqua), nessun terreno solido né modello che salga oltre un gradino entro la sua altezza (`formFills`), nessuno,
  niente a terra, nessuna runa; se è solida, né su né accanto a una porta (del terreno o dei lotti) e **il luogo resta connesso**
  (`wouldSplit`: le caselle di `MOVE_AREA` attorno, passabili e unite come la via le vede, `free` e `stepsBetween`, prima e con la
  cosa per un momento nell'indice dei solidi; due caselle unite prima lo restano; `walkGroups`, `splitBetween`). Altrimenti una frase
  (`putRefusal`) e resta in mano. Torna con la sua origine (contenitore e azioni), il suo stato sopra quello del manifest e prima di
  `on_spawn`, girata con la fronte verso chi la posa (`facingYaw`); `npc.forgetWays()` a ogni presa e posa. Il salvataggio la tiene
  in `world/state.json → moved` (modulo, origine, x, y, yaw, stato; al più `MAX_MOVED`, letto con `readMoved`): senza luogo, come gli
  oggetti posati, nasce al caricamento dove è stata posata e il piano del suo luogo non la rifà (le origini delle cose spostate e portate
  tornano in `consumed` a ogni caricamento); la Genesi le toglie, `breakEntity` la toglie. Il Narratore lo decide nel concetto della
  Fucina (`takeable`), il Cartografo per ciò che chiede a un luogo (`nuovi[].takeable`, l'ultima parola); il kernel lo scrive solo per
  un `oggetto` delle `TAKEABLE_CLASSES` (`furniture`, `object`, `pebble`) non grande. Non coperto: portare via i mobili dalla casa
  di un individuo non ha conseguenze.
- **Riepilogo regole, arrampicata, posa, mobili e usi**: l'arrampicata (ADR-0252: su o giù per un dirupo accanto fino a tre caselle, con la corda o lo stato `climb` che «Altro…» dà, lenta e faticosa, la caduta al piede a un colpo o a energia zero); i giudizi diventano regole, gli effetti sono un insieme chiuso; ciò che si impugna si posa sul ripiano di un mobile, dove la sua impronta sta (`placing.ts`, il componente `placed`, `state.json → placed`, ADR-0150); ciò che il manifest dice `takeable` si prende (vuoto, niente sopra, nessuno sopra) e si posa a terra altrove come sé stesso (`thing:<modulo>`, `moving.ts`), dove il terreno lo regge, niente è in mezzo, non davanti a una porta e il luogo resta connesso (regola 10, `wouldSplit`), e lì resta (`state.json → moved`, `consumed`, ADR-0168); ogni oggetto ha un uso che il kernel sa fare, letto dai dati (`usesOf`), o è da tenere (`decoration`): il Narratore lo dà definendolo, il validatore rifiuta col motivo ciò che non ne ha (una volta al Narratore, poi fuori, o da tenere se il viandante l'ha fatto), gli oggetti di prima li marca il kernel senza chiamate; l'inventario, «Esamina» e «Usa» lo dicono in parole del mondo, «Crea» mostra solo le ricette che ciò che si porta apre e un oggetto preso che ne completa una fa pensare il viandante (ADR-0251)
