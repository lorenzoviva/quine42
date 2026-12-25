# D/tempo — pioggia, neve e nebbia nel mondo: un modulo del seme?

Stato: aperta. **Il task è scritto (`T813`, `claude`, circa 4 %, aspetta `T784`): approvarlo dalla pagina vale come risposta A.**

Contesto: `T774` (ADR-0427) ha dato ai moduli Lua il giorno, la luce e l'atmosfera per regione: pioggia, neve, cenere, polvere, nebbia, la tinta del
cielo e del suolo. È una primitiva: nessun modulo del seme la usa ancora, quindi in gioco non piove e non nevica. Gli abitanti e il Concilio non
sanno che tempo fa, e la pioggia non ha suono (i suoni da Lua arrivano con `T784`).

1. **Un task che porti il tempo atmosferico nel mondo?**
   - A (consiglio): sì, nel seme e dopo `T784`. Un modulo di sistema dà a ogni regione un tempo secondo il clima e il giorno, uguale per tutti i
     viandanti; la pioggia ha il suo suono; gli abitanti sanno che tempo fa e ne parlano. Circa 4 % su `claude`, nello step 46 (Fase I).
   - B: solo ciò che si vede e si sente, senza gli abitanti. Circa 2 %.
   - C: più avanti, in un'altra fase. Per ora il tempo cambia solo nei moduli che l'Ingegnere scrive a richiesta.
