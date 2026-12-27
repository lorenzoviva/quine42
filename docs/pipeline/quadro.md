# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 27/12/2026 alle 03:33 CET, epoca 1300 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **54 %** (reset 31/12 17:00 CET), 5h **72 %** alle 03:29 (reset **06:20 CET** del 27/12); `Gemini Models` settimana **7 %** (reset 29/12 06:08 CET); modalità **manuale** dal 23/12 00:46 CET: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Il conto della settimana:** circa 15 $ a punto (giornata del 26/12). Un task costa in media 11 $ a `high`, 18 a `extra`, 55 a `max`, e dura 2,3, 3,2 e 4,3 ore. Dall'01:30 del 27 al 31/12 servono circa 54 punti e ce n'erano 56: 26 i task (i tredici da finire prima di `T840`, poi `T840`-`T842`); 22 le Genesi e il giro sui tre mondi nuovi; 6 l'orchestratore (un turno costa circa 2 $: chiudilo presto). **`T840` deve partire con almeno 28 punti:** prima di lanciare `T839`, `T823` e `T789` rifai il conto («Se il tempo o la settimana stringono»). Niente task su `fable`.
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; le generazioni di `T840` e `T841` le lancia il task stesso con `npm run genera -- … --via coda`.
- **Base `3d`:** kernel **0.14.69** (`T830`, ADR-0449); prenotati 0.14.70 e ADR-0450 (`T834`), 0.14.71, ADR-0451 e V-081 (`T832`, che lo sa): i primi liberi sono 0.14.72, ADR-0452, V-082. Dopo l'ultima unione solo 90 file di test mirati, tutti verdi; la suite intera la rifà il primo che finisce. L'ultima, di `T831`: 6 628 verdi e due rossi noti, non suoi: `themes` (steampunk) supera i 120 s sotto carico, `abbonamenti` a volte prende un errore della CLI vera. Solo in questo worktree: 1 `docs/.tmp` in `documenti.test.ts` e, a una domanda di lancio aperta, «avvio.md d'esempio» di `pipeline.test.ts` (legge lo stato vivo).
- **I mondi di `T743`** (fuori da git) sono in `.claude/worktrees/mondi-t743/universes/`: si leggono e si copiano, **mai si scrivono**. Le copie giocate dall'autore sono in `.claude/worktrees/beta-run-5/universes/` (tag `prima-della-run-5`): si leggono, servono a riprodurre le sue note.
- **Gli universi dell'autore in `universes/` si riaprono tutti.** Le cartelle `beta-run-*` hanno il codice di prima: lì il `neapolis` della run 4 ha 306 commit e non va aperto col suo server.
- **Il forte dell'autore** è `lab/mjx/models/handmade/forte-handmade-mj.xml` (detto da lui il 26/12); `forte-handmade.xml` e le altre copie sono precedenti, e nessuno le tocca.
- **Piattaforma:** col codice di `T815`; riaccesa il 26/12 alle 20:28 (pagina su 4242, Chrome aperto). `npx vitest` va in ogni worktree. `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.

## Pronti e priorità

- **Lo step 47 è la priorità** (`T828`-`T842`, tutti approvati, dalle note della run 5: `docs/userchats/to-do-2026-12-26.md`), con una scadenza: **la run 6 pronta entro la sera del 30**, perché il credito API scade il 1° gennaio. Le cause lette nei file stanno già nei blocchi.
- **Su `hydrogen` e `neon`:** niente fino al reset della settimana di Gemini (29/12 06:08): `neon` consuma da 2 a 6 volte la stima, `hydrogen` 1-2 punti a task.
- **Su Claude, in corso:** `T834` (dalle 23:57, gli arredi dei complessi) e `T832` (dalle 00:24, le pose, sforzo `max`). **Finito `T834`** `lancia T837 --rischio`, non prima (stessi file); **finito `T832`** `lancia T833 --rischio`.
- **L'ordine su Claude:** su un posto `T832` (le pose), `T833` (i mezzi di terra), `T835`, `T839` (il traffico), `T823`; sull'altro `T834`, `T837`, `T795`, `T828`, `T838`, `T836`, `T813`, `T789`. **Tutti prima di `T840`** (autore, 27/12: i mondi si rifanno una volta sola): circa 20 ore sui due posti dalle 01:30 del 27, se non ci sono fermate. `T840` (i tre mondi nuovi al posto dei vecchi) parte entro il **29 a mezzogiorno**; poi `T841` (le altre tre Genesi, 6 ore l'una) e `T842` (la run 6).
- **Lasciato aperto da `T831` e `T830`, già nei blocchi:** in un mondo appena nato mancano le targhe delle vie, le insegne dei negozi e i nomi delle linee (la riserva dei nomi non li chiede, e la Genesi toglie `object.sign`): punto 5 di `T835`. Una regione «Ippodromo» senza ippodromo e i tavoli nei box delle scuderie: `T795`. In molti l'etichetta di chi cammina non dice dove va: `T838`. Gatti e muli col modello generico del seme: `T840`.
- **Gli arredi sono di ogni universo** (autore, 26/12): l'elenco lo scrive il Concilio alla Genesi, il tema del seme è solo il punto di partenza; semaforo, cartelli, idrante, parchimetro e cartellone valgono solo per `neapolis`. **Lo stesso per mezzi, mobili e stanze** (`T823`): `T840` li chiede per i tre mondi nuovi, gli altri tre nascono coi loro in `T841`.
- **Se il tempo o la settimana stringono** (si guarda il 28 alle 20): `T840` smette di aspettare, nell'ordine, `T789` (entra da sé aprendo un mondo), `T823` e `T839` (vogliono poi un altro giro del generatore), che vanno a dopo il reset. Poi la run 6 parte coi mondi pronti: si toglie `T841` dalle dipendenze di `T842`.
- **Coppie da evitare** (stessi file): `T834` con `T837` (`complex.ts`), con `T836`, `T838` e `T795` (la Genesi e il censimento dei compiti); `T835` con `T833`, `T836` e `T838`; `T795` con `T838` (`contract.ts`, il censimento dei compiti); `T813` e `T838` con `T832` (`npc/`, `hoverAt`); `T823` con `T839` (i mezzi di `world.settings`).
- **Il turno dei test è la strozzatura:** una suite intera sotto carico dura 50 minuti; i task piccoli (`T836`, `T828`) fanno i test mirati e la lasciano al primo grande che finisce più avanti.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415; restano `T789`, `T795`, `T813`, `T823`. Le espressioni che nel kernel riconoscono le cose di un mondo dal nome sono 110 in 32 file (più 67 nei modelli locali): `tests/contratto.test.ts` non le lascia crescere, chi le porta nei dati abbassa la riga. Il prompt dell'Ingegnere costa 33 300 token a richiesta (`forge.code`): chi lo allunga rifà il conto (`T789` ce l'ha nel blocco). Finiti gli step 46 e 47, della Fase I restano il server di beta (`T45f`), la guida (`T237`) e la 1.0.0 (`T401`).
- **Integrati di recente** (il commit e il resto con `dossier Txx`): `T830` (ciò che uno fa è ciò che si legge, ADR-0449), `T831` (un mondo nasce intero, ADR-0448), `T844` (il metro dell'«ottima» sul forte giusto), `T788` (ADR-0447), `T780` (ADR-0446), `T818` (ADR-0445), `T817` (i suoni da far ascoltare all'autore con `lab/banco/effetti/`).

## Attese dall'autore

- **D/rete (aperta, 26/12):** la pipeline deve riprendere da sola un task fermo per la rete con un comando in sottofondo? Consiglio A, un task piccolo su `hydrogen` dopo la run 6 (`domande/rete-in-sottofondo.md`).
- Il credito API di Anthropic per la run 6 (`T842`): la run 5 ha speso 8,41 $ (`beta-run-5/universes/.anthropic-spend.json`), ne restano circa 80, fino al 31/12.
- **Il disco C: ha 7,4 GB liberi** (26/12): 14 GB sono le cache vecchie del gioco nel suo Chrome (129 porte di `localhost` in `IndexedDB`, la causa che trovò `T177`). Gli ho dato in chat il comando per toglierle a Chrome chiuso, mentre nessun task usa il browser.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`), mai le API; il credito API di Anthropic serve solo a giocare (autore, 26/12).
- **Due task su Claude insieme, con parsimonia (autore, 25/12 22:15; «evita di far bloccare tutto»):** li regge lo script (ADR-0438): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato. **Il secondo vuole sempre `--rischio`** (gli slot dinamici sono a 1). **Nella prima mezz'ora dopo un reset il conto dello script è troppo nero** (15 punti l'ora a task): misurati 6 l'ora in due la notte del 26/12 e circa 11 la mattina, orchestratore compreso. Fai il conto col ritmo degli ultimi minuti: se resta almeno il 20 % lancia, se no `aspetta`.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser; `agy-opus`/`agy-sonnet` no: la loro settimana vale circa 4 $, meno di un task.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza; a un task in corso su Claude si può scrivere con `SendMessage` (nome da `ListAgents`), solo per l'ordine d'ingresso e i numeri, mai per cambiare il compito; un riavvio chiude il turno dell'orchestratore dopo 15 minuti; dopo una caduta di rete la pipeline riprende solo i task col processo uscito: chi aspettava un comando in sottofondo resta «in corso» ma fermo, e si sveglia con `SendMessage`, mai con `interrompi`, che butta la suite.

## Ultime 2 epoche

- **1299 (claude):** `T830` nel base, lanciato `T832`; ciò che `T830` lascia aperto è in `T838` e `T840`.
- **1300 (claude):** l'autore vuole che `T840` aspetti anche `T795`, `T813`, `T823`, `T828`, `T839`, `T789` (`T837` c'era già): fatto, col giro del generatore riscritto in `T840`; l'autobus è una voce dei mezzi del mondo (`T839`), il tempo entra da sé nei mondi già nati (`T813`).
