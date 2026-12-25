# Il banco dei suoni e degli effetti da Lua

T784, [ADR-0439](../../../docs/adr/0439-i-suoni-e-gli-effetti-da-lua.md). Per vedere e ascoltare `world.sound` e `world.flash` nel browser (T817).

- **Da soli**: `?offline&skip` su un universo di prova, un clic nella pagina (l'audio si apre con un gesto), poi incollare `browser.js` nella console.
  `EFFETTI.mette()` scrive il modulo `prova.effetti`; poi:

  ```js
  EFFETTI.suono('forge-hammer', 3)       // vicino, a destra
  EFFETTI.suono('forge-hammer', -18)     // lontano, a sinistra: piano
  EFFETTI.suono('forge-hammer', 30)      // oltre le 24 caselle: niente
  EFFETTI.effetto('spark', 3)            // e smoke, dust, splash, glow, shake
  EFFETTI.effetto('glow', 3, { color: '#40a0ff', size: 4, seconds: 2 })
  EFFETTI.effetto('shake', 1, { size: 4 }); EFFETTI.effetto('shake', 18, { size: 4 })
  EFFETTI.tutti(3); EFFETTI.tutti(15)    // tutti gli effetti, vicino e lontano
  EFFETTI.ascolta(3)                     // tutti i suoni, uno ogni tre secondi
  EFFETTI.lampi()                        // venti bagliori forti in due secondi: al più tre al secondo
  ```

- **In molti**: `node lab/banco/effetti/prepara.mjs <copia di un universo>`, un commit nella copia, il server: ogni due secondi un suono e un effetto
  a tre caselle da ogni viandante, poi a diciotto. In due schede l'uno sente e vede anche ciò che nasce vicino all'altro, se è entro 24 caselle.
- **Nella corona** (`?dev&teleport=46,0`): gli stessi comandi rispondono `ok` e non si sente né si vede niente.
