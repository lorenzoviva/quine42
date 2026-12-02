# ADR-0336 — L'endpoint compatibile dei modelli aperti

- **Stato**: accettato
- **Data**: 2026-12-02
- **Task**: T369 (riga 10 del § 6 e § 2.5 di `docs/design/open-beta.md`, riscritto con l'autore il 2/12)
- **Estende**: ADR-0193 (l'adattatore OpenRouter), ADR-0197 (il varco delle chiavi di OpenRouter), ADR-0203 (il self-hosting), ADR-0113 (chi paga)

## Contesto

Chi ospita il gioco sul suo server (ADR-0203) paga i modelli del Concilio con le chiavi dei giocatori, con la sua di OpenRouter, di Google o di
Anthropic. Chi ha una GPU, o ne noleggia una su RunPod o Vast.ai, vorrebbe farci girare un modello a pesi aperti (Qwen, Gemma, Mistral,
gpt-oss…) con vLLM, Ollama o llama.cpp, che parlano il formato di OpenAI: lo stesso che l'adattatore di OpenRouter (T362) parla già. Due limiti
detti dallo studio della open beta (§ 2.5): un indirizzo a cui il server fa richieste è una superficie (SSRF), e la qualità di un modello aperto
sui compiti del Concilio non era misurata.

## Decisione

1. **L'indirizzo lo dice solo l'ambiente del server.** `QUINE_MODELLI_URL` (la base con `/v1`), `QUINE_MODELLI_MODELLO`, `QUINE_MODELLI_CHIAVE`
   (facoltativa), `QUINE_MODELLI_COMPITI`, `QUINE_MODELLI_PREZZO`, letti una volta all'avvio da `compatibleEndpoint`
   (`server/compatibleModels.ts`) nel server di produzione e in quello di sviluppo; mai da `universe.json`, da un client, da un mondo o dal filo.
   Solo `http` e `https`, niente credenziali, query né frammento; il server di produzione non parte se sono dette male (`productionProblems`).
   La richiesta non segue rinvii. L'ambiente di un mondo non le ha (`worldEnv`).
2. **Il varco sceglie per compito.** L'adattatore di OpenRouter nomina il compito di ogni chiamata nell'intestazione `x-quine-task`
   (`taskRoute`: il compito del censimento, con la specialità per lo Scultore, `model.sculpt:joiner`); il canale dei mondi lo porta come nome
   (`GeminiCall.task`, letto di nuovo); `OpenRouterGate.forward` manda all'endpoint le chiamate dei compiti che prende, dopo aver rifatto il corpo
   come per OpenRouter (`chatRequest`), e lo riscrive per un server OpenAI (`compatibleBody`: il modello dell'ambiente, il sistema in un testo,
   lo schema JSON di `response_format`, al più 16 000 token, niente `provider` né `reasoning`). Le altre chiamate restano su OpenRouter, sulla
   chiave di chi paga come prima. Nessuna chiave di OpenRouter si spende per l'endpoint.
3. **I compiti predefiniti sono quelli del banco** (`OPEN_WEIGHT_TASKS` in `src/kernel/ai/compatible.ts`, lo studio
   `docs/design/modelli-aperti.md`): dodici compiti di una partita accesa (le persone che parlano, i dialoghi, le schede, «Esamina», la
   fabbricazione libera, la Fucina che definisce, il codice e la revisione, il Referente e gli agenti nella corona) che i quattro modelli del
   banco da una GPU hanno tenuto in ogni caso; non la Genesi, i piani, i pacchetti, lo Scultore. Chi ospita li restringe o li allarga
   (`QUINE_MODELLI_COMPITI`, nomi del censimento, mai una decisione chiusa di Jev); con `tutti` ogni compito va all'endpoint, e la via di
   OpenRouter c'è anche senza chiavi (`compatibleAll`: la rotta `status` e `worldsPayWith`). Il validatore resta la rete (regola 2): ciò che il
   modello sbaglia torna indietro come con ogni altro.
4. **Il prezzo è dell'ambiente, chi paga non cambia** (regola 8i). La risposta è rifatta da campi nominati (il testo, la fine, i token contati
   entro un tetto); `usage.cost` è il prezzo di `QUINE_MODELLI_PREZZO` (zero se non detto), mai ciò che l'endpoint dice; il modello nel registro
   è `compatibile/<modello>` (`compatibleModelOf`). Il kernel addebita a chi ha sempre addebitato. Un rifiuto della chiave dell'endpoint non è
   mai un 401 o un 402 di un giocatore; un 429 o un 5xx si ritenta, un tempo scaduto (408) no.
5. **Il banco della qualità** (`lab/banco/aperti/`, `lab/scripts/aperti-banco.ts`) passa per la stessa strada, con l'endpoint puntato a
   OpenRouter e l'id di un modello aperto: le chiamate del Concilio catturate offline, rigiocate e giudicate come il gioco le legge, e lo
   Scultore per specialità attraverso il suo `sculpt`.

## Conseguenze

- Una superficie nuova, V-057 (`docs/sicurezza/registro.md`), chiusa dai test di `tests/sicurezza/modelli-compatibili.test.ts`.
- Il testo del viandante dei compiti presi va all'endpoint di chi ospita: la stessa fiducia del suo server (§ 5.7 dello studio della open beta),
  detta nella guida (`docs/self-hosting.md` § 7).
- Il kernel sale a 0.13.19 (l'intestazione e il registro dell'adattatore; il contratto non cambia).
- Non provato contro un vLLM o un Ollama veri: il banco passa per OpenRouter, che serve gli stessi pesi con le sue quantizzazioni.
