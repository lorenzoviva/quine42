# ADR-0462 — L'Architetto scrive la grande opera di una terra: una risposta sola, col suo ruolo

Data: 2026-12-28 · Stato: accettato (task T846) · Riferimenti: ADR-0452 (il castello, la grande opera di una terra), ADR-0454 (gli impianti e gli ipogei del Concilio: la forma dei compiti), ADR-0301 e
ADR-0302 (la massa e le tipologie scritte dal Concilio), ADR-0395 (le planimetrie), ADR-0247 (le strutture nuove dell'ora), ADR-0350 (l'arricchimento), ADR-0415 e ADR-0417 (il confine, il Contratto)

## Contesto

Con ADR-0452 il kernel legge, prova e posa un quartiere con un ruolo, ma l'unico era il castello di `aurora`, disegnato a mano. Un mondo che vuole un santuario, un porto o la fortezza di un'altra
epoca non ce l'aveva, e il Contratto aveva dei campi (`role`, `typologies`, `wings`, `props`, `walk`, `entry`, `parapet`, `relief`, `cellar`) che nessun compito scriveva.

**Bastavano i compiti che c'erano?** No. `massing.write` scrive la massa di un quartiere di case: una tipologia tirata a sorte per edificio, le premesse delle case, nessuna lettera di muro, torre o porta;
`typology.forms` l'aspetto di un edificio in cui si vive, uno per volta, senza feritoie né ciò che cinge; `typology.plan` i piani di quella tipologia; `region.quarter` pesa ciò che c'è. Metterli in fila
sarebbe costato da sei a dodici chiamate per un'opera, e nessuna avrebbe visto l'insieme: i materiali, le altezze e le stanze di un santuario si decidono insieme.

## Decisione

1. **Due compiti dell'Architetto, uno per momento**: `genesis.works` (al più due opere) e `library.work` (il genere `works` del direttore). Una risposta sola per tutta l'opera. La manopola è quella dei luoghi
   (`chunks`), i tetti «Contenuti nuovi all'ora» e «Strutture nuove all'ora»; paga il mondo.
2. **Chi la chiede** (`Kernel.greatAsked`): una regione guidata da un ruolo (l'ambiente che lo dichiara, o la distribuzione, come in ADR-0452) che le premesse della sua ambientazione dicono e di cui il set non
   ha un'opera, dove un blocco o un lotto ci sta ancora. Una per ruolo: scritta, la hanno tutte le terre di quel ruolo, e la domanda non torna.
3. **Le premesse sono dell'autore, nel seme** (`workPremises` di ogni set): i ruoli, che cos'è un'opera così in quel mondo, `beside` (sta accanto a ciò che la sua terra disegna: un porto e la sua riva) e `land`
   (l'ha solo una terra: una chiesa promessa per nome resta una chiesa della libreria, non un secondo santuario). Difesa, culto e porto nei tre set. Mai `civic`, `craft` né `farm`: guidano terre troppo
   diverse, e a `neapolis` la stessa opera sarebbe andata nell'ospedale e nell'orto botanico.
4. **L'Architetto disegna la pianta, il kernel fa il resto** (regola 5). Il programma scrive solo il suolo, con lettere sue; `columns` dice che cosa sale su ognuna («HR», «iIW», «qkkT») e di quale edificio è. Il
   kernel aggiunge ciò che è uguale per ogni opera: lo strato degli edifici, le colonne alzate, gli id, i tipi di unità e i programmi dei piani dalle stanze che la risposta nomina, le premesse da ciò che misura.
5. **La prova** (`proveWorkSteps`): cento semi sulla pianta, a piedi dalla porta a ogni vano di ogni piano e su ogni camminatoio, con ogni edificio e ogni stanza presenti e almeno otto piante diverse; poi l'onda e il
   cammino del kernel sui voxel, a tre semi per un lotto e a due per un blocco. In passi: fra un seme e l'altro il mondo ha il suo turno. L'invalido torna una volta col motivo; due volte, nessuna opera e una
   mancanza: la terra resta come si compone senza.
6. **Mura, torri e porte in ogni set.** I tasselli della scala a chiocciola e del portone erano solo di `aurora`; ora li hanno `neapolis` e lo steampunk, con due programmi di piano. Entrano nell'onda solo
   dove una massa ha le loro lettere (`setFor`: quaranta motivi in più rallentavano di un quarto l'onda di ogni casa): i complessi di prima sono gli stessi, voxel per voxel, e `COMPLEX_VERSION` non si alza. Un mondo già nato li riceve con le premesse (`mergeWorks`).
7. **Al motore una cosa sola**: `opens: 'stair'` di un tipo di unità, la porta di una sala sul suolo aperto e di sopra sulla scala. Prima ce l'aveva solo un edificio con la corte. I tetti di un modulo salgono a 24
   tipologie, 16 masse, 48 unità e 48 piani: il castello e due opere scritte passavano le 16.

## Perché nel kernel

Autorità e invarianti: chi la può chiedere, la regola 10 su cento semi, i tetti, l'assemblaggio del modulo. Che cos'è un santuario o un porto, e come si disegna, sta nel seme (`workPremises`,
`prompts/agents/sculptor/work.md`).

## Alternative scartate

- **La tavolozza dall'Artista**, come per le tipologie: una chiamata in più a edificio; la guida di stile è nella richiesta, e la leggibilità la prova il validatore.
- **Il programma intero, simboli compresi**, come nel castello: metà del testo è uguale per ogni opera, ed è dove un modello sbaglia uno strato.
- **Un'opera del seme quando la risposta non regge**: non c'è, è la ragione del task; una fortezza al posto di un santuario sarebbe peggio di niente.
- **Lotto e blocco insieme**: due masse per un'opera, il doppio della risposta. Si chiede per il suolo più grande che la terra tiene; una terra dello stesso ruolo che non lo tiene resta senza.

## Conseguenze

- Prima risposta vera (abbonamento, Opus, una chiamata, 39 s, 17 927 token di richiesta e 3 422 di risposta): il santuario di Spigadoro di `aurora`, valido al primo colpo, cento semi su cento anche sui voxel. Ha un
  campanile, una chiesa a tre navate di vani, la casa dei custodi e un chiostro chiuso da un muro col camminatoio.
- Solo le ambientazioni con un set di complessi (medievale, moderna, steampunk) hanno grandi opere: le altre non hanno di che tesserle.
- Un'opera scritta cambia il manifest del set, quindi la chiave delle forme dei complessi del mondo, che si ritessono una volta: è ciò che già fa un quartiere nuovo.
- Il Referente non la chiede ancora per il master, e fuori dalle regioni nessuna contrada la chiede (la riceve, se il ruolo c'è già).
- Sicurezza: nessuna superficie nuova. I client ricevono `beside` e `land` coi quartieri; `workPremises` resta sul server. I testi passano dalla quarta parete, i programmi dai tetti che c'erano.
