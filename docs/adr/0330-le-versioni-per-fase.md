# ADR-0330 — Le versioni per fase: closed beta 1.0.0, open beta 2.0.0, rilascio 3.0.0 (completa 0136)

Data: 2026-12-02 · Stato: accettato (task T649 del backlog) · Riferimenti: l'autore in chat (02/12), ADR-0136 (`X.Y.Z`), ADR-0128 (fasi e step), `docs/fasi.md`

## Contesto

ADR-0136 dice `X` = era: `0` durante lo sviluppo e la beta, `1` dal kernel `1.0.0` della Fase III, e prevede il congelamento della beta a `0.9.0`. Il contratto è salito più in fretta del previsto: il kernel è già a `0.13.x` prima della fine della Fase I, e la `0.9.0` del criterio 8 non è più raggiungibile. L'autore (02/12): «la versione della closed beta è la 1.0.0, la open beta sarà 2.0.0 e il rilascio 3.0.0, salvo eccezioni».

## Decisione

1. **L'era `X` sale con la fase di pubblicazione**:
   - `1` è la **closed beta** (Fase II): il kernel sale a `1.0.0` alla fine della Fase I, quando si congela la beta (criterio 8; la salita è di T401).
   - `2` è la **open beta** (Fase IV): il kernel sale a `2.0.0` alla fine della Fase III; la Fase V (il raffinamento) resta nell'era `2`.
   - `3` è il **rilascio** (Fase VI, la produzione): `3.0.0`.
2. **Dentro un'era il contratto continua a salire di `Y`** come dice ADR-0136, senza tetto: `1.9.0` è seguita da `1.10.0`, mai da `2.0.0`. `Z` resta l'incremento compatibile.
3. **Le eccezioni le decide l'autore**: un'era in più per un cambio che non aspetta la fase successiva si sale solo su sua decisione, detta nel task che la porta. Nessun agente alza `X` da sé.
4. Il resto di ADR-0136 non cambia: il passaggio di era è un cambio di contratto (un universo di un'altra `X.Y` si migra o si legge soltanto, ADR-0152, ADR-0156), con la sua migrazione in `src/kernel/migrations.ts` se il contratto cambia davvero; se `0.13 → 1.0` non cambia il contratto, la migrazione è l'identità e la scrive chi sale.

## Alternative scartate

- **Tenere `X` legato al solo «kernel 1.0.0» della Fase III** (ADR-0136 alla lettera): la closed beta uscirebbe con una versione `0.x` qualsiasi, e il numero non direbbe ai tester né ai server in quale uscita sono.
- **Fermare `Y` a `9` e salire di era al decimo contratto**: legherebbe l'era al ritmo dei cambi, non alle uscite che si vedono da fuori.

## Conseguenze

- `docs/fasi.md`: la Fase I finisce col kernel `1.0.0` (criteri 5 e 8), la Fase II è l'era `1`, la Fase III finisce col `2.0.0`, la Fase VI col `3.0.0`. `AGENTS.md` (la convenzione della versione), `docs/architettura/stack.md` e il glossario lo dicono.
- Nessun codice cambia qui: `KERNEL_VERSION` resta quella di oggi fino a T401.
- Sicurezza: nessuna superficie nuova.
