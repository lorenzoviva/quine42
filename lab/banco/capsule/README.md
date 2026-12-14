# Le capsule di astra (T685, ADR-0366)

La casa comune dei lotti piccoli di `astra` (`casa-comune-building-30aa5bf7`, «moduli abitativi di lamiera rivettata a botte», classe
`building`), come lo Scultore l'ha scritta nella run 4 e come l'ha sistemata `lab/scripts/capsule-astra.ts`:

- `casa-comune-capsula-prima.xml`: il ponte a un voxel sopra il fondo (dentro nessun pavimento del modello), il portello chiuso;
- `casa-comune-capsula.xml`: il ponte da terra, il portello più largo al piede e disegnato aperto («Chiudi il portello» lo chiude); la voce
  dice `vpt` 14 (3,6 caselle sul lotto di 4) e il ruolo `dwelling`;
- `part-oblo-tondo-385196f7.xml`: la parte che importa;
- `cuccetta-ripiegabile.xml` e `part-filare-di-rivetti-3e0e83f0.xml`: la cuccetta di `astra`, che i piani delle cabine mettono dentro;
- `foto/`: prima, e dopo da fuori e da dentro (il taglio della camera, i mobili del ruolo, la cuccetta), sulla copia della run 4 col kernel 0.13.49.

La prova offline è `tests/capsula-abitabile.test.ts`.
