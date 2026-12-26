# Il banco dei sotterranei e delle tane (T780)

Per guardare e percorrere i luoghi scavati nella roccia: i timbri a programma di [ADR-0446](../../../docs/adr/0446-il-sotterraneo-e-la-tana-sono-programmi-del-seme.md). Niente chiamate ai modelli, e solo
su copie degli universi nel proprio `universes/`. Le foto e le misure: [`docs/catture/T780/`](../../../docs/catture/T780/README.md).

**Senza browser**, che è il modo più rapido di giudicare un disegno (le caselle stampate, a sei per riga):

```bash
npx vite-node lab/scripts/timbri-a-programma.ts -- --forma dungeon --semi 1000 --mostra 12 --terra ruscello   # con --file f.xml, un programma non ancora nel seme
npx vite-node lab/scripts/timbri-a-programma.ts -- --universo <cartella> --ambiente dungeon --mostra 12       # steso, come se composto ora, sui luoghi di un mondo vero
npx vite-node lab/scripts/timbri-registra.ts -- --universi <cartella> --nomi a,b --ogni --salva prima.json     # poi --confronta: i luoghi già scritti non si devono muovere
```

**Nel browser**: `browser.js` si copia nella cartella servita dalla preview (`cp lab/banco/sotterranei/browser.js dist/scavi.js`: la CSP vieta `eval`, non i file della stessa origine) e si carica dalla console:

```js
await new Promise((r) => { const s = document.createElement('script'); s.src = '/scavi.js'; s.onload = r; document.head.append(s); });
SCAVI.guarda(9, -81);                 // di giorno, dall'alto; il terzo numero è la distanza (26 un luogo, 60 nove)
SCAVI.luoghi().map((c) => c.key);     // i luoghi scavati già composti attorno
SCAVI.mappa('0,-5');                  // le sue caselle
SCAVI.impronte();                     // un'impronta delle caselle di ognuno, da confrontare con una registrazione
view.godMode = false; view.distance = 13; view.pitch = 0.95;
await SCAVI.giro('0,-5');             // dalla terra davanti all'ingresso a ogni sala, coi tasti
await SCAVI.cammina([-186, -190]);    // a una casella
```

- **In un mondo offline nuovo** (`?skip&offline&universo=<nome>`, ricaricato la prima volta) il sotterraneo è attorno a `0,-6` e la tana attorno a `-11,-11`: i luoghi si compongono arrivandoci, in pochi secondi.
- In un mondo coi complessi la scheda è lenta e `cammina` finisce il tempo prima di arrivare: si ripete da lì, o si allunga il suo secondo argomento. `arrivato: false` accanto alla meta vuol dire che lì sta una cosa
  del piano (in `orichalcum` `0,-12` un tavolino).
- **Un universo già nato** si guarda su una copia: i luoghi scritti hanno le procedure (`impronte` lo dice), quelli nuovi i programmi. In `orichalcum` di T743 le miniere scritte sono attorno a `-2,2`, quelle nuove attorno a `0,-12`.
