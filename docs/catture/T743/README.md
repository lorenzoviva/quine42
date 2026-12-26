# T743 — la prova pagata sugli universi nuovi: `neapolis`, `orichalcum`, `aurora`

Lavoro cominciato il 25/12/2026. Tre universi nati dal seme di oggi e scritti dai modelli veri, solo dall'abbonamento della CLI di Claude (Opus 5.5, il suo
modello predefinito), dalla coda (`--via coda`, mai le API), col tetto del 10 % della settimana ciascuno. Le copie stanno in `universes/` del worktree; gli
originali dell'autore non sono stati aperti. Gli strumenti: [`lab/banco/prova-nuovi/`](../../../lab/banco/prova-nuovi/README.md).

## Le versioni

| Universo | Nato con | Misurato con |
|---|---|---|
| `neapolis` (tema «Moderno») | 0.14.54; la libreria e i modelli con 0.14.56; i luoghi composti di nuovo con lo 0.14.58 | 0.14.58 |
| `orichalcum` (tema «Steampunk») | 0.14.56; i luoghi composti di nuovo con lo 0.14.58 | 0.14.58 |
| `aurora` (tema «Medievale») | 0.14.56; i luoghi composti di nuovo con lo 0.14.58 | 0.14.58 |

I luoghi si sono rifatti (`ricomponi.mjs`, una copia pulita dell'universo, senza chiamate) ogni volta che una correzione di questo task cambiava la composizione: la libreria, i modelli, la gente e
gli impianti restano quelli generati. Il ramo si consegna con lo 0.14.59: dopo le misure sono entrate la fusione con `3d` (`T784`),
la famiglia senza casa e gli alberi sulle bocche, che toccano solo i luoghi ancora da comporre e i gradini di una stazione. I numeri di prima sono delle copie della run 4 della beta, misurate coi medesimi strumenti.

## La Genesi

| | `neapolis` «Borgoleone, anni Novanta» | `orichalcum` «Le Città del Vapore» | `aurora` |
|---|---:|---:|---:|
| minuti · chiamate · $ al listino | 69 · 193 · 15,7 | 51 · 176 · 14,1 | 67 · 136 · 11,6 |
| concetti della Fucina tornati indietro almeno una volta | 18 su 18 | 12 su 17 | 6 su 15 |
| la gente della riserva: chiamate · tornate · **nuclei rimasti** | 29 · 12 · **8** | 20 · 0 · **19** | 16 · 0 · **17** |
| il Fisico sui moduli: risposte · tornate · che dicono se una persona è solida | 36 · 0 · 0 | 28 · 0 · 0 | 21 · 1 · 0 |
| il codice dei moduli (`forge.code`): risposte · tornate | 36 · 0 | 34 · 6 | 29 · 8 |

`orichalcum` è nato dopo le prime correzioni di questo task, `neapolis` prima. Il Fisico vero con lo schema che non chiede più se una persona è solida: **una risposta tornata su 85** nelle tre Genesi, e le
persone hanno il corpo giusto. Il prezzo «al listino» è quello di T770 (4 $ e 20 $ al milione); la CLI ne conta un terzo in più, perché scrive la cache da un'ora. Sull'abbonamento non si paga a
chiamata.

## I difetti trovati e corretti qui

| Che cosa si vedeva | Perché | Dove |
|---|---|---|
| ogni concetto della Fucina tornava indietro, e con lui si rifacevano fisica e codice | al Narratore si davano i **codici** dei terreni (`g, p, l, x…`) senza dire che cosa sono (la meccanica nel guado, il letto sulla banchina), e nessuno gli diceva che una figura non ha scritte né brilla | `agents/forge.ts`, il ruolo dell'Arbitro |
| nella riserva della gente restavano 8 nuclei su 17 terre | le terre si chiedono quattro alla volta senza sapere i nomi scelti dalle altre (tutti Ottavio, Ilaria, Amedeo), e le persone già scritte stavano in fondo a un elenco tagliato a 150 | `Kernel.drawGenesisPeople`, `drawNuclei` |
| **nei primi 25 luoghi di `neapolis` nessuna persona, in tutta la città** | un complesso non dice un ruolo, e i nuclei scritti per una casa o una bottega non trovavano mai un posto che stesse loro: una città di complessi nasceva vuota | `Kernel.peopleComposed`, `UNIT_ROLES` di `homes.ts` |
| una Vespa sui binari del tram | la via del tram è una strada, e un mezzo si parcheggiava lungo il bordo | `Kernel.parkingGround` |
| la ferrovia finiva dentro il centro commerciale | il grafo delle reti non sapeva degli impianti, che cancellano i lati fra i loro luoghi | `Kernel.borderHeld`, `netSource` |
| il piazzale del centro commerciale per metà uno stagno | l'acqua si contava su tutta l'impronta, non luogo per luogo come dice il documento | `Kernel.precinctLand` |
| la prima volta che si legge una linea vicina il mondo si ferma 3,5 secondi (sotto carico anche 50) | le quote delle acque di decine di luoghi si leggevano tutte insieme, fuori dal conto delle pause | `Kernel.hillsWater` |
| 36 luoghi comuni su 44 di `orichalcum` erano miniere | un ambiente solo sul suo bioma copriva tutto ciò che di quel bioma c'è, e `orichalcum` nasce sulla neve, dove di ambienti ne aveva uno; ora copre la metà, e il resto lo danno gli ambienti dell'erba | `biomePool` di `compose.ts` |
| case chiuse da un muro di roccia in un villaggio di minatori | i lotti cadevano sui pavimenti delle sale scavate (i timbri di un sotterraneo) | `dugOut` di `layout.ts`, `ChunkPlan.carved` |
| `aurora` alla prima ricarica dopo la Genesi si riprendeva venti ambienti del seme | la fusione col seme rimette ciò che manca in un mondo «come il seme», e un mondo medievale lo sembra | `mergeKeyed` di `universes.ts` |
| **un universo con più di trecento commit ricomincia la Genesi sopra il proprio mondo** | la storia che si dà al kernel è tagliata a 300 commit, e il commit «genesi:» ne resta fuori. Gli universi dell'autore sono già a 292 e 285 | `log` di `server/universeStore.ts` |
| lo stesso cognome in un nome di luogo e in una persona, tre Ottavio nella stessa via | la gente si chiedeva senza dire i nomi già dati, e i luoghi pure | `content.ts` (`NAME_LANES`), `npc/reserve.ts` |
| un servitore della coda muore nel mezzo di una notte | su Windows il battito che riscrive il proprio file può trovare il file occupato (`EPERM`) | `beat` di `server/subscriptionQueue.ts` |
| gli alberi sui gradini di una bocca della metropolitana: nessuno esce | la bocca si apre sul suolo della bozza, fermo per il programma, e dove c'era un bosco il bosco restava | `Kernel` (la stesura del luogo, dopo `underKept`) |
| una famiglia di pastori che dorme nel prato di un santuario | il luogo vuole un fienile, il terreno non gli dà un lotto, e la gente si chiamava per il fienile che non c'è | `Kernel.peopleComposed` |
| la seconda richiesta della Genesi pagata due volte | due che servono la stessa coda la prendevano tutti e due: su Windows un `rename` riesce a entrambi | `server/subscriptionQueue.ts` |

Quelli che una prova può mostrare ce l'hanno nei test. Nessun piano già scritto cambia: le correzioni valgono per gli universi nuovi, per i luoghi non ancora composti e per ciò che si rifà a ogni apertura (dove sta un mezzo, le linee).

## Le misure, prima e dopo

«Prima» è la copia della run 4 della beta (243, 111 e 119 luoghi), «dopo» l'universo nuovo (81 luoghi attorno alla partenza), con gli stessi strumenti dello studio
([`catena-delle-scale.md`](../../design/catena-delle-scale.md) §§ 2.2 e 7.1) e il kernel 0.14.58.

### I buchi di § 2.2

| | `neapolis` | `orichalcum` | `aurora` |
|---|---|---|---|
| **le vie**: il tratto più lungo, in quanti luoghi | 425 caselle in 17 → **4 410 in 61** | 888 in 19 → **3 637 in 43** (e 3 588 in 34) | 470 in 10 → **3 599 in 44** |
| le vie che al bordo di un luogo continuano di là | 62,9 → **95,2 %** | 69,1 → **93,8 %** | 67,0 → **90,9 %** |
| **le abitazioni** dei complessi con cucina, bagno e camera (nello studio il 9 %) | **23 su 23** | **6 su 6** | **4 su 4** |
| modelli di porte e finestre (le «aperture») | 0 → 18 | 0 → 18 | 0 → 18 |
| **mezzi** del catalogo (di cui su rotaia) | 1 → **8** (3) | 0 → **6** (2) | 1 → **3** (0) |
| mobili delle stanze che mancano, su 12 | **0** | camerino, distributore | camerino, distributore |
| la metropolitana o le fogne scavate, sui luoghi che attraversano | 3 su 109 → **15 su 15** | 7 su 83 → **32 su 32**, 36 tombini | non ne ha |
| **chi vive dove**: persone in quanti luoghi, su 81 | 30 in 10 | 35 in 12 | 21 in 6 |

Le diciotto aperture sono quelle del seme: il Concilio non ne ha scritta nessuna di sua, e nessuno gliele chiede. I camerini e i distributori mancano dove il mondo non li ha. Le 33 abitazioni dei complessi visti hanno tutti i piani
fatti da un programma, nessuno dalla regola del kernel.

### Le fasce libere di § 7.1

La larghezza libera sui confini fra due luoghi, all'asciutto (8 caselle o più è la via doppia):

| | piena | media | stretta | corsia | chiusa |
|---|---:|---:|---:|---:|---:|
| `neapolis` prima → dopo | 87,5 → 69,2 % | 7,5 → 23,1 | 3,1 → 7,7 | 0,6 → 0 | 1,3 → **0** |
| … coi vicoli dei complessi | 94,7 → 93,0 % | 1,3 → 6,3 | 2,2 → 0,7 | 0,6 → 0 | 1,3 → **0** |
| `orichalcum` prima → dopo | 48,2 → 69,9 % | 38,8 → 20,3 | 7,6 → 9,1 | 0,6 → 0,7 | 4,7 → **0** |
| … coi vicoli dei complessi | 58,2 → 79,0 % | 29,4 → 15,4 | 7,1 → 4,9 | 0,6 → 0,7 | 4,7 → **0** |
| `aurora` prima → dopo | 65,9 → 66,4 % | 20,5 → 23,1 | 8,0 → 10,5 | 1,1 → 0 | 4,5 → **0** |
| … coi vicoli dei complessi | 74,4 → 76,9 % | 13,6 → 19,6 | 6,3 → 3,5 | 1,1 → 0 | 4,5 → **0** |

**Nessun confine è più chiuso**, in nessun mondo. `neapolis` ha meno confini «pieni» di prima perché adesso è una città: i complessi arrivano al bordo, e contando i loro vicoli torna uguale. Fra i nodi di due contrade
vicine il tracciato diritto è pieno in 12, 15 e 11 tratte su 18 (il resto medio o stretto, mai chiuso); prima in 24 su 34, 4 su 18, 11 su 19.

### Le case, le persone

| | `neapolis` | `orichalcum` | `aurora` |
|---|---|---|---|
| lotti sotto la soglia del pavimento (`taglia-minima.ts`: 9 caselle², 3 di larghezza) | 4 su 10 → **0 su 6** | 1 su 20 → **0 su 28** | 5 su 20 → **1 su 17** |
| punti delle case a cui una persona arriva a piedi (`case.ts`, corpo 0,22) | 21 su 68 → **90 su 90** | 40 su 78 → **131 su 132** | 62 su 90 → **147 su 156** |
| case provate: quante non si entrano | 0 su 15 | 0 su 22 | 0 su 26 |
| persone seguite dieci minuti (tre centri, chi sta fra due conta due volte): chi si muove | 15 su 15 | 17 su 17 | 13 su 15 |
| secondi bloccati · dentro un muro o nell'acqua | 0 · 0 | 0 · 0 | 1 · 0 |

- **Il lotto piccolo di `aurora`** è la casa contadina portata alla taglia Enorme dal programma della Grande: dentro ha un corridoio largo 2,2 caselle.
- **I nove punti di `aurora` che mancano** stanno in case accanto a un'ansa del fiume: chi parte dall'altra riva deve fare un giro lungo, e la ricerca della via (`routeStep`) finisce i suoi nodi prima. La strada c'è (nessun
  luogo abitato è diviso dall'acqua). Un cane, per lo stesso motivo, ha passato 282 secondi su 600 davanti a un punto a cinque caselle.
- **Le due persone ferme** (Elsa la casara e il figlio Mirto) erano una famiglia di pastori in un santuario: il luogo voleva un fienile, il terreno non gli ha dato un lotto, e la casa e il lavoro erano la stessa casella di prato.
  **Corretto qui**: dove l'edificio non ha trovato posto non ci va ad abitare nessuno (`peopleComposed`). `aurora` è stata misurata prima della correzione.
- Un complesso di `orichalcum` (2,2), visto da due luoghi più in là, con la terra attorno caricata a metà, non dà una via per entrare; visto da dove sta, tutti i 66 punti.

### L'acqua (`idrografia.ts`)

| | `neapolis` | `orichalcum` | `aurora` |
|---|---|---|---|
| rive di un fiume da cui si esce con un gradino | 100 % | 100 % | 100 % |
| rive di uno stagno | 100 % | 100 % (prima 97,4) | 95 %, il resto col salto |
| luoghi abitati divisi dall'acqua | 3 → **0** su 27 | 12 → **0** su 30 | 8 → **0** su 30 |
| luoghi con edifici su due lati di un'acqua senza passaggio | 0 → 0 | 2 → **0** | 2 → **0** |

### Le mancanze e i voti

- **«Due linee della metropolitana sotto lo stesso complesso»: mai**, in nessuno dei tre mondi. In `orichalcum` un complesso, a un seme, non trova una scala del blocco che raggiunga la rete sotterranea.
- Le mancanze scritte sono 25, 29 e 34; quasi tutte dell'Ingegnere (22, 23 e 29), che chiede soprattutto una moneta del mondo, i dati di una singola cosa, un timer e l'elenco dell'inventario.
- **I voti dell'Artista** (nel mondo, media): `neapolis` 5,2 → 5,3 su 90 modelli; `orichalcum` 5,0 → 5,2 su 88; `aurora` 5,2 → 5,3 su 76. Le strutture 5,2 · 5,0 · 4,2: sono ancora la parte debole, i vagoni (6,0 e 5,7) la forte.

## L'Ingegnere vero con la scena nei casi (T804)

Quattro meccaniche del banco di T787 chieste alla Fucina dentro `neapolis` appena nato (`meccaniche.ts`: la copia si legge soltanto), a Opus 5.5 dalla coda, 64-98 secondi l'una:

| Richiesta | Entra | Tornata indietro | Casi | Col terreno | Con cose o persone | Che cosa dimentica alla riapertura |
|---|---|---|---:|---:|---:|---|
| mercato | sì, alla prima | no | 2 | 0 | 0 | la lista degli ultimi scambi (il prezzo resta) |
| pesca | sì, alla prima | no | 2 | 2 | 0 | quanti pesci ha preso il viandante (la riserva del luogo resta) |
| furtività | sì, alla prima | un caso scartato: «non cambia nulla di ciò che guarda» | 2 | 0 | 2 | niente da ricordare |
| giornale | sì, alla prima | no | 2 | 0 | 0 | niente: il foglio è nel magazzino |

Lo schema nuovo si usa dove serve: la pesca ha l'acqua, la furtività ha chi guarda. **Nessun modulo perde più i dati da un'azione all'altra** (`type(x) == "table"` ora dice il vero: il mercato
lo controlla sul prezzo, e prima l'avrebbe buttato). Alla riapertura due su quattro perdono una cosa piccola, sempre per lo stesso motivo: l'hanno messa in un componente del viandante invece che nel
magazzino. È la seconda trappola dell'avviso di T787, che `T805` porta all'Ingegnere. Nessun guasto, nemmeno con due viandanti.

E dentro `orichalcum`, tre richieste (81 secondi l'una):

| Richiesta | Entra | Casi scartati | Che cosa dimentica alla riapertura |
|---|---|---|---|
| legge | sì, alla prima | uno: «non cambia nulla di ciò che guarda» | niente |
| banca | sì, alla prima | nessuno | niente |
| costruire | sì, alla prima | uno: il viandante della prova non riesce a portare «Assi di legno» | il pannello mostra i campi vuoti finché non si preme un tasto, poi riparte da 0 cose posate |

In tutto **7 meccaniche su 7 entrano alla prima risposta**; tre casi scartati, sempre con il motivo; nessun dato perso fra due azioni.

I moduli della Fucina tornano invece per ciò che dice l'Arbitro: 6 su 34 in `orichalcum`, 8 su 29 in `aurora` alla Genesi. I motivi sono di senso, non di API: la stufa che nasce spenta, l'olio che
torna pieno posando la lanterna, uno stato senza fine, il secchio vuoto che riempie la tinozza; una volta sola per la sandbox (`load`) e una per la sintassi.

## Quanto è costato

| | `neapolis` | `orichalcum` | `aurora` |
|---|---:|---:|---:|
| chiamate · tornate indietro | 747 · 132 | 666 · 117 | 661 · 100 |
| $ al listino · come li conta la CLI | 57,9 · 77,1 | 51,1 · 68,8 | 44,6 · 61,7 |
| di cui la Genesi | 15,7 | 14,1 | 11,6 |
| di cui scolpire (`model.sculpt`) | 30,8 | 27,6 | 20,1 |

Con le prove del Narratore sui mestieri (63 chiamate, 3,2 $) fanno **circa 157 $ al listino**, e l'abbonamento ha segnato circa 13 punti della settimana dal principio alla fine, compresi questa
sessione e gli altri task: **circa 4 punti a universo**, contro i 10 del tetto. Il conto di `aurora` comprende il principio di una Genesi di troppo di `neapolis` (vedi i trecento commit), fermata prima che scrivesse
qualcosa nel mondo. Oltre metà della spesa è lo Scultore, e un
terzo delle sue risposte torna indietro (il motivo più frequente: «cantina: dalla porta non si scende in cantina»).

**Lo sforzo dello Scultore.** Col predefinito della CLI una struttura chiede 6-14 minuti a chiamata, 25-30 in tutto e circa 3,6 $; con `--sforzo low` 6 minuti e 1,2 $. L'Artista ha dato 6 e 6 alle due
strutture fatte col predefinito e in media 4,9 a quelle fatte con `low`: il campione è troppo piccolo per dire che conta, il tempo no. Le prove dopo la Genesi sono tutte con `low`.

**Un mezzo del Concilio** (dal concetto al modello giudicato, `veicoli.mjs`): fra 0,31 e 0,92 $. I due treni:

| Mezzo | Chiamate | $ |
|---|---:|---:|
| motrice e carrozza del regionale (`neapolis`) | 11 + 12 | 0,57 + 0,77 |
| tram arancione (`neapolis`) | 12 | 0,68 |
| vaporiera e carrozza verde (`orichalcum`) | 11 + 12 | 0,69 + 0,73 |

## I mestieri

| | `neapolis` | `orichalcum` | `aurora` |
|---|---:|---:|---:|
| mestieri della gente senza un programma del seme | 15 | 25 | 16 |
| che il Narratore ha scritto (programma suo · altro nome di uno che c'è) | 12 · 3 | 21 · 4 | 12 · 4 |
| rifiutati per sempre · tornati una volta | 0 · 0 | 0 · 1 | 0 · 0 |
| imprese chieste · nate | 2 · 2 | 2 · 1 | 2 · 1 |

**Ogni mestiere ha un programma buono**; ne è tornato uno solo su 56 (il cane di casa: «la posa «rest» non è un'attività»), ed è entrato alla seconda. Le due imprese che non nascono sono il ponte, «non c'è terreno
libero per costruirlo». I programmi dei mestieri si scrivono a mondo acceso, uno alla volta, quando la persona è vicina: nel mondo appena generato la gente senza programma vive della sua routine.

## I treni, dal mezzo del Concilio a una corsa

- **`neapolis`**: salito alla fermata (122,-18), sceso sulla banchina di (32,-72). Per tutta la corsa il viandante resta alla stessa distanza dal centro del vagone (0,49-0,50 caselle). Dal finestrino passa il
  tram ([foto](n3-a-bordo-e-il-tram-che-passa.jpg)).
- **`orichalcum`**: la vaporiera da (36,14) a (36,112), sempre a 0,5 dal centro ([in viaggio](o3-in-viaggio-sulla-carrozza.jpg)).
- `aurora` è un mondo medievale: la sua Genesi non ha voluto ferrovie, e va bene così.
- Il primo treno arriva dopo 25 secondi di mondo (`neapolis`; 89 prima della correzione delle quote) e 26 (`orichalcum`, 31,5 prima). Il blocco di tre secondi e mezzo alla prima lettura di una linea non c'è più:
  i tick più lunghi sono di mezzo secondo, nell'arrivo in un luogo nuovo e sotto carico.
- **Nella prima tornata i treni sono generici**: un giro di `genera` fa al più 40 modelli, e i vagoni stanno in fondo alla fila.

## In molti: riprendere dal seme

Una copia (`molti743`) con due viandanti. Il master nella console ha ripreso dal seme `sys.work/logic.lua` e `core.player/manifest.json`, e il kernel ha fatto un commit per ognuno
([foto](m1-il-master-riprende-dal-seme.jpg)). Alla seconda viandante l'elenco non arriva, il tasto non c'è, e la richiesta mandata a mano riceve «solo il master riprende un file dal seme»
([foto](m2-bea-non-vede-l-elenco.jpg)).

## Difetti grandi, da fare task

1. **Il tetto delle cose della Fucina (`ai.maxForges`, 3 a sessione) vale anche per il generatore differito.** La libreria chiede tre mobili per giro: per avere la vasca e il divano ci vogliono tre giri, cioè
   tre riprese a mano (`--rigenera libreria --giro mobili`). Il generatore ha già il suo tetto, in punti della settimana.
2. **Quaranta modelli a giro, e i mezzi in fondo.** Dopo il primo giro i vagoni e parte dei mobili sono ancora generici: il mondo si può aprire, ma la prima ferrovia che si vede è quella del seme.
3. **Un nucleo per luogo.** Un isolato di dodici appartamenti ha tre abitanti, e gli altri undici sono vuoti. È la densità decisa quando un luogo era una casa.
4. **Il luogo di partenza può non avere nessuno vicino**: a `neapolis` i primi abitanti sono due luoghi più in là.
5. **`author` dice il modello del gioco (`gemini-…`)** anche sui modelli e gli interni scritti dalla CLI (Opus 5.5): chi confronta i voti per modello dai file si sbaglia.
6. **Il filtro della quarta parete prende «programma»** (quello della radio) per una parola del codice e rimanda indietro la bibbia.
7. **Le cantine**: 51 delle 132 strutture rimandate allo Scultore (il 39 %) lo sono per «dalla porta non si scende in cantina». Allo Scultore serve un esempio, o una scala che posa il kernel.
8. Un gradino sulle rotaie al confine di due luoghi (già noto), e il piazzale di un impianto già posato resta bagnato: le correzioni valgono per quelli nuovi.
9. **La ricerca della via finisce i suoi nodi attorno a un'ansa**: la persona aspetta dall'altra parte del fiume. Un passaggio già noto (il ponte, il guado della rete) potrebbe essere una tappa, come i luoghi lontani di `T810`.

## Le foto

| | |
|---|---|
| ![](n1-il-centro-dall-alto.jpg) `neapolis`: il centro, con la ferrovia | ![](n2-il-treno-alla-stazione.jpg) il treno alla stazione |
| ![](n3-a-bordo-e-il-tram-che-passa.jpg) a bordo, col tram che passa | ![](n4-la-fermata-sul-lago.jpg) la fermata sul lago, dove si scende |
| ![](n5-dentro-un-appartamento.jpg) dentro un appartamento | ![](n6-il-centro-commerciale.jpg) il centro commerciale |
| ![](o1-il-casermone-e-le-ferrovie.jpg) `orichalcum`: un casermone fra le ferrovie | ![](o2-la-vaporiera-alla-fermata.jpg) la vaporiera alla fermata |
| ![](o3-in-viaggio-sulla-carrozza.jpg) in viaggio | ![](o4-le-case-e-le-vie.jpg) le case e le vie |
| ![](o5-dentro-la-casa-operaia.jpg) dentro una casa operaia | ![](a1-il-borgo-e-la-selva.jpg) `aurora`: il borgo e la selva |
| ![](a2-il-fiume-fra-le-case.jpg) il fiume fra le case | ![](a3-il-mulino-e-le-due-acque.jpg) il mulino |
| ![](a4-l-ippodromo.jpg) l'ippodromo, posato intero | ![](a5-dentro-la-casa-a-graticcio.jpg) dentro una casa a graticcio |
| ![](a6-dentro-la-casa-contadina.jpg) dentro la casa contadina | ![](m1-il-master-riprende-dal-seme.jpg) il master riprende dal seme |

Nel browser, da soli, tutti e tre i mondi sono senza un guasto; `aurora` (0.14.58) a 60 fotogrammi al secondo.

## Dove stanno i mondi

In `universes/neapolis`, `universes/orichalcum` e `universes/aurora` di questo worktree, fuori da git: **chi toglie il worktree li perde**. Vanno copiati prima, se servono per giocare o per le prove che seguono.
