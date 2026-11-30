# ADR-0317 — Il sottosuolo per universo: le premesse dei sottosuoli, aurora e lo steampunk, l'Architetto che scrive il sottosuolo della sua massa

- **Stato**: accettato
- **Data**: 2026-11-30
- **Task**: T614 (U4 della catena dello studio [`docs/design/sottosuolo-a-blocchi.md`](../design/sottosuolo-a-blocchi.md), § 7; D4 **A** e D5 **A**
  di T598: ogni ambientazione con le sue premesse, `neapolis` prima; la massa del sottosuolo come quella di sopra, M4/ADR-0301)
- **Estende**: ADR-0314 (il sottosuolo del complesso), ADR-0316 (le reti del sottosuolo del mondo), ADR-0306 (il set del sottosuolo), ADR-0301
  (le masse scritte dall'Architetto), ADR-0305 (la scala a pioli)

## Contesto

Con ADR-0314 e ADR-0316 solo `neapolis` aveva il sottosuolo (cantine, fogne, metropolitana): `aurora` e lo steampunk non avevano né il set né
il programma, e le reti del mondo erano offerte a ogni complesso col sottosuolo, qualunque fosse l'universo. Lo studio (D4 A) vuole ogni
ambientazione con le sue premesse (`aurora` cantine e cripte, lo steampunk fogne e gallerie del vapore) e (D5 A) l'Architetto che alla Genesi
scrive il sottosuolo del suo universo entro quelle premesse, come la massa di sopra, col kernel che lo prova.

## Decisione

1. **Le premesse dei sottosuoli sono dati del modulo** (`underPremises` accanto a `under`, `UnderPremises` e `underPremisesErrors` in
   `src/kernel/complex.ts`): `nets`, le reti che i programmi del sottosuolo dell'universo **possono** scavare (`cellar`, `sewer`, `metro`:
   mai un'altra; non quelle che devono), e `cellars`, la quota dei nuclei del pian terreno che scendono a una cantina, in media sui semi di
   prova. Il seme (`UNDER_PREMISES` di `tools/bricks/massings.ts`): `neapolis` tutte e tre, almeno 0,4; `aurora` le cantine, almeno metà;
   lo steampunk le fogne e la metropolitana (le gallerie del vapore), niente cantine. Non vanno ai client (regola 8f: non sono nell'elenco).
2. **I set e i programmi del seme** (`tools/bricks/under.ts`, `undermassing.ts`): `aurora` la terra, le cantine di pietra e le **cripte**, lo
   stesso vano con un pilastro e la volta a crociera, le stesse facce e il ruolo della cantina (`C`), tirate dal loro peso (0,5: circa un vano
   su tre; il tag nuovo `crypt` di `UNDER_TAGS`), la scala della cantina; niente fogne né metropolitana. Lo steampunk le fogne di mattoni col
   tubo del vapore, il tombino coi pioli, la scala di servizio e le **gallerie del vapore** sulle lettere della metropolitana (mattoni scuri,
   tubi di rame, la banchina di assi), niente cantine. I programmi sono quelli di `neapolis` con le reti dell'ambientazione (`UnderNets`); quelli
   di `neapolis` non cambiano. Il tombino dello steampunk si sale per la scala a pioli di ADR-0305 come quello di `neapolis`.
3. **Il mondo offre solo le reti che il set scava** (`underNetsOf`, `askWithin` in `src/kernel/complexunder.ts`): dal pezzo del mondo
   (`Kernel.complexPiece`) e dalla richiesta di `buildComplex` (anche senza pezzo) si tolgono le fogne se il set non ha una fogna (`W`) e la
   metropolitana se non ha una galleria (`G`), con le cuciture e le rinunce loro: `aurora` non rinuncia a ciò che non ha mai avuto, e il suo
   pezzo è `s0m-`. Lo si legge dal set, che arriva anche ai client: il mondo e lo specchio calcolano lo stesso id del modello.
4. **Il nucleo di una casa di due piani scende** (`UnderCore.segment`): sotto la cima della sua scala (il tassello `turret` del set, nessun
   segmento di un piano da copiare) il giunto fa del segmento del pian terreno quello di un piano **del set**, nel verso del nucleo, se il set
   ne ha uno aperto in basso. Così le case di `aurora`, quasi tutte di due piani, hanno la cantina; i nuclei con un piano sopra copiano quello,
   come prima. Due controlli del set restano solo dove servono: sopra lo strato −1 c'è la superficie, quindi una scala del sottosuolo aperta in
   alto non chiede un tassello suo sopra; l'angolo di una stanza lo chiede solo un set con lati aperti dentro (le fogne e le gallerie no).
5. **Il collaudo di un sottosuolo** (`proveUnder` in `src/kernel/massing.ts`, `UNDER_PROOF_SEEDS` 1-3): il complesso tessuto intero col
   programma, le reti del mondo offerte tutte (`proofAsk`); a ogni seme il sottosuolo c'è (si tesse, il cammino arriva in ogni vano dove un
   corpo sta, regge la regola delle cantine: `ComplexInfo.underProblem` assente), qualcosa è scavato almeno a un seme, nessuna rete fuori dalle
   premesse, la quota delle cantine nel suo limite. Ciò che il programma ha scavato a ogni seme lo dice `ComplexInfo.underDug`.
6. **L'Architetto scrive il sottosuolo della sua massa** (`genesis.under`, `src/kernel/agents/undermassing.ts`, `writeUnder`): alla Genesi,
   dopo la massa del lotto (ADR-0301), dove il modulo ha il set del sottosuolo, una chiamata dello Scultore delle strutture con la specialità
   `architect` e la guida `prompts/agents/sculptor/under.md`: la massa appena scritta, la griglia che il kernel prepara e le sue lettere, le
   lettere del sottosuolo, come stanno una scala e una cantina, le premesse, un programma del modulo come esempio. Ciò che non regge torna una
   volta col motivo e le misure; quello che regge entra nella massa (`under`, `massings/under-<nome>.xml`) nel commit della Genesi; due risposte
   che non reggono lasciano la massa senza sottosuolo, con la mancanza. I modelli locali scrivono il campione (`sampleUnder`: le reti delle
   premesse, la cantina sotto ogni nucleo che scende). Una riga nuova in `CENSUS`, non regolabile come la massa; il compito è delle carte della
   Genesi.
7. Kernel **0.13.5** e `COMPLEX_VERSION` 6: campi facoltativi nuovi (`underPremises`, il tag `crypt`), i moduli del seme che gli universi
   della 0.13 prendono al caricamento; le forme dei complessi si rifanno una volta (il giunto del nucleo sotto la cima).

## Conseguenze

- `aurora` ha cantine e cripte sotto le case dei suoi lotti e dei suoi blocchi (sei semi del blocco: 2-5 cantine dove ci sono nuclei, tutte
  raggiunte); lo steampunk fogne con la scala di servizio e i tombini sui lotti, e sotto un blocco la galleria del vapore con la stazione. Il
  programma del lotto di `neapolis` (`insulae`) di rado scava la fogna sui semi di prova: i palazzi accostati al vicolo non lasciano posto alla
  bocca, com'era (le premesse ammettono la rete, non la vogliono).
- Una Genesi di un mondo con un set del sottosuolo costa una chiamata in più all'Architetto e un collaudo di 3-6 s per risposta (tre complessi
  del lotto tessuti interi).
- Le cripte non sono sotto una chiesa (`aurora` non ne ha una tipologia): sono l'aspetto di una parte delle cantine. Le persone non scendono,
  lo Scenografo non arreda ancora le cantine, il colore della terra scritta è del set: come in ADR-0314.
- Sicurezza: nessuna superficie nuova (un campo di manifest con la forma controllata, un programma MarkovJunior nei tetti del motore, niente a
  Lua né al server; le premesse non vanno ai client).
- I test: `tests/sottosuolo-universi.test.ts`; `tests/massing.test.ts` (la Genesi).
