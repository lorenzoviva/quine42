# Il luogo diviso delle colline (T752)

Il luogo −5,−5 dell'universo nuovo delle colline di T708 (`npx vite-node lab/scripts/idrografia-nuovi.ts -- idro-colline=medievale`,
seme 1337, 121 luoghi coi modelli locali), che la prima misura contava «diviso dal fiume con case sulle due parti, senza guado né
passerella».

- `browser/colline-5-5-rovine.jpg`: il luogo nella preview (`?skip&offline&universo=idro-colline`, tappeto fermo a −81,−84). È «Rovine»:
  i blocchi bruni sulle due rive sono i muri a secco del layout (`h`, `layer: wall`), non case. Non ci sono lotti né persone nel piano,
  quindi il kernel non posa nessuna passerella (D4 A, ADR-0379), e il viandante attraversa a nuoto (regola 10). Prima e dopo T752 il
  luogo è lo stesso: il kernel non è cambiato, è cambiata la misura.
- La misura corretta (`lab/scripts/idrografia.ts --oggi`, `lab/idrografia/misure/nuovi.txt`): case sono lotti, porte e pavimenti;
  il collaudo del kernel su ogni luogo abitato non trova varchi né porte che i piedi non uniscono (colline 10 abitati, Far West 16,
  arcipelago 0); i luoghi vuoti coi varchi uniti solo a nuoto sono 30, 16 e 2.
- Il test: `tests/idrografia-luogo-diviso.test.ts`, con le caselle e i livelli del luogo copiati dal kernel.
