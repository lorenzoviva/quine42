# T743 — la prova pagata sugli universi nuovi: `neapolis`, `orichalcum`, `aurora`

Lavoro cominciato il 25/12/2026. Tre universi nati dal seme di oggi e scritti dai modelli veri, solo dall'abbonamento della CLI di Claude (Opus 5.5, il suo
modello predefinito), dalla coda (`--via coda`, mai le API), col tetto del 10 % della settimana ciascuno. Le copie stanno in `universes/` del worktree; gli
originali dell'autore non sono stati aperti. Gli strumenti: [`lab/banco/prova-nuovi/`](../../../lab/banco/prova-nuovi/README.md).

## Le versioni

| Universo | Nato con | Misurato con |
|---|---|---|
| `neapolis` (tema «Moderno») | 0.14.54 | |

## La Genesi di `neapolis`

«Borgoleone, anni Novanta», 69 minuti, 193 chiamate, 15,7 $ al listino (21,1 $ come li conta la CLI, che scrive la cache da un'ora), un punto della settimana e una
quindicina della finestra delle 5 ore (con dentro questa conversazione).

| Compito | Chiamate | Tornate | $ |
|---|---:|---:|---:|
| la riserva della gente (`genesis.people`) | 29 | 12 | 4,79 |
| il codice dei moduli (`forge.code`) | 36 | 0 | 3,14 |
| i concetti dei moduli (`forge.concept`) | 36 | 18 | 2,24 |
| l'Arbitro sui moduli (`forge.review`) | 18 | 0 | 1,33 |
| il resto, 23 compiti | 74 | 4 | 4,24 |

Che cosa si è visto:

- **Ogni concetto della Fucina tornava indietro** (18 su 18), e con lui si rifacevano fisica e codice. Due motivi, sempre gli stessi: nell'aspetto c'erano scritte o cose che
  brillano, che la guida di stile vieta; e il terreno era sbagliato (la meccanica nel guado, il letto sulla banchina), perché al Narratore si davano i **codici** dei terreni
  (`g, p, l, x…`) senza dire che cosa sono. Corretto: ora ha i nomi e i limiti di una figura. `orichalcum` e `aurora` sono nati dopo la correzione.
- **La gente della riserva si sceglieva gli stessi nomi** (Ottavio, Ilaria, Amedeo…): le terre si chiedono quattro alla volta senza sapere che cosa hanno scelto le altre, e i nomi delle
  persone già scritte stavano in fondo a un elenco tagliato a 150. 12 risposte su 17 sono tornate, e della riserva sono rimasti **8 nuclei**. Corretto: le persone prima dei luoghi, ogni terra sente i nomi
  delle altre, e quattro terre insieme hanno iniziali diverse.
- **Due che servono la stessa coda prendevano la stessa richiesta** (su Windows un `rename` riesce a tutti e due): la seconda richiesta della Genesi è stata pagata due volte. Corretto
  in `server/subscriptionQueue.ts`, con la sua prova.
- **Il Fisico** (36 risposte, 9 su persone o animali): nessuna tornata, e nessuna dice più se una persona è solida.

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
