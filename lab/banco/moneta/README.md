# Il banco della moneta di un mondo (T855, ADR-0463)

I mondi di `T743` si leggono soltanto (`mondi-t743/universes`); richieste e risposte vanno in `lab/out/moneta/`, che non è nel repository.

- `npm run abbonamento -- --coda lab/out/coda-moneta` serve la coda dall'abbonamento, in un'altra shell (mai le API). Fermandolo restano dei processi `node`: chiuderli dalla riga di comando.
- `npx vite-node lab/banco/moneta/prova.ts -- <mondo> [--modello <id>]`: il compito del gioco (`library.currency`) su quel mondo → `<mondo>.json`, il campo e le monete aggiunte.
- `--di-prima` riprende la moneta di `<mondo>.json` senza chiederla; `--dice «la fornaia»` due battute di chi vende; `--vende «un distributore di…»` forgia una cosa che vende → `<mondo>-venditore.lua`.

**28/12, dalla coda, sforzo basso.**

| Mondo | Modello | Esito |
|---|---|---|
| `aurora` | Haiku 5.5 | alla prima, 8 s: soldi di rame; picciolo di rame 1, mezzo fiorino d'argento 10, corona della regina 100 |
| `orichalcum` | Haiku 5.5 | alla prima, 7 s: lire di rame; gettone di ghisa 1, moneta di rame 10, scudo d'ottone 100, biglietto della Banca del Ferraio 500 |
| `neapolis` | Haiku 5.5 | prima no (200 e 500 senza il 100, due volte); un giro dopo sì, alla prima, 8 s, ma col gettone del telefono come moneta da 100 |
| `neapolis` | Sonnet 5.5 | alla prima, 11 s: lire; monete da 100 e 500, banconote da 1 000, 5 000 e 10 000 |

**Il comando intero** (`npm run genera -- <mondo> --rigenera moneta --via coda`) su tre copie, col modello predefinito, Opus 5.5: una chiamata a mondo, valida alla prima.

| Mondo | Unità | Monete |
|---|---|---|
| `neapolis` | lire | monete da 50, 100 e 500, banconote da 1 000 e 10 000 |
| `orichalcum` | soldi | soldo di rame 1, cinquino d'ottone 5, lira d'argento 20, biglietto della Banca del Ferraio 100 |
| `aurora` | denari | denaro di rame 1, soldo di bronzo 12, fiorino d'argento 240 |

Con Haiku ad `aurora` era moneta anche una tacca di legno dei debiti: il giro si fa col predefinito.

- **La prima forma della richiesta** chiedeva le monete per nome fra gli oggetti e, a parte, le cose nuove: Haiku ha dato pagnotte e formaggi col loro prezzo (`aurora`), e monete nuove senza
  valore (`neapolis`, `orichalcum`). Ora valore e cosa stanno nella stessa voce.
- **Haiku ha contato il gettone del telefono come moneta** (`neapolis`): una cosa con un'azione sua non lo è (`mayBeMoney`), regola aggiunta dopo.
- **Un venditore** (`neapolis`, Sonnet, distributore di gomme): chiama `items.pay(user, 100, GUM, 1)`, risponde a `poor` e a `full`. Contava prima due delle monete, e chi ne aveva solo un'altra non
  comprava: ora il riferimento dice di non contarle.
- **Le battute** (Haiku, due per mondo): i prezzi sono nella moneta del mondo («cento lire il mazzetto», «la schiacciata mezzo fiorino d'argento»).
