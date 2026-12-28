# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi: [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 28/12/2026 alle 15:56 CET, epoca 1317 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **28 %** (reset 31/12 17:00 CET), 5h **84 %** alle 15:51 (reset **17:20 CET**); `Gemini Models` settimana **2 %** (reset 29/12 06:08 CET); modalità **manuale** dal 23/12: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Il conto della settimana, dai consumi veri degli ultimi 27 task:** un punto vale 22-24 $. In media un task a `high` costa 0,55 punti e 2 ore, a `extra` 1 punto e 4 ore, a `max` 3 punti e 7 ore; con due insieme che si contendono test e browser anche il triplo (`T855` 2 ore e 0,5 punti, `T851` 5 ore e 1,7 punti, `T839` 14 ore e 6,5 punti). Due insieme, orchestratore compreso, da 0,5 a 1 punto l'ora. A `T840` ne arrivano **23 circa**, più i 60 $ di credito API che ne valgono 2,5; con `T841` e `T842` ne chiede da 20 a 34. **Il margine dei 28 punti non è più una condizione** (autore, 28/12). Un turno dell'orchestratore costa 2-3 $: chiudilo presto. Niente task su `fable`.
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; le generazioni di `T840` e `T841` le lancia il task stesso con `npm run genera -- … --via coda`. Il processo in moto non conosce `rigenera: testi` (`T838`) né `moneta` (`T855`): `riavvia --dopo` solo se serve dal generatore.
- **Base `3d`:** kernel **0.14.86** (`T851`, ADR-0464, V-086). `T854` ha già presi 0.14.87, ADR-0465 e V-087, e `T850` lo sa. Chi chiude per secondo fa `git merge 3d` prima della suite. Sotto carico vanno fuori tempo `mj-pieces`, `compositore`, `regolazioni` e i 300 luoghi di `sidera` (da soli passano), e `abbonamenti` a volte prende un errore della CLI vera. Rossi noti solo in questo worktree: `docs/.tmp` (`documenti`) e «avvio.md d'esempio» (`pipeline`).
- **I mondi di `T743`** (fuori da git) sono in `.claude/worktrees/mondi-t743/universes/`: si leggono e si copiano, **mai si scrivono**. Quelle giocate dall'autore: `beta-run-5/universes/` (tag `prima-della-run-5`).
- **Gli universi dell'autore in `universes/` si riaprono tutti**; il `neapolis` della run 4 non si apre col server di quella run.
- **Il forte dell'autore** (`lab/mjx/models/handmade/forte-handmade-mj.xml`) e le sue copie precedenti non si toccano.
- **Piattaforma:** pagina su 4242, Chrome aperto. `npx vitest` va in ogni worktree. `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.
- **Il disco C: ha 8,7 GB liberi alle 15:51** (9,3 all'1:23). 14 GB sono cache vecchie del gioco nel suo Chrome: ha in chat il comando per toglierle. `df -h /c`; sotto i 6 GB ridiglielo.

## Pronti e priorità

- **Lo step 47 è la priorità** (`T828`-`T842` e i nati dopo, approvati tranne `T857`, dalle note della run 5: `docs/userchats/to-do-2026-12-26.md`).
- **Deciso dall'autore il 28/12: tutti i task che cambiano il seme passano prima di `T840`**, anche oltre il margine; la run 6, se serve, va a gennaio. `T840` li ha nelle dipendenze e il suo blocco dice già che cosa portare di ognuno nei mondi. Non riaprire la questione.
- **Su Claude adesso:** `T850` (le ruote girano, e i nomi dei mezzi; `extra`, dalle 15:54, fine fra le 20 e le 23) e `T854` (il richiamo a tempo, `high`, alla suite finale: fine fra le 16:30 e le 17:30; poi fonde `3d` senza rifare la suite intera, i conflitti sono solo versione e catalogo).
- **Le due file, una per posto** (ogni lancio con `--rischio`):
  - finita `T854`: `T856` (i dati di una cosa portata);
  - finita `T850`: `T852` (una terra calda non nasce sulla neve) → `T853` (chi si ripara dalla pioggia).
  - Se una fila resta indietro, l'altra le prende `T852`. Ogni file tiene insieme chi tocca gli stessi sorgenti: `T854` e `T856` `Host` e il preludio, `T852` e `T853` `sys.weather`. Tutti toccano `contract.ts`: chi chiude per secondo fonde.
- **Poi `T840`** (i tre mondi nuovi al posto dei vecchi), nella notte fra il 28 e il 29, con accanto `T845` (la gente sale le scale: solo kernel, non cambia il seme) e poi `T857`, se l'autore dice A alla domanda 20. Poi `T841` (le altre tre Genesi, 6 ore l'una) e `T842` (la run 6), pronta per la sera del 30 se tutto fila; se no si finisce col credito nuovo del 31/12 e la run va a gennaio.
- **Su Gemini niente fino al 29/12:** resta il 2 % della settimana, e `neon` consuma da 2 a 6 volte la stima.
- **Lasciato aperto dai task finiti:** è tutto nei blocchi di `T840`-`T842`, `T845` e `T850`, `T852`-`T854`, `T856` e `T857`. I testi di `T838` a schermo non li ha visti nessuno (`T840`, in molti `T842`); alla Genesi nessun modello vero ha ancora scritto né quelli né gli ornamenti di `T836` né la moneta di `T855` (`T841`); `T842` guarda la prima libreria di un modello vero (`T789`). Da proporre dopo la run 6: la gente del mondo che prende la metropolitana (`T851`); un capolinea dove l'autobus gira (`T839`: finché qualcuno guarda resta lì con le porte aperte); il Referente chiede un impianto, un ipogeo o una grande opera; un set di complessi per le altre ambientazioni; il Cartografo scrive una forma a programma.
- **Gli arredi, i mezzi, i mobili e le stanze sono di ogni universo** (autore, 26/12): l'elenco lo scrive il Concilio alla Genesi, il tema del seme è solo il punto di partenza; semaforo, cartelli, idrante, parchimetro e cartellone valgono solo per `neapolis`.
- **Il turno dei test è la strozzatura:** una suite intera sotto carico dura 50 minuti.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415; restano `T854` e `T856`. Poi, della Fase I, restano il server di beta (`T45f`), la guida (`T237`) e la 1.0.0 (`T401`).
- **Integrati di recente** (`dossier Txx`): `T851` (la metropolitana di `neapolis` corre, anche in molti, foto in `docs/catture/T851/`), `T855` (la moneta di ogni mondo: `--rigenera moneta`, `items.pay`), `T839` (il traffico guidato dalla gente e l'autobus con fermate e orario, foto in `docs/catture/T839/`), `T846` (la grande opera di una terra scritta dall'Architetto, foto in `docs/catture/T846/`), `T823` (mezzi, mobili e stanze di ogni universo: in `T840` li chiede `--giro elenchi`), `T836` (i segni sulle case, foto in `docs/catture/T836/`), `T838` (i testi che si leggono), `T789` (le librerie `lib.*`), `T835` (arredi di strada e cartelli), `T813` (il tempo che fa). Da far ascoltare all'autore: la pioggia (`docs/catture/T813/`) e gli effetti di `T817` (`lab/banco/effetti/`).

## Attese dall'autore

- **Domanda 20 (`domande/T857.md`), aperta dal 28/12 alle 15:57:** quando si correggono i quattro difetti rimasti sotto il suolo (`T857`, da approvare). Consiglio A: prima della run 6, dopo `T845`.
- **Il credito API di Anthropic** (ne restano circa 80 $, la run 5 ne ha presi 8,41; scade il 1° gennaio): fino a 60 $ per generare in `T840` e `T841`, gli altri per la run 6. Detto all'autore il 28/12: se vuole un'altra spartizione lo dice lui.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo di Claude, settimanale e di sessione, **raddoppiato**; `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione** (autore, 28/12, al posto della regola del 26/12): il credito omaggio delle API si può usare, entro i 60 $ detti sopra e solo dentro `T840` e `T841`; il resto sull'abbonamento (il generatore resta `api: false`).
- **Due task su Claude insieme, con parsimonia (autore, 25/12: «evita di far bloccare tutto»):** li regge lo script (ADR-0438): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato. **Il secondo vuole sempre `--rischio`** (gli slot dinamici sono a 1). **Nella prima mezz'ora dopo un reset il conto dello script è troppo nero**: misurati 6-14 punti l'ora in due, orchestratore compreso. Fai il conto col ritmo degli ultimi minuti: se resta almeno il 20 % lancia, se no `aspetta`.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser; `agy-opus`/`agy-sonnet` no: la loro settimana vale meno di un task.
- **Qualità e disciplina:** sforzo alto (l'orchestratore a `max`, autore 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza; a un task in corso su Claude si può scrivere con `SendMessage` (nome da `ListAgents`), solo per l'ordine d'ingresso e i numeri, mai per cambiare il compito, e **lo legge solo fra un'attesa e l'altra**; un riavvio chiude il turno dell'orchestratore dopo 15 minuti; dopo una caduta di rete chi aspettava un comando in sottofondo lo riprende la pipeline: mai `interrompi`, che butta la suite.

## Ultime 2 epoche

- **1316 (claude):** `T839` nel base (0.14.84), `T851` lanciata accanto a `T855`; in `T850` e `T840` i nomi dei mezzi che dicono dove sono parcheggiati, in `T854` l'orologio del traffico.
- **1317 (claude):** `T855` e `T851` nel base (0.14.85 e 0.14.86), `T854` e `T850` lanciate; in `T840` la moneta, chi vende e la carrozza della metropolitana; `T857` proposta con la domanda 20.
