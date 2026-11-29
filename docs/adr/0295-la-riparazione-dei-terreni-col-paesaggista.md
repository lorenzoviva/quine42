# ADR-0295 — La riparazione dei terreni col Paesaggista e il vento alla Genesi

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T553 (C9 di [`docs/design/terreno-ricco.md`](../design/terreno-ricco.md), § 7; D6 B e D7 A di [`docs/pipeline/domande/T509.md`](../pipeline/domande/T509.md))
- **Estende**: ADR-0275 (il Paesaggista della copertura e la copertura dal nome), ADR-0280 (i modelli allineati e i loro bracci),
  ADR-0294 (ciò che il vento porta), ADR-0216 (la rigenerazione dei modelli), ADR-0143 (la generazione differita)

## Contesto

La prova pagata del terreno ricco chiedeva la Genesi di un mondo nuovo e la riparazione di `mesa` e `neapolis` col Paesaggista vero: la copertura,
il braccio dei binari, ciò che il vento porta. Tre cose mancavano per farla:

1. **Ciò che il vento porta non lo scriveva nessuno** (l'esito di T551): alla Genesi il campo `windborne` restava non detto e lo dava il nome.
2. **Per un universo di prima non c'era una via a pagamento** (D6 B: «solo coi modelli che il Paesaggista scrive per loro»): la copertura, il
   vento e i bracci venivano solo dal nome, coi programmi del seme, e la rigenerazione dei modelli (ADR-0216) riscolpisce ciò che i luoghi
   indossano, non i terreni.
3. **La generazione differita va solo sulla coda o su Anthropic**, il Paesaggista vero del mondo è su Gemini (3.1 Flash-Lite per le cose semplici).

## Decisione

1. **Il vento alla Genesi**: il compito `genesis.cover` del Cartografo dice per ogni terreno della terra che si cammina, con la copertura, anche
   `windborne`: le particelle del suolo (otto dei nove tipi, mai la spruzzaglia, che è del mare sulla riva) e, sulla terra arida, al più una cosa
   che il vento rotola fra quelle che l'universo ha (`rollingOf`: il cespuglio rotolante del seme dove c'è il suo modulo). Si legge senza fidarsi
   (`windOf`, sopra `readWindborne`); dove il Cartografo non dice niente che si possa dire il campo resta non detto e decide il nome, come prima
   (i modelli locali non lo dicono: la Genesi offline non cambia). Non è un compito nuovo: lo stesso schema con un campo in più. Il cespuglio rotolante è un modulo d'esempio, che la Genesi toglie per far posto al mondo nuovo: un modulo d'esempio che un terreno del mondo nuovo fa rotolare resta (`rolledBy`), o il Cartografo lo darebbe a un terreno di un mondo che non l'ha (trovato nella prova).
2. **La riparazione dei terreni** è un modo della rigenerazione: `npm run genera -- <u> --rigenera terreno` (`terrainRepairSteps`,
   `src/kernel/terrainrepair.ts`), con il tetto, il cancello dei passi, il progresso (`universes/.generation/<u>.rigenera-terreno.json`) e le
   fermate della generazione differita, e il suo tag di prima (`prima-della-rigenerazione-terreno`, `beforeTag`: un universo che ha già quello
   dei modelli prende anche il suo). I passi, letti dal manifest come è scritto (mai dalla tavolozza riparata dal nome):
   - `terreno:riparazione`: il Cartografo (`chooseCover`, il compito della Genesi) solo sui terreni della terra che si cammina che non dicono la
     copertura o il vento; dove non dice il vento si scrive quello del nome, così una seconda esecuzione non chiede niente; ogni terreno il cui
     nome dice una linea e che porta il braccio del seme ne prende uno suo (`align: 'line'`, `model` col nome come lo dà la Genesi,
     `terreno-<nome>`, `ownArmId`). Un commit del Concilio (`Kernel.repairTerrains`): solo i campi `cover`, `windborne`, `align`, `model`
     (`TERRAIN_REPAIR_FIELDS`), dopo il validatore, mai su uno specchio né su un universo che si legge soltanto, indietro se il mondo si rompe.
   - `modello:<id>`: il Paesaggista, dal `ModelDirector` dell'universo (il suo Scultore, non quello della rigenerazione dei modelli), per ogni
     copertura e braccio che la libreria non ha (`TERRAIN_REPAIR_CLASSES`), al più `--modelli` a esecuzione.
   - `terreno:ritorno`: dove il Paesaggista ha provato e non è riuscito, **torna quello del seme** (`fallbackPatch`): la linea al braccio del seme
     del suo tipo, la copertura senza i tipi mancati e, vuota, quella del nome. Una riparazione non lascia mai un mondo più povero di prima.
   Ciò che i terreni già dicono resta: `mesa` resta collinare (D7 A).
3. **La prova su Gemini è un laboratorio**, non una via del comando: `lab/scripts/terreno-ricco-prova.ts` chiama `generateUniverse` e
   `regenerateUniverse` con i modelli di Gemini diretti (la chiave dal `.env` della cartella principale, mai stampata) al posto della coda e un
   tetto in dollari su tutte le esecuzioni (il suo registro, `lab/out/terreno-ricco/registro.json`, riletto prima di ogni passo); `--offline`
   la prova coi modelli locali prima di spendere.

## Conseguenze

- Il contratto non cambia (kernel 0.12.6): i campi erano già del manifest; un universo che non passa dalla riparazione resta com'era.
- La riparazione si fa solo da questa macchina, sulla coda, sulla via diretta ad Anthropic o (in laboratorio) su Gemini; mai con un mondo acceso.
- Le misure della prova (le foto, il costo, i voti dell'Artista, ciò che il Paesaggista su Flash-Lite sbaglia) sono in
  [`docs/catture/T553/README.md`](../catture/T553/README.md).
- Sicurezza: nessuna superficie nuova (un comando locale; `repairTerrains` non è raggiungibile da Lua, dal filo né da un client).
