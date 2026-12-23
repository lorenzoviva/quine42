# Il confine del kernel e il Contratto

> Livello 3 — [Indice dei dettagli](../architettura-dettagli.md) · [Panoramica](../panoramica.md) · Nucleo: [`AGENTS.md`](../../AGENTS.md)

La norma «prima nel seme e nell'universo, poi nel kernel» ([ADR-0415](../adr/0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md),
richiesta dell'autore del 23/12/2026). Lo studio, con le misure, le specifiche delle primitive e la catena proposta, è
[`design/confine-kernel-universo.md`](../design/confine-kernel-universo.md). Da leggere prima di pianificare o di eseguire un task che
aggiunge qualcosa al gioco.

## La norma

- **Una funzionalità di gioco nasce nel seme o nel Concilio**: come dati, come programma o come Lua di un modulo di `universe/`, o come compito
  di un agente. Così ogni universo nuovo la eredita (`seed.json`, `upgradeFromSeed`), il Concilio la può riscrivere per il suo mondo, e chi la
  scrive collauda le primitive del kernel usandole.
- **Nel kernel** (`src/kernel/`, `src/mj/`, `src/render/`, `server/`) **entra solo ciò che ha una di cinque ragioni**, e chi lo mette lì dice
  quale:

  | | Ragione | Che cosa vuol dire |
  |---|---|---|
  | K1 | autorità | decide chi può fare che cosa, chi paga, che cosa esce a un client, che cosa arriva al disco (regole 6, 8b-8j, 9) |
  | K2 | invariante | vale in ogni universo qualunque cosa scriva: il validatore e le prove, la quarta parete, il pavimento, la regola 10 (regole 0, 2, 7, 10) |
  | K3 | budget | lavoro per casella, per voxel o per entità a ogni tick, o in un worker: mesh, automi, pathfinding, rilievo, reti, complessi |
  | K4 | derivazione | ciò da cui si ridisegna il mondo già visto: il caso, gli hash, la posa dei layout, le generazioni di prima di una forma |
  | K5 | primitiva | un meccanismo generale, senza nomi di dominio, che almeno due contenuti usano, uno nel seme, con la sua riga nel Contratto |

- **Mai logica o nomi di un dominio nel kernel.** L'esempio buono: i tubi pneumatici, un modulo fuori dal kernel che il kernel non cita.
  L'esempio da non ripetere: `serviceTick`, i cavalli di un ippodromo dentro `kernel.ts`.
- **Il kernel non riconosce le cose di un mondo dal nome.** Legge un campo dichiarato (`role`, `tags`, `spot`, `vehicle`…), che il Concilio
  scrive e il validatore esige. Le espressioni regolari su parole italiane e inglesi che ci sono (111 in 26 file il 23/12/2026) non crescono;
  restano dove riparano un universo di prima.
- **Nel seme, i dati prima di Lua.** Tre forme, in quest'ordine: **dati** (un modulo `data` col suo schema: nessun costo a tick, il motore che
  li legge resta TypeScript), **programma** (MarkovJunior, per ciò che ha una forma), **Lua** (per ciò che decide: a eventi o a ritmo lento).
  La soglia è misurata: un attraversamento fra Lua e il kernel costa 4-14 µs, mille volte una chiamata TypeScript; un sistema Lua che ne fa
  più di duecento a tick è del kernel (K3).

## La regola di processo

1. **Chi pianifica** un task che aggiunge o cambia una funzionalità di gioco progetta prima come starebbe nel seme o in un compito del
   Concilio, e scrive nel blocco del task la riga
   `- Confine: seme | Concilio | kernel (<K1 autorità | K2 invariante | K3 budget | K4 derivazione | K5 primitiva>: <perché non bastava ciò che c'è>) → espone: <primitiva, schema o compito>`.
   Un task di correzione, di prestazioni o di infrastruttura scrive `- Confine: bugfix | prestazioni | infrastruttura`.
2. **Un task sul kernel si apre solo se manca una primitiva generale**, o per una delle altre quattro ragioni. La primitiva si disegna
   generale (senza il nome di ciò che la chiede), con i suoi tetti, e il primo che la usa è un modulo del seme nello stesso task o nel
   successivo.
3. **Chi esegue** dice nell'esito che cosa ha toccato (la riga `CONFINE:`, [`docs/pipeline/README.md`](../pipeline/README.md)).
4. **Chi espone** una primitiva, un campo di manifest, un tag MarkovJunior o un compito del Concilio allinea nello stesso task tutte le facce
   del Contratto (sotto).

## Le eccezioni

- **I validatori dei contenuti generati restano nel kernel anche quando parlano di dominio** (mestieri, società, trame, imprese, nuclei): sono
  la regola 2, e un modulo che il Concilio può scrivere li indebolirebbe.
- **I moduli `core.*`** sono del seme e il kernel li cita per nome: sono le costanti mai generate.
- **La corona e lo studio** sono del kernel: mai generati (regola 8).
- **I modelli locali** (`src/kernel/ai/mock*.ts`) scrivono il mondo del seme in TypeScript: sono lo strumento dei test e il gioco offline.
- **Le meccaniche fisiche, la regola 10 e il multigiocatore** non si spostano: `vehicle.ts`, `carrier.ts`, `climb.ts`, `dive.ts`, `doors.ts`,
  `placing.ts`, `moving.ts`, `swim.ts`.
- **Il pregresso** si sposta coi suoi task (la Fascia 1 e la Fascia 2 dello studio), non in ordine sparso: fino ad allora resta dov'è.

## Il seme negli universi già nati

`upgradeFromSeed` (`src/kernel/universes.ts`) è una fusione a tre vie in cui l'universo vince: un file del seme segue il kernel finché
l'universo non lo tocca, un file nuovo arriva, un file riscritto o cancellato resta com'è. Quindi:

- **Un modulo di base non è un esempio.** La Genesi cancella ogni modulo con `origin: 'esempio'`, e un file cancellato non torna: ciò che
  porta logica o dati di cui il kernel ha bisogno non ha `origin`.
- **Niente di K1 o K2 va nel seme**: una correzione di sicurezza non raggiunge l'universo che ha riscritto quel file.
- **I dati che entrano nella derivazione di un luogo** (un ambiente, un timbro) seguono la regola degli ambienti (ADR-0211): ciò che
  l'universo ha resta com'è, dal seme arrivano solo le voci nuove; le generazioni di prima le legge il kernel dal seme impacchettato.
- **Un catalogo che il kernel legge prima che un universo esista** (i temi della Genesi) lo legge dal seme impacchettato (`bundledFiles`).
- **Mai un'espressione regolare in un dato** che il Concilio può scrivere: liste di parole, confrontate dal kernel.

## Il Contratto fra il kernel e gli universi

Ciò che la `Y` della versione `X.Y.Z` conta (`Contract`, `contractOf` in `src/kernel/version.ts`), in quattro facce:

| Faccia | Che cos'è | Dove è scritta oggi |
|---|---|---|
| 1 | API Lua, hook, componenti, effetti | `src/kernel/prelude.lua`, `sandbox.ts` (`Host`, `emptyHost`), `kernel.ts` (`makeHost`), `validator.ts` (`LUA_API`), `universe/prompts/agents/engineer.md`, `AGENTS.md`, `tests/helpers.ts` (`fakeHost`), `types.ts` (`Effect`), `universe/modules/core.effects/` |
| 2 | i campi dei manifest e dei dati | `types.ts` (`Manifest`), `validator.ts` e le prove di ogni schema, `AGENTS.md`, i prompt |
| 3 | i linguaggi MarkovJunior | `src/mj/model.ts`, `src/kernel/mj.ts`, i prompt dello Scultore, del Musicista, del Cartografo |
| 4 | le capacità del Concilio | `coefficients.ts` (`CENSUS`), `src/kernel/agents/`, `ai/mock.ts`, `universe/prompts/agents/`, `paths.ts` (`councilMayWrite`) |

Finché il registro unico e il suo test non ci sono (il task K1 dello studio), il Contratto si tiene a mano e si controlla con il prototipo:

```bash
npx vite-node lab/scripts/contratto-matrice.ts                          # gli scollamenti fra le facce
npx vite-node lab/scripts/contratto-matrice.ts -- --matrice             # la matrice intera
npx vite-node lab/scripts/contratto-matrice.ts -- --universi <cartella> # e ciò che i moduli di quegli universi chiamano davvero
```

Chi tocca una faccia lo lancia prima di consegnare: uno scollamento nuovo si chiude, o si dichiara col suo motivo nell'elenco in cima allo
script. Il 23/12/2026: 65 funzioni Lua, 16 hook, 21 effetti, 60 campi di manifest, 29 tag, 82 compiti; 14 scollamenti aperti e 8 dichiarati.

## Gli strumenti di misura

| Script | Che cosa dice |
|---|---|
| `node lab/scripts/confine-censimento.mjs [--file]` | classe e righe di ogni file di `src/kernel/`, le parole di un mondo e i moduli del seme che il kernel nomina; fallisce se un file non ha la sua classe |
| `npx vite-node lab/scripts/confine-seme.ts -- <universi>` | i file del seme che un universo ha riscritto, cancellato, e quelli che non seguono più |
| `npx vite-node lab/scripts/confine-costo-lua.ts` | lo stesso lavoro in Lua nella sandbox e in TypeScript |
| `npx vite-node lab/scripts/confine-timbri.ts` | quali timbri sono dati, riletti bit per bit |
| `npx vite-node lab/scripts/confine-ingegnere.ts -- <universi>` | i token della Fucina e il costo di un ciclo a turni dai prezzi di `prices.ts` |

## Che cosa non c'è ancora

Il registro del Contratto e il suo test, le primitive nuove (eventi, cose posate, pannelli ricchi, azioni di forma, effetti, input, ambiente,
fuori vista, le domande al Concilio), le librerie `lib.*`, i cataloghi e i timbri nel seme, la gente del mondo come dati e politica,
l'Ingegnere a turni, le mancanze di primitive nel registro del Concilio: sono la catena proposta dallo studio, in attesa delle risposte
dell'autore ([`domande/T768.md`](../pipeline/domande/T768.md)).
