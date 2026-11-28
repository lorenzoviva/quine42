# ADR-0282 — L'esportazione verso MarkovJunior di mxgmn

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T538 (A1-13 della catena di [`docs/design/markov-allineamento.md`](../design/markov-allineamento.md), § 3.8 e § 8; la risposta 8
  dell'autore in [`docs/pipeline/domande/T500.md`](../pipeline/domande/T500.md))
- **Estende**: ADR-0265 (il testo dell'originale), ADR-0278 (la semantica dell'originale, accesa dal contratto 0.11)

## Contesto

Dal contratto 0.11 il nostro motore fa girare i programmi come MarkovJunior di mxgmn, voxel per voxel. La scelta A1 dell'autore voleva anche
la strada inversa: un nostro programma come programma dell'originale, da caricare nel suo `models.xml`. Il § 3.8 dello studio dava la
tabella; la risposta 8 l'ha precisata: `<pieces>` si esporta togliendolo (i figli al suo posto), `<import>` scritto al suo posto; forme,
`ground`, `soil` e `origin="bottom"` solo valutandoli in una griglia di partenza (un `.vox` e un `Program.cs` come quello del banco), non nel
solo XML; `clear="False"`, la `convchain` a strati e la `search` in 3D non si esportano.

## Decisione

1. **Si esporta il programma compilato, non il testo** (`exportModel`, `exportMjx` in `src/mj/export.ts`, puro): il compilatore ha già portato
   ai nodi del motore ciò che il dialetto aggiunge (i simboli `#N`, `<in>`/`<out>` figli, i file di regole, `<import>`, le unioni di un
   nodo), e l'esportazione scrive quei nodi con le parole dell'originale. Si compila con la semantica dell'originale; un programma compilato
   con la nostra non si esporta.
2. **I simboli**: una lettera resta sé stessa, `#0`-`#9` la loro cifra, gli altri un segno libero (`symbols` dice quale); al più 31 valori,
   quanti un `int` di onde dell'originale ne tiene, e ogni `map` riceve tutti i valori del programma.
3. **Le unioni e gli insiemi**: ogni unione, e ogni insieme `[AB]` che il motore legge nei pattern, è un'`<union>` sulla radice e su ogni
   `map`, dove l'originale le cerca.
4. **Le simmetrie** si scrivono su ogni nodo coi nomi della sua griglia: il quadrato su una griglia piana, il cubo sulle altre; `(y)`,
   `(x)(y)` e `(xy+)` su più strati non si esportano. Così i vicinati della `convolution` (`Moore` e `VonNeumann` in 2D, `VonNeumann` e
   `NoCorners` in 3D). I pattern con lo strato in cima per primo, come li scrive l'originale.
5. **La griglia di partenza**: `ground`, `soil`, `origin="bottom"` (o un'origine che non è il secondo valore) e le forme con cui comincia la
   sequenza radice si valutano col nostro motore in `start` (le lettere delle celle, come le legge il `Program.cs` del banco: `startText`) e in
   un `.vox` di MagicaVoxel (`startVox`, fino a 256 per lato); `origin` al centro resta `origin="True"`. Una forma dopo la prima regola non
   si esporta: l'originale non ha coordinate assolute.
6. **`<pieces>`** diventa una sequenza dei suoi nodi e l'esportazione lo dice **non esatta** (`inexact`): col margine giusto la stessa forma,
   ma ogni pezzo aveva il suo generatore.
7. **Ciò che è del gioco si toglie** e lo dice (`dropped`): `part`, `hidden`, `glow`, `alpha`, `area`, animazioni, azioni, suoni, `<worn>`,
   `vpt`, `under`. I colori vanno nella riga di `models.xml` (`<color symbol value>`), con la scatola (`length`, `width`, `height`, `d`).
8. **Il campione di un `convchain` piano** va nei file del riferimento (`<nome>.txt`) e in un PNG per l'originale (bianco dove il campione
   dice `1`).
9. **Ciò che non si esporta dice perché** (`refused`): una forma dopo la prima regola, più di 31 valori, una simmetria o un vicinato che
   l'originale non ha su quella griglia, `optional`, `path steps`, `clear="False"`, la `convchain` a strati, la `search` in 3D, e **la
   `wfc`**: il tileset e il campione non sono più nel programma compilato (una mancanza, non una scelta: vedi sotto).
10. **Dove si offre**: nell'editor del laboratorio, «Per MarkovJunior» fra gli strumenti del codice (`lab/editor/exportmj.ts`: il programma,
    la riga di `models.xml`, i file da scaricare, o i motivi); da riga di comando `lab/scripts/esporta-mj.ts`, che scrive la cartella che
    l'originale legge. Il gioco non lo importa; il sito no, per ora.

## Conseguenze

- Misurato (`lab/banco/conformita/esportazione.md`, `tests/mj-export.test.ts`): **39 programmi del seme su 149** si esportano, e tutti danno
  nel riferimento la griglia del nostro motore, voxel per voxel, ai semi 1 e 2; degli altri 98 hanno una forma dopo una regola, 28 più di 31
  valori. Le differenze `c1`-`c11`, quelle di T498 e i cicli del forte, letti come testo dell'originale ed esportati, danno nel riferimento ciò
  che dà il loro testo, passi compresi (`c6` ha la `convolution` di Moore in 3D e non si esporta; `c8`, che l'originale rifiuta, esportato
  gira). Dei 36 modelli 3D di mxgmn i 21 senza `wfc` tornano uguali, passi compresi, su tre semi.
- Come prevedeva il § 3.8: oggi un programma del Concilio usa quasi sempre forme come corpo; l'esportazione esatta vale per ciò che cresce a
  regole.
- **Manca**: la `wfc` (servirebbe portare nel programma compilato il nome del tileset o del campione, o esportarli dal testo), e le immagini e
  i `.vox` delle regole da file, che il compilatore scrive già al loro posto come `in`/`out`.
- Nessun cambio al kernel né ai formati: la versione resta.
