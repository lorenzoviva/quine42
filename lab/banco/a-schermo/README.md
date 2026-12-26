# Il banco di ciò che si vede (T817)

Per guardare nel browser ciò che cade dal cielo visto da una stanza, una luce che un modulo accende e spegne, quanto lampeggia lo schermo, le porte delle case. Niente chiamate ai modelli,
e solo su copie degli universi clonate nel proprio `universes/`. Le foto e ciò che se ne è visto: [`docs/catture/T817/`](../../../docs/catture/T817/README.md).

`browser.js` si copia nella cartella servita dalla preview (`cp lab/banco/a-schermo/browser.js dist/schermo.js`: la CSP vieta `eval`, non i file della stessa origine) e si carica dalla console:

```js
await new Promise((r) => { const s = document.createElement('script'); s.src = '/schermo.js'; s.onload = r; document.head.append(s); });
SCHERMO.mette(); SCHERMO.tieni(1);                    // il modulo di prova; mai fame, la luce di mezzogiorno (0,05: notte)
SCHERMO.vai(13.3, 9.5); SCHERMO.cade('rain');         // e snow, ash, dust; undefined per smettere
SCHERMO.run('lamp', 0, 3, 0.001, 1, '#ffffff');       // una lampada accesa e spenta a ogni tick, vicino a 0,3; SCHERMO.run('stop')
SCHERMO.lampeggia(3);                                 // la luminanza media del centro dello schermo per tre secondi e i lampi del secondo peggiore (WCAG 2.3.1)
SCHERMO.luogo('2,0');                                 // le case di un luogo, le loro porte, le caselle davanti e dietro, ciò che sta a meno di 1,3 caselle
await SCHERMO.entra(75, 0);                           // dentro dalla porta 0 della casa 75, coi tasti; i punti del pavimento che si raggiungono a piedi
SCHERMO.tutte();                                      // lo stesso, senza muoversi, per ogni casa caricata, con l'acqua vicina
```

- `entra` apre la porta come fa «Apri la porta» e la varca col tasto; una chiamata oltre i 45 secondi fa scadere lo strumento del browser: per molti luoghi si lancia senza `await` e si legge dopo.
- I suoni e gli effetti hanno il loro banco: [`../effetti/`](../effetti/README.md).
- **Un banco in Node non è il gioco nei luoghi nuovi di un universo di prima dell'idrografia**: `gente-cammina/mondo.ts` lo apre senza l'elenco dei luoghi già visti e come se aspettasse la Genesi (`needsGenesis`), quindi senza l'idrografia oltre il visto
  (ADR-0381), e lì compone altri luoghi (in `aurora` `-3,1` tre case, nel gioco nessuna).
