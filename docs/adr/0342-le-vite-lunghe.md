# ADR-0342 — Le vite lunghe: la cronaca per righe, il calendario del kernel, vicini e colleghi derivati, `npc.reflect` e `npc.life`

Data: 2026-12-03 · Stato: accettato (task T245i del backlog) · Riferimenti: D8 dell'autore (04/11) e la sua richiesta del 02/12, `docs/design/comportamento-npc.md` (sezioni 4, 8, 9, 10.3.4), ADR-0055 (i semi), ADR-0113 (chi paga), ADR-0133 (le regolazioni fisse), ADR-0138 (la manopola `lives`), ADR-0157 (le decisioni chiuse), ADR-0166 (l'NPC come oggetto coeso), ADR-0188 e ADR-0192 (gli individui dichiarati), ADR-0291 (la via diretta ad Anthropic), ADR-0341 (i bivi, tratti e opinioni)

## Contesto

Il progetto (sezione 8) chiedeva che una vita lunga mesi reggesse in generale, non solo coi mestieri: legami che nascono e cambiano (nozze,
figli, amicizie fra chi lavora insieme), un vicinato e dei colleghi che restano gli stessi, la memoria di ciò che uno ha fatto, una personalità
che resta coerente per settimane e cambia solo per una causa; e tutto questo **senza che il costo cresca con la storia**. Con T245h ci sono i
tratti e le opinioni nei dati (ADR-0341), che «cambierà solo la riflessione». Dal progetto, il codice di oggi ha cambiato tre cose: il
comportamento vive dietro `src/kernel/npc/` (ADR-0166), i nomi interni sono inglesi (ADR-0153), e il kernel è oltre il contratto 0.13: ciò che il
progetto dava per il kernel 1.0.0 entra ora, come incremento (`Z`), perché è tutto aggiuntivo (ADR-0136).

## Decisione

1. **La cronaca** (`Individual.chronicle`): righe `{day, text, weight}` scritte dal **kernel** senza chiamate, nelle parole del mondo e senza
   soggetto («ha sposato Ivo»), al più 24 (`addChronicle`: oltre, va la più leggera delle vecchie, le ultime otto restano). Le scrivono un
   evento di vita (per chi tocca), un bivio (una riga al giorno per individuo) e un'impresa finita (per la squadra). È la memoria di ciò che ha
   fatto, distinta dai ricordi (ciò che gli è stato detto, `remember`, già a 30).
2. **Il calendario** (`calendarDay`, puro, in `npc/life.ts`; il comportamento in `npc/lifetimes.ts`): una volta al **giorno del mondo** vive il
   giorno e decide **al più un evento nell'universo**, con regole e il seme (mai l'orologio, ADR-0055), pesato dai tratti: un fidanzamento fra
   due adulti liberi dello stesso luogo che non sono niente l'uno all'altra (uno al giorno estratto fra tutte le coppie possibili), le nozze dopo
   30 giorni di fidanzamento, il trasloco degli sposi che non vivono insieme, un figlio a una coppia sposata da 60 giorni (uno ogni 60, al più
   3), un mestiere nuovo a chi non ha lavoro (le parole lo dicono, o è giovane con un mestiere che nessun programma sa fare: un adulto col suo
   mestiere lo tiene, programma o no, perché è chi è), la morte naturale di un vecchio (circa una ogni 500 giorni a testa), un'amicizia o una
   rivalità fra colleghi di tre settimane, dai tratti. Lo stato sta in `world/life.json` (l'ultimo giorno vissuto; da quando durano le coppie che
   guarda; gli ultimi 60 eventi), scritto solo dal kernel, mai ai client (non è in `playerFiles`). Un universo senza calendario parte dal giorno
   in cui lo vede: niente di prima si rivive.
3. **Mai davanti al viandante, mai sulla sua vita.** Niente accade a chi un viandante vede (16 caselle): accade al cambio del giorno, fuori
   vista, come le tappe delle trame; niente nozze né fidanzamenti a chi è legato a un viandante come fidanzato o sposo (la sua vita è del
   viandante); niente morti né traslochi a chi è in una trama aperta.
4. **Ciò che un evento fa nel mondo, coi meccanismi che ci sono.** Il registro cambia (`applyLifeEvent`, poi `repairSociety` come per ogni
   cambio: il legame dell'altra parte lo scrive la società). Chi muore resta nel registro con `died` (chi lo ricorda, i suoi legami) e la sua
   origine è presa (`consumed`): il luogo non lo fa più, e il corpo nel mondo caricato se ne va. Il neonato e chi trasloca in un altro luogo sono
   **attesi** come un individuo dichiarato dal master (ADR-0192): `declared` col luogo e `why: 'birth' | 'move'`, senza origine, e il piano del
   luogo li accoglie (subito, se è caricato: `settleDeclared` nella porta). Chi va a vivere con lo sposo nello stesso luogo ha `livesWith`: la
   casa e il letto sono quelli dell'altro (`placeFor`). Un mestiere nuovo arriva al corpo (`identity.job` e il giorno della routine) e
   `sys.work` lo fa dalla fase dopo; è sempre un mestiere che qualcuno del mondo fa, con la sua parola. Nascite e morti sono un commit.
5. **Vicini e colleghi sono derivati, mai scritti** (`neighboursOf`: lo stesso luogo; `colleaguesOf`: lo stesso mestiere nello stesso luogo,
   maschile o femminile che sia, o la stessa impresa aperta). Il grafo ha già `abita`; prende l'arco **`collega`** (`GRAPH_BUILD` 6; nel contesto solo i colleghi di chi il compito chiede) e dice i
   morti, così `focusOn` porta vicini e colleghi nei prompt.
6. **La riflessione** (`npc.reflect`, il Narratore): un individuo, persona, col corpo nel mondo caricato (incontrato), con tre righe nuove dopo
   l'ultima riflessione, ogni `stretch(3, lives)` giorni del mondo, uno alla volta e uno ogni 30 s in tutto. Il Narratore riscrive la storia (al
   più 400 caratteri) e dice tratti e opinioni; il **kernel** tiene ciò che può cambiare (`settleReflection`): un'opinione si muove di uno e tiene
   le sue parole, una nuova al più e leggera (forza 1-2) finché sono meno di sei, va solo la più debole, un tratto si muove di 0,1. Una storia
   che dà un legame che il registro non ha (`bondClaims`, la lettura delle trame) o rompe la quarta parete (`fourthWall`) torna una volta col
   motivo; poi è una mancanza. La scheda dell'Attore si riscrive da sé: l'impronta cambia. Ai prompt vanno solo i ricordi del mondo, mai quelli
   con un viandante (regola 9). È **la sola cosa** che cambia tratti e opinioni.
7. **Il racconto** (`npc.life`, il Narratore): un evento su `lives` (tutti a 1, metà a 0,5, estratti dal seme) è raccontato in due righe (in
   `life.json → tale`) e un ricordo per chi tocca; a 0, o coi modelli locali, il ricordo è il testo del calendario. Il racconto non cambia
   ciò che è successo.
8. **La manopola è `lives`, nessuna regolazione nuova** (già fissa a partita in corso, ADR-0133): a 0 (Cronaca) il calendario gira uguale e
   nessuna chiamata parte; i due compiti nuovi sono nel censimento (66), con le risposte dei modelli locali, e nella stima dell'ora
   (`LIVES_SEEN`: 20 individui la cui cronaca cresce, un evento ogni due giorni, ipotesi). Paga `comune` (ADR-0113): il mondo lo fa da sé.
9. **`Kernel.ageWorld(giorni)`**: per la console e i banchi, l'orologio avanza un giorno alla volta e il calendario vive ognuno (al più un
   anno, mai in uno specchio). È così che si fa invecchiare un universo di prova di 90 giorni.

## Conseguenze

- I costi misurati su una copia di valmora invecchiata di 90 giorni con chiamate vere sulla via diretta ad Anthropic (`lab/scripts/vite-npc.ts`,
  `lab/banco/vite/misura.md`): 18 eventi raccontati, 0,04 ¢ l'uno; 4 riflessioni, 0,09 ¢ l'una (Haiku 5.5, il prefisso in cache); 22
  chiamate, 0,011 $ in tutto. In 90 giorni: 3 fidanzamenti, 3 nozze, 4 traslochi, 1 nascita, 3 mestieri nuovi, 3 morti, 1 amicizia.
- Il costo non cresce con la storia: la cronaca ha il tetto, la riflessione è per chi s'incontra, gli eventi sono uno al giorno, vicini e
  colleghi derivati. Il prezzo di una vita lunga è nel disco (`people.json`), non nei token.
- Universi di prima: tutto è aggiuntivo (campi nuovi di `people.json`, un file nuovo, un arco nuovo del grafo); nessuna migrazione, il
  contratto resta 0.13 (kernel 0.13.26).
- Non fatto (resta per dopo): la festa di nozze come impresa di un giorno e la casa comune di una famiglia senza casa (le imprese vogliono un
  lotto, ADR-0147); la tomba del morto; i figli che crescono e prendono un mestiere; i bivi del calendario (un evento che il viandante può
  cambiare); i nuovi legami dalle imprese oltre l'amicizia o la rivalità.
- Sicurezza: nessuna superficie nuova: nessuna rotta né messaggio (`ageWorld` è del kernel, uno specchio non lo fa), `world/life.json` non va
  ai client, ai modelli solo dati del mondo, spese comuni coi soliti tetti.
