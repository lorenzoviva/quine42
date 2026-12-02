# I modelli a pesi aperti sui compiti del Concilio (T369)

> Lo studio del banco della qualità (riga 10 del § 6 e § 2.5 di [`open-beta.md`](open-beta.md)) e la decisione che ne nasce,
> [ADR-0335](../adr/0335-l-endpoint-compatibile-dei-modelli-aperti.md). Il banco è in [`lab/banco/aperti/`](../../lab/banco/aperti/README.md),
> le tabelle intere in [`riepilogo.md`](../../lab/banco/aperti/riepilogo.md). Misurato il 2/12/2026.

## In breve

- **I compiti di una partita che girano** (le persone che parlano, i dialoghi, le schede dell'Attore, «Esamina», la fabbricazione libera, la
  Fucina che definisce, il codice e la revisione, il Referente e gli agenti nella corona) **un modello aperto da una GPU li regge**: i quattro
  modelli del banco che stanno su una scheda (Gemma 4 31B, Mistral Small 4, Qwen 3.8 27B, gpt-oss-120b) hanno risposto a ogni caso come il gioco
  lo prende. Sono anche i compiti più frequenti: è lì che un endpoint di chi ospita risparmia. Sono l'elenco predefinito
  (`OPEN_WEIGHT_TASKS`).
- **La Genesi, i piani dei luoghi, i pacchetti di oggetti e la fisica della Fucina no, non tutti**: le risposte lunghe (10-40 mila caratteri)
  sono dove i modelli aperti si rompono (una frase ripetuta all'infinito, spazi e tabulazioni fino al tetto dei token, il ragionamento che
  consuma tutto il tetto e lascia la risposta vuota).
- **Lo Scultore** è il discrimine. **gpt-oss-120b tiene come Flash-Lite** (7 concetti su 9, gli stessi: cadono la barca e la rocca, che nel gioco
  vanno a modelli più forti); Gemma 4 su 9, Mistral 3 su 9. Non è nell'elenco predefinito: chi ospita con gpt-oss-120b lo aggiunge (§ 4).
- **I modelli che ragionano a lungo** (Qwen 3.8 27B, GLM-5.3, DeepSeek V4.1 Flash) rispondono bene ai compiti JSON ma in 30-60 secondi di
  mediana e con 5-10 mila token di ragionamento a risposta: per una persona che parla è troppo. Su un server proprio va spento il ragionamento.
- **Costo del banco**: 2,58 $ per 372 richieste del giro buono (0,03 $ la prova del percorso). Qwen e GLM, coi loro ragionamenti, ne hanno
  spesi i due terzi; gpt-oss-120b ha fatto tutto il suo giro per 0,04 $, un terzo di Flash-Lite. La chiave dell'autore si è fermata al suo
  limite di 5 $: lo Scultore di Qwen e di GLM e sei concetti di DeepSeek non sono misurati.

## 1. Che cosa si è misurato

**La strada.** Ogni chiamata passa per la strada del gioco: `OpenRouterAiModels` (l'adattatore, che nomina il compito), `OpenRouterGate.direct()`
(il varco, che rifà il corpo e sceglie la via), `CompatibleEndpoint` (l'endpoint compatibile di ADR-0335) puntato a `https://openrouter.ai/api/v1`
con l'id del modello aperto. OpenRouter parla il formato di OpenAI come vLLM e Ollama; il banco aggiunge solo, nel suo `fetch`,
`provider.require_parameters` (lo schema JSON tenuto dalla decodifica, ciò che vLLM e Ollama fanno da sé) e `data_collection: deny`. Le
quantizzazioni dei fornitori di OpenRouter non sono per forza quelle che chi ospita userà.

**I casi con uno schema.** Una partita offline (`lab/banco/aperti/cattura.ts`: la Genesi «un regno di pastori sulle colline», sei luoghi
attorno alla partenza, una pastora che parla col Narratore e con l'Attore, la sua scheda, due dialoghi, «Esamina», il Referente due volte, il
Cartografo nella corona, una fabbricazione libera) dà 46 chiamate vere del Concilio, coi loro sistemi (4-5 mila token) e schemi. Le prime due di
ogni compito (37 casi) vanno a ogni modello, e la risposta si giudica come il gioco la legge: `parseJson`, lo schema (tipi, obbligatori, elenchi),
`metaBreak` (la quarta parete, solo sui testi del mondo: non nella corona né nel codice), la lingua del mondo (i testi lunghi in italiano e non
in inglese), e per `forge.code` l'API di Lua (`apiErrors`). **Non** si rifanno i controlli di significato che ogni agente fa dopo: un piano di
luogo che il validatore scarta, un programma di layout o di strati che non gira, il Lua caricato di prova. Per questo la Genesi e i piani restano
fuori dall'elenco anche dove il JSON è buono.

**Lo Scultore.** Non si rigioca: i nove concetti del banco delle specialità (T473: il castagno del Paesaggista, il baule e l'azione sulla credenza
del Mobiliere, il cappello del Sarto, la mugnaia e il gatto del Figurinista, la casetta del Capomastro, la barca del Carrozziere, la rocca
dell'Architetto) passano per il `sculpt` (o `sculptAction`) del gioco, con le sue correzioni e tutti i suoi controlli; ogni chiamata di programma
va al modello aperto. Un programma per concetto, senza revisione né giudizio dell'Artista (le foto non vanno a chi non le vede). Un caso per
concetto: è poco, e lo si dice.

**I modelli.** Quattro che una GPU sola regge (Gemma 4 31B denso, Mistral Small 4, Qwen 3.8 27B denso, gpt-oss-120b MoE su un'H100 da 80 GB),
due grandi che chiedono più schede (DeepSeek V4.1 Flash, GLM-5.3), e **Flash-Lite** (`gemini-3.1-flash-lite`, il modello di testo del seme)
come riferimento, per la stessa strada.

## 2. I numeri

### 2.1 I compiti con uno schema (retti su chiesti)

| | Qwen 3.8 27B | Gemma 4 31B | Mistral Small 4 | gpt-oss-120b | DeepSeek V4.1 Flash | GLM-5.3 | Flash-Lite |
|---|---|---|---|---|---|---|---|
| tutti i casi | 33/37 | 33/37 | 34/37 | 36/37 | 34/37 | 32/37 | 37/37 |
| i 12 compiti dell'elenco (17 casi) | 17/17 | 17/17 | 17/17 | 17/17 | 17/17 | 16/17 | 17/17 |
| Genesi (12 casi) | 9/12 | 11/12 | 12/12 | 11/12 | 10/12 | 9/12 | 12/12 |
| piani dei luoghi (2) | 2/2 | 0/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 |
| pacchetti, fisica e concetti della Fucina (6) | 5/6 | 5/6 | 3/6 | 6/6 | 5/6 | 5/6 | 6/6 |

Perché no, caso per caso (in [`riepilogo.md`](../../lab/banco/aperti/riepilogo.md)):

- **Il testo che non finisce**: Gemma ripete una frase fino al tetto (un piano di luogo di 43 mila caratteri: «l'aria è dolce e profuma di
  terra bagnata» per centinaia di volte), GLM riempie di tabulazioni lo stile della Genesi (363 mila caratteri). È il difetto noto della
  decodifica guidata dei modelli aperti: lo schema tiene la forma, non impedisce di non chiuderla.
- **Il ragionamento che mangia il tetto**: Qwen e DeepSeek, su risposte lunghe (il terreno, gli strati, il pacchetto di oggetti, i layout),
  arrivano ai 16 000 token dell'endpoint (`COMPATIBLE_MAX_TOKENS`) ragionando e restituiscono un testo vuoto o troncato.
- **Il filtro della quarta parete**: «renderla» (Mistral, un concetto della Fucina), «Rendere» (gpt-oss, il cast), «simulato» (GLM, una revisione).
  Le prime due sono parole italiane che `metaBreak` legge come il «render» del gioco: il gioco le rifiuterebbe uguale, e il Concilio
  chiederebbe di nuovo. Flash-Lite non le ha usate.
- **La lingua**: Mistral scrive in inglese le note della revisione fisica; GLM il cast della Genesi.
- **Lo schema**: Mistral dimentica `look` al trentatreesimo oggetto di un pacchetto.

### 2.2 Lo Scultore (concetti tenuti, chiamate)

| concetto | specialità | Gemma 4 31B | Mistral Small 4 | gpt-oss-120b | DeepSeek V4.1 Flash | Flash-Lite |
|---|---|---|---|---|---|---|
| castagno | Paesaggista | sì (1) | no (3) | sì (1) | no (1, troncato) | sì (1) |
| baule | Mobiliere | no (3) | sì (1) | sì (2) | no (1, troncato) | sì (1) |
| credenza, «Apri le ante» | azioni | sì (1) | sì (1) | sì (1) | sì (1) | sì (1) |
| cappello | Sarto | no (3) | no (3) | sì (1) | — | sì (2) |
| mugnaia | Figurinista | sì (2) | sì (1) | sì (1) | — | sì (2) |
| gatto | Figurinista | sì (1) | no (3) | sì (1) | — | sì (1) |
| casetta | Capomastro | no (3) | no (3) | sì (3) | — | sì (1) |
| barca | Carrozziere | no (3) | no (3) | no (3) | — | no (3) |
| rocca | Architetto | no (3) | no (4) | no (3) | — | no (4) |
| **tenuti** | | **4/9** | **3/9** | **7/9** | **1/3** | **7/9** |

Qwen 3.8 27B e GLM-5.3: non misurati (il limite della chiave); le loro due chiamate arrivate sono finite al tetto dei token ragionando.
I programmi scartati dicono perché (`lab/out/aperti/giro1/<modello>/<concetto>.registro.txt`): una forma che riempie la scatola («manca
steps?»), nodi dove non vanno (`<box>` dentro `<prl>`), un oggetto che non tocca terra; la barca di ognuno senza imbarco né timone.

### 2.3 Tempo e costo (OpenRouter, 2/12)

| modello | $ del giro | token in/out a chiamata (JSON) | secondi, mediana (JSON) | p90 | secondi, mediana (Scultore) |
|---|---|---|---|---|---|
| Flash-Lite | 0,12 | 4 849 / 516 | 1,8 | 4,7 | 2,4 |
| gpt-oss-120b | 0,04 | 4 531 / 1 405 | 5,4 | 13,9 | 9,7 |
| Gemma 4 31B | 0,07 | 4 364 / 2 252 | 2,6 | 34,3 | 4,7 |
| Mistral Small 4 | 0,08 | 4 404 / 939 | 3,3 | 14,2 | 7,5 |
| DeepSeek V4.1 Flash | 0,25 | 4 644 / 5 346 | 15 | 94 | 87 |
| Qwen 3.8 27B | 0,93 | 4 586 / 9 679 | 33 | 130 | 125 |
| GLM-5.3 | 1,09 | 4 467 / 8 532 | 59 | 109 | 101 |

Su una GPU propria il costo è la GPU accesa (una 4090 su Vast.ai tra 0,20 e 0,52 $ l'ora, § 2.5 dello studio della open beta), non i token; il
tempo dipende da quante richieste arrivano insieme. Il p90 di Gemma è il testo che non finisce.

## 3. La decisione

1. **L'elenco predefinito** (`OPEN_WEIGHT_TASKS`): `npc.reply`, `npc.dialogue`, `npc.sheet`, `text.examine`, `craft.free`, `content.define`,
   `content.recipes`, `content.review`, `forge.code`, `forge.review`, `referente.coordinate`, `agent.chat`. La regola: un compito di una partita
   accesa (non la Genesi), misurato dal banco, che i quattro modelli da una GPU hanno tenuto in ogni caso. Il Lua di `forge.code` è controllato
   solo nell'API: il gioco lo carica di prova e l'Ingegnere lo ripara come sempre (regola 2).
2. **Fuori dall'elenco**: la Genesi (una volta per universo, coi programmi che il banco non fa girare), i piani dei luoghi (`chunk.plan`: Gemma
   li rompe), i pacchetti di oggetti (`content.items`: tre modelli su sei), la fisica della Fucina e dei pacchetti, i concetti della Fucina (il
   filtro di parole), lo Scultore e l'Artista. E ogni compito che il banco non ha misurato (le trame, i giudizi delle azioni, le rune, la morte, le
   sessioni del Concilio, gli individui): restano dove sono finché un banco non li prova.
3. **Il tetto dei token** dell'endpoint resta 16 000 (`COMPATIBLE_MAX_TOKENS`): basta a ogni risposta dei compiti dell'elenco (al più 2 500 token
   di uscita col ragionamento di Qwen) e ferma il testo che non finisce prima che tenga la GPU per minuti.

## 4. Che cosa consigliare a chi ospita

- **Il modello**: gpt-oss-120b se c'è una scheda da 80 GB (o due da 48): il solo del banco che tiene anche lo Scultore come Flash-Lite, il più
  economico, rapido. Con una scheda da 24-48 GB: Mistral Small 4 o Gemma 4 31B per l'elenco predefinito, non per lo Scultore.
- **Lo Scultore con gpt-oss-120b**: `QUINE_MODELLI_COMPITI` con l'elenco predefinito più `model.sculpt:landscaper,model.sculpt:joiner,
  model.sculpt:tailor,model.sculpt:figurist,model.sculpt:mason,model.action` (i mestieri tenuti nel banco; il Carrozziere e l'Architetto no).
  Un caso per concetto: chi lo accende guardi le mancanze (`npm run mancanze`) dopo la prima sera.
- **Il ragionamento spento** per Qwen e gli altri modelli che pensano (in vLLM `--reasoning-parser` e i parametri del modello, in Ollama il
  modello senza «thinking»): con il ragionamento acceso una persona che parla aspetta mezzo minuto.
- **`tutti`** solo per chi non ha altre chiavi e accetta un mondo più povero: la Genesi e i piani su un modello da una GPU vengono, ma si
  rompono più spesso (§ 2.1) e il Concilio fa senza.

## 5. Che cosa non è provato

- Un vLLM o un Ollama veri: il banco passa per OpenRouter, che serve gli stessi pesi con le quantizzazioni dei suoi fornitori, e per la sua
  decodifica guidata.
- Lo Scultore di Qwen 3.8 27B, di GLM-5.3 e sei concetti di DeepSeek (la chiave dell'autore è arrivata al suo limite di 5 $), e più di un caso
  per concetto.
- I controlli di significato dopo il JSON (i piani, i layout, il Lua caricato), i compiti che la partita offline non chiama, le foto
  dell'Artista.
- Una partita vera con l'endpoint acceso: i test (`tests/modelli-compatibili.test.ts`) fanno la Genesi intera attraverso un endpoint finto che
  risponde come i modelli locali, e il mondo è quello di prima.

Per rifarlo: `npx vite-node lab/scripts/aperti-banco.ts -- --esegui --modelli <id,…> --run giro2 --tetto <$>` (il tetto è sul registro intero,
2,61 $ già spesi), poi `--rapporto --run giro2`.
