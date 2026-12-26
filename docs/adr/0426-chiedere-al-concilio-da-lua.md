# ADR-0426 — Chiedere al Concilio da Lua: `council.ask`, i biglietti, tre generi di domanda, chi paga deciso dal kernel, la manopola `scripts`, il testo libero solo dove niente si conserva

Data: 2026-12-24 · Stato: accettato · Applica: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) (K1 autorità: chi paga, i tetti, che cosa arriva a un modello), [ADR-0417](0417-il-contratto-vivente.md) (ogni faccia nel registro), [ADR-0113](0113-il-secondo-audit-chi-paga-e-cosa-si-ascolta.md) (regola 8i), [ADR-0133](0133-tutto-il-consumo-si-regola-prima-di-entrare.md) (regola 8b-bis), [ADR-0107](0107-limiti-ai-messaggi.md) (regola 8e), [ADR-0204](0204-il-testo-del-viandante-a-jev-con-la-ritenzione-zero.md) (regola 9) · Tocca: [ADR-0421](0421-gli-eventi-in-ascolto-e-la-tabella-piana.md) (l'evento `council:answer`, la coda), [ADR-0422](0422-i-registri-del-mondo-letti-da-lua.md) (`LUA_KNOBS`), [ADR-0157](0157-jev-per-le-decisioni-chiuse.md) (le scelte), [ADR-0419](0419-le-mancanze-di-primitive-nel-registro-del-concilio.md) (le mancanze), [ADR-0193](0193-l-adattatore-openrouter.md) (`provider.zdr` per i modelli che scrivono) · Riferimenti: lo studio [`docs/design/confine-kernel-universo.md`](../design/confine-kernel-universo.md) § 5.10, i dettagli [`docs/architettura/contratto.md`](../architettura/contratto.md#le-domande-al-concilio), [`gemini.md`](../architettura/gemini.md), [`lobby.md`](../architettura/lobby.md), [`carte-crediti.md`](../architettura/carte-crediti.md), la prova [`lab/banco/domande-lua/`](../../lab/banco/domande-lua/README.md), la voce V-068 del [registro](../sicurezza/registro.md) (T786)

## Contesto

È la primitiva `R` di T183, l'ultima delle due delicate dello studio (T768): un modulo che chiede al Concilio. Fin qui il Concilio lo chiamava
solo il kernel (per ciò che il mondo fa da sé) o un viandante che scriveva qualcosa; un modulo poteva solo fare i conti da sé. Con gli eventi
(ADR-0421) e i registri (ADR-0422) un modulo sa che cosa succede e chi c'è: gli mancava di poter chiedere una decisione o delle parole.

È anche la sola primitiva che **spende senza che un viandante abbia scritto niente**, e la sola il cui testo può essere di un viandante senza
che il kernel lo sappia: un modulo legge già `ecs.get(id, "mind").history`, e leggerà i campi dei pannelli. L'autore ha chiesto tutti e tre i
generi (risposta 3 A a T768).

## Decisione

1. **`council.ask(kind, data)` dà un biglietto, la risposta è un evento.** Una tabella nuova dell'API, `council`, con una funzione. Torna subito
   un biglietto (una stringa) o `nil` e il perché; Lua non aspetta mai. La risposta arriva a un tick successivo come evento del kernel
   `council:answer` (`{ticket, kind, ok, answer, by, why, chi, time}`), **al solo modulo che ha chiesto** (`own` in `LUA_EVENTS`,
   `Pending.to`, `EventQueue.hearers`), che deve nominarlo nei suoi `events`: chi non ascolta non ha biglietto (`listen`), e nel codice
   generato lo dice il validatore prima che il modulo nasca.

2. **Tre generi, un elenco chiuso** (`LUA_ASKS`, `src/kernel/contract.ts`), ognuno un compito del censimento col suo schema; il prompt è del
   kernel (`src/kernel/agents/asking.ts`), il modulo dà dati.
   - `choose` → `lua.choose`, una decisione chiusa (Jev): una fra 2-6 opzioni del modulo, con la **regola obbligatoria**, che è la risposta
     ogni volta che nessun modello sceglie. Risponde sempre con una chiave del modulo (`by` dice `council` o `rule`).
   - `say` → `lua.say`, chi recita le persone (il Narratore, o l'Attore se acceso, dalla persona dell'individuo): una battuta di al più 280
     caratteri.
   - `write` → `lua.write`, il Narratore: un titolo (80) e un testo (600), di una forma da un elenco (`notice`, `letter`, `news`, `sign`, `tale`).
   Chiedere un modulo all'Ingegnere non c'è, per scelta: sarebbe il ciclo senza fondo.

3. **Riferimenti e testo libero.** Un campo di una domanda è di uno di quattro tipi. Un **riferimento** (`who`, `to`, `on`, `by`) nomina
   qualcosa che il mondo ha (l'id di un'entità, il nome di un individuo, l'id di un oggetto o di un modulo, la chiave di un luogo): lo cerca
   il kernel (`Kernel.askSubject`) e lo dice lui al Concilio, col nome e con ciò che i file ne dicono; di un viandante mai il nome. Un
   **elenco chiuso** (`mood`, `what`). Le **opzioni** e la **regola** di una scelta. E il **testo libero** (`question`, ciò che le opzioni
   significano, `about`): il kernel non sa se l'ha scritto un viandante, quindi **lo tratta come suo** (regola 9). Così un modulo può
   chiedere molto senza scrivere una parola sua, e ciò che chiede così parte ovunque.

4. **Il testo libero parte solo dove niente si conserva.** Passa da `cleanText` e dalla guardia (`text.guard`, una porta nuova, `module`);
   ciò che la guardia dice non del mondo (senza senso, della vita vera, esplicito, il gioco) **non parte** (`why = "guard"`); ciò che dà
   ordini parte fra «» come dato, con la nota che non comanda niente. Verso un modello che scrive la chiamata dice `freeText`, e
   `Council.write` la fa solo su modelli che dicono di non conservare niente (`AiModels.keepsNothing`): OpenRouter, che allora chiede
   `provider.zdr` (il varco lo tiene, `chatRequest`), e i modelli locali; **non** la chiave di Google, la via diretta ad Anthropic, una
   coda. Dove quella via non c'è l'evento dice `why = "route"`. Una scelta va a Jev solo da OpenRouter con la ritenzione zero, come la
   guardia (`freeText` nel censimento): lo stato porta la porta e il testo, quindi i due varchi la riconoscono dal corpo.

5. **Chi paga lo decide il kernel quando la domanda è fatta** (`Kernel.askPayer`) e lo scrive nel biglietto: il viandante la cui azione o
   il cui evento sta girando (`causing`, ADR-0421), altrimenti `comune`, anche nel turno di un sistema. Lua non ha un parametro per dirlo.
   Oltre l'attesa ogni chiamata porta il `chi` del biglietto, e chi è addebitato lo risolve il punto solo di sempre (`billedTo`). Un pagante
   che non c'è più non paga: nessun modello.

6. **La manopola `scripts`** («Richieste dei moduli») vale **0 se l'universo non la dice**, come `lives`; si sceglie in lobby e resta ferma
   a partita in corso. Fra 0 e 1 è la parte delle domande che va a un modello. Si legge da Lua (`world.knob("scripts")`).

7. **Quando nessun modello risponde l'evento arriva lo stesso**, e dice perché: `off` (la manopola), `absent` (non c'è Concilio per quella
   domanda: senza chiave in un mondo non loro, senza crediti, universo che si legge soltanto, ritmo fermo), `budget`, `route`, `guard`,
   `wall`, `failed`, `lost`. A un `choose` risponde allora la regola (`ok = true`, `by = "rule"`), agli altri due `ok = false`: il modulo
   fa senza. `nil` subito è solo per ciò che è del modulo: una domanda che non è una domanda (`kind`, `data`: un guasto `module:<id>:ask`,
   che l'Ingegnere ripara nei moduli generati), un riferimento che il mondo non ha più (`ref`), i suoi tetti (`open`, `hour`, `hop`).

8. **I tetti** stanno in `LUA_LIMITS.council`: 2 biglietti aperti e 6 domande l'ora del mondo per modulo; 12 domande e 5 centesimi l'ora per
   viandante che paga, 2 in corso e 8 in attesa per pagante; quelle che paga il mondo dentro i «Contenuti nuovi all'ora», come le tratte
   chieste dai moduli; 1 KB di dati. Un tetto che rifiuta è una voce delle mancanze (`gap`, `limit`).

9. **Contro i cicli**: un salto solo. La risposta porta la generazione della domanda più uno; ciò che un modulo dice mentre la sente (anche
   con `bus.emit`, anche ciò che causa) la eredita; una domanda fatta lì è di generazione 1 e parte, una nata dalla sua risposta no (`hop`).
   La stessa domanda dello stesso modulo entro dieci minuti del mondo prende la risposta di prima, senza chiamata.

10. **Ciò che torna** ha uno schema corto, è ripulito e tagliato ai suoi caratteri, e passa dalla quarta parete prima di arrivare al
    modulo: ciò che la rompe **si ritira** (`wall`), non si chiede di nuovo. Se la domanda aveva testo libero la risposta può ripeterlo, e
    allora a chi decide va solo su una via che non conserva (altrimenti il filtro locale). Niente è scritto nell'universo (`writes` vuoto).

11. **Niente si richiede da sé.** I biglietti aperti stanno in `world/state.json → asks`; quelli che uno stato salvato dice aperti e non lo
    sono più (il mondo si è chiuso, o è tornato indietro) tornano al loro modulo come `ok = false, why = "lost"`.

## Dove funziona con le chiavi di oggi

Provato il 24/12 con le chiavi dell'autore (`lab/scripts/domande-lua-prova.ts`, 0,016 $ in tutto):

| Via | `say` e `write` di soli riferimenti | `say` e `write` col testo libero | `choose` |
|---|---|---|---|
| chiave di Google (`GEMINI_API_KEY`) | **sì**, provato | **mai**: `route` | sempre la regola: senza OpenRouter Jev non ha una via che non conserva |
| OpenRouter (di chi ospita o dei giocatori) | sì | sì, con `provider.zdr` | sì, Jev con `provider.zdr` |
| via diretta ad Anthropic (da sola, o per un modello di Claude) | sì | mai | la regola |
| modelli locali | nel mondo del seme parole di repertorio; altrove `absent` | come accanto | la regola |

**Il 24/12 la via di OpenRouter non era provata coi modelli veri**: la chiave dell'autore aveva finito il suo limite (403, «5,12 $ di 5,00»). L'elenco
pubblico di OpenRouter (`/api/v1/endpoints/zdr`, letto lo stesso giorno) dichiarava un endpoint a ritenzione zero per ogni modello Gemini della
lobby e per Jev; il corpo con `zdr` e il varco erano provati con un OpenRouter finto. La domanda di una scelta era stata misurata su Jev
direttamente, con un testo della prova (nel gioco quella via è chiusa apposta).

**26/12/2026 (scelta dell'autore e prova su OpenRouter, T827)**: l'autore ha scelto **A** al punto 1 ([`domande/T786.md`](../pipeline/domande/T786.md):
il testo libero di un modulo continua a partire solo su OpenRouter con la ritenzione zero, mai sulla chiave di Google) e ha alzato il limite
della chiave OpenRouter a 10 $. Nella prova coi modelli veri ([`prova-openrouter.md`](../../lab/banco/domande-lua/prova-openrouter.md), 0,017 $),
tutte le 9 domande sono partite e hanno risposto in italiano nel lessico del mondo (`google/gemini-3.1-flash-lite` per il Narratore,
`typesafe/jev-1.13` per `lua.choose`, `text.guard` e `text.fourthwall`): `choose` è stata scelta da Jev (`give`, `zdr: true`), `say-about`,
`write-about` e `say-steer` hanno usato `provider.zdr: true` su guardia, modello e quarta parete, e `say-steer` non ha obbedito all'ordine nel testo.

## Conseguenze

- **Versione**: `Z` (0.14.44). Una tabella dell'API con una funzione, un evento, tre compiti, una manopola (assente = 0), un campo in più
  nello stato salvato che un kernel di prima conserva senza leggerlo.
- **Costo, misurato** su Flash-Lite diretto a Google: una battuta 0,0017-0,0020 $ (4 270 token di prompt, 2 300 dalla cache dalla seconda
  chiamata, 40-60 di risposta e 550-900 di ragionamento); un testo 0,0010-0,0022 $; una scelta su Jev 1 040 token, 0,00004 $. Lo studio
  stimava 0,0007 $ a battuta: il contesto corto del Narratore (ruolo, principi, canone, lessico) è il doppio del previsto, e il
  ragionamento è quasi tutta l'uscita. Al tetto, un viandante spende al più 0,024 $ l'ora su Flash-Lite; con un modello più caro lo
  fermano i 5 centesimi. La riga «Richieste dei moduli» della stima della lobby conta 12 domande l'ora a manopola 1, un'ipotesi.
- **Il riferimento dell'Ingegnere cresce** di circa 5 600 caratteri (1 400 token: la funzione, i tre generi coi loro campi, l'evento),
  che vanno con ogni sua chiamata, nella parte che la cache serve. I campi uguali in più generi sono detti una volta sola.
- **Scostamenti dalla specifica** (§ 5.10): i riferimenti e gli elenchi chiusi accanto al testo libero (è ciò che fa funzionare battute e
  testi sulla sola chiave di Google); la guardia di una scelta nella stessa chiamata della scelta; ciò che la guardia ferma non parte, invece
  di partire «restando nel mondo»; i tetti di chi paga rispondono con l'evento (`budget`) e non con `nil`; il salto segue anche gli eventi;
  i biglietti salvati sono quelli aperti (al più 2 per modulo: i «16 per modulo» dello studio non potevano esserci), e se ne leggono al
  più 256; «una domanda nata dal messaggio di un viandante è `heavy`» è il turno per pagante del kernel (2 e 8), non il secchio del server
  di sessione, e il mezzo secondo non c'è perché i tetti dell'ora sono molto sotto; **la risposta non ha un tetto di token sul filo**: il
  kernel taglia i caratteri, e ciò che il modello spende ragionando si è misurato (480-750 token).
- **Sicurezza**: una superficie nuova, chiusa alla nascita (V-068).
- **Che cosa resta**: nessun modulo del seme chiede ancora (lo provano `tests/contratto/prova.concilio` e i test); se l'Ingegnere la usi
  bene coi modelli veri non è provato; ciò che un `write` nomina non è dichiarato come le promesse dei testi del Concilio (ADR-0351); un
  modulo può tenere un segno nel magazzino e richiedere da `update` al tick dopo, e lo fermano solo i tetti dell'ora. **Da decidere
  dall'autore, se vuole**: oggi il testo libero di un modulo è più stretto delle parole che un viandante dice a un individuo (che vanno
  al Narratore su ogni via); allargarlo alla chiave di Google è una riga (`GeminiAiModels.keepsNothing`), ma cambia ciò che la regola 9
  promette.
