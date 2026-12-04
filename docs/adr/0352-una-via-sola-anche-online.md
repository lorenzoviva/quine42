# ADR-0352 — Una via sola anche online: ogni luogo lo compone il kernel

Data: 2026-12-04 · Stato: accettato (task T668 del backlog, il passo L9 della catena di
[`docs/design/mondo-dalla-libreria.md`](../design/mondo-dalla-libreria.md) § 13) · Riferimenti: ADR-0342 (la direzione), ADR-0344 (il
compositore), ADR-0345 (le distribuzioni), ADR-0346 e ADR-0348 (le riserve dei nomi e degli individui), ADR-0350 (l'arricchimento), ADR-0351 (le
promesse), ADR-0222 (i modelli locali fuori dal loro mondo), ADR-0231 (il luogo che il budget ferma), ADR-0245 (il raggio), ADR-0247 (il riuso
delle strutture e il tetto orario), ADR-0133 (le regolazioni), ADR-0196 (il ritmo del mondo), ADR-0056 e ADR-0195 (le carte); le risposte
dell'autore in [`docs/pipeline/domande/T659.md`](../pipeline/domande/T659.md) (1, 4 A e 5 A)

## Contesto

Dopo L1-L8 il mondo aveva due vie per far nascere un luogo: col Cartografo vero una chiamata (`chunk.plan`), entro il raggio, la quota al
minuto, il ritmo del master e il budget; senza, il compositore del kernel (ADR-0344). Online e offline lo stesso luogo era due luoghi diversi, e
il viandante lasciava i 25 luoghi di una generazione in dieci secondi di cammino per trovare bozze che aspettavano una risposta. L'autore ha
chiuso la domanda (D/offline, risposta 1): **una via sola anche online**. La libreria ha ormai ciò che il compositore chiedeva per non impoverire
il mondo: i pesi, i nomi, gli individui, gli interni per ruolo, e un direttore che la arricchisce in sottofondo.

## Decisione

1. **Ogni luogo nuovo lo compone il kernel** (`Kernel.develop` → `compose`), col Concilio e senza, anche a Valmora: dopo ciò che il kernel
   sapeva già fare da sé (il piano salvato, il luogo di un blocco, il riempitivo o la regione trattenuta del master, il mare aperto, il vuoto)
   c'è solo `composePlace`. `chunk.plan` non esiste più: il compito esce dal censimento, il Cartografo non riceve più il catalogo, il rilievo,
   il fondale, l'isola né il pianeta di un luogo. Lo stesso luogo, con la stessa libreria, è lo stesso piano online e offline
   (`tests/via-sola.test.ts`).
2. **Niente trattiene più un luogo per ciò che costerebbe**: il raggio, la quota al minuto (`ai.placesPerMinute`), il ritmo del master e il
   budget non fermano la composizione, che non costa. Resta bozza solo il luogo di una regione che il master trattiene (ADR-0201), e quello che la
   libreria non ha di che comporre (nessun ambiente). `pumpDevelopment` compone le bozze caricate dalla più vicina a un viandante.
3. **Il Cartografo scrive regioni**: una regione nuova, i suoi pesi, i suoi nomi (`library.region`, `library.names`, ADR-0350) e, da qui, **il
   quartiere** di una regione abitata di un mondo di complessi (`region.quarter`): lo chiedeva il primo luogo della regione, ora lo chiede
   l'arricchimento (il genere `quarter`, dopo i pesi; per un pianeta `band:<n>` dove sta un viandante). Un luogo composto prima che il quartiere
   ci sia tira coi pesi del modulo; su un pianeta senza quartiere non nasce un complesso (ADR-0344, punto 4).
4. **Le cose nuove nascono dall'arricchimento**: un luogo non chiede più niente alla Fucina (`fresh`) né nomina cose a terra da definire. Il
   direttore ha il genere `things`: una cosa nuova per i luoghi (`forge.concept`, un oggetto, con la sua regola di comparsa) finché il catalogo
   ne ha meno di 12 (`THINGS_FLOOR`) per la manopola «Cose nuove nei luoghi», dentro `ai.maxForges` e i «Contenuti nuovi all'ora». Le strutture
   di un concetto nuovo vengono solo da `library.structure` e dai quartieri; gli abitanti, i pacchetti e le sessioni erano già suoi.
5. **I porti e i veicoli del Concilio** li sceglieva il Cartografo dove il luogo li chiedeva. Il compositore: un ambiente di riva (il suo
   programma ha il timbro `harbour`, `stampShapes`) entra solo dove il luogo ha una costa (su un'isola di un arcipelago, mare che si nuota e
   terra nella bozza, fra il 15 e il 95 %), e lì fuori dalle regioni è scelto sei volte su dieci (`SHORE_CHANCE`); un veicolo, una volta su due
   (`RIDE_CHANCE`), in un luogo abitato o in un porto dove il kernel dice che può muoversi (`catalogFor`: lo scafo galleggia, rotola o si libra
   lì), tirato per peso; lo posa il kernel dove si muove, come prima (regola 10).
6. **La manopola «Luoghi nuovi»** (`chunks`) è solo il ritmo dell'arricchimento: la parte dei «Contenuti nuovi all'ora» che la libreria riceve;
   a zero la libreria resta com'è e i luoghi nascono lo stesso. Non è più fra le manopole che il Concilio raziona (`RATIONED_KEYS`). «Luoghi
   nuovi al minuto» esce dalla lobby; il campo `ai.placesPerMinute`, e `placesPerMinute` del ritmo del mondo, si leggono ancora e non regolano
   più niente. Il ritmo **lento** del master dimezza il tetto dell'arricchimento (e raddoppia le pause dei direttori, come prima); la **pausa**
   ferma ciò che il mondo chiede da sé, non i luoghi.
7. **La stima oraria** non ha più la riga dei piani, né le cose e gli individui contati per luogo: restano l'arricchimento entro il suo
   tetto, e ciò che prende ciò che il tetto lascia (un tipo d'abitante, una cosa, i pacchetti, le sessioni). Gli individui di un'ora sono quelli
   dei personaggi dei luoghi scritti prima (`HOUR.individui`, un'ipotesi).
8. **Le carte** (risposta 4 A): un luogo composto non è una carta, come un riempitivo; conta un uso delle carte che contiene (l'ambiente, le
   cose, le strutture). Le carte dei luoghi che il Cartografo ha pianificato prima restano dove sono (`world/cards.json`, il loro piano) col loro
   titolare e il loro costo. La carta è di ciò che l'IA scrive: la regione, la struttura, la famiglia (ADR-0350).
9. **I nomi di una regione vanno ai suoi luoghi** (`fitRegion`, `src/kernel/names.ts`): ogni luogo di una regione ha l'ambiente della regione,
   ma al Cartografo si mostrano anche gli ambienti liberi, e un nome scritto per una regione con `fits` di un altro ambiente non veniva mai
   dato (visto nella prova online: dodici nomi per «Colle dei Gelsi», nessuno per la sua collina). Alla Genesi e nell'arricchimento un `fits`
   così si toglie: il nome vale per ogni luogo della sua regione. Un ruolo, l'ambiente della regione e i nomi delle terre comuni restano.
10. **La generazione differita** (`npm run genera`) scrive prima la libreria (il direttore senza tetto) e poi compone i luoghi della spirale, che
   così nascono coi nomi, la gente e le strutture appena scritti; i luoghi non costano più niente alla coda. Un luogo composto non fa un commit
   da sé: il suo passo si chiude con un commit del kernel, così il piano, i nomi e la gente presi dalle riserve sono nella storia dell'universo
   prima del passo dopo.

## Che cosa resta di ADR-0222, ADR-0245 e ADR-0247

- **ADR-0222** (i modelli locali fuori dal loro mondo). Resta: i modelli dicono quale mondo scrivono; fuori dal loro mondo nessun individuo
  nuovo, nessuna scheda, niente che i luoghi chiedano al Concilio; gli ambienti senza epoca del seme. Non c'è più: il luogo che resta bozza
  (già tolto da ADR-0344) e il piano dei modelli locali, che ora non esiste nemmeno a Valmora: il loro mondo si compone come gli altri, dalla
  libreria che la loro Genesi scrive.
- **ADR-0245** (il raggio). Resta per ciò che costa: ciò che un luogo di prima chiede ancora al Concilio (`asks`: le cose a terra e le cose
  nuove dei piani del Cartografo), i modelli delle strutture (`ModelDirector`), l'arricchimento, che guarda le terre entro 8 luoghi da un
  viandante e pone una regione nuova nella direzione in cui va. Non decide più quali luoghi nascono: il segno `far` dei luoghi è tolto.
- **ADR-0247** (il riuso e il tetto orario). Resta: le strutture del mondo si vestono di nuovo col seme del luogo (`reuseSeed`), la taglia
  più vicina, l'unicità; «Strutture nuove all'ora» ferma i programmi nuovi dello Scultore (le strutture dei ruoli, le tipologie, le masse, i
  vani). Non c'è più: l'elenco delle strutture del mondo nel prompt del Cartografo, lo schema che oltre il tetto lascia passare solo quelle,
  l'invito a un concetto nuovo ogni dieci piani (`FRESH_EVERY`).
- **ADR-0231** (il luogo che il budget ferma) non ha più oggetto: nessun luogo aspetta il budget.

## Alternative scartate

- **Tenere il Cartografo per i luoghi «importanti»** (il primo di una regione, quello di una promessa): due vie di nuovo, e lo stesso luogo
  diverso online e offline; ciò che è importante lo dice la libreria (la regione, la promessa, la struttura unica), e il compositore lo posa.
- **Tenere la quota al minuto come freno in molti**: frenava un costo che non c'è più; il tempo di una composizione (34-96 ms, ADR-0344) lo
  regge il mondo tre luoghi alla volta, come prima.
- **Una carta a costo zero per ogni luogo composto** (risposta 4 B): una carta dice chi ha pagato un contenuto.
- **Chiedere il quartiere alla composizione del primo luogo**: una chiamata dentro la nascita di un luogo, cioè la via che si toglie.

## Conseguenze

- Online i luoghi nascono senza attesa e senza chiamate; ciò che si spende va alla libreria, entro un tetto che si legge in un numero.
  Misurato nel browser su una copia di `neapolis` coi modelli di Google (4/12): il luogo sotto i piedi composto in 0,4-0,7 s dal salto, i 35
  caricati in 5 s, nessuna chiamata per luogo; l'arricchimento ha scritto i 12 contenuti dell'ora (pesi, 48 nomi, tre famiglie, tre interni
  per ruolo) in un minuto e mezzo per 0,07 $; il resto della sessione (0,28 $ in tutto) sono i modelli di tre strutture dei luoghi di prima.
- Un mondo con poca libreria è più spoglio online come lo era offline: senza riserva niente gente nei luoghi nuovi, senza nomi il nome della
  regione. Lo colma l'arricchimento mentre si gioca e, per gli universi di prima, il giro del generatore (L11).
- Si perde ciò che solo il Cartografo metteva in un luogo: le cose nelle enclavi, sul fondale e in cantina (`where: enclave | underwater |
  under`), le cose nominate a terra, il nome di un'isola scritto col suo primo luogo (resta il nome della riserva, genere `island`: senza,
  l'isola non ha nome), la struttura Gargantuesca chiesta a un luogo, che prendeva il lotto di un blocco (il compositore offre solo ciò che il
  lotto del luogo regge: i blocchi restano dei complessi). I piani di prima le tengono, e il codice che le posa resta.
- Valmora senza la sua Genesi (`?skip`, i test) ha solo la libreria del seme: i luoghi si chiamano come il loro ambiente e non hanno gente,
  finché nessuno scrive le riserve. La Genesi dei modelli locali le scrive, come ogni Genesi.
- Trovato per strada, non corretto qui: nella rete di un luogo aspro con molte rampe (un bosco composto del Far West, diciotto rampe) una rampa
  fatta dopo può rialzare le caselle di una fatta prima; la raggiungibilità è calcolata sui livelli finali e la regola 10 regge, ma l'elenco
  `Network.ramps` tiene il percorso vecchio (`tests/acqua-rete-passo.test.ts` lo conta). E i nomi delle terre comuni della riserva sono dati
  anche sui pianeti di un mondo del vuoto.
- I test che contavano sui piani del Cartografo finto compongono, o cambiano il piano composto nel punto in cui il Cartografo finto rispondeva
  (`composing`, `withBakery`, `withCellarHouse` in `tests/world.ts`), o posano a mano ciò che provano.
- Kernel 0.13.35: il formato dei piani non cambia, gli universi restano buoni; nessun campo nuovo su disco né sul filo.
- Sicurezza: nessuna superficie nuova (nessuna rotta, nessuna API Lua, nessun campo al client; una chiamata in meno fra ciò che un
  viandante può far fare al mondo camminando, regola 8e).
