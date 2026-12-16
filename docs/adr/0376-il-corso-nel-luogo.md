# ADR-0376 — Il corso nel luogo: i fiumi fra i fronti, il pelo nei livelli, l'acqua ferma per i programmi

Data: 2026-12-15 · Stato: accettato (task T702 del backlog, I2 dello studio [`idrografia.md`](../design/idrografia.md), § 4.3 e § 7; risposte
dell'autore del 15/12 in [`domande/T698.md`](../pipeline/domande/T698.md): D1 B, D2 A, D3 A senza sentiero, D4 A, D5 A) · Completa:
[ADR-0370](0370-il-foglio-idrografico.md) (il foglio idrografico), ADR-0256 (il rilievo vero), ADR-0358 (un pelo solo per l'acqua ferma),
ADR-0229 (l'arcipelago), ADR-0250 (regola 10), ADR-0261 e ADR-0288 (i segni dei piani: i climi, la natura nella bozza), ADR-0224 (la natura
del mondo)

## Contesto

ADR-0370 ha messo nel kernel il foglio idrografico, puro: i bacini, i fiumi come catene di celle, i laghi, i fronti d'acqua di ogni luogo.
Niente nel gioco lo usava: la bozza aveva ancora i fiumi del rumore del generatore, che non hanno sorgente né foce, si spezzano, salgono sui
massicci e vengono mangiati dai programmi degli ambienti (studio T698, § 2). Questo è il secondo passo della catena I1-I8, **il corso nel
luogo**: ciò che il foglio decide a celle diventa caselle d'acqua nei luoghi nuovi, col loro pelo nei livelli e le loro rive.

Quattro cose non erano decise dallo studio, o lo erano in un modo che sulle caselle non reggeva:

- **chi disegna il corso**: lo studio lo disegnava su tutto il foglio in una volta; un luogo si posa da solo, in qualunque ordine, e deve
  avere sul bordo la stessa acqua del vicino;
- **dove cade un salto**: il prototipo lo metteva a metà fra due celle, e nel rilievo vero un quarto delle rive finiva sotto il pelo (fino
  a 21 livelli);
- **quando si fa un foglio**: campionarlo costa da 0,3 s (le colline) a 3-4 s (il rilievo vero, un arcipelago);
- **che cosa distingue un universo che ha l'idrografia** da uno di prima, prima che I4 la dia anche a quelli (col visto come un muro).

## Decisione

1. **Un universo dice di avere l'idrografia nella sua natura**: `universe.json → nature.hydro: true`, scritto dalla Genesi per ogni
   ambientazione (anche un tema scritto a mano) e fisso come il resto della natura (`repairNature` tiene solo `true`, `sameNature` lo
   confronta, i pianeti lo prendono dal loro mondo). Un universo nato prima non lo dice: resta coi fiumi del suo generatore e niente di
   suo cambia, finché I4 non gliela dà attorno a ciò che è stato visto. Il vuoto non ha acqua da instradare: in un mondo dello spazio la
   hanno i pianeti.
2. **Il corso di un luogo è una funzione pura del foglio, del luogo, dei suoi varchi e del livello della sua terra**
   (`src/kernel/course.ts`, `placeCourse`): niente legge un vicino. Il foglio dà a ogni luogo i suoi **tratti** (`placeStrands`: le celle
   di ogni fiume, ramo di delta o letto asciutto che lo attraversa, con la cella da cui arriva e quella in cui prosegue), dalle stesse
   catene da cui escono i fronti: il legame fra una cella del luogo e una oltre il lato è il fronte, con la stessa larghezza e lo stesso
   livello dai due lati. Tre regole del bordo fanno il resto:
   - l'acqua di un fiume sta su una casella dell'orlo solo in un fronte, largo quanto il fronte;
   - l'acqua di un lago sta accanto a un'altra cella solo se anche quella è del lago: la riva di un lago sta sempre nelle sue celle,
     quindi nel suo luogo, e la terra rimasta nelle celle di un lago non gli sta mai sotto (`PlaceCourse.shore`);
   - quindi la terra accanto a ogni acqua è del luogo stesso, e gli argini si posano senza leggere oltre un lato.
3. **La linea**: per i centri delle celle (Catmull-Rom, la tangente uguale dai due lati di un fronte), piegata dai **meandri** delle
   premesse (un'onda di quattro celle, larga al più `meander` e quanto il fiume permette, che si spegne ai fronti, alle confluenze, ai
   salti e accanto ai laghi), poi le caselle: sotto ogni lettura la sua, unita a quella prima **per un lato** (mai solo per un angolo:
   per i piedi è un ponte, per l'acqua uno spezzone), e attorno quelle entro mezza **larghezza** (dalla portata, `riverWidth`). La
   **sorgente** è la pozza al centro della prima cella; un **delta** i suoi rami; un fiume che si secca lascia il **letto** (sabbia, mai
   sull'acqua); dove due acque si incontrano tiene la casella la più bassa, e un lago tiene le sue.
4. **Il salto sta sulle caselle dove cade la terra**: fra due celle a livelli diversi il pelo passa dall'uno all'altro nel punto che
   meglio si adatta alla terra sotto la linea (i due livelli che la approssimano meglio). Il foglio dice che ogni casella della cella a
   monte sta al suo livello o più su: un fiume che **esce** da un luogo tiene quindi il livello della sua ultima cella fino al lato;
   quello che **entra** lo tiene finché la terra di questo luogo non cade, dalla casella dell'orlo stessa: dove il dirupo è il lato, il
   salto è sul lato. Attraverso un lato l'acqua non sale mai.
5. **I laghi**: le caselle delle loro celle sotto il loro livello, unite da una **spina** (il centro di ogni cella e i bracci verso le
   celle del lago accanto, sempre acqua: un lago è un corpo solo, e la linea di un fiume che vi finisce arriva sull'acqua); ciò che la
   spina non raggiunge per i lati non è una pozza a sé. Un **lago di pianura** (la sua conca il rilievo non l'ha) prende tutte le sue
   celle meno una riva che ondeggia col seme.
6. **I fogli a mondo acceso** (`src/kernel/hydroworld.ts`, `HydroSheets`): il foglio di un luogo si legge da `world/hydro/` senza
   fidarsi, o si fa alla prima richiesta e si scrive; il kernel lo committa alla prima pausa, come il salvataggio della partita. Un luogo
   aspetta i fogli da cui si posa (il suo e quelli dei luoghi attorno): **il primo foglio di una fascia si fa subito** (niente del mondo
   è ancora posato), come quello sotto i piedi di un viandante e quelli di una generazione senza nessuno; **quelli dopo si campionano
   nelle pause**, una riga ogni tre tick, chiesti otto luoghi prima del lato. Fatto un foglio, il rilievo dimentica ciò che aveva fatto
   dei luoghi senza di lui.
7. **La bozza dei luoghi nuovi**: il generatore sa dalla natura che le acque sono dell'idrografia e **non disegna più fiumi, stagni né
   oasi**, solo il mare e l'acqua della sua costa; legge l'acqua di ogni casella con la nuova **`world.hydro_at(x, y)`** (`{kind, level,
   frozen}`, una copia; `nil` altrove). Il kernel disegna il corso prima di chiedere la bozza e **lo posa dopo, come le isole**, qualunque
   cosa il generatore abbia disegnato: un generatore riscritto da un universo ha i suoi fiumi lo stesso. Il mare tiene le sue caselle.
8. **Il pelo nei livelli**, in tutte e due le nature, da un punto solo: `Relief.still`, che per l'acqua dell'idrografia dà il pelo della
   casella (un fiume scende: non è una massa d'acqua ferma), e `Relief.course`, che dice se l'acqua di una casella è la sua.
   - **Rilievo vero**: `genRelief` è la terra del generatore (`genLand`, che è ciò che l'idrografia stessa legge) col corso posato
     (`courseRelief`): il pelo e il letto sulle caselle d'acqua, **l'argine** (la terra accanto non sta mai sotto l'acqua) e **la valle**
     (dove stava oltre un gradino scende a un gradino sopra: una riva su cui uscire), tranne lungo una **gola** (il letto scavato oltre
     un gradino sotto la terra più bassa della cella), che resta muro. Quelle caselle (`ChunkReliefData.flow`) non entrano nelle masse
     d'acqua ferma, e né il rammendo delle buche né l'allineamento dei varchi le sposta.
   - **Colline**: `HydroHills` avvolge le colline: sui luoghi dove l'idrografia ha qualcosa da dire, il pelo sulle caselle d'acqua e la
     terra alzata fino all'acqua accanto, due livelli in meno a casella per quattro caselle (`leveeOf`, dai corsi del luogo e degli otto
     attorno: è il solo punto in cui un luogo guarda i vicini, e guarda il foglio, non ciò che è caricato); la valle la fa `worldLevels`,
     come per ogni acqua. Il pelo è appuntato anche nelle colline (`stillAt`, `stillHeld`): non dipende più da ciò che è caricato.
9. **Ai client sottili** non arriva nessun foglio: il server manda i livelli dei luoghi su cui l'idrografia ha posato qualcosa negli
   stessi campi del rilievo vero (`ChunkView.relief` e `bed`, letti con `readRelief`), anche nelle colline, e lo specchio li legge con lo
   stesso `HydroHills`.
10. **Le caselle dell'idrografia sono ferme per i programmi degli ambienti** (`LayoutOptions.water`, come l'orlo e il lotto di un
    blocco): un borgo non mangia più un fiume. Il bordo del lotto di un blocco non lastrica l'acqua, e nessun lotto di blocco (una
    struttura Gargantuesca, un complesso) si prende dove il foglio ha acqua (`blockFree`).
11. **Il segno `hydro` nei piani** (`ChunkPlan.hydro`), scritto dal kernel su ogni piano che fa in un mondo con l'idrografia. Un piano
    senza resta sulla bozza su cui è nato (`draftOfBefore`, `draftBefore.hydro`: al generatore la natura non dice l'idrografia e
    `world.hydro_at` non dice niente), senza corso posato né caselle ferme.
12. **La partenza resta sgombra**: nessun fiume si allarga sulle caselle che il kernel tiene libere attorno all'origine di una fascia
    (`START_TILES`); la linea non le attraversa mai, perché il foglio ne tiene le celle.
13. **Il letto non è mai un velo d'acqua**: sotto un ruscello sta tre livelli più giù del pelo, un livello in più per ogni casella di
    larghezza, al più `RIVER_DEEP` (`riverDepth`); un lago ha la profondità della sua conca, mai meno di `LAKE_SHORE` alla riva e un
    livello in più a casella verso il largo (la distanza è delle celle, uguale dai due lati di un bordo), al più `LAKE_DEEP`; un lago di
    pianura scava al più un livello oltre la profondità che il foglio gli dà. Nel rilievo vero il letto si vede attraverso l'acqua:
    a un livello solo un lago era pietra bagnata, non acqua (visto nel browser).
14. **Un mondo nato con l'idrografia è un altro mondo** per i piani: la firma del mondo (`worldSignature`, ciò che lega un piano
    registrato al suo mondo) prende una `h` dove la natura dice `hydro`. Coi modelli locali la Genesi dà lo stesso titolo del mondo
    d'esempio che sta sotto la schermata della Genesi: senza, i luoghi che quel mondo aveva pianificato prima restavano senza il segno
    `hydro`, sulla bozza di prima, e tagliavano i fiumi nuovi a ogni loro lato (visto nel browser).
15. **La versione**: `Z` sale (0.13.54; integrato come 0.13.57, dopo ADR-0373 e ADR-0374). Gli universi della stessa `X.Y` restano buoni: chi non dice `nature.hydro` non cambia in
    niente; il generatore del seme cambia testo e chi non l'ha riscritto lo riceve al prossimo caricamento, con la stessa bozza e lo
    stesso rilievo dove il mondo non ha l'idrografia.

## Conseguenze

- **I criteri reggono**: su mondi fatti apposta (`tests/idrografia-corso.test.ts`) da ogni casella d'acqua una via scende, per caselle
  d'acqua unite di lato a livelli che non salgono mai, fino a dove l'acqua arriva (il mare, il lato del foglio, un lago salato, dove un
  fiume si secca): nessuno spezzone, nessun livello che sale; le caselle di fiume sull'orlo sono quelle dei fronti; la riva di un lago sta
  nelle sue celle. Nel kernel (`tests/idrografia-mondo-colline.test.ts`, `-rilievo.test.ts`) un universo nuovo delle colline, un Far West
  e un arcipelago hanno fiumi dalle sorgenti al mare attraverso molti luoghi, con le stesse bozze, le stesse caselle e gli stessi livelli
  in tre ordini di caricamento.
- **Il visto non cambia** (criterio 16): un universo che non dice `nature.hydro` non ha fogli e ha la bozza di prima; un piano senza il
  segno, aperto in un mondo che ha l'idrografia, ha la bozza, le caselle e i livelli che aveva.
- **Il fronte cambia in un caso solo rispetto a ADR-0370**: un fiume che nasce da un lago ha sempre il suo legame col lago (prima solo se
  il lago versava almeno mezzo ruscello). Nessun foglio era ancora scritto in un universo: la versione del foglio resta 1.
- **Il primo foglio ferma il mondo una volta**: 0,3 s nelle colline, 2,7 s in un Far West, 3,7 s in un arcipelago, al primo luogo di un
  universo nuovo; poi è scritto. I fogli dopo costano una riga ogni tre tick (nel rilievo vero qualche millisecondo di Lua a riga).
- **Il generatore non disegna più l'acqua interna dove il mondo ha l'idrografia**: niente oasi né stagni del rumore; i laghi sono
  quelli delle conche (rilievo vero) e quelli di pianura delle premesse (colline).
- **Gli ambienti che disegnano acqua propria** (il canale, il lago, la fontana) restano: è acqua del programma, livellata come prima.
- **Una struttura grande non sta più sopra un fiume**: dove il foglio ha acqua un blocco non si prende, e la struttura scende di taglia
  come quando non trova un blocco libero.
- **Visto nel browser** (`lab/banco/idrografia-corso/`, un universo nuovo delle colline e uno del Far West, Genesi coi modelli locali):
  nelle colline un fiume largo quattro caselle con la schiuma alle rive, un lago di pianura, il delta nel mare; nel Far West un lago
  in una conca, un fiume di 21 celle dal lago al mare e uno che scende a cascate (i peli 12, 11, 7, 3, 1, 0) fino alla foce: 140
  caselle di corso e 84 di riva attorno, nessuna sotto l'acqua accanto; nessun guasto, ogni piano col segno. La prova ha trovato i due
  difetti dei punti 13 e 14.
- **`nature.hydro` vuol dire «nato con l'idrografia»**, non «ha l'idrografia»: I4, che la dà agli universi di prima, non deve
  scriverlo né ricavarlo, o le chiavi dei piani registrati cambiano (punto 14) e il rilievo vero, che non sa ancora quali luoghi sono
  di prima, poserebbe il corso sul visto.
- **Non provato**: lo specchio di un mondo di molti e un pianeta nel browser (li provano i test: i livelli sul filo, un pianeta delle
  colline, uno gelato); i fogli dopo il primo a mondo acceso oltre i test (il lato di un foglio sta a 24 luoghi dall'origine); un
  generatore riscritto da un universo vero; l'acqua che scorre (`water.ts`, un `flow`) accanto a un fiume dell'idrografia (I5); quanto
  spesso una rampa della rete porta una riva sotto il pelo.
- **I limiti di oggi**: la valle è un gradino solo (oltre, la riva resta muro); la riva di un lago di pianura segue le caselle, a
  scalini; un lago di conca è già fondo alla riva dove la conca è ripida.
- **Ciò che resta della catena**: la regola 10 coi fiumi (I3: le cascate, i guadi, le passerelle; oggi due acque a livelli diversi si
  uniscono come prima), il visto come un muro per gli universi di prima (I4), la corrente (I5), le premesse dalla Genesi e i nomi (I6),
  le reti (I7), la rigenerazione (I8).
- **Scartato**: disegnare il corso su tutto il foglio e ritagliarlo (un luogo dipenderebbe dal foglio intero e i fronti non sarebbero
  quelli di `placeWater`); il salto a metà fra due celle (le rive sotto il pelo dello studio) o sempre sul lato per i legami fra due
  luoghi (l'acqua alta sulle prime caselle del luogo a valle); l'acqua di un lago fin sul bordo delle sue celle (la riva di un lago in un
  altro luogo, e un argine che legge il vicino); allagare ciò che sta sotto il pelo invece di alzare la riva (una piana intera sotto un
  livello d'acqua); campionare il primo foglio nelle pause (il mondo senza luoghi per secondi); un campo nuovo sul filo per le colline
  (i due del rilievo vero bastano); una funzione del generatore per casella come sola via (un generatore riscritto perderebbe i fiumi).
