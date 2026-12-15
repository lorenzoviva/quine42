# Il corso nel luogo nel browser (T702, I2 dell'idrografia)

Data: 2026-12-15 · kernel 0.13.54 · Decisione: [ADR-0372](../../../docs/adr/0372-il-corso-nel-luogo.md) · Dettagli:
[`docs/architettura/idrografia.md`](../../../docs/architettura/idrografia.md) · Studio: [`docs/design/idrografia.md`](../../../docs/design/idrografia.md)

Il «Fatto quando» di T702 chiede di guardare **un mondo nuovo delle colline e uno del Far West: i fiumi che scendono e sfociano**. Qui
ci sono le schermate, ciò che si è misurato dalla console e i due difetti che la prova ha trovato (e che i test non vedevano).

## Come si rifà

1. `NODE_ENV=production npm run build`, poi `npx vite preview --port <n> --strictPort` (nella pipeline: nei turni `build` e `browser`).
2. Un universo nuovo: `http://localhost:<n>/?offline&universo=<nome>` apre la schermata della Genesi; l'ambientazione si sceglie in
   `#genesi-tema` (niente per le colline, `western` per il Far West) e parte dal pulsante primario. Coi modelli locali non costa niente.
   Poi `?skip&offline&universo=<nome>`. Gli universi della prova (`colline2-t702`, `farwest-t702`, in `universes/` del worktree, non
   committati) hanno il seme 1337.
3. Spostarsi: nel mondo non si assegna `wandererPos()` (oltre 42 caselle dal centro si è nella corona), **si sposta il tappeto**:
   ```js
   const k = window.quine, c = k.carpet();
   c.active = false; c.ox = X; c.oy = Y; Object.assign(k.wandererPos(), { x: 0.5, y: 0.5 });   // la casella del mondo (X, Y)
   ```
4. Dove sono le acque: `k.hydroInfoAt(x, y)` (ciò che `world.hydro_at` dà a Lua: `{kind, level}` o niente), in coordinate del mondo;
   il foglio è `k.files['world/hydro/0_0_0.json']` (una riga per fiume: le celle, i peli, la portata). Una casella accanto all'acqua:
   una senza idrografia con almeno tre caselle d'acqua entro due.

## Che cosa si è visto

| Schermata | Mondo | Che cosa |
|---|---|---|
| `browser/colline-fiume.jpg`, `colline-fiume-dopo.jpg` | colline | un fiume largo quattro caselle fra i campi e le rovine, con la schiuma alle rive; `-dopo` è lo stesso fiume, più a valle, con gli alvei di oggi |
| `browser/colline-lago-di-pianura.jpg` | colline | un lago di pianura (D2 A) fra le rovine, il viandante a nuoto |
| `browser/colline-foce.jpg` | colline | la foce: il fiume che si allarga nei rami del delta verso il mare, il viandante a nuoto |
| `browser/farwest-lago-prima.jpg`, `farwest-lago-dopo.jpg` | Far West | il lago della conca accanto alla partenza: grigio (un velo d'acqua sulla pietra) prima, blu dopo la correzione degli alvei |
| `browser/farwest-fiume.jpg` | Far West | il fiume 7 (21 celle, dal lago al mare) dalla sua riva, nella valle |
| `browser/farwest-foce.jpg` | Far West | la sua foce nel mare |
| `browser/farwest-cascata.jpg` | Far West | il fiume 8 che scende a cascate verso il mare |

Dalla console, sul fiume 8 del Far West (i peli delle sue celle: 12, 12, 12, 12, 11, 7, 1, 0): 140 caselle di corso e 84 di riva
attorno, **nessuna riva sotto l'acqua accanto**; sulle caselle il pelo scende 12, 11, 7, 3, 1, 0. In tutti e due i mondi: un foglio
(`world/hydro/0_0_0.json`) scritto e committato dal kernel, nessun guasto, ogni piano dei luoghi caricati col segno `hydro` (35 nel
Far West, 50 nelle colline), nessun errore della pagina in console.

## I due difetti trovati qui

1. **I luoghi del mondo d'esempio tagliavano i fiumi.** Sotto la schermata della Genesi gira il mondo d'esempio, che pianifica i suoi
   luoghi; coi modelli locali la Genesi dà lo stesso titolo, quindi la stessa firma del mondo, e quei piani (senza il segno `hydro`)
   restavano sulla bozza di prima: a ogni loro lato il fiume nuovo si interrompeva. Corretto: la firma di un mondo nato con
   l'idrografia ha una `h` (`Kernel.worldSignature`), i piani di prima non sono suoi e si rifanno. Il test: «una Genesi dopo che il
   mondo d'esempio è stato esplorato» in `tests/idrografia-mondo-colline.test.ts`. L'universo `colline-t702` è quello nato col difetto.
2. **I laghi del rilievo vero erano pietra bagnata.** Dove la conca era fonda un livello o due, l'acqua (trasparente) lasciava vedere
   il fondo e il lago era grigio chiaro. Corretto: il letto non è mai un velo (`riverDepth` da 3, `LAKE_SHORE`, la conca che scende
   verso il largo, `RIVER_DEEP` 8; ADR-0372 punto 13).

## Che cosa non si è guardato

Lo specchio di un mondo di molti e un pianeta (li provano i test, `tests/idrografia-mondo-fogli.test.ts`); un arcipelago (i test, tre
ordini di caricamento); un foglio dopo il primo (sta a 24 luoghi dall'origine). I tempi non si misurano in questa scheda
(`docs/architettura/convalida-browser.md`).
