# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 27/12/2026 alle 20:05 CET, epoca 1309 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **41 %** (reset 31/12 17:00 CET), 5h **74 %** alle 19:57 (reset **21:20 CET** del 27/12); `Gemini Models` settimana **2 %** (reset 29/12 06:08 CET); modalità **manuale** dal 23/12: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Il conto della settimana, coi consumi veri e mai con le stime:** un punto vale 22-24 $; due task insieme, orchestratore compreso, ne prendono uno l'ora. Un task consuma in media 0,7 punti a `high`, 1,1 a `extra`, 3 a `max` (il 38 % di quanto stimato, su 26 task dal 24/12) e dura 3, 4 e 7 ore. Ciò che resta prima di `T840` vuole circa 7 punti: gliene arrivano 34, e con `T841`, `T842` e l'orchestratore ne chiede da 20 a 34 (una Genesi da 2,3 a 4). **`T840` deve partire con almeno 28 punti:** rifai il conto prima di lanciare `T839`, `T823` e i tre delle domande 15 e 16. Un turno dell'orchestratore costa 2-3 $: chiudilo presto. Niente task su `fable`.
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; le generazioni di `T840` e `T841` le lancia il task stesso con `npm run genera -- … --via coda`.
- **Base `3d`:** kernel **0.14.76** (`T813`, ADR-0455): la sua suite intera vale anche per `T828` (6 856 verdi; due conti corretti dopo, riprovati da soli). `T835` prende ADR-0456 e 0.14.77 e dopo il merge fa solo i test mirati: **la suite intera sul codice di tutti e due la fa `T789`**. Primi liberi poi: ADR-0457, V-082. Sotto carico vanno fuori tempo `themes` steampunk e i 300 luoghi di `sidera`, e `abbonamenti` a volte prende un errore della CLI vera. Solo in questo worktree: 1 `docs/.tmp` in `documenti.test.ts` e, a una domanda di lancio aperta, «avvio.md d'esempio» di `pipeline.test.ts`.
- **I mondi di `T743`** (fuori da git) sono in `.claude/worktrees/mondi-t743/universes/`: si leggono e si copiano, **mai si scrivono**. Le copie giocate dall'autore sono in `.claude/worktrees/beta-run-5/universes/` (tag `prima-della-run-5`), per riprodurre le sue note.
- **Gli universi dell'autore in `universes/` si riaprono tutti.** Le cartelle `beta-run-*` hanno il codice di prima: il `neapolis` della run 4 non va aperto col suo server.
- **Il forte dell'autore** (`lab/mjx/models/handmade/forte-handmade-mj.xml`) e le sue copie precedenti non si toccano.
- **Piattaforma:** pagina su 4242, Chrome aperto. `npx vitest` va in ogni worktree. `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.
- **Il disco C: ha 9,6 GB liberi:** le cartelle `quine-*` delle prove si tolgono da sole. Altri 14 GB di cache vecchie del gioco stanno nel Chrome dell'autore, che ha il comando per toglierle.

## Pronti e priorità

- **Lo step 47 è la priorità** (`T828`-`T842`, approvati, dalle note della run 5: `docs/userchats/to-do-2026-12-26.md`), con una scadenza: **la run 6 pronta entro la sera del 30**, perché il credito API scade il 1° gennaio.
- **Su Claude:** `T835` (arredi di strada e cartelli, `extra`, all'ultima suite; alle 19:55 ha avuto il messaggio di rifare poi `git merge 3d`, 4 file in conflitto con `T813`: se chiude senza averlo fatto serve un task «Integrare T835») e `T789` (`lib.*`, `high`, dalle 19:55, fine verso le 22:30).
- **Al prossimo posto libero:** finita `T835` (verso le 21) entra `T839` (`max`, circa 7 ore, il più lungo); finita `T789` entra `T838`, se `T835` è già nel base.
- **L'ordine su Claude:** su un posto `T835`, `T839` (il traffico); sull'altro `T789`, `T838`, `T836`, `T823`: fine verso le 6 del 28, se non ci sono fermate. **Tutti prima di `T840`** (autore, 27/12: i mondi si rifanno una volta sola). Poi, se la regola delle domande 15 e 16 lo permette, `T851` e `T850` su un posto, `T846` e `T845` (la gente sale le scale) sull'altro, e `T840` verso le 13 del 28; se no `T845` accanto a `T840`, che non lo aspetta. `T840` (i tre mondi nuovi al posto dei vecchi) parte entro il **29 a mezzogiorno**; poi `T841` (le altre tre Genesi, 6 ore l'una) e `T842` (la run 6).
- **Su Gemini niente fino al 29/12:** resta il 2 % della settimana, e `neon` consuma da 2 a 6 volte la stima.
- **Lasciato aperto dai task finiti:** è tutto nei blocchi di `T835`, `T838`-`T842`, `T845`, `T846` e `T850`-`T853`; `T840` ha l'elenco più lungo (la pista dell'«Ippodromo delle Mimose», le «Sabbie di Kesh-Amar» sulla neve, la gente del castello, i generici mai guidati, le prime risposte vere di `T795`). Da proporre dopo la run 6, dallo step 46: il Referente chiede un impianto o un ipogeo per il master; il Cartografo scrive una forma a programma.
- **Gli arredi sono di ogni universo** (autore, 26/12): l'elenco lo scrive il Concilio alla Genesi, il tema del seme è solo il punto di partenza; semaforo, cartelli, idrante, parchimetro e cartellone valgono solo per `neapolis`. **Lo stesso per mezzi, mobili e stanze** (`T823`).
- **Se il tempo o la settimana stringono** (si guarda il 28 alle 20): `T840` smette di aspettare, nell'ordine, `T846`, `T850`, `T851`, `T823` e `T839` (vogliono poi un altro giro del generatore), che vanno a dopo il reset. Poi la run 6 parte coi mondi pronti: si toglie `T841` dalle dipendenze di `T842`.
- **Coppie da evitare** (stessi file): `T835` con `T836` e `T838`; `T838` e `T853` con `T845` (`npc/`, `hoverAt`); `T823` con `T839` (i mezzi di `world.settings`) e con `T846` (`contract.ts`); `T851` e `T850` fra loro e con `T839` (`entities.ts`).
- **Il turno dei test è la strozzatura:** una suite intera sotto carico dura 50 minuti; i task piccoli (`T836`) fanno i test mirati e la lasciano al primo grande.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415; restano `T789` e `T823`. Finiti gli step 46 e 47, della Fase I restano il server di beta (`T45f`), la guida (`T237`) e la 1.0.0 (`T401`).
- **Integrati di recente** (`dossier Txx`): `T813` (il tempo che fa; il suono della pioggia, da far ascoltare all'autore: `docs/catture/T813/README.md`), `T828` (rotaie), `T833` (mezzi di terra), `T795` (impianti e ipogei del Concilio), `T837` (castello), `T832` (pose e posti), `T834` (arredi all'aperto), `T817` (i suoni da far ascoltare all'autore con `lab/banco/effetti/`).

## Attese dall'autore

- **Domande 15 e 16 (D/T850 le ruote e le bestie da tiro, D/T851 i treni della metropolitana), rimandate dall'autore al 28/12:** «vediamo domani a che punto siamo, in caso farei passare anche `T846`, `T850` e `T851`»; approvati tutti e tre. **La regola detta in chat il 27/12, valida finché l'autore non dice altro:** finiti i sette task di adesso, i tre (circa 4 punti e 8 ore in due posti) partono prima di `T840` se il conto gli lascia almeno 28 punti; se no parte `T845` e sceglie l'autore. **Al primo turno del 28 dalle 7 in poi portagli il conto vero.** Le dipendenze sono già così (`T840` li aspetta): chi resta fuori si toglie dalla riga di `T840` e prende `T842` nella sua.
- **Domande 17 (D/T852, una regione calda che cade sulla neve) e 18 (D/T853, chi si ripara dalla pioggia):** consiglio A a tutte e due. `T852` dopo la run 6 (i sei mondi li correggono nei dati `T840` e `T841`); `T853` prima della run 6, dopo `T845`. Col sì si approvano; se 17 è B, `T852` perde `T842` dalle dipendenze e `T840` lo aspetta.
- Il credito API di Anthropic per la run 6 (`T842`): la run 5 ha speso 8,41 $, ne restano circa 80, fino al 31/12.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo di Claude, settimanale e di sessione, **raddoppiato**; `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`), mai le API; il credito API di Anthropic serve solo a giocare (autore, 26/12).
- **Due task su Claude insieme, con parsimonia (autore, 25/12: «evita di far bloccare tutto»):** li regge lo script (ADR-0438): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato. **Il secondo vuole sempre `--rischio`** (gli slot dinamici sono a 1). **Nella prima mezz'ora dopo un reset il conto dello script è troppo nero** (15 punti l'ora a task): misurati 6-11 l'ora in due, orchestratore compreso. Fai il conto col ritmo degli ultimi minuti: se resta almeno il 20 % lancia, se no `aspetta`.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser; `agy-opus`/`agy-sonnet` no: la loro settimana vale meno di un task.
- **Qualità e disciplina:** sforzo alto (l'orchestratore a `max`, autore 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza; a un task in corso su Claude si può scrivere con `SendMessage` (nome da `ListAgents`), solo per l'ordine d'ingresso e i numeri, mai per cambiare il compito, e **lo legge solo fra un'attesa e l'altra**; un riavvio chiude il turno dell'orchestratore dopo 15 minuti; dopo una caduta di rete chi aspettava un comando in sottofondo lo riprende la pipeline: mai `interrompi`, che butta la suite.

## Ultime 2 epoche

- **1308 (claude):** `T828` nel base in 54 minuti, `T813` lanciata, `T851` scritto (domanda 16).
- **1309 (claude):** domande 15 e 16 rimandate dall'autore al 28, con la regola dei 28 punti; `T813` nel base, `T789` lanciata, `T852` e `T853` scritti (domande 17 e 18).
