# ADR-0460 — I mezzi, i mobili e le stanze sono di ogni universo: li scrive il Concilio alla Genesi

Data: 2026-12-28 · Stato: accettato (task T823) · Riferimenti: ADR-0443 (i cataloghi nei dati del seme), ADR-0450 e ADR-0459 (gli arredi e gli ornamenti di ogni
universo: la stessa strada), ADR-0364 (i mezzi di un'ambientazione), ADR-0389 (i mobili per funzione), ADR-0415 (prima nel seme, poi nel kernel), ADR-0417 (il
Contratto); domanda `docs/pipeline/domande/T823.md` (autore, 26/12: A)

## Contesto

«Ogni universo deve avere i propri». Arredi, cose della strada e ornamenti lo erano già; mezzi, mobili e stanze erano **per tema** (`world.settings`): due città moderne
avevano lo stesso motorino, la stessa moto, la stessa bicicletta, e un tema scritto a mano una voce sola per mezzo. Solo il master poteva cambiarli, a mano. E togliere non si
poteva: la copia di un universo si legge sopra quella del seme voce per voce (`furnishingOf`), e la fusione all'apertura (`mergeKeyed`) rimette ciò che manca.

## Decisione

1. **Li scrive l'Artista nelle risposte che ci sono già**: con la guida di stile alla Genesi (`genesis.style`, campi `rides`, `furniture`, `rooms`), e per un universo già nato
   con `library.props`, insieme agli altri elenchi che mancano o da soli (`props:lists`), solo con la generazione differita. Nessun compito nuovo né manopola nuova: la risposta
   è corta (punto 2). `src/kernel/agents/ownlists.ts`.
2. **Una risposta è una differenza dall'elenco del tema**: una voce che resta è la sua chiave sola, una che cambia dice che cosa, una nuova dice tutto, una non scritta non è di quel
   mondo. Le parole, le funzioni e i posti di ciò che resta sono quelli del seme. Al più 6 mezzi e 20 mobili: ognuno è una cosa da forgiare e da scolpire. Delle stanze si dicono solo quelle
   che cambiano: un mobile nuovo entra da sé in quelle delle sue `uses`, uno tolto ne esce.
3. **Sta in `world.settings`, e dice di essere intero** (`whole: ["rides", "furniture", "rooms"]`): di un campo nominato lì non si aggiunge niente del seme, né leggendolo (server e
   client: `whole` è fra ciò che un client riceve), né all'apertura. Senza, una copia si legge come prima. Un file a parte, come `world/props.json`, avrebbe fatto due posti per la stessa
   cosa: il master può già riscrivere quei campi nel manifest, coi validatori di ADR-0443.
4. **Ciò che il kernel tiene comunque**: una funzione delle stanze che i suoi edifici hanno non resta senza ciò che deve avere (`essential`: torna col motivo); di una funzione che oggi
   non hanno resta il genere del seme, che nessuno chiede finché non serve; ciò che è solo riconosciuto (il barile, la cassa, la panchina) resta. Dove ci sono strade maestre almeno due mezzi di
   terra, e uno con `line` (T839): se la risposta non ne ha, quello del tema; se nemmeno il tema, torna una volta col motivo.
5. **Un universo già nato tiene ciò che ha fatto**: un mezzo o un mobile che la libreria ha già resta nell'elenco, qualunque cosa dica la risposta, e una stanza tiene le sue cose, il loro
   ordine e il loro numero, e può solo guadagnarne. Un complesso già visto riceve un mobile nuovo quando la libreria lo ha, com'era da ADR-0389.
6. **Ogni elenco vale per sé**: i mezzi, i mobili, le stanze. Ciò che non regge torna una volta coi motivi dei validatori; la seconda volta resta quello del tema, e una mancanza lo
   dice (`GenesisPlan.listsMissing`). Coi modelli locali alla Genesi restano quelli del tema, senza mancanza.
7. **Una Genesi su un mondo già generato** riparte dagli elenchi del seme: quelli interi del mondo di prima vanno via con lui (`withoutOwnLists`).

## Conseguenze

- Un tema scritto a mano ha i suoi mezzi (`rides.own`), e il Narratore non ne chiede altri due nel cast.
- Le tre facce del Contratto hanno chi le scrive: `genesis.style`, `library.props`, l'autore. Il tetto della risposta di `library.props` sale da 8 192 a 16 000 token, come `genesis.style`: porta fino a
  cinque elenchi. `RIDES_FLOOR` è 6.
- Chi ha i suoi elenchi non riceve più i cambiamenti che il seme farà ai mezzi, ai mobili e alle stanze: è ciò che «suo» vuol dire. Riceve le voci nuove degli altri cataloghi del modulo.
- Provato con un modello vero (Opus dalla coda, una copia di `neapolis`, una chiamata per arredi, ornamenti ed elenchi): regge alla prima in 31 secondi, 3 290 token di risposta in tutto, circa
  un ottavo degli elenchi. Ha tolto la barca, aggiunto il taxi, l'autobus arancione di linea, il televisore e il juke-box (`lab/banco/elenchi/neapolis.json`).
- Non provato: una Genesi vera coi campi nuovi, un modello che non sia Opus.
- Test: `tests/elenchi-universo.test.ts`, `tests/world-settings.test.ts`, `tests/sicurezza/cataloghi.test.ts`.
