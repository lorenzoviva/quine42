# Il lessico

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

- **Il lessico** (ADR-0075, T65): `world/lexicon.md` (seme, uguale in ogni universo e ambientazione): poche parole sostituite
  (`bonombo` il saluto, `macico`, `lerpio`, `pagosso`, `Ciok Ciok`), saluti, buone maniere, usanze, modi di dire. Va con ogni compito del
  Narratore e dell'Arbitro (`lexiconSummary`, con le al più 3 `usanze` che la bibbia aggiunge, `cleanBible`); nessun testo del mondo lo
  spiega come un glossario (`glossaryBreak` in `fourthwall.ts`, dentro `metaBreak(text, wordsOf(files))`).
- **Il lessico del mondo nei mondi non terrestri** (ADR-0360, T686; `src/kernel/worldlexicon.ts`): dove il mondo non è la Terra (`worldOrigin`:
  natura del vuoto/stelle/ossigeno/pianeti/gravità diversa da 1, bibbia o tema fuori dalla Terra, o parole già scritte; nei mondi terrestri
  come `neapolis` i limoni restano limoni), le parole coniate per cibi, piante, animali e materiali biologici vivono in `world/lexicon.json`
  (`WORLD_LEXICON_FILE`, `{ words: [{ word, kind, note }] }`, `WORLD_WORD_KINDS`: `food | plant | animal | material`, al più 120 voci;
  `world/lexicon.md` resta intatto per gli aggiornamenti del seme). `lexiconSummary` le include sotto `### Words of this world`, `wordsOf` le
  passa a `glossaryBreak` (mai spiegate come un glossario nei testi del mondo), `worldNames` (`promises.ts`) le conosce e `Validator.validateFile`
  valida il file (`worldLexiconFileErrors`). In `itemPack` (`content.items`), `defineItems` (`content.define`) e `drawNames`, il Narratore e il
  Cartografo ricevono la regola (`worldLexiconRule`) e le parole già scritte; `earthNameIssues` (`Validator.validateWorldItemNames`) segnala le
  specie terrestri specifiche fuori parentesi e i nomi biologici generici nudi senza parola del lessico o nome proprio del mondo (ammettendo
  forme come «Cesta di bacche lunn», «Sworkak (pesce di Brina)» e gli strumenti universali), seguito dalla decisione chiusa `items.earthNames`
  (`Council.earthItemNames`, `CENSUS`, manopola `packs`, solo dati del mondo): l'invalido torna una volta al Narratore, poi viene scartato con
  una mancanza. I modelli locali danno un pacchetto non terrestre coerente. Per gli universi esistenti: `npm run genera -- <universo> --rigenera
  oggetti` (`itemRenameSteps`, `src/kernel/itemrename.ts`, compito `library.renameItems`, lotti di `RENAME_BATCH` = 12, tag
  `prima-della-rigenerazione-oggetti`) rinomina `name`, `description` e `look` in `modules/items.*/manifest.json` conservando gli `id` e lasciando
  intatti `items.citati` e i nomi già detti nel gioco; sui mondi terrestri non fa chiamate. Prove: `tests/lessico-mondo.test.ts`.
