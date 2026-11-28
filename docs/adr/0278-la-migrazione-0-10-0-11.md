# ADR-0278 — La migrazione 0.10 → 0.11: la semantica di MarkovJunior di mxgmn per ogni programma

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T533 (A1-8 della catena di T500)
- **Estende**: ADR-0263 (l'interruttore della semantica), ADR-0268, ADR-0273, ADR-0274, ADR-0276, ADR-0277 (il motore allineato, nodo per
  nodo), ADR-0265 (il testo dell'originale), ADR-0152 e ADR-0156 (le migrazioni, la sola lettura), ADR-0136 (la versione), ADR-0142 (il
  motore non cambia un voxel: dentro un contratto), ADR-0130 (le mancanze), ADR-0161 (le carte fatte a mano), ADR-0243 (le parti del mondo),
  ADR-0210 (il forte dell'autore)
- **Studio**: [`docs/design/markov-allineamento.md`](../design/markov-allineamento.md) (§ 6, § 8 riga A1-8) · Domande e risposte:
  [`docs/pipeline/domande/T500.md`](../pipeline/domande/T500.md) (3, 4, 5) · Misure: [`lab/banco/conformita/migrazione.md`](../../lab/banco/conformita/migrazione.md)

## Contesto

La catena A1 (T525-T532) ha allineato il motore a MarkovJunior di mxgmn dietro un interruttore (`semantics: 'mj'`), spento per ogni
programma: con l'interruttore acceso i 36 modelli 3D del repository di mxgmn sono l'originale voxel per voxel, coi passi e la fine, e le
prestazioni sono misurate. Restava A1-8: accendere l'interruttore per tutti, col contratto 0.11, e portare i programmi che esistono perché
tengano il loro senso. Le risposte dell'autore: convertire gli universi (3 A), `p` nelle regole di una `one` come l'originale, con le regole
rare riscritte (4 A), il suo forte riscritto coi piani a segno in una copia accanto, il suo file intatto finché non approva (5 A).

## Decisione

1. **L'interruttore acceso.** Dal kernel 0.11.0 la semantica di ogni programma è quella dell'originale (`DEFAULT_SEMANTICS = 'mj'` in
   `src/mj/random.ts`): il compilatore la scrive in ogni programma (`program.semantics`), e ciò che non la dice (un programma fatto a mano
   in TypeScript, le luci del sito) gira con quella. La nostra (`ours`) resta nel motore solo dove si chiede: **il rilievo collinare**
   (`Hills` e `world/rilievo.xml`, `src/kernel/relief.ts`), su cui ogni universo ha pianificato i suoi luoghi e da cui viene il suo mare
   (con la semantica dell'originale lo stesso programma disegna altre colline e sposta il mare sotto i luoghi: `tests/migration-0.10.test.ts`
   fissa il rilievo del seme); i banchi che misurano le due; i test di ciò che il flusso di prima faceva. Si toglierà quando il rilievo sarà
   un dato (le due scatole di `Hills` salvate) e nessun universo lo chiederà più.
2. **Un `<import>` di una sequenza si scrive al suo posto.** Con la semantica dell'originale una sequenza dentro una sequenza è un ramo
   che l'originale richiede finché un giro intero non trova niente: una parte del seme (`part-door`, `part-stair`, `part-window`…, ognuna una
   `<sequence>`) posata con `steps="1"` si posava a ogni giro. Il compilatore, con `mj`, mette i nodi del programma incluso al posto
   dell'`<import>` fra i nodi di una sequenza (non di un `markov`): la parte fa ciò che facevano i suoi nodi scritti dentro, ed è ciò che
   l'esportazione (A1-13) scrive dell'`<import>`. Una parte del mondo (ADR-0243) resta così la stessa griglia del modello da cui è nata.
3. **Il porto dei programmi** (`src/mj/port.ts`, `portProgram`, `programFor0_11`): ciò che un programma voleva con la nostra semantica,
   scritto per quella dell'originale; puro e idempotente su ciò che scrive; il testo, i commenti e i rientri restano dove possono:
   - `d="2"` (nodo o regola): via (il nostro motore lo saltava sempre);
   - una `sequence` dentro una sequenza, una `map`, una `wfc`, `pieces`, una clip o una sezione `<worn>`: aperta, i figli al suo posto con
     la sua `symmetry` se non ne hanno una (i 49 programmi del Concilio negli universi con la `sequence` dentro la `map` della composizione);
   - i nodi dopo una `map` o una `wfc` nella stessa sequenza: dentro di lei, in fondo, con la symmetry che avevano;
   - una regola che non cambia niente: via (e il nodo rimasto senza regole); una regola che può scrivere ciò che c'è (`k*` → `kk`: il
     nostro motore la trovava solo dove cambiava qualcosa, l'originale dove l'ingresso combacia, e una `all` o una `prl` così non finiva
     mai): l'ingresso ristretto a ciò che cambia, la cella libera come insieme dei valori della sua griglia meno quello scritto (`k[…]`),
     un insieme o un'unione senza quel valore; con più celle così la regola si divide, una per cella;
   - **i pesi `p` delle regole di una `one`**: copie delle regole, in interi piccoli nei rapporti dei pesi (entro il 5 %, al più 24 copie,
     la più rara almeno una): l'originale sceglie uniforme fra le corrispondenze, e una regola scritta tre volte pesa tre, esattamente come
     pesava `p`. La risposta 4 dell'autore diceva «le `one` con `p` diversi riscritte in nodi separati, le rare con pochi `steps`»: i nodi
     separati cambiano l'ordine (un albero che cresceva con le sue piegature cresce dritto e si piega in cima, una melodia non sceglie più fra
     le mosse), le copie no, e sono la lingua dell'originale. Pesi uguali: `p` se ne va;
   - `p` a 0 o sotto in una `prl`: via (il nostro motore lo leggeva come 1, l'originale non applicherebbe mai);
   - una `convolution` senza `steps` prende `steps="200"`, oltre 30 `steps="30"` (i tetti del nostro motore);
   - un `path` senza `steps` in una sequenza prende `steps="1"` (il nostro riusciva solo se disegnava; quello dell'originale riesce ogni
     volta che c'è una via, e la sequenza lo chiederebbe per sempre).

   Ciò che non riscrive lo dice (`left`): un `markov` con dentro un ramo (i cicli: il senso di «una sequenza che tiene il posto» non ha una
   forma diretta nell'originale), una `map` o un `path` senza passi dentro un `markov`, una regola i cui valori non si sanno dire.
4. **La migrazione** (`MIGRATIONS`, 0.10 → 0.11, `src/kernel/migrations.ts`): ogni `models/*.xml` dell'universo (coi file che importa), i
   programmi degli strati degli ambienti (`layouts[*].strata`, ADR-0249) e degli automi a regole (`nature.automata[*]` della famiglia
   `rules`, ADR-0254). Non tocca il rilievo, i piani dei luoghi (i loro strati li ha disegnati la bozza quando sono stati pianificati), i
   dati. Ciò che il porto lascia a mano diventa una mancanza dello Scultore (`model.port`, esito `invalid`, il motivo riga per riga) del giorno
   in cui l'universo è portato (`migrateUniverse(…, day)`), tranne i file del seme che l'universo non ha mai cambiato: seguono il seme, che
   li porta riscritti. Le carte fatte a mano del contratto 0.10 si portano quando si leggono (`PROGRAM_STEPS['0.10']`); nei cinque universi
   sul disco non ci sono parti del mondo né carte fatte a mano.
5. **Il seme e i banchi**, portati con la stessa funzione (`lab/scripts/mj-0-11.ts`): i 45 programmi del seme che ne avevano bisogno su
   144, le risposte offline dello Scultore (`MOCK_STRUCTURE_PROGRAM`), i programmi dei banchi (`lab/banco/`, 279 su 970), i modelli del
   laboratorio (`lab/mjx/models/`); non i modelli di mxgmn (`lab/mjx/official/`, `lab/banco/conformita/`) né i programmi delle differenze
   (`lab/banco/markov/`), che sono già dell'originale, né i programmi fatti a mano dall'autore (`lab/mjx/models/handmade/`). A mano i due
   cicli del seme: **la ruota** (`part-wheel`: la regola del cerchione dopo ogni giro che fa crescere un anello, e il fronte rimesso alla fine
   del giro, come il nostro `markov` faceva fra i suoi passi: la stessa ruota di prima, voxel per voxel) e **il circuito** (`circuito-3D`:
   la testa che cammina sul sentiero è un `markov` delle tre mosse, dritto se può, poi su, poi giù; un'altra istanza, più fitta).
6. **Il forte dell'autore**: `lab/mjx/models/handmade/forte-handmade-mj.xml`, la copia accanto a `forte-handmade.xml`, che non è toccato.
   La migrazione vi divide una regola (gli angoli delle mura); i piani a moneta sono riscritti: la sequenza è un ramo che l'originale
   richiede finché un giro non trova niente, e ogni giro è un piano; alla fine la cima dello spazio interno aspetta (`#11`), un voxel porta
   la moneta (`#12`), il suo pezzo di cima la segue (testa, `#13`: è `r` di nuovo, il seme di un altro piano), ogni altro pezzo si chiude
   (`#14`). Una moneta per piano, come il segno `#6`/`#7` del suo `markov`; con l'originale quel `markov` farebbe piani fino in cima.
7. **La misura** (`lab/scripts/migrazione-0-11.ts`, [`migrazione.md`](../../lab/banco/conformita/migrazione.md)): ogni programma del seme e
   dei cinque universi prima e dopo, come il gioco fa le sue forme, col validatore dei modelli; ciò che non regge è detto col comando che lo
   mette in fila per lo Scultore (`npm run genera -- <universo> --rigenera modelli --tipi …`).
8. **Il contratto 0.11.0** (`KERNEL_VERSION`, `package.json`, il seme): un universo di prima si porta all'avvio (ADR-0152).

## Conseguenze

- Ogni modello che tira a caso è un'altra istanza dello stesso concetto; un programma che non tira a caso dà la griglia di prima voxel per
  voxel (sul seme 23 su 23; negli universi tutti, tranne due figure che hanno una scelta fra due regole su cui due semi si sono trovati
  d'accordo). Le impronte del determinismo (`tests/fixtures/mj-engine-hashes.json`, `mj-sound-hashes.json`) sono state prese di nuovo: l'ADR-0142
  vale dentro il contratto 0.11.
- Gli 858 programmi dei cinque universi e i 144 del seme finiscono tutti nel loro tempo con la semantica dell'originale (prima della
  migrazione 81 corse su 722 non finivano, T532); il validatore ne rifiuta uno che prima reggeva (la chiave inglese di `orichalcum`, pezzi
  staccati), che torna allo Scultore.
- I test che documentavano il flusso di prima lo dicono (`semantics: 'ours'`); quelli delle proprietà (i pezzi danno la griglia intera, il
  passo persistente è `runOn` a pezzi) girano col contratto nuovo. Il passo persistente non conta il turno in cui la corsa finisce, `runOn`
  sì (ADR-0273): gli stessi voxel, un passo in meno.
- Il controllo della varietà sulla casa nuda della risposta offline (`tests/structure-sizes.test.ts`, «lo stesso edificio in una scatola
  più grande») resta `it.fails`: con la semantica dell'originale la casa a Enorme è un'altra istanza, con più tipi di parti che a Grande, e il
  controllo non ha più un edificio fermo da riconoscere; torna un `it` col controllo della varianza (A1-12). La fattoria del banco a Enorme
  manca di un tipo della Grande (ne ha di più in tutto): per lei il test non lo chiede più.
- Il passo si paga una volta, al primo caricamento dopo il kernel nuovo: il porto dei programmi di un universo di Claude Cloud costa circa
  0,3 s, la migrazione intera da 0.1 a 0.11 circa 0,6 s (`lab/banco/conformita/migrazione.md`).
- Restano della catena: i motivi e gli avvisi del validatore per ciò che non finisce (A1-9), i prompt (A1-10), gli esempi di mxgmn (A1-11),
  la varianza (A1-12, A1-14), l'esportazione (A1-13).

## Non provato

- Le copie dei pesi pesano come `p` (un test su 400 semi), ma una regola con molte varianti di simmetria e pochi incontri si conta come
  allora: non è stata misurata la distribuzione di ogni `one` del seme. Dove l'autore voglia i nodi separati della risposta 4, è una
  riscrittura sola in `passRules`.
- La regola ristretta tiene le stesse corrispondenze; il nostro motore, sui programmi di prima, le trovava in un altro ordine (una `all`
  le applica in quell'ordine): «esatta» vale per l'insieme, non per la griglia (`structure` del seme).
- Il circuito del seme e il forte copiato sono altri programmi: visti nel laboratorio 3D (il forte al seme 1, 500 × 500 × 148 in 1446 passi;
  il circuito, 2402 passi, con la sua animazione), non confrontati con un criterio. L'originale del forte, che il contratto 0.11 fa girare
  con la semantica dell'originale, nel laboratorio (alla scala che il laboratorio gli ha dato, 125 × 125 × 37) si è fermato ai 5 milioni di
  passi senza finire; a 500 × 500 × 148 non è stato fatto girare. La copia c'è per questo: con la semantica dell'originale il suo `markov`
  dei piani li alzerebbe fino alla cima della scatola (lo studio, § 6.3).
- Le prestazioni dopo la migrazione sono quelle della misura (il tempo del gioco a forma); `lab/scripts/prestazioni-mj.ts` non è stato
  rifatto programma per programma.
