# T803 — la gente vestita, i bivi, la corsa dell'ippodromo (T791, T781) e le cose di un modulo in due schede (T775), 24/12/2026

Kernel 0.14.51 (`c97c8287`), offline, su copie di `aurora` (medievale) e `neapolis` (moderna) della run 4; la luce del giorno è tenuta nel solo disegno
(`daylight = () => 1`). Il banco, coi passi per rivedere tutto, è [`lab/banco/verifica-t803/`](../../../lab/banco/verifica-t803/README.md).

## Le foto

1. `1-aurora-la-fornaia.jpg`: Agnese Madia, fornaia, col grembiule infarinato e lo scialle; è ciò che le dà la registrazione di prima di T791.
2. `2-aurora-il-pescatore.jpg`: Gerardo Pilo, pescatore, col cappello e la mantella. Non può fare un passo: difetto 4.
3. `3-neapolis-la-fornaia.jpg`: Irene, fornaia, col fazzoletto da testa e il grembiule. `3b-neapolis-il-bivio.jpg`: arrivata in piazza (a sinistra, rosa) il grano non
   c'è: il bivio si apre e 0,6 secondi dopo lei ha scelto di lasciar perdere e resta a chiacchierare. Per arrivarci le è stato tolto il corpo solido (difetto 4) e
   alla copia sono stati dati pane e zuppa del seme (nota A).
4. `4-all-arrivo-nel-verso-della-corsa.jpg`: due corridori all'arrivo sulla sabbia, girati nel verso della corsa, davanti alla tribuna.
5. `5-due-cavalli-uno-dentro-l-altro.jpg`: il verde e l'oro corrono uno dentro l'altro, con le zampe che si muovono: difetto 3.
6. `6-il-cavallo-che-torna-indietro.jpg`: a destra il cavallo azzurro che si gira a metà del rettilineo est, dove la pista è libera: difetto 2.
7. `7a-in-molti-la-corsa-dal-master.jpg`, `7b-in-molti-la-corsa-da-bea.jpg`: gli stessi corridori nello stesso momento nelle due pagine (Chrome headless).
8. `8-in-molti-bea-vede-il-cancello-posato.jpg`: Bea vede il cancello (i due montanti) e la madia che il master ha fatto posare a un modulo (`world.place`).
9. `9-in-molti-il-master-lo-chiude.jpg`: il master fa chiudere il cancello (`world.form_do`), l'anta è fra i montanti.
10. `10-in-molti-bea-dopo-la-ricarica.jpg`: Bea ricarica la pagina: il cancello è chiuso, la madia al suo posto; lo stesso per il master.

## Che cosa torna

- **Gli abiti scelti** sono quelli di prima: `societa-registra.ts` sul codice di prima di T791 (`11bb3ccd`) e su quello di oggi, 0 differenze su `aurora` e `neapolis`
  (abiti, scelte ai bivi, calendario). Anche ciò che hanno **addosso** 45 individui incontrati (17 e 28) è uguale prima e dopo (`addosso.ts`).
- **I bivi**: visti `unreachable`, `no_way` e `missing:item.grano`; ognuno si scioglie entro 1,2 secondi e il lavoro va al compito dopo. Nessuno resta a pensare.
- **La corsa da soli**: 1500 campioni su 1500 sulla sabbia in un giro intero, `activity: run`, il muso nel verso della corsa sui rettilinei; alla fine stanno fermi alla
  partenza e ripartono al cambio di fase del giorno. Una ricarica a metà corsa: quattro corridori, in corsa, senza doppioni. Andar via (0) e tornare (4): senza doppioni.
- **La corsa in due pagine**: gli stessi quattro negli stessi punti, distanza mediana 0,01-0,05 caselle, massima 0,56, in due corse da 60 secondi. Un solo scatto, di 1,4 caselle, nella
  pagina del master nella prima corsa, attorno a un fotogramma lento; nessuno nella seconda. Oltre 24 caselle dal viandante il server non manda i corridori, come ogni altra cosa: escono e rientrano.
- **La console**: nessun errore del gioco (le righe «A listener indicated an asynchronous response…» sono di un'estensione di Chrome; nelle pagine headless, senza estensioni, niente).
  Nessun guasto (`faults`). Una mancanza nuova in `neapolis`, che non è di questi task: due linee della metropolitana sotto lo stesso complesso, il programma ne fa una.

## I difetti, uno per task

**1. La corsa sparisce appena un luogo qualunque si scarica (T781).** I quattro corridori vengono tolti anche quando la pista è tutta caricata, e non tornano finché un luogo della pista non
si ricarica, nemmeno al cambio di fase: è bastato spostarsi dalla strada a sud al lato ovest (dalla console, camera di base). La causa: `ring_still_loaded` in `universe/modules/world.precinct-service/logic.lua` chiede
`type(checks) ~= "table"`, ma ciò che esce da un componente è `userdata` (visto con un modulo di prova: `type(tr.checks)` dà `userdata`, `#tr.checks` dà 8), quindi risponde sempre «non è più
caricata» e `world.net_at` non viene mai chiesta. Il test di T781 scarica solo un luogo della pista, dove toglierli è giusto. Per rivederlo: all'ippodromo, a corsa avviata, dalla console
`quine.happened('place:left', { place: '50,50', x: 900, y: 900 })`: da 4 a 0.

**2. La corsa va avanti e indietro invece che in tondo (T781).** Se il primo `place:loaded` utile arriva quando un luogo d'angolo della pista manca ancora, `find_ring` chiude l'anello tornando
per la stessa via: i cavalli fanno tre quarti di pista, si girano sul posto e tornano, per tutti i giri. In 2 arrivi su 6 (dal centro e da ovest), e in altri due visti dopo. Si riconosce dai punti di
`track_runner.checks`, che ripassano dallo stesso lato. Servono l'anello intero o niente: per esempio che nessuna casella si ripeta, o che la pista sia caricata tutta, e riprovare al luogo dopo.

**3. Due cavalli uno dentro l'altro (T781, prima non succedeva).** Le corsie sono −1, −0,33, 0,33 e 0,4 (l'ultima doveva essere 1: `fit_lane` la stringe), a volte −0,4 invece di −1, e i passi due a due
quasi uguali (4,89 e 4,86; 4,28 e 4,29 caselle al secondo): la coppia verde e oro corre per tutta la gara a 0,07 caselle. Prima di T781 le corsie erano ±1,5 e ±0,5 e ognuno partiva 0,6 caselle dietro
all'altro (`lab/banco/impianti/browser-ippodromo-tribuna.jpg`).

**4. La gente degli universi generati non può camminare (c'era già).** Tutti i mestieri scritti dal Concilio nelle due copie hanno `physics.solid: true`, e un corpo solido ferma se stesso: `kernel.free` attorno
a loro è falso in ogni direzione, `sys.wander` non li muove. Stanno per sempre dove sono nati; il lavoro finisce in `unreachable` o `no_way`. `npc.villager` del seme non è solido, e i test non
lo vedono. Con `body.solid = false` dalla console Marianna fa 15 caselle fino alla piazza. In Node, `passo.ts`: dieci moduli su dieci di `aurora` con 0 vie libere su 4 da solidi e 4 su 4 da
non solidi; identico sul codice di prima di T791.

**5. Un capo scelto non si indossa se le tasche sono piene (c'era già).** 5 persone su 17 in `aurora` e 9 su 28 in `neapolis` non hanno addosso un capo che la scelta dà loro (i bottai senza cappello, i
caldarrostai senza giaccone né berretto): `spawnModuleEntity` dà 8 posti, l'inventario del modulo e ciò che portano li riempiono, e `dressInventory` salta in silenzio il capo che non entra. L'elenco:
`addosso.ts`.

**Nota A.** In `aurora` sei programmi di mestiere su dodici (cuoco, oste, scrivano, pastore, fabbro, boscaiolo) sono scartati perché nominano oggetti di `items.base` che la copia non ha: le fornaie non hanno
un lavoro da fare né un bivio, seguono solo la giornata scritta dal Narratore. In `neapolis` ne mancano altrettanti. Era così anche nella registrazione di prima.
