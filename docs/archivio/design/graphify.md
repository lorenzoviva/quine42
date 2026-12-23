# Graphify per gli agenti della pipeline: la prova sul codice

Studio di T583 (30/11/2026) · Domande: [`pipeline/domande/T583.md`](../../pipeline/domande/T583.md) · Segue [ADR-0045](../../adr/0045-grafo-del-mondo.md)
(graphify facoltativo, fuori dal progetto) e lo [studio della documentazione](../../design/documentazione.md#3-il-grafo-dei-documenti-e-il-grafo-del-codice) (P6 della catena).

L'autore (D/T524, risposta 4A del 28/11) ha chiesto una prova misurata di graphify **sul solo codice**, installato in un ambiente a parte, su
una copia: tre task chiusi rifatti con e senza il rapporto del grafo, token e tempi confrontati, poi la decisione. Qui si parla solo del
**grafo del codice** (chi chiama chi nel kernel e nel resto del repository) per gli agenti della pipeline: il grafo del mondo è un'altra cosa,
nativo del kernel (`src/kernel/graph.ts`), e non c'entra. La prova dice anche dove starebbe il grafo (uno per worktree o uno del base) e come
lo leggerebbero i task senza un hook condiviso in `.claude/settings.json`.

## In breve

- **Il grafo**: sul solo codice (786 file, con un `.graphifyignore`) 14 122 nodi e 47 940 archi in 78 secondi, offline e senza token, con
  un rapporto di 51 KB. Su tutto il repository sono 45 256 nodi in quasi quattro minuti e un rapporto di 944 KB, fatto in gran parte di sezioni di
  Markdown, chiavi di JSON e banco del laboratorio: inservibile per un agente.
- **La prova**: T426, T600 e T433 rifatti ognuno due volte dallo stesso agente (Opus 5.5), sulla copia della loro base, con e senza il grafo;
  sei esecuzioni, una per caso, misurate dalle trascrizioni.
- **Token**: con il grafo −18 % in tutto (l'indice di costo da 17,0 a 13,9 milioni, circa 53 → 44 $), ma non sempre: −25 % in T426, +32 %
  in T600, −26 % in T433.
- **Tempo**: +17 % in tutto (da 89,8 a 105,2 minuti di lavoro); l'orientamento, fino alla prima modifica di un sorgente, è stato più breve
  in un caso su tre.
- **Dove ha aiutato**: gli agenti hanno letto dai file dal 20 al 50 % di testo in meno, saltando alle righe che il grafo dava; `affected` ed
  `explain` hanno mostrato chi chiama e chi dipende; in tutti e tre i task il rifacimento con il grafo è arrivato più vicino al comportamento
  dell'originale (§ 3.3).
- **Dove no**: le domande a parole tornano rumorose e troncate; gli usi delle costanti, i campi dei componenti e i flussi di dati non sono
  nel grafo; le ricerche con grep non sono diminuite; le cause vere le hanno trovate i test e la lettura.
- **I limiti della prova**: una sola esecuzione per caso, quindi differenze del 20-30 % possono venire dal caso; i rifacimenti costano da 1,4
  a 5,7 volte gli originali (§ 3.1), quindi si confrontano le due esecuzioni di una coppia, non l'originale. La prova è costata circa il 9 %
  della settimana di Claude.
- **La decisione** è una domanda all'autore: [D/T583](../../pipeline/domande/T583.md).

## 1. L'ambiente a parte

- **graphifyy 0.9.110** (Apache-2.0, `github.com/Graphify-Labs/graphify`; ADR-0045 aveva provato la 0.9.94) in un ambiente virtuale di
  Python 3.10.4 **fuori dal progetto**: `H:\projects\rune-graphify-t583\venv` (175 MB, 31 s per installarlo). Dipendenze: networkx, numpy,
  rapidfuzz, pyyaml, tree-sitter con 25 grammatiche (TypeScript, JavaScript, Lua, Python, JSON, Bash, PowerShell…); nessun extra (`mcp`,
  `watch`, `leiden`, i backend dei modelli).
- **Offline**: con `GRAPHIFY_BACKEND=none` non chiama nessun modello; il registro delle domande è spento se non lo si accende; la rete serve
  solo a `add`, `clone` e ai backend dei modelli. **Nulla nel progetto**: mai lanciati `graphify install`, `claude install`, `gemini install`
  né `hook install` (scrivono in `CLAUDE.md`, `GEMINI.md`, `.claude/settings.json` e negli hook di git); il grafo sta nelle copie.
- **Le copie**: `git archive` del commit voluto in `H:\projects\rune-graphify-t583\copie\`, `node_modules` collegato come nei worktree; la
  cartella (2 GB con l'ambiente) si può cancellare intera. Ciò che serve a rileggere la prova sta nel repository, in
  [`pipeline/prove/T583/`](../pipeline/prove/T583/): le patch dei sei rifacimenti, i due pezzi del prompt (`prompt-comune.md` e il paragrafo
  del grafo, `prompt-grafo.md`), il `.graphifyignore`, gli script delle misure e i numeri (`misure.json`).
- I comandi usati: `update` (costruisce o aggiorna), `query "<parole>"` (il sottografo attorno ai nodi che corrispondono, entro un budget di
  token), `explain "<simbolo>"` (un nodo e i vicini, con file e riga), `path "<A>" "<B>"`, `affected "<simbolo>"` (chi dipende da un simbolo,
  all'indietro), `god-nodes`.

## 2. Il grafo del repository di oggi

### 2.1 Tutto il repository o il solo codice

Sul commit `f308eaeb` (30/11). Senza istruzioni graphify legge tutto ciò che ha un estrattore: anche i Markdown (un nodo per sezione), i JSON
(un albero di chiavi) e il banco del laboratorio.

| | tutto il repository | solo codice |
|---|---:|---:|
| file letti | 4 732 di 8 941 (2 155 senza estrattore) | 786 |
| nodi | 45 256 | 14 122 |
| archi | 97 635 | 47 940 |
| comunità | 3 054 | 281 |
| a freddo | 3 min 52 s | 78 s |
| `graph.json` | 45 MB | 16 MB |
| `GRAPH_REPORT.md` | 944 KB (~270 000 token) | 51 KB (~14 000 token) |

Del grafo intero, 20 204 nodi vengono da `lab/banco`, 17 743 sono sezioni di Markdown e 7 338 chiavi di JSON: rumore per chi cerca il codice,
e un rapporto che nessun agente può leggere. Il «solo codice» è un `.graphifyignore` nella copia (che `.gitignore` non può dare, perché
quelle cartelle sono nel repository):

```
docs/
lab/
public/
universe/models/
universe/world/
universe/prompts/
*.json
*.md
*.yml
*.yaml
*.html
*.css
*.xml
```

Restano `src/`, `server/`, `tools/`, `tests/`, `site/`, i `.lua` del seme e i file della radice. Gli archi: 94 % estratti dall'albero
sintattico, 6 % dedotti (chiamate indirette, con una confidenza).

### 2.2 Quanto costa tenerlo aggiornato

| | tempo |
|---|---:|
| a freddo (anche `--force`) | 78-84 s |
| di nuovo, senza cambi | 4 s |
| dopo la modifica di un file | 47 s (l'estrazione del file è istantanea: il resto sono comunità, rapporto e `graph.html`) |
| dopo la modifica di un file, con `--no-cluster` (rapporto non aggiornato) | 19 s |

Le basi della prova: T426 (18/11) 577 file, 9 669 nodi, 68 s; T433 (19/11) 583 file, 9 731 nodi, 62 s; T600 (29/11) 13 135 nodi, 84 s. Su
disco `graphify-out/` pesa 17 MB, ignorata da git.

**Quanto invecchia un grafo del base**: quello della base di T600 (un giorno e mezzo, 180 commit prima di oggi) non ha il 7,0 % dei nodi di
oggi (988), in 82 file, 34 del kernel; quello della base di T426 (12 giorni, 828 commit) non ne ha il 31,8 % (4 484), in 312 file. I nodi
tolti sono pochissimi (1 e 31): il codice cresce, e un grafo vecchio non sbaglia ciò che dice, ma tace ciò che è nuovo.

### 2.3 Che cosa dice il rapporto

- **I nodi centrali**: `Kernel` (1 142 archi), `MockAiModels` (433), `memoryStore()` (356), `bundledFiles` (245), `Id` (206), `TextCall`
  (182), `FileMap` (167), `compileMjx()` (139), `el()` (131), `hashStr()` (118): ciò che ogni test e ogni modulo usa, già noto.
- **16 cicli di import**, tutti nel kernel: `forms.ts` ↔ `furnish.ts`, `universe.ts` ↔ `validator.ts`, `sculptor.ts` → `validator.ts` →
  `coefficients.ts` → `sculptor.ts`, e catene fra `complex.ts`, `complexinterior.ts`, `complexprops.ts`, `brickproof.ts`, `interior.ts`. È
  l'informazione più nuova del rapporto, e utile prima di un refactor.
- **281 comunità** con coesione 0,01-0,04, ognuna col nome di un suo nodo («bundle.ts», «Id», «kernel.ts»): senza un modello non hanno un
  nome che dica che cosa sono, e numero e numerazione cambiano da una ricostruzione all'altra dello stesso codice (275 e poi 280).
- **Che cosa non vede**: gli usi di una costante non sono archi (`TILE_FIELDS` ha grado 1); i campi dei componenti e i flussi di dati
  (`runeTiles`, una runa senza `pos` che il server non manda) non ci sono; i programmi XML di MarkovJunior e i manifest JSON non sono letti;
  `src/kernel/itemuse.ts` è letto a metà (l'albero sintattico vi trova un errore alla riga 1: 17 simboli) e 23 file non danno simboli (i
  worker, alcuni test).

## 3. La prova: tre task rifatti con e senza il grafo

### 3.1 Come

- **I task**, chiusi, con i loro test, senza chiamate pagate né universi sul disco, scelti perché chiedono di orientarsi nel codice:
  **T426** (la porta di una struttura Grande: `E` e il tasto destro la cercano dal centro; il grosso del lavoro in `kernel.ts`), **T600**
  (la copertura dei terreni che non arriva ai client: dal kernel alla sessione e al client sottile), **T433** (i modelli locali che salvano
  luoghi e persone di Valmora in un universo del Concilio, e gli ambienti medievali che tornano: trasversale nel kernel).
- **Due copie per task** alla base del task (il commit da cui partì), con `node_modules` collegato e un git usa e getta; il grafo del solo
  codice costruito nella copia «con».
- **Lo stesso agente** (un sottoagente di Claude Code su Opus 5.5) e **lo stesso prompt**: il blocco del task come l'agente originale lo
  ricevette in `.pipeline-task.md`, dossier collegati compresi, e l'ambito della prova (solo codice e test, fino a quando i suoi test passano:
  niente documenti, versione, browser, suite intera né typecheck). Il prompt «con» ha in più il paragrafo del § 4.2 e chiede, alla fine, di
  dire dove il grafo ha aiutato. Le due esecuzioni di una coppia sono partite insieme.
- **Le misure** dalle trascrizioni: minuti di lavoro (le pause del limite delle 5 ore tolte, i comandi lunghi tenuti), turni, chiamate per
  tipo, token (in ingresso, scritti e letti dalla cache, in uscita) e l'orientamento, fino alla prima modifica di un sorgente. L'**indice di
  costo** pesa i token come i prezzi (ingresso 1, scrittura in cache 1,25, lettura dalla cache 0,1, uscita 5) ed è tarato sui costi che la CLI
  disse per le tre esecuzioni originali: 3,14 $ per milione.
- **La qualità**: i test che l'originale aggiunse, eseguiti sul rifacimento (adattati nei nomi dove l'API scelta è un'altra), e il diff
  letto accanto a quello dell'originale.
- **Gli imprevisti**: le coppie di T426 e di T433 si sono fermate per il limite delle 5 ore e sono riprese dal punto in cui erano (con la
  cache da rifare, per entrambe); il rifacimento di T600 con il grafo è ripreso dopo una chiusura della sessione; i due agenti di T433 hanno
  usato le stesse copie di riserva in `/tmp` e quello con il grafo ha dovuto ricostruire il suo `kernel.ts` (le due copie finali contengono
  solo il proprio lavoro).
- **Perché costano più degli originali**: i rifacimenti hanno 1,4-2,2 volte il contesto per turno e più turni; i sottoagenti hanno lavorato
  con più sforzo (probabilmente quello di questa sessione, contro `high` degli originali) ed esplorato più largo, trovando anche più difetti.

### 3.2 I numeri

| | T426 senza | T426 con | T600 senza | T600 con | T433 senza | T433 con |
|---|---:|---:|---:|---:|---:|---:|
| minuti di lavoro | 35,5 | 31,5 | 15,5 | 32,5 | 38,8 | 41,2 |
| turni | 156 | 140 | 84 | 103 | 184 | 171 |
| chiamate agli strumenti | 176 | 152 | 90 | 119 | 209 | 194 |
| di cui al grafo (comandi) | — | 6 (9) | — | 14 (17) | — | 18 (22) |
| ricerche (grep) | 74 | 76 | 37 | 53 | 102 | 70 |
| letture di file (migliaia di caratteri) | 73 (420) | 46 (208) | 41 (228) | 28 (132) | 61 (388) | 64 (311) |
| token letti dalla cache | 42,8 M | 30,6 M | 15,7 M | 20,0 M | 60,6 M | 42,9 M |
| token scritti in cache | 814 000 | 630 000 | 273 000 | 296 000 | 1 007 000 | 820 000 |
| token in uscita | 191 000 | 163 000 | 87 000 | 145 000 | 212 000 | 173 000 |
| indice di costo (≈ $) | 6,3 M (19,6) | 4,7 M (14,6) | 2,4 M (7,4) | 3,1 M (9,7) | 8,4 M (26,3) | 6,2 M (19,4) |
| orientamento (minuti · chiamate) | 15,7 · 92 | 17,3 · 94 | 9,5 · 65 | 6,6 · 40 | 18,1 · 96 | 20,5 · 124 |

Con il grafo, rispetto a senza: T426 −11 % di tempo e −25 % di costo; T600 +110 % e +32 %; T433 +6 % e −26 %. Le esecuzioni originali, con
documenti, versione, suite e (T426, T600) browser: T426 18,5 minuti, 81 turni, 11,7 M letti dalla cache, 5,70 $; T600 23,8 minuti, 81,
11,1 M, 5,45 $; T433 17,4 minuti, 77, 11,4 M, 4,63 $. L'orientamento degli originali fu fra 2 e 4 minuti.

Le chiamate al grafo tornano 2 700-3 900 caratteri l'una (una ricerca 1 200-2 300, una lettura 4 500-6 400). Nel rifacimento di T600 con il
grafo, il tempo in più è andato a cercare la causa di una differenza fra le istanze del server e quelle del client (le rune senza `pos`):
lavoro che quello senza il grafo non ha fatto, perché quella differenza non l'ha vista.

### 3.3 La qualità

- **T426**: entrambi i rifacimenti hanno trovato più dell'originale (le case dei lotti non hanno `module` e `nearest` le salta; il server
  misura la portata dal centro, 3 caselle, e rifiuta l'azione; il client sottile perde la rotazione 0) e hanno corretto anche `server.ts` e
  `thin.ts`. Il test dell'originale, senza le due righe su `targetInFront()` (che i rifacimenti hanno lasciato com'era), passa con il grafo
  (14 su 14) e non senza: quel rifacimento tratta da struttura solo un modello senza modulo, e il test usa un modulo che indossa una Grande.
- **T600**: entrambi mandano grana, copertura, rientro e linea, e anche `coverByName`, il punto sottile. Senza il grafo `cut` resta a casa
  (lo scrive come decisione aperta) e il client sbaglia il rientro di un terreno che scava; con il grafo lo aggira mandando `inset: 0`, e trova
  anche ciò che l'originale aveva trovato (le rune generate non arrivano ai client perché non hanno `pos`; lo specchio non aggiorna
  `runeTiles`), ma la seconda la segnala soltanto, dove l'originale la correggeva. Il test dell'originale passa 1 su 3 per entrambi; senza
  il grafo, con `cut` aggiunto a mano, 2 su 3: resta `runeTiles`.
- **T433**: entrambi hanno trovato la causa degli ambienti medievali (`upgradeFromSeed` → `mergeKeyed`) e scelto quasi gli stessi nomi
  dell'originale (`localAbroad`, `LOCAL_WORLD`, `TIMELESS_LAYOUTS` in `themes.ts`). Con il grafo un luogo nuovo resta bozza e un personaggio il
  suo archetipo, come nell'originale: il suo test, coi due nomi cambiati, passa 5 su 5. Senza, i modelli locali pianificano luoghi e fanno
  individui di Valmora nella sessione, senza salvarli: 4 su 5.

Tre su tre a favore del grafo, ma tre confronti soli: lo si legge come un indizio, non come una misura.

### 3.4 Dove il grafo ha aiutato e dove no

Detto dagli agenti con il grafo e visto nelle loro trascrizioni.

- **Ha aiutato a saltare alle righe**: la prima `query` dà i metodi con file e riga in un `kernel.ts` di 10-16 000 righe, e l'agente legge
  solo quelle. Da qui il testo letto in meno (−50 %, −42 %, −20 %).
- **Ha aiutato a vedere chi dipende**: `affected` ha mostrato la seconda `E` nel client sottile (T426), i test che usano `playerFiles`, V-012
  compreso (T600), `SealedChunks` come precedente e la catena `prepareUniverse → upgradeFromSeed → mergeKeyed` (T433). È il contributo più
  probabile alla qualità del § 3.3.
- **Non ha aiutato con le domande a parole**: i sottografi tornano troncati e pieni di nodi fuori tema (pipeline, interfaccia); un nome
  ambiguo (`.develop()`) vuole una seconda chiamata.
- **Non vede**: gli usi di una costante (`TILE_FIELDS`, `TIMELESS_LAYOUTS` risultano senza usi), i campi dei componenti (`runeTiles`), i
  controlli sparsi (`ai.name === 'offline'`), i dati di `lab/`.
- **Non ha tolto le ricerche**: +3 %, +43 %, −31 %. Le cause vere (una runa senza `pos`, una casa senza modulo, la rotazione che manca) le
  hanno trovate i test, la lettura e grep.
- **Allarga l'esplorazione**: `affected` mostra anche sessione, server e interfaccia, e l'agente di T426 li ha letti; è anche il modo in cui
  ha trovato più cose.

## 4. Dove starebbe il grafo e come lo leggerebbero i task

### 4.1 Dove

| | come | costo | quanto è fresco |
|---|---|---|---|
| **A. Uno per worktree** | al lancio la pipeline copia nel worktree il `graphify-out/` del base (con la cache) e lancia `graphify update .` | 4-50 s a task con la cache (78 s a freddo), 17 MB a worktree | quello del lancio; dopo le proprie modifiche, `graphify update .` (19-47 s) |
| **B. Uno del base** | `integra` lo ricostruisce nel base dopo ogni integrazione; i task lo leggono con `--graph <percorso>` | 47 s a integrazione, nessuno a task | invecchia con le integrazioni fatte durante il task, e non vede le modifiche del task (il 7 % dei nodi in un giorno e mezzo) |
| **C. A richiesta** | nessun grafo preparato: l'agente lo costruisce se gli serve | 78 s quando serve | quello del momento |

Con A il grafo dice sempre il codice del worktree, e un task che cambia un file lo può aggiornare; con B un task legge un grafo condiviso
mentre `integra` lo riscrive (serve una scrittura atomica), e non vede ciò che lui stesso ha scritto; C costa solo a chi lo usa, ma un agente
che non sa che c'è non lo usa.

### 4.2 Come lo leggono i task, senza un hook

graphify si aggancia agli agenti con regole in `CLAUDE.md` o `AGENTS.md` e con un hook prima di ogni `Grep`, `Glob`, `Read` e `Bash`
(`graphify claude install`, `graphify gemini install`): toccherebbe i file e le impostazioni condivisi da tutti i task e da tutti i provider.
Nella prova è bastato **un paragrafo nel prompt del task** ([`prompt-grafo.md`](../pipeline/prove/T583/prompt-grafo.md)): dove sta il grafo, il comando con
il suo percorso assoluto, i cinque sottocomandi e le regole che graphify scrive per gli agenti («prima della prima ricerca, `graphify
query`; leggi i file solo per le righe che il grafo ha già trovato»). La pipeline lo scriverebbe in `.pipeline-task.md` solo per i task che lo
vogliono, come fa con i dossier; funziona per ogni provider (Claude, Gemini, agy), perché sono comandi da terminale; il programma resta in un
ambiente fuori dal progetto, col suo percorso in `config.json` della pipeline. Niente skill, MCP né hook, come vuole ADR-0045.

## 5. Che cosa se ne ricava

- **Sul codice graphify funziona**: offline, senza token, in un minuto e mezzo a freddo e in secondi con la cache, con un `.graphifyignore`
  che tenga fuori documenti, laboratorio e dati. Cambia il modo in cui un agente si muove: meno letture, salti alle righe giuste, i dipendenti
  a portata di mano.
- **Non rende i task più rapidi**, e il risparmio di token (−18 % in tutto) non è costante: in un caso su tre è un costo in più. Ciò che pesa
  nei task della pipeline non è trovare il codice (l'orientamento degli originali fu di 2-4 minuti su 17-24), ma il contesto che cresce a
  ogni turno con le letture, i test e le prove; il grafo ne toglie una parte, le letture, e non il resto.
- **Il segnale più interessante è la qualità**: tre rifacimenti su tre più vicini all'originale con il grafo, probabilmente perché `affected`
  mostra chi dipende da ciò che si cambia. Con una sola esecuzione per caso può essere il caso; per saperlo servono decine di task, non tre
  coppie.
- **Le decisioni sono dell'autore** ([D/T583](../../pipeline/domande/T583.md)): se e come metterlo nel flusso, e dove tenere il grafo (§ 4.1).
  Una misura che costa poco è quella che la pipeline può fare da sé: dare il grafo, a caso, a metà dei task di codice per qualche settimana
  e confrontare nei consumi il costo per punto di stima.

## 6. La decisione: la prova nel flusso (T642)

L'autore (1/12) ha scelto B e A: per tre settimane, fino al **22/12/2026**, la pipeline dà il grafo a metà dei task di codice, sorteggiati in
modo riproducibile dal loro numero, uno per worktree, con il paragrafo del § 4.2 in `.pipeline-task.md`; `consumi.jsonl` dice chi l'aveva e
`node tools/pipeline/pipeline.mjs grafo` confronta i due gruppi ([ADR-0325](../../adr/0325-il-grafo-del-codice-a-meta-dei-task.md), `docs/pipeline/README.md`).
Il `.graphifyignore` del § 2.1 sta in `tools/pipeline/graphifyignore`. Misurato al lancio: il grafo di una copia del 30/11 copiato in un
worktree del 1/12 e aggiornato (60 file su 810 da rileggere) in 88 s, poi 46 s col grafo di un worktree di poco prima, 9 s senza cambi.
