# ADR-0454 — Il Concilio scrive impianti e ipogei: le terre e le promesse li chiedono per nome

Data: 2026-12-27 · Stato: accettato (task T795) · Riferimenti: ADR-0402 (gli impianti), ADR-0406 (gli ipogei), ADR-0398 (le reti della Genesi: le premesse dell'autore, il ripiego sul
seme), ADR-0350 (l'arricchimento della libreria), ADR-0351 (le promesse), ADR-0247 (le strutture nuove dell'ora), ADR-0415 e ADR-0417 (il confine, il Contratto), ADR-0432 (il servizio
degli impianti nel seme), ADR-0445 (la generazione differita finisce in un giro), ADR-0452 (la grande opera di una terra)

## Contesto

Il kernel posava gli impianti e scavava gli ipogei, il validatore li provava, ma nessun compito del Concilio li scriveva: un mondo generato aveva solo quelli del seme della sua ambientazione, e il
Contratto teneva due eccezioni dichiarate (`precincts`, `delves`). Nei mondi di T743 due regioni si chiamano «Ippodromo» e non hanno un ippodromo; la bibbia di `neapolis` promette «Centro
commerciale Le Gru», e lì c'era una bottega della libreria, col centro commerciale altrove; una «rocca» promessa in un mondo coi castelli era una caserma.

**Quali compiti che c'erano potevano portarli?** Nessuno. `genesis.nets` e `library.net` scrivono un tipo di rete, `genesis.massing` e `massing.write` una massa dentro il modulo dei complessi,
`library.structure` una voce dell'indice dei modelli, `library.region` dei pesi: nessuno ha la forma (un programma sul foglio dei luoghi, una sede, dei lotti; delle sale coi loro posti) né la corsia (un
modulo dati suo). Ciò che c'era già, e si usa, è il giro attorno: il direttore della libreria, le sue mancanze, la manopola e i tetti.

## Decisione

1. **Quattro compiti del Cartografo**, uno per famiglia e per momento, come per le reti: `genesis.precincts` e `genesis.delves` (una volta, al più due a famiglia), `library.precinct` e `library.delve` (i
   generi `precincts` e `delves` del direttore). La manopola è quella dei luoghi (`chunks`), i tetti «Contenuti nuovi all'ora» **e** «Strutture nuove all'ora»: un impianto è una struttura grande.
   Paga il mondo. Scrivono un modulo loro, `precinct.<nome>` o `delve.<nome>`; il manifest è del kernel.
2. **Che cosa regge un'ambientazione è dell'autore, nel seme** (`precinctPremises` in `world.precincts`, `delvePremises` in `world.delves`): i generi che un suo mondo può avere, ognuno con le parole
   con cui una regione lo dice, che cos'è per chi lo scrive, la voce del seme a cui somiglia (`like`), ciò che corre sul suo anello (`service`); e quanti suoi ne ha un mondo (`own`, 1). Un'ambientazione
   che non è nell'elenco non ne chiede, il vuoto nemmeno. Nel kernel nessuna parola di un genere.
3. **Chi lo chiede** (`groundAsks`, puro): una promessa o una regione il cui nome dice un genere che nessuna voce del mondo dice, una volta per genere, finché di quella terra resta un luogo mai
   visto; poi uno del mondo. Una voce scritta risponde alla sua domanda, e la domanda non torna: nella generazione differita ognuna entra nel giro una volta e lo lascia finire.
4. **La prova** (`judgePrecinct`, `judgeDelve`): la forma, il programma su sei semi, i terreni della tavolozza, le masse del mondo, un lotto dove un edificio ci sta, l'anello dove qualcosa deve
   correre, le impronte che la terra di chi chiede tiene; un ipogeo composto intero su otto semi, in piano e fra i colli, almeno tre piani su quattro dal suo programma. Poi sulla sua terra vera. L'invalido torna
   una volta col motivo. Se due volte non regge: la voce del seme del suo genere; per un ipogeo di cui reggono le sale e non il programma, le sale restano e i piani li stende la regola del kernel. Un genere
   senza esempio è una mancanza, e si dice.
5. **La terra che lo dice lo tiene.** Alla Genesi, e per una regione nuova, la regione che porta il nome di un impianto nasce dove l'impronta ci sta. Una terra mai vista si sposta di un luogo o si allarga
   (`widened`), mai sopra un'altra regione. La sede può passare su qualche stagno, che riempie, e su qualche roccia, che spiana (al più il 15 %, `SEAT_FILL`); mai su un fiume o un lago dell'idrografia.
6. **Ciò che si promette per nome prende l'opera grande.** L'impianto si lega per primo dove la promessa lo dice, con la regione larga quanto l'impronta; se la terra attorno è di qualcuno la promessa
   resta com'era. Una promessa di un ruolo che nel mondo è di una grande opera (ADR-0452) è quell'opera: una difesa, in un mondo coi castelli, è un castello, sul suo blocco o sul suo lotto,
   mai due per terra. Nessuna struttura si chiede allo Scultore al suo posto; la porta non è mai sbarrata; chi vi è detto dentro arriva quando è scritto.
7. **La corsa è di ogni pista che la dice.** `service` della voce torna un dato vivo: il kernel lo dà a Lua col nuovo registro `world.precincts()` (dove sta ogni impianto, la rete del suo anello, che cosa vi
   corre) e `world.precinct-service` fa correre ciò che vi legge, chiunque l'abbia scritto. Prima il modulo conosceva l'ippodromo per nome.
8. **Un box è di chi l'ha disegnato.** Una voce dell'indice con `interior: { rules: [] }` dice che le sue stanze le fa il suo programma: né lo Scenografo né il suo ruolo vi mettono niente. La scuderia del
   seme lo dice, e un universo che segue il seme lo riceve col programma.

## Perché nel kernel

K2 (la prova di un impianto e di un ipogeo, la terra che li tiene), K3 (i tetti e le corsie dei compiti), K5 (`world.precincts`, che un modulo del seme usa; l'interno vuoto dichiarato). Generi, parole,
descrizioni ed esempi stanno nel seme.

## Alternative scartate

- **Un compito solo per i due**: due forme senza un campo in comune, e uno schema che nessun modello rispetta.
- **Il Cartografo che sceglie quali regioni sono un impianto**: una chiamata in più a ogni regione, e una regione che lo dice nel nome può restare senza; il nome basta, e l'elenco è un dato.
- **Riconoscerli nel kernel con delle espressioni**: sono parole di un mondo (ADR-0415).
- **Mandare altrove un impianto che la sua regione non tiene**: la regione resterebbe senza, e il mondo ne avrebbe uno che nessuno ha detto. Resta la mancanza, col motivo.
- **`service` tolto dal formato** (ADR-0432 lo teneva solo per i mondi nati prima): il modulo dovrebbe conoscere ogni pista per nome.

## Conseguenze

- Le due eccezioni del Contratto non ci sono più. Gli impianti e gli ipogei scritti prima restano; un mondo già nato riceve le premesse col seme e ne chiede uno suo per famiglia.
- Un mondo chiede al Cartografo da due a quattro risposte in più alla Genesi (circa 6 000 token di prompt e 3 000 di risposta l'una, stimati: nessuna chiamata vera è stata fatta).
- La regione «Ippodromo delle Mura» della copia di `orichalcum` di T743 riceve il suo; in «Ippodromo delle Mimose» di `neapolis` passa un fiume, e nessuna impronta ci sta: resta com'è. Un mondo nuovo la
  fa nascere altrove.
- Il Referente non chiede ancora un impianto per il master; una grande opera scritta dal Concilio è di T846.
- Sicurezza: nessuna superficie nuova verso i client (i campi `precincts`, `delves` e le premesse restano sul server). `world.precincts` allarga V-066, nella stessa quota di 8 letture a tick: solo i campi nominati, al più 32 impianti, col nome della voce e mai quello della regione. Il testo del Concilio passa dalla quarta parete, i programmi dai tetti del foglio.
