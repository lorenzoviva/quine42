# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 27/12/2026 alle 23:35 CET, epoca 1312 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **38 %** (reset 31/12 17:00 CET), 5h **72 %** alle 23:27 (reset **2:20 CET** del 28/12); `Gemini Models` settimana **2 %** (reset 29/12 06:08 CET); modalità **manuale** dal 23/12: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Il conto della settimana, coi consumi veri e mai con le stime:** un punto vale 22-24 $; due task insieme, orchestratore compreso, ne prendono uno l'ora. Un task consuma in media 0,7 punti a `high`, 1,1 a `extra`, 3 a `max` (il 38 % di quanto stimato, su 27 task dal 24/12) e dura 3, 4 e 7 ore. Dei 38 delle 23:30 a `T840` ne arrivano 34 con ciò che è già deciso, 31 coi tre delle domande 15 e 16, 30 anche con `T854` (domanda 19); con `T841`, `T842` e l'orchestratore ne chiede da 20 a 34 (una Genesi da 2,3 a 4). **`T840` deve partire con almeno 28 punti:** rifai il conto prima di lanciare `T823` e quei quattro. Un turno dell'orchestratore costa 2-3 $: chiudilo presto. Niente task su `fable`.
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; le generazioni di `T840` e `T841` le lancia il task stesso con `npm run genera -- … --via coda`. Il processo in moto non conosce ancora `rigenera: testi` (`T838`): `riavvia --dopo` solo se quel giro serve dal generatore.
- **Base `3d`:** kernel **0.14.79** (`T838`, ADR-0458). Primi liberi: 0.14.80, ADR-0459, V-084, di chi chiude prima fra `T836` e `T839`; appena il primo è nel base si scrivono all'altro i suoi (`SendMessage`), con l'ordine di rifare `git merge 3d`. L'ultima suite intera sul codice di tutti è di `T838` (3 rossi corretti dopo, coi test mirati). Sotto carico vanno fuori tempo `themes` steampunk, `mj-pieces` e i 300 luoghi di `sidera`, e `abbonamenti` a volte prende un errore della CLI vera. Rossi noti solo in questo worktree: `docs/.tmp` (`documenti`) e «avvio.md d'esempio» (`pipeline`).
- **I mondi di `T743`** (fuori da git) sono in `.claude/worktrees/mondi-t743/universes/`: si leggono e si copiano, **mai si scrivono**. Le copie giocate dall'autore: `.claude/worktrees/beta-run-5/universes/` (tag `prima-della-run-5`).
- **Gli universi dell'autore in `universes/` si riaprono tutti.** Le `beta-run-*` hanno il codice di prima: il `neapolis` della run 4 non si apre col suo server.
- **Il forte dell'autore** (`lab/mjx/models/handmade/forte-handmade-mj.xml`) e le sue copie precedenti non si toccano.
- **Piattaforma:** pagina su 4242, Chrome aperto. `npx vitest` va in ogni worktree. `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.
- **Il disco C: ha 9,3 GB liberi alle 23:27, come alle 21:45** (prima ne perdeva 0,12 l'ora: a quel ritmo è pieno la sera del 30). 14 GB sono cache vecchie del gioco nel suo Chrome: l'autore ha in chat il comando per toglierle, a browser libero. `df -h /c`; sotto i 6 GB ridiglielo.

## Pronti e priorità

- **Lo step 47 è la priorità** (`T828`-`T842`, approvati, dalle note della run 5: `docs/userchats/to-do-2026-12-26.md`), con una scadenza: **la run 6 pronta entro la sera del 30** (il credito API scade il 1° gennaio).
- **Su Claude:** `T839` (il traffico e l'autobus, `max`, dalle 21:06, fine verso le 4 del 28) e `T836` (i segni del mondo sulle case singole, `high`, dalle 23:29, fine verso le 2:30).
- **Al prossimo posto libero:** finita `T836` entra `T823`, anche se `T839` non ha chiuso (prima si scrive nel suo blocco che mezzi e campi `T839` ha aggiunto a `world.settings`); finita `T839` entra `T851`, se il conto lo permette, se no `T845`.
- **L'ordine su Claude:** su un posto `T839`, poi `T851` e `T850`; sull'altro `T836`, `T823` (fino alle 6 circa del 28), poi `T846` e, se l'autore dice A alla domanda 19, `T854`; `T840` (i tre mondi nuovi al posto dei vecchi) verso le 13 del 28, al più tardi il **29 a mezzogiorno**. **Tutti prima di `T840`** (autore, 27/12: i mondi si rifanno una volta sola), `T851`, `T850` e `T846` solo con la regola delle domande 15 e 16. Accanto a `T840`, che non li aspetta: `T845` (la gente sale le scale), poi `T853` (chi si ripara dalla pioggia). Poi `T841` (le altre tre Genesi, 6 ore l'una) e `T842` (la run 6); `T852` dopo.
- **Su Gemini niente fino al 29/12:** resta il 2 % della settimana, e `neon` consuma da 2 a 6 volte la stima.
- **Lasciato aperto dai task finiti:** è tutto nei blocchi di `T839`-`T842`, `T845`, `T846` e `T850`-`T853`; il più lungo è `T840`. I testi di `T838` a schermo non li ha visti nessuno (`T840`, in molti `T842`), e alla Genesi nessun modello vero li ha ancora scritti (`T841`); `T842` guarda la prima libreria di un modello vero (`T789`). Da proporre dopo la run 6: il Referente chiede un impianto o un ipogeo; il Cartografo scrive una forma a programma.
- **Gli arredi sono di ogni universo** (autore, 26/12): l'elenco lo scrive il Concilio alla Genesi, il tema del seme è solo il punto di partenza; semaforo, cartelli, idrante, parchimetro e cartellone valgono solo per `neapolis`. **Lo stesso per mezzi, mobili e stanze** (`T823`).
- **Se il tempo o la settimana stringono** (si guarda il 28 alle 20): `T840` smette di aspettare, nell'ordine, `T846`, `T850`, `T851`, `T823` e `T839` (vogliono poi un altro giro del generatore), che vanno a dopo il reset. Poi la run 6 parte coi mondi pronti: si toglie `T841` dalle dipendenze di `T842`.
- **Coppie da evitare** (stessi file): `T853` con `T845` (`npc/`); `T823`, `T846` e `T854` fra loro (`contract.ts`); `T851` e `T850` fra loro e con `T839` (`entities.ts`).
- **Il turno dei test è la strozzatura:** una suite intera sotto carico dura 50 minuti; `T836` fa solo i test mirati, la suite dopo di lei è di `T839`.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415; restano `T823` e i tre nati da `T789`, `T854`-`T856`, da approvare. Poi, della Fase I, restano il server di beta (`T45f`), la guida (`T237`) e la 1.0.0 (`T401`).
- **Integrati di recente** (`dossier Txx`): `T838` (i testi che si leggono), `T789` (le librerie `lib.*`), `T835` (arredi di strada e cartelli), `T813` (il tempo che fa), `T828` (rotaie). Da far ascoltare all'autore: la pioggia (`docs/catture/T813/README.md`) e gli effetti di `T817` (`lab/banco/effetti/`).

## Attese dall'autore

- **Domande 15 e 16 (D/T850 le ruote e le bestie da tiro, D/T851 i treni della metropolitana), rimandate dall'autore al 28/12:** con `T846`; approvati tutti e tre. **La regola detta in chat il 27/12, valida finché l'autore non dice altro:** finiti i task di adesso, i tre (circa 3 punti e 8 ore in due posti) partono prima di `T840` se il conto gli lascia almeno 28 punti; se no parte `T845` e sceglie lui. **Al primo turno del 28 dalle 7 in poi portagli il conto vero.** Chi resta fuori si toglie dalle dipendenze di `T840` e prende `T842` nelle sue.
- **Domanda 19 (D/T854), fatta il 27/12 alle 21:55:** quando si fanno `T854` (il richiamo a tempo), `T855` (la moneta) e `T856` (i dati di una cosa portata). Consiglio A: `T854` prima di `T840`, dopo i tre qui sopra e con la stessa regola dei 28 punti; `T855` e `T856` dopo la run 6 (la loro riga ha già `T842`). Sulla A (o se approva `T854` dalla pagina) `T854` va anche nelle dipendenze di `T840`.
- Il credito API di Anthropic per la run 6 (`T842`): la run 5 ha speso 8,41 $, ne restano circa 80, fino al 31/12.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo di Claude, settimanale e di sessione, **raddoppiato**; `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`), mai le API; il credito API di Anthropic serve solo a giocare (autore, 26/12).
- **Due task su Claude insieme, con parsimonia (autore, 25/12: «evita di far bloccare tutto»):** li regge lo script (ADR-0438): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato. **Il secondo vuole sempre `--rischio`** (gli slot dinamici sono a 1). **Nella prima mezz'ora dopo un reset il conto dello script è troppo nero** (15 punti l'ora a task): misurati 6-14 l'ora in due, orchestratore compreso. Fai il conto col ritmo degli ultimi minuti: se resta almeno il 20 % lancia, se no `aspetta`.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser; `agy-opus`/`agy-sonnet` no: la loro settimana vale meno di un task.
- **Qualità e disciplina:** sforzo alto (l'orchestratore a `max`, autore 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza; a un task in corso su Claude si può scrivere con `SendMessage` (nome da `ListAgents`), solo per l'ordine d'ingresso e i numeri, mai per cambiare il compito, e **lo legge solo fra un'attesa e l'altra**; un riavvio chiude il turno dell'orchestratore dopo 15 minuti; dopo una caduta di rete chi aspettava un comando in sottofondo lo riprende la pipeline: mai `interrompi`, che butta la suite.

## Ultime 2 epoche

- **1311 (claude):** `T789` nel base (0.14.78), `T838` lanciata; `T854`, `T855` e `T856` scritti dalle mancanze che `T789` ha trovato, domanda 19 all'autore.
- **1312 (claude):** `T838` nel base (0.14.79), `T836` lanciata; ciò che resta da guardare dei testi è nei blocchi di `T840`, `T841` e `T842`.
