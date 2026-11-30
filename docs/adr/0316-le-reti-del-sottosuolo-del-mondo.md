# ADR-0316 — Le reti del sottosuolo del mondo: le linee e le dorsali del kernel, il pezzo di ogni blocco, la regola per rete

- **Stato**: accettato
- **Data**: 2026-11-30
- **Task**: T613 (U3 della catena dello studio [`docs/design/sottosuolo-a-blocchi.md`](../design/sottosuolo-a-blocchi.md), § 7; D2 **A** di
  T598: la regola per rete come per i luoghi, le linee disegnate dal kernel sulla scala del mondo come le strade larghe)
- **Estende**: ADR-0314 (il sottosuolo del complesso), ADR-0271 (le strade larghe), ADR-0130 (le mancanze)

## Contesto

Con ADR-0314 ogni blocco basta a sé (D2 B): le fogne si scavano dalla scala di servizio del blocco, la metropolitana dalla sua stazione, ciò
che nessuna scala raggiunge resta terra; le cuciture stanno al mezzo dei lati dove arriva una strada e la linea esce ai due capi della sua
fila, ma nessuno dice dove passano le reti del mondo, e ogni blocco prova la sua metropolitana. Lo studio (§ 5, punto 9) chiede una regola
**per rete**: uno spazio sotto terra raggiunto dal pian terreno del suo blocco **o**, per una cucitura, da un blocco vicino che lo è, con le
linee della metropolitana e le dorsali delle fogne disegnate dal kernel sulla scala del mondo e date ai blocchi.

Due complessi vicini non si toccano: fra i loro lotti c'è l'anello dei luoghi (4 caselle fra due lotti, 6 fra due blocchi), terreno del luogo
che nessuna forma disegna, e il cammino di una forma prende ciò che le sta fuori per il suolo del luogo. Una galleria che passa da un blocco
all'altro vuole voxel sotto quell'anello (la **cucitura** vera e propria) e un cammino che passa da una forma all'altra sotto terra: è un
lavoro a sé, da vedere nel browser.

## Decisione

1. **Le reti del mondo** (`src/kernel/undernet.ts`, pure, dal seme): una **linea** corre lungo una fila di luoghi (asse 0, i luoghi di un
   `cy`) o una colonna (asse 1, di un `cx`), una ogni `UNDER_NET[rete]` luoghi, la prima dal seme (`lineAt`): le **dorsali delle fogne** ogni
   due, le **linee della metropolitana** ogni quattro. Come le strade larghe, è il mondo che dice dove passano; il blocco ne fa i vani.
2. **Il pezzo di un blocco** (`underPiece`): i lati del suo blocco che una dorsale attraversa (una linea per una delle sue file lo lascia a est
   e a ovest, per una delle sue colonne a nord e a sud) e l'asse della linea della metropolitana che lo attraversa, solo sotto un blocco di
   2 × 2 (D4 A: il lotto di un luogo non ha la metropolitana), girati nel verso della forma (`localSide`, come `toLocal`). Un blocco di 2 × 2
   ha sempre le quattro cuciture delle fogne; un lotto quelle delle dorsali che lo attraversano, nessuna in un caso su quattro (lì la rete non
   arriva: niente fogna, e non è una mancanza). Dove due linee della metropolitana si incrociano nello stesso blocco il pezzo ne prende una
   (dall'hash del blocco) e dice che l'altra rinuncia (`metro-crossing`): il programma fa una linea per blocco.
3. **Il pezzo nell'id del modello** (`complexModelId(…, piece)`: `~u<codice>`, `pieceCode`, `readPieceCode` senza fidarsi): due luoghi con un
   altro pezzo indossano due forme; la richiesta della forma porta il pezzo (`ComplexRequest.net`) ed è nella sua chiave. Solo per una massa
   col sottosuolo: gli altri complessi tengono il modello di prima. La voce della libreria e l'interno dello Scenografo sono del complesso senza
   pezzo (`complexBaseId`): le stanze sono le stesse, si arreda una volta per massa. Il kernel dà il pezzo quando il luogo posa il complesso
   (`Kernel.complexPiece`, dal blocco del piano e dallo `yaw` della forma): il mondo, uno specchio e i test lo calcolano uguale.
4. **La griglia dal pezzo** (`preparedUnder(m, f, ask, letters)`): le cuciture delle fogne **solo sui lati del pezzo**, al mezzo, dove arriva
   una strada (su un lotto senza strade il vicolo da una cucitura all'altra, girando per il primo lato del suo asse), nessuna dove nessuna
   dorsale arriva, e sono le sole uscite della fogna (mai un angolo del vicolo al bordo); sul −2 i **candidati della linea** lungo il suo asse
   (`h` lungo x, `v` lungo y), solo dove una linea passa: il programma posa la stazione lungo quell'asse e la linea fino ai due capi. Le lettere
   del mondo vanno solo a un programma che le dice fra i suoi valori (`programLetters`): uno di prima ha la griglia di prima. Senza pezzo (un
   banco, un test, un mondo senza i suoi complessi) tutto è come prima: le cuciture dove arriva una strada, la metropolitana lungo x sotto un
   blocco. I programmi del seme (`tools/bricks/undermassing.ts`) hanno la stazione per i due assi.
5. **La regola per rete**: il pezzo può dire le cuciture che il blocco accanto raggiunge (`fed`: delle fogne per lato, della metropolitana
   per lato e per vano). Il kernel le scrive con le loro lettere (`u`, `n`), il programma ne fa la rete come da una sua scala (una fogna senza
   la scala del blocco, una galleria senza la sua stazione), e il grafo (`underTops`), il collaudo e la **regola delle cantine del mondo**
   partono di lì come dalla strada: i pavimenti di quelle cuciture (`fedFloors`, un corpo dentro dal bordo) vanno a `groundOfForm` con la base
   (ora anche sotto il suolo, `cellarGround`) e a `walkIn` (`also`), nel collaudo e nella forma del mondo (`ComplexInfo.under.fed`). **Il mondo
   non ne dà ancora nessuna**: ne darà una solo dove una cucitura unisce davvero due blocchi sotto l'anello (il passo che manca, U3b); fino
   ad allora ogni blocco basta a sé, come D2 B, e la regola è provata offline.
6. **Le mancanze dove una rete rinuncia** (ADR-0130, compito `complex.under`, dello Scultore come le masse): ciò che il pezzo offriva e il
   complesso non ha scavato (`ComplexInfo.renounced`: `sewer`, nessuna scala né cucitura raggiunge la dorsale; `metro`, la linea non trova la
   stazione; `metro-crossing`) e un sottosuolo che non regge, una volta per forma, quando è pronta, sul server o da soli, mai in uno specchio.
7. Il costruttore sale a `COMPLEX_VERSION` 5; kernel **0.13.4**: le forme dei complessi si rifanno col pezzo, nessun formato su disco cambia
   (il pezzo sta nell'id del modello che il kernel ricalcola a ogni posa), gli universi del contratto 0.13 restano buoni.

## Conseguenze

- In `neapolis` la metropolitana sta solo sotto i blocchi che una linea del mondo attraversa (tre su quattro), lungo il suo asse; un lotto ha
  la fogna da una cucitura all'altra dove una dorsale lo attraversa, nessuna fuori. Sul lotto senza scala sua, con la cucitura est data come
  raggiunta, la fogna si scava ed è raggiunta tutta dalla cucitura; senza, non c'è e la mancanza lo dice.
- **Manca la cucitura** (U3b): i voxel della galleria e della fogna sotto l'anello fra due complessi vicini, allineati (fra due lotti le
  cuciture delle fogne stanno sulle stesse file; la linea della metropolitana di un blocco sta sulla fila della sua stazione, che il mondo
  dovrà fissare per la linea), il cammino che passa da una forma all'altra sotto terra, e il mondo che dia `fed` dove la cucitura c'è (e lo
  tolga, rifacendo la forma accanto, dove una rete rinuncia). Poi la stazione e le gallerie nel grafo del mondo e per il Narratore.
- Un blocco con un pezzo diverso dal vicino è un'altra forma: le forme dei complessi di un mondo sono al più tante quante le combinazioni
  (16 lati × 3 assi × le cuciture date), poche rispetto ai semi dei luoghi, che erano già tutti diversi.
