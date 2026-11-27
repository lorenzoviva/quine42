# ADR-0275 — Il Paesaggista della copertura

- **Stato**: accettato
- **Data**: 2026-11-27
- **Task**: T546 (C2 di [`docs/design/terreno-ricco.md`](../design/terreno-ricco.md), § 2, § 5 e § 7; D6 A di [`docs/pipeline/domande/T509.md`](../pipeline/domande/T509.md))
- **Estende**: ADR-0269 (la copertura dei terreni), ADR-0239 (lo Scultore a specialità), ADR-0042 (i modelli che mancano), ADR-0157 (`model.reuse`),
  ADR-0270 (i semi per classe), ADR-0267 e ADR-0271 (la grana e il rientro dal nome)

## Contesto

ADR-0269 ha dato ai terreni la copertura (`TerrainDef.cover`) e la classe `cover`, coi quattro programmi scritti a mano del seme; ma nessuno
la sceglie: una Genesi riscrive i terreni e la copertura del seme sparisce, il Paesaggista non sa che cosa sia una copertura, il
`ModelDirector` non la chiede, gli universi di prima restano nudi, e a mondo acceso il Cartografo può dare solo ciò che la libreria ha.
Lo studio di T509 chiede (C2): la sezione del Paesaggista, i controlli (al più 600 triangoli a seme, la varianza fra i semi), la Genesi che
la sceglie per ogni terreno dal nome e dalla descrizione e la chiede, il direttore che la mette in fila, i modelli locali, e per gli
universi di prima la riparazione senza chiamate dal nome dei terreni, spegnibile dal master (D6 A).

## Decisione

1. **La Genesi sceglie la copertura** (`genesis.cover`, il Cartografo, una chiamata dopo la fisica dei terreni: `chooseCover` in
   `src/kernel/agents/cover.ts`). Riceve i terreni della terra che si cammina (codice, nome, descrizione) e le coperture della libreria
   (`coverLibrary`: i programmi della classe `cover`, del seme e delle carte); risponde per ogni terreno al più tre tipi, ognuno un programma
   della libreria o **uno nuovo**, col suo nome nella lingua del mondo e il suo aspetto (`name`, `look`). Il kernel dà l'id al nuovo dal suo
   nome (`coverModelId`: `cover-` e le parole, un numero se l'id è di un modello di un'altra classe; quello della libreria se è già una
   copertura), al più `MAX_NEW_COVERS` (6) nuovi in tutto il mondo, lo stesso nuovo su più terreni lo stesso programma col primo aspetto,
   fuori ciò che la quarta parete rifiuta (`metaBreak`). **Ogni terreno della terra che si cammina riceve il suo campo**, una lista vuota dove
   non cresce niente: così la riparazione dal nome non aggiunge mai a ciò che la Genesi ha scelto. Se la chiamata fallisce lo dice, e i terreni
   non dicono niente (vale la riparazione). Una riga del censimento, non regolabile come la Genesi; le sue chiamate fanno la carta della Genesi
   (`CARD_MAKERS['genesis.cast']`).
2. **Un tipo da scolpire nel manifest**: `CoverKind` prende `name` e `look` (testi di una riga, 60 e 240 caratteri, `cleanText`), letti senza
   fidarsi (`readCover` li tiene, `coverErrors` li vuole testi). Un tipo il cui programma la libreria non ha **non si disegna** finché non c'è:
   lo spargimento e `coverAt` guardano solo i programmi pronti, come in ADR-0269.
3. **Il `ModelDirector` la mette in fila**: `missing()` chiede, per ogni terreno, i tipi della sua copertura che la libreria non ha, con la classe
   `cover`, il nome, l'aspetto e il terreno su cui crescono (`contesto`); vengono dopo le cose e i terreni, nella fila del Paesaggista
   (`bySpecialty`). Prima di scolpire la libreria è interrogata (`model.reuse`: la classe `cover` entra in `REUSE_CLASSES`): l'erba del seme può
   essere l'erba che la Genesi chiede. Il modello scolpito entra con la classe `cover` e il suo nome; da lì si disegna.
4. **La sezione del Paesaggista** (`universe/prompts/agents/sculptor/landscaper.md`, «Cover»): una copertura sta a migliaia su un terreno, un
   seme a pezzo, vista piccola dall'alto; pochi voxel in pochi gruppi, mai un solido; niente che galleggi; le punte chiare, il piede scuro; il seme
   sceglie dove nasce, quanti e quanto alti; si piega col vento senza animazione. La richiesta dice i numeri (`COVER_LINE`). Il nucleo e la
   sezione del Paesaggista passano da 3700 a 3900 token di bilancio (`tests/sculptor-trades.test.ts`).
5. **I controlli dello Scultore per la classe `cover`** (`checkCover` in `src/kernel/agents/sculptor.ts`, `COVER_CHECK`): i controlli di
   sempre a **ogni seme che il mondo sparge** (8, `classSeeds`), e a ognuno **niente che galleggi** (ogni voxel poggia a terra o su ciò che vi
   poggia: `analyse` con `groundJoins`, il corpo principale al 100 %) e **al più 600 triangoli** (`trianglesOf`: la mesh che il mondo disegna,
   senza le facce sotto il fondo); poi **i semi devono dare forme diverse**: la distanza media fra le forme dei semi almeno 0,25
   (`shapeDistance` in `src/mj/views.ts`: delle celle disegnate in uno dei due, la parte disegnata diversa, in 3D e senza suolo; la
   `planDistance` della pianta prendeva i sassi di un colore solo per il suolo e diceva 0). Le coperture del seme fanno 106-584 triangoli e
   0,74-0,95 di distanza; una forma sola a ogni seme 0. L'errore dice il seme.
6. **La riparazione dal nome per gli universi di prima** (D6 A): un terreno della terra che si cammina che **non dice** una copertura (nessun
   campo; una lista vuota è «niente») prende quella del seme che dice il suo nome (`coverByName`, `coverKind`: il prato, il pascolo, l'erba →
   ciuffi, arbusti e sassolini come il prato del seme; il bosco, la radura → arbusti e ciuffi come la ceppaia; il grano → spighe; la sabbia, la
   spiaggia → sassolini; in italiano e in inglese), mai ciò che si calpesta (sentieri, strade, asfalto, marciapiedi, lastricati), solo coi
   programmi della classe `cover` che la libreria ha. La fa il kernel quando legge la tavolozza (`paletteOf`, `withCoverByName`), **in memoria,
   mai scritta**: ogni lettore la vede uguale (il renderer, il worker, `coverAt`, Lua, il Cartografo a mondo acceso) e i client sottili la rifanno
   dagli stessi file. Il seme non cambia: i suoi terreni senza copertura (sentiero, campo arato, neve) non ne prendono, e l'impronta delle mesh
   (`lab/scripts/impronta-terreno.ts`) resta `c7fa6196dd6de0c8`.
7. **Spegnibile dal master**: `coverByName: false` nel manifest dei terreni (il validatore lo vuole booleano) la spegne; `Kernel.setCoverByName`
   lo scrive con un commit (solo il master, mai su uno specchio né su un universo che si legge soltanto), la riga «Copertura dal nome» nella
   scheda del Concilio della console. In una partita di molti il master lo porta col suo ramo, come ogni file.
8. **A mondo acceso passa di qui** (le coperture aggiunte di T545): l'incarico `terrain.cover` del Cartografo può dare un tipo nuovo col suo
   nome e il suo aspetto (`namedKinds`, l'id dal nome come alla Genesi); `Kernel.setCover` lo accetta se la libreria non ha il programma ma
   l'id è `cover-…` e il tipo dice `name` e `look`, e il direttore lo mette in fila. Un programma della libreria non tiene nome né aspetto nel
   manifest: li dice la libreria.

## Conseguenze

- Ogni universo nuovo nasce con la sua copertura: quella del seme dove sta bene, al più sei programmi nuovi del Paesaggista (una chiamata di
  Flash-Lite in più alla Genesi; i programmi nuovi entro `ai.maxModels` come ogni modello). Offline la Genesi dà le coperture del seme dai nomi
  e chiede un tipo nuovo per l'orto, che i modelli locali non scolpiscono da sé.
- Gli universi del Concilio di prima (`mesa`, `sidera`, `neapolis`, …) si coprono dove i nomi dei loro terreni lo dicono, senza chiamate e senza
  commit; il master li riporta nudi con un commit.
- I controlli girano otto semi per programma di copertura (1-2 ms l'uno per un ciuffo).
- Kernel 0.10.47: campi aggiuntivi (`name`, `look`, `coverByName`), nessuna migrazione.
