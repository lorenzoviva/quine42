# Convalida nel browser (senza tentativi)

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

Il kernel è in console come `window.quine` (o `window.rune`) in singola e per il master; per un giocatore in multigiocatore è il
`ThinClient` (ADR-0061). Da lì si va dove serve e si fa ciò che farebbe un tasto: niente WASD per arrivare.

- **Avvio**: `NODE_ENV=production npm run build`, poi `npx vite preview --port <n> --strictPort` (una porta libera: altre sessioni
  possono averne una aperta), poi `http://localhost:<n>/?skip&offline`. Aspetta il kernel prima di usarlo:
  `for (let i = 0; i < 40 && !window.quine?.corona; i++) await new Promise((r) => setTimeout(r, 500));`
- **I tempi legati ai frame non si prendono nella scheda di Claude in Chrome** (T213, T215): lì il ritmo è di circa 1 Hz anche con una pagina vuota, con il thread libero, e i tempi che dipendono dai frame ne escono moltiplicati. Prima di misurare, misura una pagina vuota con `requestAnimationFrame`; fps, arrivi e caricamenti si prendono in Chrome headless con la GPU vera (`--headless=new --use-angle=d3d11 --ignore-gpu-blocklist --enable-gpu`, un `--user-data-dir` usa e getta non su C:, pilotato da `--remote-debugging-port` con `ws`, una scheda nuova per ogni misura, `WEBGL_debug_renderer_info` per controllare la GPU). Con la cache delle forme su una porta libera serve `?formecache`. La scheda resta buona per ciò che si guarda.
- **Spostarsi ovunque**: ciò che riporta il viandante al centro è il **tappeto** (non `sanitize()`, che tocca solo posizioni non
  finite o fuori dal bordo del campus, mai gli interni). Fermalo e assegna la posizione, come fa `?dev&teleport=X,Y` in `main.ts`:
  ```js
  const k = window.quine;
  k.carpet().active = false;
  const f = k.corona.building('persone').storeys[0];        // id dell'edificio (vedi ROOMS in corona.ts), piano
  Object.assign(k.wandererPos(), { x: f.ox + 12.5, y: f.oy + 10.5 }); // casella locale nella stanza 24 × 15
  ```
  La zona (`studio`, `corona`, `sim`) e la stanza disegnata seguono da sole al tick dopo; nessuna porta né `E`. Le caselle dei
  dispositivi sono le costanti di `corona.ts` (`SHOWCASE_AT`, `GRAPH_AT`, `SITUATION_AT`, `WALL_AT`, `CONSOLES_AT`, `BENCH_AT`…,
  relative a `f.ox`, `f.oy`); il dispositivo sta sulla colonna 12, l'uscita in basso (y 14): stare a y 10.5 lo inquadra con la
  parete di fondo, ma `E` lo raggiunge da y 7.5. Per gli esterni: `k.corona.building(id).door` (il viale davanti alla porta) o `?dev&teleport=46,0`.
- **Il teleport non si somma più a quella salvata** (T264, prima T214): `pagehide` scrive la posizione in `universes/<nome>/world/players/me.json` e il caricamento dopo la rende scostamento del tappeto; con `?dev&teleport=X,Y` `applyTeleport` (`src/kernel/teleport.ts`) ferma il tappeto e ne azzera lo scostamento, quindi due caricamenti dello stesso URL arrivano allo stesso punto (prima davano 0, 46, 92, 138). Senza `teleport` vale lo scostamento salvato: chi chiude nella corona riparte dov'era.
- **Multigiocatore**: `vite preview` non aggancia il WebSocket di `/api/session` (il client dà «il mondo non risponde»): serve il server
  di sviluppo, `npx vite --port <n> --strictPort`, sempre nel turno `browser`. Un universo con `game.mode: 'multigiocatore'`, due
  schede con `?skip&offline&universo=<nome>&viandante=me` (il master, se `game.master` non dice altro) e `&viandante=<altro>`; la prima
  partenza del mondo richiede una ventina di secondi. Nel master `window.quine` è il kernel specchio e `window.session` il `ThinClient`; nel
  giocatore `window.rune` è il `ThinClient`. Un dono: `await session.session.act({ t: 'give', wanderer: '<altro>', slot, count })` (i messaggi in inglese dal contratto 0.5, ADR-0163).
- **Agire**: `await k.interact()` è `E` (sul dispositivo o sullo scaffale più vicino), `k.clickStudio(x, y)` il clic sinistro su un punto;
  i pannelli arrivano come eventi (`k.bus.on('ui:showcase', …)`, `ui:screens`, `ui:graph`…). Per far vedere uno stato senza Gemini:
  `k.council.say(agente, tipo, testo, a, compito)` scrive nel registro, `k.faults.raise(chiave, messaggio)` apre un guasto.
- **Far invecchiare il mondo** (T245i, ADR-0343): `k.ageWorld(giorni)` muove l'orologio un giorno alla volta e fa vivere il calendario delle
  persone (gli eventi tornano in un elenco, lo stato in `k.files['world/life.json']`); niente accade a chi il viandante vede da meno di 16
  caselle, quindi prima si porta il viandante lontano da chi si vuole guardare, poi lo si riporta lì.
- **Guardare**: lo screenshot dello strumento del browser; la camera gira con i tasti `,` `.` mandati alla pagina (o trascinando col
  tasto centrale), la rotellina fa lo zoom. Errori: i messaggi della console della pagina.
- **Al tocco** (T387): nella scheda, `PointerEvent` con `pointerType: 'touch'` sulla scena (`#world`) o sulla levetta (`#touch .stick`)
  dalla console, i pulsanti con `.click()`; la pagina non si apre in un iframe (`frame-ancestors 'none'`) e la finestra massimizzata non si
  stringe, quindi la disposizione a 844 × 390 si guarda in un Chrome headless con `Emulation.setDeviceMetricsOverride` (`mobile: true`),
  `Emulation.setTouchEmulationEnabled` e tocchi veri (`Input.dispatchTouchEvent`), con l'aiuto di `tools/vesti/cdp.mjs`. Sul telefono vero:
  `npx vite preview --host --port <n> --strictPort` e, dal telefono sulla stessa rete, `http://<ip del computer>:<n>/?skip`.
- **I complessi a piedi** (T724): gli aiuti di [`lab/catena/browser/console.js`](../../lab/catena/browser/console.js) leggono la planimetria
  che la forma porta (`ComplexInfo.plan`) e camminano con `bodyFree` e `floorAt` dalla strada: i vani di stanza raggiunti piano per piano
  (`T724.reach`), un appartamento con la porta di casa chiusa (`T724.shut`), i mobili per piano, l'entrata in una stanza per la foto
  (`T724.enter`, `T724.look`). Si copiano in `dist/` e si caricano con un tag `<script src>` (la CSP vieta `eval`, non i file della
  stessa origine). Il mondo posa i complessi ruotati (`form.yaw`): dai voxel al mondo con la trasformazione di `toLocal`. Un blocco
  arriva arredato dopo un paio di minuti; un viandante salvato che muore di fame ferma il mondo («Sei morto»: i luoghi restano in bozza).
- **Alla fine**: chiudi la scheda e ferma la preview.
