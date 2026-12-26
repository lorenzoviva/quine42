# ADR-0447 — Il pacchetto di più moduli e l'Ingegnere a turni: una meccanica entra con ciò che le serve, tutto o niente, e dove rende la si scrive provandola

Data: 2026-12-26 · Stato: accettato · Riferimenti: ADR-0028 (le meccaniche con interfacce), ADR-0052 (il banco di prova), ADR-0110 (un mondo che
tace muore), ADR-0417 (il Contratto e i `writes` di ogni compito), ADR-0424 (il livello dell'Ingegnere), ADR-0428 (le cose che restano), ADR-0430
(i pannelli di una cosa), ADR-0435 (la scena di un caso), ADR-0437 (il contesto e le trappole), studio `docs/design/confine-kernel-universo.md`
§ 5.6 e § 7.2, banco `lab/banco/ingegnere/README.md` (T787), risposta A dell'autore a D/T787 (25/12/2026), T788

## Contesto

La Fucina delle meccaniche scriveva un modulo solo, un sistema col suo pannello. Una meccanica che ha bisogno di una cosa nel mondo (il banco del
mercato), di uno strumento o di un oggetto che il mondo non ha (un gettone) la fingeva: un pannello nell'inventario al posto del banco, o
`inventory.add(user, "item.gettone")` di un oggetto che non esiste, e il pulsante che risponde per sempre di no. E la scriveva in una chiamata,
senza vedere che cosa il suo codice fa. Il banco di T787 ha misurato il ciclo a turni dello studio (§ 7.2): com'era scritto perde contro la
chiamata sola avvertita; corretto in due punti vince a `max` su Opus 5.6 (12 confronti a 3) e a `standard` su Haiku 5.5 (13 a 2), perde a
`strong` su Sonnet 5.5 (4 a 11). L'autore ha scelto: il pacchetto, e il ciclo corretto solo dove rende.

## Decisione

1. **Il pacchetto** (`bundle`, `src/kernel/agents/bundles.ts`). `mechanic.design` risponde come prima con la meccanica (nome, descrizione,
   pannello, codice, casi) e, solo se le serve, con `things` (al più 3 cose che stanno nel mondo, ognuna col suo codice, le sue azioni e i suoi
   pannelli), `tools` (al più 3 strumenti col loro codice) e `pack` (al più 8 oggetti semplici, senza codice). Al più **6 moduli** in tutto e
   **600 righe di Lua** insieme. Lo studio diceva «tre oggetti o un pacchetto di dati»: qui stanno insieme, entro i sei (una canna da pesca col
   suo codice e i pesci che sono dati).
2. **I manifest li fa il kernel** (regola 5): il sistema come sempre (`mech.<nome>`), una cosa e uno strumento con `assembleManifest` della
   Fucina (`obj.<nome>`, `item.<nome>`), il pacchetto di dati con `toItemDef` (`items.<pacchetto>`). Ogni manifest dice `bundle`, il nome del
   suo sistema senza la famiglia. L'id è quello del nome, perché il codice lo nomina prima che il kernel lo veda: **un nome che il mondo ha già
   torna all'Ingegnere col motivo**, il kernel non cambia mai un id sotto il codice. Una cosa di un pacchetto non ha regola di comparsa: la posa
   il suo codice (`world.place`), o il kernel dove sta chi ha chiesto (`placeAsked`), come una cosa chiesta al Referente.
3. **I controlli** (`checkBundle`), oltre al validatore su ogni modulo: i tetti; **i rimandi** (`unknownIds`: un id fra virgolette nel codice
   è del mondo o del pacchetto); uno slot in cui entra qualcosa; `M.on_act`, `M.on_use`, `M.on_action` dove la cosa o lo strumento li
   promettono; le parole della quarta parete a ogni controllo e la decisione chiusa (`Council.fourthWall`) prima di entrare. Un **sistema
   senza scheda** entra solo se il pacchetto ha una cosa o uno strumento da cui usarlo (`bare`): da solo vuole ancora il suo pannello.
4. **Tutto o niente** (`Kernel.enterBundle`): ogni file dentro i percorsi del compito, mai sopra un file che c'è; se un modulo non si carica
   il pacchetto torna indietro intero; un commit solo. I `writes` di `mechanic.design` crescono alle famiglie del pacchetto (`modules/mech.*`,
   `obj.*`, `item.*`, `items.*/manifest.json`); il kernel scrive solo le cartelle dei moduli nuovi di quel pacchetto.
5. **Si ritirano insieme** (`Kernel.withdrawBundle`): il master, per nome, anche dal Referente (incarico `withdraw`, senza chiamate oltre la sua).
   Un commit del kernel toglie i moduli che dicono quel pacchetto e che il Concilio ha scritto, ciò che ne stava nel mondo, ciò che avevano
   posato nei luoghi caricati, i loro magazzini, ciò che i viandanti ne portavano. Una meccanica di prima è il pacchetto del suo nome
   (`bundleOf`). Resta nella storia dell'universo.
6. **Il banco su un luogo pianificato** (`Kernel.planScene`): i quattro luoghi della scena hanno un piano loro, nudo, in memoria; così
   `world.set_tile` e `world.place` fanno ciò che fanno nel mondo, e un caso guarda il terreno (`watch: "tile:x,y"`). Un passo nuovo, `act`,
   usa una cosa della scena (una sua azione, o la sua interazione). Un pacchetto ha al più 5 casi, e nella miniatura ci sono tutti i suoi moduli.
7. **Il banco a passi** (regola 8g): un caso e la prova lavorano a fette di 8 ms (`BenchWork`) e fra due fette restituiscono il turno a chi li
   ospita (`Kernel.benchTurn`: nel processo di un mondo un giro del ciclo degli eventi, `src/session/host.ts`). Un caso si ferma a 12 secondi di
   lavoro, o a tre tick di fila oltre 150 ms.
8. **La prova del kernel** (`tryBundle`, `src/kernel/trial.ts`, dal banco di T787): nella miniatura un giocatore maldestro preme ogni
   pulsante, usa ogni cosa del pacchetto, lascia passare un giorno, chiude e riapre il mondo, e arriva un secondo viandante; senza chiamate.
   **Rifiuta** ciò che tiene fermo il mondo o costa più di 8 ms a tick (una funzione che non finisce è tagliata in fretta, ma a ogni tick). I
   guasti del codice tornano all'Ingegnere: una volta nella chiamata sola (se la seconda risposta non è migliore entra la prima), finché c'è
   un turno nel ciclo. Ciò che si dimentica alla riapertura gli viene detto, non lo rifiuta.
9. **Il ciclo** (`engineerLoop`, `src/kernel/agents/engineerloop.ts`), solo dove il banco ha detto che rende (`ENGINEER_TURNS`, per livello e
   per modello che risponde davvero, `Kernel.engineerAnswers`): `max` su Opus 5.6, 8 turni e 0,60 $; `standard` su Haiku 5.5, 6 turni e 0,10 $.
   Altrove una chiamata, e una seconda coi motivi, come prima. A ogni turno il modello risponde un JSON (`plan`, `calls`, `bundle`, `probe`);
   gli strumenti sono cinque funzioni del kernel: `read`, `contract`, `validate`, `bench` (i casi, poi la prova), `submit`. È il ciclo corretto
   di T787: un pacchetto detto **prova** (`probe`) serve a quel turno e non entra mai; l'ultimo turno si annuncia **anche quando i soldi
   bastano per uno e non per due**; il primo turno vuole il modulo intero, e a un modello che lascia fuori ciò che lo schema non chiede
   (`draft`) lo vuole sul banco. Una risposta che è il modulo e basta viene provata e consegnata. Finiti i turni, i soldi o lo spazio entra
   l'ultimo pacchetto validato, se regge la prova; **oltre il tetto non continua nessun altro modello**.
   **I soldi di un turno** (`EngineerRequest.room`): una chiamata sola conta «una in più, cara quanto la più cara» (ADR-0424), ma il primo
   turno scrive la testa in cache ed è il più caro di tutti, e quelli dopo la leggono a un venticinquesimo. Prima di ogni turno il kernel
   stima il suo prompt: quello dell'ultima chiamata, con ciò che ha letto dalla cache e ciò che vi ha scritto (`CallRecord.written`, che
   la via diretta e OpenRouter dicono) al prezzo della cache, il resto e la conversazione cresciuta (un token ogni due caratteri,
   `CHARS_PER_TOKEN`) al prezzo dell'ingresso, nella misura in cui l'ultima chiamata è costata più del listino. **Ciò che resta del tetto
   è lo spazio della risposta**: la chiamata è tagliata lì (`CallOptions.maxOutputTokens`), così un turno non passa il tetto qualunque
   cosa risponda, e all'Ingegnere si dice quanto spazio ha. Sotto 2 000 token, o sotto metà della risposta più lunga finora, il turno non
   parte. Una risposta tagliata lì non si richiede (sarebbe tagliata e pagata di nuovo) e non è una mancanza: la richiesta finisce al
   suo tetto con ciò che era valido. Dove la via non dice che cosa ha scritto niente si conta come letto; dove il modello non ha un
   prezzo vale la chiamata più cara.
10. **Ciò che legge** (`readable`): `modules/<id>/manifest.json` e `logic.lua`, `models/index.json`, `world/canon.md`, `lexicon.md`,
    `style.md`, `world/rules.json`, `prompts/theme.md`, dalla mappa dei file in memoria. Mai i viandanti, la gente, i magazzini, i consumi,
    `universe.json`, i prompt degli agenti; né un modulo scritto o toccato a mano da un viandante, né le carte portate nell'indice (regola 9).
11. **La cache**: la testa è uguale a ogni turno (ruolo, riferimento dell'API, mondo, regole dei turni con l'elenco dei moduli) e va coi suoi
    segni (`cacheBreaks`); la richiesta e la conversazione crescono dopo. La conversazione non è segnata: a 2,4 turni di media su Opus costa
    quanto risparmia (scrivere in cache costa 1,25 volte, e l'ultimo turno non lo rilegge nessuno).
12. **Il censimento**: `mechanic.design` ha la forma `loop` (una chiamata con lo schema, o i suoi turni). Chi paga è quello della richiesta a
    ogni turno (8i); ogni chiamata ha il tetto ai token del compito (ADR-0437).

## La prova su Flash-Lite

Approvata dall'autore: le dieci richieste del banco con Gemini 3.1 Flash-Lite, il ciclo contro la chiamata sola, col codice del gioco
(`Kernel.forgeMechanic`), giudice cieco Opus 5.6. Spesa vera 0,346 $ (tetto 0,40 $).

| | Entra | Voto | Confronti | Chiamate | $ a richiesta |
|---|---:|---:|---:|---:|---:|
| chiamata sola | 8 su 10 | 4,1 | 6 | 1,7 | 0,012 |
| ciclo | 10 su 10 | 3,4 | 4 | 4,1 | 0,022 |

Il ciclo **non vince**: entra sempre, ma dove entrano tutti e due il giudice sceglie la chiamata sola sei volte su otto; per far passare i
controlli Flash-Lite semplifica (una ruota che non gira, chi è acquattato che non rallenta). **Su Flash-Lite resta la chiamata sola**, come su
Gemini 3.8 Flash e Argon. I numeri per intero in `lab/banco/ingegnere/README.md`.

Per controllo, le stesse dieci richieste su Haiku 5.5 col codice del gioco (sull'abbonamento, 0,22 $ al listino): il ciclo vince 6 a 4 (voti
5,2 e 4,2), entra 10 volte su 10 contro 8; dove entrano tutti e due sono pari. È meno dei 13 a 2 del banco di T787, e dentro il rumore di una
corsa sola: la chiamata sola è cresciuta, perché la prova del kernel le rimanda la prima risposta. Opus a `max` è stato misurato su quattro
richieste, senza giudice (sotto, nelle conseguenze).

**I pannelli di una cosa coi modelli veri** (la domanda lasciata da T782): una richiesta in più, una bacheca degli avvisi in piazza. Opus 5.6
a turni: valida alla prima stesura, un sistema senza scheda che posa la bacheca e la bacheca col suo pannello (elenco, riga, testi), tre
casi su tre; nel browser si usa. Haiku 5.5 a turni: entra al quarto turno, ma come scheda dell'inventario, senza cosa nel mondo. Flash-Lite in una
chiamata: non entra in due risposte (un elenco senza `field`, `on_event` senza `events`).

## Conseguenze

- Una meccanica può avere il suo banco in piazza. Nella prova, col ciclo quattro richieste su dieci sono arrivate come pacchetto; con la
  chiamata sola le due che ci hanno provato non sono entrate (un id sbagliato, un errore di Lua in una cosa): tutto o niente costa, a chi sbaglia.
- La chiamata sola ha un controllo in più, la prova: una prima risposta con guasti torna una volta, senza chiamate in più quando non ce ne sono.
- **A `max` il ciclo fa due turni, e ci è voluta la regola dei soldi di un turno.** Misurato a cache fredda, che è il caso di una meccanica
  chiesta ogni tanto: il primo turno di Opus costa 0,30-0,36 $ al listino (37 000 token di prompt, 27 600 dei quali scritti in cache, e
  5 600-8 600 di risposta), il secondo 0,09-0,18 $. Con la regola delle chiamate sole il ciclo si chiudeva dopo il primo turno, quattro
  richieste su quattro: entrava la prima stesura, senza che l'Ingegnere leggesse mai che cosa ne dicevano il banco e la prova. Stimando il
  turno dopo con una risposta lunga quanto la più lunga, il secondo partiva una volta su quattro. Con lo spazio della risposta dato dai
  soldi, quattro richieste su quattro consegnano al secondo turno, fra 0,43 e 0,48 $ (0,457 di media; 12 casi su 12, nessun guasto nella
  prova nel mondo); in una l'Ingegnere ha riscritto codice e casi, perché la sua prova non provava niente. Un terzo turno nei 0,60 $ non
  ci sta quasi mai: alzare il tetto è una decisione dell'autore. A cache calda (la stessa testa entro pochi minuti) i turni sono 2-3 e
  la richiesta costa 0,31-0,42 $. Al banco di T787 i turni erano 2,4 perché la testa (26 000 token) era quasi sempre già in cache.
- Il tetto di una richiesta a turni è duro dal secondo turno in poi, finché la cache serve la testa: se è scaduta (cinque minuti senza
  chiamate) quel turno costa fino a 0,13 $ in più su Opus. La prima chiamata parte sempre, come per ogni richiesta dell'Ingegnere.
- `forge.code` e `forge.fix` restano a una chiamata: il banco ha misurato solo le meccaniche.
- La lobby dice i turni dove il modello del livello li ha (`EngineerTierView.turns`); dove al modello del Concilio risponde Haiku per rango
  (la via diretta ad Anthropic da sola) il kernel li fa e la lobby non lo sa.
- La prova non usa gli strumenti col loro codice (li dà soltanto), e nella miniatura non c'è il resto del mondo: né gente né altri sistemi.
- Confine: Concilio (il compito dell'Ingegnere; K1 autorità: i percorsi leggibili, i `writes`, i tetti; K2 invariante: il banco non ferma il
  mondo) → espone: il campo `bundle`, i turni dei livelli `max` e `standard`, il passo `act` e `tile:x,y` dei casi. A Lua non arriva niente
  di nuovo. Sicurezza: V-080. Kernel 0.14.67, il contratto non cambia: un universo di prima si legge come prima.

**26/12/2026** (T831, risposta B dell'autore alla domanda 12, `docs/pipeline/domande/T788.md`): il tetto di una richiesta a `max` passa da 0,60 $ a 1 $
(`ENGINEER_CEILING.max`): ci sta il terzo turno, una correzione in più. `strong` (0,25 $) e `standard` (0,10 $) restano.
