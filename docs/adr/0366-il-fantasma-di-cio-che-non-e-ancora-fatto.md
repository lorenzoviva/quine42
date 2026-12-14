# ADR-0366 — Il fantasma di ciò che non è ancora fatto

Data: 2026-12-14 · Stato: accettato (task T690 del backlog; richiesta dell'autore del 5/12, dopo l'indagine di T675) · Riferimenti: ADR-0220 (la
stella di ciò che non ha un modello), ADR-0037 (solo testo, niente immagini), ADR-0041 (ogni aspetto è un programma), ADR-0134 (le case comuni
del mondo), ADR-0250 (regola 10), ADR-0337 e T656 (le case del seme che aspettano)

## Contesto

Un edificio il cui modello è ancora da scolpire (la struttura di un lotto, la casa comune di un mondo, una cosa di classe edificio, una carta
isolata qui) vestiva il **generico della sua classe** (`Forms.resolve`): la «Casa a graticcio» del seme (`structure`, coppi) o la «Casetta»
(`building`, paglia), in ogni universo. T675 ha mostrato che cosa costa: il giocatore la prende per una casa del mondo, in stile medievale anche a
Ferrolva o a Neapolis, la vede ripetuta, la vede sparire quando arriva il modello vero (la casetta di paglia di orichalcum era una pompa), e solo
dopo un po' impara che è un segnaposto. L'autore vuole che ciò che non è pronto si riconosca subito, come gli oggetti con la stella: **un blocco
semitrasparente ciano, come un'entità fantasma, delle misure dell'edificio**.

## Decisione

1. **Ciò che aspetta il suo modello, di classe `structure` o `building`, è il fantasma** (`GHOST_CLASSES`): `Forms.resolve(model, classe,
   misure)` lo dà quando `model` non è nella libreria (o è isolato) e la classe è di un edificio. Un monumento, una nave, un mobile, un oggetto
   vestono il loro generico come prima (l'oggetto, la stella). Ciò che **non aspetta niente** resta com'è: le case comuni di un mondo che non ne
   ha una sua (aurora, il mondo del seme: le sue case **sono** la Casetta e la Casa a graticcio, ADR-0134), un modulo che non nomina un modello,
   un complesso il cui modulo non c'è più.
2. **Un programma del kernel, non una geometria del renderer** (regola 11), come i complessi e i passanti: l'id dice le misure in voxel a
   `GHOST_VPT` = 4 per casella, `ghost-<x>-<y>-<z>` (`ghostModelId`, da 1 a 256 per lato, 64 caselle), le forme lo rileggono senza fidarsi
   (`readGhostId`: gli id arrivano dal filo) e ne scrivono il programma (`ghostProgram`): la scatola piena di un ciano con `alpha` 0,32 e i dodici
   spigoli a 0,7, nessuna azione, nessuna porta, niente che brilli (ciò che brilla nel mondo sono le rune, regola 0), niente scritte. La voce è un
   edificio del kernel (`class: building`, un seme). Il renderer non cambia: i voxel con `alpha` sono il vetro di sempre (`MAT.glass`, nella corona
   e nel plastico `MAT.coronaGlass`). Lo stesso in ogni universo, perché è il kernel a scriverlo: una forma sola, che il giocatore impara una volta.
3. **Le misure**: su un lotto l'impronta del lotto (larga e profonda come il modello la guarda, `yaw`) e l'altezza della scatola della taglia
   chiesta (`tilesOf(classe, taglia)`, quella in cui lo Scultore lo scolpirà); fuori da un lotto la scatola della voce, se la libreria ce l'ha
   (una carta isolata, un programma riscritto), altrimenti quella della classe alla taglia del manifest (`Forms.ghostTiles`).
4. **Regola 10**: il fantasma blocca a voxel come ogni modello, su tutta la sua scatola: nessuno ci entra, e quando il modello vero arriva, dentro
   la stessa impronta, nessuno resta chiuso dentro. Porte e interni si aprono solo col modello vero: il fantasma non ha azioni (`Forms.compiled`
   non lo compila), né interno (lo Scenografo non lo arreda, `InteriorDirector.wants`), né forma da cambiare (`shapeModel`), né vestizione
   (`dressStructure`).
5. **Il cambio**: come prima, `FormComp.wanted` dice il modello atteso e la ricarica della libreria lo indossa appena c'è, senza ricomporre il
   luogo. In molti il mondo manda il fantasma come ogni forma e lo specchio del client ne fa la forma da sé dall'id (`worn`, per una carta
   isolata sullo specchio, dà lo stesso). Il contratto non cambia: kernel 0.13.48.

## Alternative scartate

- **Un materiale del renderer su una geometria fissa** (un `BoxGeometry` ciano): viola la regola 11 e lascia fuori ciò che il kernel misura dalla
  forma (il blocco a voxel, il plastico, le foto); il vetro dei programmi c'è già.
- **Un programma del seme (`models/ghost.xml`) a scatola fissa**: non avrebbe le misure del lotto; un programma per misura nella libreria
  riempirebbe l'indice di voci finte.
- **La casa comune del mondo al posto del generico** (il rimedio di T675 per T676b): è nello stile del mondo, ma è ancora una casa che il
  giocatore deve imparare a riconoscere come segnaposto, e dove il mondo non l'ha scolpita resta il seme; l'autore vuole che si veda che non è
  pronto. La copia gratuita di un'altra taglia (`free`) resta, ed è il modo in cui un fantasma dura meno.
- **Una forma diversa per universo**: l'autore la lasciava aperta; una forma sola si impara una volta, come la stella, e non va scolpita.

## Conseguenze

- Nessun universo mostra più la Casa a graticcio o la Casetta del seme per un edificio da fare; aurora le mostra ancora come sue case comuni.
- Una cosa di classe `building` che aspetta il suo modello (la pompa di orichalcum di T675) è un fantasma della sua scatola, non una casa.
- `tests/fantasma.test.ts` afferma l'id e il programma, la risoluzione per classe, il fantasma di un lotto con le sue misure, che blocca e non si
  apre, il modello vero che lo sostituisce, e lo specchio di una partita di molti; `tests/lots.test.ts` aspetta il fantasma dove aspettava il
  generico.
