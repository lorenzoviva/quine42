# ADR-0408 — La configurazione viva, lo sforzo dell'orchestratore e il riavvio della pipeline

Data: 2026-12-23 · Stato: accettato · Riferimenti: ADR-0079 (l'ambiente dell'orchestratore), ADR-0090 (spegnere la pipeline), ADR-0119 (i piani e la configurazione dalla pagina), ADR-0146 e ADR-0187 (lo sforzo), ADR-0285 (il generatore fuori dai posti), ADR-0324 (la modalità manuale), ADR-0407 (Opus 5.6)

## Contesto

`config.json` si leggeva all'avvio: un modello nuovo, un argomento o un tetto valevano solo dopo un riavvio (ADR-0407 lo ha appena mostrato),
tranne le poche voci che la pagina web cambia. L'orchestratore girava senza `--effort`, quindi allo sforzo predefinito del modello
(`medium` su Opus 5.6). E per prendere un cambio al codice della pipeline bisognava dare `ferma --dopo`, aspettare e riaccendere a mano.
L'autore (23/12) chiede lo sforzo dell'orchestratore con un selettore sul sito, e un comando che riavvii «dopo», quando i task che lo
richiedono sono integrati.

## Decisione

**La configurazione è viva.** `refreshConfig` rilegge **tutto** `config.json` a ogni controllo di `esegui` (che si sveglia subito se il file cambia) e a
ogni turno dell'orchestratore, dentro lo stesso oggetto `CONFIG` (il generatore e la pagina tengono quello). Prima di prenderlo lo controlla
(`configError`): deve essere JSON e avere ciò su cui un controllo o un lancio inciamperebbe (numeri, `cmd`, `args`, `resume`, `limiti`,
sforzi). Se non regge resta la configurazione di prima, con **una** riga nel diario per ogni testo sbagliato; un cambio preso dice in una riga che
cosa è cambiato. Nessuna delle due sveglia l'orchestratore. La pagina non riscrive un file che non si legge.
Un task ripreso tiene il modello con cui è partito (`run.modello`) e il suo sforzo; quello di adesso lo prende un lancio nuovo, o da capo.

**Lo sforzo dell'orchestratore** è `orchestra.sforzo` (`low|medium|high|xhigh|max`, `high` se manca): `--effort` sulla CLI di Claude, il suffisso
del modello fra i suoi `livelli` su `agy`, niente dove non c'è un livello (l'Orchestrator di Antigravity). È la stessa funzione dei task
(`withEffort`). Si cambia dal selettore della pagina, con `/sforzo <livello>` in chat o con `pipeline.mjs sforzo <livello>`; vale dal turno dopo.

**`riavvia --dopo [Txx]`** (anche `/riavvia dopo [Txx]` e il pulsante della pagina; `--annulla` lo ritira) scrive `.pipeline/riavvio.json`:

- `esegui` lo tratta come `ferma --dopo`: niente lanci nuovi, aspetta i task in corso e, se c'è, che `Txx` sia **integrato**. Lascia però partire
  `Txx` e i task non finiti da cui dipende: altrimenti, chiesto prima che `Txx` parta, aspetterebbe per sempre. Il generatore continua: è un processo
  staccato e il processo nuovo lo ritrova.
- Il processo aspetta la fine del turno dell'orchestratore (15 minuti, poi lo ferma: eventi e messaggi restano su disco), **chiude la porta**, lancia
  staccato il processo nuovo con lo stesso agente (quello scelto con `/agente`, se orchestra ancora lui) e la stessa porta, ed esce **solo quando quello tiene la
  pipeline** (`processo.json`) **e risponde sulla porta**. Se muore o non risponde entro un minuto lo si chiude coi suoi figli, e il processo di prima
  riapre la pagina e riprende col codice che ha: un codice rotto non lascia l'autore senza pipeline. Il diario dice `errore nel riavvio`, e sveglia.
- Il processo nuovo apre un'epoca il cui `avvio.md` dice il riavvio (la sezione dello spegnimento, ADR-0090, col suo titolo).
- Un `ferma` vince su un riavvio in sospeso e lo annulla. Se il processo cade mentre aspetta `Txx`, la richiesta resta al prossimo avvio.
- Lo sa fare solo `orchestra` (`processo.json` dice `comando`): `esegui` da solo, o un processo di prima di questo ADR, rifiuta e dice come fare.

**`- Riavvio: sì`** nel blocco di un task dice che tocca il codice della pipeline: `integra` lo ricorda nel suo esito, con il comando.

## Alternative scartate

- Riavviare da sé a ogni cambio degli script: l'integrazione di due task di fila farebbe due riavvii, e un lancio in mezzo aspetterebbe.
- Il processo di prima come guardiano del terminale (il figlio con la stessa console): dopo ogni riavvio resterebbe un processo in più, e
  chiudere il terminale chiuderebbe tutto.

## Conseguenze

- **Vale senza riavvio**: tutto `config.json` (modelli, `args`, sforzi, `livelli`, `limiti`, piani, soglie, ordine e finestre dell'orchestratore, turni,
  prompt, rete, generatore e `generazione`). **Vuole il riavvio**: il codice (`pipeline.mjs`, `orchestra.mjs`, `web.mjs`, `rete.mjs`, `generatore.mjs`, `grafo.mjs`, …). `orchestra.porta` vuole
  uno spegnimento e un avvio: il riavvio tiene la porta che ha.
- Dopo un riavvio la pipeline è **staccata dal terminale**: la chat continua sulla pagina web, si spegne con `ferma`, e ciò che stampava va in
  `.pipeline/orchestra/processo.log`. Per riaverla in un terminale: `ferma --dopo`, poi `orchestra`.
- L'orchestratore passa da `medium` (il predefinito di Opus 5.6) a `high`: un turno costa di più, non misurato.
- Il processo acceso oggi non conosce ancora `riavvia`: per prendere questo codice serve un'ultima volta `ferma --dopo` e un avvio a mano.
