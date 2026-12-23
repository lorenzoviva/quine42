# ADR-0412 — Le stazioni e le banchine sui binari: la banchina alla quota del pianale, l'edificio dietro di lei, il tabellone

Data: 2026-12-23 · Stato: accettato (task T739 del backlog, tappa C17 della catena delle scale) · Completa: ADR-0390 (la sezione `station`
accanto ai nodi delle contrade), ADR-0396 (la sede nei luoghi, la firma, i fronti), ADR-0399 (i posti), ADR-0402 (gli impianti: il lotto
riservato di un luogo), ADR-0411 (le corse e l'orario), ADR-0344 e ADR-0347 (il compositore, i ruoli), ADR-0351 (le promesse), ADR-0250 (regola 10)

## Contesto

La misura di T679 ([`docs/design/reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md) § 3.3) sulla run 4 della beta: in `sidera` tre
rimesse e fermate del tram su sei senza un binario nel loro luogo, pensiline del tram sulla carreggiata; in `orichalcum` «la stazione di
Ferrolva, con la pensilina di ferro e la sala d'aspetto» in un mondo con zero caselle di binari. Il compositore tirava una stazione come una
casa, sul lotto più grande di un luogo qualunque, e una pensilina dove la sua regola di comparsa trovava terra. Da T729 le ferrovie hanno la
sezione `station` accanto ai nodi delle contrade, da T738 una corsa vi si ferma e apre i cancelletti: ma la banchina era a filo dei binari,
sopra non c'era niente, e nulla legava una stazione a lei. La riga C17 della catena: nessuna stazione lontana da un binario; ogni stazione
ha la sua banchina, raggiunta a piedi dalla strada e dal treno.

## Decisione

1. **La banchina sta un livello sopra i binari** (`PLATFORM_RISE`, un quarto di casella: il pianale di una carrozza; `riseOf` in
   `netseat.ts`, come le banchine di un canale), nelle fasce, nei quadrati dei nodi e negli archi. È sotto il gradino: si sale e si scende
   dappertutto, dalla strada, dai binari, dalla terra accanto. Il segno delle reti di un piano sale a `NETS_MARK` 3 (`PLATFORM_MARK`): **un
   luogo già scritto tiene le banchine a filo** che aveva, e così la terra vista prima delle reti (`NetsView.flat`). Il terreno disegna il
   filo giallo sull'orlo.
2. **Una linea su rotaia che non dice la sua sezione di stazione ha quella del kernel** (`readNet`: solo binario e cigli). Un tram in strada
   ferma ai suoi marciapiedi.
3. **Che cosa è una stazione lo dice il nome** (`railStop`, `stations.ts`, puro): stazioni, fermate, capolinea, pensiline, rimesse, caselli
   di ciò che va su rotaia, in italiano e in inglese, dal nome della cosa e non da ciò che le sta accanto (la locanda della stazione è una
   locanda; la stazione di posta, dei carabinieri, radio non hanno binari; nel vuoto una stazione è del vuoto).
4. **Una stazione sta a una fermata, e lì soltanto.** Il compositore non offre mai una struttura che `railStop` riconosce a un lotto
   qualunque (`structuresHeld`), né una pensilina o un tabellone dei treni fra le cose (`composedRaw`, l'arredo del marciapiede), in nessun
   mondo, coi binari o senza. Le voci di ruolo che il direttore della libreria conta non sono loro.
5. **L'edificio** (`Kernel.stopOf`, `stationOf`, `stationPlan`): dei luoghi attorno al nodo lungo cui corre una banchina, il primo che il
   seme dà (`stationRivals`, letto dalla firma: lo stesso elenco per tutti) e che è terra buona, asciutta dietro la banchina, di nessun
   altro. **Uno per fermata.** Il suo lotto (`stationLot`) sta una casella dietro la banchina, il più vicino al varco, **col fronte ai
   binari**, alla quota della banchina. Il piano porta il segno di un **impianto di un luogo solo** (`PlanPrecinct`, `id: 'station'`): il
   lotto riservato, il giro, la quota, il piazzale lastricato in un abitato erano già macchina di ADR-0402. Viene prima dei blocchi del
   distretto e dei complessi; nessuno ci abita.
6. **Che cosa ci sta sopra**: una stazione della libreria del mondo che entra nel lotto, tirata dal seme; se non ne ha, quella del seme
   (`impianto-stazione`, 7 × 4 caselle: la sala con una porta sui binari e una sulla città, la biglietteria, la pensilina di fronte). Se
   niente entra, la fermata sono le sue banchine.
7. **Ciò che sta su una banchina** (`stationSpots`): la pensilina, il tabellone, il cartello della linea, un lampione, uno per banchina e
   mai lasciati al caso. **La fila accanto ai binari è di chi aspetta e sale**: le cose stanno sull'altra, appoggiate fuori; mai davanti a un
   varco, a una porta, allo sbocco di un vicolo, al fronte della stazione. Prima si preferisce ciò che il mondo ha scritto (`Manifest.spot`:
   `station.shelter`, `station.board`; o una pensilina del tram dal suo nome), poi i due moduli del seme, `object.shelter` e
   `object.timetable`. Vale anche per un tipo di rete che dice i suoi posti senza dire quelli della banchina.
8. **Il tabellone** (`Kernel.stopBoard`, `departures`, `boardText`): «Leggi» dice il nome della linea e, per ogni verso, fra quanto passa la
   prossima corsa, dall'orario e dall'orologio della corsa (una in ritardo lo è anche sul tabellone), senza chiamate; dice se si ferma a
   un'altra banchina del nodo.
9. **Una stazione promessa** (ADR-0351: detta da una persona, o nella bibbia) non si lega a una terra libera né a un edificio lì vicino:
   aspetta, e la prima fermata che si compone è lei, col suo nome. In un mondo senza binari resta non legata.
10. **La libreria la chiede** (`STATION_NOTE`): dove il mondo ha fermate e nessuna stazione sua, il prossimo edificio pubblico che il
    Cartografo scrive è quello.

## Alternative scartate

- **Un ruolo `station` in più** sull'asse chiuso di ADR-0345: avrebbe chiesto pesi, interni di ruolo e una migrazione, e non avrebbe
  riconosciuto le stazioni che gli universi hanno già.
- **Lasciare il lotto all'ambiente** e chiedere solo che dia sulla banchina: i programmi degli ambienti mettono i lotti dove vogliono, e una
  fermata su quattro sarebbe rimasta senza edificio.
- **Le cose sulla fila accanto ai binari**, come sul cordolo di un marciapiede (ADR-0399): lì davanti si apre una carrozza.
- **Un tabellone disegnato che cambia**: la forma si rifarebbe a ogni minuto; il testo si legge.

## Conseguenze

- **Kernel 0.14.32** (un incremento: nessun contratto cambia). Campi nuovi, facoltativi: il segno delle reti `v` 3, `precinct.id`
  `station` in un piano, il componente `timetable`. Un luogo scritto resta com'era.
- Un universo di prima non ha i due moduli né il modello del seme: le sue fermate nuove hanno le banchine, e la pensilina e l'edificio se la
  sua libreria li ha.
- **Sicurezza**: nessuna superficie nuova (niente sul filo né per Lua; il piano è letto da `readPlanPrecinct` e `readPlanSpots` che già non si
  fidano).
- I test: `tests/stazioni.test.ts`. La prova nel browser: [`lab/banco/stazioni/`](../../lab/banco/stazioni/README.md).
- **Non fatto**: i treni in deposito (nessuna sezione ha un binario di fianco dove lasciarli: servono i binari doppi); un mezzo su rotaia
  nella libreria di un universo vero (senza, il tabellone dice «Nessuna corsa segnata.»); le stazioni sotto il suolo hanno la loro bocca
  (ADR-0404) e nessun arredo; la fermata di un tram in strada non ha una pensilina; la gente che aspetta; un treno più lungo della banchina
  dritta tiene l'ultima carrozza sulla curva.
