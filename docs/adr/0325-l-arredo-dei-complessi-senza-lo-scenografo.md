# ADR-0325 — L'arredo dei complessi senza lo Scenografo: le regole del kernel per funzione, il ritaglio che arriva alle stanze, un colore per aspetto

- **Stato**: accettato
- **Data**: 2026-12-01
- **Task**: T646 (step 44)
- **Estende**: ADR-0304 (l'interno di un complesso sulla sua voce), ADR-0297 (il complesso nel gioco), ADR-0214 (lo Scenografo)

## Contesto

L'autore (1/12) non vede mobili negli edifici dei complessi di `neapolis`. Su una copia offline dell'universo le cause sono tre.

1. **Nessun interno.** `models/index.json` di neapolis non ha alcuna voce `complex-*`: lo Scenografo non è mai stato chiamato per i suoi
   complessi (la generazione ripresa non vedeva i luoghi già fatti, T640; offline non arreda da sé). Senza interno la forma del complesso è
   nuda: `furnishComplex` non parte.
2. **Il ritaglio non arriva alle stanze.** Ogni edificio si arreda su un ritaglio del complesso con un vano attorno; la torre di dieci piani
   si raggiunge però dal suo lotto, oltre quel vano: sul ritaglio il cammino della guardia vedeva solo il suolo, e la torre restava vuota
   anche con le regole dello Scenografo (0 mobili su nove piani di camere).
3. **I colori finiscono.** Un blocco usa già ~236 delle 255 lettere della griglia; ogni edificio arredato aggiungeva lettere nuove per gli
   stessi mobili, e dal quarto o quinto edificio nessun mobile passava più il controllo delle 255 lettere: gli ultimi edifici restavano vuoti.

## Decisione

1. **Le regole del seme per funzione** (`complexSeedInterior`, `src/kernel/complexinterior.ts`): un complesso la cui voce non ha l'interno
   dello Scenografo porta quello del kernel, una regola per funzione della stanza (camera, stanza d'albergo, cucina, soggiorno, sala, taverna,
   bar, saloon, bottega, ripostiglio; l'ingresso e il bagno restano sgombri) con i mobili della libreria il cui id o nome dice una cosa di
   quella stanza (letto, armadio, forno, credenza, tavolo, banco, botte, cassa, scaffale…, in italiano e in inglese), nell'ordine del
   catalogo, uguale su ogni macchina; mai le parti (`part-*`). Autore `kernel`. `Forms.interiorSpec` dà quello della voce (`ownInterior`) o
   questo; senza mobili adatti nella libreria il complesso resta nudo come prima. Solo i complessi: una struttura che cresce a regole non ha
   le funzioni delle stanze.
2. **Lo Scenografo resta da chiamare.** `InteriorDirector.wants` guarda solo l'interno della voce (`ownInterior`): a mondo acceso coi modelli
   non locali, e nella generazione differita (T640), il complesso è chiesto allo Scenografo come prima, e le sue regole sostituiscono quelle
   del kernel (una chiamata `interior.design` per complesso, cioè per ambientazione, massa e quartiere).
3. **Il ritaglio si allarga finché arriva alle stanze**: un vano attorno all'edificio, poi due, poi tre (`CROP_MARGINS`); si tiene il primo
   su cui il cammino raggiunge tutte le stanze dell'edificio che una regola prende, o quello che ne raggiunge di più.
4. **Un colore per aspetto in tutto il complesso**: ogni edificio si arreda sul ritaglio della griglia come è stata tessuta, e le sue lettere
   nuove diventano quelle del complesso per aspetto (colore, luce, vetro): un aspetto che il complesso ha già è la sua lettera, lo stesso
   mobile in due edifici è un colore solo; oltre le 255 lettere un colore prende la lettera del colore più vicino della griglia.

Kernel 0.13.12: il contratto non cambia (le forme dei complessi cambiano aspetto, nessun formato).

## Conseguenze

- In neapolis, offline e senza chiamate, i lotti e il blocco hanno mobili coerenti con le stanze (il forno a legna in cucina, letto e
  armadio di noce in camera, credenze e armadi in soggiorno); i blocchi del seme arredano ogni edificio con una stanza di una funzione
  (prima: il blocco di neapolis 0 senza regole, 11 mobili in 3 edifici su 5 con le regole; ora 19 in 5).
- Un complesso costa l'arredo anche senza lo Scenografo: sul worker 10-30 s in più per un blocco (misurati su una macchina carica), il
  costo che pagava già un complesso arredato dallo Scenografo. Finché il complesso arredato non è pronto non si vede.
- La chiave della forma di un complesso porta il testo dell'interno: le forme in cache di prima si rifanno.
- I test: `tests/arredo-complessi.test.ts`.
