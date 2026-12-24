# La mira e la linea di vista nel browser (T783, ADR-0433)

Due universi usa e getta col seme, un **fucile** da impugnare (`item.proof-rifle`: `F` spara dove si punta) e un sistema (`proof.range`) che sul primo terreno aperto vicino alla partenza
mette tre bersagli e un muro che ne nasconde uno, dà il fucile a chi entra, fa volare i colpi con una `world.cast` a tick e, mentre `B` è tenuto, segna con un punto rosso dove finisce la linea
di chi mira. Nessuna chiamata a un modello.

```bash
node lab/banco/mira/prepara.mjs                 # universes/prova-mira (da soli) e universes/prova-mira-molti
node node_modules/vite/bin/vite.js --port 4783 --strictPort   # il server di sviluppo: vite preview non ha la sessione
node lab/banco/mira/prepara.mjs --togli         # li cancella
```

- **Da soli**: `?skip&offline&universo=prova-mira`. **In due schede**: `?skip&offline&universo=prova-mira-molti&viandante=me` e `&viandante=bea`.
- `browser.js` (con un `<script src="/lab/banco/mira/browser.js">` dalla console) dà `MIRA.walk(dy)`, che porta a piedi al poligono, `MIRA.arm()`, che impugna il fucile, `MIRA.listen()` e
  `MIRA.sent`, ciò che la scheda manda di tasti e mira, `MIRA.state()`.
- Il poligono si posa quando i luoghi attorno sono scritti: una ventina di secondi. Una scheda in secondo piano sta ferma: si agisce in quella che si vede.
- Da dove si sta, il muro copre il secondo bersaglio, e di spigolo anche il terzo: da una casella più in giù (`MIRA.walk(1)`) si prende.

Le schermate della verifica sono in [`docs/catture/T783/`](../../../docs/catture/T783/README.md).
