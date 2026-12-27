# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 27/12/2026 alle 16:50 CET, epoca 1308 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **43 %** (reset 31/12 17:00 CET), 5h **97 %** alle 16:38 (reset **21:20 CET** del 27/12); `Gemini Models` settimana **2 %** (reset 29/12 06:08 CET); modalità **manuale** dal 23/12 00:46 CET: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Il conto della settimana:** un punto vale 22-24 $; due task insieme, orchestratore compreso, ne prendono uno l'ora (11 in 12 ore). Un task costa in media 17 $ a `high`, 36 a `extra`, 50-85 a `max`, e dura 3, 4 e 7 ore. Ciò che resta prima di `T840` vuole 9-11 punti: ne restano 32-34 a `T840`, che con `T841` e l'orchestratore ne chiede fino a 34. **`T840` deve partire con almeno 28 punti:** prima di lanciare `T839`, `T823` e `T789` rifai il conto («Se il tempo o la settimana stringono»). Un turno dell'orchestratore costa 2-3 $: chiudilo presto. Niente task su `fable`.
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; le generazioni di `T840` e `T841` le lancia il task stesso con `npm run genera -- … --via coda`.
- **Base `3d`:** kernel **0.14.75** (`T833`, ADR-0453; `T795`, ADR-0454): la suite intera di `T833`, 6 837 test verdi, vale per tutti e due. `T828` (solo disegno) ha fatto i test mirati: la suite intera la rifà il primo che finisce fra `T835` e `T813`. Primi liberi: ADR-0455, V-082. Sotto carico vanno fuori tempo `themes` steampunk e i 300 luoghi di `sidera`, e `abbonamenti` a volte prende un errore della CLI vera. Solo in questo worktree: 1 `docs/.tmp` in `documenti.test.ts` e, a una domanda di lancio aperta, «avvio.md d'esempio» di `pipeline.test.ts` (legge lo stato vivo).
- **I mondi di `T743`** (fuori da git) sono in `.claude/worktrees/mondi-t743/universes/`: si leggono e si copiano, **mai si scrivono**. Le copie giocate dall'autore sono in `.claude/worktrees/beta-run-5/universes/` (tag `prima-della-run-5`): si leggono, servono a riprodurre le sue note.
- **Gli universi dell'autore in `universes/` si riaprono tutti.** Le cartelle `beta-run-*` hanno il codice di prima: il `neapolis` della run 4 non va aperto col suo server.
- **Il forte dell'autore** è `lab/mjx/models/handmade/forte-handmade-mj.xml`: nessuno lo tocca, e nemmeno le copie precedenti.
- **Piattaforma:** riavviata alle 15:44 del 27/12, col codice di `T847` e `T849` (pagina su 4242, Chrome aperto). `npx vitest` va in ogni worktree. `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.
- **Il disco C: ha 9,6 GB liberi:** le cartelle `quine-*` delle prove si tolgono da sole (`T848`). Restano 14 GB di cache vecchie del gioco nel Chrome dell'autore, che dal 26/12 ha il comando per toglierle.

## Pronti e priorità

- **Lo step 47 è la priorità** (`T828`-`T842`, approvati, dalle note della run 5: `docs/userchats/to-do-2026-12-26.md`), con una scadenza: **la run 6 pronta entro la sera del 30**, perché il credito API scade il 1° gennaio.
- **Su Claude:** `T835` (arredi di strada e cartelli, `extra`, dalle 15:04, fine verso le 19) e `T813` (il tempo atmosferico, `high`, dalle 16:40, fine verso le 20).
- **Al prossimo posto libero:** finita `T835` entra `T839` (`max`, circa 7 ore, il più lungo: prima parte, meglio è); finita `T813` entra `T838`, se `T835` è già nel base.
- **L'ordine su Claude:** su un posto `T835`, `T839` (il traffico), `T789`; sull'altro `T813`, `T838`, `T836`, `T823`. **Tutti prima di `T840`** (autore, 27/12: i mondi si rifanno una volta sola): fine verso le 6 del 28, se non ci sono fermate. `T845` (la gente sale le scale) accanto a `T840`, che non lo aspetta. `T840` (i tre mondi nuovi al posto dei vecchi) parte entro il **29 a mezzogiorno**; poi `T841` (le altre tre Genesi, 6 ore l'una) e `T842` (la run 6).
- **Su Gemini niente fino al 29/12:** resta il 2 % della settimana, e `neon` consuma da 2 a 6 volte la stima.
- **Lasciato aperto dai task finiti, già nei blocchi:** targhe, insegne e nomi delle linee in un mondo appena nato: punto 5 di `T835`. L'«Ippodromo delle Mimose» di `neapolis`, dove passa un fiume e la pista non ci sta, la prima risposta vera dei compiti di `T795`, gatti e muli generici, la gente per il castello di Roccaserena: `T840`. In molti l'etichetta di chi cammina non dice dove va: `T838`. Arredi di cortile e castello visti in molti: `T842`. Chi ha il letto di sopra dorme per terra: `T845`. L'autobus passa solo nei viali: `T839`. I generici dei mezzi mai guidati nel gioco: `T840`. Ruote e zampe ferme mentre un mezzo va: `T850` (domanda 15). Nessun treno nella metropolitana, niente rotaie nei tunnel a terra: `T851` (domanda 16). Il tram che scatta al cambio di livello: `T839`, punto 4. Tre persone di `aurora` che non dormono al loro posto: `T845`, punto 6. Le grandi opere degli altri mondi: `T846`, approvato, dopo la run 6. Da proporre dopo la run 6, dallo step 46: il Referente chiede un impianto o un ipogeo per il master; il Cartografo scrive una forma a programma.
- **Gli arredi sono di ogni universo** (autore, 26/12): l'elenco lo scrive il Concilio alla Genesi, il tema del seme è solo il punto di partenza; semaforo, cartelli, idrante, parchimetro e cartellone valgono solo per `neapolis`. **Lo stesso per mezzi, mobili e stanze** (`T823`).
- **Se il tempo o la settimana stringono** (si guarda il 28 alle 20): `T840` smette di aspettare, nell'ordine, `T789` (entra da sé aprendo un mondo), `T823` e `T839` (vogliono poi un altro giro del generatore), che vanno a dopo il reset. Poi la run 6 parte coi mondi pronti: si toglie `T841` dalle dipendenze di `T842`.
- **Coppie da evitare** (stessi file): `T835` con `T836` e `T838`; `T813` e `T838` con `T845` (`npc/`, `hoverAt`); `T823` con `T839` (i mezzi di `world.settings`).
- **Il turno dei test è la strozzatura:** una suite intera sotto carico dura 50 minuti; i task piccoli (`T836`) fanno i test mirati e la lasciano al primo grande che finisce più avanti.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415; restano `T789`, `T813`, `T823`. Nel kernel il codice che parla di cose di un mondo è il 7,5 % (era l'8,1), e 110 espressioni le riconoscono dal nome: `tests/contratto.test.ts` non le lascia crescere. Finiti gli step 46 e 47, della Fase I restano il server di beta (`T45f`), la guida (`T237`) e la 1.0.0 (`T401`).
- **Integrati di recente** (`dossier Txx`): `T828` (le rotaie intere), `T833` (i mezzi di terra, ADR-0453), `T795` (impianti e ipogei del Concilio, ADR-0454), `T849`, `T847`, `T848`, `T837` (il castello, ADR-0452), `T832` (le pose e i posti, ADR-0451), `T834` (gli arredi all'aperto, ADR-0450), `T817` (i suoni da far ascoltare all'autore con `lab/banco/effetti/`).

## Attese dall'autore

- **Domanda 15 (D/T850):** le ruote girano e le bestie da tiro camminano? Consiglio A, dopo la run 6. Se B: `T850` dipende solo da `T839`, e `T840` anche da `T850`.
- **Domanda 16 (D/T851):** facciamo correre i treni della metropolitana? Consiglio A, dopo la run 6. Se B: `T851` senza dipendenze, e `T840` anche da `T851`.
- Il credito API di Anthropic per la run 6 (`T842`): la run 5 ha speso 8,41 $, ne restano circa 80, fino al 31/12.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo di Claude, settimanale e di sessione, **raddoppiato**; `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`), mai le API; il credito API di Anthropic serve solo a giocare (autore, 26/12).
- **Due task su Claude insieme, con parsimonia (autore, 25/12 22:15; «evita di far bloccare tutto»):** li regge lo script (ADR-0438): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato. **Il secondo vuole sempre `--rischio`** (gli slot dinamici sono a 1). **Nella prima mezz'ora dopo un reset il conto dello script è troppo nero** (15 punti l'ora a task): misurati 6-11 l'ora in due, orchestratore compreso. Fai il conto col ritmo degli ultimi minuti: se resta almeno il 20 % lancia, se no `aspetta`.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser; `agy-opus`/`agy-sonnet` no: la loro settimana vale meno di un task.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza; a un task in corso su Claude si può scrivere con `SendMessage` (nome da `ListAgents`), solo per l'ordine d'ingresso e i numeri, mai per cambiare il compito, e **lo legge solo fra un'attesa e l'altra** (il 27/12 dopo 55 minuti); un riavvio chiude il turno dell'orchestratore dopo 15 minuti; dopo una caduta di rete chi aspettava un comando in sottofondo lo riprende la pipeline (`T847`, `T849`): mai `interrompi`, che butta la suite.

## Ultime 2 epoche

- **1307 (claude):** `T833` nel base; riavvio chiesto fermando `T835`; domanda 14 chiusa (A, dalla pagina), domanda 15 aperta.
- **1308 (claude):** riavvio riuscito alle 15:44, `T835` ripresa; `T828` nel base in 54 minuti, `T813` lanciata, `T851` scritto (domanda 16).
