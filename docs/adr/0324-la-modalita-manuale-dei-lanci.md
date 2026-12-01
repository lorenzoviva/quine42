# ADR-0324 — La modalità manuale dei lanci: ogni lancio è una decisione dell'orchestratore

Data: 2026-12-01 · Stato: accettato (task T641 del backlog) · Estende: ADR-0078 (l'orchestratore), ADR-0079 (il suo ambiente), ADR-0119 (la
finestra delle 5 ore e nessun ripiego), ADR-0087 (tetti e slot) · Riferimenti: ADR-0088 (i turni e lo spazio fra i lanci), ADR-0090 (lo
spegnimento), ADR-0285 (il generatore fuori dai posti)

## Contesto

`esegui` sceglie da solo il task da lanciare, con regole deterministiche: priorità, dipendenze, approvazione, slot, tetti, `windowAdmits`,
lo spazio fra i lanci. L'orchestratore può solo prevedere cosa partirà; a volte un task priorizzato slitta per una regola che non aveva
considerato, e l'evento arriva dopo, quando interrompere costa troppo. L'autore (1/12): invece di vincolare di più la logica automatica,
una **modalità manuale** in cui la pipeline chiede all'orchestratore prima di ogni lancio; normalmente resta automatica.

## Decisione

1. **Due modalità dei lanci**, `automatica` (com'era) e `manuale`, su disco in `.pipeline/modalita.json` (`modeOf`): sopravvive a un riavvio, e
   la dicono `stato`, `PIANO.md`, la barra della pagina web e la pagina di avvio di ogni epoca (`avvio.md`). Senza il file è automatica.
2. **`modalita manuale|automatica [--dopo Txx | --alle <ora o data>]`** (`setMode`): subito, alla fine di un task (la sua esecuzione finisce,
   con qualunque esito, o il suo blocco si chiude; un task già finito cambia subito) o a un'ora («14:30» è la prossima volta che sono le
   14:30). Un cambio programmato sostituisce quello di prima, uno immediato lo toglie; `esegui` lo fa scattare al controllo (`applyDueMode`).
   Lo cambia l'orchestratore quando l'autore lo chiede.
3. **In manuale `esegui` non lancia task nuovi.** Quando un provider ha un posto libero (sotto i suoi slot, la sua CLI e il massimo della
   pipeline, non fermo né sotto `sogliaUnSolo`) e un task pronto per lui, manda all'orchestratore **una domanda** («decidi il lancio», che
   lo sveglia): i pronti per provider, quelli che partirebbero in automatico segnati ★ (`automaticPicks`, le stesse regole di `esegui`), e
   per ognuno cosa rischia della finestra delle 5 ore (stima × `moltiplicatoreStima` × `ratioSessioneSettimana`) e della settimana, con
   l'avanzo e l'ora del reset (`launchQuestion`). **Una sola** finché non risponde, non una al minuto; dopo una risposta torna solo a un
   cambiamento (i posti liberi o i pronti di un provider con posto: un task finito, un task nuovo pronto) o quando passa un reset
   (`shouldAsk`). Le esecuzioni che **riprendono** (dopo un limite, uno spegnimento, `riprendi`) restano automatiche: il loro lancio è già
   stato deciso.
4. **`lancia Txx [--rischio]`** (`requestLaunch`, in entrambe le modalità) controlla il task subito, con le esecuzioni e il budget su disco,
   e lo affida alla pipeline accesa, che lo lancia entro un secondo dopo averlo ricontrollato (`launchCheck`). **Invalicabili**, anche col
   rischio: il task pronto (dipendenze fatte, approvato, provider e stima), nessun ripiego (solo sul suo provider, col browser se serve), non
   già in corso, i tetti di `limiti` (per modello e per CLI) e il massimo della pipeline, il provider non sospeso, il browser libero.
   **`--rischio` scavalca solo la finestra e la settimana**: il costo oltre la finestra delle 5 ore, la stima oltre la settimana meno la
   riserva, gli slot pieni sotto il tetto, `sogliaUnSolo`, il provider fermo al suo limite. Senza `--rischio` un task che sfora è rifiutato
   coi motivi; col rischio il diario scrive «rischio preso: …» nella riga del lancio (`launchNote`). Un lancio che al momento di partire non
   regge più è rifiutato nel diario («rifiutato al lancio», che sveglia l'orchestratore). Lo spazio fra i lanci (`intervalloLanciMinuti`) non
   vale per `lancia`: l'orchestratore ha scelto adesso.
5. **`aspetta`** (`waitLaunch`): nessun lancio per ora; la domanda torna al prossimo cambiamento.
6. **Il generatore resta fuori** (ADR-0285): la modalità riguarda solo i task.

## Conseguenze

- In automatica nulla cambia: le regole di `esegui` sono quelle di prima, e `launchCheck` le scompone senza cambiarle (un test lo confronta
  con `fitsOn` caso per caso).
- In manuale ogni posto libero costa un turno all'orchestratore: è la modalità per i momenti in cui l'ordine dei lanci conta più dei crediti
  del suo provider; poi si torna in automatica, anche da sé (`--dopo`, `--alle`).
- Un `lancia` dato a pipeline spenta resta su disco e parte al prossimo avvio di `esegui`, se regge ancora.
- `PIPELINE_BACKLOG` (con `PIPELINE_STATE` e `PIPELINE_CONFIG`) dà a `esegui` un backlog suo: i test provano la pipeline vera senza toccare
  quello del progetto.
