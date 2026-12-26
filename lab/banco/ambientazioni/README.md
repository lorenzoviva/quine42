# I cataloghi delle ambientazioni nei dati (T778, ADR-0443)

La verifica nel browser del 26/12/2026, sulla build del branch (kernel 0.14.62), coi modelli locali: nessuna chiamata a pagamento.

- `genesi-sette-temi.jpg`: la schermata della Genesi coi temi letti dal modulo `world.settings` impacchettato. L'elenco dà Medievale, Steampunk,
  Moderno, Futuristico, Far West, Pirati, Spazio (più «Su misura»), ognuno col suo testo.
- `genesi-offline-moderno.jpg`: il mondo dopo una Genesi offline col tema Moderno. La Fucina ha avuto le tre richieste del catalogo (motorino, moto,
  bicicletta) e ne ha fatto tre veicoli; alla libreria mancano `car` e `boat`; nessun guasto.
- Lo stesso universo col suo catalogo riscritto (un triciclo, un'amaca, la camera da letto coi suoi mobili) lo legge alla ricarica: il direttore chiede il
  triciclo e l'amaca, e la regola della camera di un complesso è la sua. Con un'espressione al posto di una parola il modulo non si carica: guasto
  `seed:world.settings` col motivo, e i mezzi tornano quelli del seme.

Le misure sui nove universi, prima e dopo: `npx vite-node lab/scripts/cataloghi-registra.ts` (0 differenze, 413 complessi).
