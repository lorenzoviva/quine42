# ADR-0367 — La casa comune di un lotto piccolo si entra: il pavimento dove si entra, l'arredo, le cose del piano

Data: 2026-12-14 · Stato: accettato (task T685 del backlog) · Completa: ADR-0043 (lotti e strutture), ADR-0134 (la casa comune del mondo),
ADR-0213 (la casa che usa la Grande), ADR-0347 (gli interni per ruolo), ADR-0289 (l'impronta della casa di un lotto piccolo)

## Contesto

Nella prova della run 4, in `astra`, l'autore ha trovato **le capsule bellissime ma non arredate, né riconosciute come edifici** (niente taglio
della camera) **e piccoline**; sul luogo «Orbita» **le brandine stavano a terra invece che nelle capsule**. Le capsule non sono le capsule del
vuoto del kernel (`dockCapsules`, il veicolo dello spazioporto, ADR-0236) né strutture della stazione: sono **la casa comune dei lotti piccoli**
di `astra` (`casa-comune-building-30aa5bf7`, «moduli abitativi di lamiera rivettata a botte», classe `building`), che il kernel mette su ogni
lotto sotto 5 caselle: i lotti di 4 × 4 delle cabine (`cabin-module`, «Cuccette di Poppa»). Misurate sulla copia di `astra` della run:

- **il ponte stava un voxel sopra il fondo** (il piano del ponte a `z` 2 sopra due voxel vuoti, i pattini solo ai lati): il pavimento del modello,
  ciò che è pieno dal fondo (`floors`), dentro era 0. Il renderer taglia una struttura solo dove i piedi stanno sul suo pavimento
  (`Kernel.structureAt`), e `interiorPoints` posa solo lì: niente taglio, nessun punto dentro;
- **il portello era chiuso**, dipinto sul muro, e si apriva solo con l'azione «Apri il portello»;
- **2,5 caselle** (la scatola della classe a 20 voxel per casella) su un lotto di 4;
- **non si arreda**: gli interni (della voce, del ruolo) erano solo delle strutture che crescono a regole;
- **le cuccette** del piano (`where: inside`, solide) non trovavano posto in nessuna struttura del luogo e si posavano accanto, per strada
  (T407); nei luoghi della stazione di uno strato che sul ponte di lamiera non disegna lotti (`block-quarter`, scritto per il terzo pianeta) si
  posavano dovunque.

I controlli dello Scultore per un'abitazione della classe `building` misuravano solo l'impronta (`smallDwellingErrors`, ADR-0289); anche la
casa dei modelli locali (`MOCK_SMALL_HOUSE_PROGRAM`) aveva una porta di un voxel in un muro di due, più stretta di un corpo.

## Decisione

1. **Una casa di un lotto piccolo si entra.** I controlli dello Scultore, per ogni abitazione della classe `building` (la casa comune, una casa
   chiesta per nome), dopo l'impronta: dalla porta (anche tolta dall'azione `open`, come `walkIn`) almeno `SMALL_STOREY` (2) caselle² di pavimento
   coperto dove sta il centro di un corpo, **sul pavimento del modello** pieno dal fondo (`enteredFloor`, `enteredErrors`, motivo `dentro:`); la
   richiesta lo dice. La casa dei modelli locali ha la porta che passa il muro, più larga di un corpo, e il corpo di 45 × 39 voxel.
2. **Un edificio che si entra si arreda** (`furnishedClass`: chi cresce a regole e la classe `building`, mai il suo generico, il casale che sta per una pompa o un chiosco da scolpire): l'interno della sua voce o del suo ruolo
   (`Forms.ownInterior`, `Forms.roleOf`), e la casa comune, che lo Scultore fa come abitazione, è `dwelling` quando la voce non dice un ruolo. Il
   kernel posa i mobili dove trova una stanza (`furnishForm`, i piani sotto 2 caselle² restano vuoti); il direttore degli interni non chiede lo
   Scenografo per la classe `building` (resta alle strutture che crescono a regole).
3. **Le cose del piano dentro**: i mobili di un interno non sono gradini di una scala per ciò che si posa dentro (`interiorPoints`: nella casa
   piccola un pezzo toglieva ogni posto); ciò che va dentro una struttura senza pavimento dentro va in un'altra del luogo con posto anche se non
   ferma un corpo (prima solo le cose solide, T407); **in un luogo senza lotti** ciò che il piano mette dentro (o sotto), ferma un corpo e non è
   nessuno **non si posa** (`homeless`): resta nel piano. Una cuccetta per strada non è di una casa.
4. **Il dato di `astra`**: `lab/scripts/capsule-astra.ts` sistema la capsula (il ponte da terra, il portello più largo al piede e disegnato
   aperto, «Chiudi il portello» lo chiude; la voce a 14 voxel per casella, 3,6 caselle sul lotto di 4, ruolo `dwelling`), nella copia della run
   e nell'universo, ognuno con il tag `prima-di-T685`.

Kernel 0.13.49: cambia il caso (gli edifici piccoli con un ruolo si arredano, le cose senza casa non si posano), gli universi della stessa `X.Y`
restano buoni.

## Conseguenze

- Nella copia di `astra`: ogni capsula a 3,6 caselle, 4 mobili del ruolo, 20 punti dentro, il taglio della camera da dentro; 5 cuccette su 6
  dei luoghi delle cabine dentro una capsula (la sesta accanto: le capsule del suo luogo sono piene); nei luoghi della stazione senza lotti
  nessuna cuccetta per strada (`lab/banco/capsule/foto/`: prima, dopo da fuori e da dentro).
- Un edificio della classe `building` con un ruolo, anche una casa in miniatura (T675), si arreda dove ha una stanza: il suo modulo cambia la
  chiave della forma e si rifà una volta.
- Le case comuni della classe `building` scolpite prima restano come sono finché la rigenerazione dei modelli non le rifà: i controlli nuovi
  valgono per ciò che lo Scultore scrive da ora (le altre capsule chiuse si riconoscono dal motivo `dentro:` provando il programma).
- Resta aperto: lo strato `block-quarter` di `astra`, scritto per il terzo pianeta, sulla stazione non disegna lotti (le sue strutture del piano
  restano senza edificio); è un dato del Cartografo, non di questo task.
- I mobili Grandi (il letto del seme, 1 × 1) in una casa così piccola spesso non trovano posto senza chiudere il cammino (T513) e vanno accanto;
  la cuccetta di `astra`, stretta, entra.
