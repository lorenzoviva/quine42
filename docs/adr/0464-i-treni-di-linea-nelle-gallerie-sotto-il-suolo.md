# ADR-0464 — I treni di linea nelle gallerie sotto il suolo

Data: 2026-12-28 · Stato: accettato (task T851) · Riferimenti: ADR-0404 (il sottosuolo lungo i confini), ADR-0410 e ADR-0411 (i binari, le corse di linea), ADR-0412 (le stazioni), ADR-0400 (le opere, lo scavo
coperto), ADR-0420 (ciò che corre su una linea), ADR-0398 (le premesse e la Genesi delle reti), ADR-0456 (il palo e l'insegna di una bocca), ADR-0298 (portato da), ADR-0257 (il taglio), ADR-0415 e ADR-0417 (il
confine, il Contratto)

## Contesto

L'autore, dalla prova di T828: la metropolitana ha le gallerie, le rotaie, le banchine, le scale e i tombini, e **non ci passa niente**. Le corse di linea valevano solo per i binari a terra: `net.service` era rifiutato
altrove, la via di una corsa si cercava fra i pezzi a terra, le carrozze stavano alla quota del suolo sopra la galleria.

Le misure, prima di decidere, su una copia di `neapolis` (`lab/banco/metropolitana/gallerie.ts`):

- le gallerie sono libere dall'inizio alla fine di ogni linea già vista: la terra sopra le rotaie non scende sotto dodici livelli (tre caselle), nessun'altra galleria vi passa sopra. Delle 3272 caselle sotto le vie
  delle sue cinque percorrenze, larghe quanto una carrozza, dodici non hanno scavo, tutte allo spigolo di una curva;
- la volta è a cinque livelli dalle rotaie: **una casella e un quarto**. Le carrozze di oggi, scolpite per la terra, sono alte da 1,85 a 2 caselle.

## Decisione

1. **Un servizio vale anche in galleria** (`mayServe`, `inGallery`, `netErrors`). Una linea `under` o `deep` abbastanza profonda da essere scavata può dire `net.service`, se dice le banchine delle sue stazioni:
   senza, nessuno salirebbe. La via, l'orario, la spola e le percorrenze sono quelli di ADR-0411, con lo strato in più: `lineWay` cerca i pezzi della rete al suo livello. Dove due linee si incrociano ognuna prosegue sulla
   sua: sotto il suolo non si gira (già di ADR-0410).
2. **Un veicolo dice su che strato sta il suo binario** (`vehicle.layer`, `under` o `deep`; a terra non dice niente). Lo scrive solo il kernel quando mette in strada una corsa. Da lì vengono la quota
   (`railHeight`), il binario da cui lo specchio di un client lo porta avanti (`railFollow`), il ramo di una coda. Sul filo si legge senza fidarsi.
3. **Una carrozza su un altro piano del suolo è in un indice suo** (`SolidForm.apart`, `apartForms`). Chi chiede il pian terreno, che è quasi tutto il kernel (dove sta un corpo, dove si posa una cosa, le strade della gente, il
   traffico, l'arredo), non la incontra **per costruzione**, senza dover ricordarsi di escluderla; la incontra chi dice una quota. È ciò che tiene separati la strada e la galleria: nessuno è spinto, fermato, fatto salire o
   raggiunto dall'altro piano, nelle due direzioni.
4. **La volta è un muro per tutto** (`underVault`, `outOfSight`). Le carrozze di oggi sono più alte della volta e la passano di sei o sette decimi di casella, nella terra: di lì non toccano nessuno e non si vedono, né dalla
   strada né da una galleria che passasse sopra. Il treno si disegna solo per chi è sotto la stessa volta.
5. **Le carrozze nuove sono basse** (`RAILCAR_ROOM.low`, 1,25): chi serve una linea sotto il suolo si chiede, si scolpisce e si sceglie dalla libreria alto quanto la volta, senza tetto e senza pali sopra le teste. Chi ci
   sta dentro è più alto della volta, e si vede: nel taglio la volta non c'è. **La galleria non si alza**: vorrebbe dire scavare nella terra già vista.
6. **Il treno non passa mai per la terra** (`dugAlong`). Una galleria può mancare dove qualcosa a terra ha preso il suo posto (una trincea profonda, il tunnel di una ferrovia). Lì la corsa si ferma prima, col suo ritardo, e torna
   indietro come davanti a un ostacolo; se c'è qualcuno a bordo si ferma **tutto** il treno, mai la sola prima carrozza.
7. **Dalla banchina al pianale e ritorno** come a terra: «Sali» da ferma, i cancelletti, «Scendi». Scendendo si preferisce la banchina ai binari: fra due carrozze, a un palmo dalla banchina, si finiva sulle rotaie. Chi è a
   bordo non lo fermano le pareti della galleria: in una curva il fianco si affaccia sulla terra, e chi stava lì restava indietro.
8. **L'orario si legge sotto e in superficie** (`underBoards`, `platformBoard`): un leggio per banchina, lontano dai binari e dallo sbocco delle scale, che dice le due direzioni della sua linea; e l'insegna di una bocca, in strada. Ognuno le
   corse della sua linea, mai quelle del tram che passa sopra. Come tutto l'arredo di strada è ricavato e mai scritto in un piano: arriva anche nella terra già vista. Una linea senza servizio non ne ha.
9. **Il servizio è un dato del seme** (`world.nets`): un treno di tre carrozze ogni tre minuti per la metropolitana di `neapolis` e la sotterranea dello steampunk, con ciò che vi corre nelle parole del mondo. Il mezzo è una
   mancanza della libreria come per ogni linea (ADR-0420).
10. **Un universo già nato lo riceve senza Genesi** (`newServices`): quando le premesse del seme cambiano, il tipo di rete del mondo che ha la stessa rotta allo stesso livello e non dice un servizio prende quello, **una volta sola**. Chi
    glielo toglie non se lo ritrova. Non cambia né un luogo né una firma: le corse si ricavano.
11. **Le rotaie ci sono anche nello scavo coperto di una sede a terra** (`drawTrack`): il tunnel di una ferrovia aveva il letto e niente sopra. Lì il binario è della sede, alla quota dell'opera.

## Alternative scartate

- **Un indice solo dei solidi, con chi lo legge che guarda la quota**: tanti punti da correggere, quasi tutti di chi una quota non ce l'ha, e ognuno che si dimentica è un treno che ferma qualcuno in strada.
- **Alzare la volta a due caselle**: starebbe solo nei luoghi nuovi, e la linea avrebbe due altezze; e nelle premesse del seme (fogne a −7, linea a −14) otto livelli arrivano sopra il pavimento delle fogne.
- **Rimpicciolire a schermo le carrozze di oggi**: un modello della libreria ha una misura sola, e i suoi voxel sono ciò che tocca un corpo.
- **Rifare la linea** (`--rigenera reti`) nei mondi già nati: il servizio non è nella firma dei luoghi, non c'è niente da rifare.
- **Il servizio deciso dal kernel per ogni linea sotto il suolo**: quanto spesso passa un treno è contenuto, del seme o del Concilio.

## Conseguenze

- Nel gioco (`docs/catture/T851/`, una copia di `neapolis` 0.14.58): giù per la scala dalla strada, l'orario letto, su, la curva fino alla fermata dopo e ritorno, giù sulla banchina; in molti due viandanti sulla stessa corsa. L'universo si apre, prende il servizio e i
  treni passano: nessuna chiamata.
- Costa 0,6 ms a tick con quattro carrozze attorno al viandante, e quattro secondi in più per leggere tutte le linee, nelle pause (`costi.md`). Al più `MAX_RUN_CARS` (48) carrozze fra terra e sottosuolo.
- Un difetto trovato qui e non qui nato: un mezzo tolto dal mondo mentre la sua traiettoria si faceva a metà (ADR-0461) fermava il ciclo della pagina. Ora la traiettoria si lascia.
- Resta: le persone del mondo non prendono la metropolitana e non stanno in galleria; chi ricarica la pagina da sotto il suolo si ritrova in strada (la quota di un viandante non si salva, com'era); una bocca in un luogo senza sede a terra
  non ha l'insegna; sotto il suolo l'intestazione del menu dice il terreno della strada sopra; con qualcuno a bordo il treno aspetta il luogo dopo, se non è ancora composto, come a terra.
- Confine: K1 e K2 (la quota, chi incontra chi, il treno mai per la terra, la volta), K4 (l'orario, i leggii ricavati). Esposto: `net.service` sotto il suolo, nei dati del seme e del Concilio; il leggio è un modulo del seme
  (`object.platform-board`, posto `metro.board`), e un mondo ne mette uno suo. Sicurezza: V-086.
- Kernel 0.14.86, il contratto non cambia.
