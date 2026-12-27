# ADR-0455 — L'arredo di strada è di ogni mondo, il segnale funziona, i cartelli dicono dove si va

Data: 2026-12-27 · Stato: accettato (task T835) · Riferimenti: ADR-0450 (l'elenco degli arredi è dell'universo), ADR-0399 (i posti delle sedi), ADR-0412 (le stazioni), ADR-0448 (gli esempi che
restano), ADR-0428 (le azioni di forma da Lua), ADR-0346 (la riserva dei nomi), ADR-0191 (le direttive del master), ADR-0415 e ADR-0417 (il confine, il Contratto); note dell'autore sulla
run 5 (`docs/userchats/to-do-2026-12-26.md`)

## Contesto

L'autore, dopo la run 5: mancano il semaforo, la segnaletica verticale, la colonnina dei pompieri, quella del parcheggio, il cartellone; e «sono soltanto per Neapolis, ogni universo deve avere i
propri». La metropolitana trovata a fatica, l'ippodromo solo con la tavola dello studio aperta in un'altra scheda. I posti lungo le strade c'erano (T731), ma dell'elenco del mondo le strade
leggevano solo il lampione; e in un mondo appena nato mancavano le targhe delle vie, le insegne dei negozi, il nome della linea sul tabellone: nessuno diceva al modello quanti nomi di vie e di linee
servono (zero, in nove mondi), e la Genesi toglieva il cartello del seme, che il kernel cerca per nome.

Guardando, altre due: una cosa alta (un lampione, un palo) stava per il kernel sulla propria cima, e il puntatore la passava; il suo menu avrebbe offerto le azioni del suo programma.

## Decisione

1. **Le strade leggono tutto l'elenco dell'universo.** Ciò che ha `street` fra i suoi posti sta sul cordolo (`road.prop`, `road.furniture`), ciò che fa luce sui posti dei lampioni; sul ciglio di una strada
   maestra solo dove abita qualcuno. Ognuna è **lunga quanto è**: prende due o tre caselle del cordolo in fila, o se ne tira un'altra; ciò che di lei ferma un corpo è profondo al più
   `KERB_DEPTH`, misurato sulla sua forma, quindi dietro passa un corpo e mezzo (`SPOT_FREE`). Un modello più profondo resta fuori dal cordolo.
2. **Quattro lavori della strada** nell'elenco (`WorldProp.spot`): `road.sign` (porta i nomi), `road.signpost` (dice dove si va), `road.signal` (dice chi passa), `metro.sign` (l'insegna sopra una bocca). Uno per
   mondo, fuori dal conto dei venti. L'Artista li scrive con gli altri; chi non ne ha ha quelli del seme, tranne il segnale: **senza un segnale nel suo elenco un mondo non ne ha**.
   Il programma di ciò che lavora ha per forza le sue azioni (`SPOT_ACTS`: le quattro tavole, le quattro fasi), e lo Scultore se le vede rimandare.
3. **I cinque dell'autore sono di `neapolis`, non del tema**: nessun elenco del seme li ha. Li chiede la direttiva del master di quel mondo (`world/campaign.md`, che ogni richiesta all'Artista porta già):
   provato coi modelli veri, l'elenco che torna li ha tutti e cinque alla prima.
4. **Niente si scrive nel piano.** Ciò che sta lungo le strade si ricava ogni volta dalla sede, dal seme e dall'elenco (`placeStreet`, `Chunk.street`): un mondo già nato ha le sue strade arredate quando il suo
   elenco arriva, e i nomi quando la riserva li ha. Il piano tiene ciò che consuma qualcosa: un mezzo, un modulo, la pensilina, il tabellone. Ciò che è rotto resta rotto per l'origine
   (`#t<casella>`).
5. **Gli angoli di un incrocio si dividono i lavori** (`cornerWork`, la stessa risposta per i quattro luoghi): uno ha il palo, due di fronte hanno il segnale, l'ultimo i nomi. Un palo sta anche dove una strada
   finisce, alla partenza, e in un luogo su quattro accanto ai suoi sentieri: ad `aurora` le strade sono a pezzi, e chi segue i cartelli deve trovarne un altro prima di perdere la direzione.
6. **I cartelli dicono ciò che il mondo sa** (`signposts.ts`), senza chiamate: le fermate (`noteStops`, lette nelle pause), gli impianti, gli ipogei, le regioni, i luoghi col nome; di ognuno la freccia e i passi.
   La distanza è quella in linea d'aria più un ventesimo: misurata nei tre mondi, un corpo cammina fra nove decimi e un quinto in più. Le tavole del palo sono azioni del suo programma, mostrate dal
   kernel: puntano davvero.
7. **Il segnale è Lua del seme** (`sys.signals`): ciò che dice è funzione dell'ora del mondo e dell'incrocio, quindi uguale per tutti e a una riapertura; lo tiene nel componente `signal` (`x`, `y`: `go`, `wait`,
   `stop`), che chi guida legge, e a parole in `status`.
8. **Una primitiva (K5): `world.form_show(id, azioni)`**: una cosa disegnata con alcune azioni del suo programma fatte, finché lo si dice. `form_do` si tiene, si salva e ha un tetto al minuto per
   tutti i moduli: un incrocio che cambia da sé lo avrebbe finito. Qui niente si salva e dove si cammina non cambia. Con lei `FormComp.show` e il componente `status`.
9. **I nomi di vie e linee si chiedono**: la richiesta dice quanti, per regione e per le terre comuni, dove il mondo ha strade e linee (`waysNamed`); l'arricchimento li riempie quando finiscono (`names:ways`), come
   i fiumi. Il cartello del seme resta alla Genesi (`KERNEL_MAKES`), nell'aspetto che gli dà l'elenco, e perde la regola di comparsa: i cartelli a caso con le frecce dipinte erano ciò che adesso è vero.
10. **Un mancante si chiede una volta** come un mezzo: il `ModelDirector` chiede ciò che sta lungo le strade caricate (`streetThings`), nel gioco e nella generazione; finché manca, un generico del seme scelto
    dalla misura (`streetStandIn`: otto programmi scritti a mano).

## Alternative scartate

- **I cinque arredi nell'elenco di partenza del tema moderno**: ogni città moderna li avrebbe avuti, contro la regola dell'autore.
- **Un campo in più nel piano, con una versione**: ogni elenco nuovo avrebbe voluto riscrivere i piani dei luoghi già visti; l'elenco degli arredi dei complessi si rifà già così (ADR-0450).
- **La distanza lungo le strade** (un Dijkstra sul reticolo): leggere le reti attorno a un palo costa decine di secondi di terreno, e chi cammina taglia comunque per i campi.
- **La luce del segnale come lampada** (`light`): le otto luci più vicine sarebbero tutte sue, e di giorno non si vede.

## Conseguenze

- Ad `aurora` si va dalla partenza all'ippodromo seguendo solo i cartelli: nel gioco cinque pali letti e 393 passi, contro i 350 scritti sul primo (`docs/catture/T835/`; in Node `lab/banco/strada/segui.ts`).
- La richiesta degli arredi cresce di circa 300 token, la risposta di quattro voci; un nome di via costa circa 25 token (`costi.md`). Una riga in più fra ciò che sa chi risponde a un viandante.
- Confine: K5 (`world.form_show`, `status`), K2 (le garanzie del cordolo, un cartello che dice il vero), K3 (la lettura delle fermate nelle pause); il ritmo del segnale, i cartelli e i loro aspetti sono seme, l'elenco è del
  Concilio. Sicurezza: V-082.
- Kernel 0.14.76, il contratto non cambia. Le insegne dei negozi nei luoghi già pianificati non arrivano da sé: stanno nel piano, come prima.
