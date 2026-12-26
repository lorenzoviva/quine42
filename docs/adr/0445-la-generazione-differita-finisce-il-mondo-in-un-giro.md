# ADR-0445 — La generazione differita finisce il mondo in un giro

Data: 2026-12-26 · Stato: accettato (task T818 del backlog; nasce dai «Difetti grandi» 1, 2, 5 e 6 di T743) · Riferimenti: ADR-0143 (la generazione
differita, che questa decisione cambia nei tetti e nell'ordine), ADR-0350 (l'arricchimento), ADR-0354 (il giro della libreria), ADR-0444 (chi manca nei
luoghi), ADR-0025 e ADR-0165 (la quarta parete)

## Contesto

Dopo il suo giro di `npm run genera` un universo nuovo era ancora a metà: la Fucina si fermava a tre cose (`ai.maxForges`), i modelli a quaranta
(`ai.maxModels`) coi vagoni in fondo alla fila, la libreria a ottanta passi, la gente che manca a dodici chiamate su tutti i giri. Sono i tetti di una
sessione di gioco, che difendono chi gioca; chi genera ha già il suo, in punti della settimana. Per la vasca e il divano ci sono volute tre riprese a
mano. Gli altri due difetti: le voci della libreria dicevano autore il modello delle regolazioni (`gemini-…`) anche quando aveva risposto la CLI, e la
quarta parete rimandava indietro «il programma di notizie» della radio. E un mondo giocato dall'esempio, senza una Genesi nella sua storia
(`aurora-012`: 1 291 commit, 70 persone, 1 090 luoghi), se ne vedeva chiedere una sopra sé stesso.

## Decisione

1. **I tetti di una sessione sono di chi gioca.** `Kernel.budgetCap` è il solo punto che li dice: quello dell'universo in partita, nessuno nella
   generazione differita. La ferma la fine di ciò che manca, o la spesa (`--tetto`, riletto prima di ogni passo). Cadono anche gli ottanta passi della
   libreria, i centosessanta del suo giro e le dodici chiamate per la gente. `--modelli`, `--brani` e `--libreria` scritti a mano valgono come prima.
2. **Finisce sempre.** Ogni mancanza si chiede una volta; una cosa del catalogo, un tipo d'abitante e un pacchetto di oggetti di nuovo
   (`libreria:things:world:2`) finché ciò che arriva fa mancare di meno; una terra che non ha avuto nessuno non si richiede nella corsa.
3. **Prima ciò che si vede dalla partenza.** Due turni (`stepsOf`): il primo fa interi i luoghi entro due dalla partenza (`START_SIGHT`, il cerchio): le
   loro terre nella libreria, i mezzi e i mobili, i luoghi, la gente, i modelli, gli interni; il secondo il resto. I modelli (`fromStart`): entro il
   cerchio le case (e ciò che si disegna come un edificio), i mezzi e i vagoni delle linee che ci passano, i mobili delle stanze, il resto; poi il luogo più vicino, nello stesso ordine; in
   fondo ciò che nessun luogo mostra. Dov'è ogni modello lo dice `Kernel.seenFromStart`. In partita l'ordine resta quello di prima.
4. **`author` è chi ha risposto.** Ogni via lo dice nel registro della chiamata (`CallRecord.by`, `answeredBy`): la coda il modello che la CLI
   dichiara nel suo `init` (o quello che le è stato chiesto), le altre il modello a cui la chiamata è andata, i modelli locali `offline`. Il Concilio lo
   passa a chi scrive (`onAnswered`): modelli, parti, brani, interni. Il registro dei consumi tiene il nome dell'abbonamento. Le voci già scritte restano.
5. **Una parola con due vite si legge con la sua frase** (`META_TWOFOLD`): «programma» rompe la quarta parete, tranne dove la frase è della radio, della
   festa, del teatro, di chi si fa eleggere o di ciò che si vuol fare; e la rompe comunque dove si esegue, regge il mondo o è scritto in codice.
   «Rendere» non è più `render`. Sono le due parole che, nelle oltre duemila risposte vere di T743, il filtro prendeva per errore in un testo del mondo.
6. **Un mondo vissuto non chiede la Genesi** (`livedIn`, `src/kernel/lived.ts`): se non c'è un commit «genesi:», una bibbia con un altro titolo, un
   individuo o un luogo con la carta del Concilio dicono che qualcuno ci ha già vissuto. Vale per il browser, per `npm run genera` e per la scelta delle
   carte. Non contano ciò che il kernel posa da sé e chi il master dichiara prima della Genesi. Dalla Direzione il master può sempre rifarla.

## Conseguenze

- Un giro costa ciò che manca: nei mondi di T743 fino a una dozzina di cose e qualche pacchetto in più della prova, sempre sotto `--tetto`.
- Chi gioca l'universo di esempio e ci vive non si vede più offrire la Genesi alla riapertura: la chiede dalla Direzione. Perché un individuo scritto
  dietro la schermata del titolo non tolga la Genesi a un universo appena nato, anche coi modelli locali il mondo aspetta la scelta (`main.ts`).
- Il filtro lascia passare un testo che dice «programma» in una frase di festa senza dire che si esegue: con un modello di decisioni lo guarda ancora
  `text.fourthwall`.
- L'ordine rigiocato su `neapolis` di T743 coi suoi 49 luoghi e senza i modelli del Concilio (nessuna chiamata): i vagoni del regionale e del tram, che
  erano in fondo alla fila, vengono subito dopo gli edifici e le Vespe; in fondo restano le forme degli oggetti nei contenitori.
- Prove: `tests/generazione-intera.test.ts`, `tests/fourthwall.test.ts`.
