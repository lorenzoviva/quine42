# Il generatore finto

Per guardare la scheda «Generatore» della pagina della pipeline senza generare niente (`T815`): il `Generator` vero, con una cartella di stato sua e
una generazione che non chiama nessun modello e finisce un passo ogni pochi secondi. Non tocca `.pipeline/` né `universes/`.

```bash
node lab/banco/generatore/finto.mjs lab/out/finta --passato <.pipeline da copiare> --diario docs/pipeline/orchestrazione.md --passo 8
PIPELINE_STATE=<percorso intero di lab/out/finta> PIPELINE_CONFIG=<lo stesso>/config.json node tools/pipeline/pipeline.mjs web --porta 4250
echo finestra > lab/out/finta/scena
```

La cartella si rifà da capo a ogni avvio. `--passato` e `--diario` sono facoltativi: copiano i registri veri, e la storia si ricostruisce da lì.

| Scena | Che cosa succede |
|---|---|
| `corso` | genera; dopo una fermata riprende, dopo la rete giù riprende alla prima sonda buona (un minuto) |
| `finestra` | le 5 ore finite: il limite nel registro della coda, il generatore si ferma e dice quando riparte |
| `errore` | il passo in corso fallisce: la voce aspetta sei ore, si passa alla prossima |
| `rete` | la connessione cade |
| `niente` | tutte le voci finite |
| `fine` | il finto si spegne |
