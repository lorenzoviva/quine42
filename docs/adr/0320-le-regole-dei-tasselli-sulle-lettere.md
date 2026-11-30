# ADR-0320 — Le regole dei tasselli sulle lettere, prima dell'onda

- **Stato**: accettato
- **Data**: 2026-11-30
- **Task**: T634 (D3 B di D/T596: «le regole dei tasselli nel prompt dell'Architetto»)
- **Estende**: ADR-0315 (il motivo quando l'onda di una massa non si chiude), ADR-0304 (il torrino che si apre oltre `T`), ADR-0301 (le
  masse del Concilio e il loro collaudo)

## Contesto

La ricerca dei vani in contrasto (`waveWhy`, ADR-0315) ha trovato perché le masse della prova pagata (T596) cadevano con «le condizioni
iniziali sono contraddittorie»: regole dei tasselli che il prompt dell'Architetto non diceva. Come per il torrino (`turretErrors`,
ADR-0304), quelle che si leggono sulle lettere si possono dire prima dell'onda, vano per vano, in parole che l'Architetto sa usare, senza
tessere.

Le regole si leggono sulle facce dei tasselli dei tre set del seme (neapolis, aurora, steampunk), uguali in tutti: il pianerottolo del
nucleo (`nucleo-terra`, `nucleo-piano`, `nucleo-cima`) ha la porta (`D`) solo sul lato opposto alla rampa, come il torrino; una porta
incontra solo una porta o un passaggio aperto all'esterno, mai un muro né l'aria; il lato aperto di una stanza incontra solo un'altra
stanza; la cima di una stanza, di un portico e della cima del nucleo vuole un solaio sopra (`stacks`), e la tromba delle scale solo un
altro segmento; fra due edifici sempre muro (le maschere, `cellMasks`).

## Decisione

1. **`bayErrors`** (`src/kernel/massing.ts`), dopo il torrino, su ogni vano della massa di un seme:
   - **la porta del pianerottolo** (`q` `k` `j`): sul lato opposto alla sua rampa (`Q` `K` `J`; se ne ha più d'una, basta un lato buono),
     dove non c'è l'aria, una rampa, un pozzo né un vano di un altro edificio; il pianerottolo senza rampa e la rampa senza pianerottolo mai;
   - **ogni stanza ha da dove entrare** (`H` `B`): almeno un lato verso un vano del suo edificio o la terra libera che una porta o un lato
     aperto incontrano (una stanza, un portico, una terrazza, la strada, il pianerottolo la cui porta la guarda…), mai solo aria, rampe e
     un altro edificio;
   - **il solaio**: sopra `H` `B` `P` `j` `J` mai l'aria né un segmento del nucleo; sopra `q` `k` un `k`, `j` o `T`, sopra `Q` `K` un `K`,
     `J` o `V`. L'ultimo strato della griglia non ha niente sopra nell'onda (i tetti sono del passo del kernel).
   L'aria vale dove una scala esterna del set può stare sotto (`stairFeetOf`: le lettere sotto un vano di tassello che sta sull'aria; a
   neapolis anche il cortile e la terrazza, ad aurora e nello steampunk solo `x` `u`, dove la massa la mette): la sua cima è una porta.
2. **Prudenti**: una regola dice un vano solo se nessun tassello del set può starci; ciò che sfugge lo trova ancora l'onda col suo
   motivo (ADR-0315). Provate su tutte le risposte della prova (i due giri di T596): ogni seme che le regole dicono non si tesse, e ogni
   seme che non si tesse dall'inizio lo dicono; sulle masse del seme le regole parlano solo dei semi del blocco di neapolis che non si
   tessono (il 2 e il 7: il mondo passa al seguente).
3. **Nel collaudo di una massa che si tesse** (`proveMassing` con `weave`, le masse dell'Architetto), su ogni seme di prova
   (`MASSING_PROOF_SEEDS`): un controllo sulle lettere non costa niente. Senza `weave` (il blocco, che il collaudo non tesse) solo il
   torrino, come prima.
4. **Il prompt e la guida** dell'Architetto (`writeMassing`, `universe/prompts/agents/sculptor/massing.md`, la guida del kernel) le dicono
   come regole del costruire: il nucleo in fondo a un edificio volta la rampa verso il fondo e il pianerottolo verso le stanze; una stanza
   bassa accanto a una più alta ha il suo tetto.

## Conseguenze

- Le due masse cadute della prova (la corte di `neapolis`, le file di `orichalcum`) si fermano prima dell'onda col vano e la regola
  (`tests/onda-motivo.test.ts`); `waveWhy` resta per ciò che le lettere non dicono.
- Le regole sono scritte per i set del seme; un set nuovo con altre porte le vuole rilette sulle sue facce (il test che nessuna massa del
  seme che si tesse venga fermata le tiene oneste).
- Kernel 0.13.7: il contratto non cambia, i complessi del mondo sono gli stessi; cambia solo che cosa il collaudo rimanda all'Architetto.
