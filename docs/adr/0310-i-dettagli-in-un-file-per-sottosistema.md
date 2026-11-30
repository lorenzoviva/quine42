# ADR-0310 — I dettagli dell'architettura in un file per sottosistema

Data: 2026-11-29 · Stato: accettato (T581, P4 della catena di ADR-0266; integrato con T621, da 0304/0305 a 0310) · Aggiorna: ADR-0120 (i sottosistemi in un solo file `docs/architettura-dettagli.md`), ADR-0266 (la documentazione a livelli) · Riferimenti: [D/T524](../pipeline/domande/T524.md), risposta 3A; lo studio [`docs/design/documentazione.md`](../design/documentazione.md) § 4

## Contesto

`docs/architettura-dettagli.md` aveva raggiunto 665 KB (3 212 righe, ~193 000 token, 44 sezioni) dopo ADR-0120 e P1-P3 (T578-T580). Ogni agente che doveva leggere un sottosistema doveva cercare l'ancora dentro un file enorme, e due task paralleli che aggiornavano sottosistemi diversi modificavano lo stesso file e si scontravano all'integrazione. L'autore, il 28/11 (D/T524, risposta **3A**): un file per sottosistema in `docs/architettura/<ancora>.md`, con `docs/architettura-dettagli.md` come indice e ogni ancora di prima che porta al suo file.

## Decisione

1. **Un file per sottosistema.** Ogni sezione dei dettagli vive in `docs/architettura/<ancora>.md` (44 file), con titolo di primo livello, rimando in testa all'indice, alla panoramica e al nucleo, e link relativi aggiustati alla nuova profondità (inclusi i link tra sottosistemi e i quattro link di `stato.md` prima scritti dalla radice).
2. **L'indice conserva le ancore di prima.** `docs/architettura-dettagli.md` resta l'indice del livello 3 con la colonna «File sorgente» (complete di tutte le 44 voci, comprese `veicoli` e `strutture-modulari` prima assenti dalla tabella). Ogni riga porta `<a id="<ancora>"></a>[<Titolo>](architettura/<ancora>.md)`: i link di prima (`docs/architettura-dettagli.md#<ancora>` in `CLAUDE.md`, `GEMINI.md`, ADR, guide, studi e prompt) continuano ad arrivare alla riga del loro file.
3. **Panoramica, nucleo e glossario puntano ai file.**
   - `docs/panoramica.md` linka direttamente `architettura/<ancora>.md` per ogni file in `docs/architettura/`.
   - `AGENTS.md` usa `docs/architettura/<ancora>.md` nei link diretti e `→ `<ancora>.md`` nei rimandi brevi (regole, stack, indice e convenzioni), restando entro i tetti a cricchetto di ADR-0303 (60 KB, 600 caratteri a regola, 300 a riga dell'indice).
   - `tools/glossario/glossario.mjs` conta anche `docs/architettura` nella colonna `documenti` del censimento (`docs/glossario-censimento.md`).
4. **Controlli automatici.** `DOC_LEVELS` registra `docs/architettura` al livello 3 (`DETAILS_DIR`); `detailProblems`, `coreLinkProblems` e `overviewProblems` in `tools/documenti/livelli.ts` (eseguiti da `tests/documenti.test.ts` e `tools/documenti/mappa.ts`) verificano la corrispondenza 1 a 1 tra file e ancore dell'indice, che ogni ancora porti al suo file, che nessun link del nucleo, dell'indice o dei 44 file sia rotto, che i vecchi link `#<ancora>` risolvano e che ogni file dei dettagli abbia il suo link nella panoramica.

## Alternative scartate

- **Tenere un unico `docs/architettura-dettagli.md` (3B)**: 665 KB in un solo file rendono lente le letture parziali e moltiplicano i conflitti fra task paralleli.
- **Rimuovere `docs/architettura-dettagli.md` o le sue ancore**: romperebbe decine di riferimenti storici in ADR, guide, studi e nei prompt dei task in volo.
- **Link Markdown lunghi in ogni riga dell'indice e delle regole di `AGENTS.md`**: farebbe sforare i 300 caratteri dell'indice e i 600 caratteri delle regole (ADR-0303) o costringerebbe a riscrivere il testo; `→ `<ancora>.md`` indica il file direttamente in +2 caratteri.

## Conseguenze

- Un agente apre e legge intero il singolo file `docs/architettura/<ancora>.md` dell'area che tocca (~15 KB in media); `docs/architettura-dettagli.md` scende da 665 KB a ~8 KB.
- Due task paralleli su sottosistemi diversi toccano file diversi, senza conflitto nei dettagli.
- Aggiungere un sottosistema nuovo chiede il file `docs/architettura/<ancora>.md`, la sua riga con `<a id="<ancora>">` in `docs/architettura-dettagli.md`, la riga nell'indice del nucleo e il link nella panoramica: `tests/documenti.test.ts` fallisce se manca uno dei pezzi.
