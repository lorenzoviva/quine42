# T807 — la gente scritta dal Concilio cammina, entra in casa e porta i capi scelti; la corsa di T806, 25/12/2026

Kernel 0.14.53, offline, su copie di `aurora` (medievale), `neapolis` (moderna) e `astra` (stazione) della run 4; la luce del giorno è tenuta nel solo disegno (`daylight = () => 1`). Il
banco, coi passi per rivedere tutto, è [`lab/banco/gente-cammina/`](../../../lab/banco/gente-cammina/README.md); la decisione è [ADR-0434](../../adr/0434-chi-cammina-da-se-non-ferma-nessuno.md).

## Le foto

1. `1-aurora-in-piazza.jpg`: Agnese Madia e Fiorenzo Lanterna si trovano in piazza a mezzogiorno e si parlano. Prima stavano dov'erano nati.
2. `2-aurora-a-casa-per-la-porta.jpg`: è notte, Agnese torna a casa e la porta le si apre (il mondo è fermato per la foto); Fiorenzo è già dentro, accanto alla botte.
3. `3-aurora-dormono-in-casa.jpg`: i tre di quella casa a dormire, dentro i muri, ognuno steso dove c'è posto.
4. `4-neapolis-al-lavoro.jpg`: Ortensia Malvezzi, fornaia, attraversa la piazzetta per andare a vendere le pagnotte.
5. `5-neapolis-la-porta-di-un-complesso.jpg`: Tullio Zanardi, spalatore, sulla soglia di casa sua in un complesso del centro storico; dietro di lui la porta si richiude.
6. `6-astra-nella-capsula.jpg`: Gemma Ruotolo dorme nella sua capsula, dopo esserci entrata dal portello.
7. `7-aurora-la-corsa.jpg`: i quattro cavalli dell'ippodromo, ognuno nella sua corsia.
8. `8a-in-molti-dal-master.jpg`, `8b-in-molti-da-bea.jpg`: due pagine (Chrome headless) nello stesso momento, le stesse persone negli stessi punti con le stesse battute.
9. `9a-la-corsa-in-molti-dal-master.jpg`, `9b-la-corsa-in-molti-da-bea.jpg`: la partenza della corsa nelle due pagine.

## Che cosa si è visto

- **La gente va e viene**: in ogni ora provata (mattina, giorno, sera, notte) chi si conosce cammina verso il suo posto, ci lavora, ci mangia o ci dorme, e riparte. Nessuno in un muro, nessuno
  fermo a spingere, nessun mucchio davanti a una porta. In venti secondi, 1 071 fotogrammi, nessuno scatto (il passo più lungo 0,19 caselle).
- **In due pagine**: distanza mediana 0, 95° percentile 0,03 caselle in due mondi da 80 secondi e 0 in un terzo. In `neapolis` uno scatto di 0,5-1,2 caselle nello
  stesso istante nelle due pagine, in `aurora` uno di 0,4-0,7 nella sola pagina del master, nel terzo nessuno: tutti i corpi in moto insieme, cioè il mondo o la pagina che si riprende da un silenzio di qualche
  decimo (T658), come nella verifica di T803; non è la gente.
- **La corsa** (T806): corsie −1,48, −0,55, 0,39 e 1,32, mai due cavalli a meno di 1 casella, l'anello intero sui quattro lati (38 × 38 caselle), nessuno che si gira; un luogo lontano che si scarica li
  lascia lì; andando via sono 0 e tornando 4, che ripartono al cambio di fase. In due pagine gli stessi quattro, mediana 0, massima 0,51, nessuno scatto in 40 secondi.
- **La console**: nessun errore del gioco e nessun guasto (`faults`); le righe «A listener indicated an asynchronous response…» sono di un'estensione di Chrome, nelle pagine headless non ci sono.

## Ciò che resta

- Le **case comuni di `neapolis`** e di `sidera` e quattro case Medie di `aurora` (la casa del borgomastro e la locanda, due volte ciascuna) della run 4 non hanno un'apertura da cui un corpo passi, nemmeno quello del viandante
  (`lab/banco/gente-cammina/entra.ts`: «stops at 0.00»): chi vi abita dorme accanto al muro. È dei programmi di quei modelli, scritti prima dei controlli di oggi.
- In `astra` chi appartiene a un luogo senza capsule dorme sul ponte, dove sta: quei luoghi non hanno case (era già così).
- Un animale non apre le porte (ADR-0393): se è chiusa aspetta sulla soglia.
