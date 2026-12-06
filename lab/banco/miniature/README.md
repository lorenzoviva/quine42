# Le strutture in miniatura, le casette del seme e il torchio dappertutto (T675)

Il 5/12 sera, nella run 4 della beta (sei copie in `worktrees/beta-run-4/universes/`, kernel 0.13.39, da soli, via diretta ad Anthropic),
l'autore ha visto:

1. in neapolis, sidera, thalassa e aurora **case evidentemente a due piani mostrate come case a un piano in miniatura**, dentro due caselle
   calpestabili, una occupata da un mobile (in thalassa «una bellissima fattoria in miniatura");
2. in orichalcum e sidera **casette 2 × 2 col tetto di mattoni in stile medievale «di aurora»**, e il **prefabbricato** che il kernel mostra
   finché il modello manca (in aurora quello col tetto di paglia, piccolissimo; negli altri quello con le tegole);
3. in orichalcum **una casetta col tetto di paglia in centro con la mesh per metà dentro una casa**, che tornando in centro non c'era più;
4. in sidera **un edificio a metà fra lo stile di orichalcum e quello di sidera con davanti un grande torchio da stampa in ghisa**, ripetuto un
   po' in tutto l'universo.

Tutto qui è misurato offline, senza chiamate e senza scrivere negli universi, con `lab/scripts/strutture-in-miniatura.ts` (sotto, «Come si
rifà») sui sei universi com'erano alla fine della run (`misure-fine-run.md`) e coi modelli e i moduli del tag `prima-della-run-4`, i luoghi come
la run li ha lasciati (`misure-inizio-run.md`), entro 3 luoghi dal centro (49 luoghi a universo); la storia di ogni programma dal git degli
universi. Le foto in `foto/` sono alla scala del mondo, 80 pixel a casella, accanto alla persona generica (1,5 caselle).

## In breve

Quattro famiglie di cause, tutte nel codice o nei piani e nelle librerie di prima della run (la run le ha solo mostrate, e in sidera e aurora ne
ha scolpite o composte altre); nessuna viene dalla rigenerazione dei modelli né dalle carte portate.

| Ciò che si è visto | Causa | Dove | Rimedio |
|---|---|---|---|
| 1. Case a due piani in miniatura | Strutture chieste **Medie** (2,5 caselle a 20 voxel) per concetti di edifici a più piani: lo Scultore mette i due piani nella scatola, piani da 1-1,25 caselle e porte che scendono a 0,65 (una persona è alta 1,5); i controlli della porta e dei piani girano solo dalla Grande in su | `agents/sculptor.ts:945`, `modeldirector.ts:226`, `kernel.ts:3290` e `6397`; i piani del Cartografo della generazione | kernel: porta e piano a ogni taglia, una Media ha un piano; dati: riscolpire le voci trovate (≈ 0,3 $ l'una) |
| 2. Casette medievali e prefabbricato | Il **generico del seme** della classe del lotto (`structure` «Casa a graticcio», coppi; `building` «Casetta», paglia) al posto di ogni modello che manca, in ogni mondo; in aurora le case comuni **sono** quei generici (niente `commonHouse`) | `forms.ts:1441`, `kernel.ts:6401-6423`, `modeldirector.ts:368`; in orichalcum 15 lotti attorno al centro senza il loro modello, la stazione compresa | kernel: al posto di un modello che manca la casa comune del mondo; dati: scolpire le mancanti di orichalcum; decisione su aurora |
| 3. La casetta di paglia di orichalcum | La **pompa di ghisa** (`obj.pompa-di-ghisa-con-abbev`, classe `building`) senza modello fino alle 21:12 si disegnava come la Casetta del seme, sulla casella accanto al lotto 5 × 5 di una casa comune che ne sborda di 0,6 caselle; scolpita la pompa, la casetta è sparita | `forms.ts:1441`; commit `c41cce0` dell'universo | kernel: una cosa non veste mai il generico di un edificio; lotti 5 × 5 da ritagliare |
| 4. Il torchio in tutto sidera | La libreria di sidera ha nel ruolo `craft` solo stamperie (4) e le sole due voci Medie sono stamperie senza ruolo; il torchio è un mobile Grande che il Cartografo metteva dentro ogni stamperia e il compositore mette anche per strada; senza posto dentro, il kernel lo posa in un'altra casa o davanti | `kernel.ts:3290`, `distributions.ts:289-296`, `kernel.ts:6748-6777` | kernel: un tetto alla ripetizione e i mobili Grandi fuori dai mobili «dentro»; dati: ruoli e voci nuove |

Il nome **«aurora»** delle sei copie (dal seme) non porta modelli da un universo all'altro (forme e luoghi hanno chiavi loro), ma sceglie il set
dei complessi di aurora per sidera, astra e thalassa, che non dicono il loro `setting`: oggi è latente (i loro complessi sono spenti), ed è già
nelle loro distribuzioni (i quartieri «borgo» e «contrada»). Sotto, § 5.

## Le vie escluse

- **La rigenerazione dei modelli** (`--rigenera modelli`, ADR-0216, `vpt`, `shownRank`): i sei universi sono nati dalla radice del contratto
  0.13 fra il 30/11 e il 3/12 («nasce dal seme del kernel»; orichalcum con la Genesi del 2/12) e nessun commit della loro storia è di una
  rigenerazione; ogni programma di struttura viene dallo Scultore del `ModelDirector` (gemini-4-neon alla generazione, claude-opus-5-5 nella
  run) o dal seme. Nessuna voce ha un `vpt` suo, tranne quelle del seme (`object`, gli schermi, `struttura-locanda-del-cinghiale` a 16).
- **Le carte portate** (`--porta`, ADR-0319): solo neapolis e sidera ne hanno, e solo di classi piccole (forme comuni, un venditore, un
  traghettatore: `PORT_CLASSES` non ammette strutture né edifici).
- **La cache delle forme per nome dell'universo**: la chiave di una forma è il testo del programma con seme, scatola e tinta, mai il nome
  (`formCacheKey`, `src/render/forms.ts:87`); la porta 4840 della run non tiene le forme su disco (`LASTING_PORTS`, `forms.ts:44`).
- **I luoghi di un altro universo**: la chiave di un piano è nome, seme e firma del mondo (`recordKey`, `kernel.ts:2264`); nome e seme sono gli
  stessi nelle sei copie («aurora», 1337) ma la firma no (`914a2069`, `73eb932c`, `51a8277a`, `7b32daad`, `de13f471`, `b3728f02`): nessuna mappa
  di un universo è leggibile da un altro, nemmeno dalla vecchia IndexedDB (`UniverseChunks.load`, `universes.ts:826`).

## 1. Le case a due piani in miniatura

**La misura** (fine della run, entro 3 luoghi, in caselle; i piani che il programma disegna sono le file di finestre, l'altezza di ognuno è
quella visibile divisa per le file, tetto compreso, quindi per eccesso; i piani raggiunti sono quelli in cui il cammino dello Scultore entra
dalla porta, `habitableParts`; la porta è quella che l'azione `open` apre):

| Universo | Voce | Lotti | Come si mostra | File di finestre · piani raggiunti · porta | Da dove |
|---|---|---|---|---|---|
| aurora | `struttura-casa-del-borgomastro-a--medium` «Casa del borgomastro, a due piani» (building Media, vpt 20) | 4 × 4 di `stone-village` (0,-1; 0,0) | 2,35 × 2,05 × 2,50 | 2 da 1,25 · 0 · 0,65 | Scultore, 2/12 19:13 |
| aurora | `struttura-locanda-del-cinghiale-c-medium` «Locanda del Cinghiale, con la cantina delle botti» | 4 × 4 di `stone-village` (-1,-1; -1,0) | 2,35 × 1,95 × 2,45 | 2 da 1,23 · 0 · 0,65 | Scultore, 2/12 19:22 |
| thalassa | `struttura-la-casetta-del-fattore--medium` «una casetta di fattore di pietra di corallo» (building Media, ruolo `farm`) | 4 × 3 di `sugar-plantation` (-3,-1; -2,-2; -2,1) | 2,40 × 1,75 × 2,45 | 2 da 1,23 · 0 · 1,6 | Scultore, 3/12 02:13 |
| sidera | `struttura-la-stamperia-dei-fogli--medium` (structure Media) | 5 × 5 di `rione-mattoni` (0,-1) | 2,25 × 1,90 × 1,95 | 2 da 0,98 · 1 · 1,15 | Scultore, nella run (21:19) |
| sidera | `struttura-la-stamperia-del-cortil-medium` | 5 × 5 di `rione-mattoni` (-2,0) | lo stesso programma | 2 da 0,98 · 1 · 1,15 | riuso della voce sopra (`model.reuse`, 21:19) |
| neapolis | `struttura-il-condominio-dal-porto-medium` «il condominio dal portone verde» (structure Media) | 5 × 5 di `quartiere-condomini` (-1,-1), 45 % del lotto | 2,25 × 1,85 × 2,00 | 2 da 1,0 · 0 · 1,5 | Scultore, 1/12 20:58 |

Accanto, piccole sul lotto ma a un piano: in neapolis «il forno di quartiere di Ortensia» e «la palazzina del forno» (Medie, 45-46 % dei lotti
5 × 5: il caso di T651, ADR-0334, la cui riparazione `edifici-piccoli.ts --ripara` non è mai stata applicata a questa neapolis); in thalassa «la
vecchia fornace da calce» (porta 1,1). Foto: `foto/aurora-struttura-casa-del-borgomastro-a--medium.png`,
`foto/thalassa-struttura-la-casetta-del-fattore--medium.png` (la «fattoria in miniatura»), `foto/sidera-struttura-la-stamperia-dei-fogli--medium.png`,
`foto/neapolis-struttura-il-condominio-dal-porto-medium.png`.

**La causa.**

- **La scatola**: una struttura Media è 2,5 × 2,5 × 2 caselle, un edificio Medio 2,5³, a 20 voxel per casella (`tilesOf`, `densityFor` in
  `src/mj/classes.ts`); le parti in cui si vive sono le stesse a ogni taglia (`PARTS`, `classes.ts:210`: porta e piano 1,875 caselle). Due piani
  vogliono almeno 3,75 caselle d'altezza: in una Media non entrano.
- **La richiesta**: lo Scultore riceve il concetto com'è, «… a due piani», «la locanda…», «la stamperia… con la cantina», con «a building one
  enters, with the door at the front» (`modeldirector.ts:226`), nella sezione del Capomastro (le strutture sotto la Grande: `specialtyOf`,
  `agents/sculptor.ts:292`), che chiede la porta «un po' più alta di una persona» ma niente sul numero dei piani di una scatola Media. Disegna i
  piani che il concetto nomina, alti quanto la scatola consente.
- **I controlli**: porta, piano, stanze, almeno due piani raggiunti (`habitablePartsOf`, `partErrors`) si misurano solo `if (procedural(cls,
  taglia) && !notes.length)` (`agents/sculptor.ts:945`), cioè per le strutture che crescono a regole, dalla Grande in su. Una Media con la porta
  di 0,65 caselle passa; per la classe `building` si misura solo l'impronta di una casa (`smallDwellingErrors`, T572).
- **Da dove vengono le Medie**: dai piani del Cartografo della generazione (30/11-3/12), che le chiedeva Medie sui lotti piccoli: sotto 5
  caselle il lotto è della classe `building` (`kernel.ts:6397`) e `claimSizes` non alza; sui lotti di 5-6 («né casetta né Grande», ADR-0334)
  neanche. Da ADR-0352 le riprende il compositore: su un lotto che non regge la Grande offre le voci alla taglia più grande che il lotto prende,
  cioè le Medie (`structuresHeld`, `kernel.ts:3290`): nella run, in aurora, «una casa del borgomastro, a due piani» Media in due luoghi
  composti (`fields` a (-3,-6), `stables` a (-5,-2)) e la locanda Media in uno (-4,-2); in sidera le stamperie Medie nei `fields` a (-3,-5) e
  (-6,-2).
- **«Due caselle calpestabili, una occupata da un mobile»**: un lotto 4 × 3 ha due caselle di pavimento dentro i muri; un modello piccolo le
  lascia calpestabili (i modelli bloccano a voxel, regola 10), e ciò che il piano mette dentro la struttura, se nella miniatura non c'è posto,
  va sulla casella del piano (`p ??= fallback`, `kernel.ts:6777`): in aurora la «Madia di castagno» è dentro in 31 luoghi.

**Il rimedio.**

- *Kernel*: le parti a ogni taglia per un edificio che si entra (la porta del `open` e il soffitto dei piani anche per `building` e per le
  strutture sotto la Grande), e una Media che ha un piano solo, detto nella richiesta («one storey and its roof: the box holds no more») e
  misurato; il censimento (`edifici-piccoli.ts`) con «piani in miniatura» e «porta in miniatura», la misura di questo script.
- *Dati*: riscolpire alla loro taglia, coi controlli nuovi, le voci trovate (`npm run genera -- <u> --rigenera modelli --tipi <id,…>`):
  nella run una Media è costata 0,28 $ su Opus 5.5 (la carta di `struttura-la-stamperia-dei-fogli--medium`); quelle di tutta la libreria sono
  elencate in `misure-fine-run.md` («In tutta la libreria…»). Oppure toglierle dalla libreria: il lotto mostra la casa comune del mondo.

## 2. Le casette medievali e il prefabbricato

**Che cosa sono.** Il kernel mostra un modello che la libreria non ha col **generico della classe** (`Forms.resolve`, `forms.ts:1441`): su un
lotto di 5 o più caselle `structure`, la «Casa a graticcio» del seme (intonaco, travi, tetto di **coppi**: le «casette col tetto di mattoni»),
sotto 5 caselle e per le cose di classe `building` la «Casetta» (pietra e **paglia**). Sono gli stessi programmi in tutti e sei gli universi
(`universe/models/structure.xml`, `building.xml`), medievali come il seme di Valmora. Si mostrano a 3,38 × 2,06 × 3,75 caselle (la Casa a
graticcio a 16 voxel per casella, come una Grande) e a 1,60 × 0,80 × 1,60 (la Casetta, a 20): `foto/orichalcum-structure.png`,
`foto/aurora-building.png`.

**Perché in aurora è quella di paglia.** Aurora non ha una casa comune sua (il suo `world.terrain` non dice `commonHouse`): è il mondo del seme, e
le sue case comuni **sono** i generici del seme (ADR-0134; ADR-0289: «il casale del seme resta com'è»), non un prefabbricato che aspetta. Entro
3 luoghi dal centro 13 lotti mostrano la Casetta (11, sui lotti 4 × 4 di `stone-village` e 4 × 3 di `stables`) o la Casa a graticcio (2, sui
lotti 5 × 5 di `inn`). La Casetta è il 40 % di un lotto 4 × 4 e alta quanto la persona: per questo «piccolissima». Negli altri cinque mondi le
case comuni sono loro, e il seme si vede solo dove manca il modello di una struttura: sui lotti grandi, la Casa a graticcio.

**Quante e perché mancano.** Entro 3 luoghi dal centro (le righe in `misure-inizio-run.md` e `misure-fine-run.md`): all'inizio della run
16 lotti in orichalcum e 2 in sidera, alla fine 15 in orichalcum; negli altri quattro nessuno (le loro strutture vicine al centro hanno il
modello).

- *orichalcum*: all'inizio 16 lotti (15 Case a graticcio, 1 Casetta per la casa comune dei lotti piccoli, `casa-comune-building-fc3c5f5a`, mai
  scolpita) e la pompa disegnata come Casetta in 21 luoghi (§ 3); alla fine 15 lotti, fra cui **la stazione di Ferrolva al centro** (0,0), la
  rimessa e la stalla delle pompe, le case del tempio: strutture dei piani del Cartografo del 2/12 mai scolpite. La stazione era fallita alla
  generazione (errore della CLI, `world/shortfalls.json`, 2/12); nella run lo Scultore scolpisce un modello alla volta (in orichalcum la pompa
  alle 21:12 e il casotto dei facchini alle 21:16) e l'autore è rimasto 7 minuti. Dopo due strutture nuove in un'ora del mondo le altre
  aspettano comunque (`NEW_STRUCTURES_PER_HOUR`, `reuse.ts:66`; `overHour`, `modeldirector.ts:386`).
- *orichalcum*, una via in più: il compositore offre una struttura anche alla taglia che la libreria serve col programma di un'altra (una Grande
  che cresce a regole, servita Enorme: `ReusableStructure.sizes`), e il modello di quella taglia lo copia gratis il `ModelDirector` (`free`).
  Ma `pump` non lo fa mentre lo Scultore sta scolpendo (`if (!this.active || this.busy …) return`, `modeldirector.ts:368`: minuti) e non lo fa
  mai offline (`active`, `modeldirector.ts:161`): «una casa di ringhiera a tre piani» Enorme, composta nella run a (0,3), è rimasta una Casa a
  graticcio.
- *sidera*: all'inizio le due stamperie Medie mancavano (scolpite alle 21:19): sui lotti 5 × 5 di (0,-1) e (-2,0) la Casa a graticcio, le
  «casette medievali» di sidera; poi le stamperie in miniatura del § 1.

**Il rimedio.** *Kernel*: al posto della struttura di un lotto che manca, la **casa comune del mondo** della classe del lotto (è già scolpita
nel suo stile: `commonHouseModel`, `kernel.ts:6401`, oggi solo per i lotti senza struttura), e il generico del seme solo dove il mondo non ne
ha una. *Dati*: le strutture mancanti di orichalcum si scolpiscono giocando o prima con `npm run genera -- orichalcum` (il passo dei modelli;
una Grande nella run è costata 0,64 $, il casotto; ≈ 10 $ per le 15 del centro). *Decisione dell'autore* (per T676): la Casetta resta la casa
comune dei lotti piccoli di aurora, o aurora riceve una casa comune sua (`commonHouse` e una scultura, ≈ 0,3 $)?

## 3. La casetta di paglia al centro di orichalcum

- La **Pompa di ghisa con abbeveratoio** (`obj.pompa-di-ghisa-con-abbev`, un oggetto dei piani di classe `building`, regola `l`/`p` al 12 %) sta
  in 23 dei 111 piani di orichalcum (21 %: 17 del Cartografo della generazione, 6 composti nella run), in 21 dei luoghi entro 3 dal centro.
- Al tag il suo modello mancava: ogni pompa si disegnava con la **Casetta** del seme (1,60 × 0,80 × 1,60). Una era a (-1,5; 0,5), la cosa più
  vicina alla partenza, sulla casella appena fuori dal lotto 5 × 5 di (-1,0) (x da -6 a -1, y da 1 a 6), la cui casa comune
  `casa-comune-structure-fc3c5f5a` è una Grande a 16 voxel per casella, 6,25 × 6,25 caselle centrate a (-3,5; 3,5): sborda dal lotto fino a
  y = 0,375 e x = -0,375, e il punto stesso della pompa le sta dentro. La Casetta stava per metà dentro la casa. `claimSizes` non c'entra: la
  casa comune non è una struttura del piano, e su ogni lotto di 5 o più è la stessa Grande. La prova:
  `strutture-in-miniatura.ts -- …/orichalcum --raggio 1 --tag prima-della-run-4 --punto -1.5,0.5`.
- **Perché è sparita**: alle 21:12 lo Scultore ha scritto la pompa (commit `c41cce0` dell'universo, claude-opus-5-5, 0,32 $) e il generico ha
  lasciato il posto al modello vero, che è a sua volta un edificio di 2,35 × 2,35 × 1,75 caselle (`foto/orichalcum-obj-pompa-di-ghisa-con-abbev.png`:
  la pompa su un basamento di pietra con l'abbeveratoio). Non è il luogo ricomposto: il piano di (-1,0)
  non è cambiato nella run, quello di (0,0) solo in `seenParts`, e la via sola di ADR-0353 è deterministica (`composePlace` è pura e i piani
  si salvano).
- Lo stesso difetto ha due parti: (a) una **cosa** di classe `building` (pompa, edicola, forno, fornace) senza modello si veste di una casa
  intera; (b) le case comuni Grandi sui lotti 5 × 5 sbordano dal lotto, e ciò che sta sulla casella accanto entra nella loro mesh: entro 3
  luoghi 4 lotti in orichalcum (`brick-village`), 19 in sidera (`rione-mattoni`), 6 in neapolis (`quartiere-condomini`).

**Il rimedio.** *Kernel*: una cosa non veste mai il generico di un edificio (finché manca, il generico `object`, o niente); il posto di una
cosa fuori dai lotti evita l'impronta visibile delle strutture accanto, non solo le caselle del lotto. *Dati*: gli ambienti con edifici 5 × 5
(`brick-village`, `rione-mattoni`, `quartiere-condomini`) ritagliati a 7 × 7 (`--rigenera modelli --ambienti`, ≈ 0,1 $ a tentativo del
Cartografo).

## 4. Il torchio e le stamperie di sidera

- **Il torchio** (`obj.torchio-da-stampa-di-ghi`, `foto/sidera-obj-torchio-da-stampa-di-ghi.png`: la ghisa e la grande ruota a raggi, alto
  quanto la persona) è un mobile **Grande** (2 × 2 × 2 caselle) creato dal Cartografo il 1/12, con la regola
  `f`/`l`/`s` al 5 %: sta in 13 dei 107 piani di sidera (12 %): 11 del Cartografo della generazione, «dentro», 10 in luoghi con una
  stamperia; 2 composti dal kernel nella run, «dovunque» (la regola vale per il pavimento e per la strada), con una casa-cisterna a (1,3) e una
  fontana coperta a (0,-3). E lo nominano le regole dello Scenografo per le stanze di tutte e quattro le stamperie Grandi (nessuna è `unique`).
- **Le stamperie** sono in 14 luoghi su 107: 10 del Cartografo della generazione (1-2/12), quasi tutti nel Rione dei Mattoni (la bibbia e le
  persone di sidera parlano di stamperie: 6 e 37 volte), e 4 composte dal kernel nella run (Medie nei `fields` a (-3,-5) e (-6,-2), Grandi a
  (-5,-1) e (3,-1)).
- **Perché il compositore le pesca**: nella libreria di sidera il ruolo `craft` ha solo le 4 stamperie Grandi, e le sole due voci Medie, senza
  ruolo, sono stamperie. Su un lotto che regge la Grande, ogni volta che il sorteggio cade su `craft` (12 % nelle terre comuni, fino al 45 %
  nel Vicolo di botteghe) esce una stamperia; su un lotto che non la regge le candidate sono solo le due Medie, e `drawVoice` dà al gruppo
  `other` peso 1 dove nessun ruolo nominato ha una voce (`distributions.ts:289-296`): esce una stamperia ogni volta che non vince `none`.
- **Perché il torchio sta davanti**: i 13 torchi sono tutti entro 3 luoghi dal centro; uno solo è nella sua stamperia Grande, 7 sono finiti
  dentro le case comuni del luogo, 5 stanno sulla strada fuori dai lotti, accanto a un edificio (i due dei luoghi composti e tre del
  Cartografo), e uno sul pavimento del lotto della stamperia Media di (-2,0), dentro la sua impronta. Un oggetto solido che non trova posto
  nella sua struttura va in un'altra del luogo, poi accanto, fuori dai lotti, e se nemmeno lì sulla casella del piano (`placeInside`,
  `kernel.ts:6748-6777`); quello che il compositore mette «dovunque» sta dove la sua casella cade.
- **«A metà fra orichalcum e sidera»**: è lo stile del Rione dei Mattoni, scritto dal Cartografo di sidera alla Genesi («vecchie case di mattoni
  rossi… sopra le porte le insegne al neon»), scolpito in sidera: non viene da orichalcum.
- **Non è solo sidera**: la ripetizione viene dalle voci poche per ruolo. Nelle librerie quasi ogni ruolo ha una voce sola (astra e neapolis:
  tutti; la tabella sotto), e dove il sorteggio cade su quel ruolo esce sempre lo stesso edificio: in orichalcum «una casa di ringhiera a tre
  piani», l'unica voce di `dwelling`, in 18 dei luoghi composti nella run; in aurora «una torre del mago con il sotterraneo» del seme, che il
  giro della libreria ha messo come unica `dwelling`, in 7; in sidera «una fontana pubblica coperta», l'unica `civic`, in 8.

**Il rimedio.** *Kernel*: un tetto alla ripetizione nel compositore (una voce non più di una volta in un raggio, o un peso che cala con gli
usi); le voci senza ruolo non come «altro» su ogni lotto piccolo; un mobile Grande «dentro» solo in una struttura che lo regge, altrimenti
lasciato fuori dal piano. *Dati*: ruoli e pesi alle due stamperie Medie (o toglierle: sono anche miniature, § 1); il direttore della libreria
(ADR-0350) arricchisce i ruoli con una voce sola prima di quelli vuoti.

## 5. Il nome «aurora»

- Le sei copie dicono `universe.json → name: "aurora"` perché un universo nasce coi file del seme così come sono (`tools/generazione/genera.ts:282`,
  `src/main.ts:72`), e il seme si chiama aurora.
- Il nome conta in un punto: il modulo dei complessi (`complexModuleOf`, `src/kernel/complex.ts:661-666`) è quello del `setting` detto,
  altrimenti **quello che si chiama come l'universo**, altrimenti quello del tema. La Genesi lo sceglie senza il nome (`chooseNature`,
  `kernel.ts:15832`: `complexModuleOf(this.files, id, '')`) e scrive `setting` solo per i temi che hanno un set; a mondo acceso
  `complexModule()` lo chiede col nome (`kernel.ts:3380`). Per sidera, astra e thalassa, senza `setting`, il modulo è **bricks.aurora**.
- Oggi è latente: i loro complessi sono spenti (`complexes` non detto). Ma la Genesi e l'arricchimento offrono al Cartografo i quartieri di
  quel modulo anche a complessi spenti (`kernel.ts:4239`, `4768`): le distribuzioni di sidera, astra e thalassa nominano «borgo» e «contrada»,
  i quartieri medievali di aurora. Accesi i complessi, quei tre mondi tesserebbero il borgo di aurora.
- **Il rimedio** è nel kernel, non nel nome: `complexModuleOf` senza il ripiego sul nome (da 0.13 il `setting` si dice, la migrazione lo ha
  scritto dal nome una volta), e i quartieri al Cartografo solo dove i complessi sono accesi. Rinominare gli universi no: il nome è nella chiave
  di ogni mappa (`recordKey`, `kernel.ts:2264`, `maps/aurora_1337_<firma>_x_y.json`) e un nome nuovo li perderebbe tutti.

## Le misure per universo

Entro 3 luoghi dal centro, alla fine della run (le righe intere in `misure-fine-run.md`; all'inizio in `misure-inizio-run.md`).

| | neapolis | orichalcum | sidera | astra | thalassa | aurora |
|---|---|---|---|---|---|---|
| `setting` · complessi · modulo dei complessi | neapolis · accesi · neapolis | steampunk · accesi · steampunk | non detto · spenti · **aurora** (dal nome) | non detto · spenti · **aurora** (dal nome) | non detto · spenti · **aurora** (dal nome) | aurora · accesi · aurora |
| casa comune | sua | sua | sua | sua | sua | nessuna: i generici del seme |
| lotti | 14 (+4 complessi) | 42 (+3) | 48 | 12 | 40 | 23 (+3) |
| col generico del seme, all'inizio → alla fine | 0 → 0 | 16 (e la pompa come Casetta in 21 luoghi) → 15 | 2 → 0 | 0 → 0 | 0 → 0 | 0 → 0 (e 13 case comuni del seme) |
| case a due piani o con la porta in miniatura (lotti) | 1 | 0 | 2 | 0 | 4 | 4 |
| Medie piccole sul lotto 5 × 5 (lotti) | 4 | 0 | 2 | 0 | 0 | 0 |
| case comuni Grandi oltre il lotto 5 × 5 (lotti) | 6 | 4 | 19 | 0 | 0 | 0 |
| edifici sotto la Grande in miniatura, in tutta la libreria | 1 | 0 | 2 | 0 | 2 | 3 |
| cose di classe edificio (luoghi) | pupazzo di neve 21, cabina 8, fontana 7, edicola 2 (nessuna col generico) | **pompa 21** | — | — | forno a legna 14, fornace da calce 6 | pietra miliare 1 |
| la struttura più ripetuta (composti + del Cartografo) | — | **casa di ringhiera 18 + 0** (unica `dwelling`) | fontana pubblica coperta 8 + 0 (unica `civic`) | locanda di molo 2 + 0 | — | **torre del mago 7 + 0** (unica `dwelling`, del seme) |
| ruoli con una voce sola / ruoli | 11/11 | 6/8 | 9/10 (`craft`: 4 stamperie) | 12/12 | 7/11 | 4/9 |

## Come spezzare T676

Le cause sono quattro famiglie più il nome: conviene un task per famiglia del kernel, uno per i dati dopo di loro.

| Task | Che cosa | Dove | Dipende da | Note |
|---|---|---|---|---|
| T676a | **Le parti a ogni taglia**: porta e piano misurati anche per `building` e per le strutture sotto la Grande, una Media con un piano solo detto nella richiesta e nella sezione del Capomastro, il censimento con «piani in miniatura» e «porta in miniatura» | `agents/sculptor.ts:945`, `modeldirector.ts:226`, `universe/prompts/agents/sculptor/mason.md`, `lab/scripts/edifici-piccoli.ts` | — | kernel `Z`+1; test: un programma a due piani in una Media rifiutato col motivo |
| T676b | **I sostituti di ciò che manca**: una cosa non veste il generico di un edificio; una struttura che manca mostra la casa comune del mondo prima del generico del seme; la copia gratuita di un'altra taglia (`free`) anche mentre lo Scultore lavora e offline, o il compositore che offre solo le taglie che la libreria ha come voce; il posto di una cosa fuori dai lotti evita l'impronta visibile delle strutture accanto | `forms.ts:1441`, `kernel.ts:6401-6423`, `modeldirector.ts:368`, `placementsOf` (`kernel.ts:5909`) | — | domanda all'autore per aurora: la Casetta resta la sua casa comune? |
| T676c | **Il nome**: `complexModuleOf` senza il ripiego sul nome; i quartieri al Cartografo solo a complessi accesi | `complex.ts:661-666`, `kernel.ts:3380`, `4239`, `4768` | — | piccolo; i quartieri già scritti nelle distribuzioni restano innocui |
| T676d | **La ripetizione**: un tetto per voce nel compositore, le voci senza ruolo non come «altro» su ogni lotto piccolo, un mobile Grande «dentro» solo dove sta | `compose.ts`, `distributions.ts:277-302`, `kernel.ts:3290`, `6748-6777` | — | vuole una decisione dell'autore su quanta ripetizione è un mondo e quanta un difetto |
| T676e | **I dati dei sei universi**, dopo a-c: riscolpire le Medie in miniatura (≈ 0,3 $ l'una), scolpire le strutture mancanti di orichalcum (≈ 0,6 $ l'una), ritagliare gli ambienti con edifici 5 × 5 (≈ 0,1 $ a tentativo), la casa comune di aurora se l'autore la vuole | `npm run genera -- <u> --rigenera modelli --tipi … / --ambienti …` | T676a, T676b | a pagamento: misurare prima con questo script, `--raggio` più grande |

## Come si rifà

```bash
R4=.claude/worktrees/beta-run-4/universes   # le copie della run 4, dal checkout principale
npx vite-node lab/scripts/strutture-in-miniatura.ts -- $R4/{neapolis,orichalcum,sidera,astra,thalassa,aurora} --raggio 3 \
  --foto lab/banco/miniature/foto --anche obj-torchio-da-stampa-di-ghi          # la fine della run: misure-fine-run.md
npx vite-node lab/scripts/strutture-in-miniatura.ts -- $R4/{neapolis,orichalcum,sidera,astra,thalassa,aurora} --raggio 3 \
  --tag prima-della-run-4                                                        # l'inizio: misure-inizio-run.md
npx vite-node lab/scripts/strutture-in-miniatura.ts -- $R4/orichalcum --raggio 1 --tag prima-della-run-4 --punto -1.5,0.5   # la casetta del § 3
```

Senza chiamate e senza scrivere negli universi: legge i file tracciati (o quelli del tag) e le mappe su disco, ricarica i piani con un kernel
sui modelli locali (`reloadPlanned`), fa girare ogni programma al seme del suo lotto. Circa 12 minuti per i sei universi (il censimento della libreria fa girare ogni voce sotto la Grande).
