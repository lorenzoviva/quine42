# La quinta prova delle strutture modulari: le scelte per edificio, la vestizione delle facciate, i tetti (T568)

Lo studio è [`docs/design/strutture-modulari.md`](../../../docs/design/strutture-modulari.md) (§ 14); le prove di prima sono in
[`../grande/`](../grande/README.md) (T543, il riferimento), [`../estratti/`](../estratti/README.md) (T557) e [`../conferma/`](../conferma/README.md)
(T559). La risposta dell'autore a T559 (28/11): i set estratti dai modelli del banco sono pieni di dettagli ma **incoerenti, strani,
irrealistici**, il tetto della locanda diventa una terrazza piatta; i quartieri di T543 restano il riferimento. La causa: tasselli di modelli
diversi mescolati dalla `wfc` vano per vano, senza nessuna scelta che valga per l'edificio intero. E una premessa che vale più del resto: **la
massa dipende dall'universo** (`neapolis` quella di T543 più le villette e qualche grattacielo, brutalisti; `aurora` mai oltre tre piani, case
piccole e staccate, coi giardinetti; lo steampunk una via di mezzo). Qui c'è questo, ripartendo dal set e dalla via A di T543, senza chiamate ai
modelli e senza toccare il gioco.

```bash
npx vite-node lab/scripts/strutture-modulari-coerenti.ts -- [--semi 4] [--foto] [--json lab/strutture-modulari/coerenti/misure.json]
```

Circa quattro minuti e mezzo con 4 semi e le foto (otto terreni, il cammino del kernel su ognuno, T543 e T559 rifatti per il confronto);
`misure.json` è quella corsa, i programmi come testo in `programmi/`.

## L'idea in una riga

La `wfc` di T543 decide **solo la struttura** (stanze, porte, corridoi, scale, nuclei, portici, cortili, giardini, terrazze); **ogni edificio
sceglie una volta**, prima dell'onda, la sua **tipologia** (stile, tavolozza, finestre, ritmo delle campate, balconi, cornici, zoccolo, pian terreno,
tetto); il **dettaglio** è un passo di vestizione sopra la massa (un programma MarkovJunior per tutte le facciate) e il **tetto** un passo suo sul
contorno della massa (un programma MarkovJunior per tetto).

## I file

| file | che cosa |
|---|---|
| `tasselli.ts` | **il set strutturale**: i tasselli di T543 senza finestre, balconi, logge, nicchie e marcapiani (le pareti sono muri, porte o il portone; le lettere dell'edificio sono neutre), un set per ambientazione invece di uno per stile (51 tasselli in `neapolis`, 45 in `aurora`, 46 nello steampunk, con l'aria); in più la **cima del nucleo senza torrino** (per gli edifici col tetto a falde), i **giardini** col recinto e il cancello, la **scala esterna** che porta anche a una porta (il «profferlo»); le cose dei cortili e dei terrazzi corrette dove il cammino del kernel le trovava d'intralcio (§ «Che cosa ha insegnato») |
| `masse.ts` | **le masse per ambientazione**, programmi MarkovJunior col **livello degli edifici** in cima (ogni colonna di un edificio tiene il simbolo dell'edificio) e la **scelta** (`choiceXml`): per ogni edificio non ancora scelto una tipologia per peso (`one`), che si spande sulle sue colonne (`all`). `neapolis`: la massa di T543 con la copia di ogni palazzo nel livello degli edifici e la scelta in fondo (sotto il flusso di prima, come T543), i palazzi di un piano spezzati in edifici loro (i «bassi»); la **villetta** e la **torre** su un lotto loro. `aurora` e lo steampunk: masse nuove (sotto la semantica del contratto): un'impronta si posa solo dove il suo bordo è libero, il nucleo e la scala esterna scritti dalla regola che posa l'edificio |
| `edifici.ts` | **le tipologie** (sette in `neapolis`, quattro in `aurora`, tre nello steampunk), gli edifici letti dal livello degli edifici, e **le maschere dell'onda** (`cellMasks`, la `map` dalla massa): la lettera della massa, **mai un passaggio verso un altro edificio** (il muro di confine), una porta su ogni vano del pian terreno di una bottega sulla strada, la porta in cima alla scala esterna, il recinto del giardino sulla strada e solo lì, nessun tassello di più vani fuori dalla griglia; la tavolozza di un complesso (`Colours`) |
| `onda.ts` | **l'onda** di T543 (la via A, lo stesso risolutore e lo stesso ordine dei divieti) con le maschere; **il nodo nel motore del gioco** con una lettera composta per maschera e la sua `map` (`engineRun`); **la ricucitura** di T543 con le maschere (non apre mai fra due edifici) |
| `voxel.ts` | i voxel del complesso: ogni vano nella tavolozza del suo edificio, la scala esterna in quella della casa a cui sale, fuori quella dell'ambientazione |
| `facciate.ts` | **la vestizione delle facciate**: il kernel impagina ogni facciata dalla tipologia del suo edificio (gli assi delle finestre dal ritmo delle campate, uguali su ogni piano; i piani dei balconi; le righe dei marcapiani, della cornice, dello zoccolo; i pluviali; le insegne; il graticcio e i semi delle sue saette; le lame della torre; i pannelli sotto i nastri), **un programma MarkovJunior** (`FACADE_XML`, uno per tutte le facciate di ogni ambientazione) le disegna su un foglio con tutte le facciate del complesso, il kernel le rimette al loro posto nella tavolozza dell'edificio |
| `tetti.ts` | **i tetti**: i tetti di un complesso (le cime degli edifici), una terrazza solo dove una scala arriva, gli altri a padiglione o a falde; **un programma MarkovJunior** (`roofXml`) per tipo e pendenza che li alza livello per livello sul contorno, coi comignoli e gli abbaini |
| `complesso.ts` | il complesso dal seme ai voxel, ogni passo misurato (la massa, le maschere, l'onda, la ricucitura, i voxel, le facciate, i tetti); un seme che l'onda rifiuta passa al seguente |
| `coerenza.ts` | **la coerenza in numeri**, uguale per T543, T559 e questa prova: finestre allineate, ritmo delle campate, campate con un'apertura, forme di finestra e colori per edificio, tetti a falde o piatti, distanza di colore fra gli edifici; e **le premesse della massa**: piani, edifici che si toccano, distanza fra gli edifici, verde, impronta, densità |
| `programmi/` | i programmi come testo: le masse di ogni ambientazione e terreno, le facciate, i sei tetti |
| `misure.json` | la corsa di 4 semi con le foto |
| `../../scripts/strutture-modulari-coerenti.ts` | lo script |

## Le tipologie

| ambientazione | tipologie (peso nel quartiere) |
|---|---|
| `neapolis` | **palazzina ocra** (persiane verdi, balconi al piano nobile, cornicione, zoccolo di piperno, botteghe con le insegne; 0,3), **palazzina rosa** (finestre incorniciate col timpano, un balcone a ogni piano, pian terreno bugnato; 0,25), **palazzina gialla** (due finestre a campata con le persiane, balconi all'ultimo piano, botteghe; 0,2), **palazzina di tufo a vista** (cornici di piperno, balconi al piano nobile, la grana della pietra; 0,15), **casa popolare** (cemento a vista, nastri di finestre coi montanti, pannelli azzurri sotto, tutte uguali; 0,1); sui loro lotti la **villetta** brutalista (cemento, legno, vetrate profonde, la terrazza con la pergola) e la **torre** brutalista (dieci piani su pilotis, nastri fra lame color ocra, la terrazza col torrino) |
| `aurora` | **graticcio bianco** (travi scure e saette, finestrelle con gli scuri, falde di coppi, un comignolo), **graticcio ocra** (bifore, padiglione d'ardesia con gli abbaini), **pietra** (finestre ad arco, falde di coppi, due comignoli), **intonaco rosa** (scuri verdi, marcapiani, padiglione, l'insegna di una locanda) |
| steampunk | **mattoni rossi** (alte finestre ad arco cerchiate di ferro, falde di rame verde), **mattoni bruni** (oblò a due a due, padiglione di rame, tre comignoli, insegne), **ferro e vetro** (vetrate a griglia, falde di rame) |

Un edificio prende la sua tipologia una volta, dalla massa: le sue facciate hanno tutte le stesse finestre sugli stessi assi, gli stessi marcapiani,
la stessa cornice e lo stesso zoccolo; il suo tetto è uno; due edifici accanto hanno un muro di confine e niente passa fra loro.

## Le masse per ambientazione

- **`neapolis`**: la massa di T543 così com'è (insulae a corte, palazzi di uno-quattro piani sulle strade, un nucleo per palazzo, androne,
  portici, ponti). Il palazzo è quello di T543 (le colonne della stessa altezza accanto): la copia lo porta nel livello degli edifici prima che i
  piani si alzino, e la scelta in fondo gli dà la tipologia; i palazzi di **un piano** (senza nucleo, niente da spartire) sono **spezzati in edifici
  loro** da semi sparsi (i «bassi» lungo la strada, ognuno col suo tettuccio). Le regole sono quelle di T543; il generatore tira altrimenti (un
  nodo in più), quindi allo stesso seme l'androne e i portici cadono altrove. Le aggiunte brutaliste: la **villetta** (3 × 3 vani, due piani, il
  nucleo fino al torrino e la terrazza con la pergola, il giardino col recinto) e la **torre** (4 × 4 vani, dieci piani su pilotis, la piazza
  attorno). La torre sta sul lotto di un luogo: il lotto di un blocco ha 480 × 480 voxel e i 40 milioni di celle di `FORM_LIMITS` gli danno al
  più cinque strati di 32 voxel (domanda D4).
- **`aurora`**: case di 2 × 2, 2 × 3 e 3 × 3 vani (5-7 m di lato), di uno-tre piani, **mai a contatto**: una regola posa un'impronta solo dove
  il suo bordo è libero (una strada, l'anello, un vano libero); una casa di due o tre piani su 3 × 3 ha il nucleo in un angolo, una di due su
  un'impronta più piccola la **scala esterna** fino alla porta del piano di sopra, con la casella davanti al piede tenuta libera come vialetto. I
  vani liberi sono giardini (col recinto sulla strada), l'anello e le strade del blocco vialetti di terra battuta. Tetti tutti a falde.
- **steampunk** (la riga che il task chiede): impronte di 3 × 3 e 3 × 4 vani staccate da un vicolo o da un cortile, due-quattro piani, il nucleo
  in un angolo; con il torrino e la terrazza poco meno della metà, gli altri con la cima del nucleo sotto un tetto a falde; cortili di ciottoli.

**Le premesse misurate** (il blocco, 4 semi; «distanza» i vani di terra libera fra un edificio e il più vicino):

| | edifici | piani (il più alto, in media) | edifici che ne toccano un altro | distanza dal più vicino | verde della terra libera | impronta (vani) | densità |
|---|---|---|---|---|---|---|---|
| T543 (blocco, seme 1) | 7 | 4, 2,1 | 57 % | 0,4 | 2-9 % | 17,4 | 72 % |
| **`neapolis`** | 8 | 3,75, 1,75 | **84 %** | 0,16 | 0 % | 16,1 | 76 % |
| **`aurora`** | 5,5 | **2,5 (mai oltre 3)**, 1,8 | **0 %** | **1,1** | **69 %** | 8,3 | 27 % |
| **steampunk** | 3,5 | 4, 3,1 | 0 % | 3,1 | 0 % | 12 | 24 % |
| T559 (moderna, steampunk, locanda) | 4-10 | 2-3 | 0 % | 1,1-2,3 | 0 % | 4-10,5 | 24-31 % |

`neapolis` tiene la massa di T543 (i palazzi accostati, le corti); `aurora` non ha mai una casa contro un'altra, sta sotto i tre piani e ha due
terzi della terra libera a giardino; lo steampunk sta in mezzo per altezza e per impronta, con i vicoli.

## Le misure (4 semi, `misure.json`)

**La regola 10** sul grafo dei tasselli dalle strade e dall'anello, prima e dopo la ricucitura di T543 (con le maschere: mai fra due edifici).
«Sopra» sono le stanze e i corridoi dei piani alti, «scale» i nuclei, le cime, i torrini e le scale; «terrazze» i vani di terrazza (`R`) raggiunti:
quelli che nessuna scala raggiunge **diventano tetti a falde o a padiglione**, mai una terrazza per caso.

| ambientazione | terreno | tentativi dell'onda | pian terreno prima / dopo | piani alti prima / dopo | scale dopo | terrazze raggiunte (le altre: falde) | tetti: terrazze, falde o padiglione, comignoli, abbaini |
|---|---|---|---|---|---|---|---|
| neapolis | lotto | 1 | 90 / **100 %** | 42 / **97 %** | 100 % | 54 di 86 | 5, 6, 6, 0 |
| neapolis | blocco | 1-9 | 91 / **99 %** | 70 / **99 %** | 100 % | 296 di 442 | 19, 33, 33, 0 |
| neapolis | villetta | 1 | 96 / **100 %** | 39 / **100 %** | 100 % | 28 di 28 | 4, 0, 0, 0 |
| neapolis | torre | 1 | — | 72 / **100 %** | 100 % | 56 di 56 | 4, 0, 0, 0 |
| aurora | lotto | 1 | 100 / **100 %** | 100 / **100 %** | — | — | 0, 6, 7, 5 |
| aurora | blocco | 1 | 100 / **100 %** | 83 / **100 %** | 100 % | — | 0, 34, 43, 41 |
| steampunk | lotto | 1 | 88 / **100 %** | 71 / **100 %** | 100 % | 7 di 7 | 1, 3, 7, 0 |
| steampunk | blocco | 1 | 92 / **100 %** | 47 / **100 %** | 100 % | 58 di 58 | 7, 9, 21, 0 |

Nessun seme rifiutato (32 corse). Nel blocco di `neapolis` restano fuori 3 vani del pian terreno su 419 e 6 dei piani alti su 532 (come in T543,
99 %). **Il cammino del kernel** (`walkIn` sui voxel finali, con le facciate e i tetti, l'intero lotto o l'intero blocco) e il grafo dicono
**la stessa cosa in tutti gli otto terreni**: 104, 351, 26, 161, 12, 80, 44 e 164 vani raggiunti dai due, nessuno da uno solo (1-4 s a cammino).
Prima delle correzioni di questa prova non era così (§ «Che cosa ha insegnato», 2-4).

**Le stanze**: in `neapolis` 21 a blocco (la più grande 22 vani), in `aurora` 13 (le case hanno stanze di 4-6 vani), nello steampunk 13,5 (8
vani); tasselli usati 36 di 50 in `neapolis` (4,5 bit), 26 di 44 in `aurora` (3,9), 27 di 45 nello steampunk (3,9).

**Nei tetti del mondo** (il nodo `wfc` nel motore del gioco con `WORLD_NODE_LIMITS` e `FORM_LIMITS`, una lettera composta per maschera; i
programmi controllati da `worldNodeErrors`, che non dice niente su nessuno):

| ambientazione | terreno | griglia (voxel) | celle d'onda, motivi, MB | lettere composte | il motore | foglio delle facciate | tetto più grande |
|---|---|---|---|---|---|---|---|
| neapolis | lotto | 224 × 224 × 160 | 245, 265, 2,1 | 44 | la stessa griglia, 1,3 s | 160 × 45 × 130 | — |
| neapolis | blocco | 480 × 480 × 160 | 1 125, 265, 9,7 | 61 | la stessa griglia, 2,1 s | 416 × 108 × 130 (5,8 M) | 1,4 M celle |
| neapolis | villetta | 224 × 224 × 128 | 196, 265, 1,7 | 20 | la stessa griglia, 1,4 s | 96 × 36 × 66 | — |
| neapolis | torre | 224 × 224 × 352 | 539, 265, 4,6 | 20 | la stessa griglia, 1,8 s | 128 × 36 × 322 | — |
| aurora | lotto | 224 × 224 × 160 | 245, 232, 1,8 | 19 | la stessa griglia, 1,2 s | 96 × 36 × 66 | 0,9 M |
| aurora | blocco | 480 × 480 × 160 | 1 125, 232, 8,5 | 23 | la stessa griglia, 1,8 s | 96 × 324 × 66 | 0,9 M |
| steampunk | lotto | 224 × 224 × 160 | 245, 237, 1,9 | 20 | la stessa griglia, 1,2 s | 96 × 36 × 130 | — |
| steampunk | blocco | 480 × 480 × 160 | 1 125, 237, 8,7 | 23 | la stessa griglia, 1,8 s | 128 × 144 × 130 | 1,9 M |

**I tempi** di un complesso intero, in media (ms: massa, maschere, onda, ricucitura, voxel, facciate, tetti; il motore di sopra a parte):

| | massa | maschere | onda | ricucitura | voxel | facciate | tetti | in tutto |
|---|---|---|---|---|---|---|---|---|
| neapolis blocco | 14 | 41 | 1 030 | 6 | 852 | 1 189 | 1 856 | **5,0 s** |
| aurora blocco | 8 | 40 | 716 | 1 | 494 | 601 | 2 137 | **4,0 s** |
| steampunk blocco | 13 | 33 | 730 | 2 | 586 | 593 | 868 | **2,8 s** |
| i lotti | 6-14 | 10-19 | 150-211 | 0-2 | 100-204 | 139-393 | 0-407 | **0,8-1,2 s** (torre 1,4) |

Le facciate girano in un programma solo su un foglio (2-6 milioni di celle); i tetti in un programma per tetto (un ritaglio fino a 1,9 milioni di
celle), da 120 a 300 ms l'uno: sono la parte lunga. Un blocco intero sta sotto i 5 s.

**La varianza** (il blocco; distanze da 0, uguali, a 1, niente in comune): fra due semi la massa cambia il 27 % dei vani in `neapolis`, il 19 %
in `aurora`, il 22 % nello steampunk; le tipologie in gioco distano 0,56, 0,23, 0,46, i colori 0,56, 0,42, 0,47; a massa ferma l'onda sola cambia
il tassello o la simmetria del 77 %, 60 % e 72 % dei vani (T543: 85 %); **fra gli edifici dello stesso blocco** i colori distano 0,88, 0,88 e 0,61
(T543 0,03-0,09: un set, un aspetto per tutto il quartiere; T559 0,36-0,88).

## La coerenza e il dettaglio, accanto a T543 e T559

Lo stesso blocco (il primo seme) di ogni prova, misurato allo stesso modo (`coerenza.ts`, `../conferma/dettaglio.ts`); «senza vestizione» è il
complesso di questa prova coi soli tasselli strutturali, senza le facciate e i tetti.

| | finestre allineate | campate a ritmo | campate con un'apertura | forme di finestra per edificio | colori per edificio | edifici col tetto a falde | bordi di materiale | rilievo |
|---|---|---|---|---|---|---|---|---|
| T543 `palazzina` | 57 % | 4 % | 48 % | 1,5 | 1 | 0 % | 13 % | 12 % |
| T543 `popolare` | 56 % | 7 % | 47 % | 2,3 | 1 | 0 % | 13 % | 12 % |
| T543 `villa` | 45 % | 4 % | 50 % | 2,3 | 1 | 0 % | 13 % | 13 % |
| T559 `moderna` | 39 % | 0 % | 19 % | 2,5 | 1 | 0 % | 34 % | 17 % |
| T559 `steampunk` | 39 % | 0 % | 14 % | 5 | 1 | 0 % | 27 % | 21 % |
| T559 `locanda` | 0 % | — | 15 % | 1 | 1 | 10 % | 12 % | 17 % |
| **T568 `neapolis`** | **94 %** | **62 %** | **89 %** | 1,5 | 1,75 | 13 % | **20 %** | **16 %** |
| **T568 `aurora`** | **100 %** | **75 %** | **100 %** | **1** | 1,8 | **100 %** | **36 %** | **17 %** |
| **T568 steampunk** | **92 %** | **86 %** | **98 %** | **1** | **1** | 50 % | **31 %** | 13 % |
| T568 `neapolis`, senza vestizione né tetti | — | 0 % | 17 % | — | 1 | 0 % | 9 % | 11 % |
| T568 `aurora`, senza | — | 0 % | 27 % | — | 1 | 0 % | 11 % | 11 % |
| T568 steampunk, senza | — | 2 % | 9 % | — | 1 | 0 % | 9 % | 10 % |

- **Le finestre una sopra l'altra**: 92-100 % contro il 45-57 % di T543 e lo 0-39 % di T559. Ciò che resta fuori in `neapolis` sono le finestre
  sopra un vano di nucleo o di scala (le feritoie), sopra una porta del piano aperta dalla ricucitura, e i balconi alla francese sopra le finestre
  normali del piano terra (allineati, ma più alti: la misura li conta come allineati solo se si sovrappongono di metà).
- **Il ritmo delle campate** (tutte le campate di una fila con le aperture negli stessi punti): 62-86 % contro il 4-7 % di T543 (finestra, balcone,
  loggia, muro cieco, nicchia scelti vano per vano) e lo 0 % di T559. Ciò che lo rompe in questa prova: il nucleo (le sue feritoie, niente finestre),
  una porta aperta dalla ricucitura, la scala esterna davanti a una campata.
- **Le campate con un'apertura**: 89-100 % (T543 47-50 %, T559 14-19 %); **una forma di finestra per edificio** (1-1,5: le palazzine coi balconi
  ne hanno due, la finestra e la portafinestra); **un colore per edificio** (1-1,8: il muro e, dove supera il 15 %, lo zoccolo o il bugnato; la
  grana di un mattone o di una pietra è lo stesso colore). T543 aveva un colore per edificio perché aveva un colore per quartiere.
- **I tetti**: in `aurora` tutti a falde o a padiglione, nello steampunk metà (gli altri sono le terrazze dei torrini), in `neapolis` i bassi e i
  tetti che nessuna scala raggiunge (19 terrazze e 33 tetti a padiglione in 4 blocchi; per edificio, a maggioranza, il 13 %: i palazzi grandi tengono
  la terrazza col torrino di T543). **Nessuna terrazza per caso**: ogni terrazza rimasta è raggiunta.
- **Il dettaglio**: la vestizione raddoppia o triplica i bordi di materiale (9-11 % → 20-36 %) e alza il rilievo (10-11 % → 13-17 %): `neapolis`
  sta sopra T543 (20 % e 16 % contro 13 % e 12 %), `aurora` e lo steampunk al livello di T559 (31-36 % contro 27-34 %), coerenti.

## Le foto

| | |
|---|---|
| `foto/accanto-a-t543-e-t559.png` | **il confronto**: il blocco del primo seme alla stessa vista e alla stessa larghezza della foto di T559 (`accanto-a-t543.png`): in alto T543 (`palazzina`, `popolare`, `villa`), in mezzo T559 (`moderna`, `steampunk`, `locanda`), in basso questa prova (`neapolis`, `aurora`, steampunk) |
| `foto/prima-e-dopo-la-vestizione.png` | lo stesso blocco di `neapolis` e di `aurora` coi soli tasselli strutturali e poi con le facciate e i tetti: ciò che fanno i due passi |
| `foto/neapolis-blocco.png`, `foto/aurora-blocco.png`, `foto/steampunk-blocco.png` | il blocco del primo seme a tutti i voxel, dal davanti e dal retro (come `via-a-blocco.png` di T543 e `<set>-blocco-due-lati.png` di T559) |
| `foto/neapolis-insula-villetta-torre.png` | i tre lotti di `neapolis`: l'insula di T543, la villetta, la torre |
| `foto/<ambientazione>-blocchi-semi.png`, `foto/<ambientazione>-lotti.png` | tre semi del blocco e del lotto |
| `foto/edifici-da-vicino.png` | tre edifici per ambientazione a tre pixel per voxel: le persiane, i balconi, il bugnato, i timpani; il graticcio con le saette, le bifore, gli abbaini, i comignoli; gli oblò, gli archi, il rame |

## Che cosa ha insegnato, in ordine

1. **La coerenza viene dalla scelta per edificio, non dal set**: lo stesso set strutturale dà in `neapolis` palazzine ocra, rosa, gialle e di tufo
   e case popolari, in `aurora` case a graticcio, di pietra e intonacate; quello che le tiene insieme è una scelta sola per edificio, fatta dalla massa
   prima dell'onda (un simbolo nel livello degli edifici), e due passi che la leggono. Il set di T559 non poteva: le facciate stavano nei tasselli, e
   i tasselli venivano da modelli diversi.
2. **Un edificio è un edificio solo se niente passa al vicino**: senza il muro di confine una stanza attraversava due palazzi di tipologie
   diverse. Le maschere vietano un passaggio verso un altro edificio; la ricucitura le rispetta; ogni edificio si raggiunge da sé (il suo nucleo, la
   sua scala esterna, le sue porte).
3. **Il cammino del kernel vede ciò che il grafo non vede**: tre tasselli di T543 chiudevano una porta senza che le facce lo dicessero (i pali dei
   panni stesi davanti al mezzo di un lato, la chioma di un albero ad altezza d'uomo, una panchina davanti a una porta); un voxel di zoccolo bastava
   a chiudere il varco di striscio rimasto. Spostati agli angoli e alzati sopra il corpo, grafo e cammino concordano in tutti i terreni. Va nel
   collaudo di un set (domanda D8).
4. **La scala esterna vuole il suo accesso**: il piede di un profferlo finiva contro il muro di un'altra casa, o contro il piede di un'altra scala;
   la regola che posa la casa tiene libera la casella davanti al piede, con una lettera che solo un bordo può prendere.
5. **Una porta in cima a una scala si chiede**: la testa della scala esterna e la porta del piano di sopra sono due vani; senza chiederla la `wfc`
   mette un muro (una faccia aperta di fuori finisce bene su un muro). Le maschere la chiedono; dove nessun tassello la regge si tiene il resto.
6. **Il nucleo apre verso l'edificio**: la regola che posa il nucleo deve metterne il pianerottolo con la porta verso l'interno; girato verso
   l'esterno, ai piani alti la porta dà sull'aria e l'onda dice no.
7. **La cima del nucleo è una tromba come il torrino**: il secondo vano della cima senza torrino è il vuoto sopra le rampe; contato come un vano dove
   si sta, il cammino «non lo raggiungeva».
8. **Le facciate si impaginano, poi si disegnano**: il kernel sa gli assi, i piani, dove sono le porte e dove finisce un edificio; il programma
   MarkovJunior, uno solo, disegna con regole locali (cornici, persiane, davanzali, timpani, archi e oblò arrotondando gli angoli, balconi con la
   ringhiera, marcapiani e cornicioni in uno, due o tre passi, il bugnato coi giunti, le saette del graticcio cresciute in diagonale, la grana).
   Lo zoccolo va dopo le finestre, o le toglie.
9. **Il tetto a padiglione è una regola sola**: un voxel di tetto dove tutto sotto è tetto o pieno; su un rettangolo è il padiglione, su una L ha
   le converse, contro un muro più alto si appoggia, sopra un abbaino fa il suo tettuccio; lungo un asse solo è la falda coi timpani. La pendenza
   bassa dove la griglia non ha posto.
10. **La massa per ambientazione si misura**: piani, contatti, distanze, verde dicono subito se una massa rispetta la premessa dell'universo
    (`aurora`: 0 % di case che si toccano, mai oltre tre piani, 69 % di verde).

## Che cosa non fa

- **L'altezza dei piani per edificio** non c'è: la griglia dei vani ha piani di 32 voxel per tutti, e un'altezza diversa per edificio vorrebbe che
  il kernel stirasse i voxel di ogni edificio (fattibile coi muri di confine, ma i ponti di T543 fra due edifici e i 40 milioni di celle del blocco
  la limitano; domanda D3). Ogni edificio sceglie il resto: stile, tavolozza, finestre, ritmo, tetto.
- **La densità più alta sulle facciate** non c'è: la vestizione gira a 16 voxel per casella come il resto (domanda D5).
- **I tasselli non variano per seme**; le tipologie sono scritte a mano in questo laboratorio (nel gioco: il Concilio, domanda D2).
- **Niente è nel kernel, nel renderer o sul filo**: le maschere, la ricucitura, i passi delle facciate e dei tetti sono del laboratorio; il motore ha
  eseguito l'onda nei tetti del mondo e scritto la stessa griglia, i due programmi della vestizione girano nel motore sui loro fogli.
- **Il terreno è in piano**; i tempi sono di una macchina carica di altri agenti.
- **La massa di `neapolis`** gira sotto il flusso di prima, come in T543; le masse nuove, le facciate e i tetti sotto la semantica del contratto.
