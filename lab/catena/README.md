# La catena delle scale: le misure e le prove (T696)

Lo studio è [`docs/design/catena-delle-scale.md`](../../docs/design/catena-delle-scale.md), le domande
[`docs/pipeline/domande/T696.md`](../../docs/pipeline/domande/T696.md). Unisce le reti su più blocchi (T679, [`lab/reti/`](../reti/README.md)) e
la planimetria dei complessi (T680, [`lab/strutture-modulari/planimetria/`](../strutture-modulari/planimetria/README.md)) dopo le risposte
dell'autore del 6/12. Qui stanno le uscite degli script che misurano ciò che i due studi non avevano misurato. Niente codice del gioco, nessun
modello chiamato, niente scritto negli universi.

## Gli script

- **`lab/scripts/catena-scale.ts`**: quattro misure.
  - `--libreria universes/<nome>…`: i pool da cui gli strati bassi tirano. I modelli che sono una porta, un portone, una serranda, una
    finestra; i mobili della libreria per le stanze più fini che l'autore chiede (camera, cucina, bagno, salone, sgabuzzino; esposizione,
    casse, camerini, distributori), per le parole del loro id e del loro nome; i veicoli; le cose di un marciapiede; i ruoli delle strutture;
    le opere grandi che i testi del mondo nominano (bibbia, atlante, nomi, promesse, trame) e quelle che sono già una regione.
  - `--bordi universes/<nome>… [--foto <cartella>]`: la terra già vista contro una rete che arriva dopo. Ogni piano posato com'è; per ogni
    confine fra due luoghi, casella per casella lungo i suoi 18, le caselle libere di traverso prima di un muro, di un lotto, del lotto di un
    blocco o della scatola di una struttura, fino a 4 per parte: la **larghezza libera** è il minimo (piena 8, media 6-7, stretta 4-5, corsia
    2-3, chiusa sotto 2). I confini la cui linea è acqua per metà o più sono contati a parte. Poi le tratte fra i nodi di due contrade vicine
    che toccano terra vista: sul migliore dei due tracciati a gomito, e col giro più largo entro tre luoghi. Nel conto «coi vicoli dei
    complessi» l'anello di vani di strada di un complesso conta come sede.
  - `--lotti universes/<nome>… [--campioni 24]`: ciò che resta ai lotti. Ogni ambiente abitato dell'universo steso su bozze del suo mondo
    (lontano dai luoghi pianificati, terra per l'85 % almeno) con la fascia lungo i bordi tenuta dal kernel come oggi l'orlo di un blocco
    (`layout` con `apron`): 2, 3, 4 caselle sui quattro lati, 4 e 6 su due. I lotti, quelli che reggono una Grande (7 × 7), i luoghi senza lotti.
  - `--masse [--semi 12] [--tessuti 2]`: le masse dei tre set del seme sul loro terreno e su uno e due anelli di vani in meno: gli edifici, i
    vani costruiti, quanti nell'anello di bordo, e qualche complesso tessuto intero.
- **`lab/scripts/catena-unita.ts`**: le unità e le stanze come programmi della libreria
  ([`programmi.ts`](../strutture-modulari/planimetria/programmi.ts)).
  - senza opzioni (`--semi 24`): le sole planimetrie su molti semi di ogni massa: le abitazioni con cucina, bagno e camera con la regola di
    T680 e coi programmi MarkovJunior (il piano diviso in unità, l'unità divisa in stanze, almeno tre vani a abitazione); quanti programmi
    riescono al primo seme, quanti dopo, quanti restano alla regola; le parti troppo piccole; il tempo.
  - `--tessuti 3 [--foto]`: tre semi di ogni massa di un lotto e uno di ogni blocco tessuti su quelle planimetrie con l'onda del kernel
    (`weave`), i passi e le porte di T680, e collaudati col cammino (`proveComplex`).
- **`lab/scripts/catena-piani.ts`** (T723, ADR-0386): la planimetria **del kernel** (`src/kernel/complexplan.ts`, `planproof.ts`), coi tipi
  di unità e i programmi dei piani scritti nei moduli del seme (`tools/bricks/plans.ts`). Niente voxel: la massa, la sua riparazione, la
  planimetria e la regola 10 sulla planimetria.
  - senza opzioni (`--semi 24`): su molti semi di ogni massa le abitazioni con cucina, bagno e camera, le unità con più o meno di una
    porta, i vani senza via, ciò che i programmi hanno disposto e ciò che è rimasto alla regola del kernel (e perché), ciò che la riparazione
    delle masse ha abbassato; `--senza-programmi` la sola regola del kernel.
  - `--pianta <ambientazione> <massa> <seme> [quartiere]`: una planimetria piano per piano a lettere (a sinistra le unità, a destra le
    stanze: `L` il soggiorno, `K` la cucina, `W` il bagno, `D` la camera, `m` il ripostiglio, `P` la bottega, `F` i camerini, `V` i
    distributori, `T` la sala di un locale, `R` la camera in affitto, `h` l'androne o il ballatoio, `G` la rimessa; `#` il pianerottolo,
    `=` le rampe), le porte per tipo, i terrazzi, la regola 10.

- **`lab/scripts/catena-vesti.ts`** (T724, ADR-0391): i complessi del seme **tessuti sulle loro planimetrie** come li tesse il gioco
  (`buildComplex`: la massa riparata, la planimetria, il set che la veste di `src/kernel/planfabric.ts`, l'onda, i passi, il collaudo su ogni
  piano). Per ogni massa: quanti reggono al seme chiesto, ciò che trova il collaudo (i vani di stanza dove il corpo non arriva a terra e ai
  piani, i vani che solo il grafo raggiunge, i vani aperti e le stanze dove una persona del mondo non arriva), le celle di corridoio, le
  unità e le abitazioni con le loro stanze, le porte per tipo, il tempo; `--prima` gli stessi complessi come prima della planimetria
  (l'onda decide il dentro), `--senza-sottosuolo` senza le cantine e le reti.

## Come rifare le misure

Gli universi sono **copie** di quelli della run 4 (`.claude/worktrees/beta-run-4/universes/`), clonate nel worktree (`universes/` è fuori da git):

```bash
for u in neapolis orichalcum sidera aurora thalassa astra; do git clone <run-4>/universes/$u universes/$u; done
npx vite-node lab/scripts/catena-scale.ts -- --libreria universes/neapolis universes/orichalcum universes/sidera universes/aurora universes/thalassa universes/astra --json lab/catena/misure/libreria.json
npx vite-node lab/scripts/catena-scale.ts -- --bordi universes/sidera --foto lab/catena/foto --json lab/catena/misure/bordi-sidera.json
npx vite-node lab/scripts/catena-scale.ts -- --lotti universes/neapolis universes/orichalcum universes/sidera universes/aurora --json lab/catena/misure/lotti.json
npx vite-node lab/scripts/catena-scale.ts -- --masse --semi 12 --tessuti 2 --json lab/catena/misure/masse.json
npx vite-node lab/scripts/catena-unita.ts -- --semi 24 --json lab/catena/misure/unita.json
npx vite-node lab/scripts/catena-unita.ts -- --tessuti 3 --foto --json lab/catena/misure/unita-tessuti.json
npx vite-node lab/scripts/catena-piani.ts -- --semi 24 --json lab/catena/misure/piani.json > lab/catena/misure/piani.txt
npx vite-node lab/scripts/catena-piani.ts -- --semi 24 --senza-programmi --json lab/catena/misure/piani-regola.json > lab/catena/misure/piani-regola.txt
npx vite-node lab/scripts/catena-vesti.ts -- --semi 8 --blocchi 3 --json lab/catena/misure/vesti.json > lab/catena/misure/vesti.txt
npx vite-node lab/scripts/catena-vesti.ts -- --semi 8 --blocchi 3 --prima --json lab/catena/misure/vesti-prima.json > lab/catena/misure/vesti-prima.txt
```

`--bordi` prende tre minuti a universo; `--masse` e `--tessuti` tessono complessi (un blocco 5-11 s). `astra` (il vuoto) non è misurato in
`--bordi`: lo script conta l'acqua, non il vuoto.

## Le uscite

In [`misure/`](misure/): `libreria.txt` e `.json` (i sei universi); `bordi-<universo>.txt` e `.json` (`neapolis`, `orichalcum`, `sidera`,
`aurora`, `thalassa`); `lotti.txt` e `.json` (i quattro di terra); `masse.txt` e `.json`; `unita.txt` e `.json` (192 planimetrie);
`unita-tessuti.txt` e `.json` (18 complessi); `piani.txt` e `.json` (T723: le 192 planimetrie del kernel coi programmi del seme) e
`piani-regola.txt` e `.json` (le stesse con la sola regola del kernel); `vesti.txt` e `.json` (T724: 73 complessi tessuti sulla loro
planimetria) e `vesti-prima.txt` e `.json` (gli stessi come prima, il dentro deciso dall'onda).

In [`browser/`](browser/) (T724): gli aiuti della console per la prova a piedi (`console.js`) e le foto (`foto/`). Di T725 `aperture.js` e
`foto-t725/`; di T726 (le porte vere) `porte.js` (le porte di un complesso come il kernel le ha, il cammino a piedi e quello «a porte aperte»
che preme E sulle porte chiuse che incontra, nello specchio di una partita in molti come da soli; si carica con un tag
`<script src="/lab/catena/browser/porte.js">` dal server di sviluppo) e `foto-t726/`.

In [`foto/`](foto/): `bordi-<universo>.png` (tre pixel a casella: la terra vista con ciò che vi sta, in grigio scuro lotti e strutture, in
grigio chiaro i vicoli di bordo dei complessi, in celeste l'acqua; ogni confine all'asciutto nel colore della sua larghezza libera: verde
piena, verde chiaro media, giallo stretta, arancio corsia, rosso chiusa; i quadrati bianchi i nodi delle contrade) e
`unita-<ambientazione>-<massa>-1.png` (le piante dei piani di un complesso tessuto sulla planimetria dei programmi, il pian terreno a
sinistra; i colori di T680, più il rosa carico dei camerini).

## I numeri in breve

| | `neapolis` | `orichalcum` | `sidera` | `aurora` |
|---|---|---|---|---|
| modelli di porta, portone, serranda, finestra | 0 | 0 | 0 | 0 |
| mobili da bagno · da salone · camerini | 0 · 0 · 0 | 0 · 1 · 0 | 0 · 0 · 0 | 0 · 0 · 0 |
| veicoli | 1 | 0 | 0 | 1 |
| confini asciutti fra due luoghi pianificati con la via doppia intera (8 caselle) | 88 % | 48 % | 37 % | 66 % |
| … con almeno la via stretta (4 caselle) | 98 % | 95 % | 87 % | 94 % |
| … chiusi | 1 % | 5 % | 3 % | 5 % |
| tratte fra contrade chiuse, sul diritto · col giro | 0 · 0 | 0 · 0 | 0 · 0 | 0 · 0 |
| luoghi con un lotto da Grande: oggi → via doppia su quattro lati → su due | 17 → 9 → 17 % | 79 → 34 → 49 % | 82 → 64 → 78 % | 43 → 28 → 40 % |

Le masse: nell'anello di bordo 0 vani costruiti su 288 (lotto) e su 672 (blocco), in ogni ambientazione; su un anello in meno reggono tutte,
su due la torre di `neapolis` e le schiere dello steampunk non entrano.

Le unità (2 812 abitazioni con la regola di T680, 2 374 coi programmi): con cucina, bagno e camera il 9 % → il 100 %; unità riuscite al primo
seme 2 871 su 2 876, piani 1 618 su 1 769, nessuno lasciato alla regola; un millisecondo a unità. Tessuti e camminati 18 complessi su 18.

## La planimetria nel kernel (T723)

Su 24 semi di ogni massa del seme (192 planimetrie, 15 886 vani di unità), coi programmi del seme e con la sola regola del kernel:

| | coi programmi | con la sola regola |
|---|---|---|
| abitazioni con cucina, bagno e camera | 1 963 su 1 963 | 2 463 su 2 463 |
| vani senza via · unità con due ingressi · senza porta | 0 · 0 · 0 | 0 · 0 · 0 |
| piani e unità disposti dai programmi | 2 112 su 2 112 · 3 092 su 3 092 | — |
| fogli riusciti al primo seme | 5 187 su 5 318 | — |
| camere in affitto col bagno | 137 su 186 | 98 su 98 |
| botteghe coi camerini | 47 su 402 | 0 su 430 |
| vani abbassati dalla riparazione delle masse | 68 (le insulae di `neapolis`: 20 nel lotto, 48 nel blocco) | gli stessi |

Le abitazioni sono meno coi programmi perché le case di `aurora`, le case strette dello steampunk e la villetta di `neapolis` sono
**intere** (un'unità su tutti i piani); in `neapolis`, dove si vive a piani, sono di più (i piani larghi hanno il ballatoio).

I numeri della prima colonna sono quelli di oggi (T724): il pian terreno dei palazzi dà più abitazioni con la porta sulla strada (58 in più
su 192 planimetrie), e una casa stretta dello steampunk dove una scala esterna arriverebbe in un bagno prova prima gli altri semi (i
fogli riusciti al primo seme erano 5 131 su 5 146). `piani.txt` dice anche le taglie: l'appartamento più grande di un piano (16 vani,
erano 25), la stanza più grande (6, erano 10), le stanze oltre i quattro vani.

## Il set veste la planimetria (T724)

I 73 complessi del seme (otto semi per massa, tre per blocco; `catena-vesti.ts`), tessuti come li tesse il gioco e, con `--prima`, come
prima della planimetria:

| | sulla planimetria | prima |
|---|---|---|
| tessuti al seme chiesto, senza problemi | 73 su 73 | 72 su 73 |
| vani costruiti che sono celle di corridoio | 0 su 3 435 | 1 567 su 3 423 (46 %) |
| stanze della distinta | 2 364 | 389 |
| vani di stanza dove il corpo non arriva, a terra · ai piani | 0 · 0 | 0 · non provati |
| abitazioni con cucina, bagno e camera, e un ingresso solo | 504 su 504 | — |
| porte | 534 di casa, 1 616 fra le stanze, 135 delle scale, 101 di bottega, 89 di palazzo, 11 di rimessa, 10 di terrazzo | — |
| tempo di un lotto · di un blocco, a macchina libera | 1,3-1,8 s · 6,5-8,6 s | — (misurati sotto carico) |

Una persona del mondo (più larga del viandante) entra in ogni stanza a terra e non sale le rampe dei nuclei, larghe 13 voxel: 2 252 vani
di stanza ai piani dove non arriva (`personOut`); è della tappa che mette la gente nelle abitazioni (C5).

L'arredo delle tre copie della run 4 (`lab/scripts/arredo-stanze.ts -- universes/<nome>`, coi mobili di ogni universo): 14 complessi, 916
vani di stanza, **nessuno dove il corpo non sta più coi mobili** (erano 3 in `aurora` prima di `BAY_KEEP`); 766 mobili in 406 stanze
abitate (2,80 a stanza in `aurora`, 1,53 in `orichalcum`, 1,72 in `neapolis`); le stanze di un vano restano spesso vuote (107 con una
regola e nessun mobile). L'arredo di un blocco prende 29-44 s, quello del blocco di `neapolis` 100 s.

## La prova nel browser (T724)

Claude in Chrome sulla preview della build del branch (kernel 0.14.13), il 18/12/2026, sulle copie della run 4 di `neapolis`, `aurora`
e `orichalcum` (`.claude/worktrees/beta-run-4/universes/`, clonate in `universes/` del worktree; `?skip&offline&universo=<nome>`).

- **Gli universi di prima**: al primo caricamento passano a 0.14.13 e prendono dal seme i tipi di unità, i programmi dei piani e i loro
  file (`upgradeFromSeed`); i loro complessi si rifanno sulla planimetria, nessuno fuori tempo (`late`), nessun problema.
- **A piedi, col corpo del kernel** ([`browser/console.js`](browser/console.js): una ricerca in ampiezza su `bodyFree` e `floorAt`, un
  ottavo di casella, dalla strada, nel mondo com'è: terreno, mobili, oggetti). I vani di stanza della planimetria raggiunti, piano per piano:

  | complesso | unità · abitazioni | terra | piano 1 | piano 2 | piano 3 | mobili |
  |---|---|---|---|---|---|---|
  | `neapolis`, blocco (0, 54) | 33 · 21 | 106 su 106 | 47 su 47 | 17 su 17 | 9 su 9 | 204 |
  | `neapolis`, lotto (−27, 9) | 14 · 7 | 16 su 16 | 14 su 14 | 10 su 10 | 4 su 4 | 60 (64 dopo la correzione 3) |
  | `aurora`, blocco del borgo (0, 54) | 14 · 7 | 66 su 66 | 28 su 28 | 7 su 7 | — | 146 |
  | `aurora`, lotto (27, −27) | 1 · 1 | 7 su 7 | 7 su 7 | 7 su 7 | — | 27 |
  | `orichalcum`, blocco (0, −36) | 34 · 8 | 39 su 39 | 39 su 39 | 31 su 31 | 12 su 12 | 116 |
  | `orichalcum`, lotto (27, −27) | 4 · 2 | 8 su 8 | 8 su 8 | — | — | 21 |
  | `orichalcum`, lotto dei viali (63, −9) | 12 · 6 | 11 su 11 | 11 su 11 | 11 su 11 | 7 su 7 | 19 |

  Ogni abitazione ha cucina (o soggiorno), bagno e camera e una porta di casa sola; i terrazzi di qualcuno (comuni o di un'unità) sono
  raggiunti tutti. Con la porta di casa chiusa (`T724.shut`) il cammino non mette piede in nessun vano dell'appartamento provato
  (`neapolis`, lotto, piano 1): si entra da lì e basta.
- **Ciò che la prova ha trovato, e che il task ha corretto** (ADR-0391, punti 15-19):
  1. nel blocco di `neapolis` un appartamento di **24 vani** a terra con una camera di 14: il pian terreno di un palazzo ora dà più
     abitazioni con la porta sulla strada (lo stesso blocco: 21 abitazioni invece di 18, la più grande di 9 vani);
  2. in `aurora` **tre vani chiusi dai mobili** (quattro pezzi in due caselle per due in fondo a una camera di più vani): di ogni vano
     resta un quarto dei posti (`BAY_KEEP`), e i tre vani ora si camminano;
  3. nel blocco di `neapolis` i **piani alti spogli** (127 mobili, tutti a terra): le scale delle cantine andavano all'edificio
     sbagliato; ora 204 mobili, 64 ai piani e 16 nelle cantine;
  4. lo stesso blocco arredato supera i 120 s del cane da guardia dei worker (128 s nel browser a macchina libera): un complesso col suo
     interno ha tre volte tanto.
- **Il rientro sicuro**: i viandanti salvati delle tre copie stavano su posti liberi e non sono stati spostati. Messo e salvato dentro un
  muro del blocco di `aurora` (7,06, 44,75), alla ricarica il viandante è stato portato sul pavimento libero più vicino (7,06, 44,63)
  appena la forma è stata pronta (`wanderer:pushed`).
- **Ciò che resta, visto a schermo**: un blocco grande arriva arredato due minuti dopo che ci si arriva, e fino ad allora non si vede;
  le stanze di un vano (cucine, bagni, soggiorni) hanno spesso un mobile solo o nessuno; i box e i camerini sono vuoti (nessuna funzione
  per l'arredo, C5); le case di `aurora` hanno molte camere (dieci in una casa di tre piani: il programma dà camere a ciò che avanza).

Le foto ([`browser/foto/`](browser/foto/)); quelle degli interni di `aurora` (tranne l'ultima) e dei lotti sono di prima delle
correzioni 2 e 3, che lì non cambiano ciò che si vede:

- `neapolis-blocco-insieme.jpg`, `neapolis-blocco-bassi.jpg` (il pian terreno coi bassi), `neapolis-blocco-ballatoio-piano-1.jpg` (gli
  appartamenti lungo il ballatoio), `neapolis-blocco-rimessa.jpg` (il box accanto alla scala), `neapolis-blocco-cantina.jpg`;
- `neapolis-lotto-insieme.jpg`, `neapolis-lotto-piano-1.jpg` (tre appartamenti e le due scale), `neapolis-lotto-bottega.jpg`,
  `neapolis-lotto-terrazzo.jpg` (il terrazzo comune sul tetto, col torrino);
- `aurora-blocco-insieme.jpg`, `aurora-casa-terra.jpg`, `aurora-casa-piano-1.jpg`, `aurora-taverna-sala.jpg`,
  `aurora-locanda-ballatoio.jpg` (le camere lungo il ballatoio), `aurora-camera-vano-in-fondo.jpg` (la camera di tre vani che i mobili
  chiudevano);
- `orichalcum-blocco-insieme.jpg`, `orichalcum-albergo-camere.jpg`, `orichalcum-viali-insieme.jpg` (la torre dell'orologio e
  l'albergo), `orichalcum-torre-ultimo-piano.jpg`, `orichalcum-lotto-insieme.jpg`, `orichalcum-lotto-officina.jpg`,
  `orichalcum-lotto-casa-piano-1.jpg` (le case sopra le botteghe).

## La prova nel browser delle porte vere (T726)

Sul server di sviluppo, in due schede (`?skip&offline&universo=neapolis&viandante=me` e `&viandante=bruno`), su una copia di `neapolis` di
`step8.2A-lab3d` (contratto 0.14, in molti) con le sei aperture del seme di `neapolis` copiate nella sua libreria (la sua era di prima di
T725) e, solo in quella copia, un modulo di prova: un sistema di Lua (`prova.porte`) che fa andare e venire una persona (`prova.passante`:
una mente, un corpo, `sys.wander` che la cammina) fra due stanze del pian terreno del lotto a `-2,0`, oltre la porta fra loro, chiusa per
regola. Chi apre e chiude la porta è il kernel del server.

- **Il portone, in due schede**: di notte chiuso; `E` del master lo apre (lo stato `4,5,0,1@7`, girato per quella metà della notte) e la
  scheda di Bruno lo vede aperto; all'alba la regola lo apre, `E` del master lo chiude (`@8`) e Bruno lo vede chiuso; di notte `E` di Bruno
  lo apre (`@9`) e lo vede aperto il master. Un caso visto qui e corretto: un altro viandante fianco a fianco, «davanti» di un millesimo di
  casella, prendeva `E` al posto della porta (`doorBefore`: conta solo chi sta fra il viandante e la porta).
- **La persona**: la porta si apre quando la persona è a circa 1,2 caselle e si richiude quando è passata di circa 0,8, nei due sensi; le
  due schede vedono gli stessi aperti e chiusi. Una porta aperta da un viandante resta aperta: la persona richiude solo ciò che apre lei.
- Le foto in [`browser/foto-t726/`](browser/foto-t726/): `molti-1…5` (il portone nelle due schede), `passante-1…3` (la persona nella stanza a
  porta chiusa, sulla soglia a porta aperta, di nuovo di là a porta richiusa; di notte, col taglio sopra la testa del master).

## La prova di T727 (C5: l'arredo per unità, le zone, le famiglie, il box)

- Su una copia di `neapolis` della run 4 (kernel 0.13.39, portata a 0.14.16 all'apertura) arricchita offline: `npx vite-node
  lab/scripts/mobili-mancanti.ts -- universes/neapolis --forgia` (tavolo, sedia, vasca dal direttore della libreria coi modelli locali), poi
  `--forgia --chiavi sofa,fitting,vending` (divano, camerino, distributore oltre il tetto della manopola). Gli aiuti: `browser/console.js`
  (T724) e `browser/arredo.js` (`window.T727`: `rooms`, `find`, `homes`, `garages`), copiati in `dist/` e caricati con un `<script src>`.
- Il blocco di `0,2` (21 bagni, 12 saloni, 2 camerini, un box): vasca in 19 bagni, divano in 5 saloni, il camerino nei 2 camerini, lo
  slittino della libreria nel box (`0,2#s0#garage6`, la prua verso la serranda); i due lotti di `-2,0` e `-2,1`: vasca in 5 bagni su 5 e 7 su 7.
  Prima della correzione del completamento i bagni del blocco avevano le ante di prova (`part-leaf`) che lo Scenografo della run ci aveva messo.
- Tullio Zanardi, del luogo `-2,1`: `placeFor('home')` del kernel nel browser cade nel suo appartamento della planimetria (unità 0,
  `appartamento`, con soggiorno, camere, cucina e bagno); per la foto messo lì dalla console (la sua giornata non lo portava a casa nei pochi
  secondi della prova).
- Le foto in [`browser/foto-t727/`](browser/foto-t727/): `1` un bagno del blocco con la vasca, `2` Tullio nel suo appartamento e il viandante
  nella cucina col tavolo e la sedia, `3` i camerini del negozio di vestiti, `4` il box con lo slittino, `5` un salone col divano.
