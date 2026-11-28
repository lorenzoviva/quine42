# ADR-0284 — Lo scavo del layout: fossi, trincee, strade incassate

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T550 (C6 di [`docs/design/terreno-ricco.md`](../design/terreno-ricco.md), § 3.2 B e § 7; la risposta 3 dell'autore in
  [`docs/pipeline/domande/T509.md`](../pipeline/domande/T509.md))
- **Estende**: ADR-0250 (la rete e la regola 10 dei gradini), ADR-0094 (l'acqua che scorre), ADR-0271 (il rientro dei terreni), ADR-0225
  (i segni dei piani nuovi)

## Contesto

L'autore ha chiesto un Paesaggista che sappia anche togliere terreno. Lo studio di T509 ha proposto tre vie e l'autore ha scelto (D3): il
rientro per strade e marciapiedi (solo aspetto, sotto un livello: ADR-0271, T548), **lo scavo del layout per fossi e trincee**, niente
programma del Cartografo. Lo scavo è un dislivello vero, che il corpo, la rete e l'acqua sentono: per questo tocca la regola 10 e va tenuto
dentro il gradino.

## Decisione

1. **Un campo del terreno**, `TerrainDef.cut`: quanti livelli interi (1 o 2, `CUT_LIMITS`, un quarto di casella ciascuno: mai oltre un gradino)
   scendono le sue caselle dove il layout di un luogo nuovo lo scrive. Si legge senza fidarsi (`readCut`: arrotondato, tenuto nei limiti, 0
   nessuno; `src/kernel/cut.ts`, puro e leggero); il validatore dei manifest lo vuole intero fra 0 e 2, solo sul suolo che si cammina e mai
   sul suolo di base `g`, il livello del mondo (`cutErrors`); `cutOf` lo dà al kernel. Alla Genesi è facoltativo nello schema dei terreni del
   Cartografo (`cutField`), un fosso 1, una trincea o una strada incassata 2, mai a `g` né a `p` (le vie di ogni luogo: la loro profondità è
   il rientro del loro nome); il master lo può scrivere nel manifest, anche a `p`.
2. **Solo nei piani col segno** `ChunkPlan.cuts: true`, che il kernel scrive su ogni piano che fa (come `swim`, `climates`, `streets`,
   ADR-0225, ADR-0261, ADR-0271: anche quelli dei blocchi, del riempitivo e del mare aperto): un piano di prima tiene i suoi livelli, perché
   le sue cose e le sue modifiche stanno dove stavano. Nessuna riparazione dal nome: lo scavo cambia i livelli, quindi solo ciò che il
   terreno dice (nessun universo sul disco ha un terreno che si scavi).
3. **Entro il gradino per costruzione** (`cutLevels` in `src/kernel/network.ts`, puro): ogni casella camminata del codice che non è ferma
   (il bordo, che il luogo accanto incontra; i lotti, anche quello di un blocco; l'acqua; ciò che non si cammina) scende di quanto il suo
   terreno dice, ma mai sotto un gradino da un vicino aperto a cui era unita (camminata o nuotata, entro un gradino prima dello scavo); il
   minimo si trova alzando casella per casella ciò che è troppo fondo per i vicini, mai sopra dov'era. Così **ogni coppia di caselle che un
   corpo camminava resta entro il gradino**, ciò che i gradini univano resta unito e nessun dislivello nuovo si vede: un fosso che scende il
   pendio più ripido (un gradino a casella) è trattenuto dall'alto e non si scava, uno di traverso a un pendio si scava di meno; accanto a un
   dirupo che non univa, si scava quanto dice. L'asprezza del luogo resta quella del suo rilievo, prima dello scavo.
4. **La terra mossa come le rampe**: la rete scava per prima (`PlaceGround.cut`), poi unisce sui gradini; `Network.cut` è lo scavo da solo,
   `Network.moved` lo scavo e le rampe, che diventa `Chunk.ramps` e va ai client sottili come le rampe (`ChunkView.ramps`, `readMoved`: nessun
   campo nuovo sul filo). Derivata dal piano, mai salvata; il modellino la mostra. Una rampa che passa da un fosso ne può riprendere la terra.
   Una casella che cambia codice tiene la terra mossa finché il luogo non si posa di nuovo, come per le rampe; la terra mossa non si
   aggiunge mai all'acqua (`addMoved` col filtro in `placeLevels`).
5. **L'acqua riempie il fosso che scende sotto la sua superficie** (un canale): il suolo dell'acqua di una casella scavata è quello del suo
   luogo (`WaterWorld.ground` con `cutGround`), e quando un luogo si posa il kernel sveglia l'acqua che scorre dove una casella scavata sta
   sotto la superficie dell'acqua che si nuota accanto (`fillCut`; non su uno specchio). L'acqua scorre come in uno scavo (ADR-0094): la
   casella diventa acqua (`setTile`, `edits`), il piano tiene l'acqua e ciò che era (`water`), il lago scende di ciò che ha dato, il mare no;
   un fosso riempito sta alla superficie della sua acqua.
6. **Il rientro**: un terreno che si scava non prende il rientro del suo nome (il fosso −0,18 di ADR-0271): la sua profondità è lo scavo; ciò
   che il terreno dice di `inset` vince.

## Conseguenze

- Misurato con `lab/scripts/rete-gradini.ts --griglia 6 --scavo N` (169 luoghi pianificati uno per uno, gli stessi a ogni corsa): il sentiero
  del seme incassato di N livelli dovunque il layout lo scrive, il caso più duro (i sentieri sono le vie della rete e arrivano ai varchi),
  prima (un kernel che ignora il campo) e dopo; i numeri in [`lab/terreno-ricco/misure/scavo.md`](../../lab/terreno-ricco/misure/scavo.md).
  Col rilievo collinare nessuna coppia di caselle aperte oltre il gradino prima e dopo, la stessa raggiungibilità casella per casella,
  nessuna rampa; delle 3 927 caselle del sentiero il 62 % scende di due livelli, il 7 % di uno, il 31 % resta (sul bordo o su un lotto).
  Col rialzo di otto livelli e col rilievo vero le coppie oltre il gradino cambiano di poco (2 835 → 2 838, 4 061 → 4 051) perché la rete
  posa le rampe sui livelli scavati, quindi altrove; mai per lo scavo: le coppie che lo scavo da solo avrebbe portato oltre il gradino
  (`cliffs` dello script) sono zero in ogni caso. Nel browser il sentiero del seme incassato diventa un canale dove corre accanto agli
  stagni e una strada incassata asciutta altrove (le foto nel rapporto).
- Il seme non cambia: nessun suo terreno si scava; le mesh dei luoghi sono le stesse.
- Contratto: aggiuntivo (kernel 0.11.5). Un terreno senza `cut` e un piano senza segno sono come prima.
- Non fatto: un programma del Cartografo che scrive lo scavo (la C, che l'autore non ha voluto), un fosso più fondo del gradino (col rilievo
  vero lo farebbe la rete con le sue rampe), gli automi di D3 (`flow`, che legge il rilievo e gli scavi, non lo scavo del layout), un
  terreno del seme che si scavi.
