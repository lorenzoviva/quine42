# D/fuori-griglia — Eccezioni alla griglia per strade maestre e ferrovie fuori città

Stato: chiusa (autore 15/12/2026: **A** → `T744`)

## Contesto

Rispondendo a `D/T696` (15/12/2026), l'autore osserva che la griglia a tutte le scale può risultare limitante per il realismo alle scale più grandi (per esempio un binario che gira a gomito), mentre alle scale piccole il problema non si pone.

Che cosa prevedono già gli studi (`docs/design/reti-su-piu-blocchi.md` §§ 5.1, 5.3, 6.1; `docs/design/catena-delle-scale.md` §§ 6.3, 6.5):

- **I binari non girano a gomito:** la ferrovia ha un **raggio di curva minimo di 6 caselle** — la curva taglia l'angolo del luogo del nodo (che lo riserva prima) e le linee corrono su file/colonne di contrade (lunghi rettifili).
- **L'appoggio `field` esiste già nel modello:** oltre a `border` (sui confini fra luoghi, in griglia), una rete può avere appoggio `field` (tracciato libero casella per casella dal rilievo), che l'idrografia (`T701`-`T702`) usa per i fiumi. In campagna una strada serpeggia dentro la sua fascia, e nei borghi medievali (`none`) non c'è griglia.
- **Il limite che resta:** nella catena `C1`-`C21` (`T723`-`T743`) nessun task implementa l'appoggio `field` per strade o ferrovie: fuori città le tratte seguono comunque i confini ortogonali tra luoghi («prima fila poi colonna»), senza diagonali né curve lunghe che seguano valli o coste.

## La domanda

### 1. Come gestire i tracciati fuori griglia per strade maestre e ferrovie fuori città?

- **A.** **Curve ampie nei nodi + contratto `field` pronto in C7 (`T729`)/C15 (`T737`), e un task dedicato dopo C8/C15** per i tracciati organici `field` fuori città (strade maestre di montagna/campagna che seguono valli e coste, tratti ferroviari diagonali o ad ampio raggio sul rilievo di `T701`), senza rallentare l'avvio delle tappe 1 e 2.
- **B.** **Uno studio mirato subito prima di C7 (`T729`)** per progettare i tracciati `field` di strade e ferrovie fin dentro C7-C8 dall'inizio (rimanda l'avvio di Tappa 2 ma evita di aggiungere il secondo tracciato dopo).
- **C.** **Restano solo `border` con le curve morbide nei nodi (raggio ≥ 6) e il serpeggio nella fascia**: nessuna strada o ferrovia fuori dai confini (l'appoggio `field` resta solo per i fiumi).

**Consiglio: A.** Garantisce subito che nessun binario o strada veloce giri a gomito, non blocca C1-C8 e lascia il contratto pronto per aggiungere le strade/ferrovie organiche fuori città come estensione pulita sullo stesso foglio di rilievo di `T701`.

## Risposta dell'autore (15/12/2026)

**A.** Pianificato e approvato **`T744`** (Catena C22: tracciati fuori griglia `field` per strade maestre e ferrovie fuori città, su `fable` sforzo `max`, stima 7 %, browser, dopo `T730`, `T734`, `T737` e prima della prova pagata `T743`). Restano confermati in `T729` (C7) e `T737` (C15) il raggio di curva ≥ 6 e il contratto `field` aperto.
