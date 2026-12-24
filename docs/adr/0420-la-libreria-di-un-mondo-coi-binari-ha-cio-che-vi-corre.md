# ADR-0420 — La libreria di un mondo coi binari ha ciò che vi corre: la mancanza di una linea, il tipo di rete che lo dice, la classe `railcar`

Data: 2026-12-24 · Stato: accettato (task T770 del backlog; l'autore, `domande/dopo-T744.md`, 2 A) · Completa: ADR-0411 (il servizio di una
linea), ADR-0412 (le banchine), ADR-0398 (la Genesi delle reti), ADR-0364 (i mezzi di un'ambientazione), ADR-0350 (l'arricchimento), ADR-0290
(un veicolo si disegna come ciò che è), ADR-0239 (il Carrozziere), ADR-0415 (il confine)

## Contesto

Da ADR-0411 una linea su rotaia ha servizio, orario, stazioni. Il treno no: `Kernel.servedLines` lo prende dalla libreria, e in nessun
universo vero c'era un mezzo su rotaia. La Fucina sa farne uno (ADR-0410), ma nessuno glielo chiedeva: i mezzi di un'ambientazione
(`SETTING_RIDES`) escludono le rotaie. E ciò che ne sarebbe uscito non era una carrozza: la classe di un mobile è lunga una casella.

La regola di ADR-0415: niente nomi di un dominio nel kernel. Un elenco «città moderna: tram; steampunk: vaporiera» sarebbe stato proprio quello.

## Decisione

1. **Una linea servita senza un mezzo suo è una mancanza della libreria** (`lineCarsLacking`, puro, `rides.ts`), nel genere `rides`: prima la
   prima carrozza, poi, se il treno ne ha più di una e la prima è del Concilio, quella che la segue. Al più due per tipo di rete. La
   mancanza sparisce quando il tipo di rete ha un mezzo che c'è, o quando la libreria ne ha uno che nessun'altra linea dice suo.
2. **La chiedono la Genesi**, dopo che ha scritto le reti e oltre ai `GENESIS_RIDES`, **e il direttore della libreria** nei mondi già nati
   (`LibraryState.linesLacking`, prima dei mezzi dell'ambientazione; anche `--rigenera libreria --generi rides`), entro `ai.maxForges` e i
   ritmi di sempre. Se la Fucina non ci riesce, i binari restano vuoti.
3. **Che cosa corre lo dice il tipo di rete**: `net.service.ride` (facoltativo, al più 160 caratteri, nella lingua del mondo), il nome e
   l'aspetto di ciò che vi corre, scritto dal Cartografo con la rete. La richiesta alla Fucina è fatta del tipo di rete: nome, `ride`,
   quante carrozze, ogni quanto, se i binari stanno in strada; senza `ride`, ciò che il tempo del mondo ha sui suoi binari. Il kernel non ha
   una parola sua per ciò che corre. Alla seconda carrozza si dice la prima.
4. **Il kernel scrive nel tipo di rete quale modulo vi corre** (`service.vehicle`, `service.coach`), nello stesso commit del modulo. Il servizio
   non è firmato da nessun luogo: un tipo di rete scritto resta la stessa rete (ADR-0398).
5. **Una carrozza di linea è ciò che il kernel vuole, qualunque cosa risponda il Narratore** (`ForgeLine`, `lineConcept`): su rotaia, della
   classe `railcar` alla sua taglia, senza azioni, contenitore né regola di comparsa: nessun luogo la parcheggia, la porta la sua linea.
6. **La classe `railcar`** (1,5 × 3,5 × 2 caselle): la più lunga, a quella larghezza, i cui spigoli restano nei due di binario sulla curva di
   raggio sei (`railcarFits`). Ogni mezzo su rotaia del Concilio la veste (`vehicleClassFor`, `vehicleWears`); alla taglia Media è il
   carrello di una miniera, troppo corto per la gente di una linea (`LINE_CAR`, due caselle), e nessuna linea lo fa correre da sé.
7. **I controlli dello Scultore** (`src/kernel/railcar.ts`): il pianale raggiunto a piedi da tutti e due i fianchi coi cancelletti aperti, alla
   quota delle banchine; posto per sei persone, con la testa libera; niente aria sotto; la scatola piena lungo il binario; al più un terzo sotto un
   tetto (il mondo si guarda dall'alto); chi ha `open` ha `close`. La scolpisce il Carrozziere, con la generica del seme per esempio.
8. **Fra la banchina e il pianale si scavalca** (`Kernel.sillOf`, `SILL` 0,3 caselle): il pianale di una carrozza ferma arriva alla banchina.
   Prima il piede scendeva sui binari, e dove il binario cambia livello sotto una carrozza non risaliva: il corpo le passava **sotto il
   pianale**, dentro la carrozza. Ora dai binari più bassi il fianco ferma (`underHull`, regola 10).

## Il confine (ADR-0415)

Nel kernel: K2, la mancanza di una linea servita, la misura di ciò che sta su un binario, il fianco che ferma, il pianale che si raggiunge;
K5, la classe `railcar`, che usano la generica del seme e ciò che il Concilio scolpisce. Esposto: `net.service.ride`, la classe, il genere
`rides` del direttore. Nel seme: `ride` delle ferrovie di `neapolis` e dello steampunk, la carrozza generica, la sezione «Railcars».

## Alternative scartate

- **Un elenco per ambientazione**, come `SETTING_RIDES`: parole di un dominio nel kernel, e un tema scritto a mano non ne avrebbe.
- **Il mezzo che dice la sua rete** (`vehicle.net`): due verità da tenere d'accordo; `service.vehicle` c'era già.
- **La classe `vessel`** per le carrozze: vuole una linea di galleggiamento e una prua che si stringe.
- **Il pianale alla quota del binario sotto il mezzo della carrozza**: sui dislivelli l'altra metà affonderebbe nel terreno.
- **Il binario in piano lungo le fermate**: cambia la quota delle sedi, cioè il disegno del mondo già firmato (K4). Resta da fare.

## Conseguenze

- `KERNEL_VERSION` 0.14.36: niente su disco cambia forma, gli universi della 0.14 restano buoni. Un universo di prima prende il suo treno
  dal direttore della libreria; la sua ferrovia non dice `ride` e funziona lo stesso.
- Una prova coi modelli veri dalla coda dell'abbonamento, su copie di `neapolis` e `orichalcum`: [`lab/banco/treno-concilio/`](../../lab/banco/treno-concilio/README.md).
- `DECK_SLACK` 0,06: sulla curva l'angolo di una banchina spunta un ventesimo di casella sopra il pianale di una carrozza larga, e chi stava lì
  restava indietro.
- **Sicurezza**: nessuna superficie nuova (`ride` è testo del Concilio, limitato, passa dal validatore e dalla quarta parete; nessun messaggio nuovo).
- I test: `tests/treno-libreria.test.ts`.
- **Non fatto**: i treni sotto il suolo; un tetto intero che si apre per chi è a bordo; il binario in piano lungo le fermate.
