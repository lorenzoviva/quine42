# ADR-0458 — Ciò che si legge nel gioco è un testo suo: aspetto, storia, descrizione e ciò che si vede

Data: 2026-12-27 · Stato: accettato · Riferimenti: ADR-0025 (i due tavoli), ADR-0109 (ciò che esce è un elenco), ADR-0349 («Esamina» senza il Concilio),
ADR-0360 (la rinomina degli oggetti, il modello del giro), ADR-0415 (il confine), ADR-0417 (il Contratto), ADR-0449 (`Npc.doing`, che qui si precisa per
i molti), ADR-0450 (gli arredi all'aperto), note dell'autore sulla run 5 (26/12/2026), T838

## Contesto

L'autore, dopo la run 5: le descrizioni sono «troppo meta», e vuole separati «apparenza, storia, descrizione e descrizione in game», anche per i luoghi.
La causa: `hoverAt` ed «Esamina» mostravano i testi scritti per **generare**. Di una persona l'aspetto («Figura in stile chibi, testa grande, donna
anziana minuta…»), di una cosa la descrizione del modulo («Si apre la portiera, si gira la chiave, si mette la prima…»), di un luogo la riga del
Cartografo. «Esamina» di un individuo raccontava la storia del suo **tipo**: del professor Restelli, quella di Gino Bertolazzi. In molti l'etichetta di
una persona diceva «undefined» dove c'era l'aspetto, perché l'aspetto (giustamente) non usciva dal server.

## Decisione

1. **Quattro testi, ognuno col suo lettore** (`WORLD_TEXTS` e `TEXT_SUBJECTS` in `contract.ts`, la tabella in `contratto.md`):
   - l'**aspetto** (`look`): lo Scultore e l'Artista, mai a schermo;
   - la **storia** (`story`, `lore`): chi parla, e «Esamina», che la fa scoprire;
   - la **descrizione** (`description`): il Concilio;
   - **ciò che si vede** (`glance`): l'etichetta, la borsa, la riga sotto il nome di un luogo. Una o due frasi, ciò che coglierebbe un passante, vero a
     ogni ora: niente passato, gesti, folla, istruzioni, né le parole di chi lo disegna (stile, figura, modello, voxel).
2. **Lo scrive chi scrive il resto, nella stessa risposta**: la Fucina, l'Ingegnere in un pacchetto, il Narratore per individui e oggetti, il Cartografo per
   regioni e ambienti. Nessuna chiamata in più. Gli arredi all'aperto lo avevano già: la loro `description` è scritta per chi passa (ADR-0450).
3. **Il controllo è una funzione** (`glanceFault`, `src/kernel/glance.ts`): al più 240 caratteri e due frasi, la quarta parete, e il gergo della scultura
   (`craftBreak`, `fourthwall.ts`, per lingua). Ciò che non regge torna una volta a chi l'ha scritto col motivo; la seconda la regola locale lo rammenda
   (`mendGlance`). In una risposta che ne porta molti (un pacchetto di oggetti, i nuclei di una terra, regioni e ambienti della Genesi, un pacchetto di moduli) torna solo insieme a ciò che
   non regge per altro: una famiglia intera non si riscrive, e non si ripaga, per una parola.
4. **I mondi già nati si aprono e si leggono**: senza il campo, la regola locale (`trimGlance`) prende dalla descrizione la prima frase, senza le parti che
   parlano di come è disegnato. Di un individuo prende il suo `look`, che è la riga del Narratore su di lui e non il testo per lo Scultore (quello è
   `appearance.look`, del suo tipo, e non si mostra mai).
5. **Un giro li chiede una volta**: `npm run genera -- <universo> --rigenera testi` (`library.glance`, `src/kernel/glanceround.ts`), a lotti di venti, su
   un modello leggero (Haiku 5.5). Ciò che è ancora del seme segue il seme, le regioni del master restano sue.
6. **Un luogo dice ciò che dicono la sua regione o il suo ambiente** (`Kernel.placeGlance`): si ricava dalla riga del piano, non ci si scrive, così un giro
   vale anche per i luoghi già posati.
7. **A un client esce solo questo** (regola 8f): di cose, oggetti e regioni `glance` al posto della descrizione (calcolato dal server dove manca), di una
   persona nome, mestiere, ciò che si vede e la frase già fatta di `Npc.doing` (`PersonShown`): mai l'aspetto, la storia né la via su cui è.

**Versione**: kernel 0.14.79 (un campo facoltativo in più, nessuna migrazione).

**Confine**: Concilio (un campo in più nelle risposte che ci sono) e kernel per K2 (la quarta parete su ciò che si mostra) e K4 (la derivazione per chi non
ce l'ha). Le parole vietate stanno nel kernel accanto a quelle della quarta parete: sono del tavolo del Concilio, non di un mondo.

## Alternative scartate

- **Ripulire i testi di prima e basta**: la regola locale regge (sotto), ma di una bicicletta dice ancora ciò che dice chi la progetta, e di una regione cose
  che non si vedono («dove il giovedì sera si riunisce il comitato»). Resta il pavimento.
- **Riscrivere la descrizione**: al Concilio serve sapere che cosa è una cosa e come si usa; è un altro lettore.
- **Scrivere `glance` nel piano di ogni luogo**: i luoghi già nati non lo avrebbero mai, e due copie dello stesso testo divergono.
- **Bocciare un modulo che si legge male**: un testo lungo non rompe niente; il gioco non si ferma per una frase.

## Conseguenze

- Misura (`lab/banco/testi/README.md`): neapolis, 205 testi, 11 chiamate, 0,014 $ al listino, nessuno rimandato con l'istruzione definitiva. Nella
  risposta di ogni compito sono circa 40 token per persona o cosa (`CALL_TOKENS`).
- Un testo scritto a mano nella corona passa dallo stesso controllo **in lettura**: ciò che non regge si rammenda a schermo e resta com'è nel file.
- Il mestiere e i legami di un individuo restano sull'etichetta di chi gioca da solo, come prima; in molti esce il mestiere, che `publicFiles` dà già.
- Le regioni che nascono da un impianto, da un ipogeo o da una promessa non hanno ancora il campo: per loro parla la regola locale, finché un giro non le scrive.
- Lua lo legge in `items.def` e `world.region_at` (`glance`): è il testo da mostrare in un pannello.
