# D/due-Claude — Due task di Claude insieme fino al reset della settimana?

Stato: aperta (23/12/2026, orchestratore)

Contesto: `T767` è integrato e `T770` (il treno nella libreria) è pronto, ma `T771` tiene il posto unico del conto (`limiti.conto.claude: 1`). L'eccezione
del 23/12 valeva solo per il lancio di `T771`. La settimana è al 57 % e si azzera il 24/12 alle 17:00 CET. Dalle stime (3 % della settimana ≈ 36 % di una
finestra) una finestra piena vale circa l'8 %: da qui al reset si possono spendere al più circa 30 punti, il resto scade comunque.

1. **Quanti Claude insieme fino al 24/12 alle 17:00?**
   - A (consiglio): due, e `T770` parte subito con `--rischio`; al reset si torna a uno. Rischio: la finestra di adesso (69 %, reset 03:00) può finire prima
     del reset, e i due task si fermano fino alle 03:00.
   - B: due solo per `T770`, poi di nuovo uno.
   - C: uno solo: `T770` aspetta la fine di `T771`.
