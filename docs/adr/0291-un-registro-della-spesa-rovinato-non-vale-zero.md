# ADR-0291 — Un registro della spesa rovinato non vale zero

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T587
- **Estende**: ADR-0262 (la coda sui crediti API), ADR-0099 (il tetto giornaliero di Gemini), ADR-0157 (TypeSafe), ADR-0197 (OpenRouter)

## Contesto

Il 28/11 alle 20:26Z un salto della corrente ha lasciato `universes/.queue/spesa-api-claude.json` fatto di soli byte nulli. `writeLedger`
scriveva un temporaneo e lo rinominava senza `fsync` (il nome nuovo era sul disco, i dati no), e `readLedger` leggeva un file illeggibile
come un registro vuoto: il tetto della coda (100 $) sarebbe ripartito da 0 $ con 48,17 $ già spesi. L'orchestratore l'ha ricostruito a mano.
I tre varchi delle chiavi (Gemini, TypeSafe, OpenRouter) tenevano la spesa del giorno allo stesso modo, anzi peggio: `writeFileSync` diretto
sul file e un file rotto letto come «niente speso oggi». Il ledger dei saldi (`server/ledger.ts`) scriveva già con `fsync` e rifiuta di
scrivere su un archivio che non si legge.

## Decisione

1. **Un file di spesa che fa da tetto si scrive intero e durevole** (`writeSpendFile` in `server/spendFile.ts`): il testo che c'è, se si
   legge, diventa la riserva (`<file>.bak`, l'ultimo buono); un testo che non si legge va da parte (`<file>.rovinato`), mai nella riserva;
   poi `writeAtomic` (temporaneo, `fsync`, rename, e ora `fsync` della cartella dove il sistema lo lascia, `syncFolder`; su Windows non si
   apre una cartella e il rename resta durevole quanto il sistema lo fa).
2. **«Non c'è» non è «non si legge»** (`readSpendFile`): un file che manca, senza riserva, è niente speso; un file che non si legge (vuoto,
   byte nulli, JSON troncato, una forma che non è la sua) si prende dalla riserva, anche quando il file è stato cancellato a mano.
3. **Quando neanche la riserva si legge, si spende come al tetto**:
   - la coda sui crediti API: `readLedger` dà un registro `illeggibile` col motivo (anche in `fermo`), `capReached` è vero, la coda non
     prende richieste, il servitore non parte, e niente scrive sopra il file (`writeLedger` e `recordCall` gettano, `markLedger` non fa
     niente) finché una mano non lo ripara; una corsa già fatta quando il registro diventa illeggibile ha la sua risposta e ferma la coda;
     il generatore della pipeline legge allo stesso modo (`readApiLedger`) e aspetta;
   - un varco: se il file rovinato è stato scritto oggi (o non si sa quando) conta il giorno al suo tetto (`restoreDaily`) e lo dice sulla
     console, finché il giorno non cambia; se è di un altro giorno, oggi non ha speso niente.
4. Il ledger dei saldi resta com'è: un saldo letto vuoto non fa spendere niente a nessuno, e sopra un archivio illeggibile non si scrive.

## Conseguenze

- Un crash non azzera più un tetto: al più perde l'ultima corsa (la riserva è il testo di prima), e solo se il file nuovo è rovinato
  nonostante l'`fsync`.
- Una coda o un varco col file e la riserva rovinati si fermano: è voluto. Il motivo dice il file da riparare.
- Ogni salvataggio della spesa legge il file di prima per la riserva: file piccoli, una lettura in più a chiamata.
- Sicurezza: V-050 nel registro, chiusa (`tests/sicurezza/registri-spesa.test.ts`).
