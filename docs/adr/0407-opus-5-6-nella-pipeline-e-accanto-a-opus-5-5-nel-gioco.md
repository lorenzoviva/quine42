# ADR-0407 — Opus 5.6 nella pipeline (`claude`) e accanto a Opus 5.5 nel gioco

Data: 2026-12-23 · Stato: accettato · Riferimenti: ADR-0146 (i modelli e lo sforzo), ADR-0193 (OpenRouter), ADR-0205 (Opus Scultore delle strutture su OpenRouter), ADR-0207 (il livello dello Scultore), ADR-0216 (modello e sforzo sulla coda), ADR-0291 (la via diretta ad Anthropic), ADR-0237 (la forma)

## Contesto

Il 21/12/2026 Anthropic ha pubblicato Claude Opus 5.6 insieme a Sonnet 5.6 ([«Introducing Claude Opus 5.6 and Claude Sonnet 5.6»](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6),
[pagina del modello](https://platform.claude.com/docs/en/models/opus-5-6/overview), lette il 23/12): id `claude-opus-5-6`, senza snapshot
datato; contesto 1M, uscita 128k; ragionamento adattivo sempre acceso, sforzo predefinito `medium`; listino uguale a Opus 5.5: 4 $/M in
ingresso, 20 $/M in uscita, 0,20 $/M letti dalla cache, 5 $/M scritti per 5 minuti, 8 $/M per un'ora (il lotto a metà). Opus 5.5 resta
disponibile, e una richiesta che il classificatore di Opus 5.6 ferma la serve Opus 5.5. Per l'API il modello chiede la conservazione dei dati
di 30 giorni (un'organizzazione senza, e non ammessa alla ritenzione zero, riceve un 400). OpenRouter lo ha già (`anthropic/claude-opus-5.6`,
nome degli endpoint `anthropic/claude-opus-5.6-20261221`): quattro endpoint (Anthropic, Vertex, Azure, Claude on AWS), al listino, nessuno
prende la temperatura, uscita massima 128 000.

L'autore (23/12) chiede se è già abilitato e di farlo subito dopo T736. Ciò che T764 ha verificato (`docs/pipeline/modelli.md` 1.7):

- la CLI di Claude 2.1.332 prende `--model claude-opus-5-6` (con un avviso `unrecognized_model` nel flusso): l'evento `init` e la risposta
  dicono `claude-opus-5-6`, contesto 1 000 000, uscita 128 000;
- una micro-prova (`--effort low`, una parola): `/usage` da 20 % a 21 % della sessione e da 16 % a 17 % della settimana, con altri task sulla
  stessa CLI: non attribuibile, sul contatore comune di Opus 5.5;
- `agy` 1.6.2 elenca ancora solo `claude-opus-5-5-low|medium|high`.

## Decisione

- **Il provider `claude` della pipeline passa a Opus 5.6** (`--model claude-opus-5-6`, `modello` «Opus 5.6» in `config.json` e nella copia
  dei test): stessi contatori (`session`, `week (all models)`), conto, `limiti`, `ratioSessioneSettimana` (12, da rimisurare sulle prime
  righe di `consumi.jsonl`), `orchestra.ordine` e finestra. Resta il predefinito e l'orchestratore quando la sua casella è spuntata.
- **`agy-opus` resta su Opus 5.5** finché `agy models` non elenca la 5.6; `sonnet`, `haiku`, `fable` invariati (Sonnet 5.6 non è chiesto).
- **Nel gioco Opus 5.6 sta accanto a Opus 5.5, mai al suo posto**: il prezzo con la data in `PRICES` e `ANTHROPIC_PRICES`, la voce in
  `ANTHROPIC_MODELS` (via diretta) e in `OPENROUTER_MODELS` (col suo snapshot e lo stesso tetto di 32 000 token), quindi i varchi e la coda
  degli abbonamenti (`CLI_MODELS`) lo ammettono col solo id esatto. I predefiniti restano Opus 5.5: `openRouterStructure`, `TIER_MODELS.strong`,
  `claudeFor`, `REGEN_MODEL`, l'assistente dell'editor (`ASSISTANT_MODELS`, che chiede la ritenzione zero: non verificata per la 5.6) e i nomi
  della pagina. Cambiarli è una decisione da prendere dopo il banco pagato dello Scultore, non con un annuncio.
- Kernel 0.14.29 (un incremento: nessun contratto cambia).

## Conseguenze

- I task lanciati da `claude` girano su Opus 5.6 dal prossimo lancio; il processo dell'orchestratore legge `config.json` all'avvio, quindi la
  sua conversazione passa a 5.6 dal riavvio. I task già in corso riprendono con la loro sessione.
- Il costo in punti di un task di Opus 5.6 non è misurato: le stime restano quelle di Opus 5.5 finché `consumi.jsonl` non dice altro.
- Da misurare: il banco dello Scultore delle strutture su Opus 5.6 (OpenRouter o via diretta, col tetto) contro Opus 5.5, la prova di
  qualità su un task chiuso, la ritenzione zero di OpenRouter per l'assistente.
- Sicurezza: nessuna superficie nuova; un id in più negli elenchi dei varchi, con i casi vicini rifiutati nei test (V-040, V-050).
