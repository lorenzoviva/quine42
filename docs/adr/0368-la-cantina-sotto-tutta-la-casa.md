# ADR-0368 — La cantina sotto tutta la casa, arredata

Data: 2026-12-15 · Stato: accettato (task T683 del backlog; la prova della run 4 della beta) · Riferimenti: ADR-0091 (i sotterranei),
ADR-0215 (la cantina arredata dallo Scenografo), ADR-0246 (la cantina della radice), ADR-0250 (regola 10), ADR-0253 (gli strati nel Concilio),
ADR-0297 e ADR-0362 (i complessi e le funzioni delle stanze), ADR-0314 e ADR-0317 (il sottosuolo dei complessi e le sue premesse)

## Contesto

Nella prova della run 4, in tutti gli universi, **i sotterranei delle abitazioni erano piccoli e spogli**. La misura offline sui sei universi
della run (`lab/scripts/cantine-universi.ts`, kernel 0.13.48, un seme):

| | cantina raggiunta / pavimento coperto del pian terreno | pezzi giù |
|---|---|---|
| strutture con la cantina dello Scultore (`part-cellar`) | 17-32 % (3,3-10,5 caselle² sotto case di 17-33) | 0, una volta 1 |
| le sei strutture del seme (cantina scritta a mano accanto alla casa) | 33-53 % | 0 |
| case comuni | nessuna cantina | — |
| complessi di neapolis e aurora | 1-3 cantine, 1-3 vani a cantina più i due della scala, 33-56 % dei vani a terra dei loro edifici | 0 |
| complessi dello steampunk | nessuna cantina (le premesse non ne vogliono) | — |

Le cause: la parte `part-cellar` scava sotto le stanze che lo Scultore segna, di solito una; i programmi del sottosuolo del seme fanno crescere
la cantina di un complesso al più due vani dalla sua scala, a caso; e in una cantina di 3-6 caselle² **la riserva attorno alla scala**
(`interiorPlan`: ciò che sta vicino alle rampe resta libero per chi scende) la copriva tutta, così nessun pezzo dello Scenografo trovava posto
anche dove c'erano le regole; le cantine dei complessi non si arredavano per scelta (T612); una casa senza interno non aveva nulla giù.

## Decisione

1. **La cantina sotto tutta la casa** (`widenCellar`, `src/kernel/cellar.ts`): dopo il programma di un edificio, dove la sua cantina regge, il
   kernel scava il resto del pavimento coperto del pian terreno fino al pavimento della cantina: le colonne il cui voxel sullo strato del suolo
   ha un colore con le porte aperte (sotto una soglia aperta la cantina sarebbe la tromba delle scale, `rampBlocks`) e qualcosa sopra oltre la
   testa di un corpo, **dentro i muri** (non raggiunte dal bordo della griglia nell'aria un voxel sopra il suolo con le porte chiuse: il giardino
   sotto gli alberi e il portico restano fuori; una casa con un vano senza porta è tutta raggiunta, e allora vale il coperto), rientrate di
   `CELLAR_WALL` = 2 voxel, la parte unita alla cantina di prima. Scrive l'aria dal pavimento al suolo (vanno la terra e i muri vecchi; la scala,
   il suo pieno e ciò che il programma ha messo giù restano), il pavimento e il muro attorno con le lettere della cantina (le più comuni del
   pavimento e dei muri). La tiene solo se **la regola delle cantine regge ancora** (`groundOfForm`), il cammino del kernel trova gli stessi
   piani sopra il suolo e un corpo arriva in cantina (regola 10: una stanza sola che la scala raggiunge tutta); altrimenti la cantina resta
   com'era. Nella chiave di ogni forma con la cantina `CELLAR_RULE` (1).
2. **Le cantine dei complessi sotto tutto il loro edificio** (`spreadCellars`, `src/kernel/complexunder.ts`): dopo qualunque programma del
   sottosuolo (del seme o dell'Architetto), ogni cantina cresce, vano per vano sullo strato sotto la strada, nella terra sotto lo stesso edificio
   e unita a lei. Le maschere la tengono nel suo edificio (due cantine di due edifici non si aprono l'una nell'altra, `underWant`); l'onda e il
   collaudo decidono come prima (ciò che non regge si toglie). `COMPLEX_VERSION` 10.
3. **Le cantine dei complessi si arredano col loro edificio** (`furnishComplexSteps`): gli edifici sopra una cantina entrano fra quelli da
   arredare se una regola nomina la cantina; sul ritaglio il sottosuolo che non è la cantina dell'edificio è la terra del luogo e sotto la
   cantina la terra è piena (la regola delle cantine regge lì, le fogne e la metropolitana hanno le scale altrove); la cantina si arreda **in
   un passo suo** dopo le stanze sopra il suolo, sull'edificio arredato, con le sole regole della cantina (i tetti di un edificio,
   `FURNISH_CAPS`, li prendevano le stanze di sopra); lo strato della cantina passa alle regole (`stratum`). La cantina è una stanza sola, senza
   funzione (`interiorRooms`).
4. **Più pezzi in una cantina più grande** (`CELLAR_ROUND` = 4 caselle² per giro, al più tre giri, come `USE_ROUND` per le stanze con una
   funzione): prima un pezzo di ogni id della regola (lo scaffale, la rastrelliera, la botte), poi a caso. `FURNISHING` 6.
5. **La regola della cantina del kernel** (`cellarSeedRule`, autore `kernel`): un edificio con la cantina (una struttura che cresce a regole,
   o un complesso col set del sottosuolo) la cui cantina nessuna regola dello Scenografo nomina (o la nomina solo per uno strato) prende dopo
   le sue una regola dalla libreria, per parole degli id e dei nomi: le botti, gli scaffali, le rastrelliere, le casse e i bauli, gli attrezzi,
   la dispensa, una per parola prima, tre pezzi (che crescono con la cantina); **in un mondo del vuoto il magazzino** (`nature.geography`
   `void`: casse e fusti, armadietti, scaffali e rastrelliere prima). Una struttura con la cantina e senza interno è arredata giù da questa sola
   regola: lo Scenografo resta da chiedere per il suo tipo (`ownInterior` non cambia) e le sue regole la sostituiscono. La guida dello
   Scenografo dice la cantina sotto tutta la casa, le casse, gli attrezzi e la dispensa, il magazzino nel vuoto; i modelli locali mettono giù
   anche la cassa.
6. **Le case comuni restano senza cantina**: una cantina nuova la chiede ancora il Cartografo (`structures[].cellar`) e la scava lo
   Scultore. Tre delle sei strutture del seme (le piccole, con la cantina accanto alla casa) restano come sono: il kernel non trova una casa
   unita alla cantina sopra cui allargarla.

7. **La guardia degli interni su una griglia di 256 lettere** (un blocco di un complesso, T654): la sua lettera dei mobili era la 257ª, che in
   un `Uint8Array` è 0, l'aria, e la guardia non vedeva i pezzi tenuti (lo stesso arredo dava pezzi diversi con l'alfabeto pieno). Lì il
   mobile è un colore pieno che la griglia ha (`InteriorGuard`).

Il kernel sale a 0.13.49: gli universi restano buoni (nessun formato cambia), le forme con la cantina e quelle dei complessi si rifanno.

## Conseguenze

- Dopo (stessa misura, kernel 0.13.49, un seme): le cantine dello Scultore al 55-84 % del pavimento coperto (11-28 caselle²), con 1-7
  pezzi; tre strutture del seme (forgia, locanda, torre di guardia) sotto tutta la casa con 3-7 pezzi, le altre tre come prima; le cantine
  dei complessi sotto tutti i vani dei loro edifici (7-8 vani per cantina nei lotti e nel blocco di aurora, una ventina nel blocco di
  neapolis; prima 1-3), con 12-15 pezzi nei blocchi e nei lotti grandi, 2 nei piccoli. Il blocco di neapolis ha solo 2 pezzi nelle sue tre
  cantine grandi: l'arredo dei suoi edifici alti non arriva giù, da capire.
- Nel browser (copie di neapolis e aurora della run 4, la trattoria e la bottega posate dalla console, i lotti dei complessi): prima una
  striscia o un vano col solo piede della scala, dopo una stanza sotto la casa con la scala contro il suo muro, barili, scaffali e
  rastrelliere; i vani di cantina dei lotti da 1-5 a 7-16.
- Un edificio con la cantina costa un cammino del kernel e due regole delle cantine in più quando la sua forma si fa (una volta, poi la cache);
  un complesso con le cantine qualche secondo in più d'arredo.
- Ciò che prima stava sotto la casa ed era terra ora è cantina: la tromba della scala sta in mezzo alla stanza e se ne gira attorno; il buco
  del terreno è l'impronta della cantina nuova.
- Non provato: una cantina allargata sotto una casa a più livelli del suolo (una casa sul pendio), che il kernel lascerebbe com'era se la
  regola delle cantine non reggesse.
