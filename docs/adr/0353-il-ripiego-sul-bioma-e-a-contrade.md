# ADR-0353 — Il ripiego sul bioma e a contrade: un ambiente sta sul bioma che fa

Data: 2026-12-05 · Stato: accettato (task T673 del backlog) · Riferimenti: ADR-0344 (il compositore), ADR-0345 (le distribuzioni, le terre
comuni e le contrade), ADR-0352 (una via sola), ADR-0221 e ADR-0222 (il seme senza epoca); [`docs/design/mondo-dalla-libreria.md`](../design/mondo-dalla-libreria.md) § 9.4

## Contesto

In neapolis, accanto al parco del Colle dei Gelsi, il compositore metteva un «Deserto». Fuori dalle regioni, in un mondo senza terre comuni
(tutti quelli di prima di T669), il compositore tirava gli ambienti liberi alla pari ovunque, senza guardare il bioma: lo studio (§ 9.4) diceva
«alla pari sul loro bioma», il codice no. E gli ambienti senza epoca che il seme dà a ogni mondo (il deserto, la giungla, le montagne, il bosco)
non dicono il loro `biome`: chi non lo dice, per ADR-0345, sta su tutti. Una città prendeva così dune, giungla e montagne sul suo prato.

## Decisione

1. **Il ripiego è quello di § 9.4, a contrade.** Fuori dalle regioni, dove il mondo non ha terre comuni, il compositore usa le contrade
   come con le terre comuni, con gli ambienti liberi alla pari (`ComposeInput.commons` senza `environments`): la contrada tira il suo una
   volta fra quelli che stanno sul bioma del suo centro, il luogo d'altro bioma il suo fra quelli che ci stanno, e solo dove nessuno ci sta
   tutti alla pari come prima. Sui pianeti, dove le terre comuni non arrivano (T672), niente contrade ma lo stesso bioma del luogo. È ciò che
   i vicini dicono senza guardare l'ordine dell'esplorazione (ADR-0055). Le regioni non cambiano: il loro ambiente è il loro.
2. **Un ambiente che non dice il suo bioma sta su quello che fa** (`madeBiome`, `Kernel.madeBiomes`): il suo programma steso su un luogo di
   solo prato (`g`) col seme del mondo, le caselle lette come una bozza (`codeBiome`); se almeno un quarto (`MADE_SHARE`) non è più prato, il
   bioma che ne copre di più; altrimenti tutti, come prima. Il deserto sta sulla sabbia, la giungla sulla giungla, le montagne e il sotterraneo
   sulla roccia, il bosco sul bosco; il parco, i campi, le rovine e il lago su tutti. Un `biome` detto vince sempre. Una volta per insieme di
   ambienti e tavolozza.
3. Non tocca i piani salvati né i formati: cambia il caso dei luoghi nuovi, kernel 0.13.37 (incremento).

## Conseguenze

- In neapolis fuori dalle regioni non nascono più deserti, giungle né montagne sul prato; i luoghi vicini della stessa contrada si somigliano.
- Le terre comuni scritte (T669) ne approfittano anche loro: un ambiente senza `biome` non sta più dove il suo programma lo smentisce.
- Il bioma fatto legge i codici come la bozza: un universo che dà a una lettera del generatore un altro senso (il brecciolino sulla `n` della
  neve) può vedere un ambiente di città «di neve». Conta solo per gli ambienti liberi, e un `biome` detto lo corregge.
- Valmora cambia faccia attorno all'inizio: la sua bozza è di neve, dove nessun ambiente del seme dice di stare, e le contrade la riempiono di
  rovine e campi. I test che contavano su un sorteggio di prima ora dicono ciò che controllano: la rete tiene fuori le tasche che il disegno
  chiude (i sentieri sparsi delle rovine fra gli alberi: né raggiunti né `apart`), un'enclave tenuta può essere la tasca ai piedi della mesa, e
  il non visto delle promesse ha una regione di campi col suo capanno.
- La pescatrice che va alla riva da un fianco scivola avanti e indietro di un decimo di casella e non era mai «ferma»: `sys.work` del seme ora
  conta immobile chi resta entro un quarto di casella (prima 0,05) per due secondi.
