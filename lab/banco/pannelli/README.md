# I pannelli dei moduli nel browser (T782, ADR-0430)

Due universi usa e getta col seme, il **terminale** e la **scacchiera** di prova (`tests/espressivita/moduli/obj.terminal`, `obj.chessboard`) e un sistema
(`proof.tables`) che li mette accanto alla partenza con `world.place`, e che apre un biglietto, in un evento, a chi lascia cadere qualcosa. Nessuna chiamata a un modello.

```bash
node lab/banco/pannelli/prepara.mjs                 # universes/prova-pannelli (da soli) e universes/prova-pannelli-molti
node node_modules/vite/bin/vite.js --port 4782 --strictPort   # il server di sviluppo: serve anche ai due viandanti (vite preview non ha la sessione)
node lab/banco/pannelli/tocco.mjs http://localhost:4782 <cartella>   # le dita, in un Chrome headless: 844 × 390 (o --largo, --alto)
node lab/banco/pannelli/prepara.mjs --togli         # li cancella
```

- **Da soli**: `?skip&offline&universo=prova-pannelli`; ci si avvicina a uno dei due banchi, `E`, `1`. Nel terminale `aiuto` dice i comandi, `labirinto` apre il gioco.
- **In due schede**: `?skip&offline&universo=prova-pannelli-molti&viandante=me` e `&viandante=bea`. Il primo che si siede alla scacchiera ha il bianco, il secondo il nero, ognuno
  col suo lato vicino; ognuno ha il suo schermo nel terminale. Chi lascia cadere la borsa (`X`) riceve il biglietto, l'altro no.
- `window.quine.panelOpen()` dice che cosa è aperto, `session.session.panel` (nel giocatore `rune.session.panel`) ciò che il server ne ha detto.

Le schermate della verifica sono in [`docs/catture/T782/`](../../../docs/catture/T782/README.md).
