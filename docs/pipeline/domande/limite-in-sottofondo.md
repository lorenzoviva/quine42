# Un task fermo sul limite mentre aspetta un comando in sottofondo

Chiusa il 23/12/2026: **A** (autore) → `T794`.

La pipeline non si accorge di un task che prende il limite delle 5 ore mentre aspetta un comando in sottofondo, quindi non lo riprende al reset (successo a `T771`).

- **A (raccomandata, scelta):** al reset la pipeline riconosce il task fermo e lo riprende nella stessa conversazione, senza perdere il posto.
- **B:** si guarda a mano quando succede.
