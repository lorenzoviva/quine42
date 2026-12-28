# Le reti del mondo

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

Lo strato **3** della catena delle scale, fra la carta del mondo e i suoi luoghi: ciò che attraversa più di un luogo (strade, rotaie,
fogne, tubi). Gli studi sono [`design/reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md) (T679, §§ 5-6) e
[`design/catena-delle-scale.md`](../design/catena-delle-scale.md) (T696, §§ 6, 8.2), la decisione
[ADR-0390](../adr/0390-le-reti-del-mondo-sui-confini.md) (C7, T729) per il grafo e
[ADR-0396](../adr/0396-la-sede-nei-luoghi-il-distretto-e-i-fronti.md) (C8, T730) per **la sede nei luoghi e il distretto**, lo strato 4,
[ADR-0397](../adr/0397-i-fiumi-e-le-reti-la-riva-i-suoi-posti-la-presa-dei-canali.md) (I7, T707) per **i fiumi e le reti**: la riva, i suoi posti, la presa dei canali,
[ADR-0398](../adr/0398-la-genesi-delle-reti-i-tipi-a-mondo-acceso-e-le-primitive-lua.md) (C10, T732) per **la Genesi delle reti, i tipi a mondo acceso e le primitive per Lua**,
[ADR-0399](../adr/0399-i-posti-la-segnaletica-e-la-sosta-sui-marciapiedi.md) (C9, T731) per **i posti, la segnaletica e la sosta**,
[ADR-0400](../adr/0400-le-opere-delle-reti-viadotti-gallerie-ponti-alti-fianchi.md) (C12, T734) per **le opere**: il viadotto, la galleria
con lo scavo coperto, il ponte alto, i fianchi, la quarta via della scala,
[ADR-0401](../adr/0401-i-canali-la-darsena-i-ponti-alti-nei-nodi-le-banchine.md) (C19, T741) per **i canali**: fin dove arriva un canale, la
darsena, i ponti alti nei nodi, le banchine, le bitte,
[ADR-0403](../adr/0403-le-reti-sulla-terra-gia-vista-la-scala-i-cantieri-il-rientro-sicuro.md) (C11, T733) per **la terra già vista**: il
rilievo, la scala senza demolizioni, i cantieri, il rientro sicuro,
[ADR-0404](../adr/0404-il-sottosuolo-lungo-i-confini-fogne-metropolitana-stazioni-allacci.md) (C13, T735) per **il sottosuolo lungo i
confini**: le fogne e la metropolitana sotto le sedi, le stazioni sotto i nodi, i tombini, l'allaccio dei complessi;
[ADR-0405](../adr/0405-le-reti-aeree-campate-sostegni-sul-ciglio-e-la-prova-della-primitiva.md) (C18, T740) per **le reti aeree**: le
campate, i sostegni sul ciglio, i posti ai loro piedi, il viaggio dentro una rete che non sta a terra, i tubi pneumatici come prova della primitiva;
[ADR-0410](../adr/0410-il-binario-a-curve-ampie-e-il-mezzo-su-rotaia.md) (C15, T737) per **i binari**: il percorso a una dimensione, le curve
dei nodi a tre e quattro bracci, gli scambi, il veicolo su rotaia;
[ADR-0411](../adr/0411-il-treno-di-piu-carrozze-e-il-servizio-a-orario.md) (C16, T738) per **i treni e le corse**: la coda lungo il binario, il
servizio di una linea come funzione dell'ora;
[ADR-0412](../adr/0412-le-stazioni-e-le-banchine-sui-binari.md) (C17, T739) per **le stazioni**;
[ADR-0413](../adr/0413-le-vie-del-campo-i-tracciati-fuori-griglia.md) (C22, T744) per **le vie del campo**: fuori città le maestre e le
ferrovie lasciano i confini su rettilinei e archi ampi;
[ADR-0420](../adr/0420-la-libreria-di-un-mondo-coi-binari-ha-cio-che-vi-corre.md) (T770) per **ciò che corre su una linea**: chi lo chiede, com'è fatto;
[ADR-0464](../adr/0464-i-treni-di-linea-nelle-gallerie-sotto-il-suolo.md) (T851) per **le corse di linea sotto il suolo**.
Un universo di prima non ha tipi di rete finché non li riceve (`--rigenera reti`, il master): finché non ne ha, niente cambia.

Il principio: **le reti stanno sui confini fra i luoghi, i lotti dentro i luoghi.** Un confine è l'unica cosa su cui due luoghi vicini sono
d'accordo per costruzione, in qualunque ordine si carichino. Fuori città una maestra o una ferrovia può lasciarli: allora ciò su cui i
luoghi sono d'accordo è il **pezzo** della sua linea ([Le vie del campo](#le-vie-del-campo)).

| File | Che cosa |
|---|---|
| `src/kernel/worldnet.ts` | i tipi di rete letti senza fidarsi (`netErrors`, `readNet`, `netTypes`, `NET_LIMITS`), le sezioni (`SECTIONS`), la sorgente del suolo (`NetSource`), il grafo (`WorldNets`): nodi, tratte, linee, la sede di un confine, il profilo, le opere, i rifiuti |
| `src/kernel/fieldway.ts` | le vie del campo (T744), puro: la linea a rettilinei e archi (`WayCurve`, `geomOf`, `curvePoint`, `curveProject`), la ricerca sul reticolo (`traceWay`, `WayField`, `shutWideWater`), il taglio sui lati dei luoghi (`cutWay`, `WayPiece`, `wayId`), l'incisione (`wayRaster`), i tetti (`WAY_LIMITS`, `WAY_REACH`) |
| `src/kernel/districtsheet.ts` | il foglio del distretto, a maglia doppia: dove un programma della libreria segna i confini che prende |
| `src/kernel/netseat.ts` | la sede su un luogo (`placeSeat`): fronti, caselle per livello, quadrati dei nodi, archi delle curve; la sede sulla griglia del luogo (`seatGround`), i fronti dei lotti (`lotFronts`); la riva (`bankPart`, `riverRuns`, `bankAcross`) e i suoi posti (`bankSpots`); l'idrografia letta come rete del campo (`waterPart`, `waterCrossings`) |
| `src/kernel/netsign.ts` | la firma delle reti in un piano (`PlanNets`): i testi dei lati e dei nodi, un luogo riletto dalla sua firma (`SignedNets`), ciò che si prende dai luoghi scritti accanto (`adopt`), le reti lungo i fiumi (`banks`, `bankText`, `readBankText`) |
| `src/kernel/district.ts` | il distretto, puro: la densità della griglia (`gridOf`), il ruolo di un luogo (`drawnRole`), le celle dei blocchi (`blockCell`, `blockDrawn`) |
| `src/kernel/netspots.ts` | i posti delle sedi (`seatSpots`, `fronting`, `spotPoint`, `DEFAULT_SPOTS`) e quelli della riva fra loro (`bankSeatSpots`), ciò che un piano vi ha messo (`PlanSpot`, `readPlanSpots`), le garanzie (`SPOT_FREE`, `SPOT_RADIUS`) |
| `src/kernel/netproof.ts` | la prova di un tipo di rete (`proveNet`), i due rilievi di prova (`proofSource`) |
| `src/kernel/seatworks.ts` | le opere su un luogo (`PlaceWorks`: impalcati, scavi, pile), dove sta un corpo (`workFloor`, `deckTooLow`), la terra intatta (`pinnedLevels`), il filo (`worksView`, `readWorks`) |
| `src/kernel/netsite.ts` | la terra già vista: il rilievo del suolo libero (`landOf`, `openLand`, `touchedTiles`, `landText`, `readLand`), la stanza di un confine e di un angolo (`borderRoom`, `cornerRooms`), la revisione di un piano (`PlanWorks`, `addPart`, `readPlanWorks`, `stageAt`), il cantiere sulle caselle (`sitePlace`, `siteStages`: fasi, transenne, varchi), il filo (`siteView`, `readSite`), il registro (`readSites`) |
| `src/kernel/netunder.ts` | le reti sotto il suolo su un luogo (`placeUnder`, `PlaceUnder`): gli scavi dei due strati, le bocche delle stazioni coi pozzi, i passaggi, i tombini; l'allaccio dei complessi (`spurOf`, `withSpurs`); ciò che resta ai lotti (`underKept`); il filo (`underView`, `readUnder`) |
| `src/render/terrainmesh.ts` (`drawWorks`, `drawUnder`, `drawTrack`, `railHeights`), `src/render/terrain.ts` (`trackDraw`, `buildCut`) | il disegno delle opere e dei fianchi nel terreno del luogo, lo scavo aperto nel taglio di chi ci sta; le gallerie sotto il suolo, i parapetti delle bocche, i tombini |
| `src/kernel/layout.ts`, `src/kernel/relief.ts` | la sede scritta prima del programma dell'ambiente (`LayoutOptions.seat`), le quote appuntate (`chunkLevels`, `pinned`) |
| `src/kernel/kernel.ts` | `netSource()` (il suolo), `worldNets()` (il grafo del mondo), `districtAt()`, `signNets()` e `seatOf()` (la firma e la sede di un luogo), `pumpNets()` (il suolo nelle pause), `districtBlock()` e `composeBlock()` (i blocchi), `prepareNets()` (i luoghi di prima), `placeSpots()` e `composeSpots()` (i posti), `netName()` (i nomi delle vie e delle linee), `complexFronts()` (le porte dei complessi e i passi carrai) |
| `tests/reti-mondo*.test.ts`, `tests/reti-mondo-criteri.ts` | i criteri di continuità e d'ordine sul grafo, i tipi di riferimento |
| `tests/reti-luoghi.test.ts`, `tests/reti-distretto.test.ts`, `tests/reti-luoghi-criteri.ts` | gli stessi criteri sul mondo che il kernel posa, il distretto, la firma, il bordo dei complessi |
| `src/kernel/netgenesis.ts`, `src/kernel/agents/nets.ts` | le premesse per ambientazione (`netPremisesOf`, il modulo del seme `world.nets`), la risposta del Concilio fatta modulo (`assembleNet`), il giudizio e la prova (`judgeNet`), `writeNets` per la Genesi, la libreria e il Referente |
| `src/kernel/netseat.ts` (`aerialWorks`), `src/kernel/seatworks.ts` (`span`, `mast`, `AERIAL_CLEAR`) | le reti aeree sul luogo: le campate e i sostegni sul ciglio (T740) |
| `src/kernel/track.ts` | i binari come percorso (T737): i pezzi (`TrackPiece`: `straightPiece`, `arcPiece`, `pointAt`, `project`), i pezzi di un luogo (`placeTrack`, `centredTrack`), l'indice (`TrackIndex`: `locate`, `move`, `leads`, `branchTo`, `switchAt`), il filo (`trackView`, `readTrack`), gli scambi salvati (`readSwitches`) |
| `tests/binario.test.ts`, `tests/tram.test.ts`, `tests/tram-molti.test.ts`, `tests/tram-criteri.ts`, `tests/sicurezza/binario.test.ts` | i binari: il percorso puro sui due rilievi di prova (nessun gomito, tangente continua, i pezzi sulle rotaie posate, ogni tratta un percorso, gli scambi, il filo); un tram su una linea di più di sei luoghi con la curva ampia e lo scambio, da soli e in molti; lo scambio a mano, il disegno, il salvataggio; V-061 |
| `src/kernel/trains.ts` | i treni e il servizio (T738), puro: il servizio di un tipo di rete (`lineService`), l'orario (`timetable`, `runAt`, `nextAt`, `turnedBack`, `lateness`), le percorrenze (`stretchOf`, `spanServed`, `stretchesOn`) e la loro via con le fermate (`lineWay`), i tetti e le parole (`TRAIN_WORDS`) |
| `tests/treno.test.ts`, `tests/corsa.test.ts`, `tests/treno-molti.test.ts`, `tests/treno-criteri.ts`, `tests/sicurezza/treno.test.ts`, [`lab/banco/treno/`](../../lab/banco/treno/README.md) | i treni e le corse: la curva con tre carrozze, da una fermata all'altra, l'ostacolo, in molti, ciò che un client non può (V-062), la prova nel browser |
| `tests/metropolitana.test.ts`, `tests/metropolitana-molti.test.ts`, `tests/metropolitana-criteri.ts`, `tests/sicurezza/metropolitana.test.ts`, [`lab/banco/metropolitana/`](../../lab/banco/metropolitana/README.md) | le corse sotto il suolo (T851): dalla banchina alla fermata dopo per gli archi della galleria, due linee che si incrociano, in molti, i leggii, il servizio in un mondo già nato, V-086; le gallerie e i tunnel misurati su un universo, il costo, la prova nel browser |
| `src/kernel/rides.ts` (`lineCarsLacking`, `lineRequest`), `src/kernel/railcar.ts`, `tests/treno-libreria.test.ts`, [`lab/banco/treno-concilio/`](../../lab/banco/treno-concilio/README.md) | ciò che corre su una linea (T770): che cosa manca a una linea servita, la richiesta alla Fucina, ciò che il kernel misura di una carrozza; la prova coi modelli veri |
| `src/kernel/stations.ts`, `tests/stazioni.test.ts`, [`lab/banco/stazioni/`](../../lab/banco/stazioni/README.md) | le stazioni (T739): che cosa lo è dal nome (`railStop`), i lati con una banchina (`stopSides`), il luogo dell'edificio (`stationRivals`) e il suo lotto (`stationLot`), i posti (`stationSpots`), il tabellone (`departures`, `boardText`); i test, la prova nel browser |
| `src/kernel/netlua.ts` | le primitive per Lua: le caselle di una sede (`seatTiles`), il punto più vicino (`nearestOn`), la via lungo la rete (`routeOn`), i punti di un viaggio (`readPoints`), le tratte chieste (`askErrors`, `readAsks`), i tetti (`NET_LUA`) |
| `tests/reti-genesi.test.ts`, `tests/reti-lua.test.ts`, `tests/sicurezza/reti-lua.test.ts` | le premesse e i tipi del seme provati, la Genesi offline, il direttore, il Referente, il criterio 11; le primitive contro gli input che non reggono (V-060) |
| `tests/reti-fiumi.test.ts` | i fiumi e le reti: la riva, i suoi posti, la presa dei canali, i ponti sui fiumi di un universo nuovo |
| `tests/reti-posti.test.ts` | i posti: niente in carreggiata, il marciapiede sempre percorso, la via libera, i cartelli letti senza chiamate, due ordini gli stessi posti |
| `tests/reti-canali.test.ts` | i canali: troncati dove il terreno sale, i ponti alti nei nodi, la darsena, le banchine, le bitte; una barca sotto due ponti in un mondo delle colline, la discesa in banchina, la risalita a nuoto |
| `tests/reti-terra-vista.test.ts`, `tests/reti-cantieri.test.ts` | la terra già vista: il rilievo, la scala nel grafo (posata, stretta, per un giro, capolinea), la revisione, le fasi e le transenne; nel mondo una città vista prima delle reti fase per fase senza che niente di costruito cambi, l'attesa in molti, il rientro sicuro, il criterio 13 |
| `lab/scripts/reti-terra-vista.ts`, [`lab/banco/terra-vista/`](../../lab/banco/terra-vista/README.md) | la scala e i cantieri misurati su un universo del disco (una copia di `sidera`), l'universo della prova a due schede e le sue schermate |
| `tests/reti-sottosuolo-confini.test.ts`, `tests/reti-sottosuolo-mondo.test.ts` | il sottosuolo lungo i confini: la fogna a una quota sotto la via, le gallerie che continuano oltre i bordi, le stazioni con la bocca e il passaggio, i tombini, l'allaccio, il filo; nel mondo la linea scavata in ogni luogo che attraversa, due ordini le stesse gallerie, un corpo da un tombino a una stazione e in strada, da sotto un complesso a una stazione a tre luoghi |
| [`lab/banco/sottosuolo-confini/`](../../lab/banco/sottosuolo-confini/README.md) | l'universo della prova a due schede (un `neapolis` nuovo con le fogne e la metropolitana) e le sue schermate |
| `tests/reti-aeree.test.ts` | le reti aeree: l'elettrodotto su otto luoghi (le campate sopra un corpo, i tralicci ogni nove caselle, muri a terra, il filo); i tubi pneumatici, un modulo dell'universo, su una città vista prima delle reti: i sostegni al fondo, i tubi alla sede, niente di costruito cambia, le bocche, un viaggio da una bocca a un'altra; nessun file del kernel nomina i tubi |
| `lab/scripts/reti-aeree.ts`, [`lab/banco/reti-aeree/`](../../lab/banco/reti-aeree/README.md) | le reti aeree misurate su una copia di `sidera` coi tubi pneumatici (il modulo in `tubi/`, `prepara.mjs`), i viaggi, le schermate |
| `tests/reti-opere.test.ts` | le opere: il ponte alto in una gola, la quarta via, il filo; sul Far West ogni galleria e ogni viadotto percorsi, i parapetti e le pareti, sotto gli impalcati, sopra gli scavi, il nuoto sotto il ponte alto, due ordini, i numeri del § 6.3 |
| `lab/scripts/reti-grafo.ts`, [`lab/reti/`](../../lab/reti/README.md) | le carte del grafo e le misure sugli otto semi dei due rilievi |
| `tests/fuori-griglia*.test.ts`, `tests/fuori-griglia-criteri.ts`, `tests/fuori-griglia-mondo.ts`, `tests/fuori-griglia-corsa-criteri.ts`, `tests/sicurezza/fuori-griglia.test.ts` | le vie del campo: i criteri sul grafo dei rilievi di prova e del gioco (otto semi: colline, Far West, costa), sul mondo che il kernel posa, la forma, il tram e il viandante a piedi, la corsa di linea da soli e in molti; V-063 |
| `lab/scripts/reti-campo.ts`, [`lab/banco/fuori-griglia/`](../../lab/banco/fuori-griglia/README.md) | le vie misurate e disegnate sui rilievi; l'universo della prova a due schede (`prepara.mjs`), le vie e le corse di un universo sul disco (`vie.ts`, `corsa.ts`), le schermate |
| `lab/scripts/reti-opere.ts`, [`lab/banco/opere/`](../../lab/banco/opere/README.md) | i numeri del § 6.3 sul grafo del gioco, l'universo della prova nel browser e le sue schermate |
| [`lab/banco/canali/`](../../lab/banco/canali/README.md) | l'universo della prova dei canali nel browser (la barca sotto i due ponti, la banchina) e le sue schermate |

## Il tipo di rete

Un modulo dati dell'universo che si chiama `net.<nome>`, col campo `net` nel manifest (`NetSpec`); il validatore ne controlla la forma
(`netErrors`, regola 2) e `netTypes(files)` li legge nell'ordine in cui prendono i confini (`netOrder`: il rango, a parità l'id), al più
`NET_LIMITS.types` (16). Uno scritto male, o il cui programma manca o non compila, resta fuori: il mondo ha una rete in meno, mai una rotta.
**Il seme non ne ha**: ha le premesse delle tre ambientazioni coi loro tipi, che la Genesi scrive ([La Genesi delle reti](#la-genesi-delle-reti-e-i-tipi-a-mondo-acceso)).

| Campo | Che cosa dice | Entro |
|---|---|---|
| `support` | l'appoggio: `border` (i confini, il predefinito) o `field` (il campo: una riva lungo i fiumi, o un tipo **fuori griglia** che fuori città lascia i confini) | `NET_SUPPORTS` |
| `level` | dove sta: `above`, `ground` (predefinito), `under`, `deep`; una sede sola per confine a ogni livello | `NET_LEVELS` |
| `rank` | chi prende un confine per primo: 0 prima di 9 | 0-9 |
| `route` | il tracciato: `wards`, `line`, `grid`, o `{ program: "routes/<nome>.xml", letter }`; per una rete del campo `bank` (lungo i fiumi), `wards` o `line` (fuori griglia: a terra, sezione uguale dai due lati, niente acqua né condotte), o nessuno | `NET_ROUTES`, `FIELD_ROUTES`, `OFF_GRID_ROUTES` |
| `along` | una rete lungo i fiumi: negli abitati (`settled`, il predefinito: il lungofiume) o lungo ogni fiume (`all`: l'alzaia) | `NET_ALONG` |
| `section` (`narrow`, `station`) | la sezione: un nome di `SECTIONS` o le fasce `{ strip, width, tile }`; larga un numero pari di caselle, al più 12; `narrow` è la sezione stretta sulla terra già vista (chi non la dice ha le sue fasce dimezzate, `narrowOf`) | `STRIPS`, `NET_LIMITS.half` |
| `tiles` | il terreno che ogni fascia scrive (codici della tavolozza), dove una fascia non dice il suo | — |
| `slope` | la pendenza massima, in livelli a casella (un livello è un quarto di casella): una strada 0,5, una ferrovia 0,125; una rete d'acqua (un canale) 0, qualunque cosa dica | 0-1 |
| `radius` | il raggio delle curve in caselle: 0 gira nel nodo; **un binario e ciò che corre su linee almeno 6** (anche se non lo dicono) | 0-8 |
| `works` | i livelli di terra che muove (`earth`, al più 4) e la più lunga opera che costruisce, in caselle (`bridge` 18 se non lo dice, `viaduct` e `tunnel` 0: mai) | `NET_LIMITS` |
| `offset` | i livelli dal suolo di una rete che non sta a terra (sopra 4…24, sotto −8…−2, profonda −24…−8); da −6 in giù una rete sotto il suolo è una **galleria** che si scava ([Il sottosuolo](#il-sottosuolo-lungo-i-confini)) | `NET_OFFSETS`, `BURIED_COVER` |
| `every` | `line`: una linea ogni quante file e colonne di contrade (2 se non lo dice) | 1-8 |
| `density` | `grid`, programma: il più fitto che posa (`every`, `sparse`), qualunque cosa dica il distretto | — |
| `shared` | la sezione di un confine che divide con una rete di rango più alto (per id): la via col tram | al più 4 |
| `spots` | le regole dei posti dell'arredo: `{ spot, name, every }` (dove, sull'asse chiuso `SPOT_PLACES`; il nome del posto; ogni quante caselle); un tipo che non ne dice ha quelle del kernel ([I posti](#i-posti-la-segnaletica-la-sosta)); i posti della riva (`mill`, `wash`, `jetty`) solo e soli di una rete lungo i fiumi; `manhole` (i tombini) solo di una rete sotto il suolo | `NET_LIMITS.spots` |
| `supports` | i sostegni di una rete aerea: uno ogni quante caselle, su quale fascia | 2-18 |
| `service` | il servizio di una linea ([I treni e le corse](#i-treni-e-le-corse-di-linea)), solo per binari con `route` `line` o `wards`, a terra o in galleria (`under`, `deep` con `offset` ≤ −`BURIED_COVER` e le banchine in `station`): `vehicle` (il modulo della prima carrozza; senza, uno su rotaia della libreria), `coach` (quello delle altre; senza, il primo), `ride` (che cosa vi corre, nella lingua del mondo: il nome, poi l'aspetto; ciò che si chiede alla Fucina dove la linea non ha un mezzo), `cars` (3), `every` (una corsa ogni quanti secondi, per verso), `stop` (12, i secondi a una fermata, almeno 5) | `cars` 1-8, `every` 30-86400, `stop` 0-600, `ride` 160 caratteri |

Le **sezioni per nome** (`SECTIONS`, lo studio § 6.1: le strade larghe il doppio, come ha chiesto l'autore): `street` 2 · 4 · 2 (marciapiede,
carreggiata, marciapiede), `tramway` 2 · 1 · 2 · 1 · 2, `avenue` 2 · 1 · 6 · 1 · 2, `highroad` 1 · 4 · 1, `footpath` 2, `railway` 1 · 2 · 1,
`station` 2 · 2 · 2, `canal` 2 · 4 · 2, le strette `lane` 1 · 2 · 1 e `cartway` 2, `tube` 2 per ciò che non sta a terra, e sotto il
suolo `sewer` (un camminamento di 2) e `subway` (un binario di 2). Le **fasce** sono
un asse chiuso (`STRIPS`: `roadway`, `sidewalk`, `track`, `platform`, `verge`, `parking`, `channel`, `path`, `conduit`): di ognuna il kernel
sa se si cammina, se è un binario, se vi si posa l'arredo, se è acqua, e quanto è «di passaggio» (`STRIP_TRAITS.through`: in un nodo la
fascia più di passaggio prende la casella: il binario prima della carreggiata prima del marciapiede). Una sezione che gira con un raggio è
uguale dai due lati (`symmetric`): l'interno di una curva è prima un luogo, poi l'altro.

## Confini, nodi, tratte, linee

- **Il confine** (`Border`): il lato fra due luoghi, da un angolo al successivo. `axis` 0 corre lungo x fra il luogo sopra e il luogo
  `(x, y)` che gli dà il nome; `axis` 1 lungo y fra quello a sinistra e `(x, y)`. Un **angolo** `(x, y)` è l'angolo a nord-ovest del luogo
  `(x, y)`. I lati di un luogo sono nell'ordine dei varchi e dei fronti d'acqua: ovest, est, nord, sud (`sideBorder`).
- **Il nodo di una contrada** (`masterNode(i, j)`): l'angolo della sua cella del reticolo (`WARD_SPACING` luoghi) più vicino al suo punto
  (`wardPoint`) che sta all'asciutto (le 4 × 4 caselle attorno). Una contrada tutta d'acqua non ne ha.
- **La tratta** (`NetSpan`, `span`, `spansIn`): dal nodo di una contrada a quello della contrada a est (`d` 0) o a sud (`d` 1), lungo i
  confini. I tracciati possibili stanno nel rettangolo dei due nodi: lungo una fila, di traverso su una colonna, di nuovo lungo una fila,
  per ogni colonna fra i due; e lo stesso nell'altro verso (`routesBetween`: le due «L» e tutte le «Z»). Si prende **il meno caro che si
  può costruire** (una casella di terra mossa 1, di ponte, viadotto o galleria 4; ogni svolta 2, il doppio con un raggio; una linea paga
  l'arrivo di traverso al nodo: le banchine stanno su un rettifilo), a parità un hash della tratta. **Intera o assente**: dove nessun
  tracciato regge la tratta non c'è e dice perché (`NetSpan.why`, `NET_WHY`).
- **La linea** (`line`, `NetSpan.line`, `NetNode.ends`): le tratte di un tipo lungo una fila o una colonna di contrade. Un tipo `line` ne
  ha una ogni `every` file e colonne, la prima dal seme; dove una tratta manca la linea ha un capolinea al nodo prima.
- **Il nodo** (`node(x, y)`, `NetNode`): un angolo a cui arriva una sede: i bracci dai quattro lati (`arms`), la quota (della sede di
  rango più alto che vi arriva a terra), il mezzo lato del suo quadrato, le curve, le linee che vi finiscono.

## I tracciati

- **`wards`**: una tratta da ogni contrada a quella a est e a quella a sud. Le maestre.
- **`line`**: come `wards`, solo sulle file e sulle colonne di contrade che portano una linea (`onLine`).
- **`grid`**: i confini di un **distretto** abitato. La sorgente dice per ogni luogo la densità (`NetSource.district`: `every`, `sparse`,
  niente); un confine è voluto se uno dei suoi due luoghi è abitato: ogni confine con `every`, una linea del reticolo su due con `sparse`
  (la stessa parità in tutto il mondo, dal seme: `sparseOffset`). Che cosa è un distretto lo dice lo strato dopo ([Il distretto](#il-distretto)):
  per il grafo è un dato d'ingresso.
- **Un programma** (`route: { program }`): un programma MarkovJunior della libreria sul **foglio del distretto**
  (`districtsheet.ts`), a **maglia doppia**: una cella un luogo, fra due celle il loro confine, agli incroci l'angolo. Un foglio copre una
  cella del reticolo delle contrade (4 × 4 luoghi) con un anello di un luogo di contesto (13 × 13 celle). **Ogni confine del mondo è di un
  foglio solo**, quello del luogo che gli dà il nome: un programma decide solo i confini suoi, e nessun foglio ne aspetta un altro. Il
  kernel prepara le lettere (`ROUTE_SHEET`): i luoghi `L` terra, `H` abitato, `W` acqua; i confini suoi `b` libero, `w` libero con un
  ponte, `s` che il tipo non può costruire, `x` di una rete di rango più alto, e `o` quelli di un altro foglio; gli angoli `n`, `N` il nodo
  di una contrada, `t` dove passa una rete di rango più alto. Il programma lascia la sua lettera (`R` se non ne dice un'altra) sui confini
  che prende; gira a scalini (il seme del distretto, poi i seguenti, entro i tentativi di un foglio) e, se non finisce mai, il tipo lì non
  posa niente (`program`). Due esempi nei test: un **anello** attorno all'abitato (`<all in="HbL" out="HRL"/>`) e un **albero** di condotte
  dai nodi (`<one in="cbn" out="cRc" steps="12"/>`).
- Per `grid` e per i programmi ogni confine è una tratta a sé, fra i suoi due angoli. **Mai uno spezzone**: un pezzo di meno di `NET_PIECE`
  (6) confini uniti che non tocca il nodo di una contrada né una rete di rango più alto non si posa, nessuno dei suoi confini (`isolated`).

## Il profilo, i punti fermi, le opere

La quota di una sede è intera, in livelli, casella per casella lungo il confine (`BorderSeat.levels`); tutta la sezione sta a quella quota.

- Un **punto fermo** (`Pin`) è un angolo dove la sede è in piano, per tante caselle da ogni parte quanto il più grande fra il mezzo lato
  della sezione e il raggio. Sono punti fermi: i due nodi di una tratta (alla quota del suolo: la media delle quattro caselle attorno), le
  svolte, dove la tratta incontra una rete di rango più alto, e dove incontra un'altra tratta del suo tipo.
- Fra due punti fermi c'è un **tronco** (`stretch`): il profilo più dolce entro la pendenza del tipo (il mezzo fra i due inviluppi del
  suolo a quella pendenza, come nella prova dello studio), portato ai due punti fermi, mai sotto un'acqua che attraversa. È una funzione
  del tipo, del tronco e dei suoi due punti fermi: **chi divide un tronco ne ha lo stesso profilo**.
- Il **suolo** di un confine è la media delle due caselle ai suoi lati. Un'acqua dai due lati si attraversa (un ponte, un livello sopra il
  pelo); un'acqua da un lato solo è una riva lungo cui la sede corre (la quota della terra, un livello sopra l'acqua almeno).
- Le **opere** (`WORKS`, `BorderSeat.works`): la sede alla quota del suolo `level`; fino a `works.earth` livelli sopra o sotto
  `embankment` o `cutting`; oltre `viaduct` o `tunnel`; sull'acqua `bridge`, o `high` (il ponte alto, T734) dove passa `HIGH_CLEAR` (8)
  livelli sopra il pelo; `aerial` e `buried` per ciò che non sta a terra, `gallery` (T735) per una rete sotto il suolo abbastanza profonda per un corpo; `laid` (T733) sulla terra già vista: la sede sul suolo com'è,
  senza terra mossa né quota sua ([La terra vista e i cantieri](#la-terra-vista-e-i-cantieri)). Un'opera più lunga di quanto il tipo costruisce (un ponte alto
  conta coi ponti), due punti fermi troppo distanti in quota per la pendenza, un'acqua più alta della sede: il tronco non si costruisce, e il
  tracciato che lo voleva nemmeno.
- **Il ponte alto** (T734): una corsa d'acqua di almeno `HIGH_RUN` (4) caselle lungo un tronco è un'acqua che una barca naviga; il tronco
  la prova prima a `HIGH_CLEAR` livelli sopra il pelo, poi, se la pendenza non lo lascia salire, bassa come prima. Le rampe di un ponte
  alto sono viadotti: un tipo che non ne costruisce resta basso.
- **Niente pettini** (T734, `WORK_MERGE`): una corsa di al più tre caselle di terra mossa fra due corse della stessa opera ne fa parte
  (il terrapieno fra due viadotti è il viadotto, la trincea fra due gallerie la galleria).
- Una **svolta** che nessun altro attraversa prende una quota sua: quella del suolo lì, portata entro ciò che la pendenza le lascia dai
  punti fermi accanto.

**Come due cose che si incontrano hanno la stessa quota, in qualunque ordine le si chieda:**

1. **Il rango è una gerarchia.** I tipi si decidono nel loro ordine, ognuno sapendo solo di quelli prima: una rete di rango più alto non
   dipende mai da una di rango più basso.
2. **Chi viene dopo prende la quota di chi c'è già**: dove una rete ne incontra una prima di lei a terra (un incrocio a livello) ha lì un
   punto fermo alla sua quota (`crossPin`). Se quella passa sopra o sotto (un viadotto, una galleria) non la prende.
3. **Un confine ha una sede sola per livello.** Chi lo vuole dopo lo lascia (`taken`), o lo **divide**: se ha scritto la sezione per le due
   (`shared`), nessun altro lo divide già, la sede che c'è sta a terra per tutto il confine (non su un viadotto né in galleria) e il suo
   profilo sta nella pendenza di chi arriva, questi prende quel profilo e la sede diventa la sezione scritta (`BorderSeat.also`): la via col
   tram. Ai due capi di un confine diviso le due reti si incontrano a terra: è un punto fermo per chiunque passi di lì.
4. **Le tratte di uno stesso tipo** si accordano così: ogni angolo dove i tracciati di due di loro si incontrano o si separano è un punto
   fermo, alla quota che ha lì **la prima di loro** (nell'ordine delle contrade) quando è tracciata da sola: la stessa chiunque chieda. I
   tracciati che decidono dove stanno questi punti fermi sono quelli che ogni tratta prende **da sola** (`chosenOf`), costruiti o no dopo:
   così una tratta non aspetta mai la forma finale di un'altra (`finalOf`). Se coi punti fermi un tronco non regge, la tratta non c'è
   (`junction`). `WorldNets.disagreements` lo verifica da fuori: due tratte che posano lo stesso confine vi posano la stessa sede.

## Le curve

Una rete col raggio non gira mai a gomito (la decisione dell'autore del 15/12, `D/fuori-griglia`): dove il suo tracciato svolta, e dove due
suoi confini ad angolo retto si incontrano senza altro di suo (l'angolo di una griglia, due tratte al nodo di una contrada), c'è un
**arco** (`NetCurve`): il raggio, il luogo di cui taglia l'angolo (quello dentro la svolta: `cx`, `cy`), il centro in caselle (`ox`, `oy`: a
un raggio dall'angolo lungo i due confini), i due lati del nodo che unisce. Il nodo è un punto fermo e la curva è in piano. Sul luogo
(`placeSeat`) l'arco sono le fasce della sezione fra due cerchi attorno al centro; i tre luoghi fuori dalla svolta non perdono niente oltre
le loro fasce, quello dentro riserva il suo angolo. Dove il binario gira e la strada che ne divide la sede prosegue, la strada arriva al
nodo senza binario e il binario prende l'arco da solo, con la sua sezione. **Dove tre o quattro confini di una rete di binari a terra si
incontrano** (T737, ADR-0410) ogni coppia ad angolo retto ha il suo arco: ciò che corre sul binario passa da una linea all'altra, e dove un
arco lascia il binario che prosegue c'è uno scambio ([I binari](#i-binari-e-il-veicolo-su-rotaia)).

## La sede su un luogo

`placeSeat(nets, cx, cy, campi?)` è ciò che un luogo riceve: per ogni livello (`layers.above | ground | under | deep`) le caselle
tenute, ognuna con la rete, la fascia, il terreno che la fascia scrive, la quota, l'opera e se è di un nodo (1) o di una curva (2); i
**fronti** dei suoi quattro lati; i quattro nodi; e i **testi** dei quattro lati (`sign`) e dei quattro angoli (`corners`), uguali per
chiunque li scriva: ciò che un piano firma. `nets` è il grafo (`WorldNets`) o la firma di un luogo scritto (`SignedNets`): tutti e due
rispondono le sedi di un confine e il nodo di un angolo (`NetsView`).

- Lungo un lato la sede prende `half` caselle di profondità per tutte le 18 caselle, tranne nei quadrati dei nodi ai due capi.
- Il **quadrato di un nodo** è largo quanto la sede più larga che vi arriva; ogni casella prende la fascia della sede che vi passa che è
  più di passaggio (la carreggiata attraversa, il marciapiede sta negli angoli); un luogo tiene il suo quarto anche se nessuno dei suoi
  lati porta una sede (una strada che finisce al suo angolo).
- Due sedi su una casella a più di un gradino l'una dall'altra stanno su **due piani** (una galleria sotto una via, un viadotto sopra una
  strada): la casella è di quella che sta a terra, l'altra è in `passes` (`SeatPass`).
- Una via su tutti e quattro i lati di un luogo gli lascia dentro **10 × 10 caselle** (la misura dello studio, § 6.1).

## L'appoggio: i confini e il campo

Il tipo dice su che cosa corre (`support`). Coi **confini** è il grafo di questo file. Col **campo** il tracciato lo dà chi conosce il
terreno casella per casella: l'idrografia coi suoi fiumi ([`idrografia.md`](idrografia.md)) e, fuori città, le strade maestre e le
ferrovie fuori griglia ([Le vie del campo](#le-vie-del-campo)). Il contratto dell'idrografia è questo:

- i **fronti** (`NetFront`, la forma di `WaterFront`): dove una sede incontra un lato di un luogo (`side`, `at`, `width`, `level`), uguali
  per i due luoghi del lato. Una sede sul confine sta **lungo** il lato (`along`, per tutta la sua lunghezza, `depth` caselle nel luogo);
  un corso del campo lo **attraversa** dove dice il suo fronte;
- le caselle dentro: i **tratti** (`FieldStrand`: i punti della via, la quota e la larghezza a ognuno). **I fronti decidono il bordo, i
  tratti riempiono il dentro**: sul bordo di un luogo un corso del campo sta solo nei suoi fronti, quindi la casella di fronte è sempre
  dello stesso corso.

`waterPart(foglio, cx, cy)` legge così l'idrografia di un foglio (i fronti d'acqua e i tratti, senza i letti asciutti), e
`waterCrossings(foglio, confine)` dà a `WorldNets` (`crossings`) i fronti che attraversano un confine: **una sede sul confine li passa su
un ponte, lì e solo lì** (anche se la sorgente del suolo non li vede). Nel gioco `Kernel.netSource()` legge la bozza di ogni luogo con le
sue acque già posate, quindi i fiumi dell'idrografia sono acqua come le altre: il foglio va fatto prima (`ensureHydroSheet`). Una riva
(`route: 'bank'`) passa il validatore e la prova (solo la forma) e non ha sedi nel grafo: la posa il luogo dal corso dei suoi fiumi
([I fiumi e le reti](#i-fiumi-e-le-reti)). Un tipo fuori griglia (`route` `wards` o `line`) è nel grafo come gli altri, e la sua prova è
sul suolo.

## La sorgente del suolo, il costo

Il grafo legge il mondo da una `NetSource`: il lato di un luogo, il livello del mare, il livello di una casella (il pelo dove è acqua),
che cosa è una casella (`TILE_LAND`, `TILE_WATER`, `TILE_NONE` dove non si costruisce: il vuoto, la lava), la densità del distretto di un
luogo, i confini che il mondo tiene già (`held`: la terra vista, per C11). `Kernel.netSource()` la dà dal rilievo e dalla bozza di ogni
luogo (`genDraft`), come li avrà chi lo compone: **non scrive niente e non posa niente** (i test lo affermano: l'universo è com'era).

Tutto è una funzione del seme, dei tipi e della sorgente; ciò che `WorldNets` tiene fra due domande è solo ciò che ha già calcolato
(tracciati, tronchi, fogli), entro tetti di memoria.

**Il costo è la lettura del suolo, non il grafo.** Misurato a macchina condivisa con `lab/scripts/reti-grafo.ts` (sei tipi, 5 × 5
contrade, 625 luoghi chiesti):

| | colline | Far West (rilievo vero) |
|---|---|---|
| luoghi letti dalla sorgente | 2 260-2 620 | 2 320-2 500 |
| a freddo (il suolo da leggere) | 21-24 s (0,28-0,34 s a tratta) | 42-47 s (0,55-0,66 s a tratta) |
| col suolo già letto (il grafo e le sedi di 625 luoghi) | 0,43-0,52 s (0,7-0,8 ms a luogo) | 0,42-0,48 s (0,7 ms a luogo; due corse a macchina carica 1,9 e 2,6 s) |
| tre tipi (ferrovia, maestra, via) su 9 × 9 luoghi, come nei test | 530 luoghi, 5 s | 560 luoghi, 10 s |

Una bozza costa circa 10 ms a luogo (il generatore in Lua), il rilievo vero altri 10 la prima volta. Per sapere che cosa porta un confine
il grafo traccia le tratte delle contrade attorno, e per ognuna quelle che la possono incontrare: la finestra letta è larga qualche
contrada oltre ciò che si chiede. Per questo il kernel **legge il suolo nelle pause** e scrive nel piano di ogni luogo ciò che ha posato ([La sede nei
luoghi](#la-sede-nei-luoghi)): un luogo già scritto non rilegge niente. Misurato nel gioco (colline, il grafo chiesto luogo per luogo):
il primo luogo di un mondo legge a freddo 209 bozze con due tipi di rete (3,5 s) e 383 con tre (7,7 s), fino a 11-17 luoghi di distanza
lungo le tratte; i seguenti da 0 a 55 (da 20 a 660 ms).

## La prova di un tipo (regola 2)

`proveNet(id, nome, net, { xml, ctx })` dice se un tipo può entrare nel suo universo: la forma (`netErrors`), il programma del tracciato
come testo (`routeProgramErrors`: i valori cominciano con la cella vuota, hanno la sua lettera, compila), e poi il tipo **sul suolo**: il
suo tracciato su otto semi e due rilievi del kernel fatti dal solo seme (`proofSource`: `hills`, colline con le loro acque; `terraces`,
terrazze a otto livelli l'una dall'altra coi dirupi), ogni tratta e ogni sede camminata (`unwalked`, `WorldNets.walk`). Errori: un tipo che
non posa una sede in nessuno dei sedici mondi, un programma che non finisce su un foglio, una sede che un corpo non cammina. Una tratta
rifiutata qua e là non lo è: la misura (`NetMeasure`, `netMeasureText`) dice quanto spesso e perché. Il validatore dei manifest controlla
la forma; la prova la chiama chi scrive i tipi (C10).

## La sede nei luoghi

In un mondo che ha tipi di rete ogni luogo nuovo nasce con le sue sedi: il kernel le scrive **prima** che giri il programma dell'ambiente.

### La firma nel piano

Ogni piano che il kernel fa (composto, di un blocco, riempitivo, mare aperto) porta il segno `nets` (`PlanNets`, `netsign.ts`):

| Campo | Che cosa |
|---|---|
| `v` | la versione del segno (`NETS_MARK`) |
| `sides` | i testi dei quattro lati (ovest, est, nord, sud): le sedi di ogni confine, una a livello, ognuna intera (rete, chi la divide, sezione coi terreni, quote e opere delle 18 caselle); vuoto dove non c'è niente |
| `corners` | i testi dei quattro angoli (nord-ovest, nord-est, sud-ovest, sud-est): il nodo (quota, quadrato, curve con la loro sezione, capolinea) e di ogni braccio le caselle accanto al nodo (`SIGN_NEAR`, quante ne tocca il quadrato) |
| `role` | il ruolo che il distretto ha dato al luogo (`square`, `park`; assente: un isolato) |

- **Un testo è di un confine o di un angolo, non di un luogo**: i due luoghi di un lato firmano lo stesso testo, i quattro di un angolo lo
  stesso nodo.
- **Un luogo si posa dalla sua firma, mai dal grafo** (`Kernel.seatOf` → `SignedNets` → `placeSeat` → `seatGround`): riaperto con altri
  tipi di rete, un atlante cresciuto o nessuna rete è il luogo che è stato visto. Non costa niente: il suolo non si rilegge.
- **Chi compone accanto a un luogo scritto ne prende ciò che dividono** (`adopt`, `Kernel.signNets`): il lato dal luogo di fronte, ogni
  angolo dal primo luogo scritto attorno (prima quelli che dividono un lato). Di un luogo di prima delle reti, niente. Così una cucitura
  non si spezza, qualunque cosa dica il grafo adesso; dove la carta è cambiata fra un luogo e l'altro una via può finire in un nodo.
- La firma si legge **senza fidarsi** (`readPlanNets`, `readBorderText`, `readNodeText`, entro `SIGN_LIMITS`): un testo che non regge si
  legge come niente, e il luogo ha una sede in meno.

### Le caselle

`seatGround(sede, bozza, tavolozza, codici)` dice che cosa la sede di superficie è sulla griglia del luogo, e `layout()` lo scrive
(`LayoutOptions.seat`) prima del programma:

- **i terreni**: una fascia che si cammina scrive il terreno che dice il suo tipo (`net.tiles`, `Strip.tile`: un codice della tavolozza
  che sia suolo aperto, mai un pavimento) o quello del mondo (`Kernel.seatCodes`): carreggiata, sosta, binario e sentiero il codice dei
  sentieri; marciapiede e banchina il marciapiede della tavolozza se c'è (`sidewalkOf`); il ciglio tiene il suolo che trova se si
  cammina. Dove l'opera è un ponte, e dove una fascia che si cammina passa **sopra l'acqua della bozza** (un fiume che corre lungo il
  confine, dentro la fascia), il **terreno ponte** del mondo: la via passa sul fiume, non lo copre d'asfalto. L'acqua di un canale dove la
  bozza non ne ha. Mai sul vuoto;
- **ferme**: le caselle tenute sono ferme per il programma come il bordo (anche l'angolo che una curva taglia), nessun lotto le prende,
  le strade larghe (ADR-0271) non le allargano, niente vi si posa (`placementsOf`), nessuna rampa né scavo le muove (`networkOf`); un
  sentiero scavato le attraversa dove si camminano;
- **il varco**: su un lato che porta una sede è a metà lato, sulla sede, uguale per i due luoghi; sugli altri resta quello di sempre;
- un luogo **piazza** è lastricato per intero (tranne l'acqua e la roccia), un **parco** resta com'è: in tutti e due il programma
  dell'ambiente non gira.

### La quota e i ponti

- Ogni casella tenuta sta alla quota del profilo (`Chunk.pins`, casella → livello): **appuntata**, assoluta, la stessa nei due luoghi di un
  confine. `chunkLevels(…, pinned)` la mette prima dei lotti, sul bordo come dentro; la terra accanto piega verso di lei due livelli a
  casella come attorno a un lotto, e un lotto vicino si adatta. Col rilievo vero i dirupi restano: ciò che separa è un fianco (C12).
- **Un ponte è basso**: il terreno ponte alla quota del profilo, mai sotto il pelo dell'acqua che passa. Il suolo che le reti leggono ha
  già i fiumi dell'idrografia: prima di leggere un luogo il kernel fa i fogli da cui si posa (`hydroReady`). Un ponte comincia dove
  comincia l'acqua sotto la via: sopra un fiume che corre dentro la fascia di un luogo solo, la sua metà della via è di tavole e l'altra
  d'asfalto, alla stessa quota.
- **Viadotti, gallerie e ponti alti** si posano come opere ([Le opere](#le-opere)): la terra sotto un impalcato e sopra uno scavo non si
  appunta alla quota della sede. Mai una diga di terra né una trincea a cielo aperto dove il colle copre la galleria.
- Ai client sottili le quote arrivano col luogo (`ChunkView.pins`, `readPins`); i terreni con le altre caselle.

### Il suolo nelle pause, i luoghi di prima

- **Leggere il suolo costa** (sotto, [La sorgente del suolo](#la-sorgente-del-suolo-il-costo)). Il kernel tiene letto ciò che ha letto
  (`netGroundOf`) e legge avanti **nelle pause** (`pumpNets`): ogni `NET_EVERY` tick chiede al grafo il luogo voluto più vicino a un
  viandante (quelli entro `NET_AHEAD` luoghi da lui), con `NET_READS` letture nuove (il suolo di un
  luogo, le sue acque) e poi finché la pausa ha tempo (`NET_MS`, 25 ms: `netReading`, ADR-0440); la lettura che ne vuole di più si ferma
  (`NET_WAIT`) e riprende alla pausa dopo con ciò che ha già letto (il grafo tiene solo risultati interi). Un luogo in bozza aspetta le
  sue reti (`netsWarm`) come aspetta i fogli dell'idrografia; quello sotto i piedi di un viandante, e chi genera a mondo spento
  (`planAhead`), leggono subito.
- **I luoghi di prima** (`world/nets.json`, `prepareNets`): la prima volta che un kernel trova tipi di rete in un universo scrive
  l'elenco dei luoghi che aveva già un piano, col mondo della sua bibbia, e il **rilievo** del loro suolo libero (`land`, T733). Sui
  loro confini la rete entra con la scala e coi cantieri ([La terra vista e i cantieri](#la-terra-vista-e-i-cantieri)); un luogo di
  prima senza rilievo tiene i suoi confini interi (`NetSource.held`) come prima. In un universo nato coi suoi tipi l'elenco è vuoto.

## Le opere

Lo studio di T679 (§§ 6.2, 9.1, 9.4) e la riga C12 della catena (ADR-0400, `seatworks.ts`): dove il profilo di una sede non sta sulla terra,
la sede è un'opera del mondo. Il luogo la ricava dalla sua firma (`seatGround`, `SeatGround.works`, `Chunk.works`), mai salvata.

- **L'impalcato** (`deck`): le caselle di un viadotto e di un ponte alto, alla quota del profilo. Sotto, la terra o l'acqua del luogo com'è
  (appuntata alla quota del rilievo da `pinnedLevels`: non si piega verso la sede accanto), senza il codice della fascia, senza posti né
  varco. **Le pile** (`pillar`): sulla riga di fuori della sede, ogni `PILLAR_EVERY` (6) caselle del mondo lungo il confine, mai nell'acqua.
- **Lo scavo coperto** (`bore`): le caselle di una galleria, il pavimento alla quota del profilo, `BORE_CLEAR` (5) livelli alla volta. Il
  terreno sopra resta (appuntato alla quota del rilievo) e si cammina come prima. Si apre solo ai **portali**, dove incontra la sede a terra
  (la trincea).
- **Dove la terra non copre**: dove il rilievo di una casella non copre la volta di uno scavo con un livello di terra, o arriva alla soletta di
  un impalcato, la sede sta sulla terra alla quota del profilo (una trincea aperta sul fianco del colle, un terrapieno): il profilo legge il
  suolo sul confine, la fascia arriva più in là.
- **Dove sta un corpo** (`workFloor`): sul pavimento più vicino ai piedi fra il terreno, l'impalcato e lo scavo della casella, mai uno più
  di un gradino sopra di essi, un'opera prima del terreno a parità; sotto un impalcato che non lascia `BODY_LEVELS` sotto la soletta
  (`DECK_THICK`) chi ne raggiunge il piano sta sopra. `floorAt` (il terreno è `worksGround`), `free`, `bodyFree`, `freeReal`, `airFree` e
  il salto (`floorBelow`) chiedono `worksBox`: su un impalcato o in uno scavo il terreno sotto non conta; due pavimenti vicini oltre il
  gradino sono un dirupo; una pila e un impalcato troppo basso sono un muro sul terreno; **un impalcato o uno scavo si entra e si lascia solo
  lungo la sua sede**, da una casella della sede a terra entro un gradino: gli altri lati sono il parapetto e la parete. Il tick tiene
  l'altezza dei piedi su un impalcato e in uno scavo (`settleHeights`, `worksUnder`).
- **Ai client sottili** le opere vanno col luogo (`ChunkView.works`, `WorksView`: le caselle d'impalcato e di scavo con la quota, le pile,
  il terreno del piano), lette senza fidarsi (`readWorks`).
- **Come si vedono** (`drawWorks` nel terreno del luogo, `Kernel.worksAt`): il piano dell'impalcato nel terreno della sua fascia, la
  soletta, il parapetto (`PARAPET_LEVELS`) sui lati che non sono della sede, le pile fino al terreno; lo scavo col pavimento, le pareti dove
  incontra la terra, la volta, e ai portali l'architrave e i piedritti, il fronte di pietra sopra la volta e l'apertura sotto. **I fianchi**:
  un lato fra una casella della sede a terra e una che non lo è, più alto di un gradino, è un muro di sostegno di pietra (`MASONRY`): non
  sembra percorribile e non lo è (regola 10). Sotto un impalcato non cresce copertura. Chi sta in uno scavo ha il taglio del sotterraneo, e
  nel taglio lo scavo si apre come la buca di una cantina (`buildCut`); chi sta sotto un impalcato ha il taglio verso la camera
  (`deckCut`).
- **La quarta via della scala** (`WorldNets` con `over`, lo studio di T696 § 7.2): un confine che il mondo tiene (`NetSource.held`) si
  passa sotto (prima: una galleria, niente in superficie) o sopra (un viadotto, un ponte alto), mai sulla terra; solo un tipo a terra che
  costruisce viadotti o gallerie, e lo dice il profilo (`profileOf`: le caselle tenute legate sotto o sopra la terra mossa). **Resta
  spenta** anche con la terra vista (ADR-0403): uno scavo sotto un luogo già visto appunterebbe il terreno sopra (`pinnedLevels`) e
  muoverebbe i suoi lotti; vuole prima i lotti fissati alla quota che hanno.

## La terra vista e i cantieri

ADR-0403 (lo studio § 7; la risposta D1 A dell'autore: la scala coi cantieri, **senza demolire mai**). Un universo che riceve i suoi tipi
di rete dopo che i suoi luoghi sono stati visti non li riscrive: dove una sede trova posto sulla terra vista vi entra con un **cantiere**.

- **Il rilievo** (`Kernel.landSurvey`, `landOf`; `world/nets.json → land`, una casella un bit, scritto una volta con l'elenco dei luoghi
  di prima): è **libero** il suolo aperto che si cammina e ciò che vi cresce. **Tenuto**, come un muro: i muri, i pavimenti, le porte, la
  roccia, i lotti, la scatola di ogni struttura, i moli e i guadi, un dirupo, e **ciò che un viandante ha cambiato**: ogni modifica dopo
  il layout (`edits`, `digs`, l'acqua scorsa, la copertura fatta cosa: `touchedTiles`), una casa di un'impresa, una cosa spostata e
  posata (`moved`), un veicolo. Il piano non dice chi ha scritto una modifica: contano tutte. Un'acqua che si nuota è libera dove il
  suolo della casella non sta sotto il pelo (nei colli: lì un ponte basso resta al pelo che l'acqua aveva).
- **La stanza** (`NetSource.room`, `NetSource.corner`; `borderRoom`, `cornerRooms`): di un confine, le caselle libere di traverso sul
  lato più stretto, il minimo lungo le sue 18 (fino a 6); di un angolo, il quadrato libero di ognuno dei quattro luoghi attorno (fino a 8).
- **La scala** (nel grafo, `chosenOf`, `evaluate`, `probe`): per ogni tratta **posare** (la metà della sezione sta nella stanza di ogni
  confine, il quadrato dei nodi nei loro angoli); **stringere** (la sezione stretta del tipo, per tutta la tratta: `BorderSeat.narrowed`,
  `NetSpan.narrowed`); **girare** (i tracciati fino a `DETOUR_PLACES`, 3 luoghi, oltre il rettangolo dei due nodi: `NetSpan.detour`);
  altrimenti il **capolinea** (`held`: la linea finisce al nodo prima). Un confine della griglia è una tratta a sé: intero, stretto o
  niente. La sezione stretta è solo per la terra vista: un tracciato che non la tocca è intero o non c'è.
- **Sul suolo com'è** (`laid`): su un confine della terra vista la sede non muove terra e non ha quota sua; le sue caselle non si
  appuntano, e nei luoghi rivisti nemmeno i ponti (`worksSeat`): **nessun lotto si muove**. Dove la terra vista comincia o finisce lungo
  un tracciato c'è un punto fermo alla quota del suolo. Sulla terra vista non si divide una sede e non si scava un canale.
- **La revisione** (`ChunkPlan.works`, `PlanWorks`): i testi dei lati e degli angoli che i cantieri posano sul luogo (come `nets`), e di
  ogni cantiere (`SitePart`) i lati e gli angoli suoi, l'inizio e la fase raggiunta lì; `at`, quando le caselle sono cambiate l'ultima
  volta. **Il luogo non si ricompone**: il programma dell'ambiente gira senza la sede; le caselle del cantiere stanno sopra il layout e
  sotto ciò che è stato scritto dopo (`layoutOf`, `siteOf`), solo dove il rilievo le dà libere e niente vi è stato scritto da allora.
  Un ponte basso si posa solo se non muove nessun livello fuori dal cantiere (provato sul luogo da solo); se no l'acqua resta.
- **Il cantiere** (`worksUnit`, `startWorks`, `world/nets.json → works`): una tratta intera (`WorldNets.spanOn`) o un confine della
  griglia; i piani di tutti i luoghi visti che tocca prendono la revisione **insieme, in un commit** (regola 6). Lo decide il mondo,
  nelle pause (`pumpWorks`: un luogo visto alla volta, il più vicino a un viandante, leggendo il suolo come `pumpNets`), o chi posa un
  mondo senza nessuno (`decideWorks`); mai un client, mai col ritmo del mondo in pausa.
- **Le fasi** (`SITE_STAGES`, `stageAt`: un giorno del mondo l'una; `sitePlace`): **le transenne** (le caselle del cantiere che danno
  sul resto del luogo, tranne dove passava una via del luogo, davanti a una porta, nell'acqua e ogni `SITE_GAP`, 6, caselle del mondo:
  i varchi di due luoghi si corrispondono); **il fondo** (ciò che cresce diventa terra nuda); **la sede** (i terreni delle fasce, i ponti
  bassi); **l'arredo** (le transenne se ne vanno, i posti si arredano come in un luogo nato con la via, `furnishSite`). Le transenne sono
  un muro a terra (`Chunk.site`, nei solidi del kernel), disegnate dal terreno (`drawWorks`), ai client con `ChunkView.site`; se
  staccassero qualcosa dalla rete del luogo non si posano (`fenceSite`, regola 10). Un luogo lasciato torna alla fase del suo giorno
  (`catchUpWorks`).
- **In molti** (`advanceWorks`, `wandererOnSite`): la fase di un luogo aspetta finché un viandante sta sulla sua fascia.
- **Le cose sulla fascia** (`clearSite`, `offSite`): le cose solide del piano vanno sulla casella della rete più vicina fuori dalla
  fascia; mai ciò che un viandante ha spostato.
- **Il rientro sicuro** ([`partita-viandanti.md`](partita-viandanti.md)): chi era stato salvato su una fascia prima della revisione
  rientra sulla rete del luogo, fuori dai cantieri.
- **Accanto alla terra vista**: un luogo nuovo firma ciò che la scala posa sul confine che divide con un luogo di prima (o ciò che il
  cantiere di quello ha già scritto: `signNets`), e la via continua oltre il bordo.

## Il sottosuolo lungo i confini

ADR-0404 (lo studio di T679 §§ 3.2, 5.5, 7.4, 7.5; la riga C13 della catena): le fogne e la metropolitana fuori dai complessi, sotto le
sedi. **Le gallerie sono scavi coperti del kernel** (come quelli delle opere), ricavati dalla firma del piano: mai una forma che può
mancare, mai qualcosa deciso a mondo acceso.

- **Nel grafo** (`worldnet.ts`): una rete `under` o `deep` con `offset` ≤ −`BURIED_COVER` (6: la volta di cinque livelli e uno di
  terra) è una **galleria** (`gallery`, l'undicesimo valore di `WORKS`); più vicina al suolo resta `buried`, un tubo che non si scava.
  Misura la sua profondità **da ciò che ha sopra** (`surfaceOn`, `surfaceAt`): la sede di superficie del confine (una fogna corre a una
  quota sotto la via, casella per casella), il pavimento di una galleria di un tipo a terra, il letto di un'acqua (`NetSource.bed`),
  altrimenti il suolo; e il suo profilo non si avvicina mai a ciò che ha sopra più della sua copertura (`cap`). Una rete `deep` passa
  anche sotto le gallerie dello strato `under` (`galleryOn`), lungo il suo confine e sotto quelle dei confini che incrocia fin dove
  arriva il quadrato dei suoi nodi (`crossingGallery`); con le banchine conta il loro rialzo (`PLATFORM_RISE`). I tipi a terra non
  leggono mai uno sotto il suolo, quelli `under` mai uno `deep`. **Niente si scava sotto la terra già vista.** Un tipo sotto il suolo dal
  **tracciato cercato** (`line`, `wards`) **misura da solo** (`TypeState.alone`): dal suolo, dai letti e dai tipi di un distretto (le
  vie), mai da una strada maestra o da una ferrovia, le cui tratte andrebbero tracciate attorno a ogni confine di ogni tracciato che
  prova (il doppio del suolo letto per comporre un luogo); dove una loro trincea profonda o un loro tunnel scava sopra una galleria, sul
  luogo **la galleria cede** (`placeUnder`).
- **Su un luogo** (`netunder.ts`, `Kernel.underOf`, `Chunk.under`; solo per un piano col segno `nets.v` ≥ `UNDER_MARK`, 2): due
  strati di scavi per casella, **sopra** (`upper`: le fogne, le scale, i passaggi, gli allacci) e **sotto** (`lower`: i binari e le
  banchine), ognuno col suo pavimento e che cosa è (`UNDER_KINDS`: `gallery`, `track`, `platform`, `stair`, `link`, `spur`). Si
  scava ogni casella di una galleria la cui fascia si cammina; mai sotto il lotto di un blocco né sotto il vuoto. Il terreno sopra resta
  (`pinnedLevels`: alla quota del rilievo, mai sotto la copertura), nessun edificio vi sorge (`LayoutOptions.kept`), nessuno scava nella
  volta (`Kernel.dig`).
- **La stazione**: la sede di una linea accanto al nodo di una contrada, dove la sezione ha le banchine (un livello sopra i binari).
  La **bocca** sta in due dei quattro luoghi attorno al nodo (una diagonale, dal seme): due **pozzi** a cielo aperto (`pits`: il terreno
  stesso posato un gradino e due sotto la strada, sulla fila del marciapiede verso la carreggiata, mai in carreggiata né su un ponte),
  poi la scala sotto il marciapiede, un gradino a casella, fino alla banchina (i gradini bassi prendono il posto della banchina sotto di
  loro). Nei pozzi e sulle caselle davanti non cresce copertura (`coverBare`, T736). Dove una fogna corre sopra la linea un
  **passaggio** (`link`) la unisce alla scala alla sua quota. Dove due linee si
  incrociano i binari si incrociano nel quadrato e le banchine stanno negli angoli: lo scambio. Davanti a una bocca non si posa niente,
  e sui suoi gradini non resta il bosco della bozza (ADR-0440: il codice della via al posto di un terreno pieno).
- **I tombini** (`spot: 'manhole'`, `sewer.manhole` ogni 9 caselle fra le regole del kernel): sopra una galleria dello strato di sopra,
  al passo della regola sulla coordinata del mondo, sulla fila del luogo che dà il nome al confine, mai in un nodo né su un ponte. Si
  scendono e si salgono come quelli dei complessi (`Kernel.manholesAround`, `climbOffer`); `world.net_spots` li dice.
- **Dove sta un corpo**: `workFloor` con gli scavi del luogo (il pavimento più vicino ai piedi, mai uno più di un gradino sopra);
  `worksBox`: due pavimenti vicini oltre il gradino sono una parete, uno scavo incontra il terreno solo in un pozzo; il salto atterra
  sul pavimento da cui parte (`floorBelow`); il tick tiene l'altezza dei piedi (`worksUnder`).
- **L'allaccio dei complessi** (`borderPiece`, `BlockMark.under`, `Kernel.laySpurs`, `spurOf`): in un piano che scava il pezzo di un
  complesso ha le cuciture della fogna sui lati accanto a cui corre una galleria, **ognuna alimentata** (la linea è sempre raggiunta, dai
  tombini e dalle scale delle stazioni), e niente metropolitana. Quando la forma è pronta il kernel posa le caselle fra il lotto e la
  galleria alla quota del pavimento della cucitura (mai salvate; oltre un gradino niente allaccio, detto una volta). Il passo fra i voxel
  della forma e gli scavi: `floorBeside` (il pavimento dello scavo accanto a una colonna della forma) e `dugForm` in `worksBox`. Sopra
  la cucitura resta la soletta del vicolo (`openRing`). `knitUnderground` (i passanti di ADR-0321) non tocca questi complessi.
- **Ai client sottili**: `ChunkView.under` (`UnderView`), letto senza fidarsi (`readUnder`). Di un altro viandante il server dice anche
  l'altezza dei piedi quando non sta sul suolo della sua casella (`OtherView.z`, a sedicesimi; `readFeet` entro `FEET_LIMIT`): lo specchio
  lo tiene sul pavimento più vicino (in galleria, in cantina, a un piano, su un impalcato) e lo riporta sul suolo quando non la dice più.
- **Come si vedono** (`drawUnder`): il camminamento e la cunetta, il letto del binario (le rotaie le posa `drawTrack` lungo i pezzi, anche sugli
  archi e di luogo in luogo, T828; una sezione coi binari non a cavallo del confine ha la rotaia casella per casella), la banchina con la riga verso il binario,
  le pedate, le pareti, la volta, il parapetto dei pozzi, l'architrave, il coperchio e i pioli di un tombino; il taglio di chi sta sotto
  il suolo apre lo scavo in cui sta (`Kernel.boreAt`).
- **I treni**: le corse della metropolitana sono in [Sotto il suolo](#sotto-il-suolo) (T851).
- **I tipi del seme** (`world.nets`): `neapolis` le fogne e la metropolitana, lo steampunk le fogne e la sotterranea
  (`under`/`grid`/`sewer`/−7 e `deep`/`line`/`subway` con `station`/−14); la Genesi chiede fino a sei tipi.

## Le reti aeree

Il livello `above` (T740, [ADR-0405](../adr/0405-le-reti-aeree-campate-sostegni-sul-ciglio-e-la-prova-della-primitiva.md)): ciò che corre
sopra le teste sui suoi sostegni (un elettrodotto, i tubi di una fabbrica, i tubi che portano le persone).

- **La campata** (`PlaceWorks.span`): ogni casella della sede `above` alla quota del suo profilo; il grafo la tiene almeno
  `AERIAL_CLEAR` (4) livelli sopra il suolo, e un tronco più basso non si costruisce. Nessuno ci sta sopra, niente a terra ferma chi passa
  sotto (regola 10; dove il suolo salisse sotto la testa è un muro: `spanTooLow`). Le sue caselle sono tenute e chiuse: nessun lotto
  sotto; nei luoghi nuovi ciò che vi cresce diventa suolo di base.
- **Il sostegno** (`PlaceWorks.mast`, `aerialWorks`): lungo il confine ogni `supports.every` caselle del mondo (`PILLAR_EVERY` se il tipo
  non lo dice), **sui due lati** (un traliccio a due gambe), sul **ciglio**: la prima casella dal confine che la sede a terra lascia (niente,
  o una fascia che si arreda), mai la carreggiata, un binario, un nodo, il vuoto, l'acqua, un varco. Un muro a terra, fuori dalla rete del
  luogo; il disegno lo fa palo col braccio verso la campata (`drawWorks`, il ferro `IRON` o il terreno della fascia).
- **Sul filo**: `ChunkView.works` porta `s` (le campate) e `m` (i sostegni), letti senza fidarsi (`readWorks`).
- **Sulla terra vista** (`siteSeat`, `siteAerial`): la scala decide anche le sedi `above`, ma il cantiere chiede solo i sostegni: niente
  transenne né fondo sotto le campate; un sostegno sta dove il rilievo ha trovato la terra libera e sale al **fondo** (fase 2), le campate
  alla **sede** (fase 3). Un sostegno che non trova la sua casella non c'è.
- **I posti ai piedi** (`pole`, `poleSpots`): la regola del tipo `{ spot: 'pole', name, every }`; la casella accanto al sostegno lungo il
  confine, solo dal lato del luogo che dà il nome al confine (ovest o nord: una cosa per traliccio), sul ciglio o sul suolo aperto fuori
  dai lotti, mai davanti a una porta; vi sta il modulo fatto per quel posto (`Manifest.spot`).
- **Viaggiare dentro**: `world.net_near` e `world.net_route` su una rete che non sta a terra leggono le sue caselle al suo livello;
  `world.net_ride` porta il corpo alla quota della via e lo posa a terra quando finisce ([Le primitive per Lua](#le-primitive-per-lua)).
- **I tipi del seme**: l'elettrodotto di `neapolis` (`net.power`: `line` ogni tre file, sedici livelli, un traliccio ogni nove caselle) e
  i tubi d'oricalco di `steampunk` (`net.pipes`: `grid`, dodici livelli, un sostegno ogni sei), entrambi di rango 7, dopo le fogne e la metropolitana.
- **La prova della primitiva**: i tubi pneumatici di `sidera` sono un modulo dell'universo
  ([`lab/banco/reti-aeree/tubi/`](../../lab/banco/reti-aeree/tubi/)): il tipo `net.tubi` e la bocca `tubi.bocca` col suo Lua (`net_near`,
  `net_route`, `net_ride`); nessun file del kernel li nomina (`tests/reti-aeree.test.ts`).

## I binari e il veicolo su rotaia

ADR-0410 (lo studio di T679 § 8; la riga C15 della catena; **la decisione dell'autore del 15/12: nessuna curva a gomito**): il binario è un
**percorso a una dimensione** e il mezzo `rail` vi scorre. Il veicolo in sé (ponte, timone, menu, in molti) è in [`veicoli.md`](veicoli.md).

- **Il percorso** (`track.ts`, puro): una sede col binario **a cavallo del confine** (`centredTrack`: `railway`, `tramway`, `station`,
  `subway`) ha il binario sulla linea del confine. Un **pezzo** (`TrackPiece`) è un rettilineo lungo un confine o un **arco** (un quarto
  di cerchio del raggio della rete, sei caselle almeno, tangente ai due confini che unisce); sta fra due **vertici**: un punto di un
  rettilineo (l'angolo di quattro luoghi, o dove un arco è tangente a un confine) con la direzione del binario, e **due lati**: chi arriva
  da un pezzo su un lato prosegue su uno dell'altro. Tutto di un vertice si legge dalla geometria dei pezzi (`straightPiece`,
  `arcPiece`): la tangente è continua per costruzione. La quota è quella della sede, casella per casella (`NO_LEVEL` dove la sede sta sul
  suolo com'è).
- **I pezzi di un luogo** (`placeTrack`, `Kernel.trackOf`, `Chunk.track`): dalla firma del suo piano, come la sede. I rettilinei dei
  suoi quattro lati fra i nodi ai loro capi; a ogni angolo i tratti dei bracci dentro il nodo (dal punto di tangenza dell'arco più largo
  all'angolo, dove il binario prosegue oltre) e gli archi delle curve. Due luoghi di un confine, quattro di un angolo, ricavano gli stessi
  pezzi: l'indice (`TrackIndex`, `Kernel.rails`) ne tiene uno. Di un luogo di prima delle reti, a cantieri finiti.
- **Le curve dei nodi a tre e quattro bracci** (`WorldNets.node`, `hasRails`): dove tre o quattro confini di una rete di binari **a
  terra** si incontrano, ogni coppia ad angolo retto ha il suo arco, come già due confini soli: da ogni braccio si va dritto, a sinistra o
  a destra. Sulla terra vista solo dove l'angolo lascia il raggio. Sotto il suolo no.
- **Lo scambio** (`TrackSwitch`): un vertice con più pezzi su un lato (un arco lascia un binario che prosegue). Il suo **stato** è il
  ramo a cui è girato (il rettilineo per primo); chi arriva dall'altro lato lo prende, chi arriva da un ramo passa comunque. Gli scambi
  girati stanno in `world/state.json → switches` (`readSwitches`, al più `TRACK_LIMITS.switches`).
- **Il moto** (`Kernel.driveRail`): dove sta sul binario (`railOn`: un pezzo e quanto lungo esso; ritrovato da dove sta,
  `TrackIndex.locate`), l'abbrivio di ogni veicolo, il passo attraverso i vertici (`TrackIndex.move`), la prua lungo la tangente. Nessuna
  casella lo porta (`carries`): lo porta il binario, su un ponte, un impalcato, in uno scavo coperto. Lo fermano la fine del binario, ciò
  che è solido, un altro scafo; fuori dai binari non si muove.
- **I tasti e gli scambi** (`railOrders`, `pickBranch`): lungo il binario la direzione dei tasti è avanti o indietro; di traverso, la via
  che il binario prende entro `RAIL_LOOK` caselle (`TrackIndex.leads`), o quella che il veicolo ha già. A uno scambio la rotta di chi
  guida sceglie il ramo **e lo scambio gira**; senza una rotta che decida vale lo stato. Per Lua `steer` di `world.vehicle_set` sceglie
  il ramo (sopra zero a sinistra della marcia, sotto a destra). **A mano**: «Gira lo scambio …» nel menu della casella (`_switch`,
  `Kernel.throwSwitchAt`), da accanto (`SWITCH_HAND`), mai sotto un veicolo (`SWITCH_BUSY`).
- **L'altezza** (`railHeight`, `VehicleMove.lift`): il veicolo sta al livello più alto del binario sotto la sua lunghezza, e chi sta sul
  pianale sale e scende con lui; su un impalcato e in uno scavo alla quota del binario, e ciò che sta sull'altro piano non lo ferma
  (`railApart`).
- **In molti**: `ChunkView.track` (`TrackView`, `readTrack`: i pezzi in caselle dal primo del luogo, gli scambi girati); lo specchio
  porta avanti il veicolo lungo il binario (`Kernel.railFollow`) e a uno scambio prende il ramo su cui il server lo aveva già all'ultima
  parola, mai uno scelto da sé; lo scambio a mano è una `tile` al ritmo delle porte; una correzione su un pianale mette i piedi sul
  pianale (`standOnDeck`).
- **Come si vede** (`drawTrack`, `Kernel.trackIn`): traversine e rotaie lungo ogni pezzo; a uno scambio le rotaie dei rami a cui non è
  girato sono aperte sulla prima casella, e accanto il segnale con la tavola nella direzione in cui porta.
- **La pendenza** (`railHeights`, `railPoint`, puri, in `terrainmesh.ts`; `trackDraw` in `terrain.ts`; T828): dove un tratto sta un livello più su
  le rotaie e le traversine vi salgono inclinate in `RAIL_RAMP` (due) caselle, **tutte prima della casella alta**: mai sotto il suolo su cui posano. La
  quota fra due mezze caselle è una sola, e così quella di un vertice, qualunque pezzo e luogo vi arrivi: rettilinei, archi e vie del campo si toccano. Sotto
  la rampa un letto del colore del suolo. Dove la linea è piana il disegno è quello di prima, al bit. Le quote del kernel non cambiano: il veicolo
  sta sempre al livello più alto sotto la sua lunghezza (`railHeight`), e chi cammina sul suolo della casella. Un luogo legge anche i binari degli otto
  attorno entro tre caselle (`TrackDraw.beyond`, mai disegnati), quindi la sua firma guarda anche i quattro agli angoli.
- **In galleria** (T828): i pezzi degli strati `under` e `deep` posano sul pavimento del loro scavo, dove c'è. Nel taglio di chi ci sta, dove una galleria
  prosegue oltre il disco la terra sopra finisce alla volta (`buildCut`): si vede la bocca in cui le rotaie continuano. Fra due volte a
  quote diverse la più alta prosegue sopra l'altra: una faccia fra le due sarebbe una striscia attraverso le rotaie. Nello scavo coperto di una
  sede **a terra** (il tunnel di una ferrovia) le rotaie posano sul pavimento dell'opera, alla quota che il binario ha lì, senza l'orlo giallo
  (`offGround`, T851).
- **Che cosa non c'è ancora**: i binari doppi. Dove una stazione sta in un tunnel e la banchina accanto è a terra, un livello più su, nel taglio fra le due manca
  una faccia.

## I treni e le corse di linea

ADR-0411 (lo studio di T679 § 8; la riga C16 della catena; D6 A: a orario, guidabili da fermi o propri, **una corsa di linea non si ruba**).

- **La coda** (`carrier.trail`, `TrackIndex.tail`, `Kernel.trainOf`): una carrozza sta tante caselle **lungo il binario** dietro quella che
  segue (davanti, se negativo), sulle rotaie sotto di lei; `yaw` dice solo se guarda dall'altra parte. Chi guida la prima le muove tutte in un
  passo (`driveRail`): se per una il binario finisce o lo scafo non ci sta, si fermano tutte. A uno scambio ogni carrozza prende **il ramo su
  cui sta già** (`branchTo`), qualunque cosa ne sia stato dello scambio dopo; la prima del treno a incontrarlo (a marcia indietro l'ultima
  carrozza) lo sceglie con la rotta.
- **Agganciare** (`couplingOf`, `couple`): «Aggancia la carrozza» fra due veicoli su rotaia fermi, sullo stesso binario, i capi a non più di
  `COUPLE_REACH` oltre il varco di un treno (`COUPLING`, mezza casella: sulla curva più stretta gli spigoli interni non si toccano); chi non
  segue nessuno segue l'altro, mai uno ai cui comandi c'è qualcun altro. «Sgancia la carrozza» solo da ferma. Al più `MAX_CHAIN` (8) dietro la
  prima. Il salvataggio tiene il treno (`vehicles[].trail`). Per Lua `world.carry(id, by, { trail = true | caselle })`.
- **Il servizio** (`net.service`, `lineService`, `Kernel.servedLines`): i moduli delle carrozze (quello che manca lo tira il seme fra i mezzi su
  rotaia della libreria lunghi almeno `LINE_CAR`, due caselle, prima quelli che nessun'altra linea dice suoi; se non ce n'è, **i binari restano
  vuoti** finché la libreria non lo ha: [Ciò che corre su una linea](#ciò-che-corre-su-una-linea)), quante, ogni quanto. La lunghezza di una carrozza è quella del suo modello
  (`Forms.modelTiles`), che la forma sia pronta o no.
- **Le percorrenze** (`stretchOf`): le tratte di una linea a gruppi di `spansServed` (quante un treno ne fa, andata e ritorno, in `every`
  secondi, al più sei), da un punto tirato dal seme; di un gruppo, quelle servite di fila. Ogni percorrenza ha **un treno suo che fa la
  spola**: il binario è uno solo. `spanServed`: di due tratte che dividono un confine ne serve una (le righe prima delle colonne). Due treni
  si trovano solo dove due linee si incrociano, e lì uno aspetta l'altro.
- **La via e le fermate** (`lineWay`, `TrackPath`): i pezzi del binario lungo le tratte, coi loro archi; il mezzo del treno si ferma accanto a ogni
  nodo di contrada, sulle banchine, fuori dall'incrocio e dagli archi (dopo il nodo, al capolinea prima); due fermate a meno di
  `SERVICE_LIMITS.leg` caselle sono una.
- **L'orario** (`timetable`, `runAt`): da ferma a ferma accelera, corre e frena come il suo mezzo; `stop` secondi a ogni fermata; al capolinea
  torna indietro, e se il giro è più corto di `every` vi passa il resto. Dov'è a un'ora è una funzione dell'ora: uguale chiunque guardi e
  dopo ogni riapertura.
- **Nel mondo** (`runsTick`, `pumpLines`, `bringCar`): la via si legge dal grafo nelle pause, dopo ciò che i luoghi stessi aspettano; una
  carrozza c'è finché il luogo sotto di lei è nel mondo, entra dov'è attesa ed esce con lui; chi è a bordo la tiene, e il treno aspetta il
  luogo dopo. Non sono di un luogo, non si salvano, al più `MAX_RUN_CARS` (48). Gli scambi sulla sua via girano per lei (`setPoints`).
- **Il ritardo** (`LineRun.clock`, `pace`): ciò che sta sul binario la fa frenare (`clearAt`: guarda quanto le serve per fermarsi) e la ferma;
  il viandante che vi sta in mezzo è spinto da parte. Poi recupera (`RUN_HASTE`), e dopo `RUN_PATIENCE` (20 s) torna indietro. Un salto dell'ora la
  rimette al suo posto.
- **Salire, scendere, i cancelletti** (`vehicle.run`: `open`, `shut`; `setRunDoors`): da ferma. Un modello con le azioni `open` e `close` li
  apre e li chiude davvero (`form.done`), e il varco chiuso ferma chi cammina; un pianale senza cancelletti resta aperto.
- **Non si ruba**: `takeHelm`, `setAnchor`, `askVehicle`, `damageVehicle`, `carry` la rifiutano; il menu dice perché.
- **In molti**: `carrier.trail` e `vehicle.run` sul filo; lo specchio mette le carrozze agganciate dietro la prima come la ha lui
  (`trailHere`); quelle di una corsa vanno avanti ognuna sulle sue rotaie (`railFollow`), e a un deviatoio prendono il ramo su cui il server lo ha
  girato, senza aspettare di sentirlo (ADR-0416; un veicolo guidato aspetta: il ramo lo sceglie il timoniere passando).
- **Che cosa non c'è ancora**: i treni in deposito, le persone del mondo a bordo, il gancio disegnato.

### Sotto il suolo

ADR-0464 (T851): la stessa corsa, una spola con lo stesso orario, nelle gallerie degli strati `under` e `deep`.

- **Chi può averla** (`mayServe`, `inGallery`, `netErrors`): una linea scavata che dice le banchine delle sue stazioni. `lineWay` cerca i pezzi della rete al suo
  strato (`TrackIndex.through(mids, layer)`); dove due linee si incrociano ognuna va dritto, e chi arriva dopo aspetta.
- **Lo strato è del veicolo** (`vehicle.layer`, `Kernel.railLayer`; sul filo `VehicleView.layer`): lo scrive solo il kernel in `bringCar`. Da lì la quota (`railHeight`, `pos.z`) e
  il binario su cui lo specchio di un client lo porta avanti (`railFollow`, `trailHere`).
- **Due piani che non si toccano** (`SolidForm.apart`, `apartForms`, `solidsAt`): una carrozza a più di `RAIL_APART` dal suolo della sua casella (in galleria, su un impalcato) sta in
  un indice suo. Chi chiede il pian terreno (dove si posa una cosa, la gente, il traffico, l'arredo) non la incontra; chi dice una quota sì. Così `onItsStorey` per
  salire (menu, `E`, l'azione di un client), `pushAside` e `overDeck` nelle due direzioni: un tram in strada non sposta chi aspetta sotto.
- **La volta** (`underVault`, `outOfSight`): le carrozze scolpite per la terra sono alte fino a due caselle e la volta è a una e un quarto. Ciò che la passa sta nella terra: non
  tocca nessuno, e il treno si disegna solo per chi sta sotto la stessa volta. Nel taglio di chi ci sta, chi è a bordo si vede intero.
- **Mai per la terra** (`dugAlong`): dove a terra una trincea o un tunnel ha preso il posto della galleria (`placeUnder`) la corsa si ferma prima, tarda e torna indietro. Con qualcuno a
  bordo aspetta tutto il treno.
- **A bordo e fuori**: `carryAboard` non guarda le pareti della galleria (in una curva il fianco si affaccia sulla terra), solo ciò che sta sulla carrozza. «Scendi» preferisce la
  banchina ai binari (`onRailsAt`).
- **L'orario** (`underBoards`, `platformBoard`, il posto `metro.board`, il modulo del seme `object.platform-board`): un leggio per banchina, a `along` caselle dal nodo o dove c'è posto,
  sulla fila lontana dai binari, mai allo sbocco di una scala; dice i due versi della sua linea. L'insegna di una bocca li dice in strada. Il componente `timetable` ha
  `net`: ognuno le corse sue, il tabellone di una fermata a terra solo quelle a terra. Ricavato come tutto l'arredo di strada. Il nome della linea viene dalla riserva dei
  nomi, come sull'insegna di una bocca; finita quella dice il nome della rete.
- **Il servizio** è nelle premesse del seme (`world.nets`: ogni 180 secondi, tre carrozze, e che cosa vi corre). **Un universo già nato** (`newServices`, in `upgradeFromSeed`): il suo tipo
  con la stessa rotta allo stesso livello, senza servizio, lo prende insieme alle premesse nuove, una volta; nessun luogo cambia.
- **Che cosa non c'è ancora**: le persone in galleria e a bordo; la quota di chi ricarica la pagina da sotto il suolo (torna in strada); l'insegna di una bocca in un luogo
  senza sede a terra; l'intestazione del menu, che sotto il suolo dice il terreno della strada sopra.

## Ciò che corre su una linea

ADR-0420 (T770): una linea servita senza un mezzo suo è una **mancanza della libreria**, e la chiede chi scrive la libreria.

- **La mancanza** (`lineCarsLacking`, puro, `rides.ts`; `Kernel.lineCarsLacking`): per ogni tipo di rete con un servizio, la prima carrozza se
  `service.vehicle` non dice un mezzo che c'è e la libreria non ne ha uno che nessun'altra linea dice suo; poi quella che la segue
  (`service.coach`), se il treno ne ha più di una e la prima è del Concilio. Le chiavi: `net.<nome>` e `net.<nome>:coach`.
- **Chi la chiede**: la Genesi, scritte le reti, oltre ai mezzi del suo tempo; in un mondo già nato il genere `rides` del direttore della
  libreria (`LibraryState.linesLacking`, prima dei mezzi dell'ambientazione; `growRides` → `growLineCar`), entro `ai.maxForges`; il generatore
  con `--rigenera libreria --generi rides`. Il modello subito (`sculptNow`), alla Genesi dopo il mondo; intanto veste la generica del seme.
- **La richiesta** (`lineRequest`, `ForgeLine` in `forge.ts`) è fatta del tipo di rete: il nome, `ride`, quante carrozze e ogni quanto, se i
  binari stanno in strada; alla seconda si dice la prima. Il kernel non ha una parola per ciò che corre su rotaia. Della risposta tiene il nome,
  le parole, la fisica e il codice: classe, taglia, niente azioni né comparsa sono suoi (`lineConcept`, `lineManifest`).
- **Il tipo di rete lo nomina** (`nameLineCar`): `service.vehicle` o `coach`, nello stesso commit del modulo.
- **Com'è fatta** (la classe `railcar`, `RAILCAR_ROOM`, `railcarFits` in `src/mj/classes.ts`; `railcar.ts`): 1,5 × 3,5 × 2 caselle, la più lunga i cui
  spigoli restano nel binario sulla curva di raggio sei, **alta 1,25 per una linea sotto il suolo** (`low`, `SculptRequest.low`, `Kernel.runsUnder`, T851); i controlli in [`veicoli.md`](veicoli.md).
- **Dalla banchina al pianale** (`Kernel.sillOf`, `SILL`): il vuoto fra i due, un quarto di casella, si scavalca: il pianale di una carrozza ferma
  arriva lì, per chi ha i piedi entro un gradino. A una fermata il binario può cambiare livello: una carrozza a cavallo sta al più alto
  (`railHeight`), un quinto sopra la banchina del lato basso, e vi si sale lo stesso; dai binari di quel lato il fianco ferma (`underHull`).

## Ciò che sta lungo le strade

[ADR-0456](../adr/0456-l-arredo-di-strada-di-ogni-mondo-e-i-cartelli.md) (T835), `streetthings.ts` e `signposts.ts` (puri), `Kernel.placeStreet`: le cose che l'elenco dell'universo
mette in strada ([`strutture-modulari.md`](strutture-modulari.md), gli arredi all'aperto), i nomi, i pali, i segnali, l'insegna di una bocca.

- **Ricavato, mai scritto** (`Chunk.street`): ogni volta che un luogo si posa, dalla sua sede firmata, dal seme e dall'elenco di adesso. Un elenco che arriva dopo, o i nomi delle vie, arredano anche la terra
  vista (`refurnishStreets`, un luogo a tick). L'origine è `<luogo>#t<casella>`: ciò che è rotto non torna. Il piano (`ChunkPlan.spots`) tiene ciò che consuma qualcosa: i mezzi, i moduli, la pensilina, il
  tabellone; i cartelli e i lampioni che un piano di prima aveva scritto non si leggono più.
- **Quanto è lunga** (`kerbRow`, `kerbPoint`): una cosa prende sul cordolo tante caselle quante è larga, tutte di quel cordolo e libere, o se ne tira un'altra; di spalle alla carreggiata, una tavola larga e alta la
  guarda. Ciò che ferma un corpo è misurato sulla forma pronta (`footBox`) e profondo al più `KERB_DEPTH` (0,93 caselle): così `SPOT_FREE` resta. Se il suo modello è più profondo resta ciò che ne tiene il
  posto; allo Scultore si dice (`SculptRequest.kerb`), e un programma più profondo torna indietro. Un fronte lastricato per intero non è uno sbocco (`platformDoors`), un vicolo sì.
- **Ciò che manca ha un generico** (`streetStandIn`): dalla classe e dalla misura, mai dal nome; otto programmi del seme scritti da `tools/generici/strada.ts`. Il modello lo chiede il `ModelDirector`, una volta,
  di ciò che sta lungo le strade che un viandante raggiunge (`streetThings`).
- **Gli angoli** (`cornerWork`): dove si incontrano tre strade o più un angolo ha il **palo**, i due accanto a lui, uno di fronte all'altro, il **segnale** (solo se l'elenco ne ha uno; il suo peso dice quanti incroci,
  5 tutti; solo dove le ruote si incrociano), l'ultimo i nomi delle vie. Anche sul ciglio di due strade maestre. A una curva solo i nomi.
- **Il palo** (`object.signpost`, `postSays`): le vie dell'incrocio, poi per ognuna di ciò che il mondo ha di notevole la freccia, il nome, i passi (`signLines`): la bocca e le fermate più vicine, una per rete (180
  caselle), gli impianti (900: ce n'è uno), un ipogeo, le regioni in direzioni diverse, i luoghi con un nome loro; al più sette. Le sue tavole sono le azioni `north`, `east`, `south`, `west` del suo programma,
  mostrate verso le strade che ci vanno (`boardFor`). Dove non c'è niente da dire resta il cartello coi nomi, o niente. Sta anche dove una strada finisce (`roadEnds`), alla partenza, e in un luogo su quattro
  accanto ai suoi sentieri (`waysideTile`: mai dove chiude il passo). Si rilegge quando il mondo sa qualcosa di nuovo e un viandante è vicino.
- **Quanto è lontano**: in linea d'aria più un ventesimo (`ON_FOOT`), una casella un passo; misurato nei tre mondi di T743 (`lab/banco/strada/cammino.ts`): camminato/linea d'aria 0,83 · 1,00 · 1,19 al decimo, a
  metà e al nono decimo.
- **Le fermate** (`noteStops`, `pumpStops`): di ogni luogo posato dalla sua firma, e delle nove contrade attorno a chi cammina lette nelle pause, una ogni sei tick, dopo le reti che un luogo aspetta: circa un minuto.
- **Il segnale** (`object.signal`, `sys.signals` del seme): sedici secondi del mondo una strada, tre di avviso, poi l'altra; due incroci vicini si alternano. Funzione dell'ora: uguale per tutti, a una riapertura.
  Fra un cambio e l'altro non gira niente: il modulo si fa richiamare (`world.after`, ADR-0465).
  Chi guida legge `ecs.get(id, "signal")` (`x`, `y`, `expires`, l'ora in cui cambia) sul palo che `world.net_spots(x, y, 9, "road.signal")` trova.
- **L'insegna di una bocca** (`object.mouth-sign`, `mouthSigns`): alta cinque caselle, in fondo al vano della scala, col nome della rete e della linea.
- **Chi abita lì sa la strada** (`waysFrom`): una riga (`waysFromHere`) fra i fatti di `npc.reply`: le fermate, gli impianti, gli ipogei, la direzione e i passi.

## Chi va da sé per le strade

[ADR-0461](../adr/0461-chi-va-da-se-per-le-strade.md) (T839): il **traffico** e la **linea** delle strade maestre. Un modulo dice dove, il kernel guida.

- **Le strade come le trovano le ruote** (`roads.ts`, puro, `placeRoads`): dalla firma del luogo, i tratti fra due angoli del reticolo, le curve delle reti con un raggio, i pezzi delle vie del campo; di ognuno la carreggiata (`carriageway`). Due capi
  con la stessa chiave si toccano; un viadotto, una galleria non sono strada da terra e non si contano; dove le **banchine** di una stazione attraversano, ogni strada finisce prima, con un capo suo (`<nodo>:<lato>`).
- **La traiettoria** (`wheelway.ts`, puro): la corsia (`besideLine`), gli angoli tondi (`roundLine`, più raggi), lo scarto di lato (`aside`: al meglio prima, il muso girato come sarà, a metà dove comincia a scostarsi e dove smette, mai oltre 2,8 caselle; restare fuori dalla corsia costa per quanto dura, e così fuori dalla carreggiata e nella via di chi viene),
  lo sterzo (`steered`, l'asse dietro), la prova posa per posa (`clearing`: il bordo dello scafo, e ciò che gli resterebbe sotto), la velocità di ogni passo. `courseAbout` torna indietro il più vicino possibile al fondo. È un generatore: si fa a fette, quattro a tick.
- **Chi va** (`wheelrides.ts`, `WheelRides`, dietro `RoadWorld`): dieci volte al secondo guarda avanti quanto gli serve a fermarsi; chi è a piedi dove sarà, chi guida a mano, gli altri, i treni sui binari davanti (non ci si ferma sopra). Sta fermo cinque secondi dietro
  qualcosa, poi gli gira attorno (`goingRound`: a chi è a piedi con un passo in più, a uno scafo per come è grande la sua scatola; se da lì non ci si gira, da tre o sei caselle più indietro), se c'è modo; se no il modulo lo sente (`net:held`). Un passo che lo porterebbe addosso a qualcuno non si fa.
- **Due che si incrociano** (`passing`): le due vie passo per passo, dove si toccherebbero e dove nessuno dei due potrebbe più andare avanti; un passo si fa solo dove dopo uno dei due va. Chi va per primo (`meets`): chi può, chi non aspetta solo l'altro, chi arriva prima.
  Chi si trova faccia a faccia torna indietro (`givesBack`, lungo ciò che ha fatto, `trail`), e chi gli è dietro gli fa posto (`makesRoom`); se non basta uno cerca una via fuori da quella dell'altro (`lettingBy`); chi si aspetta in cerchio si scioglie (`unties`),
  e lo dice al suo modulo (`tied`). Chi entra aspetta che si sappia tutta la sua via: dove un altro non gli passerebbe più non è messo (`net:left`, `taken`). In un incrocio (`across`, `crossingAhead`) non si entra per aspettare in mezzo chi sta fermo di là.
- **`world.net_drive`**: `lane`, `speed`, `after` (dopo le vie che ha, senza fermarsi), `near`, `wait`, `stand` (una fermata), `gate` (una luce: quando si apre, per quanto, ogni quanto), `across` (quanta via, dall'inizio, è un incrocio), `patience`, `turn`, `start` (dove comincia la via: mai dove c'è qualcuno), `driver`,
  `service` (le porte aperte in fondo). Solo un mezzo che il modulo ha fatto; al più 16 in tutto l'universo (`LUA_LIMITS.roads`).
- **Il traffico** (`sys.traffic` del seme): a ogni luogo che si posa, a ogni arrivo, a ogni via finita, e quando manca qualcosa all'ora di guardare di nuovo (`call_back`: un `world.after` alla volta, ADR-0465), un giro (`round`): chi è lontano da tutti va via, e vicino a ognuno ne entra uno di ciò che manca, dove nessuno guarda. Quanti, quali, quando: il componente `traffic` del
  manifest. Agli incroci sceglie (`cross`; se da dove sta non gira quell'angolo, un'altra strada), a una luce passa quando può (`lights`), dove la strada finisce torna; ciò che solo piega, una via del campo in venti pezzi, è una strada sola (`way_on`, al più
  `FAR` caselle per volta). Chi è stretto tiene il ciglio. Chi sta in mezzo alla strada si scansa (`steps_off`), e nessuno ci ha il suo posto (`wheelsGo`, [`societa.md`](societa.md)). Chi si aspetta a vicenda (`tied`), dove nessuno guarda, se ne va. Lo stato di ognuno è in `on_road`.
- **La linea**: la voce `line` dei mezzi del tema, o il generico del seme col posto `road.line` che si chiama come lei (`lineRide`: `vehicle.coach`, `vehicle.omnibus`, `vehicle.bus`); le strade maestre dritte o dove piegano. Le **paline** (`object.road-stop`, `road.stop`; `stopsOf`, `lineStops`): dopo ogni nodo di contrada a destra di chi se ne va, a un
  capolinea di chi arriva; in aperta campagna il nodo è dove si incontrano tre vie del campo (`fieldArms`); sul cordolo, accanto al ciglio, o davanti alle case quando si sa dove sono (`yardFor`). L'orario è `lib.line`: una somma sulle contrade, per verso, sempre dalla casella della palina; una corsa entra una volta (`ran`), dove nessuno
  la vede e può restare, al più dodici secondi prima di doverlo fare e fino a venti dopo. I cartelli la nominano (`noteLineStop`).
- **Sulle strade maestre non si parcheggia** (`parkingGround`): un mezzo di linea riempie la sua corsia, ciglio compreso. Nelle altre vie si parcheggia a dodici caselle dal mezzo di un incrocio, dove c'è posto, se no il più lontano che si può (`CORNER`, `SpotGround.crossing`). I pali di un incrocio stanno oltre il ciglio della maestra (`offVerge`).

## Le stazioni

ADR-0412 (lo studio di T679 §§ 3.3, 7.5; la riga C17 della catena), `stations.ts` (puro) e `Kernel.stopOf`, `stationOf`, `stopBoard`: dove una
linea su rotaia passa per il nodo di una contrada c'è una **fermata**; **nessuna stazione altrove**.

- **La banchina** (`PLATFORM_RISE`, `riseOf` in `netseat.ts`): due caselle per parte, un livello sopra i binari (il pianale di una carrozza),
  sotto il gradino. Dal segno `v` 3 (`PLATFORM_MARK`): un piano firmato prima, e la terra vista prima delle reti, la hanno a filo
  (`NetsView.flat`). Una linea che non dice `station` ha quella del kernel (`readNet`), tranne un tram in strada. L'orlo giallo lo disegna
  `drawTrack` dove la casella accanto ai binari sta un livello sopra.
- **Che cosa è una stazione** (`railStop`: `rail`, `metro`): dal nome, in italiano e in inglese. Ciò che lo è non entra mai fra le strutture di un
  lotto qualunque (`structuresHeld`) né fra le cose di un luogo o l'arredo delle vie, in nessun mondo.
- **L'edificio**: uno per fermata, nel primo luogo attorno al nodo che il seme dà ed è terra buona (`stationRivals`, `stationLand`); il lotto
  (`stationLot`) una casella dietro la banchina, il fronte ai binari, alla quota della banchina, riservato col segno `precinct`
  (`id: 'station'`, [`impianti.md`](impianti.md)); in un abitato il resto del luogo è lastricato. Vi sta una stazione della libreria che ci
  entra, se no `impianto-stazione` del seme. Prima dei blocchi del distretto e dei complessi; il programma dell'ambiente lì non gira.
- **I posti** (`stationSpots`; le regole `platform` di `DEFAULT_SPOTS`, anche per un tipo che ne dice altre): `station.shelter` (tre caselle),
  `station.board`, `line.sign`, `road.lamp`, uno per banchina, sulla fila lontana dai binari, mai di fronte a un varco, una porta, lo sbocco
  di un vicolo (una piazza lastricata lungo tutta la banchina non lo è) o la porta della stazione. Vi stanno i moduli del mondo fatti per
  il posto o che lo dicono col nome (`platformSpot`), se no `object.shelter` e `object.timetable`.
- **Sempre arredate** (T831, ADR-0448): pensilina e tabellone del seme restano alla Genesi finché il mondo non ha i suoi; una banchina già scritta senza li riceve in coda ai suoi posti (`stopIsBare`, `furnishStop`). Insegne e nomi delle vie non vanno mai sul tabellone (`signModule`).
- **Il tabellone** (il componente `timetable`, `departures`, `boardText`): «Leggi» dice la linea e la prossima corsa di ogni verso.
- **La stazione promessa** (`stationPromise`): non si lega (`bindPromise`) finché non si compone una fermata, e quella ne prende il nome.
- **Che cosa non c'è ancora**: i treni in deposito, i binari doppi, l'arredo delle stazioni sotto il suolo oltre al leggio dell'orario ([Sotto il suolo](#sotto-il-suolo)), la pensilina di un tram in strada, chi
  aspetta.

## Le vie del campo

La riga C22 della catena e la decisione `D/fuori-griglia` dell'autore ([ADR-0413](../adr/0413-le-vie-del-campo-i-tracciati-fuori-griglia.md),
`fieldway.ts`, `worldnet.ts`): in città la griglia dei confini resta la regola; **fuori città** una strada maestra o una ferrovia lascia i
confini e corre sul campo, su rettilinei in otto direzioni e curve ampie che seguono il terreno. Lo fa un tipo **fuori griglia**:
`support: "field"` con `route` `wards` o `line` (`NetType.offGrid`; `onBorders(t)` è falso solo per una riva). Sta a terra, ha la sezione
uguale dai due lati, non porta acqua né condotte. Il Concilio lo dice con `offGrid: true` (`NetAnswer`, `assembleNet`); nel seme lo sono
la ferrovia di `neapolis` e dello steampunk e la maestra delle tre ambientazioni.

**Una tratta è confini, una via, confini** (`offChosen`, `offJoin`; `NetSpan.field`: `gap`, l'indice dell'angolo da cui parte la via fra i
suoi `corners`, `len`, `places`, `points`, `levels`):

- lascia il nodo lungo un confine e resta sui confini finché il confine davanti **non è aperto**: è di un distretto, o di un luogo che il
  mondo tiene com'è (`placeOpen`, `borderOpen`; `NetSource.open`, che nel gioco è la terra vista prima delle reti). Dal primo angolo con
  terra aperta davanti parte la via (`launches`); arriva all'angolo dove cominciano i confini del suo ultimo nodo;
- **una ferrovia tiene almeno un confine accanto a ogni nodo**: le banchine, le fermate e le stazioni stanno sulla griglia
  ([Le stazioni](#le-stazioni)); **una strada**, che gira nel nodo e non ha fermate, comincia la via al nodo stesso (`fromNode`,
  `atNode`: un tracciato di un angolo solo) e può uscire di lato di un confine dove il suo braccio è di un'altra rete;
- dove fra i due nodi non c'è terra aperta, o nessuna via si costruisce, la tratta è sui confini come prima; i contatori di
  `WorldNets.ways` (`room`, `launch`, `borders`, `line`, `profile`, `made`) dicono perché le tratte di un mondo restano sulla griglia.

**La via** è una linea del mondo, non un insieme di caselle (`WayCurve`): rettilinei e archi di cerchio, ognuno tangente al successivo.
`traceWay` la cerca con un A* su un reticolo a celle di 3 caselle (`WAY_CELL`; un luogo ne è 6 × 6), fra le otto direzioni mai all'indietro:

| Mossa | Che cosa | Costo |
|---|---|---|
| rettilineo | una cella avanti, lungo un asse o in diagonale | la lunghezza |
| arco ampio | un ottavo di cerchio di raggio 12 (`WAY_RADIUS`) | la lunghezza |
| arco stretto | un ottavo di cerchio di raggio 6 (`WAY_TIGHT`), solo dove il raggio del tipo lo ammette | la lunghezza e 3 |

Oltre alla lunghezza costa ciò che il suolo sale oltre la pendenza del tipo (3 a livello), l'acqua che attraversa (4 a casella: un ponte)
e passare vicino a un luogo che non è aperto. **Non passa** per un luogo non aperto (con mezza sezione e una casella di margine), per le
sedi e le vie delle reti prima di lei, per un'acqua più larga del ponte che il tipo costruisce (`shutWideWater`), fuori dalla sua fascia. Ai
due capi corre dritta per almeno 6 caselle lungo il confine che lascia e che raggiunge (`WAY_LEAD`): **il raccordo con la griglia è un rettilineo**.
Una ricerca apre al più `WAY_LIMITS.opened` celle; dove non trova niente la tratta resta sui confini o manca, e dice perché.

**Due vie non si incontrano mai fuori da un nodo**, in qualunque ordine le si chieda:

1. una tratta verso est sta fra le file delle sue contrade, una verso sud fra le sue colonne (la fascia: le file spostate di mezzo luogo,
   strette di mezza sezione e due caselle): due che corrono nello stesso verso non dividono una casella;
2. i tipi nel loro ordine: chi viene dopo vede le sedi e le vie di chi c'è già e ne sta fuori (`waysBy`), e trova **preso** un confine su
   cui giace una via (`takenBy`, `waysOver`);
3. fra le tratte di uno stesso tipo **quelle verso est vengono prima**: una tratta verso sud vede ciò che le quattro tratte est ai suoi
   due nodi prendono **da sole** (`kinOf`: la loro via coi suoi confini, o il loro tracciato sui confini) e lo evita. Le tratte est non
   aspettano nessuno, quelle sud non aspettano la forma finale di nessuno (come `chosenOf` e `finalOf` sui confini).

**Il profilo** (`wayProfile`): i due angoli della via sono punti fermi suoi, in piano per il loro quadrato, alla quota del suolo portata
entro ciò che la pendenza lascia dal punto fermo accanto lungo i confini e dall'altro capo lungo la via; dove un'altra rete passa
all'angolo, alla sua quota. Fra loro il profilo più dolce entro la pendenza (`profileOf`, come un tronco) sul suolo letto sotto la linea
per tutta la sezione: un'acqua sotto il mezzo è un ponte (alto, dove passa una barca e la pendenza lascia salire), una accanto è una riva;
terrapieni, trincee, viadotti e gallerie come sui confini, entro ciò che il tipo costruisce. I tratti di confine prima e dopo la via sono
tronchi come tutti gli altri (`stretch`).

**Il pezzo** (`cutWay`, `WayPiece`): la linea si taglia dove attraversa i lati dei luoghi, e un pezzo sta in un luogo solo, o lungo il
lato di due. È una funzione della sua geometria in punto fisso a 1/256 di casella (`WAY_Q`; il suo id, `wayId`, sono i suoi numeri), e porta
la rete, la linea, la tratta, la sezione, la distanza dal principio della via, le quote e le opere casella per casella, e che cosa sono i suoi
due capi (`WayJoint`: un altro pezzo, un confine, un nodo). **Un pezzo è ciò su cui due luoghi sono d'accordo.**

- **La firma**: un luogo firma i pezzi che passano entro 7 caselle dal suo quadrato (`WAY_REACH`, `waysNear`, `PlanNets.fields`: un testo
  a pezzo, `wayText`, in ordine di id) e **si posa da quelli** (`SignedNets.waysNear`), letti senza fidarsi (`readWayText`: entro
  `WAY_LIMITS.pieces` e `SIGN_LIMITS.text`, un pezzo di un altro posto del mondo è niente, uno doppio vale una volta);
- **ciò che è scritto vince** (`adoptWays`): chi compone accanto a un luogo scritto prende i pezzi che quello ha firmato e che gli
  arrivano vicino, e lascia i suoi che quello non ha firmato. Dove la carta è cambiata fra i due una via può finire al lato;
- **l'incisione** (`wayRaster`, in `placeSeat` prima delle sedi dei confini): è della via ogni casella il cui centro sta entro mezza
  sezione dalla linea; la fascia dalla distanza dalla linea, la quota e l'opera dal punto della linea più vicino; nella sede è una casella
  di via (`WAY_NODE` in `SeatLayer.node`). I quadrati dei nodi vincono sulla via; i fronti dei lati che attraversa stanno nei punti di
  taglio, alla quota più bassa dei due pezzi che vi si toccano. Le caselle sono tenute come quelle di ogni sede: ferme per il programma
  dell'ambiente, appuntate alla quota, coi loro impalcati e scavi; **nessun lotto le prende** (i lotti radi della campagna restano accanto
  alla fascia) e niente vi si posa: lungo una via non c'è arredo (`seatSpots` la salta).

**Il binario** ([I binari](#i-binari-e-il-veicolo-su-rotaia)): un pezzo di via di una rete su rotaia è un pezzo di binario **libero**
(`wayTrack`, `TrackPiece.free`, id `f<livello>:…`): un rettilineo di qualunque direzione o un arco, coi vertici nel punto dove due pezzi si
toccano (`w<livello>:x,y`, senza scambi) e, agli angoli dove la via lascia e raggiunge i confini, il vertice del reticolo; dove una via
entra in un nodo a più bracci un mozzicone la unisce al suo scambio. Ai client va col luogo (`['w', livello, i due punti, quote, capi, e
di un arco il centro e il verso]` in `ChunkView.track`, in punto fisso), letto senza fidarsi (`readTrack`: entro un luogo dal suo, un
rettilineo non più lungo di un pezzo, un arco di un raggio che una via può avere e di un quarto di cerchio al più). Il disegno non mette
il bordo di banchina lungo un pezzo libero. **Le corse** ([I treni](#i-treni-e-le-corse-di-linea)) percorrono le vie (`lineWay` passa per
`NetSpan.field.points`) e si fermano sul primo confine di ogni tratta; il kernel legge le linee anche dai pezzi liberi dei luoghi caricati
(`PlaceTrack.spans`, `pumpLines`, `stretchOfSpan`).

**Chi sta su un pianale non è fermato dal pianale** (`carryAboard`, per ogni veicolo): ciò che può lasciare a terra chi viaggia è il
mondo dove il pianale arriva, mai il veicolo sotto i suoi piedi. La scatola di un corpo girata con una carrozza è più larga nel
riferimento della carrozza (`formsUnder`): su una diagonale di una via chi stava accanto alla sponda restava a terra.

Per Lua niente di nuovo: `world.net_ask` accetta una tratta di un tipo fuori griglia; `world.net_at`, `net_near` e `net_route` leggono le
caselle tenute dei luoghi caricati, di una via come di una sede.

## Il distretto

Lo strato 4 (`district.ts`, `Kernel.districtAt`): riceve la carta del mondo e le reti, consegna ai luoghi la densità, il ruolo e i blocchi.

- **La densità della griglia** è un dato (`grid`): dell'ambiente (`layouts[].grid`) o del quartiere della regione (`quarters[].grid`,
  che vince). `every`: una via a ogni confine (per i complessi, che ci stanno esatti, e per gli ambienti scritti per l'isolato di
  10 × 10 che le vie lasciano); `sparse`: una linea su due (isolati di 2 × 2 luoghi); `none`: nessuna griglia (il borgo: solo la maestra
  che lo tocca). Un abitato (`settles`) che non dice niente è `sparse`; ciò che non è un abitato `none`.
- **A che cosa è destinato un luogo**: all'ambiente della sua regione dell'atlante; fuori dalle regioni a quello della sua contrada,
  tirato una volta dal bioma del suo centro come lo tira il compositore (`wardEnvironment`, la stessa funzione). Non all'ambiente che il
  luogo avrà (uno di un altro bioma tira il suo): il distretto è della carta, non del luogo.
- **Il ruolo** (`drawnRole`, scritto in `nets.role`), solo per un abitato in una città con la griglia: un luogo che nessuna via tocca è un
  **parco** (mai case senza una via: «in città ogni luogo abitato tocca una via»); degli altri il seme tira le **piazze** (un sedicesimo,
  dove si incontrano almeno due vie) e i parchi (un dodicesimo); il resto sono isolati. La partenza del mondo è sempre un isolato.
- **I blocchi** (`blockCell`, `blockDrawn`, `Kernel.blockCellOf`): in un mondo che tesse complessi, una cella di 2 × 2 luoghi fra le
  linee della griglia rada, una su tre dal seme, è un blocco se tutti e quattro i luoghi sono in città, della stessa regione, lontani dalla
  partenza, di nessuno (né del master, né di una promessa, né di prima delle reti), **nessun confine fra loro porta una sede** (di nessun
  livello), il lotto sta sulla terra e il suo primo luogo è un isolato di un abitato. I quattro piani si scrivono insieme
  (`composeBlock`): il primo luogo (in alto a sinistra) composto come ogni luogo, col complesso del blocco per primo, gli altri tre del
  kernel. Chiunque dei quattro sia chiesto per primo il risultato è lo stesso; se un luogo della cella è già scritto, la cella non è un
  blocco. Una struttura Gargantuesca non prende un blocco attraverso una sede (`blockFree`).

## I complessi e i fronti

- **Il bordo che dà su una sede è il marciapiede** (lo studio § 6.1): dove un vano dell'anello del lotto ha una casella di sede, il lato
  (o l'angolo) è aperto (`openMask`: 4 bit i lati, 4 gli angoli). Il lotto riservato lascia quelle caselle alla sede; la forma non
  disegna i vani dell'anello lì (`openRing`) e porta i lati aperti nell'id, girati come guarda (`~w` e due cifre: `OPEN_MARK`). La massa
  non cambia: gli edifici stanno nei dieci per dieci di mezzo, che è ciò che una via su quattro lati lascia.
- **Il lotto sta alla quota delle sedi** su cui dà (`BlockMark.level`: la mediana delle loro caselle), scritta nel segno del blocco con
  i lati aperti (`BlockMark.open`) quando il blocco è preso: vale per tutti i suoi luoghi e si rilegge dal piano.
- **I fronti dei lotti** (`lotFronts`, `Kernel.lotFrontsOf`): i lati di ogni lotto che hanno una casella di via entro `FRONT_REACH` (3)
  caselle. Sono dati; li useranno le botteghe sul fronte, i passi carrai, le stazioni.

## I posti, la segnaletica, la sosta

Lo strato 5 sopra la sede (C9, [ADR-0399](../adr/0399-i-posti-la-segnaletica-e-la-sosta-sui-marciapiedi.md), `netspots.ts`): dove stanno
l'arredo delle vie, i cartelli coi nomi, i mezzi in sosta. **La casella del marciapiede verso la carreggiata è dell'arredo, quella verso il
muro di chi cammina.**

- **I posti nascono dalla geometria** (`seatSpots`, puro, sulla sede del luogo: `SeatGround` dice di ogni casella la fascia, il nodo e la
  rete). `kerb` (`platform`): la casella di un marciapiede (di una banchina) con la carreggiata, il binario o la sosta da un lato e il
  marciapiede dietro, solo dove è largo due; `corner`: la casella interna del marciapiede nel quadrato di un nodo, con la carreggiata su due
  lati (dove la via curva sono una scala: ne vale una per quadrante, la più vicina al nodo); `verge` e `trackside`: il ciglio accanto alla carreggiata e al binario; `parking`: la sosta. Lungo una fascia un posto ogni
  `every` caselle **sulla coordinata del mondo**, lo scarto dal seme, il marciapiede di fronte a mezzo passo: una fila di lampioni
  continua oltre il bordo. Ogni posto è della prima regola della sua rete che lo vuole; un tipo senza `spots` ha `DEFAULT_SPOTS` (il
  cartello negli angoli, il lampione ogni 8, l'arredo ogni 11, le cose dell'elenco ogni 6 e sul ciglio ogni 13, i mezzi ogni 4 nella sosta, il cartello
  della linea ogni 18). Le caselle dove qualcosa può stare le dice `standTiles` (T835), le garanzie comprese.
- **Le tre garanzie**: mai in carreggiata, sul binario, su un ponte, né **davanti** a una porta di un lotto, a un varco, a un guado, a una
  via del luogo che sbuca sulla sede (`fronting`: dritto fuori da ognuno, entro `FRONT_REACH`, la sede sgombra per tutta la profondità e
  le caselle accanto); **un corpo e mezzo libero** (`SPOT_FREE`, 1,05 caselle): sul bordo solo cose di una casella, che stanno dove le
  posano, col corpo al più `SPOT_RADIUS` (0,475), appoggiate al cordolo (`spotPoint`), la casella dietro sempre vuota, e niente su un
  marciapiede di una casella; **l'origine** `<luogo>#k<n>`: presa o rotta, resta presa o rotta.
- **Ciò che vi sta è scritto nel piano** (`ChunkPlan.spots`, `PlanSpot`): la prima volta che il kernel posa il luogo con una sede
  (`placeSpots` in `applyPlan`, qualunque via abbia fatto il piano) e poi riletto senza fidarsi (`readPlanSpots`). Su un posto, col seme:
  niente per un quinto (`SPOT_NOTHING`, ADR-0327), altrimenti ciò che il suo nome chiede (`spotWhat`):
  - `*.sign`: un cartello (una cosa che si legge fatta per il posto, se no `object.sign` del seme) col **nome della via** (`road.sign`)
    o della **linea** (`line.sign`), scritto come un'insegna: «Leggi» lo dice senza chiamate. A un angolo i nomi delle due vie, «A · B».
    Senza un nome nella riserva il cartello non c'è. Dal T835 non si scrive nel piano: è di [ciò che sta lungo le strade](#ciò-che-sta-lungo-le-strade);
  - `parking`: un mezzo di terra fatto per il posto, se no uno dei mezzi di terra del Concilio che il luogo regge (`ridesFor`), al suo
    ormeggio nella sosta (`placeVehicle`);
  - le cose: un modulo fatto per il posto (`Manifest.spot`, da 1 a 4 nomi di posti, il suo `weight`), se no, per `*.furniture`, una cosa la cui regola di
    comparsa dice il marciapiede; se no ciò che l'elenco dell'universo mette in strada, che nel piano non si scrive. Un posto della riva ha ancora il prop
    dell'ambientazione del suo genere (`spotProp`).
- **I nomi delle vie e delle linee** (`netName`): due generi della riserva, `road` e `line`. Una via è una linea del reticolo di una
  rete nella regione del luogo che dà il nome al confine (fuori dalle regioni, nella sua contrada: `road:<rete>:<x|y><n>:<regione>`); una
  linea `line:<rete>:<x|y><n>`. Il primo luogo che la posa tira un nome libero (della regione, poi dei comuni) e lo segna lì: lungo la via
  ogni cartello dice lo stesso nome.
- **I posti della riva** (T761, `bankSeatSpots`): il mulino, il lavatoio e il pontile della riva (`SeatGround.spots`,
  [I fiumi e le reti](#i-fiumi-e-le-reti)) sono posti delle sedi come gli altri, con le stesse garanzie: appoggiati verso l'acqua che
  guardano, mai su un ponte né davanti a una porta, solo dove la casella dietro (lontano dall'acqua) è della sede e si cammina; vengono
  prima di quelli del marciapiede, e una cosa su un posto della riva toglie i posti del marciapiede dalla sua casella e dalle quattro
  accanto, così chi cammina la riva passa. Vi sta un modulo fatto per il posto (il nome della regola, `river.mill`) o il prop
  dell'ambientazione del suo genere; niente fra le scelte (`SPOT_NOTHING`).
- **Le porte dei complessi e i passi carrai** (`complexFronts`, `applyFronts`): quando la forma di un complesso è pronta, dritto fuori
  da ogni porta di strada del pian terreno la sede incontrata resta sgombra (le cose dei posti lì se ne vanno, non prese) e davanti a un
  box il marciapiede prende il terreno della carreggiata (il cordolo abbassato). Ricavato dalla forma ogni volta, mai salvato.

## Il validatore degli ambienti

`validateEnvironment` controlla `grid` e, per un ambiente che lo dice, lo prova anche con la **fascia delle vie** fra le bozze di prova
(`TRIAL_STRIP`, 4 caselle ferme e camminate, come una sede): sui quattro lati per `every`, a ovest e a nord per `sparse`. Gli edifici
reggono la Media anche lì (nessuno più stretto di 4 × 4, ADR-0377); un ambiente `every` che con la fascia non lascia nessun edificio
torna a chi l'ha scritto: non è scritto per l'isolato. Anche `quarters[].grid` è controllato (`quartersErrors`).

## I fiumi e le reti

Lo studio dell'idrografia (§ 6.1 e § 6.3, la riga I7; ADR-0397): il fiume è una rete del campo di rango più alto di ogni strada, la
riva è una sede possibile, i posti della riva sono posti della sede, un canale parte da un'acqua al suo pelo.

- **I ponti sui fronti** li fa la sede di C8 ([La quota e i ponti](#la-quota-e-i-ponti)): misurati in un universo nuovo delle colline e
  del Far West (81 luoghi attorno a una città, la maestra e le vie), 737 e 585 caselle di fiume sotto una sede, tutte su un ponte.
- **La riva** (`route: 'bank'`, `along`): sulle due rive di ogni fiume del luogo (il corso dell'idrografia: fiumi, delta e sorgenti,
  non i laghi), le caselle fino alla distanza della metà della sezione (`bankAcross`: dall'acqua verso fuori, il marciapiede di una via
  prima della carreggiata), alla distanza del re, così la riva non si spezza dove il fiume gira (`bankPart`). **I fronti decidono il
  bordo**: sulla riga di un lato una casella è della riva solo accanto ai tratti dove un fiume attraversa il lato (`riverRuns`, gli stessi
  dai due luoghi) e solo sui lati dove anche il luogo di fronte la posa; mai sull'acqua, sul vuoto, su un muro, sugli angoli. Sgombra
  cespugli e sassi come una via; **non ha una quota sua** (sta sul suolo com'è: nessun punto fermo né varco), è tenuta come una sede, e
  dove passa una sede dei confini la casella è di quella.
- **La firma** (`PlanNets.banks`): un luogo dove la rete corre (sulla fascia di casa, posato sull'idrografia, di un abitato per
  `settled`: `Kernel.bankRuns`) firma la rete, la sezione, i posti e i **lati dove continua** (verso un luogo scritto solo se ha la
  stessa rete con la stessa sezione, verso uno non scritto se la rete vi corre). Il luogo si posa dalla firma col suo corso
  (`Kernel.banksOf`): riaperto senza i tipi di rete è lo stesso.
- **I posti della riva** (`bankSpots`, `SeatGround.spots`): i tre che il tipo nomina (`spots` con `mill`, `wash`, `jetty`), uno per
  luogo al più, su una casella della riva accanto a un fiume, tirati dal seme: il **mulino** dove il fiume cade o corre forte
  (`MILL_CURRENT`), il **pontile** dove è largo almeno `JETTY_WIDTH` caselle davanti, il **lavatoio** sull'acqua ferma e lenta di un
  abitato. Sono dati (la casella, l'acqua che guarda, il lato); le cose che vi stanno le mette `composeSpots` come sugli altri posti
  ([I posti](#i-posti-la-segnaletica-la-sosta)).
- **La presa dei canali** (`isWaterNet`): una rete con una fascia d'acqua è piana e sta **al pelo della prima acqua che incontra** lungo
  il tracciato, dal suo primo nodo; sull'acqua a quel pelo vi entra in piano (opera `level`: le due acque si toccano allo stesso livello),
  sopra un'acqua più bassa ha il suo ponte, un'acqua più alta la ferma; una tratta senz'acqua non c'è (`dry`), due a peli diversi non si
  uniscono (`junction`), un canale non divide una sede. La darsena dove il terreno sale, le chiuse e i ponti alti sono di C19.

## I canali

ADR-0401 (lo studio di T679 § 6.4; quello delle scale §§ 6.1, 6.5, la riga C19): una sede `canal` (banchina 2 · acqua 4 · banchina 2) di un
tipo di rango più alto delle vie che la incrociano.

- **Fin dove arriva** (`canalReach`): dalla presa di ADR-0397, nei due versi lungo il tracciato, finché il terreno lascia il canale in piano:
  un confine dove scaverebbe più di `works.earth` (senza gallerie), o starebbe sopra la terra più di quanto il tipo costruisce, o troverebbe
  un'acqua più alta, lo ferma nell'angolo prima. Un capo non sta nell'acqua (tranne la presa); senza un confine intero, niente (`basin`).
  Un confine non raggiunto costa come uno scavato tutto (`dropped`): fra i tracciati vince quello che va più lontano.
- **La darsena** (`BASIN_HALF`, `BASIN_WATER`; `basinOf` in `placeSeat`): in un nodo dove arriva un solo confine del canale e nessuna sua
  curva il quadrato del nodo è largo `BASIN_HALF` (6) per parte: l'acqua 4 per parte attorno all'angolo, la banchina attorno. Si legge dai
  bracci del nodo, quindi anche da un luogo riletto dalla sua firma.
- **Il ponte alto nel nodo** (`overCanal`, `Pin.high`): una rete a terra che costruisce viadotti e incontra il canale in un angolo vi ha il
  punto fermo `HIGH_CLEAR` sopra l'acqua, e le caselle sopra la sede del canale (la sua metà) o sopra la darsena sono `high` qualunque sia
  la terra; le rampe sono viadotti e terrapieni. Nel quadrato il canale tiene la casella, la via passa (`SeatPass`, l'impalcato). Senza
  viadotti, la via resta a terra alla quota del canale, come prima.
- **Le banchine** (`QUAY_RISE`): le fasce che si camminano di una sede d'acqua stanno un livello sopra l'acqua, nelle fasce, nei quadrati, negli
  archi e nella darsena: chi nuota risale, chi scende dalla barca vi mette piede (regola 10).
- **Le bitte** (`bollard`): il bordo di una banchina di due caselle verso l'acqua del canale, `canal.bollard` ogni 6 caselle fra le regole del
  kernel; un posto come gli altri.

## La Genesi delle reti e i tipi a mondo acceso

ADR-0398 (lo studio §§ 6.3-6.4, D3 B di T679): i tipi di rete di un mondo sono un **elenco che cresce**. Uno scritto non cambia; uno nuovo si
aggiunge e vale per i luoghi composti da lì in poi.

- **Le premesse per ambientazione** (`netPremises` del modulo del seme `world.nets`, `netPremisesOf`): i livelli, i tracciati (`wards`,
  `grid`, `line`, `bank`, `program`) e le fasce ammessi, quanti tipi al più, i **tipi del seme**. `aurora`: a terra, niente binari, linee
  né condotte (la strada maestra 1 · 2 · 1, la riva); `neapolis`: la ferrovia, la provinciale, la via doppia, il lungofiume; `steampunk`: la
  strada ferrata, la maestra, la via. L'ambientazione è quella che dice l'universo, o quella del suo modulo dei complessi; un mondo senza
  premesse sue ha quelle del kernel (`DEFAULT_NET_PREMISES`, a terra e sotto, sei tipi) e nessun tipo del seme.
- **Il Cartografo li scrive** (`writeNets`): campi piatti (la chiave inglese, il nome nella lingua del mondo, il rango, il livello, il
  tracciato, la sezione per nome, la pendenza, il raggio, `every`, `density`, i ponti, i posti della riva per nome di posto, e di una
  linea di binari ogni quanto passa un treno, di quante carrozze e che cosa vi corre: `runs`, `cars`, `ride` → `net.service`); il kernel
  assembla il modulo (`assembleNet`: i posti della riva si chiamano `bank.<posto>`), lo giudica (`judgeNet`: `netErrors` con la tavolozza
  e le reti del mondo, le premesse, un nome che non rompe la quarta parete, un id che il mondo non ha, il tracciato chiesto) e lo prova
  (`proveNet`); ciò che non regge torna una volta col motivo. I modelli locali rispondono i tipi del seme.
- **Ciò che c'è sempre** (T831, [ADR-0448](../adr/0448-un-mondo-nasce-intero-gli-esempi-che-i-moduli-di-base-nominano.md)): un tipo del seme con `always: true` (le fogne di `neapolis` e `steampunk`) il kernel lo aggiunge dove il Cartografo l'ha lasciato fuori, oltre i sei (`dueNets`), se nessuna rete del mondo ha già quel tracciato a quel livello; lo stesso con `--rigenera reti`, per la terra non ancora vista.
- **La Genesi** (`genesis.nets`, dopo l'idrografia): al più quattro tipi, in un mondo con le premesse sue e fuori dal vuoto; dove nessuno
  regge, i tipi del seme, con la mancanza scritta.
- **A mondo acceso** (`Kernel.addNetKind`, un commit del Concilio): il genere `nets` del direttore della libreria (`library.net`, la
  manopola dei luoghi e i contenuti dell'ora: una terra abitata vicina chiede `wards` se il mondo non ha una strada maestra a terra,
  `grid` se il suo distretto ha la griglia e il mondo non ha vie), e l'incarico `net` del Referente (`net.design`, la manopola dello
  studio, **solo il master** in molti).
- **`npm run genera -- <u> --rigenera reti`** (`netRegenSteps`, `Kernel.regenerateNets`): lo stesso su un universo di prima, sulla coda;
  i luoghi pianificati prima restano (`world/nets.json`).
- **Criterio 11** (`tests/reti-lua.test.ts`): un universo con la sola maestra, nove luoghi composti; le vie entrano nella libreria; i nove
  luoghi riaperti sono uguali casella per casella, i luoghi nuovi attorno hanno le vie, e un lato verso un luogo di prima porta ciò che
  quel luogo ha firmato.
- **La prova pagata** (`lab/scripts/reti-genesi-prova.ts`, Sonnet 5.5 per la via diretta): le tre ambientazioni e le vie chieste dalla
  libreria, 0,10 $ in due corse; alla prima i nomi dei posti della riva scritti come nomi del mondo (ora li fa il kernel), alla seconda ogni
  tipo entra alla prima risposta (`lab/catena/reti-genesi/misure.json`).

## Le primitive per Lua

Il livello 3 dello studio (§ 6.3), dietro `Host` (regola 1), letture copie **dei soli luoghi caricati**, entro i tetti `NET_LUA` (regola 7):

| API | Che cosa |
|---|---|
| `world.border(x, y, asse)` | il confine come lo firmano i suoi luoghi (`x`, `y` in luoghi; asse 0 sopra il luogo, 1 a ovest): `{x, y, axis, size, decided, held, free, seats}`, ogni sede con la rete, il nome, il livello, la sezione, le quote e le opere delle sue caselle; `free` la parte delle caselle che si camminano dove i due luoghi sono caricati |
| `world.net_at(x, y)` | le reti della casella su ogni livello (`seatTiles`): la rete, il nome, la fascia, la quota, l'opera, il nodo, il livello, se si cammina |
| `world.net_near(net, x, y, r)` | la casella più vicina di quella rete che si cammina a terra, entro `r` (al più 24); di una rete che non sta a terra (T740), la casella più vicina della sua sede, al suo livello |
| `world.net_route(net, x0, y0, x1, y1)` | la via lungo la rete fra due sue caselle, per i quattro lati, ogni passo entro il gradino (`routeOn`: al più 8192 caselle visitate, lunga al più 512, centrata sulle fasce larghe); legge anche la sede interna di un impianto (`precinct.<id>.<anello>`); di una rete aerea solo sulle campate che stanno |
| `world.net_spots(x, y, r, posto)` | i posti delle sedi attorno: quelli della riva e quelli del marciapiede dove il piano ha messo una cosa (ADR-0399) |
| `world.net_ask(net, da, a)` | una **tratta chiesta** fra due nodi `{x, y}`: l'id, o `nil` e il perché; tenuta in `world/nets.json → asks` (che non esce ai client), tracciata e posata da C11 |
| `world.net_roads(x, y, r)` | i **tratti di strada** dei luoghi caricati entro `r` (al più 54), come li trovano le ruote (ADR-0461, `roads.ts`): il mezzo punto per punto, quante caselle di carreggiata per lato (`half`, col ciglio `verge`, coi marciapiedi `wide`), se è tutto posato (`laid`), se vi corrono treni (`served`), i due capi (`key`, `here`, `ways`, `main`) |
| `world.net_drive(id, via, {…})` | un mezzo di terra **va da sé** lungo una strada, guidato dal kernel ([Chi va da sé per le strade](#chi-va-da-sé-per-le-strade)): `true`, o `false` e il perché |
| `world.net_ride(chi, via, {speed=, laps=, lane=})` | il **viaggio lungo una rete**: il kernel porta il corpo sui punti della via, dove può stare, a velocità `speed` (predefinita 6, al più 12 caselle/s), per `laps` giri su una via chiusa (al più 12), in corsia `lane` (al più ±3 caselle, ogni punto spostato su una casella della rete entro il gradino; ADR-0432); `net:arrived` alla fine, `net:left` se interrotto; chi viaggia scende sempre. Su una via che non sta a terra (T740) il primo punto entro il braccio di una bocca (`NET_LUA.lift`), il corpo alla quota della via, e alla fine posato a terra sulla casella più vicina dove sta (`setDown`) |

La superficie è V-060 nel [registro](../sicurezza/registro.md) (`tests/sicurezza/reti-lua.test.ts`).

## Che cosa garantiscono i test

`tests/reti-luoghi.test.ts` e `tests/reti-distretto.test.ts`, sul mondo che il kernel posa (un universo coi tipi di riferimento come suoi
moduli, nato con l'idrografia):

- **tre ordini di caricamento, lo stesso mondo**: colline (due semi, una città di borghi) e Far West (rilievo vero, ferrovia e maestra):
  bozza, caselle, quote, firme, lotti, blocchi uguali luogo per luogo;
- **ogni casella di sede continua oltre il bordo**, alla stessa quota e con lo stesso terreno (nei nodi entro un gradino);
- **un corpo percorre ogni tratta** da nodo a nodo sulle caselle posate (13 × 13 luoghi con ferrovia, maestra e vie: sui binari, sugli
  archi, sui ponti);
- **in città ogni luogo abitato tocca una via**; nessun lotto sopra una sede; un'opera è un impalcato o uno scavo del luogo, o la sede sulla terra;
- **i ponti bassi** sui fiumi dell'idrografia: il terreno ponte, mai sotto il pelo; la terra accanto alla sede entro due livelli;
- **ciò che è scritto vince**: un universo riaperto senza i suoi tipi di rete posa gli stessi luoghi; un luogo composto accanto a uno
  scritto ne prende il lato e gli angoli, anche quando la firma dice altro dal grafo;
- **un universo senza tipi di rete è com'era**; i luoghi pianificati prima restano uguali e tengono i loro confini;
- **i blocchi del distretto** in un mondo che tesse complessi: uguali in tre ordini, i quattro piani con lo stesso segno, nessuna sede
  dentro, il bordo aperto nell'id della forma; e puri: la densità, i ruoli, le celle, la firma andata e ritorno su tre livelli di reti con
  le curve, i testi che non reggono, `openMask` e `openRing`, il validatore con la fascia.

`tests/reti-mondo.test.ts` (puro, sui due rilievi di prova), `tests/reti-mondo-colline.test.ts` e `tests/reti-mondo-far-west.test.ts` (sul
rilievo del gioco letto da `Kernel.netSource`), otto semi ciascuno:

- **lo stesso mondo in tre ordini**: i luoghi di un quadrato di 9 × 9 chiesti a spirale, al contrario e a caso, e le tratte chieste prima
  o dopo i luoghi, danno le stesse caselle, quote, fronti, nodi e firme (il criterio 2 dello studio, § 10.1);
- **ogni casella di sede continua oltre il bordo**: sull'ultima fila di un luogo una casella tenuta ne ha di fronte una del vicino, della
  stessa rete alla stessa quota fuori dai nodi, entro un gradino nei nodi;
- **un corpo percorre ogni tratta** da nodo a nodo, lungo il mezzo della sede e casella per casella su ciò che si cammina, passando sotto
  o sopra dove due sedi stanno su due piani;
- la pendenza del tipo, un livello al più fra due caselle, mai sotto un'acqua che attraversa, ogni opera dove il profilo la chiede;
- **nessun gomito**: ogni svolta di una ferrovia ha il suo arco di raggio 6 almeno, il binario sulle caselle sta sull'arco, l'angolo è del
  luogo dentro la svolta;
- la griglia solo dove il distretto la dice, l'anello e l'albero dei programmi, una sede sola per confine a ogni livello, la condivisione;
- l'idrografia come rete del campo: i fronti uguali dai due luoghi, il ponte sui fronti, in un mondo nato con l'idrografia;
- un canale da nodo a nodo: rifiutato quasi ovunque (nessun'acqua da cui partire, o un tratto che non sta in piano), e la misura dice perché;
- **nessun universo cambia**: il seme non ha tipi di rete, e dopo aver letto un mondo i suoi file sono com'erano.

`tests/binario.test.ts`, `tests/tram.test.ts`, `tests/tram-molti.test.ts` (ADR-0410): ogni pezzo di binario è un rettilineo o un quarto di
cerchio di raggio sei almeno e sta sulle rotaie che i luoghi posano; a ogni vertice la tangente è continua; ogni tratta fatta della ferrovia
è un percorso solo da nodo a nodo; nei nodi a tre e quattro bracci gli scambi coi loro due o tre rami; un luogo riletto dalla firma ha gli
stessi pezzi, e il filo si rilegge uguale; nel mondo un tram percorre più di sei luoghi per la curva ampia (la prua gira un centesimo di
radiante a passo, mai di colpo) e lo scambio che la rotta gira, il viandante a bordo; in molti ogni specchio lo tiene sul binario a ogni
fotogramma e chi viaggia sul pianale non riceve correzioni; sul Far West entra nello scavo coperto della ferrovia alla quota del binario.
La prova su due schede e le sue schermate: [`lab/banco/binario/`](../../lab/banco/binario/README.md).

`tests/treno.test.ts`, `tests/corsa.test.ts`, `tests/treno-molti.test.ts` (ADR-0411): una motrice con tre carrozze percorre la curva di raggio sei
avanti e indietro, ogni carrozza sulle rotaie e alla sua distanza a ogni passo; sul grafo di un mondo nessuna casella di binario è di due
percorrenze (fuori dagli incroci) e le fermate stanno accanto ai nodi; una corsa arriva alla sua ora, si sale a una fermata e si scende
all'altra dopo la curva, a ogni passo dov'è l'ora; un ostacolo la fa frenare, aspettare, tornare indietro e recuperare; in molti un treno è
intero in ogni specchio e chi vi sta sopra non riceve correzioni. Il browser: [`lab/banco/treno/`](../../lab/banco/treno/README.md).

`tests/treno-libreria.test.ts` (ADR-0420): la mancanza c'è con una linea servita e senza mezzo, sparisce quando arriva, non c'è senza binari; coi
modelli locali una Genesi di `neapolis` finisce con le due carrozze e la linea servita; una risposta che dice altro resta una carrozza, una
Fucina che non ci riesce lascia i binari vuoti; la carrozza generica passa i controlli e nove modi di sbagliarla tornano col motivo; tre
carrozze della classe fanno la curva di raggio sei, **un corpo sale a piedi su ognuna da tutte e due le banchine**, anche dove il binario cambia
livello, e scende alla fermata dopo.

`tests/stazioni.test.ts` (ADR-0412): i nomi che sono una stazione e quelli che non lo sono; sul grafo dei due rilievi ogni fermata con la
banchina per parte, un livello sopra i binari; nel mondo, con una libreria piena di stazioni, rimesse e pensiline del tram, **nessuna
lontana da una banchina**, al più un edificio per fermata, ogni banchina con pensilina e tabellone, due ordini lo stesso mondo; in un mondo
senza binari nessuna; **un corpo a piedi** dalla città per la sala alla banchina e ai binari, e sul treno dalla banchina alla quota del pianale;
il tabellone che dice la corsa in arrivo; un luogo visto prima com'era; la stazione promessa.

`tests/fuori-griglia.test.ts` (puro, sui rilievi di prova: colline, terrazze, costa), `tests/fuori-griglia-colline.test.ts`,
`tests/fuori-griglia-far-west.test.ts` e `tests/fuori-griglia-costa.test.ts` (sul rilievo del gioco), otto semi ciascuno (ADR-0413): **tre
ordini lo stesso mondo**; **ogni luogo incide la stessa linea**, casella per casella, dai soli pezzi che firma (contro la linea intera), e
sul lato fra due luoghi le caselle di una via si guardano entro un gradino; **un corpo percorre ogni tratta** da nodo a nodo; **nessun
gomito** (ogni arco di una ferrovia ha raggio 6 almeno, ogni pezzo è tangente al successivo); il binario di ogni tratta è un percorso solo;
**il raccordo**: dove la via lascia e raggiunge i confini parte dritta lungo il confine, alla quota del suo punto fermo. `tests/fuori-griglia-luoghi.test.ts`,
sul mondo che il kernel posa: tre ordini, le caselle tenute e appuntate alla quota del profilo, **nessun lotto sulla fascia**, la strada
che parte dal nodo e la ferrovia da un confine; **un tram percorre l'intera tratta** fuori griglia per gli archi e i rettilinei di sbieco
(la prua gira meno di due centesimi di radiante a passo) e un viandante la rifà a piedi; il filo si rilegge uguale; la via di una linea con
le fermate sui confini. `tests/fuori-griglia-corsa.test.ts` e `tests/fuori-griglia-molti.test.ts`: **una corsa di linea da una fermata
all'altra lungo la via**, da soli e da due client, chi viaggia **accanto alla sponda** della carrozza fermo sul suo pianale a ogni passo
(senza la decisione 9 di ADR-0413 restava a terra alla prima curva), ogni specchio col treno sulla via e senza correzioni.
`tests/ritardo-pianale.test.ts` (ADR-0416): la stessa corsa **con un ritardo vero** fra server e client, chi viaggia fermo sul suo pianale oltre le
otto caselle dalla banchina, a un deviatoio e dopo un silenzio della rete.
`tests/fuori-griglia-forma.test.ts`: la forma del tipo, i tipi del seme, `assembleNet`, la prova, la ricerca, il taglio, l'incisione, la
firma andata e ritorno e ciò che non regge, `adoptWays`, i pezzi liberi.

`tests/reti-opere.test.ts` (ADR-0400): nel grafo il ponte alto in una gola (l'impalcato due caselle sopra il pelo, niente oltre la
lunghezza del tipo) e la quarta via (sotto un confine tenuto una galleria; spenta, o senza opere, niente); le opere sul filo e dove sta un
corpo; sul Far West del seme 1337 le opere posate (la terra sopra gli scavi e sotto gli impalcati è del rilievo, le pile ogni sei caselle
del mondo), le sedi che continuano oltre i bordi e ogni tratta percorsa coi due piani, **un corpo che percorre ogni galleria e ogni
viadotto** coi piedi sulla quota della sede, anche col tick, **mai da un'opera a una casella fuori dalla sede**, sotto gli impalcati dove la
soletta lo lascia, sopra gli scavi sul colle, **a nuoto sotto il ponte alto**; due ordini di caricamento le stesse opere; i numeri del § 6.3.

`tests/reti-terra-vista.test.ts` e `tests/reti-cantieri.test.ts` (ADR-0403): il rilievo andata e ritorno, la stanza di lati, angoli e
confini, la sezione stretta, ciò che un viandante ha cambiato, la revisione letta senza fidarsi; nel grafo la sede posata sul suolo com'è
senza quote appuntate, la tratta stretta da nodo a nodo, il giro oltre il rettangolo dei nodi e il capolinea, il quadrato dei nodi; le
fasi e le transenne coi varchi; nel mondo, una città vista prima delle reti: il rilievo scritto, i cantieri fase per fase senza che
cambino lotti, strutture, livelli e caselle tenute, la rete di ogni luogo mai staccata, le vie che continuano oltre i bordi, lo stesso
mondo riaperto; la fase che aspetta chi sta sulla fascia; il rientro sulla rete fuori dal cantiere; il **criterio 13** (uno scavo, una
modifica e una cosa posata sulla fascia restano com'erano, e su quel lato nessuna sede).

`tests/reti-sottosuolo-confini.test.ts` e `tests/reti-sottosuolo-mondo.test.ts` (ADR-0404): nel grafo la fogna sette livelli sotto la
via che segue su un suolo che sale, un tubo troppo vicino al suolo che resta un tubo, niente sotto la terra vista; su un luogo le
gallerie dei due strati che continuano oltre i bordi (il bordo di una curva e la fine di una banchina a parte), la stazione con le due
caselle a cielo aperto, la scala, il passaggio dalla fogna e il cammino dalla strada ai binari, i tombini a un ritmo solo per tutto il
mondo, niente sotto il lotto di un blocco, l'allaccio, il filo andata e ritorno e ciò che non regge; nel mondo (una città di 5 × 5 luoghi
nelle colline): **la linea scavata in ogni luogo che attraversa**, due ordini di caricamento le stesse gallerie, la strada sopra com'era,
un corpo che scende da un tombino, percorre la fogna, arriva alla banchina di una stazione per il passaggio e la scala e risale in
strada dalla bocca, mai fuori da una galleria se non dove si apre; e **da sotto un complesso** (il pezzo dai confini, alimentato, il suo
allaccio) **a una stazione a tre luoghi**, con la soletta sopra la cucitura camminata dalla strada.

`tests/reti-fiumi.test.ts` (ADR-0397): il tipo lungo i fiumi letto senza fidarsi e la sua firma; la riva di un fiume dritto, di uno che
gira e di una scala, i fronti uguali dai due luoghi; i posti; la presa su un rilievo di prova (il canale al pelo per tutta la tratta, la
maestra sul ponte); in un universo nuovo delle colline, con l'alzaia, il canale e le vie, tre ordini lo stesso mondo, la riva che continua
oltre i bordi, i posti sull'acqua, ogni fiume sotto una via su un ponte e un corpo che percorre la maestra, il canale al pelo del fiume;
ciò che è scritto vince, e un mondo nato prima dell'idrografia non firma la riva.

## Le misure

`npx vite-node lab/scripts/reti-grafo.ts -- colline|far-west --semi 8 --contrade 2 --foto lab/reti/grafo`: gli otto semi dei criteri
dell'idrografia, 25 contrade a seme (200 per rilievo, di cui 37-38 senza un nodo all'asciutto), i sei tipi di riferimento, una contrada su
tre del seme che fa da città. In tutti i sedici mondi: **tre ordini lo stesso mondo, nessuna casella di sede che non continua oltre il
bordo** (da 11 850 a 27 500 caselle di bordo a mondo), **nessuna tratta che un corpo non percorre**.

| otto semi insieme | colline | Far West (rilievo vero) |
|---|---|---|
| strada maestra (`wards`): tratte fatte, fra le contrade che hanno il nodo | 261 su 287 (il 91 %) | 156 su 289 (il 54 %) |
| la maestra da sola, senza la ferrovia che prende i confini prima (`--tipi net.road`) | 262 su 287 (il 91 %) | 164 su 289 (il 57 %) |
| ferrovia (`line`, una fila su due): tratte fatte | 100 su 141 (il 71 %) | 40 su 142 (il 28 %) |
| caselle della maestra: al suolo · terra mossa · ponte · viadotto · galleria | 64,3 % · 30,0 % · 5,7 % · 0 · 0 | 62,3 % · 23,0 % · 5,5 % · 3,7 % · 5,5 % |
| caselle della maestra da sola | 81,5 % · 13,1 % · 5,4 % · 0 · 0 | 67,4 % · 18,0 % · 5,3 % · 3,4 % · 5,9 % |
| caselle della ferrovia: al suolo · terra mossa · ponte · viadotto · galleria | 47,9 % · 46,4 % · 5,6 % · 0 · 0 | 44,5 % · 30,2 % · 5,2 % · 8,4 % · 11,6 % |
| curve della ferrovia (raggio 6) · gomiti | 232 · 0 | 95 · 0 |
| perché una maestra non c'è (oltre alle contrade senza nodo) | una svolta nell'acqua 20, l'acqua sopra la sede accanto a un nodo 5, un ponte troppo lungo 1 | i nodi troppo distanti in quota 48, una svolta nell'acqua 27, l'acqua sopra la sede 22, un confine della ferrovia che non si divide 16, un viadotto troppo lungo 14, un incontro che non regge 5, una galleria troppo lunga 1 |
| perché una ferrovia non c'è | un incontro che non regge 13, una svolta nell'acqua 12, l'acqua sopra la sede 10, i nodi troppo distanti 5, un ponte troppo lungo 1 | i nodi troppo distanti 66, una svolta nell'acqua 20, l'acqua sopra la sede 9, un incontro che non regge 7 |
| la via (`grid`): confini posati · rifiutati (pendenza, ponte, pezzi senza appiglio…) | 1 717 · 311 | 905 · 1 402 |

«Al suolo» è la sede alla stessa quota intera del suolo; la prova di T679 contava «in piano» anche mezzo livello di scarto (per questo lì
la ferrovia nei colli era in piano per il 75-84 %). Nelle colline non serve né un viadotto né una galleria, come prevedeva lo studio; la
maestra da sola è nei numeri della prova, che misurava ogni tipo da solo (87-100 % nei colli, 57-86 % nel Far West); con la ferrovia che
prende i confini prima ne perde qualcuna nel Far West, dove il confine che le serve è della ferrovia su un viadotto o in galleria e non
si divide. Dove ne divide la sede prende il profilo della ferrovia, più dolce del suo: per questo con la ferrovia ha più terra mossa. La
ferrovia ne fa meno della prova (95-100 % e 50-75 %): qui ogni nodo e ogni curva sono in piano per sei caselle da ogni parte, una svolta
non sta nell'acqua, e dove due tratte si incontrano hanno la stessa quota: sono i vincoli che fanno della linea una cosa che si può
posare. Nel Far West le vie di una città su un terreno a
terrazze si spezzano sui dirupi; nel gioco, con le opere del mondo (T734, [Le opere](#le-opere)), vi si posano anche i viadotti, le gallerie e i ponti alti.

Le carte sono in [`lab/reti/grafo/`](../../lab/reti/grafo/), le uscite intere in `lab/reti/misure/grafo-*.txt` (`grafo-strada-sola.txt`: la maestra da sola).

**Le opere nel gioco** (T734, `npx vite-node lab/scripts/reti-opere.ts -- far-west --semi 1337,2024,7`: il grafo del gioco, la ferrovia e
la maestra di riferimento, le contrade col nodo entro otto luoghi dalla partenza come nello studio): la maestra fa 12 tratte su 23, 9 su
12 e 6 su 15, al suolo il 50-82 %, terra mossa il 15-30 %, viadotti fino al 5,7 %, gallerie fino al 14,3 %; la ferrovia 3 su 12, 2 su 7 e
0 su 6 (gallerie il 16-20 %). Nei colli, dove un fiume largo incontra una via che può salire, i ponti alti (sei e nove caselle nei semi
42 e 1337). La prova nel browser (l'universo del Far West del seme 1337 coi due tipi, [`prepara.ts`](../../lab/banco/opere/prepara.ts):
il portale e l'interno di una galleria, l'impalcato, il passaggio sotto, il ponte alto a nuoto) è in [`lab/banco/opere/`](../../lab/banco/opere/README.md).

**Le vie del campo** (T744, `npx vite-node lab/scripts/reti-campo.ts -- colline|far-west|costa|prova-colline|prova-terrazze|prova-costa
--semi 8 [--foto <cartella>]`; la ferrovia e la maestra di riferimento fuori griglia, le vie di città sulla griglia): sugli otto semi dei
rilievi di prova lasciano i confini 245 tratte su 533 fatte nelle colline (266 pezzi d'arco, 151 rettilinei di sbieco), 280 su 529 sulle
terrazze, 159 su 354 sulla costa; sul rilievo del gioco 60 su 167 nelle colline, 60 su 117 nel Far West (53 caselle di linea su viadotto,
50 in galleria), 4 su 10 nell'arcipelago. In tutti: nessun criterio rotto. Le tratte fatte sono quante coi confini soli o di più (colline,
seme 1: la ferrovia 27 su 30 e la maestra 20 su 50 in tutti e due i modi). Il banco, con l'universo della prova a due schede e le sue
schermate, è in [`lab/banco/fuori-griglia/`](../../lab/banco/fuori-griglia/README.md).

**Le sedi nei luoghi** si misurano su un universo sul disco con `lab/scripts/reti-luoghi.ts`, e la prova nel browser (due schede in
multigiocatore su una copia di `neapolis` coi tipi scritti a mano, le schermate per il punto di controllo dell'autore) è in
[`lab/banco/reti-luoghi/`](../../lab/banco/reti-luoghi/README.md). La riva, i suoi posti e la presa dei canali nel browser (un universo delle colline coi tipi scritti a mano,
[`prepara.ts`](../../lab/banco/reti-fiumi/prepara.ts)) sono in [`lab/banco/reti-fiumi/`](../../lab/banco/reti-fiumi/README.md).

**I posti** si misurano con `lab/scripts/reti-posti.ts` (quante cose, di che genere, nessuna fuori dal marciapiede), e la prova nel
browser (un `neapolis` nuovo col viale e le vie nella riserva, le schermate, i frame con `misura-frame.mjs --punto`) è in
[`lab/banco/reti-posti/`](../../lab/banco/reti-posti/README.md).

**La terra già vista** (T733, `npx vite-node lab/scripts/reti-terra-vista.ts -- universes/<nome>`, su una copia di `sidera` della run 4
coi due tipi scritti a mano da [`prepara.mjs`](../../lab/banco/terra-vista/prepara.mjs); l'universo non si scrive): 107 luoghi di prima,
75 strutture; suolo libero l'86 %; lati per stanza libera da 0 a 6: 77 · 64 · 37 · 33 · 27 · 16 · 174; **19 cantieri** (11 tratte della
maestra, 8 confini di via), 15 con la sezione stretta e 1 per un giro, 66 luoghi rivisti; 1888 caselle di via, 704 di bordo che
continuano fra due luoghi di prima; **nessuna struttura toccata, nessun livello né casella cambiati fuori dalle fasce, nessun luogo
staccato**; il rilievo con l'apertura in 60-70 s, le decisioni in 20 s. La prova a due schede è in
[`lab/banco/terra-vista/`](../../lab/banco/terra-vista/README.md).

## Che cosa non c'è ancora

- **Nessun universo ha tipi di rete**: il seme non ne ha, quindi nessun mondo ha ancora una sede (le prove usano i tipi di riferimento
  scritti come moduli di un universo di prova).
- **Il Cartografo non dice ancora `grid`**: il campo è letto e controllato, ma lo schema e la guida della Genesi degli ambienti lo
  avranno con la Genesi delle reti (C10), che sa se il mondo ha una griglia.
- **I posti**: le regole scritte dalla Genesi delle reti (C10); i posti `wall` (sul muro di una galleria: le opere ci sono, i loro posti no); gli oggetti
  dell'anello di un complesso che dà su una sede spariscono ancora coi suoi vani (non sono posti); una via lunga
  cambia nome al confine di una regione (o di una contrada fuori dalle regioni).
- **Le porte dei lotti non guardano il fronte**: i fronti sono calcolati, ma le case di un ambiente tengono la porta dove la disegna il
  loro programma.
- **Un distretto a programma** (che cosa è ogni luogo deciso da un programma sul foglio del distretto) e gli impianti (C20): oggi i ruoli
  e i blocchi li tira il seme con quote fisse (`DISTRICT_SHARES`).
- **Dopo i fiumi** (ADR-0397): la riva dei laghi; il sentiero della riva dove il fiume cade oltre il gradino (I3:
  la riva sta sul suolo com'è e ne ha il salto).
- **Dopo i canali** (ADR-0401): le chiuse fra due peli (`junction` resta un rifiuto); un canale di rango più basso di una via (la via tiene il
  nodo e il canale vi passa sotto senza opera); una via che finisce nel nodo della darsena resta sull'impalcato; nessuno si lega alle bitte da sé.
- **Dopo le opere** (ADR-0400): le opere tessute dal set dell'universo (oggi le disegna il kernel coi colori della tavolozza); le persone sugli
  impalcati e negli scavi (la rete del luogo vede il terreno); una cosa posata su un impalcato cade a terra; un ponte basso resta dove la via
  non può salire, e lì una barca non passa; la quarta via sulla terra vista resta spenta (ADR-0403).
- **I tipi degli universi** (`genesis.nets`, i tipi del seme per ambientazione, a mondo acceso, `--rigenera reti`) e le primitive per Lua
  (`world.border`, `world.net_*`): C10.
- **Dopo la terra vista** (ADR-0403): solo la terra vista **prima delle reti** (un tipo aggiunto dopo non entra nei luoghi nati con le
  reti di allora); le tratte chieste da Lua (`world.net_ask`) restano tenute e non tracciate; un ponte basso sulla terra vista ferma
  le barche; le transenne le disegna il kernel (non sono un modello della libreria); i posti di un luogo rivisto si arredano quando tutti
  i suoi cantieri sono finiti; nessuna demolizione, nemmeno del master (D1 B non è scelta).
- **Dopo il sottosuolo** (ADR-0404): gli scavi li disegna il kernel coi suoi colori (il set dell'universo li vestirà); la pendenza
  «sempre in discesa» delle fogne; le persone nelle gallerie (la rete del luogo vede il terreno); i nomi delle stazioni; le luci; l'allaccio delle cantine delle case; niente sotto la terra già vista; una stazione le cui bocche non trovano posto
  (acqua, un lotto, un ponte) si raggiunge solo dalle gallerie; miniere e dungeon (C14).
- **Dopo le reti aeree** (ADR-0405): nessun sostegno nei nodi (la campata attraversa il quadrato del nodo); i sostegni tessuti dal set
  dell'universo (li disegna il kernel); la rete di un luogo visto non sa dei sostegni (li sa la collisione); i varchi dei blocchi non sono fra
  quelli che un sostegno evita; un viaggio si ferma dove un luogo non è caricato.
- **Il profilo migliore**: il mezzo fra i due inviluppi è dolce ma non è quello che muove meno terra; una sede che corre lungo una riva
  ha metà della sezione sull'acqua (nel luogo è terra: le caselle della sede sull'acqua, fuori da un ponte, prendono il terreno della loro fascia).
- **Dopo le vie del campo** (ADR-0413): una via non entra nella terra vista prima delle reti (lì la tratta resta sui confini, con la
  scala e i cantieri), e un tipo aggiunto dopo non entra nei luoghi già scritti; nessun posto né arredo lungo una via (né cartelli né
  lampioni fuori città); una via non si divide con un'altra rete; solo otto direzioni e archi di un ottavo di cerchio; nessun incrocio fra
  due vie fuori da un nodo (né passaggi a livello né bivi in campagna); le stazioni e le fermate solo sui confini; le reti sopra e sotto il
  suolo restano sui confini; il Cartografo non sceglie dove passa una via (la traccia il kernel dal suolo).
