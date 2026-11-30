# Il sottosuolo a blocchi: cantine, fogne e metropolitana sotto i complessi, senza sovrapporsi (T598)

Data: 2026-11-29 · Richiesta: l'autore, 29/11, rispondendo a D6 di T568 ([`docs/userchats/to-do-2026-11-29.md`](../userchats/to-do-2026-11-29.md)):
«e se anche l'underground fosse gestito a blocchi? in neapolis potremmo avere un sistema fognario esplorabile e un sistema metropolitano [...] con
questo sistema della "massa" abbiamo la possibilità anche di non fare sovrapporre spazi sotterranei, dovremmo sfruttarlo» · Nasce da: T592 (il
complesso nel gioco, ADR-0297), T591 (il set strutturale, ADR-0295), le cantine e gli strati (ADR-0091, ADR-0249, ADR-0253,
[`architettura-dettagli.md#sotterranei`](../architettura-dettagli.md#sotterranei)) · Prototipo: [`lab/strutture-modulari/sottosuolo/`](../../lab/strutture-modulari/sottosuolo/README.md),
`npx vite-node lab/scripts/strutture-sottosuolo.ts -- --semi 6 --foto` · Domande: [`docs/pipeline/domande/T598.md`](../pipeline/domande/T598.md).

Niente codice del gioco: il codice nuovo sta solo in `lab/`, i pezzi del kernel (il set, l'onda, il cammino, la regola delle cantine) sono usati come
sono. Nessun modello chiamato.

## In breve

1. **Una massa del sottosuolo per blocco**: sotto il complesso, due strati di vani della stessa misura di quelli di sopra (2 × 2 caselle e un piano):
   lo strato −1 (cantine e fogne, subito sotto la strada) e lo strato −2 (la metropolitana). **Ogni vano ha una lettera sola** (terra, cantina,
   fogna, tombino, galleria, binario, banchina, una scala): due spazi sotto terra non possono sovrapporsi per costruzione, e il piano lo misura (le
   richieste respinte, ciò a cui rinuncia).
2. **Letta dal complesso di sopra**: le cantine sotto gli edifici col nucleo delle scale (**la tromba delle scale continua in giù**, il suo segmento
   del pian terreno diventa quello di un piano); le fogne sotto le strade, fuori dalla griglia al mezzo di ogni lato (la fogna del blocco accanto); la
   metropolitana lungo una fila, la stazione di tre vani con la banchina, la scala fino a una **bocca** su un vicolo, una strada o un cortile; la
   **scala di servizio** delle fogne e i **tombini**.
3. **Col set strutturale di T591**: un set del sottosuolo (35 tasselli, 183 motivi) nel formato di `bricks`, i programmi a scatole, le facce lette dal
   kernel, l'onda del kernel (`weave`) con le maschere dalla massa; tre **giunti** col complesso (il nucleo che scende, la bocca con la ringhiera, il
   coperchio del tombino), gli unici voxel di sopra che si toccano.
4. **La regola 10, misurata dal cammino del kernel sui voxel uniti**, dalla strada: **in 6 blocchi su 6 e in 4 lotti su 4 (quelli con qualcosa
   sotto) il corpo arriva in ogni vano sotterraneo** (cantine, fogne, gallerie, banchine, scale), e il cammino concorda col grafo delle facce vano per
   vano; vale la regola delle cantine del mondo (ogni pavimento sotto il suolo raggiunto dal pian terreno, ADR-0091, T417). I tombini sono una salita
   di 1,81 caselle: si arrampicano col mezzo (`CLIMB`), non si camminano.
5. **Tempi e memoria** (6 semi, due corse): il sottosuolo di un blocco costa 1,7-4,9 s sopra un complesso di 6,4-17 s, circa un quarto (massa 10-50 ms,
   onda 0,2-0,4 s, giunti 0,2-0,5 s, la regola delle cantine 0,75-1,65 s, il cammino sui voxel uniti 0,5-2,7 s più di quello del complesso), di un
   lotto 0,6-1 s; la griglia unita di un blocco 49 MB (14 del sottosuolo, +40 %), di un lotto 11 MB (3).
6. **Che cosa ha insegnato** (§ 5): il cammino del corpo è più severo della regola delle cantine (lo serve tutti e due); una bocca non sta mai davanti
   a una porta né sopra una scala esterna; l'ordine delle richieste conta (la metropolitana prende il posto della scala di servizio, e la fogna senza
   scala non si scava); la banchina nel piano di 32 voxel sta solo un gradino sopra il binario; il collaudo dei tasselli presume il pavimento entro un
   gradino dal fondo; il formato di T591 ha le lettere e i tag della superficie; la terra è l'85-90 % dei vani.
7. **La catena** (§ 7): quattro task, circa il 20 % più la verifica nel browser; le domande in [`domande/T598.md`](../pipeline/domande/T598.md) (le
   proporzioni della metropolitana, le reti fra blocchi, i tombini, dove serve, chi scrive la massa del sottosuolo, la catena).

## 1. Che cosa chiede l'autore

Un sottosuolo **esplorabile** in `neapolis` (fogne e metropolitana), e un modo per non far **sovrapporre** gli spazi sotto terra. Oggi gli spazi sotto
il suolo sono solo le cantine dei modelli (ADR-0091): ognuna è dentro la scatola del suo modello, scavata dal programma dello Scultore con la parte
`part-cellar`, e due modelli vicini non si vedono sotto terra; niente corre fra un luogo e l'altro. La massa dei complessi (M2, T592) decide già un
vano alla volta che cosa sta dove sopra il suolo: l'idea dell'autore è di farle decidere anche sotto.

## 2. Che cosa c'è oggi

- **Le cantine dei modelli** (ADR-0091, T415-T419): `cellar` sulla voce, `Form.base` voxel sotto il suolo, `groundOfForm` con la cantina se **ogni
  pavimento sotto il suolo si raggiunge dal pian terreno** (la regola delle cantine; altrimenti il modello entra come se la terra riempisse tutto),
  il buco del terreno sull'impronta (`holesIn`), il taglio a disco per chi sta sotto (`underground.ts`), le cose `under`, lo Scenografo che arreda.
- **Gli strati** (ADR-0249, ADR-0253): sei righe per luogo, un programma per ambiente, `world.stratum_at` per Lua, la richiesta dello Scultore.
- **Il complesso** (T592, ADR-0297): la massa sul lotto di un luogo (7 × 7 vani) o di un blocco di 2 × 2 (15 × 15 con la croce di strade), l'onda
  del set, i due passi, il collaudo del seme col cammino, la forma `complex-<ambientazione>-<massa>`; nessun vano sotto lo strato 0.
- **La regola 10 sotto terra**: un dislivello oltre il gradino si salta fino a una casella, si arrampica col mezzo fino a tre (`CLIMB` 12 livelli),
  oltre mai (ADR-0250, ADR-0252).

## 3. La prova

Tutto in [`lab/strutture-modulari/sottosuolo/`](../../lab/strutture-modulari/sottosuolo/README.md), su `neapolis` (il blocco `block` e il lotto `lot`
del seme), sei semi; il complesso è quello del gioco (`buildComplex`, lo stesso seme).

**La massa del sottosuolo** (`massa.ts`). Una griglia di vani grande come quella del complesso, due strati: z 1 = −1 (sotto la strada), z 0 = −2. Si
legge dal complesso: le lettere della sua massa, i suoi edifici, la distinta (dove sta e come è girato ogni nucleo delle scale). Le richieste, in
ordine di ciò che non si sposta: (1) **il piede della scala della cantina** sotto il nucleo di un edificio (tre su quattro, a caso), girato come il
nucleo; (2) **la metropolitana**: una fila del −2 tutta galleria, fuori dalla griglia ai due capi; tre vani di binario della stazione, tre di banchina
sulla fila accanto, la scala dalla testa della banchina su per il −1 fino a una bocca; (3) **le fogne** sotto le strade del complesso, e attraverso il
vicolo dove una strada lo incontra, fuori dalla griglia al mezzo del lato (dove arriva la fogna del blocco accanto); sul lotto, senza strade, sotto il
vicolo del primo lato; (4) **la scala di servizio** sul vicolo accanto a una fogna, la porta sulla fogna; (5) **i tombini**, uno per braccio, su una
fogna dritta; (6) **le cantine** per ultime, dalla porta del piede della scala nelle colonne dello stesso edificio ancora di terra (da due a sei vani).
Una richiesta su un vano già preso è respinta e contata, e il piano cerca un altro posto; **ciò che non trova posto non si scava** (la metropolitana
senza una bocca, la fogna senza la scala di servizio: la regola delle cantine non lascia uno spazio che nessuno raggiunge).

**Dove si apre una bocca** (`mouthOk`): su un vano di strada o di vicolo semplice (non una scala esterna, non un portico) che nessun edificio accanto
guarda con una porta o un passaggio, salvo dal capo del pianerottolo, che tiene il suo pavimento (la regola di ADR-0064: niente davanti alle porte).

**Il set del sottosuolo** (`tasselli.ts`, 35 tasselli): la **terra** (piena); **le cantine** di tufo, ogni lato aperto, muro o porta (21, a meno
delle simmetrie); **le fogne** a volta di mattoni col canale fra due camminamenti (fondo, dritta, curva, a T, a croce) e il **tombino** (la dritta
con la scala alla marinara); la **galleria** col binario e il camminamento di servizio, il **binario della stazione** col ciglio della banchina, la
**banchina** a piastrelle (9); **le scale a segmenti** di 1 × 2 vani, la geometria del nucleo di T543 (due rampe a piano, il pianerottolo a un capo):
il piede della cantina, il piede della scala di servizio, il piede della metropolitana (il pianerottolo all'altezza della banchina) e il segmento che
passa uno strato senza porta. Il formato è quello di T591: lo spec `bricks`, un programma MarkovJunior a scatole per tassello, letto da `loadBricks`;
le facce le legge il kernel, i motivi e il propagatore li fa `brickSet`.

**L'onda** (`underMasks`, `weave` del kernel). Per ogni vano i motivi la cui lettera è la sua e i cui lati sono quelli che la massa vuole (aperto,
chiuso, una porta), il piede della cantina girato come il suo nucleo, nessun tassello di due vani fuori dalla griglia: come `cellMasks` per la
superficie. Le maschere sono strette, l'onda sceglie fra le varianti (la cantina con la porta o senza, il lato del camminamento): è quasi il «tessuto
di base» dello studio delle strutture modulari, e non si è mai rifiutata.

**I giunti** (`giunti.ts`), gli unici voxel del complesso che si toccano: (1) il **nucleo che scende**: dove il suo segmento del pian terreno
(`nucleo-terra` del set di superficie) e quello di un piano (`nucleo-piano`) differiscono, si scrive quello di un piano, nei colori che il complesso
ha dato al nucleo (3822 voxel a nucleo): le rampe continuano sotto il pian terreno fino al piede in cantina; (2) **la bocca**: sopra le rampe di una
scala che sale al vicolo la lastra si apre (28 × 44 voxel), una ringhiera attorno; il pianerottolo e l'arrivo restano; (3) **il tombino**: un coperchio
di ferro nella lastra sopra la scala alla marinara.

**Il collaudo.** Sui voxel uniti (il sottosuolo sotto il complesso, `base` = 64 voxel sotto il suolo, come una cantina): la **regola delle cantine del
mondo** (`groundOfForm` con la `base`: ogni pavimento sotto il suolo raggiunto dal pian terreno) e il **cammino del kernel** (`walkIn` con la `base`,
dalla strada davanti al blocco, come `proveComplex`); vano per vano, il cammino contro il **grafo delle facce** (`reachedBays` dalle cime delle
scale); il **complesso da solo**, camminato allo stesso modo, per sapere che cosa i giunti gli tolgono. E il **cammino di ogni tassello da solo**
(`walkBrick`, il collaudo di un set di T591).

## 4. Le misure (6 semi, `misure.json`)

Il **blocco** (2 × 2 luoghi, 15 × 15 vani; i tempi sono quelli di `misure.json`, una corsa con altri agenti e un typecheck sulla stessa macchina:
nella corsa di prima, con la macchina più libera, il complesso stava in 6,4-8,3 s e il sottosuolo in 1,7-2,6 s):

| seme | scale | tombini | rinunce | vani sotto camminati | solo grafo | regola delle cantine | vani di sopra persi | sottosuolo (massa + onda + giunti + regola + cammino in più) |
|---|---|---|---|---|---|---|---|---|
| 1 | 3 cantine, metro | 0 | fogne (la bocca della metro sul posto della scala di servizio) | 41/41 | 0 | sì | 1 | ≈ 4,1 s |
| 2 | 4 cantine, metro, servizio | 4 | — | 78/78 | 0 | sì | 2 | ≈ 2,4 s |
| 3 | 1 cantina, metro, servizio | 4 | — | 57/57 | 0 | sì | 2 | ≈ 4,9 s |
| 4 | 1 cantina, metro, servizio | 4 | — | 57/57 | 0 | sì | 2 | ≈ 4,7 s |
| 5 | 3 cantine, servizio | 4 | metro (nessuna bocca libera) | 50/50 | 0 | sì | 1 | ≈ 3,0 s |
| 6 | 3 cantine, metro, servizio | 4 | — | 65/65 | 0 | sì | 2 | ≈ 4,0 s |

Il **lotto** (un luogo, 7 × 7 vani, senza metropolitana): semi 1 (una cantina, fogna rinunciata), 2 e 3 (fogna, tombino e scala di servizio),
5 (una cantina, la fogna): **8/8, 9/9, 9/9, 13/13 vani camminati**, regola delle cantine sì, un vano di sopra perso dove c'è una bocca; semi 4 e 6:
niente sotto (nessun nucleo tirato, nessun posto per la scala di servizio). Il sottosuolo di un lotto: 0,6-1 s.

Insieme:

- **Nessuna sovrapposizione**: una lettera per vano. Le richieste respinte sono 0-1 nel blocco e 0-5 nel lotto (il lotto ha poco vicolo libero); le
  rinunce 2 su 6 blocchi (una fogna, una metropolitana) e 3 su 6 lotti (le fogne).
- **Le scale**: in tutto 30 scale scavate, tutte camminate dalla strada fino al piede; le bocche tolgono al complesso il vano delle rampe (la strada, o
  un cortile con l'albero o i panni: le cose del vano spariscono con la lastra) e nient'altro.
- **I tombini**: 1,81 caselle dal camminamento della fogna alla strada (29 voxel): `climbable` sì (oltre il gradino, entro `CLIMB`).
- **La memoria**: la griglia unita di un blocco 480 × 480 × 224 voxel, 49 MB (il complesso da solo 35, il sottosuolo 14); di un lotto 224 × 224 ×
  224, 11 MB (3). La terra è 372-409 vani su 450 nel blocco, 85-98 su 98 nel lotto.
- **Il set**: 35 tasselli, 183 motivi, 0,35 s per leggerlo; 0 errori dei programmi; **58 motivi del validatore del formato** (`brickSetErrors`): le
  lettere della massa e i tag sono quelli della superficie (§ 5, punto 7); il cammino da solo fallisce su 10 tasselli (le banchine, i due segmenti della
  scala della metropolitana; § 5, punto 6), che nel tessuto passano tutti.

Le foto (`lab/strutture-modulari/sottosuolo/foto/`): **`block-sottosuolo.png`** (il sottosuolo del blocco al seme 2 senza la terra, dal davanti e dal
retro: la croce delle fogne col canale verde, le cantine di tufo coi piedi delle scale, la galleria grigia con la stazione), **`block-sezioni.png`**
(il blocco tagliato sulla fila della banchina e su quella della fogna, con la terra), `block-da-fuori.png`, e le stesse del lotto (seme 5).

## 5. Che cosa ha insegnato

1. **La massa basta a non sovrapporre.** Una lettera per vano, in uno strato che è una griglia sola, rende impossibile per costruzione che due spazi
   si tocchino senza volerlo; i confini fra spazi diversi (una cantina e una fogna accanto) li decide la massa, e le maschere li fanno muri. Il prezzo
   è l'**ordine**: chi chiede prima vince. Al seme 1 del blocco la bocca della metropolitana ha preso l'unico posto del vicolo dove poteva scendere la
   scala di servizio, e le fogne del blocco non si sono scavate. Nel gioco la massa del sottosuolo deve tenere i posti delle bocche per tutte le reti
   prima di assegnarli (un programma che posa prima le bocche, poi le reti), o accettare la rinuncia e farla dire (le mancanze, ADR-0130).
2. **Il cammino del corpo è più severo della regola delle cantine.** In una corsa di prima (prima del controllo delle bocche) la regola delle cantine
   diceva sì e il cammino arrivava in 27 vani su 58: la bocca della scala di servizio era stata aperta sopra una scala esterna, e il corpo (largo 0,4
   caselle) non passava dove i pavimenti, uno per uno, si toccavano. La regola guarda i pavimenti senza il corpo; il cammino guarda il corpo. Il
   collaudo di un complesso col sottosuolo vuole **tutti e due**: la regola, perché è quella che il mondo applica (senza, il sottosuolo non c'è); il
   cammino, perché è quello che dice se si passa.
3. **Una bocca è una cosa davanti alle porte.** Senza il controllo, una bocca si è aperta davanti alla porta del corridoio di una casa del lotto (il
   corridoio e il suo fondo non si raggiungevano più) e sopra una scala esterna. Con `mouthOk` (un vano semplice, nessun edificio accanto che lo guardi
   con un passaggio, salvo dal capo del pianerottolo) nessun vano del complesso si perde oltre quello delle rampe.
4. **Il tombino si arrampica.** Dalla fogna sotto la strada al marciapiede ci sono 1,81 caselle: oltre il gradino, entro `CLIMB`, quindi si sale col
   mezzo (l'«Arrampicati», ADR-0252), e si apre con un'azione; non è un passaggio del cammino. Per questo **una fogna vuole una scala di servizio**, o
   non si scava (oggi; con le reti fra blocchi, la scala può stare nel blocco accanto, punto 9).
5. **Le proporzioni della metropolitana.** Nel piano di 32 voxel un corpo (26 voxel) sta sulla banchina solo se la banchina è a 6 sopra il fondo;
   allora il binario sta un gradino sotto (3 voxel): la banchina è un marciapiede, non un metro sopra il binario, e il binario si cammina. È coerente
   con la regola 10 (ciò che sembra percorribile lo è) ma non con l'immagine di una stazione. Le vie: lo strato della metropolitana più alto (48 voxel,
   come lo steampunk ha 34: un'altezza per strato, non per universo), o la stazione di due strati. Domanda D1.
6. **Il collaudo di un tassello da solo presume il pavimento basso.** `walkBrick` chiude il tassello in un anello e cammina con `walkIn`, che raggiunge
   un pavimento solo partendo da uno entro un gradino dal fondo della griglia: la banchina (6) e il pianerottolo della scala della metropolitana (6) da
   soli «non si raggiungono»; nel tessuto, dove il binario a 3 li porta, passano. Il segmento che passa uno strato non ha passaggi suoi (come il
   `nucleo-piano`): si collauda solo impilato. Per il kernel: `walkBrick` deve partire dalle bocche dei passaggi (i pavimenti di partenza dati, non
   quelli bassi), e il set del sottosuolo vuole le sue masse di prova (`testMassings`: la scala della metropolitana dalla bocca alla banchina).
7. **Il formato di T591 è della superficie.** Le lettere della massa di un tassello sono quelle di `MASSING_ROLES` (`q Q k K P` del sottosuolo
   passano per caso, con un altro senso) e i tag sono la lista di `BRICK_TAGS`: 58 motivi del validatore. Il sottosuolo vuole le sue lettere (una
   tabella `UNDER_ROLES`, o un campo `layer: "under"` sul set e sulla massa) e i suoi tag (`earth`, `cellar`, `sewer`, `manhole`, `tunnel`,
   `station`, `platform`); le famiglie bastano (`room`, `corridor`, `core`, `air` per la terra).
8. **La terra pesa.** L'85-90 % dei vani del blocco è terra, scritta in voxel (14 MB su 49). Oggi serve: per la regola delle cantine una colonna con
   qualcosa sotto il suolo è tutta scavata, e la terra sotto una cantina, se mancasse, sarebbe un pavimento a −2 che nessuno raggiunge. Un modo che non
   la scrive: la forma dice per ogni colonna fin dove la terra è piena (oggi `fill` è `base` o 0 per colonna, `cellarGround`), e il renderer la prende
   dagli strati del luogo (punto 10).
9. **Le reti attraversano i blocchi, la regola delle cantine no.** Le fogne escono dalla griglia al mezzo di ogni lato, la linea della metropolitana ai
   due capi della sua fila: sono le cuciture col blocco accanto. Oggi la regola delle cantine è per forma: una galleria senza stazione nel suo blocco
   (al seme 5) non si scaverebbe, perché il corpo la raggiunge solo dal blocco accanto. Nel gioco serve una regola **per rete**, come quella dei luoghi
   (ogni luogo connesso, regola 10): ogni spazio sotto terra raggiunto dal pian terreno del suo blocco **o, per una cucitura, da un blocco vicino che lo
   è**, con le linee disegnate dal kernel sulla scala del mondo (come le strade larghe, ADR-0271) e i blocchi che ne ricevono il pezzo. Domanda D2.
10. **Il colore della terra è degli strati.** La terra e il tufo delle cantine sono lettere del set; nel gioco dovrebbero prendere il colore dello
    strato del luogo alla loro profondità (`stratumAt`, ADR-0249): il tufo di Napoli è uno strato. I fianchi del taglio per chi sta sotto (`strataSide`,
    T418) li disegnano già a bande.
11. **I tempi stanno sotto quelli del complesso.** Massa 10-50 ms, onda 0,2-0,4 s, giunti 0,2-0,5 s, la regola delle cantine 0,75-1,65 s, il
    cammino unito 0,5-2,7 s più di quello del complesso da solo: 1,7-4,9 s per blocco, circa un quarto del complesso (6,4-17 s, che già gira nel worker
    delle forme), 0,6-1 s per lotto. Il collaudo del complesso già cammina: col sottosuolo si cammina una volta sola sui voxel uniti, e il costo in più è la regola.

## 6. Come entrerebbe nel gioco (la proposta)

- **Il formato** (regola 5, D9 di T568): nel modulo del set di un'ambientazione, accanto a `bricks`, un **set del sottosuolo** (`under`, lo stesso
  `BrickSetSpec` con le sue lettere e i suoi tag, `layer: "under"`) e, per ogni massa, il **programma del sottosuolo** (`massings[].under`, MarkovJunior
  sulla griglia che il kernel prepara: la proiezione del complesso con le colonne degli edifici, i nuclei, le strade, i vani dove una bocca può aprirsi,
  le cuciture della rete del mondo), le premesse (quante cantine, se c'è la metropolitana). Il piano della prova diventa un programma: le bocche prima,
  poi le reti, le cantine per ultime.
- **Il complesso**: `buildComplex` tesse anche il sottosuolo (dopo la massa, prima dei passi), i giunti come un passo del kernel (`complexpasses.ts`), il
  collaudo del seme con la regola delle cantine e il cammino sui voxel uniti (un seme che lascia fuori uno spazio sotto terra passa al seguente, come
  oggi una stanza a terra); la forma ha la sua `base` (gli strati × il piano), la scatola che scende (`complexBox`), il buco (`Form.hole`) su tutta
  l'impronta, e la terra per colonna (§ 5, punto 8).
- **Il mondo**: le linee della metropolitana e le dorsali delle fogne disegnate dal kernel sulla scala del mondo (come le strade larghe) e date ai
  blocchi; la regola per rete (§ 5, punto 9); `kernel.underground()` e il taglio (T416) valgono come per le cantine, il sole che si attenua fino a un
  terzo (`dimAt`) anche; la stazione e le gallerie nel grafo del mondo e per il Narratore (`worldFacts.sotto`).
- **Chi abita sotto**: lo Scenografo arreda le cantine con la funzione `cellar` (le regole `room: cellar` di ADR-0215, la funzione di T591), la
  banchina con panchine e lampade; più avanti un treno sui binari (un veicolo, `carrier` di ADR-0298) e chi vive nelle fogne (fuori da questo studio).

## 7. La catena (da approvare)

| | task | provider · sforzo · stima | dipende da |
|---|---|---|---|
| U1 | **Il set del sottosuolo nel kernel**: `layer: "under"` e le lettere del sottosuolo (`UNDER_ROLES`), i tag nuovi, il validatore del formato; `walkBrick` che parte dalle bocche dei passaggi; le masse di prova del sottosuolo (`testMassings`); il seme `bricks.neapolis` col set del sottosuolo di questa prova (`tools/bricks/`), test offline — **fatto con T611** ([ADR-0306](../adr/0306-il-set-del-sottosuolo.md)) | claude · high · 5 % | — |
| U2 | **Il sottosuolo del complesso**: il programma del sottosuolo di una massa (MarkovJunior, le bocche prima), le maschere, l'onda, i giunti come passo del kernel, il collaudo del seme con la regola delle cantine e il cammino; la forma con la `base`, la scatola, il buco, la terra per colonna; la verifica nel browser (scendere in cantina dal nucleo, nella fogna dalla scala di servizio, alla banchina dalla bocca; il taglio) — **fatto con T612** ([ADR-0314](../adr/0314-il-sottosuolo-del-complesso.md): il tombino per la scala a pioli, la terra per colonna come buco sulle sole colonne scavate) | claude · max · 8 % | U1 |
| U3 | **Le reti fra blocchi**: le linee e le dorsali disegnate dal kernel sulla scala del mondo, le cuciture, la regola per rete (D2), le mancanze dove una rete rinuncia — **fatto con T613** ([ADR-0316](../adr/0316-le-reti-del-sottosuolo-del-mondo.md): le linee, il pezzo di ogni blocco nell'id del suo modello, le cuciture dove il pezzo dice, la regola per rete provata offline, le mancanze; e **U3b** fatto con T635 ([ADR-0319](../adr/0319-il-passante-sotto-l-anello.md): il passante sotto l'anello fra due complessi vicini, il cammino da una forma all'altra sotto terra, la riga di ogni linea fissata per linea, le cuciture che il mondo alimenta dalle scale proprie del blocco accanto)) | claude · high · 5 % | U2, D2 |
| U4 | **Il sottosuolo per universo**: le premesse e i programmi del sottosuolo di `aurora` (cantine e cripte) e dello steampunk (fogne e gallerie del vapore), l'Architetto che li scrive alla Genesi come le masse (M4, D5) — **fatto con T614** ([ADR-0317](../adr/0317-il-sottosuolo-per-universo.md): le premesse dei sottosuoli come dati del modulo, le cripte come aspetto delle cantine, le gallerie del vapore sulle lettere della metropolitana, il mondo che offre solo le reti del set, il nucleo di una casa di due piani che scende, `proveUnder` e `genesis.under`) | claude · high · 4 % | U2, D4, D5 |

L'ordine: U1 → U2 → U3 e U4. In tutto circa il **22 %** più la verifica nel browser di U2. Il treno e chi abita sotto vengono dopo.

## 8. I nomi proposti

| nome | inglese nel codice | che cosa |
|---|---|---|
| massa del sottosuolo | `underMassing` (il programma `massings[].under`) | gli strati di vani sotto un complesso, una lettera per vano |
| set del sottosuolo | `under` (un `BrickSetSpec` con `layer: "under"`) | i tasselli sotto il suolo: terra, cantine, fogne, gallerie, banchine, scale |
| giunto | `joint` (`joinUnderground`) | dove il sottosuolo tocca il complesso: il nucleo che scende, la bocca, il coperchio |
| bocca | `mouth` | l'apertura di una scala nel vicolo o nella strada, con la ringhiera |
| cucitura (del sottosuolo) | `seam` | dove una rete esce dal blocco verso quello accanto |
| scala di servizio | `service stair` | la scala che scende dalla strada a una fogna |

(«Massa», «tassello», «vano», «set» sono già nel glossario, ADR-0295.)

## 9. Che cosa non è provato

- **Nel gioco e nel browser**: niente; il taglio per chi sta sotto (T416) e il buco del terreno su tutta l'impronta di un blocco non sono stati visti.
- **Gli altri universi**: solo `neapolis`; `aurora` e lo steampunk non hanno masse del sottosuolo (fatto poi con T614, ADR-0317).
- **Le reti fra blocchi**: le cuciture sono nei punti giusti, ma nessun blocco accanto è stato tessuto.
- **La massa come programma MarkovJunior**: il piano è in TypeScript; che un programma lo scriva con le stesse garanzie (le bocche prima) è da provare.
- **Le cose sotto terra**: nessun arredo, nessuna persona, nessun treno; la luce sotto terra è quella del taglio di oggi.
- **Il colore dagli strati**: la terra e il tufo sono lettere del set, non gli strati del luogo.
