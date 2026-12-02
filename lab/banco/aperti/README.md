# Il banco dei modelli aperti (T369)

Quali compiti del Concilio regge un modello a pesi aperti (Qwen, Gemma, Mistral, gpt-oss, DeepSeek, GLM…), prima di noleggiare una GPU:
gli stessi modelli che OpenRouter già serve, chiesti **per la strada del gioco** (`OpenRouterAiModels` → `OpenRouterGate.direct()` →
`CompatibleEndpoint`, l'endpoint compatibile di chi ospita, ADR-0335) con l'endpoint puntato a OpenRouter, che parla il formato di OpenAI come
vLLM e Ollama. Lo studio con i numeri: [`docs/design/modelli-aperti.md`](../../../docs/design/modelli-aperti.md).

## Come si usa

```bash
npx vite-node lab/scripts/aperti-banco.ts -- --cattura                     # offline, gratis: le chiamate del Concilio → lab/out/aperti/casi.json
npx vite-node lab/scripts/aperti-banco.ts -- --esegui --modelli qwen/qwen3.8-27b,google/gemma-4-31b-it --run giro2 --tetto 2.5 [--per-compito 2] [--solo json|scultore] [--concetti castagno,baule]
npx vite-node lab/scripts/aperti-banco.ts -- --rapporto [--run giro1]      # le tabelle → riepilogo.md
```

La chiave di OpenRouter la legge lo script dai `.env` (di questo checkout o del principale, o `--env <file>`), mai stampata né scritta. Il
**tetto** è in dollari su tutto il registro (`consumi.jsonl`, ciò che OpenRouter ha detto di ogni richiesta), questa corsa compresa: oltre, ogni
richiesta si ferma.

## Che cosa misura

- **I compiti con uno schema** (`cattura.ts`): una partita offline (la Genesi, sei luoghi attorno alla partenza, una persona che parla col
  Narratore e con l'Attore, una scheda, due dialoghi, «Esamina», il Referente, un agente nella corona, una fabbricazione libera) registra ogni
  chiamata del Concilio coi suoi prompt, sistemi e schemi veri. Il banco le richiede al modello aperto (le prime `--per-compito` di ogni compito)
  e giudica la risposta come il gioco la legge: si legge come JSON (`parseJson`), tiene lo schema (tipi, obbligatori, elenchi), passa la quarta
  parete (`metaBreak`), è nella lingua del mondo e non in inglese. Non rifà i controlli di significato che i singoli agenti fanno dopo (un piano
  di luogo che il validatore scarta, un programma di layout che non gira): lo studio dice dove pesano.
- **Lo Scultore**: non si rigioca, si scolpisce. Ogni concetto del banco delle specialità (`CONCETTI` di `lab/scripts/scultore-specialita.ts`:
  il castagno del Paesaggista, il baule e l'azione sulla credenza del Mobiliere, il cappello del Sarto, la mugnaia e il gatto del Figurinista,
  la casetta del Capomastro, la barca del Carrozziere, la rocca dell'Architetto) passa per il `sculpt` (o `sculptAction`) del gioco, con le sue
  correzioni e i suoi controlli, e ogni chiamata del programma va al modello aperto: un concetto è retto quando `sculpt` restituisce un
  programma. Un programma solo, senza revisione né giudizio dell'Artista (le foto non vanno a un modello che non le vede).
- **Il costo e il tempo** di ogni richiesta, in `consumi.jsonl`.

Ciò che la strada del banco aggiunge, solo nel suo `fetch`: l'instradamento di OpenRouter che un vLLM in casa dà da sé
(`provider.require_parameters`: lo schema JSON tenuto dalla decodifica) e `data_collection: deny`.

## I file

- `cattura.ts`, `banco.ts`: la cattura e il banco; `lab/scripts/aperti-banco.ts` la riga di comando.
- `consumi.jsonl`: ogni richiesta arrivata a OpenRouter (corsa, modello, compito, esito HTTP, dollari, token, millisecondi).
- `esiti.jsonl`: ogni caso giudicato (retto o no, perché).
- `riepilogo.md`: le tabelle, rifatte da `--rapporto`.
- `lab/out/aperti/<corsa>/<modello>/`: le risposte e i programmi (ignorati da git).
