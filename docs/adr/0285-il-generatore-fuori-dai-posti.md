# ADR-0285 — Il generatore fuori dai posti dei task, senza la condizione dell'avanzo

Data: 2026-11-28 · Stato: accettato (task T569 del backlog) · Supera in parte: ADR-0177 (il generatore sui crediti che avanzano) · Riferimenti: ADR-0262 (la coda pagata coi crediti API), ADR-0143 (la generazione differita), ADR-0216 (la rigenerazione dei modelli), ADR-0087 (tetti e slot dinamici)

## Contesto

Il generatore di ADR-0177 era pensato per i crediti degli abbonamenti che avanzano: partiva solo se a slot pieni Claude sarebbe arrivato al reset
settimanale con almeno `generatore.minimo` % avanzato, occupava uno dei posti del tetto della CLI (`limiti.provider`) e lo cedeva subito a un task
pronto della stessa CLI. Non ne è mai avanzato uno: l'autore l'ha sempre fatto girare a regime (`minimo: 0`, `esaurisci: true`), e da T542 sui
crediti API di Anthropic (`api: true`, ADR-0262), che non sono i crediti dei task. L'autore (28/11): che occupi un posto e ceda ai task «non va più
bene», quella logica non servirà mai.

## Decisione

1. **Fuori dai posti**: il generatore acceso non conta nel tetto della CLI né negli slot della previsione, non toglie posto ai task e non si ferma
   per un task pronto. `esegui` gli passa soltanto il budget e se la pipeline si spegne (`gen.tick({ budget, stopping })`); `generatorPlace`, che
   contava i posti e cercava un task che lo volesse, è tolto.
2. **Niente condizione dell'avanzo**: via `generatore.minimo`, `esaurisci`, la riserva sul suo tetto e la previsione al reset (`paceOf`,
   `leftoverAtReset`), che servivano solo a lei. Parte quando è acceso e c'è un universo di `generazione` entro i suoi tetti (non finito, non al
   tetto della settimana, non in attesa dopo un errore).
3. **Sui crediti API** (`api: true`) non guarda la finestra delle 5 ore né la settimana di Claude né un provider fermo: solo il tetto dei crediti del
   mese (`tettoApi`, il registro della coda) e gli stati degli universi; ogni universo con `--tetto 100`, come in ADR-0262.
4. **Sull'abbonamento** (`api` assente o `false`) si ferma ancora alla finestra delle 5 ore (parte sopra `sessioneMinima` %, si ferma sotto
   `sessioneArresto` %) e quando il provider è fermo o sospeso, ma senza posto; il `--tetto` di un universo è il suo `tettoSettimana`.
5. **Fermarlo** come prima: l'autore (`generatore spegni`), `ferma` e lo spegnimento della pipeline lo fermano tenendo il lavoro fatto (il passo in
   corso non si scrive, quelli prima restano). `stato` lo dice «fuori dai posti dei task», senza la riga dell'avanzo; uno stato di prima perde
   il campo `avanzo` al primo controllo.

Il cambio vale al prossimo riavvio del processo dell'orchestra: una generazione in corso non si ferma né si riavvia per questo, il processo nuovo
la ritrova in `.pipeline/generatore.json` e la segue.

## Conseguenze

- Un task pronto parte anche con il generatore al lavoro sulla stessa CLI: sull'abbonamento i due consumano la stessa finestra, ed è la finestra
  (`sessioneArresto`) a fermare il generatore, non il task.
- ADR-0177 resta per il resto (l'elenco `generazione`, gli stati degli universi, la coda servita se nessuno la serve, l'interruttore, `stato`).
