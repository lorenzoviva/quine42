# T743 — la prova pagata sugli universi nuovi: `neapolis`, `orichalcum`, `aurora`

Lavoro cominciato il 25/12/2026. Tre universi nati dal seme di oggi e scritti dai modelli veri, solo dall'abbonamento della CLI di Claude (Opus 5.5, il suo
modello predefinito), dalla coda (`--via coda`, mai le API), col tetto del 10 % della settimana ciascuno. Le copie stanno in `universes/` del worktree; gli
originali dell'autore non sono stati aperti. Gli strumenti: [`lab/banco/prova-nuovi/`](../../../lab/banco/prova-nuovi/README.md).

## Le versioni

| Universo | Nato con | Misurato con |
|---|---|---|
| `neapolis` (tema «Moderno») | 0.14.54; la libreria e i modelli con 0.14.56; i luoghi composti di nuovo con lo 0.14.56 finale | 0.14.56 |
| `orichalcum` (tema «Steampunk») | 0.14.56 | 0.14.56 |
| `aurora` (tema «Medievale») | | |

## La Genesi

| | `neapolis` «Borgoleone, anni Novanta» | `orichalcum` «Le Città del Vapore» |
|---|---:|---:|
| minuti · chiamate · $ al listino | 69 · 193 · 15,7 | 51 · 176 · 14,1 |
| concetti della Fucina tornati indietro almeno una volta | 18 su 18 | 12 su 17 |
| la gente della riserva: chiamate · tornate · **nuclei rimasti** | 29 · 12 · **8** | 20 · 0 · **19** |
| il Fisico sui moduli: risposte · tornate · che dicono se una persona è solida | 36 · 0 · 0 | 28 · 0 · 0 |
| il codice dei moduli (`forge.code`): risposte · tornate | 36 · 0 | 34 · 6 |

`orichalcum` è nato dopo le prime correzioni di questo task, `neapolis` prima. Il Fisico vero con lo schema che non chiede più se una persona è solida: **nessuna risposta è tornata**, in nessuna Genesi, e le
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
