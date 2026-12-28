# Le fasi e gli step di QUINE42

Come si divide lo sviluppo (ADR-0128). Il testo dell'autore è in [`userchats/to-do-2026-11-04.md`](userchats/to-do-2026-11-04.md), «Fasi dello sviluppo»: le
fasi sono quelle pianificate oggi e **possono cambiare in corso d'opera** (il 10/11 l'autore le ha portate a sei: due beta, una fase di raffinamento e la produzione in fondo, [`userchats/to-do-2026-11-10.md`](userchats/to-do-2026-11-10.md)). Le parole sono nel [glossario](glossario.md#lo-sviluppo).

- **Fase**: un tratto dello sviluppo con un traguardo che si vede da fuori. Sono sei.
- **Step**: il raggiungimento di un obiettivo condiviso tra task, per esempio «step 25: aggiungere il suono al gioco». Non è più una tappa del piano, come erano gli step fino al 9.

## Le sei fasi

Siamo nella **Fase I**. Il criterio della Fase I l'ha approvato l'autore il 04/11; quelli delle altre cinque sono ricavati da ciò che l'autore ha scritto. Il criterio lo può cambiare solo lui, ed è sempre lui a dire finita una fase.

### Fase I: il kernel 1.0.0 della closed beta

L'autore: l'implementazione del kernel della beta, divisa in step. Il 02/12 l'autore ha detto le versioni per fase (ADR-0330): la closed beta è la `1.0.0`, la open beta la `2.0.0`, il rilascio la `3.0.0`, salvo eccezioni; il «kernel 0.9.0» del criterio di prima è diventato la `1.0.0`, perché il contratto era già salito oltre il `9` (la salita è di T401). La guida dei beta tester si scrive alla fine di questa fase, prima della Fase II.

**Finita quando:**

1. Tutti gli step di Fase I nella tabella sono `raggiunto`, oppure l'autore li ha spostati a un'altra fase.
2. Il server di beta è acceso: un universo multigiocatore giocato da due browser veri (T45f, l'ultimo passo della fase: per scelta dell'autore parte quando il resto è finito).
3. I quattro universi vanilla sono generati e ci si cammina senza errori (T153).
4. `npm run sicurezza:prove` passa contro il server di beta, e nel registro non resta aperta una voce con cui un tester possa toccare i crediti di altri, il server o la chiave.
5. Ciò che T183 trova mancare al kernel e che non entrerebbe senza wipe è deciso: dentro la 1.0.0 oppure rimandato sapendo cosa costa, perché un wipe degli universi ufficiali costa molto. Con il versionamento (ADR-0136) «senza wipe» vuol dire «nella stessa `X.Y`»: ciò che cambia il contratto dopo la 1.0.0 la porta a 1.1.0, 1.2.0 e così via (l'era sale solo con la fase di pubblicazione, ADR-0330), e gli universi della beta restano sul server della loro versione.
6. Il registro di ciò che il Concilio non riesce a fare è acceso (T238): senza, la Fase III non ha da dove partire.
7. Un viandante nuovo ha seguito i due file della guida sul server di beta, e ogni passo torna (T237).
8. `package.json`, `KERNEL_VERSION` (`src/kernel/version.ts`) e `universe.json → kernel` del seme dicono `1.0.0` (il 14/11 `0.7.4`, il 02/12 `0.13.14`: `Z` sale a ogni task che cambia il kernel, `Y` a ogni contratto nuovo, ADR-0136; `X` con la fase di pubblicazione, ADR-0330) e quel commit ha un tag.

### Fase II: la closed beta (kernel 1.x)

L'autore: una decina di persone fidate, suoi amici e lui stesso, non pagati («non è il classico beta testing noioso»); serve a raccogliere i requisiti del kernel nuovo. Lui dà 5 € di crediti a testa e genera a sue spese gli universi vanilla. Con la guida i tester sanno che si prenota il turno per non sovraccaricare i server, che si può giocare insieme nella stessa sessione senza esagerare con quelle a molti, e tutti i limiti del server di beta con cui potrebbero frustrarsi. Una parte dei crediti è per esplorare; un secondo file spiega la corona e sblocca l'altra, così provano tutto anche se non capiscono come uscire dal tappeto. Le decisioni prese dopo sono in T236 (2 € + 3 €, a mano); calendario e comunicazioni stanno fuori dal repository.

**Finita quando:** i tester hanno provato le due parti e il multigiocatore, e il rapporto del registro di T238 con i commenti che l'autore porta in chat è diventato l'elenco dei requisiti del kernel 2.0.0. Alla fine di questa fase si fa la landing nuova (step 35).

### Fase III: il kernel 2.0.0 della open beta

L'autore: occorre individuare le funzionalità che il Concilio non riesce a implementare nel gioco simulato durante le sessioni, che le chiedano i giocatori o che nascano dal Concilio stesso. Le quattro lingue (italiano, inglese, francese, spagnolo) sono l'ultimissima operazione di questa fase.

**Finita quando:** l'elenco dei requisiti è fatto o rimandato per scelta dell'autore, il gioco è nelle quattro lingue e `package.json` dice `2.0.0` (l'era della open beta, ADR-0330; durante la fase il contratto sale ancora di `Y` dentro l'era `1`). Gli step di questa fase, a parte quelli in tabella, nascono dall'elenco della Fase II.

### Fase IV: la open beta

Il kernel è dell'era `2` (ADR-0330). L'autore (10/11): il rilascio della open beta al posto della produzione. Si coinvolgono la community dei giocatori e quella degli sviluppatori, e i fornitori esterni li pagano direttamente i giocatori: per i modelli OpenRouter, per l'hosting un servizio esterno (RunPod, Vast.ai, Railway) **e anche** il self-hosting. Nessun pagamento passa dall'autore: niente Stripe vero e commissione a 0 (oggi non apre una partita IVA, essendo lavoratore dipendente). La veste del sito si sceglie entro la Fase VI: in questa fase il sito ha la scelta delle vesti con il contatore (T287). Il piano di lancio di T240 (concorrenti, canali, Boa Lodger) vale per questa uscita, tolto ciò che riguarda i pagamenti.

**Finita quando:** il sito è pubblico, un giocatore gioca con la sua chiave o il suo account OpenRouter, un mondo gira su un hosting esterno e uno in self-hosting seguendo la guida, il contatore delle vesti è acceso e il post del lancio con il link è uscito.

### Fase V: l'analisi e il raffinamento del kernel

L'autore (10/11): un'altra fase di analisi e raffinamento del kernel, dopo la open beta. Qui si progetta anche il valore delle carte (chi ha generato contenuti di qualità ne è ricompensato) e il prezzo della produzione.

**Finita quando:** lo dice l'autore; gli step nascono da ciò che la open beta ha mostrato.

### Fase VI: la produzione (kernel 3.0.0)

L'autore: il rilascio che monetizza, con i pagamenti Stripe e il valore delle carte; il costo cresce per i margini, e chi ha contribuito ai contenuti ne riceve una parte. La veste del sito è scelta. Prima: la partita IVA e i dati nel piè di pagina (D35, D3.4).

**Finita quando:** i pagamenti Stripe sono veri e non più in prova, il valore delle carte è acceso e `package.json` dice `3.0.0` (l'era del rilascio, ADR-0330; la Fase V resta nell'era `2`). Che cosa viene dopo non è ancora detto.

## Le regole della tabella

- **Un numero non cambia mai.** Uno step nuovo prende il primo numero libero, qualunque sia la sua fase: la numerazione non è un calendario (il 26 e il 27 sono arrivati in gran parte prima del 25). Uno step può cambiare fase.
- **Ogni task sta in una sola riga.** Chi pianifica un task che serve a uno step lo scrive qui nello stesso commit; un task che non serve a nessun obiettivo può non avere step.
- **La colonna `task` è un elenco di id separati da spazi**, senza intervalli: `pipeline.mjs step --da-tabella` la legge così e ne copia il numero nella riga `- Step:` di ogni task del backlog (T231). Un altro testo nella colonna, o un id in due righe, ferma il comando prima che scriva.
- **Step nel backlog**: ogni task sta in una sola riga della tabella, il numero di uno step non cambia; `pipeline.mjs step` ne copia il numero nella riga `- Step:` del backlog e priorizza uno step (T231).
- **`stato`** è uno di: `raggiunto` (i suoi task sono finiti e l'obiettivo si vede), `in corso` (almeno un task è fatto o in corso), `da fare`, `in attesa` (aspetta l'autore o un'altra fase).
- **Gli step da 1 a 9 sono quelli di prima**, riletti come obiettivi: 1-8 dalle chat archiviate ([`archivio/1-thread-unico/userchats/`](archivio/1-thread-unico/userchats/), [`archivio/2-step/userchats/`](archivio/2-step/userchats/)), e non hanno task perché il backlog non c'era. La chat `step0.md` è la creazione del progetto, prima del conto. I riferimenti a «step 8.2B» e simili negli ADR e nei commenti restano com'erano e indicano quelle sessioni.

## Gli step

| step | obiettivo | fase | stato | task |
|---|---|---|---|---|
| 1 | Il primo mondo: non tutto è rune, le mappe vengono da un modulo | I | raggiunto | — |
| 2 | Il mondo lo scrive Google Gemini | I | raggiunto | — |
| 3 | Luoghi senza cuciture e percorribili, pieni di contenuti | I | raggiunto | — |
| 4 | Si può chiedere qualunque azione: «Altro…», effetti, una runa per casella, magia | I | raggiunto | — |
| 5 | Rune come oggetti e frase, mana, regole dal Concilio, società degli NPC | I | raggiunto | — |
| 6 | Il mondo cresce e vive: due repository, atlante, vita degli NPC, corona come studio | I | raggiunto | — |
| 7 | Due tavoli: il Concilio è il Dungeon Master, niente meta-gioco, meccaniche nuove | I | raggiunto | — |
| 8 | Ciò che porta al 3D: menu delle caselle, pannelli, MarkovJunior provato e costi misurati | I | raggiunto | — |
| 9 | Il gioco è in 3D: ogni aspetto è un programma MarkovJunior | I | raggiunto | T01 T02 T03 T04 T05 T06 |
| 10 | Il mondo è coerente: canone, lessico, società, trame, grafo | I | raggiunto | T07 T08 T09 T10 T11 T12 T13 T65 |
| 11 | Il 3D si guarda bene: voxel luminosi e camera che gira | I | raggiunto | T14 T15 T55 |
| 12 | Il terreno ha altezze, mare e acqua che scorre | I | raggiunto | T16 T17 T51 T51b T57c |
| 13 | Le strutture hanno piani, scale, taglie, sotterranei; si salta | I | raggiunto | T52a T52b T53a T53b T54 T56a T56b T70 T92 T94 T412 T415 T416 T417 T418 T419 |
| 14 | Le rune sono codice: sequenze, effetti, rune nuove dal Concilio | I | raggiunto | T57 T57b T99 T115 T143 |
| 15 | La corona è uno studio abitato, dentro e fuori, visibile solo fuori dal tappeto | I | raggiunto | T18 T19 T20 T21 T22 T23 T24 T25 T26 T27 T28 T31 T32 T46 T47a T47b T48 T49 T50 T58a T58b T60 T63 T64 T113 T217 T218 T219 T220 T226 |
| 16 | Il gioco si chiama QUINE42 e si fa vedere | I | raggiunto | T59 T30 T141 |
| 17 | Si gioca in molti: kernel sul server, client sottile, master, tra viandanti, profilo | I | raggiunto | T29 T33 T34 T35 T36 T37 T38 T39 T39b T40 T41 T42 T42a T42b T42c T42d T42e T42f T43 T43a T43b T43c T44 T44a T44c T168 |
| 18 | Chi gioca ha un account e paga ciò che consuma: crediti, coefficienti, eredità, lobby, Stripe | I | raggiunto | T44b T45 T45a T45b T45c T45d T45e T75 T76 T77 T78 T79 T80 T93 |
| 19 | La pipeline porta avanti il lavoro da sola | I | raggiunto | T61 T62 T69 T71 T72 T81 T82 T83 T84 T85 T86 T87 T90 T96 T111 T118 T138 T208 |
| 20 | Il Concilio lavora anche sugli abbonamenti, con la coda | I | raggiunto | T68 T68a T68b T68c T73 T74 |
| 21 | Il sito: landing, profilo, sessioni, carte, crediti, tema | I | raggiunto | T97 T100 T101 T102 T103 T104 T105 T106 T107 T108 T109 T110 T112 T114 T116 T119 T135 T139 T186 |
| 22 | Si può mettere in rete: vulnerabilità chiuse, mondi isolati, server di produzione | I | raggiunto | T117 T120 T121 T122 T123 T124 T125 T126 T127 T128 T129 T130 T131 T132 T133 T134 T136 T137 T140 T142 T144 T145 T146 T147 T149 T150 T159 T165 T166 T167 T169 T170 T171 T172 |
| 23 | MarkovJunior si scrive e si legge a mano: l'editor del laboratorio (l'altro T59, vedi sotto) e la traccia in testo | I | raggiunto | T179 T206 |
| 24 | Un nome per ogni concetto, documenti in ordine | I | raggiunto | T66 T67 T178 T187 T188 T189 T190 T191 T192 T193 T194 T195 T196 T197 T198 T199 T200 T201 T202 T203 T204 T205 |
| 25 | Aggiungere il suono al gioco | I | raggiunto | T221 T222 T223 T224 T225 T227 T228 |
| 26 | L'Attore interpreta gli individui, se il master lo accende | I | raggiunto | T157 T158 T229 |
| 27 | Regge: test stabili e più veloci, cache delle forme, memoria, disco, git, prestazioni misurate | I | raggiunto | T91 T95 T148 T151 T160 T161 T162 T163 T164 T174 T175 T176 T177 T209 T210 T211 T212 T213 T214 T215 T216 |
| 28 | Si parla del lavoro per fasi, step e titoli dei task | I | raggiunto | T230 T231 T246 |
| 29 | La grafica a cartone | I | raggiunto | T89 T89a T89b T89c T89d T89e T98 |
| 30 | Lo Scultore scolpisce strutture con un metodo misurato sul banco | I | raggiunto | T154 T155 T173 T180 T181 T182 T258 T259 T156 T303 T313 T333 T334 T335 T336 T337 T338 T339 T340 T341 T342 T343 T344 T346 T354 T355 T356 T359 T370 T371 T391 T408 T397 T398 T407 T409 T410 T413 T414 T420 T434 |
| 31 | Quattro ambientazioni, generate senza browser dai crediti che avanzano | I | in corso | T152 T153 T207 T88 T411 T433 T435 T436 T454 T455 |
| 32 | Il kernel regge mesi di vita, e gli NPC agiscono davvero | I | raggiunto | T183 T245 T260 T261 T262 T263 T245a T245b T245c T245d T245e T245f T274 T280 T297 T298 T299 T300 T302 T312 T317 T319 T320 T321 |
| 33 | Il rapporto aureo in HUD, pannelli e in ciò che si genera da qui in poi | I | raggiunto | T241 T242 |
| 34 | Pronti per la beta: server, guida, notizie, home, consumo in lobby, registro dei fallimenti del Concilio | I | in corso | T45f T232 T234 T236 T237 T238 T243 T244 T247 T248 T249 T250 T251 T252 T265 T283 T284 T285 T286 T311 T316 T315 T400 T401 T457 T487 T488 T489 T495 T496 |
| 35 | Il sito è il launcher del gioco | II | in attesa | T233 T235 |
| 36 | Il gioco in quattro lingue | III | in attesa | T239 |
| 37 | Altri universi: spazio, pirati, cowboy | III | in corso | T184 T185 T278 T432 T437 T438 T439 T440 T441 T442 T443 T444 T445 T446 T447 T448 T449 T450 T451 T452 T453 |
| 38 | Il lancio | IV | in attesa | T240 T378 T287 |
| 39 | Gli NPC decidono e invecchiano | III | in attesa | T326 T327 T245g T245h T245i |
| 40 | Gli oggetti si vedono: in mano, addosso, sui mobili; i mobili si spostano | I | raggiunto | T288 T289 T290 T291 T292 T301 T353 |
| 41 | I giocatori modificano le carte nei laboratori; le carte passano da un universo all'altro prima della Genesi | I | raggiunto | T293 T294 T295 T296 |
| 42 | L'inglese è la lingua interna: chi apre il repository lo legge | I | raggiunto | T306 T307a T314 T307b T308a T308b T309 T310 T310b T318 T328 |
| 43 | La open beta: i giocatori pagano OpenRouter e l'hosting, anche in self-hosting | IV | in corso | T345 T347 T361 T362 T363 T364 T365 T366 T367 T368 T369 T372 T373 T374 T375 T376 T377 T380 T382 T379 T381 T383 T387 T388 T389 T390 T393 |
| 44 | Gli Scultori specializzati: prompt per classe, esempi, pezzi condivisi per universo | III | in corso | T458 T467 T468 T469 T470 T471 T472 T473 T490 T491 T497 T498 T500 T525 T526 T527 T528 T529 T530 T531 T532 T533 T534 T535 T536 T537 T538 T539 T557 T559 T568 T591 T592 T593 T594 T595 T596 T597 T598 T610 T611 T612 T613 T614 T846 |
| 45 | Il terreno in tre dimensioni: strati, montagne, fondali, la regola 10 rivista, automi cellulari | III | in corso | T459 T474 T475 T476 T477 T478 T479 T480 T481 T482 T483 T484 T485 T486 T503 T504 T505 T506 T509 T545 T546 T547 T548 T549 T550 T551 T552 T553 |
| 46 | Prima nel seme e nell'universo, poi nel kernel: il Contratto verificato, le primitive di T183, il dominio fuori dal pavimento, il Concilio che evolve | I | raggiunto | T768 T769 T771 T772 T773 T774 T775 T776 T777 T778 T779 T780 T781 T782 T783 T784 T785 T786 T787 T788 T789 T790 T791 T792 T793 T795 T803 T804 T805 T806 T813 T817 T823 T824 T827 T854 T855 T856 |
| 47 | I mondi visti da vicino: mezzi, pose, arredi, castelli e testi secondo le note della run 5, e i sei universi rifatti dal seme di oggi | I | in corso | T828 T829 T830 T831 T832 T833 T834 T835 T836 T837 T838 T839 T840 T841 T842 T844 T845 T850 T851 T852 T853 T857 |

La Fase II non ha ancora uno step per la beta stessa e la Fase III non ha quelli dei requisiti: uno step si apre quando ha dei task.

**Due task hanno lo stesso numero.** Nel backlog ci sono due blocchi `T59`: «Da Rune a QUINE42» (il primo, quello che dà `pipeline.mjs dossier T59`, nello step 16) e «Laboratorio: editor per modelli MarkovJunior» (obiettivo dello step 23). Un id può stare in una sola riga, quindi sta nello step 16.
