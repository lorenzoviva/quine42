# ADR-0446 — Il pacchetto di più moduli e l'Ingegnere a turni: una meccanica entra con ciò che le serve, tutto o niente, e dove rende la si scrive provandola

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
corsa sola: la chiamata sola è cresciuta, perché la prova del kernel le rimanda la prima risposta. Opus a `max` non è stato rimisurato.

**I pannelli di una cosa coi modelli veri** (la domanda lasciata da T782): una richiesta in più, una bacheca degli avvisi in piazza. Opus 5.6
a turni: entra al primo turno, un sistema senza scheda che posa la bacheca e la bacheca col suo pannello (elenco, riga, testi), tre casi su
tre; nel browser si usa. Haiku 5.5 a turni: entra al quarto turno, ma come scheda dell'inventario, senza cosa nel mondo. Flash-Lite in una
chiamata: non entra in due risposte (un elenco senza `field`, `on_event` senza `events`).

## Conseguenze

- Una meccanica può avere il suo banco in piazza. Nella prova, col ciclo quattro richieste su dieci sono arrivate come pacchetto; con la
  chiamata sola le due che ci hanno provato non sono entrate (un id sbagliato, un errore di Lua in una cosa): tutto o niente costa, a chi sbaglia.
- La chiamata sola ha un controllo in più, la prova: una prima risposta con guasti torna una volta, senza chiamate in più quando non ce ne sono.
- **A `max` un pacchetto lascia a Opus un turno solo**: la prima risposta con la bacheca è costata 0,33 $ al listino, e una seconda cara quanto
  la prima passerebbe il tetto di 0,60 $; il ciclo si chiude lì con ciò che ha validato. Qui era valido; se la prima stesura non lo è, non entra
  niente. Con una meccanica sola i turni erano 2,4. Il tetto è dell'autore (ADR-0424): alzarlo per i pacchetti è una sua decisione.
- `forge.code` e `forge.fix` restano a una chiamata: il banco ha misurato solo le meccaniche.
- La lobby dice i turni dove il modello del livello li ha (`EngineerTierView.turns`); dove al modello del Concilio risponde Haiku per rango
  (la via diretta ad Anthropic da sola) il kernel li fa e la lobby non lo sa.
- La prova non usa gli strumenti col loro codice (li dà soltanto), e nella miniatura non c'è il resto del mondo: né gente né altri sistemi.
- Confine: Concilio (il compito dell'Ingegnere; K1 autorità: i percorsi leggibili, i `writes`, i tetti; K2 invariante: il banco non ferma il
  mondo) → espone: il campo `bundle`, i turni dei livelli `max` e `standard`, il passo `act` e `tile:x,y` dei casi. A Lua non arriva niente
  di nuovo. Sicurezza: V-079. Kernel 0.14.66, il contratto non cambia: un universo di prima si legge come prima.
