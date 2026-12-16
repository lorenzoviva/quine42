# ADR-0379 — La regola 10 coi fiumi: le cascate non si risalgono, i guadi e le passerelle

Data: 2026-12-16 · Stato: accettato (task T703 del backlog, I3 dello studio [`idrografia.md`](../design/idrografia.md), § 5 e § 8; risposte
dell'autore del 15/12 in [`domande/T698.md`](../pipeline/domande/T698.md): **D3 A senza sentiero**, D4 A) · Completa:
[ADR-0250](0250-la-regola-10-della-rete-e-delle-enclavi.md) (la regola 10 della rete e delle enclavi), ADR-0252 (l'arrampicata), ADR-0224 e
ADR-0225 (si nuota in ogni universo, il carico che ferma), ADR-0370 (il foglio idrografico), ADR-0376 (il corso nel luogo)

## Contesto

Con I2 (ADR-0376) i fiumi dei luoghi nuovi scendono dalle sorgenti al mare, e nel rilievo vero cadono a cascate sulle caselle del dirupo.
La rete del luogo però univa due caselle d'acqua a qualunque livello («whatever lies under it»): si nuotava su per una cascata di 9 livelli
come su per una rapida, e l'acqua dei fiumi grandi era bassa come quella di un ruscello. Le persone non nuotano: un luogo abitato che un
fiume divide le divideva (lo studio ne contava fino a 12 per universo), e nessun guado né ponte nasceva per loro.

L'autore ha scelto (D3): **una cascata oltre il salto non si risale a nuoto; in giù ci si butta se sotto l'acqua è profonda; accanto non si
posa né sentiero né scala**: c'è l'arrampicata, e chi vuole arrivare in cima troverà il modo coi mezzi che il Concilio mette a
disposizione. E (D4): il kernel posa un guado dove un sentiero attraversa un ruscello e una passerella dove un luogo abitato è diviso.

## Decisione

1. **Dove vale**: nei piani col segno dell'idrografia (`ChunkPlan.hydro`, ADR-0376); un client sottile, che non ha i piani, la applica nei
   mondi la cui natura dice `hydro` (un mondo nato con l'idrografia fa ogni luogo col segno). Nei piani di prima l'acqua si unisce
   all'acqua a ogni livello, come prima, e le cascate fra due luoghi del Far West di oggi restano nuotabili.
2. **La rete** (`network.ts`, `NetworkRules.falls`): due caselle nuotate si uniscono solo **entro il salto** (`JUMP`, 4 livelli: le rapide si
   nuotano nei due sensi). La rete è di ciò che si percorre nei due sensi: una cascata oltre il salto non la unisce mai, nemmeno in
   discesa.
3. **Dietro una cascata** (`Enclave.fall`): ciò che solo una cascata univa alla rete (l'acqua lo univa a qualunque livello, i gradini con le
   cascate no) resta com'è: un'enclave **tenuta qualunque sia l'asprezza**, in cui **nessuna rampa entra** né passa, e i bersagli che vi
   stanno (un varco, un sentiero) **non sono isolati**: ci si arriva arrampicando (ADR-0252) o col mezzo. Il kernel la riconosce mentre la
   rete cresce (`markBehind`, l'acqua a ogni livello dalla rete com'è) e, dove un bersaglio nessuna rampa lo unisce, confrontando con la
   rete che l'acqua a ogni livello farebbe (`leftBehind`): solo dove un luogo ha una cascata, la rete si fa due volte.
4. **Il corpo** (`fallStops`, `Kernel.fallStopsAt`): chi nuota non porta il **mezzo del corpo** su una casella d'acqua più del salto sopra
   quella da cui viene, e su una più del salto sotto solo se è **acqua profonda**; la scatola del corpo può appoggiarsi alla cascata, i
   piedi non la passano. Vale per il passo del server (`stepWanderer`), il cammino di Lua (`world.free_real`, dalla posizione del
   viandante), la corrente (`currentTick`) e il salto (`shallowFall`: non si atterra in acqua bassa cadendo più del salto). Gli NPC e le
   cose non nuotano: niente cambia per loro.
5. **L'acqua profonda** (`Kernel.deepWaterAt`, `DEEP_WATER`): quella che il terreno dice profonda (il mare), o il cui letto sta `DEEP_WATER`
   livelli sotto il pelo come il rilievo lo ha (il letto di un fiume largo `DEEP_WIDTH` = 4 caselle: un fiume grande, un lago lontano dalla
   riva), lo stesso per un client sottile, che ha il rilievo del server; una secca mai. Dove la regola vale, **chi porta troppo non vi
   entra** (`SWIM_LOAD`, ADR-0225): il carico nell'acqua profonda dei fiumi grandi.
6. **Il guado** (`fordTerrain`, `FORD_PACE` 0,5): un terreno del kernel, acqua che si cammina (`layer: liquid`, `cross: walk`), al pelo del
   ruscello, disegnato come acqua più chiara; di tutti, persone comprese. Il kernel lo posa (`placeCrossings`) dove un sentiero del luogo
   arriva di fronte a un **ruscello** (largo al più `FORD_WIDTH` = 2 caselle) e lo attraversa dritto fino a una riva entro un gradino,
   uno ogni `FORD_APART` caselle al più; lungo un ruscello, solo dove porta a terra che i piedi non raggiungono altrimenti.
7. **La passerella** (`footbridgeTerrain`): assi su pali (`layer: floor`), al pelo dell'acqua. **Il collaudo di un luogo abitato** (una casa,
   il lotto di un blocco, una persona del suo piano): ogni parte della sua terra a piedi con qualcosa da raggiungere (un varco, una porta,
   l'orlo di un lotto, un sentiero) che solo il nuoto univa alla parte della partenza si unisce con le **traversate dritte più corte**
   (al più `FOOTBRIDGE_SPAN` caselle d'acqua, Prim sulle parti: un isolotto può fare da sponda), i capi entro un gradino; dove la
   traversata è tutta ruscello e corta è un guado. Nessuna traversata **sul bordo** (il vicino lo incontra com'è), **su una cascata né
   accanto** (le caselle d'acqua di una traversata e i suoi capi stanno entro un gradino, e mai su un'acqua che ne ha un'altra oltre il
   salto accanto).
8. **I due terreni sono del kernel**, come il vuoto: nella tavolozza di ogni mondo nato con l'idrografia (`paletteOf`), ai primi due codici di
   `CROSSING_CODES` (`=:;%&+^|$`, mai una lettera né una cifra, che sono del Concilio) che i suoi terreni lasciano liberi, coi nomi nella
   lingua del mondo; il Fisico non li rimodella (`reshapedTerrain`). Le traversate (`LayoutResult.crossings`) stanno in `piers` (niente vi si
   posa sopra), sono **vie della rete** (che ne unisce i capi come quelli di una porta) e contano per le cose solide che chiuderebbero la
   via fino a loro.
9. **Niente sentiero né scala per le cascate**: il kernel non posa niente per una cascata; i sentieri del layout restano quelli che erano.
10. **La versione**: `Z` sale (0.14.1). Gli universi della stessa `X.Y` restano buoni: niente cambia dove la natura non dice l'idrografia, e
    un universo nato con l'idrografia (da ieri) riceve le cascate, i guadi e le passerelle dei suoi luoghi la prima volta che li ricarica.

## Conseguenze

- **Nessuna cascata si risale** (`tests/idrografia-regola10.test.ts`): in un Far West nuovo (seme 1337) ogni cascata fra due caselle
  d'acqua dei luoghi attorno alle cascate alte del foglio ferma il corpo che la risale, col passo del server e col cammino di Lua, e lo
  lascia scendere solo dove sotto l'acqua è profonda; senza la regola il test fallisce (il corpo sale da 5 a 12). Nel seme 7 accanto alle
  cascate non c'è nessuna traversata, nessuna rampa né terra mossa dietro di loro, e le caselle isolate restano quelle di prima (1).
- **Le persone passano**: in un mondo nuovo delle colline coi borghi sui fiumi, in ogni luogo abitato tutto ciò che la rete raggiunge si
  raggiunge a piedi senza nuotare, e una via delle persone (`findRoute`, coi gradini di `riseOnStep`) passa su ogni traversata; senza le
  traversate il test fallisce.
- **Misurato** (`lab/scripts/idrografia-regola10.ts`, `lab/banco/idrografia-regola10/`): sui luoghi attorno alle cascate alte di due fogli
  del Far West, le caselle che il mondo dà per raggiungibili e nessuna rampa raggiunge restano 0 nel seme 1337 e 1 nel seme 7, come senza
  la regola; le rampe scendono da 12 a 10 e da 23 a 19 (dietro una cascata non se ne fanno), le enclavi tenute salgono da 2 a 6 e da 6 a
  16 (4 e 10 dietro una cascata). Lungo i sei fiumi più lunghi: nel Far West (seme 1337) 22 caselle di guado in 35 luoghi, nessuna
  passerella (le sue locande non sono divise); nelle colline coi borghi (seme 1337) 11 caselle di guado e 33 di passerella in 90 luoghi,
  6 degli 11 abitati con una traversata.
- **Visto nel browser** (un Far West e un mondo delle colline nati con la Genesi offline): il viandante ai piedi di una cascata di 9 livelli
  non la risale (il mezzo del corpo si ferma sul ciglio, i piedi a 20) e dall'alto non si butta nel torrente basso; cammina sul guado a
  metà passo; attraversa una passerella di 6 caselle su un fiume largo in un borgo, e la via delle persone passa di lì.
- **Un sentiero può finire contro il dirupo di una cascata**: dove prima la rete raggiungeva la parte bassa nuotando giù per la cascata, e poi
  pareggiava il sentiero con una rampa, ora quella parte sta dietro la cascata e il sentiero si ferma al ciglio (ci si cala arrampicando).
  È la scelta di D3, non un difetto; un'enclave dietro una cascata col varco di un luogo lascia quel luogo raggiungibile dagli altri lati.
- **Non provato**: lo specchio di un mondo di molti nel browser (le stesse funzioni, dal rilievo sul filo); un universo di I4 (il visto
  come un muro), che non dirà `nature.hydro`: dovrà dire al client quali luoghi hanno il segno; le barche (I5); i ponti delle reti (I7).
- **Scartato**: un sentiero entro il gradino o una scala a pioli accanto a ogni cascata (D3 dello studio, tolto dall'autore); unire la
  parte dietro una cascata con una rampa come ogni dirupo (sarebbe il sentiero accanto); il guado come terreno del suolo (si vedrebbe come
  ghiaia, e il suo livello sarebbe del rilievo, non dell'acqua); il molo del seme per la passerella (non c'è in ogni tavolozza, e il suo
  nome è un altro); una passerella in ogni luogo diviso, abitato o no (chi non ci vive nuota); un codice fisso per i terreni del kernel (una
  tavolozza della Genesi può averlo); la direzione del corpo dalla quota dei piedi (`pos.z` non c'è dove non stanno modelli).
