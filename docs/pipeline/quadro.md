# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 26/12/2026 alle 15:47 CET, epoca 1289 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`**: Claude `week (all models)` **63 %** (reset 31/12 17:00 CET), 5h **59 %** alle 15:30 (reset **20:00 CET**); `Gemini Models` settimana **12 %** (reset 29/12 06:08 CET); modalità **manuale** dal 23/12 00:46 CET: **due task su Claude insieme, con parsimonia** («Regole attive»).
- **Il ritmo della settimana, misurato:** due task su Opus prendono circa 0,6 punti l'ora; con `T788` su `fable` a `max` e l'orchestratore a `max` se ne sono andati 2,4 l'ora (12-15 del 26/12). Niente task nuovi su `fable`. Fino al 31/12 servono circa 45-50 punti dei 63: i task (25-30), le tre Genesi e il giro sui tre mondi nuovi (circa 20). Non ne avanzano per altro.
- **Generatore (`claude`, abbonamento `api: false`):** acceso ma fermo, la sua lista è finita; le generazioni di `T840` e `T841` le lancia il task stesso con `npm run genera -- … --via coda`.
- **Base `3d`:** kernel **0.14.65** (`T818`, ADR-0445). **ADR-0446** e **V-079** sono di `T780`, che entra per primo; la **0.14.66** è sia sua sia di `T821` (nessun conflitto), `T788` si è dato gli stessi tre numeri: avvisato alle 15:35 di aspettare i due e prendere 0.14.67, ADR-0447 e V-080 (`integra` rinumera l'ADR, non la versione né la voce V). Rossi solo locali di questo worktree, da file dell'autore: 2 `forte-handmade`, 1 `docs/.tmp` in `documenti.test.ts`; a una domanda di lancio aperta anche «avvio.md d'esempio» di `pipeline.test.ts` (legge lo stato vivo).
- **I mondi di `T743`** (fuori da git) sono in `.claude/worktrees/mondi-t743/universes/`: si leggono e si copiano, **mai si scrivono**. Le copie giocate dall'autore sono in `.claude/worktrees/beta-run-5/universes/` (tag `prima-della-run-5`): si leggono, servono a riprodurre le sue note.
- **Gli universi dell'autore in `universes/` si riaprono tutti.** Le cartelle `beta-run-*` hanno il codice di prima: lì il `neapolis` della run 4 ha 306 commit e non va aperto col suo server.
- **Piattaforma:** riavviata alle 01:57 del 26/12; **`T815` è nel base ma vale dal prossimo riavvio**. `npx vitest` va in ogni worktree, pagina su 4242 viva. `AGENTS.md` a circa 47 KB su 54. **Accesso della CLI di Claude** valido fino al 22/01/2027 alle 18:14 CET, da ricordare all'autore dal 18/01.

## Pronti e priorità

- **Lo step 47 è la priorità** (`T828`-`T842`, tutti approvati, dalle note della run 5: `docs/userchats/to-do-2026-12-26.md`), con una scadenza: **la run 6 pronta entro la sera del 30**, perché il credito API scade il 1° gennaio. Le cause lette nei file stanno già nei blocchi.
- **In corso:** su Claude `T780` (suite finale dalle 15:20, circa 50 minuti) e `T788` (`fable`, browser già fatto, ultimi ritocchi: la suite la fa dopo l'ingresso di `T780` e `T821`, che aspetta fino alle 16:45); su `neon` `T829` (la lobby ferma il mondo), lanciato alle 15:30.
- **Appena `T780` finisce, nello stesso turno:** `integra T780`, `integra T821` (finito, si unisce pulito a tutti e due; `T788` li aspetta), `lancia T824` su `hydrogen`. Il posto libero su Claude va a `T830`.
- **L'ordine su Claude:** `T830` → `T832` (le pose) → `T833` (i mezzi di terra) → `T839` (il traffico); sull'altro posto `T831`, `T834`, `T837`, `T835`, `T838`, `T836`, `T828`, poi `T795` e `T813`. Tutto ciò che cambia quel che scrive una Genesi (`T831`, `T833`-`T838`, `T795`, `T813`) entra entro il **29 a mezzogiorno**; poi `T840` (i tre mondi nuovi al posto dei vecchi), `T841` (le altre tre Genesi, 6 ore l'una), `T842` (la run 6). `T789`, `T823` e `T839` non fermano le Genesi: ciò che nel seme è dati o Lua un mondo lo prende da sé alla prima apertura.
- **Gli arredi sono di ogni universo** (autore, 26/12): l'elenco lo scrive il Concilio alla Genesi, il tema del seme è solo il punto di partenza; semaforo, cartelli, idrante, parchimetro e cartellone valgono solo per `neapolis`. Corretti `T834` (ora 4 %, scrive anche chi compila l'elenco), `T835`, `T836`, `T840`, `T841`.
- **Se il tempo stringe:** la run 6 parte coi mondi pronti; si toglie `T841` dalle dipendenze di `T842`, poi `T813` e `T795` da quelle di `T841`.
- **Coppie da evitare** (stessi file): `T834` con `T837` (`complex.ts`), con `T836` e, da oggi, con `T831`, `T838` e `T795` (la Genesi e il censimento dei compiti); `T835` con `T833`, `T836` e `T838`; `T795` con `T788` e `T838` (`contract.ts`, il censimento dei compiti); `T813` con `T830` (`minds.ts`).
- **Il riavvio che `T815` chiede** riguarda solo la scheda «Generatore» della pagina: in una pausa, quando capita.
- **Il turno dei test è la strozzatura:** una suite intera sotto carico dura 50 minuti; i task piccoli (`T829`, `T836`, `T828`) fanno i test mirati e la lasciano al primo grande che finisce più avanti.
- **`neon`** consuma da 2 a 6 volte la stima sulla settimana di Gemini: con 12 punti ci stanno `T829` e `T824`, poi basta fino al 29.
- **Prima nel seme, poi nel kernel (step 46):** norma ADR-0415; restano `T780`, `T788`, `T789`, `T795`, `T813`, `T823`, `T824`. Il prompt dell'Ingegnere costa 33 300 token a richiesta (`forge.code`): chi lo allunga rifà il conto (`T789` ce l'ha nel blocco). Finiti gli step 46 e 47, della Fase I restano il server di beta (`T45f`), la guida (`T237`) e la 1.0.0 (`T401`).
- **Integrati di recente:** `T827` (`bfa72a34`), `T818` (`88ab99d6`, ADR-0445), `T817` (`59dba58b`; i suoni da far ascoltare all'autore con `lab/banco/effetti/`), `T819` (ADR-0444), `T778` (ADR-0443), `T820` (ADR-0442), `T779` (ADR-0441), `T743` (ADR-0440), `T784` (ADR-0439). I precedenti: `dossier Txx`.

## Attese dall'autore

- **Domanda 11 (D/T823, aperta):** l'elenco di mezzi, mobili e stanze resta per tema o diventa di ogni universo? Consiglio A, ogni universo; non ferma niente (`T823` è in fondo alla coda). D/T743 chiusa il 26/12 (1 A, 2 A quando i task del seme sono nel base, 4 cade, 5 B: il credito API per un'altra run di prova); D/T828 chiusa (domanda 10, autore: A → `T828`, priorità 11). La run 5 ha speso 8,41 $ (`beta-run-5/universes/.anthropic-spend.json`): ne restano circa 80, fino al 31/12.
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `moltiplicatoreStima: 1` resta così salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`), mai le API; il credito API di Anthropic serve solo a giocare (autore, 26/12).
- **Due task su Claude insieme, con parsimonia (autore, 25/12 22:15; «evita di far bloccare tutto»):** li regge lo script (ADR-0438): il secondo parte solo se al reset delle 5 ore resta almeno il 20 %, sotto il 15 % si ferma da solo l'ultimo lanciato. **Il secondo vuole sempre `--rischio`** (gli slot dinamici sono a 1). **Nella prima mezz'ora dopo un reset il conto dello script è troppo nero** (15 punti l'ora a task): misurati 6 l'ora in due la notte del 26/12 e circa 11 la mattina, orchestratore compreso; con `T788` su `fable` anche 60. Fai il conto col ritmo degli ultimi minuti: se resta almeno il 20 % lancia, se no `aspetta`.
- **Tetti e modelli:** tetti fissi (3 sulla CLI di Claude, 2 sul suo conto, 2 `agy` con `neon` a 2); nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser; `agy-opus`/`agy-sonnet` no: la loro settimana vale circa 4 $, meno di un task.
- **Qualità e disciplina:** sforzo alto (quello dell'orchestratore è `max`, messo dall'autore il 24/12); domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base; in un blocco del backlog ogni «dopo Txx» è letto come dipendenza; a un task in corso su Claude si può scrivere con `SendMessage` (nome da `ListAgents`, `t788-77`), solo per l'ordine d'ingresso e i numeri, mai per cambiare il compito; un riavvio chiude il turno dell'orchestratore dopo 15 minuti.

## Ultime 2 epoche

- **1288 (claude):** le note della run 5 lette e pianificate (`T828`-`T842`, step 47), D/T743 e D/T828 chiuse, `T829` lanciato su `neon`.
- **1289 (claude):** domanda 10 approvata dall'autore (`T828`); avvisati `T780` (a suite verde chiude, nel base solo documenti) e `T788` (la suite dopo l'ingresso degli altri due), per non fare una suite doppia; gli arredi diventano di ogni universo, domanda 11 aperta.
