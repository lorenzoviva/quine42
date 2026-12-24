# ADR-0419 — Le mancanze di primitive nel registro del Concilio

Data: 2026-12-24 · Stato: accettato · Riferimenti: ADR-0130 (il registro delle mancanze), ADR-0025 (i due tavoli), ADR-0109 (ciò che esce è un elenco), ADR-0415 (prima nel seme, poi nel kernel), ADR-0417 (il Contratto vivente), T776

## Contesto

Il registro `world/shortfalls.json` (ADR-0130) raccoglieva finora quattro esiti: `refusal`, `invalid`, `error`, `fault`. Nei mondi generati l'Ingegnere quasi non compare: non fallisce, aggira ciò che manca restando nell'API che conosce, così le primitive, i campi di schema, i compiti o i tetti che avrebbero fatto comodo non lasciano traccia (studio `docs/design/confine-kernel-universo.md` § 7.1).

## Decisione

- **Un quinto esito, `gap`, e il campo `needs: { kind, name }`** su `Shortfall` / `ShortfallNote` (`src/kernel/shortfalls.ts`): `kind` è `primitive`, `schema`, `task` o `limit` (`NEED_KINDS`); `name` è il nome esatto del Contratto quando il kernel lo riconosce (`world.place`, `world.store_set`), altrimenti una parola corta normalizzata (`normalizeNeedName`). Le voci di `gap` stanno su chiavi distinte per `(kind, name, agent, task, request)` così non si schiacciano tra loro né con eventuali `invalid`/`refusal` della stessa richiesta.
- **Quattro fonti**:
  1. **Il validatore, da solo** (`unknownApiCalls` e `Validator.checkApi` / `onApiGap` in `src/kernel/validator.ts`): ogni chiamata a una funzione che non esiste sulle tabelle del Contratto (`LUA_TABLES`) nel codice generato (`forge.code`, `mechanic.design`, `forge.fix`) lascia subito la sua voce `gap` col nome esatto (`primitive`), anche se un tentativo dopo riesce.
  2. **L'Ingegnere**: il campo facoltativo `missing` (al più 3 voci, `MAX_MISSING`, `MISSING_ITEM_SCHEMA`) negli schemi di `forge.code`, `forge.fix` (`src/kernel/agents/forge.ts`) e `mechanic.design` (`src/kernel/agents/mechanics.ts`), registrato anche quando il modulo riesce.
  3. **Il Narratore su un'azione libera** (`action.judge`, `src/kernel/agents/effects.ts`): il campo facoltativo `missing: { kind, name }` quando `possible` è `false` solo perché nessun effetto dell'elenco chiuso esprime l'azione (il viandante legge comunque la storia dentro il mondo, regola 0); inoltre ogni tipo di effetto sconosciuto scartato da `validateEffects` (`unknownEffects`) lascia una voce `gap` (`effect.<tipo>`).
  4. **Il kernel**, quando un suo tetto rifiuta (`Kernel.noteLimitGap`, `kind: 'limit'`, con freno di 60 s del mondo per sorgente): deposito dei moduli (`world.store_set`), copertura scoperta (`world.uncover`), richieste e corse sulle reti (`world.net_ask`, `world.net_ride`), trasporto (`world.carry`), sorgenti negli automi (`world.field_add`) e tetti degli automi (`automata.count`, `automata.load`).
- **Rapporto raggruppato**: `groupGaps` e `shortfallReport` (`npm run mancanze`) aggiungono la sezione «Primitive e limiti mancanti» che raggruppa le voci `gap` per `needs.name` su tutti gli universi, contando volte, richieste, universi e compiti.
- **Compatibilità e sicurezza**: incremento `Z` (`0.14.35`). Un kernel precedente che legge `world/shortfalls.json` ignora le voci con esito sconosciuto senza rompersi, e questo fa lo stesso per esiti futuri o `needs` malformati. Nessun elenco di `src/session/files.ts` nomina `world/shortfalls.json` (regola 8f), niente nel mondo lo legge (regola 0), e il kernel lo scrive prima del commit (mai da un commit del Concilio).

## Conseguenze

- `npm run mancanze` diventa l'elenco ordinato delle primitive e dei tetti chiesti sul campo, su cui decidere i task sul kernel e l'ingresso della Fase III.
- Nessuna superficie di sicurezza nuova: i testi che arrivano dai modelli o dai giocatori sono appiattiti, tagliati e ripuliti per Markdown come nel resto del registro.
