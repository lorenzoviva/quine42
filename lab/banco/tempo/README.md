# Il banco del tempo che fa (T813)

Per guardare nel browser pioggia, neve, nebbia, polvere e cenere di `sys.weather` ([`fisica.md`](../../../docs/architettura/fisica.md#il-tempo-che-fa)): si cerca l'ora in cui una terra ha il tempo che si vuole e ci si porta l'orologio. Solo su
copie degli universi clonate nel proprio `universes/`. Ciò che se ne è visto: [`docs/catture/T813/`](../../../docs/catture/T813/README.md).

`browser.js` e quello di [`../a-schermo/`](../a-schermo/README.md) si copiano nella cartella servita dalla preview (`cp lab/banco/tempo/browser.js dist/tempo.js; cp lab/banco/a-schermo/browser.js dist/schermo.js`) e si caricano con un tag `<script src>`:

```js
SCHERMO.tieni(1); SCHERMO.vai(-20.5, -99.5);          // mai fame, la luce di mezzogiorno; il viandante a una casella
TEMPO.terre();                                        // le terre in vista, coi climi dei loro luoghi e il loro tempo
TEMPO.qui();                                          // l'ora, che tempo ha addosso il viandante, come appare il luogo, che cosa ne sa la gente
TEMPO.vai(TEMPO.quando('rain', '~0', { temperate: 5 }, 0.75)); // l'orologio alla prossima pioggia forte della terra fra le regioni («~0»); snow, fog, dust, ash
```

- L'orologio va solo avanti: la gente intanto vive i suoi giorni. Dopo uno spostamento lontano i luoghi arrivano in una ventina di secondi, e coi luoghi il clima della terra.
- Per una foto «prima» si nasconde il tempo nel solo disegno: `quine.ambientSeen = () => undefined`, poi `delete quine.ambientSeen`.
