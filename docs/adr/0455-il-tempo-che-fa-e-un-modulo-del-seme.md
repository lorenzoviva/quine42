# ADR-0455 — Il tempo che fa è un modulo del seme, e chi abita lo sa

Data: 2026-12-27 · Stato: accettato (task T813) · Riferimenti: domanda [`tempo-atmosferico.md`](../pipeline/domande/tempo-atmosferico.md) (l'autore ha scelto A), ADR-0415 e ADR-0417 (il confine, il
Contratto), ADR-0427 (l'atmosfera chiesta da un modulo), ADR-0439 (i suoni da Lua), ADR-0261 (i climi della bozza), ADR-0201 (le regioni), ADR-0236 (i pianeti), ADR-0141 (i mestieri a programma), ADR-0025
(la quarta parete)

## Contesto

`world.day`, `world.ambient_set` e `world.sound` c'erano e nessun modulo del seme li usava: in gioco non pioveva e non nevicava, e un abitante a cui si chiedeva che tempo facesse se lo inventava. L'autore vuole un
tempo secondo il clima e il giorno, uguale per tutti, che si senta e che la gente conosca, senza niente di dominio nel kernel.

## Decisione

1. **Un sistema del seme, `sys.weather`**, senza `origin`. I suoi numeri sono dati, nel componente `weather` del suo manifest: durate, climi, probabilità, forze, suoni. Il master li riscrive, e valgono **subito**
   (vedi 7).
2. **Uno spazio di tempo («spell») dura 8 ore di mondo** e comincia fino a due ore prima o dopo; viene e va in due ore: prima le nuvole, poi ciò che ne cade. Il tipo e la forza sono estrazioni del mondo
   (`world.draw`) sul numero dello spazio e sul nome della terra, più un'estrazione comune a tutte (il **fronte**): due regioni vicine hanno quasi sempre lo stesso cielo, e ognuna tiene esatte le probabilità del suo
   clima. Niente dall'orologio e niente da salvare: è una funzione del giorno, dell'ora e del seme. Un mondo nasce col sereno (`fair`).
3. **Il clima di un posto lo dicono i suoi terreni**, letti in 25 punti quando il luogo si carica: la neve `n` le terre gelate, la sabbia `s` il deserto, la giungla `j`, la lava `v` le terre bruciate, tutto il resto
   il temperato; entro i climi che la natura ammette. **Dove due climi si toccano** c'è solo ciò che entrambi ammettono, quindi mai pioggia sulla neve né sul deserto dove si sta (di un clima di
   pochi luoghi in vista e lontani, sotto il 15 %, non si tiene conto: fra le regioni la terra è una sola, e non pioverebbe quasi mai); il temperato, che nessun terreno dice, tace
   dove un altro clima è di un quarto dei luoghi.
4. **Mai fra le stelle** (dove `world.nature` dice le stelle, dove un'isola è un corpo del vuoto, dove manca l'aria); **sotto terra** non cade niente a schermo, non si sente niente e chi vi sta non ne sa niente.
5. **Il suono**: `models/sound-effect-rain.xml`, quattro secondi senza capo né coda che il modulo ridà a ogni viandante, ogni volta con un altro seme; la pioggia leggera da più lontano; due viandanti vicini ne
   sentono una. La tempesta di polvere ha il vento che c'era.
6. **Chi abita lo sa**: `Kernel.weatherAt` dice in poche parole inglesi (`weatherWords`, puro) ciò che **sta in piedi** dell'atmosfera su un punto, qualunque modulo l'abbia chiesto, e `npc.reply` e `npc.dialogue`
   ne hanno una riga. Il kernel non conosce `sys.weather`: legge la sua atmosfera. Non entra in `worldFacts`, che va anche a «Esamina» e «Leggi»: quei testi restano per sempre, il tempo no.
7. **Un numero del componente di un sistema riscritto nel manifest vale subito** (`ensureCoreEntities`): fino ad allora il componente nato all'apertura teneva i numeri di prima fino alla riapertura. Solo i campi
   cambiati; ciò che il modulo conta negli altri resta.
8. **Al coperto**: quando viene giù forte (`shelter`) chi ha un mestiere a programma e ora dovrebbe solo stare in piazza va a casa e aspetta lì, poi ricomincia la sua fase; chi lavora continua. Sta in
   `sys.work`, che legge `weather_now`.

## Che cosa manca al kernel (e non si è aggiunto)

- **La giornata di chi non ha un programma** la decide il kernel (`npc/walks.ts`) e la politica del giorno (ADR-0429) offre le vite e le imprese, non i passi di una giornata: chi non ha un mestiere a programma
  resta sotto la pioggia. La primitiva generale sarebbe un'offerta di dove passare la fase (`people:step`), sul modello di `people:fork`.
- **Il clima di un punto**: Lua lo ricava dai codici dei terreni, che un mondo può rivestire (in `sidera` la sabbia è un marciapiede; la soglia lo tiene fuori). La primitiva sarebbe il bioma in `world.places`.
- **Leggere l'atmosfera che c'è**: un modulo non sa che un altro ha già chiesto un tempo. `sys.weather` chiede solo quando qualcosa cambia, così ciò che un altro chiede dopo resta sopra fino al cambio successivo;
  ma ciò che un sistema chiede per tutto il mondo sta sotto ciò che è chiesto per una regione.

## Alternative scartate

- **Un'offerta del kernel per il tempo** (un evento con i candidati): il tempo non è un'autorità, è aspetto; bastavano le primitive.
- **Il tempo per tutto il mondo**: una chiesta sola e nessun conto, ma neve e deserto avrebbero lo stesso cielo.
- **Scriverlo in un magazzino** per la riapertura: è una funzione del tempo, un file in più potrebbe solo contraddirla.
- **Le stagioni**: nessuno le ha chieste; un clima a mesi si aggiunge nei dati.

## Conseguenze

- **Versione**: `Z` (0.14.76). Nessuna riga nuova nel registro del Contratto; otto funzioni che solo un modulo di prova chiamava ora le chiama il seme.
- **Gli universi già nati** lo prendono alla prima apertura (`upgradeFromSeed`: due file del modulo, il suono, la voce dell'indice); chi lo toglie non lo riceve più, e il suo cielo torna sereno.
- **Costo**: la misura in [`costi.md`](../architettura/costi.md). Le battute si allungano di una quindicina di token.
- **Dove è descritto**: [`fisica.md`](../architettura/fisica.md#il-tempo-che-fa). Test: `tests/tempo-che-fa.test.ts`.
