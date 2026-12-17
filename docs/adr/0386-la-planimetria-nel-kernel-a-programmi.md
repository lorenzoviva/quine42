# ADR-0386 — La planimetria nel kernel, a programmi: il foglio, il piano diviso in unità, l'unità divisa in stanze, i minimi del kernel

Data: 2026-12-17 · Stato: accettato (task T723 del backlog, tappa C1 della catena delle scale) · Completa: ADR-0297 (il complesso nel gioco),
ADR-0301 (le masse scritte dall'Architetto), ADR-0302 (i quartieri), ADR-0342 (l'IA scrive la libreria, il kernel compone il mondo), ADR-0365
(i piani di un universo), ADR-0380 (gli edifici troppo piccoli dei complessi)

## Contesto

Nei complessi il dentro di un edificio lo decide l'onda, vano per vano: non sa che cos'è un appartamento. L'autore l'ha visto il 5/12 in
`neapolis` («è come al Colosseo, mille porte da tutte le parti», «troppi sgabuzzini»). Lo studio di T680
([`docs/design/planimetria-complessi.md`](../design/planimetria-complessi.md)) ha proposto la **planimetria del piano** come dato, prima
dell'onda; l'autore l'ha voluta **a programmi**, come la massa (6/12: «generato online dall'IA e aggiunto alla libreria […] il kernel espone le
primitive e il codice lua o mj lo utilizzano»), col pool dei tipi di unità che dipende dalla tipologia e dal piano e coi **minimi** («ogni
abitazione abbia almeno un bagno, una cucina e una camera da letto»; taverna e ostello camere col bagno facoltativo; un negozio di vestiti
almeno un camerino). Lo studio di T696 ([`docs/design/catena-delle-scale.md`](../design/catena-delle-scale.md), §§ 2-4) l'ha messa nella
catena delle scale come due strati (il piano diviso in unità, l'unità divisa in stanze) e l'ha provata nel laboratorio: con la regola di T680
ha cucina, bagno e camera il 9 % delle abitazioni, coi programmi il 100 %. Il 15/12 l'autore ha confermato la catena (C1-C21) e ha rivisto la
taglia minima (ADR-0380: un vano solo va bene come box auto, ripostiglio, camerino, e pochi). Questa è la tappa C1: la planimetria **nel
kernel**, senza che un voxel cambi.

## Decisione

1. **Il foglio** (`src/kernel/sheet.ts`), il tipo solo che gli strati della catena condividono: una griglia di lettere alla scala dello strato
   con un anello di una cella di contesto (`newSheet`, `put`, `hint`: una cella oltre più celle tiene la lettera che conta di più), l'esecuzione
   di un programma della libreria col seme sul motore del gioco sotto la semantica del contratto (`runSheet`), la lettura a parti di una
   lettera (`sheetParts`), il conto dei minimi (`shortOf`), il ripiego a scalini (`stepDown`: ogni voce del pool, ognuna a più semi), il
   sorteggio col sale nell'ordine degli id (`drawOrder`), la forma di un programma come testo (`sheetProgramErrors`). I tetti sono `SHEET_LIMITS`
   (48 celle di lato, 12 strati, 8 192 celle, 8 000 passi, 6 000 caratteri, 16 lettere sue, 4 semi). **Una corsa la fermano i passi, mai
   l'orologio**: lo stesso foglio su ogni macchina.
2. **Due strati, due fogli** (`src/kernel/complexplan.ts`), una cella un vano:
   - il **foglio del piano** di un edificio (`STOREY_SHEET`): `U` un vano di stanza libero, `e` un vano dove può stare la porta di un'unità
     (davanti al pianerottolo, sui suoi fianchi, in cima a una scala esterna: li segna il kernel, quanti la parte può tenerne), `T` un
     pianerottolo; attorno `S` la strada o il vicolo attorno al lotto, `O` il terreno aperto dove può stare una porta (cortile, giardino,
     portico) e sopra terra l'aria, `X` un muro cieco. Il **programma del piano** lascia su ogni vano una lettera della sua voce: i vani di
     una lettera accanto sono un'**unità** del tipo che la voce dice per quella lettera; le parti comuni (l'androne, il ballatoio) sono lettere
     come le altre;
   - il **foglio dell'unità** (`UNIT_SHEET`): `U` i suoi vani, `E` il vano dietro la sua porta, attorno `O` l'aperto, `S` la strada, `X` il
     cieco, `N` la scala o la parte comune accanto; uno strato per piano di una casa intera. Il **programma del tipo di unità** lascia una
     lettera per vano: i vani di una lettera accanto su un piano sono una **stanza** della funzione che il tipo dice.
3. **Nel modulo del set**, accanto a `massings` e `typologies` (regola 5; i programmi in `plans/<nome>.xml`):
   - `units`, i **tipi di unità** (`UnitTypeSpec`): `id`, `name` (ciò che il mondo lo chiama), `unit` (l'asse chiuso `UNIT_KINDS`: `common`,
     `dwelling`, `lodging`, `shop`, `hall`, `garage`, `storage`), `program`, `letters` (lettera → funzione, `PLAN_USES`), i minimi `needs`
     (quante stanze di una funzione) e `bays` (`min`, `max`: i vani), `whole` (una **casa intera**: un'unità sola su tutti i piani del suo
     edificio, la scala è sua, i minimi contati su tutti i piani insieme), `tags`;
   - `plans`, i **programmi dei piani** (`StoreyPlanSpec`): `name`, `concept`, `program`, `letters` (lettera → un tipo di unità, o più coi
     pesi), `bays` (i vani di un piano per cui è scritto: un ballatoio solo su un piano largo), `split` (i vani da cui una parte tiene due
     unità, tre…: tanti ingressi dalla scala le segna il kernel), `small` (ciò che diventa una parte troppo piccola: una rimessa su una strada,
     un ripostiglio, coi pesi; mai un'abitazione);
   - `typologies[].plan` (`{ ground, upper, top }`): i programmi dei suoi piani **per nome**, uno o pochi in ordine.
   Le funzioni che la planimetria aggiunge (`hall`, `garage`, `fitting`, `vending`) stanno in `PLAN_USES` e non ancora in `ROOM_USES`: nessuna
   distinta le dice finché la planimetria non si veste.
4. **Il pool si dice per nome, mai si sorteggia fra tutte le voci.** Una tipologia nomina i programmi dei suoi piani, un programma di piano i
   tipi delle sue lettere: una voce che il modulo guadagna dopo non entra in nessun sorteggio già fatto (lo studio, § 3.6). Una voce scritta
   non si riscrive: una planimetria migliore è una voce nuova con un nome nuovo.
5. **Ciò che il kernel garantisce, qualunque sia il programma**:
   - ogni unità ha **un ingresso solo**, scelto dal kernel per ciò che è (`settle`): una casa dalla scala (il davanti del pianerottolo prima
     dei fianchi), dalle parti comuni, dalla cima di una scala esterna, dal terreno aperto; una bottega e la sala di un locale dalla strada;
     una rimessa solo da una strada vera; un ripostiglio dalle parti comuni. Un'unità senza ingresso si unisce a quella della sua specie
     accanto;
   - **nessuno passa dalla casa di un altro**: il terreno aperto, le parti comuni, la sala di un locale e le scale a cui portano sono di tutti;
     una scala raggiunta solo dalla casa intera che la possiede è sua, e non ha un portone suo;
   - **i minimi**: quelli del kernel per ciò che l'unità è (`KIND_NEEDS`: un'abitazione una cucina, un bagno e una camera, quindi tre vani;
     le camere in affitto una camera, il bagno come viene) e quelli del suo tipo (`needsOf`, `leastBays`); un'unità sotto i vani del suo
     tipo si unisce alla vicina dello stesso tipo (il muro fra loro si apre), e una parte troppo piccola per ogni tipo è una rimessa o un
     ripostiglio (`small`), come gli annessi di un vano di ADR-0380;
   - **non si entra da un bagno**, da un ripostiglio né dai camerini, e nessuna stanza si raggiunge solo attraverso uno di loro
     (`roomsWrong`); ogni stanza ha **una porta**, ad albero dalla stanza dell'ingresso (`linkRooms`), e in una casa intera da un piano
     all'altro per la sua scala;
   - i **tipi delle porte** (`DOOR_TYPES`: `main` il portone, `front` la porta di casa, `inner`, `shop`, `garage`, `terrace`, `stair`), i
     lati di ogni vano (`sides`), di chi è ogni terrazzo.
6. **Il ripiego a scalini**: il seme seguente (4), poi un ingresso dalla scala in meno, poi il programma seguente del pool, poi **la regola
   del kernel** (`ruleStorey`, `ruleRooms`: quella di T680 portata qui, coi minimi: l'androne come via più corta dalla scala alla strada, uno
   per scala o uno per due dove la seconda è chiusa dal primo, la sala dei locali, una bottega ogni due vani di fronte, le rimesse, i
   ripostigli, le abitazioni di almeno tre vani con cucina, bagno e camera); se un edificio non regge coi programmi, tutto l'edificio passa
   alla regola; se nemmeno la regola regge (una massa non riparata), la regola com'è, e la planimetria dice chi non ha una porta. Un mondo
   senza voci è più spoglio, mai rotto.
7. **La massa riparata** (`mendWays`): una parte di un piano alto che nessuna porta della scala raggiunge (sta oltre le rampe) **scende a
   tetto** col tetto che aveva (è la regola che la massa di `neapolis` ha già per un vano solo, estesa a una parte); una parte a terra chiusa
   fra altri edifici **passa all'edificio** che incontra di più; una stanza dietro il portico del suo edificio ha la porta lì. È la lettura
   della massa che fa la planimetria: **i complessi di oggi si tessono ancora sulla massa com'era**, e la applica al tessuto il passo seguente
   (C2).
8. **Regola 10 sulla planimetria, prima di ogni voxel** (`checkPlan`): dal terreno aperto si arriva in ogni vano di ogni unità per le porte,
   i lati aperti delle stanze, i pianerottoli e le rampe; nessuna unità con due ingressi né senza, nessuna senza le stanze di ciò che è.
9. **La prova di una voce** (`provePlan` in `src/kernel/planproof.ts`, regola 2): la forma, il programma come testo, e il programma sui fogli
   veri delle masse del modulo ai semi di prova (`PLAN_PROOF_SEEDS`), messo al posto dei suoi pari (un programma di piano sui livelli detti di
   ogni tipologia, un tipo di unità nei pool della sua specie) e, per un tipo di unità, su forme di prova del kernel (file e blocchi di vani
   su una strada, come la sonda delle tipologie): deve reggere su tutti, e ciò che non regge torna a chi l'ha scritto col motivo e le misure.
   `complexPlan` è il passo intero: massa, riparazione, planimetria, regola 10.
10. **Il seme** (`tools/bricks/plans.ts`, scritto nei tre moduli da `seme.ts`): dodici programmi e, per ambientazione, i tipi di unità
    (l'appartamento, la casa intera, la camera, la bottega, la rimessa che in `neapolis` è il box auto, il ripostiglio, l'androne, il
    ballatoio; in `neapolis` il negozio di vestiti coi camerini, lo spazio dei distributori, la trattoria; in `aurora` la taverna; nello
    steampunk l'officina e la sala dell'albergo) e i programmi dei piani (il pian terreno con l'androne e i bassi, quello di botteghe, il piano
    di appartamenti, quello col ballatoio, il piano intero di una casa o di un locale). `neapolis` vive a piani; le case di `aurora`, le case
    strette dello steampunk e la villetta sono intere.
11. **Niente si tesse ancora**: `buildComplex` non legge la planimetria, `COMPLEX_VERSION` resta 11, nessun formato del mondo cambia; i campi
    nuovi non escono dal server (regola 8f: non sono negli elenchi di `src/session/files.ts`). `KERNEL_VERSION` sale di `Z` (0.14.8).

## Conseguenze

- **Le misure** (`npx vite-node lab/scripts/catena-piani.ts -- --semi 24`, in [`lab/catena/misure/piani.txt`](../../lab/catena/misure/piani.txt)),
  su 24 semi di ogni massa del seme (192 planimetrie, 15 886 vani): il 100 % delle abitazioni con cucina, bagno e camera (1 905 su 1 905),
  ogni unità un ingresso, nessun vano senza via; tutti i 2 112 piani e le 3 034 unità disposti dai programmi del seme, il 99,7 % dei fogli al
  primo seme; da 6 a 75 ms a planimetria, la massa compresa. Le camere in affitto col bagno sono 137 su 186, i negozi coi camerini 47 su 402.
  La riparazione abbassa 68 vani nelle insulae di `neapolis` (20 su 872 nel lotto, il 2,3 %; 48 su 5 845 nel blocco, lo 0,8 %), nessuno
  altrove. Con la sola regola del kernel (`--senza-programmi`, in `piani-regola.txt`): lo stesso 100 % su 2 463 abitazioni, più piccole e
  più povere (niente case intere, niente camerini, niente ballatoi).
- **I criteri della catena** sono test (`tests/planimetria.test.ts`): il 9 (i minimi su 24 semi dei tre moduli, e sulle masse che il Concilio
  ha scritto nella run 4), il 10 (senza voci, coi programmi che lasciano caselle indecise, che non finiscono, che non si compilano, con un
  tipo che non fa il bagno: la regola, e il motivo), l'11 (un tipo di unità e un programma di piano in più nel modulo: le stesse planimetrie e
  gli stessi voxel).
- **Le forme dei complessi tenute si rifanno uguali**: la chiave di una forma tiene l'impronta dei file del suo modulo, che ora ha `units`,
  `plans` e i programmi di `plans/`.
- **Un universo che ha riscritto il manifest del suo set** (un quartiere del Concilio) prende dal seme i programmi di `plans/` ma non `units`,
  `plans` né `typologies[].plan`: le sue planimetrie le fa la regola del kernel finché chi veste la planimetria (C2) non li porta.
- **Un client** riceve le tipologie col loro `plan` ma non `units`, `plans` né i file di `plans/` (non sono negli elenchi di
  `src/session/files.ts`): lì i nomi non risolvono a niente. Per questo il validatore controlla le planimetrie solo dove il manifest dice
  `units` o `plans`: un manifest senza vale com'è (chiederli sempre metteva in guasto i tre moduli nello specchio di un giocatore, e lo
  hanno detto `tests/players.test.ts` e `tests/sicurezza/uscite.test.ts`).
- **Che cosa non c'è ancora**: i voxel (le stanze a pareti, la tromba delle scale con le porte sui fianchi, le maschere dell'onda: C2), le
  aperture dal pool e le porte vere (C3, C4), l'arredo e la gente per unità con le funzioni nuove in `ROOM_USES` (C5), lo schema e la guida
  dell'Architetto, l'attico e i balconi (C6). Le abitazioni su due piani con la scala interna del set e i soppalchi non sono nella
  planimetria: una parte alta troppo piccola è un ripostiglio dell'edificio. I ponti fra due edifici restano senza porta.
- **Sicurezza**: nessuna superficie nuova. I programmi girano sul motore dentro tetti di passi e di celle, su fogli di poche centinaia di
  celle; i campi nuovi del manifest passano dal validatore (`planErrors`) e non arrivano ai client.
