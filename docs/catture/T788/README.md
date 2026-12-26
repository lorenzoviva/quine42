# T788 — il pacchetto di moduli e l'Ingegnere a turni (ADR-0447), 26/12/2026

Build di produzione, da soli e offline (`?skip&offline`), kernel 0.14.67, universo del seme. Il kernel dalla console (`window.quine`), il menu e i
pannelli col mouse e coi tasti.

**Un pacchetto chiesto al Referente, usato e ritirato** (coi modelli locali: `talkToAgent('liaison', 'una meccanica: la lotteria del borgo')`).
Il Referente risponde «La porto all'Ingegnere.», e in 3,5 secondi entra un commit solo, «meccanica: Lotteria (pacchetto di 3 moduli)»:
`mech.lotteria`, `obj.banco-della-lotteria`, `items.lotteria`. Il banco è posato nel Borgo, dove sta chi ha chiesto.

1. `1-tabellone-del-banco.jpg`: `E` davanti al banco apre il suo menu («Compra un biglietto», «Guarda il tabellone»); «Guarda il tabellone» apre
   il pannello della cosa, non una scheda dell'inventario. Il pulsante «Chiudi» lo chiude (`ui.close`).
2. `2-scheda-lotteria.jpg`: comprato un biglietto al banco (è nella borsa), la scheda «Lotteria» dell'inventario ne conta uno.
3. `3-biglietto-giocato.jpg`: «Gioca un biglietto»: il biglietto lascia la borsa, i giocati nel borgo salgono a uno, il viandante legge «Hai giocato un biglietto.».
4. `6-dopo-il-ritiro.jpg`: «ritira la Lotteria» al Referente: «La ritiro, con ciò che era venuto con lei.», un commit del kernel («il master ritira la
   meccanica «Lotteria»», tre moduli). La scheda non c'è più, il banco non è più nel mondo, nessun guasto. Nel registro a destra le righe del Referente e del kernel.

**Il pacchetto scritto da un modello vero** (da T782: nessuno aveva provato se l'Ingegnere scrive bene i pannelli di una cosa). La richiesta
`bacheca` del banco (`lab/banco/ingegnere/richieste.ts`): una bacheca degli avvisi in piazza, con l'elenco, l'avviso scelto per intero e una riga
per appenderne uno nuovo. Scritta in Node col codice del gioco (`npx vite-node lab/scripts/banco-ingegnere.ts -- --richieste bacheca …`), poi
caricata in questa pagina dai suoi file:

| Modello | Come | Entra | |
|---|---|---|---|
| Opus 5.6 (`max`) | a turni | alla prima stesura (la prima misura: il ciclo si chiudeva al tetto dopo un turno, prima della regola dei soldi di un turno) | un sistema senza scheda che posa la bacheca, e la bacheca col suo pannello (elenco, riga, due testi); tre casi su tre; 0,33 $ al listino, sull'abbonamento |
| Haiku 5.5 (`standard`) | a turni | al quarto turno | ma come scheda dell'inventario, con l'elenco e la riga: nessuna cosa nel mondo, quindi nessun pannello di una cosa; un caso su uno; 0,013 $ |
| Gemini 3.1 Flash-Lite (`standard`) | una chiamata | no, in due risposte | un elenco senza `field`, `on_event` senza `events`; 0,016 $ |

5. `4-bacheca-di-opus.jpg`: il sistema di Opus, sentita la parte del giorno, posa da sé la bacheca (`world.place`, a 10,5 · 11,5); `E` e «Leggi gli
   avvisi» aprono il suo pannello: «Nessun avviso appeso.».
6. `5-avviso-appeso.jpg`: una riga scritta e Invio: «Paghi una moneta di rame e appendi l'avviso.», le monete da cinque a quattro, l'elenco mostra
   «Giorno 1: Cercasi garzone per il forno, chie…» e l'avviso si legge intero. Nessun guasto. «ritira gli avvisi di piazza» la toglie con la sua bacheca.

Da sapere: il banco della lotteria ha anche «Apri» nel menu, perché la Fucina dà un contenitore a ciò che si chiama banco (`assembleManifest`,
come per ogni cosa forgiata); le cose di un pacchetto vestono il modello generico della loro classe finché lo Scultore non scrive il loro.
Gli unici errori in console sono di un'estensione di Chrome.

**Rifatta sull'albero unito** (kernel 0.14.67: dopo `git merge 3d` con T780, T829 e T821, e dopo la regola dei soldi di un turno; build di
produzione, da soli e offline). La lotteria chiesta al Referente: «La porto all'Ingegnere.», un commit («meccanica: Lotteria (pacchetto di 3
moduli)») in un secondo, il banco posato a 5,5 · 2,5. «Compra un biglietto» mette il biglietto nella borsa; «Guarda il tabellone» da accanto
al banco apre il pannello della cosa («I biglietti giocati finora nel borgo»), da sei caselle no: il pannello di una cosa si apre a chi le sta
vicino (ADR-0430). «Chiudi» col mouse lo chiude. Dalla scheda «Lotteria», «Gioca un biglietto»: biglietti 0, giocati nel borgo 1, «Hai
giocato un biglietto.». «ritira la Lotteria»: «La ritiro, con ciò che era venuto con lei.», un commit del kernel, niente più moduli, file,
banco, scheda né biglietti; nessun guasto. Le schermate sopra sono della prima volta: a schermo è uguale.
