# ADR-0304 — L'interno di un complesso resta sulla sua voce della libreria; il torrino si apre dal pianerottolo

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T596 (M6 della catena delle strutture modulari, la prova pagata; `docs/design/strutture-modulari.md` § 11)
- **Estende**: ADR-0214 (lo Scenografo e l'interno sulla voce di `models/index.json`), ADR-0297 (il complesso nel gioco)

## Contesto

Un complesso (ADR-0297) è un modello del kernel, `complex-<ambientazione>-<massa>[.<quartiere>]`: le forme lo conoscono dal modulo del set,
non da un programma di `models/`. La sua voce (`complexEntry`) prende l'interno da `models/index.json`, se la libreria ne ha uno con quell'id,
e il direttore degli interni lo chiede allo Scenografo come per ogni struttura che cresce a regole. Ma `Kernel.setInterior` scriveva l'interno
solo su una voce che la libreria aveva già, di classe `structure`, **con il suo programma** in `models/`: un complesso non ne ha, la scrittura
falliva, il direttore lo saltava e lo segnava fra le mancanze. Nel gioco lo Scenografo pagava una chiamata e nessun complesso restava arredato.
La prova pagata di T596 se n'è accorta al primo giro offline.

## Decisione

`setInterior` accetta anche un complesso del modulo dell'universo (`forms.complexOf`): scrive la sua voce in `models/index.json` con ciò che
il kernel ne dice (la classe, la taglia, il nome, `author: kernel`) e l'interno, un commit del Concilio come per ogni altro interno. Il programma
in `models/` non c'è e non si scrive: il complesso resta del kernel, la voce tiene solo ciò che il kernel non rifà, le regole dello Scenografo.
Ogni quartiere ha il suo id e quindi il suo interno. Kernel 0.12.15 (il formato non cambia: una voce della libreria senza programma la libreria
la ignorava già fra i modelli, `models()` guarda i programmi).

## Conseguenze

- I complessi si arredano nel gioco come le altre strutture: il direttore li chiede una volta, la forma (non `bare`) porta l'interno con le
  funzioni delle stanze (`furnishComplex`), e il direttore non li chiede più.
- Un id che non è né nella libreria né nel modulo resta senza interno.
- Il test è in `tests/complex.test.ts` («lo Scenografo arreda un complesso»).

## Il torrino (stessa prova)

Il primo giro pagato ha visto cadere tutte e cinque le masse dell'Architetto per `neapolis` con lo stesso motivo, «l'onda non si chiude (le
condizioni iniziali sono contraddittorie)», anche al secondo giro: l'Architetto seguiva il prompt («`R` una terrazza, solo dove arriva una
scala, il torrino `T` `V` del nucleo») e metteva le terrazze accanto al torrino, di lato. Ma il tassello `torrino` (lo stesso nelle tre
ambientazioni) ha la porta solo sul lato di `T` opposto a `V`: una terrazza di lato non vi arriva e l'onda non ha soluzione. La prova per
esclusione sulla stessa massa: col torrino e una terrazza oltre `T` l'onda si chiude, oltre `V` o di lato no.

**Decisione.** Il kernel lo dice prima dell'onda, vano per vano (`turretErrors` in `proveMassing`: «il torrino in x,y,z si apre solo dal lato
di `T` opposto a `V`, verso …: lì ci vuole una terrazza `R`»), e il prompt dell'Architetto lo dice (`writeMassing`, «How a building stands»,
e la guida `prompts/agents/sculptor/massing.md`): oltre `T`, sulla linea del nucleo e sullo stesso strato, una terrazza; un edificio col
torrino è lungo almeno tre vani nella direzione del nucleo. Le masse del seme passano già il controllo. Il test è in `tests/massing.test.ts`.
