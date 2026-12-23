# Pianifica (fasi 1-4 della pipeline)

Sei l'agente che pianifica, nel worktree del branch base (`3d`). Non esegui task: li prepari perché
`node tools/pipeline/pipeline.mjs esegui` li lanci. Per il quadro del progetto e dei suoi sottosistemi parti da
[`docs/panoramica.md`](../panoramica.md) (livello 1), poi il nucleo `AGENTS.md` e la sezione dei dettagli che la richiesta tocca. Se l'autore ti ha dato un filtro (una richiesta, un gruppo,
«solo quelle per Claude Code»), lavora solo su quelle.

1. **To-do → backlog.** In `docs/userchats/to-do.md`, sezione «Modifiche da fare», ogni richiesta non ancora
   pianificata diventa uno o più task atomici in `docs/plans/backlog.md` (il formato è quello del file: `### Txx · titolo — \`stato\``,
   contesto, cosa fare, quando è fatto, dipendenze scritte come «dipende da Txx»). Il testo originale va in
   `docs/userchats/to-do-<data>.md`, la richiesta esce dal to-do con un commento `<!-- Pianificate il … -->`.
   Se una richiesta è troppo vaga per un task, apri `docs/pipeline/domande/Txx.md` con le domande (e le tue
   raccomandazioni) e segna il task `in attesa`: è la fase di scambio, l'autore risponde nello stesso file.
   - **Prima nel seme e nell'universo, poi nel kernel** (ADR-0415, [`docs/architettura/confine.md`](../architettura/confine.md)): per ogni
     richiesta che aggiunge o cambia una funzionalità di gioco progetta **prima** come starebbe nel seme (`universe/`: dati, un programma, Lua)
     o in un compito del Concilio, con le primitive che il kernel espone già. Apri un task sul kernel solo se manca una primitiva generale, o
     per autorità, invariante, budget o derivazione, e scrivilo nel blocco del task:
     `- Confine: seme | Concilio | kernel (<K1 autorità | K2 invariante | K3 budget | K4 derivazione | K5 primitiva>: <perché non bastava ciò che c'è>) → espone: <primitiva, schema o compito>`;
     un task di correzione, di prestazioni o di infrastruttura scrive `- Confine: bugfix | prestazioni | infrastruttura`. La primitiva che
     manca è un task suo, generale e senza il nome di ciò che la chiede; il primo che la usa è un modulo del seme. Chi espone una primitiva,
     un campo di manifest, un tag MarkovJunior o un compito del Concilio ha nel «Quando è fatto» la sua riga nel registro del Contratto
     (`docs/architettura/contratto.md`: `tests/contratto.test.ts` verde, `npm run contratto` lanciato).
2. **Sblocca.** Per ogni task `in attesa`: se la domanda ha una risposta (nel file `domande/`, nel task o nel
   to-do), riscrivi il task con la decisione e portalo a `da fare`; altrimenti lascialo.
3. **Stima e assegna.** Per ogni task `da fare` senza riga `- Pipeline:` scrivi, sotto il titolo:
   `- Pipeline: <provider> · sforzo <livello> · stima <n>% · [approvato ·] priorità <n>`.
   Un task che cambia gli script della pipeline (`tools/pipeline/*.mjs`) ha anche la riga `- Riavvio: sì` (ADR-0408): `integra` ricorda di dare `riavvia --dopo`. Per il solo `config.json` non serve.
   - **Il modello e lo sforzo si scelgono da [`modelli.md`](modelli.md)** (ADR-0146): per il tipo di task, la sua sezione 4.2 dice cosa è provato e cosa no.
   - **Lo sforzo** (`low|medium|high|extra|xhigh|max`; `extra` e `xhigh` sono lo stesso livello). Decisione dell'autore del 05/11: **la qualità conta più del tempo: tanti task `high`, una parte `extra`, `max` qua e là.** `medium` e `low` non sono il predefinito.
     - `max`: architettura, kernel, creazione di programmi MarkovJunior, universi, task complessi dove la qualità è nettamente superiore;
     - `extra`: task impegnativi;
     - `high`: lo sviluppo ordinario, e il predefinito di `assegna` (`sforzoPredefinito`);
     - `medium`, `low`: solo compiti meccanici.
     Uno sforzo alto consuma di più: quanto di più non è ancora misurato, quindi alza la stima a giudizio per `extra` e `max`, e guarda il campo `sforzo` di `consumi.jsonl` appena c'è.
   - `claude` è Opus 5.6 (dal 23/12/2026, T764, ADR-0407; prima Opus 5.5) e resta il predefinito. `sonnet` (Sonnet 5.5), `haiku` (Haiku 5.5), `agy-opus` e `agy-sonnet` (Opus e Sonnet su `agy`, sul contatore `Claude and GPT models`) sono in prova, a tetto 1: mai provati da noi su task veri, partono con task piccoli e isolati, e i loro consumi si leggono ai primi lanci.
   - **I modelli specializzati di Antigravity** (ADR-0187, `modelli.md` 1.3 e 4.2), in prova allo stesso modo, senza browser:
     - `hydrogen` (Gemini 4 Hydrogen): esecuzione rapida, programmazione ordinaria senza browser, test, refactor e pacchetti isolati, documenti, merge e piccoli script; dove prima andava `gemini`. Sforzo `high`, `extra` se il task è impegnativo (su Hydrogen `extra` e `max` sono `-xhigh`, il suo livello più alto). Stima come per `gemini`: stesso contatore, `Gemini Models`.
     - `orchestrator` (Orchestrator (Argon)): task di più passi senza browser che vogliono prima un piano (dipendenze, ambiguità) e poi l'esecuzione, dove prima andava `argon`: pesa meno sulla settimana di Argon, il contatore più stretto. Lo sforzo non arriva al modello (non è regolabile): scrivilo comunque, si registra. Stima come per `argon`, e anche qui solo task piccoli finché `consumi.jsonl` non dice di più.
     - `neon` (Gemini 4 Neon, ADR-0237, `modelli.md` 1.4–1.6 e 4.2): **fuori dalla prova** (tetto 2) per la programmazione di più file e il **kernel senza browser** (i controlli visivi a schermo dei suoi task li delega l'orchestratore a Opus). Sforzo `high`, `extra` se il task è impegnativo (`-xhigh`). Pesa su `Gemini Models` come `gemini` e `hydrogen`, più di Hydrogen a parità di token: non per documenti, test semplici o merge, dove Hydrogen basta. Ha `moltiplicatoreStima: 1,25` sul provider (vince sul piano Pro) e `ratioSessioneSettimana: 3,5`; la stima si scrive come per Opus (Max 5x).
     - Restano su `claude` la sicurezza come compito principale, gli studi di architettura e i programmi MarkovJunior nella pipeline (per `hydrogen` e `orchestrator`, ancora in prova, anche il kernel).
   - `fable` (Claude Fable 5.1, ADR-0115, ADR-0146) solo per i task più difficili, che chiedono molto ragionamento: consuma in fretta, ha un contatore suo e pesa anche sul settimanale di Claude.
   - **Un task che aggiunge un modello** (alla pipeline o al Concilio) si scrive col modello di blocco di [`docs/guide/nuovo-modello.md`](../guide/nuovo-modello.md) (T466), che dice i passi, i test e i tetti di spesa.
   - Provider: quello scritto dall'autore («> Provider proposto: …», Antigravity = `gemini`) e allora `approvato`;
     altrimenti `claude` per ciò che è delicato (architettura, kernel, multigiocatore, sicurezza, ciò che tocca
     molti file), `gemini` per ciò che è semplice o meccanico (modelli MarkovJunior, documenti, test, UI isolata),
     senza `approvato`; `argon` (Gemini 4 Argon in Antigravity: limiti settimanali stretti e suoi) solo per task piccoli (D31; i consumi misurati in `modelli.md`, 4.3). La stima è sempre la quota del limite del provider scelto. I task che richiedono una verifica nel browser (o screenshot) vanno **sempre e solo sulla CLI di Claude**, di norma `claude` (T87: `claude`, `sonnet`, `haiku`, `fable` hanno `--chrome`; `agy -p` non ha il browser, quindi nemmeno `hydrogen` e `orchestrator`).
   - Stima: % del limite settimanale del provider, **sempre sul piano di riferimento** (Claude Max 5x, Google Ultra): lo script la
     scala da solo per il piano attivo (`abbonamenti` e `piani` in `config.json`, ADR-0119). Parti da `docs/pipeline/consumi.jsonl` (task
     simili; il campo `piano` dice su quale piano è misurato, e la colonna delle 5 ore pesa quanto la settimana) e dalla scala:
     - `claude`: piccolo 0,5-1 % (~6-12 % della sessione di 5 ore), medio 1,5-2,5 % (~18-30 %), grande 3-4 % (~36-48 %);
     - `fable`: complesso 6-8 % sul suo contatore (~50-65 % della sessione di 5 ore).
     Oltre il grande il task va spezzato: non sta in una finestra.
   - Priorità: quella della richiesta («> Priorità: n»), altrimenti prima ciò che sblocca altri task; «> Dipende da:»
     diventa «dipende da Txx» nel task.
   - I contatori attuali (5 ore e settimana, per provider) sono in `.pipeline/PIANO.md` dopo `pipeline.mjs uso`.
4. **Il piano.** `node tools/pipeline/pipeline.mjs stato` (rigenera `.pipeline/PIANO.md`), controlla che le
   code tornino, committa (`Pipeline: pianifica …`). Di' all'autore cosa è pronto, cosa aspetta la sua
   approvazione e cosa le sue risposte, e il comando per eseguire: `node tools/pipeline/pipeline.mjs esegui`.
