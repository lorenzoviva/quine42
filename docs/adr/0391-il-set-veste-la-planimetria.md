# ADR-0391 — Il set veste la planimetria: le stanze a pareti e i nuclei composti dal kernel, il collaudo su ogni piano, il rientro sicuro

Data: 2026-12-18 · Stato: accettato (task T724 del backlog, tappa C2 della catena delle scale) · Completa: ADR-0386 (la planimetria nel
kernel, a programmi), ADR-0297 (il complesso nel gioco), ADR-0295 (il set strutturale), ADR-0380 (gli edifici troppo piccoli), ADR-0388
(i varchi larghi quanto una persona), ADR-0314 (il sottosuolo del complesso), ADR-0359 e ADR-0362 (l'arredo dei complessi)

## Contesto

Con ADR-0386 la planimetria di un complesso (le unità di ogni piano, le loro stanze, le porte col tipo) è nel kernel, ma niente la tesseva:
il dentro di un edificio lo decideva ancora l'onda, vano per vano. È ciò che l'autore ha visto il 5/12 in `neapolis`: metà dei vani costruiti
celle di corridoio, «mille porte da tutte le parti», vani chiusi da ogni lato ai piani alti che il collaudo lasciava passare. Lo studio di
T680 ([`planimetria-complessi.md`](../design/planimetria-complessi.md) § 5) ha provato nel laboratorio come il set la veste; l'autore ha
scelto che la planimetria decida **tutto il dentro** (D1 A) e che **tutti** i complessi, anche quelli già visti, la prendano al primo
caricamento, con ciò che sta dentro rimesso sul libero più vicino (D6 A). Lo studio di T696
([`catena-delle-scale.md`](../design/catena-delle-scale.md) § 7.4, § 8.2 riga C2) ne ha fatto la tappa C2 e ha chiesto il **rientro sicuro**
come primitiva piccola del kernel. Dopo il 6/12 sono arrivati i varchi di 14 voxel (ADR-0388: una persona del mondo passa una porta) e gli
edifici troppo piccoli (ADR-0380: annessi, vani fusi, terrazze), che questa tappa rispetta.

## Decisione

1. **La planimetria si tesse** (`buildComplexSteps`, `src/kernel/complex.ts`). Per ogni seme: la massa, la sua riparazione (`mendWays`:
   ciò che non ha una via scende a tetto o passa all'edificio accanto; ora vale per tutto ciò che segue), la planimetria (`planOf` coi
   programmi del modulo, `libraryOf`), le scale esterne senza porta tolte (`withoutBlindStairs`), **il set e le maschere della planimetria**
   (`dressPlan`), l'onda, e poi i passi di sempre. `COMPLEX_VERSION` 13: le forme tenute di prima si rifanno.
2. **Le stanze a pareti le compone il kernel** (`src/kernel/planfabric.ts`; la via B dello studio di T680). Un set dice una stanza con tre
   dei suoi tasselli di un vano, trovati **dalle facce e mai dal nome** (`planKit`): il pavimento (quattro lati aperti), il muro cieco (un
   muro, tre lati aperti), il muro con la porta (una porta, tre lati aperti). Il kernel ne legge il muro e la porta come strisce di voxel e
   compone il vano che la planimetria chiede (`roomVoxels`, `roomPattern`): il pavimento e su ogni lato niente, il muro, o la porta, in mezzo
   o **a un capo** del lato. Le facce si leggono dai voxel come per ogni tassello. Chi scrive un set nuovo scrive tre stanze, non le decine
   che una planimetria può chiedere; i corridoi a celle non servono più.
3. **La tromba delle scale ha le porte che la planimetria dice** (`coreVariant`, otto configurazioni per segmento): la porta davanti al
   pianerottolo murata col muro accanto (l'unità lì davanti entra da altrove) e la porta **su un fianco** del pianerottolo, larga e alta come
   quella del set, col suo telaio. Sotto le porte dei fianchi il pianerottolo è profondo quanto la porta è larga da un fianco all'altro: il
   suo pavimento dove le rampe non ne lasciano (il piede del pozzo), via il capo della spina fra le rampe, la ringhiera del pozzo spostata
   oltre la porta. Così **una persona del mondo attraversa il pianerottolo** (prima vi entrava solo dritta dalla porta davanti). Ogni
   configurazione entra nel set nelle due mani: una scala è una dal piede alla cima, qualunque porta abbia ogni piano. Il giunto del
   sottosuolo posa sotto terra il segmento che scende **con le porte del pian terreno** (`downTwin`, `coresOf`).
4. **Il set di un complesso** (`dressPlan`) è una funzione pura del set del modulo e della planimetria: i motivi del set che l'onda decide
   ancora (strade, cortili, giardini, portici, tetti e terrazzi, ponti, scale esterne, il torrino), un motivo per ogni stanza a pareti che
   questa planimetria chiede, i nuclei che i suoi pianerottoli chiedono; nello stesso ordine su ogni macchina (l'onda tira fra i motivi per
   posto). Dentro gli edifici l'onda non posa più niente da sé: né corridoi, né stanze, né la scala interna, né il soppalco; e **nessuna
   scala esterna** se non dove la massa ne dice una (`MaskPlan.banned`). `bricks.ts` espone ciò che serve: `patternsOf`, `setOfPatterns`.
5. **Le maschere dalla planimetria** (`cellMasks` con `MaskPlan`): quelle dure di sempre (la lettera, il muro di confine, un tassello di più
   vani dentro la griglia e in un edificio, il recinto) e, su ogni vano che la planimetria decide, il solo motivo coi suoi lati; i desideri
   molli (le porte delle botteghe, delle scale esterne) sono della planimetria. Un vano deciso senza motivo è un seme che non regge.
6. **Dove stanno le porte.** Una porta fra due vani di stanza sta **al capo basso** del suo lato: un vano è due caselle per due coi suoi
   muri, e una porta in mezzo a un lato non lascia un muro a cui appoggiare un mobile; con tutte le porte di una stanza verso il capo basso
   resta libero l'angolo lontano da tutte, qualunque porta abbia. Una porta di un pianerottolo sta dove sta il pianerottolo; una sull'aperto
   in mezzo al lato, dove la facciata la vuole.
7. **Le scale esterne della massa portano a una porta.** La testa di una scala esterna è il vano in fila con la scala, mai uno sul fianco
   del suo pianerottolo (`readStorey`). Dove non è già la porta della sua unità è la porta di quel pianerottolo, come quella di un terrazzo
   (tipo `terrace`: il controllo degli ingressi la conta a parte); su una parte comune è un ingresso dell'edificio. Mai in un bagno o in un
   ripostiglio di un'abitazione: i programmi lo evitano come una preferenza (il lato è `N` sul foglio dell'unità; un tentativo in più senza
   la preferenza prima della regola), la regola del kernel anche; una scala rimasta senza porta **non c'è** (`ComplexPlan.heads`,
   `withoutBlindStairs`: il piede e la testa tornano il suolo aperto accanto).
8. **Il collaudo su ogni piano** (`proveComplex`, `ComplexProof.storeysOut`): su una planimetria ogni vano di stanza di ogni piano è
   camminato dal corpo del kernel; un vano dove non arriva conta nel punteggio del seme come una stanza a terra fuori (prima un vano sigillato
   a un piano alto passava). `personOut` misura, senza chiederlo al seme, dove una persona del mondo non sta.
9. **La distinta e la forma.** Le stanze della distinta sono quelle della planimetria (`withPlan`: `rooms[].unit`, la funzione dove l'arredo
   la conosce, `ROOM_USES`; l'androne e il ballatoio sono ingressi, un box e i camerini nessuna finché non li porta C5). La forma porta la
   planimetria come dato semplice (`ComplexInfo.plan`, `PlanInfo`: unità, stanze, porte col tipo, terrazzi, ciò che è stato riparato): è ciò
   che leggeranno le aperture (C3), le porte vere (C4), l'arredo e la gente per unità (C5). Non si salva: ogni kernel la rifà uguale.
10. **Stanze più grandi dove l'abitazione ha vani.** I programmi del seme (`tools/bricks/plans.ts`): in un appartamento e in una casa la
    camera prende per prima il vano in più (in un vano solo un letto non sta), poi il soggiorno, le altre camere a due vani. La regola del
    kernel unisce due camere di un vano accanto. I minimi di ADR-0386 restano al 100 %.
11. **Ai client** (regola 8f, `src/session/files.ts`): `units`, `plans` e i programmi di `plans/` escono come il set e le masse: un client
    tesse il complesso che tesse il server.
12. **Gli universi di prima** (`upgradeFromSeed`, `mergePlans`): un universo che ha riscritto il manifest del suo set (una massa del suo
    Architetto, un quartiere) prende dal seme i tipi di unità e i programmi che non ha (per id, per nome) e, per ogni tipologia del seme
    che non dice i suoi piani, i programmi del seme; mai al posto di ciò che ha. I file di `plans/` arrivano come ogni file nuovo del seme.
    Un programma del seme che l'universo ha già per nome, con lo stesso file, prende le **lettere** che la voce del seme ha in più (il
    programma del pian terreno ha imparato i bassi, punto 15: una casella rimasta con una lettera che la voce non dice manderebbe il piano
    alla regola del kernel); mai una lettera che l'universo dice.
13. **Il rientro sicuro** (`src/kernel/safereturn.ts`, pura): un corpo che non è libero dov'è va sul posto libero più vicino **del suo
    piano** (un pavimento entro un gradino dai piedi), a cerchi, prima nelle regioni date; poi sul primo dei ripieghi dove è libero.
    Nel kernel: un viandante (`Kernel.safeReturnWanderer`) va sul pavimento libero più vicino o, se non ce n'è, sulla casella più vicina
    della **rete del suo luogo** (regola 10), poi dei luoghi accanto, l'origine in fondo; il suo client riparte da lì
    (`wanderer:pushed`). Le cose spostate da un viandante e quelle posate sui mobili (`safeReturnThings`): via da un muro, e a terra dove il
    mobile non c'è più. Si chiede quando un luogo è pianificato (`safeReturnIn`) e quando la forma di una struttura è pronta
    (`safeReturnAround`); mai su uno specchio, mai per chi è portato, a bordo, in arrampicata o sott'acqua, mai in un luogo non ancora
    pianificato. Le persone di un luogo si posano a ogni caricamento sui pavimenti della forma di oggi (`placeInside`): non hanno un posto
    salvato da riportare.
14. **Il ripiego.** Un set che il kernel non sa leggere così (nessuna stanza di un vano col muro o con la porta, un nucleo di un'altra forma)
    non veste una planimetria: i suoi complessi si tessono come prima (`planKit` indefinito), più spogli e mai rotti. `plan: false`
    (`ComplexOptions`, `ComplexRequest`) tesse come prima per le misure del laboratorio; il mondo non lo dice mai.
15. **Il pian terreno di un palazzo ha i bassi sulla strada** (il programma `piano-terra` del seme, `tools/bricks/plans.ts`; visto nel
    browser: in un blocco di `neapolis` un appartamento di 24 vani a terra, con una camera di 14). Un pian terreno con una sola via dalla
    scala era una sola abitazione, grande quanto la parte. Ora le abitazioni della scala e dell'androne crescono **tre giri** di vani e
    non oltre; poi altre due partono su ciò che resta, ognuna da un vano accanto alla strada o al cortile (la sua porta è lì), e crescono
    i loro tre giri; ciò che avanza lo prendono tutte. Su 24 blocchi di `neapolis`: gli appartamenti a terra oltre 16 vani da 16 a 0, la
    stanza più grande da 10 vani a 6, l'appartamento più grande di un piano da 25 a 16; ogni piano resta dei programmi.
16. **Di ogni vano di una stanza resta un quarto dei posti dove si sta** (`BAY_KEEP`, `src/kernel/furnish.ts`; `RoomsOf.bayOf`, che
    l'arredo dei complessi dà). Visto nel browser in `aurora`: i mobili di una camera di tre vani si raccoglievano nel vano in fondo, contro
    i suoi tre muri e l'uno contro l'altro (quattro pezzi in due caselle per due), finché nessun corpo ci stava più; metà della stanza
    restava libera, e un vano senza più posti si chiude senza che la guardia lo conti. Il collaudo di un complesso cammina l'edificio
    nudo: lo dice ora la prova dell'arredo (`tests/arredo-stanze.test.ts`: nel complesso arredato il corpo sta ancora in ogni vano di ogni
    stanza). Nei tre complessi di `aurora`: i vani chiusi dai mobili da 3 a 0 su 215, i mobili da 256 a 252.
17. **La versione di ciò che fa una forma** (`server/formsEngine.ts`, ADR-0108) conta anche `complexplan.ts`, `sheet.ts` e `planfabric.ts`:
    un complesso si tesse sulla sua planimetria, e le forme tenute su disco dai mondi e dai test stanno sotto quella versione.
18. **Le cantine sono dell'edificio che sta sopra la loro scala** (`furnishComplexSteps`, `src/kernel/complexinterior.ts`). L'arredo di un
    complesso arreda un edificio alla volta su un ritaglio, col sottosuolo tolto tranne la cantina dell'edificio stesso. La scala di una
    cantina andava all'edificio **il cui riquadro** la conteneva: in un blocco il riquadro di un edificio a L contiene i vicini, e ogni
    scala finiva al primo. Sul ritaglio degli edifici giusti la cantina diventava terra, e il cammino dell'arredo non saliva più le rampe
    sopra quel pozzo: i loro **piani alti restavano spogli** (visto nel browser nel blocco di `neapolis`: 127 mobili, tutti a terra). Prima
    della planimetria ai piani si arrivava anche per le scale interne che l'onda posava, e il difetto si vedeva meno. Ora l'edificio di
    una scala è quello del suo vano nella distinta, e la cantina resta sul ritaglio che una regola la nomini o no (`over`); si arreda
    solo se una regola la nomina (`cellars`). Lo stesso blocco: 204 mobili, 124 a terra, 64 ai piani, 16 nelle cantine.
19. **Un complesso col suo interno ha tre volte il tempo di un'altra forma** (`COMPLEX_WATCH`, `src/render/forms.ts`). L'arredo è
    contato e mai cronometrato (gli stessi mobili su ogni macchina): quello di un blocco di una dozzina di edifici prende uno o due
    minuti (il blocco di `neapolis`: 15 s tessuto, 104 s arredato). A 120 s il cane da guardia dei worker lo fermava, e il blocco
    restava spoglio per tutta la visita.

## Conseguenze

- **Le misure** (`npx vite-node lab/scripts/catena-vesti.ts`, in [`lab/catena/misure/vesti.txt`](../../lab/catena/misure/vesti.txt)): nei
  tre set del seme, su ogni massa, ogni complesso si tesse al seme chiesto, **nessuna cella di corridoio**, nessun vano di stanza dove il
  corpo non arriva né a terra né ai piani, ogni abitazione con cucina, bagno e camera e un ingresso solo, col sottosuolo dove la massa lo ha.
  La planimetria costa decine di millisecondi; il complesso costa come prima.
- **Regola 10**: la planimetria la controlla prima dei voxel (`checkPlan`), il collaudo sui voxel di ogni piano; le scale esterne non
  salgono più a un muro cieco; una persona del mondo entra in ogni stanza a terra. **Non sale le scale dei nuclei**: le rampe del set sono
  larghe 13 voxel e una persona ne vuole 14 (già così prima; lo dice `personOut`): è di chi mette la gente nelle abitazioni (C5).
- **L'arredo** legge le stanze e le funzioni della planimetria; cambia in due punti: un mobile a giro per le stanze con una funzione (i
  tetti di `FURNISH_CAPS` non si fermano ai primi piani) e un quarto di ogni vano tenuto libero (il punto 16). In una stanza di **un
  vano** entra un mobile solo dove le porte lasciano l'angolo (la guardia di ADR-0359 tiene la casella davanti a ogni porta): i mobili
  per stanza scendono, quelli per complesso restano. L'arredo per unità, le zone e la guardia dalle porte della planimetria sono di C5.
- **Il tempo di un blocco**: il blocco più grande del seme arriva arredato circa due minuti dopo che il viandante lo raggiunge (128 s nel
  browser a macchina libera; 99 s quando i piani alti restavano spogli), e fino ad allora non si vede. Mostrarlo prima spoglio, o una
  guardia dell'arredo meno cara di un cammino a pezzo, restano da fare.
- **Regola 8f**: due campi e una cartella in più fra ciò che esce (`units`, `plans`, `plans/`), dati di aspetto come il set.
- **I complessi già visti** cambiano dentro al primo caricamento (D6 A): fuori restano la massa, le tipologie, i tetti; i mobili si rifanno
  dalle regole; un mobile aperto che cambia posto perde ciò che conteneva (la sua origine è l'angolo della sua scatola).
- `KERNEL_VERSION` sale di `Z`: nessun formato cambia, un universo dello stesso contratto resta buono.

## Che cosa non fa

- **Il soppalco e la scala interna del set** non si posano più (prima li sceglieva l'onda): le abitazioni su più piani sono le **case
  intere**, la cui scala è il nucleo del loro edificio. Un'abitazione che prende i vani sopra con la scala interna o col soppalco resta da
  fare (la planimetria non dice ancora tasselli di più vani).
- **L'aspetto delle porte**: ogni porta è il vano nudo del set; le aperture dal pool sono C3, le porte vere C4.
- **La prova di una massa** (`bayErrors`) rimanda ancora all'Architetto un pianerottolo con l'aria davanti, che ora il kernel mura: è di C6.
- **Le stazioni del vuoto** restano alla regola del kernel (le loro tipologie non dicono programmi).

## Alternative scartate

- **La famiglia intera delle stanze nel set** (la via A: 48 tasselli al posto di 8): allunga ogni set e ciò che il Concilio deve scrivere.
- **Tenere per sempre i due modi di tessere per luogo** (D6 B): l'autore ha scelto A; il modo di prima resta solo come ripiego di un set.
- **Rifiutare il programma di un'unità dove una scala esterna arriva in un bagno**: lasciava alla regola una casa stretta su cinque dello
  steampunk; la preferenza, e la scala tolta dove non regge, tengono i programmi.
- **Una versione nel salvataggio per il rientro sicuro**: «il corpo non è libero dov'era» basta e non chiede un formato nuovo.
