# ADR-0418 — Ripresa al reset di un task fermo sul limite con un comando in sottofondo

Data: 2026-12-23 · Stato: accettato · Riferimenti: ADR-0072 (la pipeline agentica), ADR-0079 (l'ambiente dell'orchestratore), ADR-0088 (i turni delle operazioni pesanti), ADR-0356 (tetto per conto delle 5 ore)

## Contesto

Con `claude -p`, un turno può raggiungere il limite delle 5 ore (`You've hit your 5-hour limit · resets 10pm`) mentre un comando in sottofondo (per esempio la suite di test in coda su `turno test`) è ancora vivo: la CLI resta aperta in attesa del comando e non termina. Poiché `finish` in `tools/pipeline/pipeline.mjs` riconosce il limite tramite `cliSaid` e `usageLimit` solo all'uscita del processo, il task rimane `in corso` senza segnalazioni e, al reset, nessuno lo risveglia (successo a `T771` il 23/12/2026: fermo alle 21:39, reset alle 22:00, rimasto fermo circa 37 minuti). L'autore ha scelto la ripresa automatica al reset (`docs/pipeline/domande/limite-in-sottofondo.md`, opzione A).

## Decisione

1. **Riconoscimento nella conversazione.** A ogni controllo di `esegui`, per ogni task `in corso` della CLI di Claude (anche seguito dopo un riavvio di `orchestra`), la pipeline legge solo la coda (`256 KB`, `readFileTail`) del file `.jsonl` trovato con `conversationFiles`. Il task è fermo sul limite (`syntheticLimitFromTail`) solo se l'ultima voce `assistant` (non sidechain) è scritta dalla CLI stessa (`message.model === "<synthetic>"`), il suo testo passa `usageLimit` e nessun lavoro del modello segue. Il testo scritto dal modello e i risultati degli strumenti sono ignorati (T423). L'ora del reset è calcolata dal `timestamp` di quella voce, non dall'ora corrente, così un controllo dopo l'ora del reset non sposta il reset al giorno successivo.
2. **Segnalazione.** Il task conserva il proprio posto e resta `in corso`. La pipeline salva `run.limiteInCorso` e scrive una sola volta nel diario, in `stato` e in `PIANO.md`: `Txx: fermo sul limite, riprende dopo le …`. Se il modello riprende da solo prima del rilancio, `run.limiteInCorso` viene rimosso e il processo non viene toccato.
3. **Ripresa al reset senza coda.** Trascorsa l'ora del reset più il margine (`STALLED_LIMIT_MARGIN_MS = 2` minuti oltre `usageLimit`, cioè 3 minuti dopo `resets 10pm` o 2 minuti dopo un timestamp epoch; con il controllo ogni `controlloSecondi = 60` s il task riparte entro 3–4 minuti dal reset), se il modello non ha ripreso da solo e i crediti non sono ancora a zero né il provider è fermo (`canResumeStalled`, forzando una rilettura di `/usage` se l'ultima è anteriore al reset), la pipeline ferma l'albero del processo (`killTree`), libera i turni e rilancia `claude --resume <sessione>` nella stessa conversazione **senza passare dalla coda**: posto e conto restano suoi anche se `limiti.conto` è pieno o la modalità è manuale. L'episodio ripreso viene registrato in `run.limiteRipreso` (per chiave della voce), impedendo doppie riprese prima della nuova risposta del modello. L'uscita del processo sostituito viene ignorata da `finish` (`expectedPid` e guardia su `active`), così il task non diventa mai `finito`, `fallito` né `interrotto`. Il prompt della ripresa (`RESUME_STALLED`) avvisa l'agente che il comando in sottofondo e i sottoagenti di prima sono stati fermati e vanno rilanciati se servono.
4. **Liberazione dei turni.** Prima del rilancio, `releaseTaskTurns` controlla ogni turno (`browser`, `test`, `typecheck`, `build`) tenuto o atteso da `chi === id` (`PIPELINE_TASK`), ferma eventuali processi `turno` ancora vivi (anche orfanati/staccati su Windows rispetto all'albero della CLI) e rimuove i file di lock e attesa residui dopo `taskkill /F`.

## Alternative scartate

- Guardare il log `stdout` del processo: `claude -p --output-format json` scrive il risultato finale solo all'uscita del processo, quindi il log è vuoto finché il comando in sottofondo resta vivo.
- Sospendere il task e rimetterlo nella coda normale: perderebbe il posto sotto `limiti.conto.claude: 1` (o resterebbe bloccato se lanciato con `--rischio`).

## Conseguenze

- Un task su Claude bloccato sul limite con un comando in sottofondo riparte automaticamente tra 3 e 4 minuti dal reset (2–3 minuti con epoch `|ts`), anche dopo un riavvio di `orchestra`.
- Alla ripresa si perdono il comando in sottofondo e gli eventuali sottoagenti in esecuzione del turno interrotto (vengono terminati insieme ai loro turni `turno test|browser|typecheck|build` e vanno rilanciati se ancora necessari); la conversazione, il worktree, il posto e il conto restano intatti.
