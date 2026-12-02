# ADR-0339 — Il Narratore scrive mestieri e imprese: `job.program` col direttore dei mestieri, `venture.plan` dalle trame, dal Referente e dall'effetto `venture`

Data: 2026-12-02 · Stato: accettato (task T245g del backlog) · Riferimenti: D8 dell'autore (04/11) e la sua richiesta del 02/12, `docs/design/comportamento-npc.md` (sezioni 1.2, 3.2, 4, 10.3.4), ADR-0138 (la manopola `lives`), ADR-0140 e ADR-0141 (i programmi dei mestieri), ADR-0147 (le imprese), ADR-0157 (le decisioni chiuse), ADR-0166 (l'NPC come oggetto coeso), ADR-0291 (la via diretta ad Anthropic)

## Contesto

Con i mestieri del seme (ADR-0140, ADR-0141) e le imprese delle regole del kernel (ADR-0147) gli individui vivono e costruiscono senza nessuna
chiamata: è il grado Cronaca. Un mestiere che il seme non conosce («tessitrice», «cacciatore di topi», i mestieri che il Narratore dà alla
gente di un universo vero) resta però una parola: chi lo ha vive come prima, a posa da `inferActivity`. E un'impresa nasce solo da una casa
caduta, da tre famiglie senza tetto o dal calendario: né una trama, né il master, né un viandante possono mettere la gente al lavoro. Il
progetto (sezioni 1.2 e 3.2) affidava al Narratore questi due testi, una volta per mestiere e una volta per impresa, dentro il confine
dell'NPC (sezione 10.3.4, vincolo dell'autore del 06/11).

## Decisione

1. **Il programma di un mestiere lo scrive il Narratore** (`job.program`, `writeJobProgram` in `agents/minds.ts`): una volta per mestiere
   dell'universo, la giornata in compiti del vocabolario chiuso (`JOB_BEHAVIOURS`), ogni riferimento a ciò che il mondo ha (i codici dei
   terreni, gli id degli oggetti del registro, i tag delle cose); oppure `same_as`, l'id di un programma che c'è già, quando il mestiere è un
   altro nome di quello («bracciantessa» è il contadino). Il kernel lo controlla come quelli del seme (`validateJobProgram`, regola 2), lo
   rimanda una volta col motivo, legge la quarta parete in ciò che dicono (`fourthWall` sulle righe `says`, regola 0), e lo scrive in un
   modulo `data` suo, `modules/job.<id>/manifest.json`, assemblato dal kernel con `origin: "job.program"` (regola 5), poi un commit di
   contenuto del Narratore. Un altro nome sta in un modulo suo (`jobs: [{ id, names, same_as }]`, `readJobAlias`): `Trades.jobPrograms` ne
   aggiunge le parole ai `names` del programma che nomina; il modulo del seme non si tocca mai (`upgradeFromSeed` lo riporta com'è).
2. **Il direttore dei mestieri** (`JobDirector`, `npc/jobDirector.ts`): un individuo il cui mestiere non ha programma mette il mestiere in
   coda (al più 8, una volta per sessione); il direttore ne chiede uno alla volta, ogni `stretch(180, lives)` secondi del mondo (venti l'ora a
   1, dieci a 0,5), al più 40 nella vita di un universo (`MAX_WRITTEN_JOBS`, contati dai moduli con quell'`origin`). Niente con i modelli
   locali, su uno specchio, a generazione ferma o in pausa, e niente a `lives` 0. Paga `comune`: il mondo lo fa da sé (regola 8i). Finché il
   programma non c'è l'individuo vive come prima: nulla peggiora.
3. **Il piano di un'impresa lo scrive il Narratore** (`venture.plan`, `planVenture`): il titolo, il tipo (dell'elenco, mai il raccolto, che è
   del calendario), se fa un edificio nuovo e che cosa è, da una a sei fasi con al più quattro materiali e le ore di lavoro di una persona, da
   uno a quattro ruoli col mestiere che vogliono; oppure `none`, niente da fare. Il kernel lo controlla (`validateVenturePlan` in
   `ventures.ts`, puro): i materiali sono oggetti del registro **che un mestiere del mondo porta** (raccoglie o produce, `producibleItems`),
   altrimenti l'impresa aspetterebbe per sempre; i ruoli vogliono programmi che esistono, al più 6 persone; gli stadi dell'edificio li dà il
   kernel, a passi uguali fino a 1; un nome lungo di una fase si taglia a parola intera. Lo rimanda una volta col motivo, legge la quarta
   parete nei suoi nomi, e lo mette nel mondo come le imprese delle regole: un edificio nuovo su terreno libero (`freeArea`, regola 10, nel
   luogo o in uno accanto pianificato e caricato), l'altro lavoro su una casella libera del luogo; la squadra la fa il kernel (`fillTeam`).
   `born_from` dice da dove: `trama:<id>`, `referente`, `azione`; la carta dice `author: narrator` e chi paga.
4. **Da dove nasce un'impresa del Narratore**: (a) **una trama aperta** i cui individui appartengono a un luogo pianificato e caricato, al
   più una ogni `stretch(3, lives)` giorni del mondo per universo, ogni trama una volta, pagata da `comune`, niente a `lives` 0; (b) **il
   Referente** (incarico nuovo `venture`, `target` il luogo): solo il master in una partita di molti (regola 8b), nel luogo nominato o nel più
   vicino, pagata da chi chiede; (c) **l'effetto `venture`** di «Altro…» (`{ type: "venture", action: "start" | "stop" | "resume", text? }`,
   in italiano `impresa`/`azione`): `start` chiede al Narratore un lavoro di molti dove è il viandante (lo paga lui, e lo sa quando nasce),
   `stop` e `resume` fermano e fanno riprendere l'impresa aperta più vicina entro 6 caselle (`halted`: `ventureState` la dice `ferma` finché
   qualcuno non la fa riprendere). È un effetto **del kernel** (`KERNEL_EFFECTS`), mai di `core.effects`: il file delle imprese lo scrive solo
   il kernel, il viandante agisce nel mondo (regola 8b). Un'impresa del Narratore alla volta (`busy`), e fra due chieste da un'azione cinque minuti del mondo (`ACTION_VENTURE_GAP`: un'azione imparata torna dal menu, che non ha il ritmo di «Altro…»).
5. **Il censimento e la manopola**: `job.program` e `venture.plan` sono due righe di `CENSUS` sulla manopola `lives`, dirette, del Narratore,
   con la risposta di `MockAiModels` e le righe del registro (`job.program`, `venture.plan`: propone, scarta, errore). A `lives` 0 il mondo non
   chiede niente da sé; ciò che chiedono il master o un viandante va, come ogni compito razionato a 0, ai modelli locali (il Concilio lo dice).
   Non fanno carte (`CARD_MAKERS`): un programma è un dato del mondo, un'impresa è storia, e il loro costo resta del mondo. `hourlyEstimate`
   conta i programmi della prima ora (`JOBS_FIRST_HOUR` 20 a 1, più la metà per i rinvii) e un'impresa ogni tre giorni del mondo (più un terzo).
6. **I costi misurati** (`lab/scripts/mestieri-narratore.ts`, su una copia in memoria di valmora, via diretta ad Anthropic, Haiku 5.5 per
   Flash-Lite, 02/12, `lab/banco/mestieri-narratore/misura.md`): `job.program` ≈ 18 500 token d'ingresso di cui 11 800 dalla cache e 1 800 di
   risposta, 0,0017 $ a chiamata, sei chiamate per quattro mestieri (due rimandati una volta per oggetti inventati); `venture.plan` ≈ 13 400 e
   900, 0,0014 $. Un universo coi suoi 40 mestieri ≈ 0,09 $ una volta; un'ora a `lives` 1 ≈ 30 programmi la prima ora e 2,6 piani d'impresa.
   I numeri sono in `CALL_TOKENS`.

## Alternative scartate

- **Il programma nel modulo del seme** (aggiungere «bracciantessa» ai `names` di `job.farmer`): `upgradeFromSeed` riporta il modulo del seme
  com'è, e un universo che lo riscrive perderebbe il nome; un modulo per alias è un contenuto autosufficiente (regola 5).
- **L'impresa proposta dentro `plot.weave`** (un campo `venture` nello schema della trama, sezione 3.2): toccava il formato di `plots.json`
  e il suo revisore per una cosa che il Narratore sa dire meglio dopo, con il luogo e i mestieri davanti; una chiamata in più ogni tre giorni.
- **Le carte dei programmi e delle imprese**: un tipo di carta nuovo (`job:`), con la collezione e l'eredità; non chiesto, e un programma
  conta per l'universo, non per chi lo colleziona.
- **La prova a secco nel banco** (sezione 1.2: il programma un giorno intero su un luogo di prova): il controllo per riferimento ferma già i
  terreni e gli oggetti che non ci sono; ciò che un compito non trova a tempo di gioco si salta (`sys.work`). Resta per dopo.
- **`ai.maxMestieri` in lobby**: il tetto è del kernel (`MAX_WRITTEN_JOBS`) e il ritmo della manopola `lives`, fissa a partita in corso
  (ADR-0133): nessuna regolazione in più.

## Conseguenze

- `tests/mestieri-narratore.test.ts`: il piano come dato (buono, ciò che torna indietro, `none`), l'alias, `halted`, il censimento e la stima,
  l'effetto anche in italiano; nel kernel intero il mestiere in coda scritto una volta per due individui e lavorato, l'alias che non tocca il
  seme, il rinvio una volta, nessuna chiamata a Cronaca; l'impresa del Referente su terreno libero con la squadra, la festa di «Altro…» fermata
  e ripresa, quella di una trama una volta ogni tre giorni.
- Kernel 0.13.23 (compatibile: due compiti, un effetto, un incarico del Referente, un campo facoltativo delle imprese, moduli `data` nuovi; un
  kernel di prima legge un alias come un programma scartato e un effetto `venture` come sconosciuto, senza danno).
- Sicurezza: nessuna superficie nuova. Nessuna rotta né messaggio sul filo; il Referente scrive un'impresa solo per il master; l'effetto
  `venture` passa dal giudizio di «Altro…» (il suo ritmo `heavy`, regola 8e), e da un'azione imparata al più ogni cinque minuti del mondo,
  e lo paga chi agisce, un piano alla volta; i moduli nuovi sono
  `data` senza codice; il file delle imprese lo scrive solo il kernel e non esce ai client.
- Restano al progetto: i bivi (`npc.decide`, T245h), le vite lunghe (T245i), la prova a secco nel banco.
