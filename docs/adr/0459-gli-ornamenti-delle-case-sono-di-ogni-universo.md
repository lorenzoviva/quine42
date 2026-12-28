# ADR-0459 — Gli ornamenti delle case sono di ogni universo, e la richiesta di una casa ne nomina due o tre

Data: 2026-12-28 · Stato: accettato (task T836) · Riferimenti: ADR-0450 (gli arredi all'aperto di ogni universo: la stessa forma e la stessa strada), ADR-0182
e ADR-0241 (le parti del seme), ADR-0239 (lo Scultore a specialità), ADR-0318 (gli ornamenti delle facciate dei complessi), ADR-0367 (lo stile di ogni
edificio), ADR-0377 (la Media dal metro), ADR-0415 (prima nel seme, poi nel kernel), ADR-0417 (il Contratto); note dell'autore sulla run 5
(`docs/userchats/to-do-2026-12-26.md`)

## Contesto

L'autore, dopo la run 5: a `orichalcum` i complessi sono molto belli, le case singole hanno il camino e poco altro di steampunk («tubi, orologi, cappelle,
ciminiere»). Nei complessi quei segni ci sono perché la tipologia li dice (`stacks`, `clock`, `gears`, `pipes`). Alle case dei lotti piccoli e alle strutture
scolpite nessuno li chiedeva: la sezione del Capomastro nomina il comignolo, e la guida di stile frena («accenti rari», «gli ingranaggi sono pochi e grandi»).
E una casa Media aveva un seme solo nel mondo: la casa comune, che veste ogni lotto sotto 7, era la stessa in tutta la via.

## Decisione

1. **L'elenco è dell'universo**: `world/ornaments.json`, da quattro a otto segni, ognuno con la chiave, il nome nella lingua del mondo, l'aspetto con la sua grandezza
   per lo Scultore, dove sta (`roof`, `front`, `wall`, `corner`, `foot`), quali edifici lo portano (`dwelling`, `public`), il peso, se vuole un edificio dalla Grande in
   su (`large`), la parte della libreria che lo fa (`part`). `src/kernel/ornaments.ts`, puro. Li legge solo chi scolpisce e chi giudica: a un client il file non arriva.
2. **Lo scrive l'Artista nelle stesse risposte degli arredi**: con la guida di stile alla Genesi (`genesis.style`, campo `ornaments`), e per un universo già nato con
   `library.props`: insieme all'elenco degli arredi se manca anche quello, da soli se quello c'è (`props:ornaments`), una volta, solo con la generazione differita. Un elenco che
   non regge torna una volta coi motivi; la seconda volta restano quelli da cui parte la sua epoca, e una mancanza. Ognuno dei due elenchi vale per sé.
3. **Nel seme un punto di partenza per tema** (`world.settings → ornaments`, e `own` per un tema scritto a mano): esempio nella richiesta e ripiego.
4. **La richiesta di una casa ne nomina due, tre dalla Grande in su** (`ornamentsFor`), solo per la classe `structure`: estratti per peso da chi è quell'edificio (l'id del suo
   modello), su parti diverse della casa, fra quelli che il suo genere regge. Il kernel sa solo se ci si abita e quanto è grande; che una cappella non abbia
   una caldaia lo decide lo Scultore, a cui la richiesta dice di lasciar fuori ciò che quell'edificio non avrebbe. Si estraggono in un punto solo (`sculpt`), così vale per ogni strada
   che chiede una casa, e l'Artista che la giudica legge gli stessi segni. La grandezza è detta in voxel della sua scatola (`signMeasure`: una casella, o una parte del lato della casa): a parole sole il primo comignolo era largo due voxel.
5. **Il giudizio resta quello di sempre** (un voto, i problemi, i consigli), con una frase in più dove i segni ci sono: da lontano si dice di che mondo è la casa? Un
   segno perso nei particolari è un problema, e troppi anche. La guida resta sopra: i segni sono pochi, grandi, coi colori della guida.
6. **Un segno che non c'è si dice** (`signsLacking`): nella prova coi modelli veri un'officina aveva l'orologio e la caldaia nel programma, e le loro regole non trovavano posto: nessuno
   lo diceva, e la foto era di una casa nuda. Il nome dei colori di un segno comincia con la sua parola (o sono le lettere della sua parte): su ciò che regge i controlli
   il kernel cerca ognuno, al seme 1 e al 2, e ciò che non compare, o è più piccolo di quanto chiesto, torna allo Scultore coi nodi che non hanno mai trovato niente, finché ci sono tentativi.
7. **Una via non è fatta di copie**: la richiesta dice che le case di una via sono i semi del programma, e che ogni seme li porta tutti, o tutti meno uno, non sempre negli stessi posti. E
   una struttura Media appena scolpita tiene nel mondo tanti semi quanti ne passano i controlli, fino a quattro, in fila dal primo, se uno è un'altra casa (`SculptResult.seeds`,
   `ModelInfo.seeds`); un secondo seme che non regge torna anche lui allo Scultore, finché ci sono tentativi. Le case già scolpite restano com'erano.
8. **Tre parti del seme** (`part-chimney`, `part-pipe`, `part-clock`): il comignolo col cappello che scende dal punto segnato fino a un tetto di qualunque pendenza, il tubo
   con una flangia ogni otto celle, l'orologio in due misure. La voce dell'indice le dice `ornament`: la richiesta le offre solo quando uno dei segni la nomina, dopo quelle in cui si vive, così il
   tetto di otto non toglie mai una scala per un comignolo; e nessun'altra richiesta cresce.

## Alternative scartate

- **Un campo in più in `world/props.json`**: un arredo è una cosa del mondo, che si vede col suo nome e arriva ai client; un ornamento è una parola fra l'Artista e lo Scultore.
- **Le parole del concetto per dire chi regge che cosa** («cappella», «officina»): un vocabolario di un mondo nel kernel, contro ADR-0415.
- **Una sezione nel prompt del Capomastro**: uguale per tutti i mondi, e a ogni chiamata.
- **Il kernel che posa gli ornamenti sulla casa finita**, come nei complessi: non sa dov'è una facciata libera in un programma qualunque, e ogni ornamento sarebbe suo.
- **Rifiutare una casa senza i suoi segni**: una casa senza segni è una casa; dopo i tentativi entra la prima che regge.

## Conseguenze

- `genesis.style` risponde circa 700 token in più, `library.props` anche; la richiesta di una casa cresce di 450-550 token, più 150-200 per ogni parte nominata (`costi.md`).
- La prova coi modelli veri su sei case (`docs/catture/T836/README.md`): alla cieca il mondo si riconosce di più in cinque su sei, di un punto in media; il voto di qualità non sale; i token in uscita
  crescono di tre quinti.
- Una casa Media nuova costa fino a quattro forme invece di una, condivise da tutte le istanze.
- Sicurezza: nessuna superficie nuova. `world/ornaments.json` è un percorso del Concilio scritto solo dai due compiti (`writes`), passa dal validatore (testi piani, valori
  chiusi, tetti) e dalla quarta parete sul nome; non esce verso i client (regola 8f); il testo di un viandante non ci entra mai.
