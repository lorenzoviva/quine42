# Il banco degli impianti e degli ipogei del Concilio (T795)

Mondi nati offline la cui mappa e la cui bibbia nominano opere grandi ([ADR-0454](../../../docs/adr/0454-il-concilio-scrive-impianti-e-ipogei.md)). Nessuna chiamata a un modello; niente fuori dal proprio `universes/`.

```bash
npx vite-node lab/banco/impianti-concilio/prepara.ts -- neapolis universes/t795-neapolis    # anche aurora e steampunk; stampa che cosa si è legato, e dove
npm run build && cp lab/banco/impianti-concilio/browser.js dist/t795.js && cp lab/banco/impianti/browser.js dist/t742.js && cp lab/banco/ipogei/browser.js dist/t736.js
```

Poi `?skip&offline&universo=t795-neapolis`, e dalla console i tre file con un `<script src>` (la CSP vieta `eval`, non i file della stessa origine):

```js
T742.keep(); T742.day(); quine.time = 505;                     // il viandante non muore, luce di mezzogiorno, l'ora della corsa
const c = T742.center('ippodromo-2'); T742.go(c.x, c.y);       // -5,-3; il centro commerciale promesso è a 6,-3, la cava sotto 0,-5
await T795.round();                                            // la pista intera a piedi, coi passi del kernel
await T795.stables();                                          // dalla pista nella corsia dei box, e che cosa dice l'interno
T736.walk(T736.bottom(0));                                     // dalla bocca della cava al terzo piano
```

- In `aurora` la rocca promessa è a `0,3` (la forma arriva in un minuto e mezzo), la fiera del mondo a `-6,-4`.
- Coi modelli locali un impianto ha la forma di quello del seme a cui il suo genere somiglia; uno senza esempio è uno spiazzo con un edificio della libreria.
- **Una richiesta vera di `genesis.layouts`** (dalla coda dell'abbonamento, mai le API): `lab/scripts/ambienti-prova.ts`; l'esito del 27/12 in [`docs/catture/T795/`](../../../docs/catture/T795/README.md).
