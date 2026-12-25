# ADR-0438 — Due task di Claude insieme senza svuotare la finestra: conto fino al reset, guardia, ripresa e limite del browser

Data: 2026-12-25 · Stato: accettato · Estende: ADR-0087 (tetti e slot), ADR-0088 (i turni delle operazioni pesanti), ADR-0119 (finestra delle 5 ore), ADR-0356 (tetto per conto delle 5 ore), ADR-0418 (ripresa al reset del limite in sottofondo)

## Contesto

L'autore (25/12/2026) ha alzato `limiti.conto.claude` da 1 a 2 chiedendo di gestire i due task in parallelo con parsimonia, senza svuotare la finestra delle 5 ore che condividono i task, la coda di generazione e l'orchestratore.

Lo script della pipeline aveva quattro limiti:
1. `windowAdmits` contava la stima settimanale intera di ogni task moltiplicata per `ratioSessioneSettimana` (es. 4 % → 48 punti di finestra) anche quando al reset mancava poco, rifiutando quasi ogni secondo lancio senza `--rischio`. Dai dati di `docs/pipeline/consumi.jsonl` (senza reset in mezzo), un task `claude` consuma molto meno all'ora (75° percentile ~15 punti/ora), mentre un `fable` a `max` consuma ~40 punti/ora.
2. Nessuna rete di sicurezza fermava il secondo task se la finestra scendeva troppo prima del reset: esaurita la finestra si bloccavano insieme i task, la generazione e l'orchestratore.
3. In ripresa `capOf` restituiva `Math.min(tetto, Math.max(slot, 1))`: con lo slot dinamico a 1, di due task `claude` fermati dal limite al reset ne ripartiva solo uno.
4. `holdBack` e `launchCheck` impedivano sempre due task con verifica nel browser in corso, lasciando vuoto il secondo posto di Claude anche se `turno browser` serializza già l'uso di Chrome.

## Decisione

1. **Il conto fino al reset (`limiti.avanzoFinestra`)**: per ogni conto che dichiara `limiti.avanzoFinestra.<conto>` (`claude: 20` in `config.json`) e ha un reset futuro della finestra di 5 ore, `windowForecast` e `windowAdmits` (e di conseguenza `fitsOn`, `launchCheck` e `launchQuestion`) valutano:
   `sessione − ore al reset × ritmo del conto − min(ore al reset, durata tipica) × ritmo tipico del nuovo ≥ avanzo`.
   - Il **ritmo del conto** (`accountSessionRate`) sono i punti/ora scesi nell'ultima ora o due (da `budget.json → storiaSessione`, registrata a ogni lettura `/usage`, dopo l'ultimo reset della finestra, con almeno 30 minuti di campioni freschi): comprende insieme task, orchestratore e generatore; un task lanciato da meno di 30 minuti aggiunge il proprio ritmo tipico per evitare doppi lanci a freddo. Senza letture bastanti, vale la somma dei ritmi tipici dei task in corso sul conto.
   - Il **ritmo tipico** e la **durata tipica** (`typicalSessionProfile`) vengono dal 75° percentile delle ultime 20 righe valide di `consumi.jsonl` dello stesso provider (stesso piano se registrato, durata 5–299 min, senza reset della finestra in mezzo per il ritmo); con meno di 5 campioni valgono i predefiniti in `config.json` (`ritmoSessione`: 15 `claude`/`sonnet`/`haiku`, 40 `fable`; `durataSessioneOre`: 2,25).
   - Un conto senza `limiti.avanzoFinestra` (tutta la famiglia `agy`: `neon`, `gemini`, `argon`, `hydrogen`, `orchestrator`, `agy-opus`, `agy-sonnet`) resta invariato sulla regola di ADR-0119. Restano valide le eccezioni della priorità 0 e del reset entro 20 minuti.
   - La domanda di lancio (`launchQuestion`), il rifiuto (`launchCheck`), `stato`, `PIANO.md` e la pagina web (`buildStateSnapshot → finestraPrevisione`) dicono il conto in parole: «al reset delle HH:MM resterebbe il X %».
2. **La guardia finestra (`limiti.guardiaFinestra`)**: a ogni controllo di `esegui` (`checkWindowGuard`), per ogni conto con `limiti.guardiaFinestra.<conto>` (`claude: 15`), se i contatori sono freschi (letti da `/usage` entro `2 × usoSecondi`), la rete non è giù, al reset mancano più di 20 minuti, la finestra è sotto la soglia e sul conto ci sono **almeno due task in corso**, la pipeline ferma l'ultimo lanciato eleggibile (mai l'unico, mai uno a priorità 0) come un limite: stato `sospeso` con `motivoSospensione: "guardia"`, `fermoFino` al reset, conversazione tenuta, processo terminato e turni (`turno test|browser|typecheck|build`) liberati, ripresa automatica al reset. L'uscita del processo fermato viene ignorata da `finish`. Scrive una sola riga nel diario che non sveglia l'orchestratore (`wakes` resta `false`) e mostra il motivo in `stato` (`guardSuspendedLines`), `PIANO.md` e nella pagina web (`suspendNote`).
3. **La ripresa senza slot dinamico (`capOf`)**: sopra `sogliaUnSolo`, un task in ripresa (`resuming: true`) ha già il proprio posto e obbedisce ai tetti di `limiti` (`tetto`, `limiti.provider`, `limiti.conto`), non allo slot dinamico della settimana: due task `claude` fermati dal limite (o dalla guardia) ripartono entrambi al reset anche con `slot = 1`.
4. **Due task che chiedono il browser (`limiti.browser`)**: `limiti.browser` (predefinito `1` se assente; `2` in `config.json`), letto da `browserLimitOf` in `holdBack` e `launchCheck`, dice quanti task in corso possono chiedere la verifica nel browser. A usare il browser resta sempre un solo task alla volta (`turno browser` non cambia); le «Regole per chi esegue un task» ricordano di non scavalcare il turno e di portare avanti altro lavoro mentre si aspetta.
5. **Test disaccoppiati da `config.json`**: i test che verificano il tetto di conto o il comportamento a 1 posto usano una configurazione scritta nel test; sulla `config.json` vera si controlla che sia valida (`configError`) e coerente, così l'autore può cambiare i tetti senza rompere la suite.

## Conseguenze

- La pipeline gestisce da sola il secondo posto su Claude (in automatico e nelle proposte manuali), riducendo la necessità di `--rischio` vicino al reset e impedendo che due task insieme svuotino la finestra.
- I conti di Antigravity (`agy`) non sono toccati.
- Richiede `riavvia --dopo` per attivare il codice nuovo della pipeline già accesa (`config.json` si rilegge a ogni giro, ADR-0408).
