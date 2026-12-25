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
gli impianti restano quelli generati. I numeri di prima sono delle copie della run 4 della beta, misurate coi medesimi strumenti.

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
| la seconda richiesta della Genesi pagata due volte | due che servono la stessa coda la prendevano tutti e due: su Windows un `rename` riesce a entrambi | `server/subscriptionQueue.ts` |

Quelli che una prova può mostrare ce l'hanno nei test. Nessun piano già scritto cambia: le correzioni valgono per gli universi nuovi, per i luoghi non ancora composti e per ciò che si rifà a ogni apertura (dove sta un mezzo, le linee).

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
