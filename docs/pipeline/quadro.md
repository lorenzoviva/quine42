# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 27/12/2026 alle 14:05 CET, epoca 1304 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **45 %** (reset 31/12 17:00 CET), 5h **71 %** alle 14:00 (reset **16:20 CET** del 27/12); `Gemini Models` settimana **3 %** (reset 29/12 06:08 CET); modalità **manuale** dal 23/12 00:46 CET: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Il conto della settimana:** un punto vale 22-24 $; due task insieme, orchestratore compreso, ne prendono uno l'ora (11 in 12 ore). Un task costa in media 17 $ a `high`, 36 a `extra`, 50-85 a `max`, e dura 3, 4 e 7 ore. Ciò che resta prima di `T840` vuole 12-15 punti: ne restano 30-33 a `T840`, che con `T841` e l'orchestratore ne chiede fino a 34. **`T840` deve partire con almeno 28 punti:** prima di lanciare `T839`, `T823` e `T789` rifai il conto («Se il tempo o la settimana stringono»). Un turno dell'orchestratore costa 2-3 $: chiudilo presto. Niente task su `fable`.
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; le generazioni di `T840` e `T841` le lancia il task stesso con `npm run genera -- … --via coda`.
- **Base `3d`:** kernel **0.14.72** (`T837`, ADR-0452); **`T795` entra per primo** (0.14.74, ADR-0454), poi `T833` (0.14.75, ADR-0453: gliel'ho scritto alle 13:43, fonde `task/T795` prima della sua suite); la prima voce di sicurezza libera è V-082. L'ultima suite intera, di `T837`: 6 766 test, tutti verdi. Sotto carico vanno fuori tempo `themes` steampunk e i 300 luoghi di `sidera`, e `abbonamenti` a volte prende un errore della CLI vera. Solo in questo worktree: 1 `docs/.tmp` in `documenti.test.ts` e, a una domanda di lancio aperta, «avvio.md d'esempio» di `pipeline.test.ts` (legge lo stato vivo).
- **I mondi di `T743`** (fuori da git) sono in `.claude/worktrees/mondi-t743/universes/`: si leggono e si copiano, **mai si scrivono**. Le copie giocate dall'autore sono in `.claude/worktrees/beta-run-5/universes/` (tag `prima-della-run-5`): si leggono, servono a riprodurre le sue note.
- **Gli universi dell'autore in `universes/` si riaprono tutti.** Le cartelle `beta-run-*` hanno il codice di prima: il `neapolis` della run 4 non va aperto col suo server.
- **Il forte dell'autore** è `lab/mjx/models/handmade/forte-handmade-mj.xml`: nessuno lo tocca, e nemmeno le copie precedenti.
- **Piattaforma:** col codice di `T815`, accesa dal 26/12 alle 20:28 (pagina su 4242, Chrome aperto). `npx vitest` va in ogni worktree. `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.
- **Il disco C: ha 10,4 GB liberi** (erano 6,2): `T848` ha tolto le cartelle `quine-*` delle nostre prove, e da ora si tolgono da sole. Restano 14 GB di cache vecchie del gioco nel Chrome dell'autore, che dal 26/12 ha il comando per toglierle.

## Pronti e priorità

- **Lo step 47 è la priorità** (`T828`-`T842`, approvati, dalle note della run 5: `docs/userchats/to-do-2026-12-26.md`), con una scadenza: **la run 6 pronta entro la sera del 30**, perché il credito API scade il 1° gennaio.
- **Su Claude, in corso, tutti e due alla suite finale:** `T795` (impianti e ipogei del Concilio, `extra`), verso le 14:15; `T833` (i mezzi di terra, `max`), verso le 15:15.
- **Il riavvio è prenotato** (`riavvia --dopo T849`, 14:02): finché `T795` e `T833` non finiscono e `T849` non è nel base non parte altro, nemmeno sul posto libero. Integra i tre man mano. Subito dopo il riavvio `lancia T835 --rischio` e `lancia T828 --rischio`. Se alle 16:20 `T833` è ancora lontano dalla fine: `riavvia --annulla`, `lancia T828 --rischio`, e il riavvio aspetta il prossimo paio vicino. Lo stesso se `T849` resta fermo sulla settimana di Gemini: `T847` da solo basta, il riavvio si dà senza di lui.
- **L'ordine su Claude:** su un posto `T833`, `T835`, `T839` (il traffico), `T789`; sull'altro `T795`, `T828`, `T813`, `T838`, `T836`, `T823`. **Tutti prima di `T840`** (autore, 27/12: i mondi si rifanno una volta sola): circa 20 ore dalle 11:30 del 27, se non ci sono fermate. `T845` (la gente sale le scale, approvato il 27) accanto a `T840`, che non lo aspetta. `T840` (i tre mondi nuovi al posto dei vecchi) parte entro il **29 a mezzogiorno**; poi `T841` (le altre tre Genesi, 6 ore l'una) e `T842` (la run 6).
- **Su `hydrogen`:** `T847` (la ripresa dopo la rete) è nel base e vale dal riavvio; `T849`, dalle 14:03, ne chiude un buco: per 2-30 secondi dopo la fine di una suite il task svegliato sembrava ancora fermo, e il controllo (ogni 60 s) lo avrebbe fermato. Poi niente su Gemini fino al 29/12: resta il 3 %, e `neon` consuma da 2 a 6 volte la stima.
- **Lasciato aperto dai task finiti, già nei blocchi:** targhe, insegne e nomi delle linee in un mondo appena nato: punto 5 di `T835`. L'«Ippodromo» senza ippodromo, i tavoli nei box, il centro commerciale e la difesa promessi dalla bibbia che prendono un edificio qualunque: `T795`. In molti l'etichetta di chi cammina non dice dove va: `T838`. Gatti e muli generici, la gente per il castello di Roccaserena: `T840`. Arredi di cortile e castello visti in molti: `T842`. Chi ha il letto di sopra dorme per terra: `T845`. La testa fuori dall'utilitaria: `T833`. Le grandi opere degli altri mondi: `T846` (domanda 14).
- **Gli arredi sono di ogni universo** (autore, 26/12): l'elenco lo scrive il Concilio alla Genesi, il tema del seme è solo il punto di partenza; semaforo, cartelli, idrante, parchimetro e cartellone valgono solo per `neapolis`. **Lo stesso per mezzi, mobili e stanze** (`T823`).
- **Se il tempo o la settimana stringono** (si guarda il 28 alle 20): `T840` smette di aspettare, nell'ordine, `T789` (entra da sé aprendo un mondo), `T823` e `T839` (vogliono poi un altro giro del generatore), che vanno a dopo il reset. Poi la run 6 parte coi mondi pronti: si toglie `T841` dalle dipendenze di `T842`.
- **Coppie da evitare** (stessi file): `T835` con `T833`, `T836` e `T838`; `T795` con `T838` (`contract.ts`, il censimento dei compiti); `T813` e `T838` con `T845` (`npc/`, `hoverAt`); `T823` con `T839` (i mezzi di `world.settings`).
- **Il turno dei test è la strozzatura:** una suite intera sotto carico dura 50 minuti; i task piccoli (`T836`, `T828`) fanno i test mirati e la lasciano al primo grande che finisce più avanti.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415; restano `T789`, `T795`, `T813`, `T823`. Le espressioni che nel kernel riconoscono le cose di un mondo dal nome sono 110 in 32 file (più 67 nei modelli locali): `tests/contratto.test.ts` non le lascia crescere. Finiti gli step 46 e 47, della Fase I restano il server di beta (`T45f`), la guida (`T237`) e la 1.0.0 (`T401`).
- **Integrati di recente** (`dossier Txx`): `T847`, `T848` (le cartelle temporanee), `T837` (il castello, ADR-0452), `T832` (le pose e i posti, ADR-0451), `T834` (gli arredi all'aperto, ADR-0450), `T830` (ADR-0449), `T831` (ADR-0448), `T817` (i suoni da far ascoltare all'autore con `lab/banco/effetti/`).

## Attese dall'autore

- **Domanda 14 (D/T846):** il Concilio scrive le grandi opere degli altri mondi? Consiglio A, dopo la run 6.
- Il credito API di Anthropic per la run 6 (`T842`): la run 5 ha speso 8,41 $, ne restano circa 80, fino al 31/12.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo di Claude, settimanale e di sessione, **raddoppiato**; `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`), mai le API; il credito API di Anthropic serve solo a giocare (autore, 26/12).
- **Due task su Claude insieme, con parsimonia (autore, 25/12 22:15; «evita di far bloccare tutto»):** li regge lo script (ADR-0438): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato. **Il secondo vuole sempre `--rischio`** (gli slot dinamici sono a 1). **Nella prima mezz'ora dopo un reset il conto dello script è troppo nero** (15 punti l'ora a task): misurati 6-11 l'ora in due, orchestratore compreso. Fai il conto col ritmo degli ultimi minuti: se resta almeno il 20 % lancia, se no `aspetta`.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser; `agy-opus`/`agy-sonnet` no: la loro settimana vale meno di un task.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza; a un task in corso su Claude si può scrivere con `SendMessage` (nome da `ListAgents`), solo per l'ordine d'ingresso e i numeri, mai per cambiare il compito; un riavvio chiude il turno dell'orchestratore dopo 15 minuti; fino al riavvio con `T847`, dopo una caduta di rete la pipeline riprende solo i task col processo uscito: chi aspettava un comando in sottofondo resta «in corso» ma fermo, e si sveglia con `SendMessage`, mai con `interrompi`, che butta la suite.

## Ultime 2 epoche

- **1303 (claude):** `T848` nel base (3,8 GB tornati liberi su C:); l'autore ha approvato `T845` e `T847` dalla pagina (domande 13 e 15, A), lanciato `T847`.
- **1304 (claude):** `T847` nel base, scritto e lanciato `T849` che lo completa, riavvio prenotato.
