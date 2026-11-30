# ADR-0319 — Il passante sotto l'anello: la riga fissa di ogni linea, le cuciture che il mondo alimenta

- **Stato**: accettato
- **Data**: 2026-11-30
- **Task**: T635 (U3b della catena dello studio [`docs/design/sottosuolo-a-blocchi.md`](../design/sottosuolo-a-blocchi.md), § 7; resto di U3,
  [ADR-0316](0316-le-reti-del-sottosuolo-del-mondo.md))
- **Estende**: ADR-0316 (le reti del sottosuolo del mondo, la regola per rete), ADR-0314 (il sottosuolo del complesso)

## Contesto

Con ADR-0316 il mondo disegna le dorsali delle fogne e le linee della metropolitana, ogni complesso riceve il suo pezzo e il programma del
sottosuolo sa crescere una rete da una cucitura raggiunta dal blocco accanto (`fed`), provata offline; ma fra due complessi vicini c'è l'anello
dei luoghi (4 caselle fra due lotti, 6 fra due blocchi), terra del luogo che nessuna forma disegna, così le cuciture si aprono sulla terra, il
mondo non dà `fed` e ogni blocco basta a sé. Mancano tre cose: i voxel sotto l'anello che uniscono due cuciture, la riga della linea della
metropolitana uguale per i blocchi lungo la stessa linea (ogni blocco la sceglieva da sé), e la regola che decide quando una cucitura è
raggiunta dal blocco accanto senza che due blocchi si diano ragione a vicenda senza una scala fra loro.

## Decisione

1. **La riga di ogni linea** (`lineBay`, `undernet.ts`): una linea della metropolitana corre sotto il vano accanto al vicolo attorno al
   lotto, dalla parte del suo luogo (quello in alto dove la linea attraversa la prima fila di luoghi del blocco, quello in basso dove attraversa
   l'ultima): lì la scala della stazione trova le bocche sul vicolo. Due blocchi accostati lungo la linea stanno sulle stesse file di luoghi,
   quindi la riga cade sulla stessa casella del mondo. Una riga a caso fra quelle del lotto (la prima prova) non trovava quasi mai la stazione:
   le bocche stanno quasi solo sul vicolo. Il pezzo di un blocco porta la riga nel verso della forma (`UnderPiece.row`, `localBay`; nel codice
   dell'id `m0@13`). Al programma che lo dice (la lettera nuova `j`, `UNDER_INPUT.metroBeside`) il kernel dà i candidati della linea **solo
   su quella riga** e `j` sulle due accanto, dove può andare la banchina (le regole della stazione del seme scrivono anche il verso specchiato:
   su una griglia di strati gli specchi sono solo lungo x); un programma che non dice `j` ha i candidati su tutto lo strato come prima (e la
   sua linea, che non cade per forza sulla riga, non trova il passante: il mondo guarda le cuciture vere).
2. **Il passante** (`underpassesBetween`, pura): fra due complessi della stessa forma uno accanto all'altro (gli stessi luoghi per lato, lo
   stesso lotto), dove i loro pezzi hanno la cucitura di una rete sui lati che si guardano: le fogne al vano di mezzo, la metropolitana sulla
   riga della linea; un vano di larghezza, lungo quanto l'anello (2 vani fra due lotti, 3 fra due blocchi). È una forma del kernel
   (`underpassModelId`: `underpass-<ambientazione>-<rete>-<vani>`; `buildUnderpass`): i vani della rete lungo x tessuti col set del sottosuolo
   del modulo (`underpassMassing`, le due teste aperte e date come raggiunte), la terra delle sue colonne e una lastra di due voxel al suolo
   sopra, come la strada su un complesso (`stackUnder`); la regola delle cantine del mondo regge dalle due teste (`fedFloors`, `groundOfForm`).
   Un'entità senza `structure`, solida, nel luogo del primo complesso, girata di un quarto quando corre lungo y; nessun salvataggio: il mondo
   la rifà quando le due forme sono pronte. Il corpo passa da una forma all'altra perché le tre forme stanno alla stessa altezza (i due lotti e
   l'anello sopra il passante allo stesso livello, nessuna casella d'acqua, altrimenti niente passante) e si toccano senza fessure.
3. **Le cuciture che il mondo alimenta** (`Kernel.knitUnderground`, solo sul server e da soli, mai in uno specchio): per ogni passante con
   le due forme pronte, una testa è `fed` dove le **scale proprie** dell'altro blocco raggiungono la sua cucitura (`UnderMassing.own`,
   `ownExits`, `edges[].own`): mai una cucitura raggiunta solo perché alimentata a sua volta, così due blocchi non si danno ragione a vicenda e
   un anello di blocchi senza scale non si regge da sé (la regola arriva un blocco più in là, non lungo una catena). Le cuciture alimentate di
   un lotto (`fedOf`, lati del mondo) entrano nel suo pezzo (`underPiece(…, S, fed)`), la sua forma si rifà con l'id nuovo
   (`rewearComplex`); se l'altro blocco non la raggiunge più, la cucitura torna non alimentata e la forma si rifà senza. Il passante sta dove le
   due forme hanno la rete alla cucitura, e va via dove non l'hanno più o dove una delle due è andata (un luogo scaricato). Non si salvano:
   a ogni caricamento il mondo le ritrova man mano che le forme sono pronte.
4. **Le scelte non cambiano alimentando** (i programmi del seme, `tools/bricks/undermassing.ts`): una cucitura alimentata (`u`, `n`) vale
   per il candidato su cui sta finché le bocche non sono scelte (le unioni `;`, `+`, `=`, `$`, `?`), così un blocco alimentato sceglie le
   stesse scale che sceglierebbe da solo (le stesse corrispondenze, lo stesso seme): ciò che il blocco accanto porta aggiunge, non toglie, e
   la decisione non gira in tondo. Per un programma del Concilio che girasse lo stesso, il mondo cambia le cuciture di un lotto al più
   `Kernel.FED_TURNS` volte (3) in una partita, poi lo lascia com'è (regola 7).
5. **Il cammino da una forma all'altra**: fuori da una forma, dove un'altra forma sotto il corpo ha la sua colonna scavata, vale il pavimento
   di quella (`floorBeside`, `rampBlocks(…, outside)`), non la terra del luogo: prima il bordo di ogni forma era un muro di terra per chi
   stava sotto il suolo, e un lotto e il passante accostati si chiudevano a vicenda. Sotto il suolo (i piedi più di un gradino sotto la terra,
   in un buco) le caselle di sopra non fermano il corpo (`free`): la giungla sull'anello resta giungla in superficie, sotto fermano i voxel.
   L'anello sopra il passante sta entro un livello (`UNDERPASS_RISE`, metà del gradino) dai due lotti e senz'acqua.
6. **Le cuciture come sono tessute**: una cucitura che l'onda chiude (un vano a cui nessun tassello va) non è un'uscita
   (`exitOpen`), e una cucitura alimentata chiusa fa passare al seme dopo; un tombino che il programma posa su una cucitura si legge come la
   fogna su cui sta (l'incrocio del vicolo con l'uscita non è di nessun tassello del tombino). La cache delle forme dei test conta anche
   `complexunder.ts` e `complexprops.ts`.
7. Il costruttore sale a `COMPLEX_VERSION` 7; kernel **0.13.7**: le forme dei complessi con la metropolitana si rifanno con la riga, nessun
   formato su disco cambia (riga e cuciture stanno nell'id del modello che il kernel ricalcola, il passante non si salva), gli universi del
   contratto 0.13 restano buoni.

## Conseguenze

- Due lotti vicini di `neapolis` con una dorsale fra loro hanno la fogna unita sotto l'anello; un lotto senza la sua scala di servizio la
  riceve dal vicino che ce l'ha, e la sua fogna non è più una mancanza. Due blocchi lungo la stessa linea hanno la galleria sulla stessa
  riga e il passante fra loro, se entrambi trovano la stazione.
- Un lotto e un blocco vicini, o due blocchi di forma diversa, non hanno passante: le cuciture non stanno sulle stesse file.
- Restano: la stazione e le gallerie nel grafo del mondo e per il Narratore; un incrocio fra due linee (oggi una rinuncia); la verifica
  nel browser del passante (il taglio sotto terra, il buco del terreno sotto l'anello).
