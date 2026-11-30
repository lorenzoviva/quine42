# ADR-0312 — Il cricchetto, i link dei livelli 2 e 3, il quadro in caratteri e la pulizia dei documenti

Data: 2026-11-30 · Stato: accettato (T582, P5 della catena di ADR-0266) · Aggiorna: ADR-0266 (la documentazione a livelli), ADR-0303 (il tetto del nucleo) · Riferimenti: [D/T524](../pipeline/domande/T524.md), risposte 1A, 6A e 7A; lo studio [`docs/design/documentazione.md`](../design/documentazione.md) § 4

## Contesto

Dopo P1-P4 (T578-T581) e P7, la gerarchia a tre livelli aveva il tetto a cricchetto su `AGENTS.md` (60 KB, regole ≤ 600 caratteri, indice ≤ 300 caratteri, ADR-0303) e i dettagli divisi in 44 file in `docs/architettura/` (ADR-0311), ma restavano scoperti i controlli e le pulizie della riga P5 dello studio (risposte **1A**, **6A** e **7A** di D/T524):

- `AGENTS.md` citava ancora sette numeri di task (`T522`, `T568`, `T158`, `T96`, `T69`, `T136`, `T466`), e nessun test ne vietava di nuovi;
- i link erano controllati solo sulla panoramica, su `AGENTS.md`, sull'indice dei dettagli e su `docs/architettura/*.md`, non sugli altri file di livello 2 (`CLAUDE.md`, `GEMINI.md`) né sul resto del livello 3 (`design/`, `guide/`, `beta/`, `lancio/`, `sicurezza/`, `pipeline/`, `README.md`, ecc.), dove tre link verso gli ADR erano rotti;
- `docs/pipeline/quadro.md` aveva solo un limite scritto in righe («sotto le 75 righe»), aggirabile allungando le righe (era arrivato a 25 KB in 60 righe), senza alcun test;
- `docs/architettura/stato.md` riportava ancora lo stato dello step 9 e i prossimi passi di T07-T45;
- `docs/README.md` descriveva l'albero di `docs/` com'era a T61;
- `docs/adr/README.md` pesava 148 KB perché nella colonna `Titolo` erano finiti interi riassunti di attuazione, con 25 righe prive di colonna `Stato` e 5 righe con `|` non escapati.

## Decisione

1. **Niente numeri di task nel nucleo (7A).** `coreProblems` in `tools/documenti/livelli.ts` rifiuta ogni riferimento `TASK_REF` (`/\bT\d{2,4}[a-z]?\b/`) in `AGENTS.md`: il nucleo cita solo gli ADR (segnaposto come `<Txx>` e tasti singoli come `T` restano ammessi). Le sette citazioni residue sono tolte da `AGENTS.md` senza perdita (tutte presenti nei dettagli di livello 3 o negli ADR). Il tetto a cricchetto di 60 KB (`CORE_LIMITS.bytes`, risposta 1A) resta nei test.
2. **Link controllati su tutti i livelli 2 e 3.** `levelFiles(root, level)` elenca tutti i Markdown di `DOC_LEVELS` per livello; `coreLinkProblems` controlla i link di tutti i file di livello 2 (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`), `level3LinkProblems` controlla tutti i file di livello 3 (104 file), e `linksOf` ignora i blocchi di codice recintati (` ``` ` / `~~~`). I tre link rotti nel livello 3 (`docs/design/sito/README.md` e `docs/sicurezza/audit-2026-11-2.md`) sono riparati.
3. **Il quadro misurato in caratteri.** `QUADRO_LIMITS = { chars: 10_000, lines: 75 }` e `quadroProblems` controllano `docs/pipeline/quadro.md` in `tests/documenti.test.ts` e in `tools/documenti/mappa.ts` (aggiornati `AGENTS.md`, `docs/pipeline/orchestra.md` e l'intestazione di `docs/pipeline/quadro.md`). 10 000 caratteri è lo stesso budget di due pagine della panoramica e regge le giornate piene dell'orchestratore (fino a 9 849 caratteri negli ultimi 80 commit) impedendo i rigonfiamenti da 25 KB.
4. **Pulizia dei documenti superati.**
   - `docs/architettura/stato.md` sostituisce il testo dello step 9 con un rimando al quadro (`docs/pipeline/quadro.md`), alle fasi (`docs/fasi.md`), al backlog e ai file storici in `docs/archivio/`; la panoramica resta invariata (risposta 6A).
   - `docs/README.md` si riduce alla mappa dei livelli della documentazione (con rimando a `panoramica.md`, `design/documentazione.md` e `tools/documenti/mappa.ts`) e all'archivio storico (le metodologie archiviate e la tabella «Link citato → Dove è ora»).
   - `docs/adr/README.md` usa per ogni ADR il titolo reale (`H1` del file) e lo stato in poche parole nella colonna `Stato` (tutte le righe in ordine numerico, tre colonne integre, nessun pipe rotto), scendendo da 147,6 KB a ~40 KB; `tests/documenti.test.ts` controlla anche i suoi link.

## Alternative scartate

- **Un tetto rigido in caratteri per ogni riga di `docs/adr/README.md` nei test**: la tabella § 2.1 dello studio lascia l'indice degli ADR alla revisione; un tetto rigido farebbe fallire l'integrazione dei task paralleli già in volo che aggiungono righe prima di vedere P5. La nota `Modello:` in fondo al file guida invece ogni nuovo ADR.
- **Un tetto più stretto per `quadro.md` (es. 6 000 caratteri)**: nei 80 commit recenti il quadro ha raggiunto più volte 8 000–9 850 caratteri nelle giornate intense, e poiché l'orchestratore lo aggiorna su `3d` senza eseguire la suite di test, un tetto troppo stretto bloccherebbe i task paralleli.
- **Rimuovere `docs/architettura/stato.md`**: romperebbe il link della panoramica (6A la lascia com'è) e la corrispondenza 1 a 1 dei sottosistemi di ADR-0311; trasformarlo in rimando mantiene tutti i collegamenti vivi senza duplicare lo stato.

## Conseguenze

- `tests/documenti.test.ts` e `npx vite-node tools/documenti/mappa.ts` verificano tutti e tre i livelli (panoramica, nucleo + file di ingresso, 104 file di livello 3), il cricchetto di 60 KB, l'assenza di task nel nucleo, il quadro in caratteri e righe e i link dell'indice degli ADR.
- `docs/adr/README.md` passa da 147,6 KB a ~40 KB (~30 000 token risparmiati quando viene consultato) e `docs/README.md` da 21 KB a ~12 KB senza perdere alcun riferimento storico.
