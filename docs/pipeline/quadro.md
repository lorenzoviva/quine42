# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 26/12/2026 alle 17:46 CET, epoca 1295 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **60 %** (reset 31/12 17:00 CET), 5h **18 %** alle 17:28 (reset **20:00 CET**); `Gemini Models` settimana **9 %** (reset 29/12 06:08 CET); modalità **manuale** dal 23/12 00:46 CET: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Il conto della settimana, rifatto sui dollari veri** (un punto vale circa 8 $, una finestra di 5 ore circa 60 $): un punto stimato ne costa 0,5 a sforzo `high`, 0,6 a `extra`, 1,2 a `max`. Fino al 31/12 servono circa 60 punti e ne restano 60: 36 i task (20 i quattro a `max`: `T832`, `T833`, `T837`, `T839`), 21 le Genesi e il giro sui tre mondi nuovi, il resto l'orchestratore. Se non bastano vanno a dopo il reset, in quest'ordine, `T823`, `T789`, `T839` (7 punti): non fermano le Genesi. Niente task su `fable`.
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; le generazioni di `T840` e `T841` le lancia il task stesso con `npm run genera -- … --via coda`.
- **Base `3d`:** kernel **0.14.67** (`T788`, ADR-0447, V-080); i primi liberi sono 0.14.68, ADR-0448, V-081. Suite intera fatta da `T788` sull'albero unito: 6 609 verdi; l'unico rosso del base (`lab/tests/ottima.test.ts`) l'ha tolto `T843`. Solo in questo worktree: 1 `docs/.tmp` in `documenti.test.ts` e, a una domanda di lancio aperta, «avvio.md d'esempio» di `pipeline.test.ts` (legge lo stato vivo).
- **I mondi di `T743`** (fuori da git) sono in `.claude/worktrees/mondi-t743/universes/`: si leggono e si copiano, **mai si scrivono**. Le copie giocate dall'autore sono in `.claude/worktrees/beta-run-5/universes/` (tag `prima-della-run-5`): si leggono, servono a riprodurre le sue note.
- **Gli universi dell'autore in `universes/` si riaprono tutti.** Le cartelle `beta-run-*` hanno il codice di prima: lì il `neapolis` della run 4 ha 306 commit e non va aperto col suo server.
- **Il forte dell'autore** è `lab/mjx/models/handmade/forte-handmade-mj.xml` (detto da lui il 26/12: la traduzione corretta dal nostro vecchio MJ); `forte-handmade.xml` e le altre copie sono precedenti, e nessuno le tocca.
- **Piattaforma:** col codice di `T815` dal 26/12 alle 17:22; spenta alle 17:42 con `ferma --dopo` perché l'autore riavvia il computer. Riparte con `node tools/pipeline/pipeline.mjs orchestra --porta 4242`. `npx vitest` va in ogni worktree. `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.

## Pronti e priorità

- **Lo step 47 è la priorità** (`T828`-`T842`, tutti approvati, dalle note della run 5: `docs/userchats/to-do-2026-12-26.md`), con una scadenza: **la run 6 pronta entro la sera del 30**, perché il credito API scade il 1° gennaio. Le cause lette nei file stanno già nei blocchi.
- **Su `hydrogen`:** niente in corso. `T844` è nel base (il metro dell'«ottima» è alla `v2`, misurata sul forte giusto) e ha sbloccato `T837`. Lì niente altro fino al reset della settimana di Gemini.
- **Su Claude, fino alle 20:00, `aspetta`** (risposto alle 17:38): i pronti più corti (2 %, `high`) durano da 75 a 110 minuti a 8-10 punti l'ora, e coi 18 rimasti, orchestratore compreso, la finestra può finire prima di loro. Aspettare non costa: di qui al 31 le finestre valgono circa tre volte i punti rimasti della settimana. **Al reset** `lancia T830` e `lancia T831 --rischio`; `T831` porta anche il tetto dell'Ingegnere a `max` da 0,60 a 1 $ (domanda 12, autore: B).
- **L'ordine su Claude:** `T830` → `T832` (le pose) → `T833` (i mezzi di terra) → `T839` (il traffico); sull'altro posto `T831`, `T834`, `T837`, `T835`, `T838`, `T836`, `T828`, poi `T795` e `T813`. Tutto ciò che cambia quel che scrive una Genesi (`T831`, `T833`-`T838`, `T795`, `T813`) entra entro il **29 a mezzogiorno**; poi `T840` (i tre mondi nuovi al posto dei vecchi), `T841` (le altre tre Genesi, 6 ore l'una), `T842` (la run 6). Di tempo ce n'è: circa 25 ore di lavoro sul posto più lungo contro 66; il limite è la settimana.
- **Gli arredi sono di ogni universo** (autore, 26/12): l'elenco lo scrive il Concilio alla Genesi, il tema del seme è solo il punto di partenza; semaforo, cartelli, idrante, parchimetro e cartellone valgono solo per `neapolis`. **Lo stesso per mezzi, mobili e stanze** (`T823`, in fondo alla coda): ai sei mondi dell'autore li dà poi il generatore, la run 6 non li aspetta.
- **Se il tempo stringe:** la run 6 parte coi mondi pronti; si toglie `T841` dalle dipendenze di `T842`, poi `T813` e `T795` da quelle di `T841`.
- **Coppie da evitare** (stessi file): `T834` con `T837` (`complex.ts`), con `T836`, `T831`, `T838` e `T795` (la Genesi e il censimento dei compiti); `T835` con `T833`, `T836` e `T838`; `T795` con `T838` (`contract.ts`, il censimento dei compiti); `T813` con `T830` (`minds.ts`).
- **Il turno dei test è la strozzatura:** una suite intera sotto carico dura 50 minuti; i task piccoli (`T836`, `T828`) fanno i test mirati e la lasciano al primo grande che finisce più avanti.
- **La settimana di Gemini:** `neon` consuma da 2 a 6 volte la stima, `hydrogen` 1-2 punti a task: basta così fino al reset del 29 alle 06:08.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415; restano `T789`, `T795`, `T813`, `T823`. Le espressioni che nel kernel riconoscono le cose di un mondo dal nome, contate bene da `T824`, sono 110 in 32 file (più 67 nei modelli locali) e non 57: `tests/contratto.test.ts` non le lascia crescere, chi le porta nei dati abbassa la riga. Il prompt dell'Ingegnere costa 33 300 token a richiesta (`forge.code`): chi lo allunga rifà il conto (`T789` ce l'ha nel blocco). Finiti gli step 46 e 47, della Fase I restano il server di beta (`T45f`), la guida (`T237`) e la 1.0.0 (`T401`).
- **Integrati di recente:** `T844` (`90cbaf46`), `T843` (`a69615fb`) e `T824` (`49df5622`), senza versione, `T788` (`554a3500`, ADR-0447), `T780` (`ce235317`, ADR-0446), `T829` (`29787940`), `T821` (`3f2b4cb7`), `T827` (`bfa72a34`), `T818` (`88ab99d6`, ADR-0445), `T817` (`59dba58b`; i suoni da far ascoltare all'autore con `lab/banco/effetti/`), `T819` (ADR-0444), `T778` (ADR-0443). I precedenti: `dossier Txx`.

## Attese dall'autore

- Il credito API di Anthropic per la run 6 (`T842`): la run 5 ha speso 8,41 $ (`beta-run-5/universes/.anthropic-spend.json`), ne restano circa 80, fino al 31/12.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`), mai le API; il credito API di Anthropic serve solo a giocare (autore, 26/12).
- **Due task su Claude insieme, con parsimonia (autore, 25/12 22:15; «evita di far bloccare tutto»):** li regge lo script (ADR-0438): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato. **Il secondo vuole sempre `--rischio`** (gli slot dinamici sono a 1). **Nella prima mezz'ora dopo un reset il conto dello script è troppo nero** (15 punti l'ora a task): misurati 6 l'ora in due la notte del 26/12 e circa 11 la mattina, orchestratore compreso. Fai il conto col ritmo degli ultimi minuti: se resta almeno il 20 % lancia, se no `aspetta`.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser; `agy-opus`/`agy-sonnet` no: la loro settimana vale circa 4 $, meno di un task.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza; a un task in corso su Claude si può scrivere con `SendMessage` (nome da `ListAgents`), solo per l'ordine d'ingresso e i numeri, mai per cambiare il compito; un riavvio chiude il turno dell'orchestratore dopo 15 minuti.

## Ultime 2 epoche

- **1294 (claude):** `T824` e `T843` nel base; domanda 12 chiusa (B, in `T831`); il forte giusto detto dall'autore: `T844` nuovo, su `hydrogen`; su Claude `aspetta` fino al reset delle 20:00.
- **1295 (claude):** `ferma --dopo` chiesta dall'autore per riavviare il computer, con il solo `T844` in corso; `T844` è finito prima dello spegnimento ed è nel base: al riavvio niente da integrare, su Claude si aspettano le 20:00.
