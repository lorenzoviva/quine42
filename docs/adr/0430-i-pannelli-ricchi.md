# ADR-0430 — I pannelli ricchi: `list`, `input`, `grid`, `label`, più pannelli per modulo, `ui.open` da una cosa o da un evento, il server che controlla che cosa è aperto

Data: 2026-12-24 · Stato: accettato · Applica: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) (K5 primitiva: quattro elementi soli, `ui.open` rifiutata), [ADR-0417](0417-il-contratto-vivente.md) (ogni faccia nel registro) · Estende: [ADR-0028](0028-meccaniche-con-interfacce.md) (il pannello di una meccanica), [ADR-0139](0139-i-pannelli-e-i-tasti-di-ogni-viandante.md) (i campi di ogni viandante sul filo) · Tocca: [ADR-0421](0421-gli-eventi-in-ascolto-e-la-tabella-piana.md) (`world.open` in un evento non arrivava a nessuno), [ADR-0422](0422-i-registri-del-mondo-letti-da-lua.md) (le parole di un viandante e la cronaca), [ADR-0199](0199-ogni-finestra-ha-una-croce.md) (il tocco) · Riferimenti: lo studio [`docs/design/confine-kernel-universo.md`](../design/confine-kernel-universo.md) § 5.4, i dettagli [`docs/architettura/contratto.md`](../architettura/contratto.md#i-pannelli), la voce V-072 del [registro](../sicurezza/registro.md) (T782)

## Contesto

È la primitiva `U` di T183. Un pannello aveva quattro elementi (`slot`, `bar`, `text`, `button`), uno solo per modulo, e viveva in una scheda dell'inventario:
niente scacchiera, niente elenco di merci, niente riga da scrivere, e una cosa del mondo non ne apriva uno (`ui.open` era rifiutata dal
validatore). In molti il server eseguiva `on_ui` di **qualunque** pannello con **qualunque** azione: né che fosse aperto, né che il bottone esistesse. E
i campi di tutti i pannelli di tutti i moduli viaggiavano a ogni viandante, anche a finestra chiusa.

Da T773 restava un buco vicino: `world.open` dentro un evento, in molti, non arrivava a nessun client.

## Decisione

1. **Quattro elementi**, un elenco chiuso nel registro (`PANEL_ELEMENTS`): `label` (un testo fermo), `list` (fino a 32 righe da un campo, scelte se ha un `id`),
   `input` (una riga di al più 80 caratteri), `grid` (fino a 32 × 24 caselle, un carattere ciascuna). La griglia ha due campi in più, `ink` e
   `paper`: una cifra esadecimale a casella, il colore del carattere e quello dello sfondo in una tavolozza di 16 (senza, quella dei vecchi terminali); dove
   non dicono niente il carattere è bianco o nero, quello che si legge. Con `keys` le quattro direzioni e due tasti vanno al modulo. È uno schermo a
   caratteri: basta a un terminale, a una scacchiera, a un gioco nel gioco. Solo testo e dati (regola 11).

2. **`ui` è un pannello o una lista** (al più 4, 24 elementi ciascuno), di un sistema, di una cosa, di un oggetto: un terminale è un modulo solo (regola 5). Quello
   di un sistema è una scheda dell'inventario, se non dice `"tab": false`; quello di una cosa si apre da lei e ha la finestra per sé.

3. **`ui.open(user, panel, {entity=})`** apre solo **al viandante di cui il codice in corso è cosa** (`doingOf`): chi agisce, o chi ha causato l'evento che si
   ascolta. Mai nel turno di un sistema, mai a un altro. Risponde `true`, o `false` e il perché (`user`, `panel`, `entity`, `often`). `ui.close(user)` chiude un pannello
   del modulo o aperto da lui.

4. **Uno alla volta per viandante, della sola sessione.** Con `entity` si chiude quando la cosa non c'è più o è oltre 6 caselle, tranne ciò su cui si sta o da
   cui si è portati (un pannello di bordo). Niente si salva: ciò che dura è del modulo (il magazzino, sotto `world.origin`).

5. **Una porta sola per ciò che si fa** (`Kernel.usePanel`), per la pagina, per il filo e per il banco: il pannello dev'essere quello aperto a quel viandante
   e la sua cosa a portata, l'elemento dev'esserci e del tipo giusto, la riga o la casella dev'esserci adesso. Poi `M.on_ui(user, action, value, ctx)`:
   gli indici da 1, come in Lua; `ctx` dice il pannello, la cosa, la riga e la colonna, il testo della riga scelta.

6. **Al client va solo il pannello aperto**: `update.panel` porta quale, quale apertura e i campi che i suoi elementi nominano, tutti quando si apre, poi
   quelli cambiati, `null` quando si chiude; al più 4 096 caratteri. `MyState.fields` non c'è più. Il messaggio `panel` prende `open`, `close`, `select`,
   `text`, `cell`, `key`. Ciò che il mondo apre fuori da un'azione (un pannello, un contenitore: `update.opened`) arriva **al solo viandante che l'ha causato**.

7. **I ritmi**: 10 usi al secondo e 4 righe scritte, per viandante, all'arrivo del messaggio; chiudere non conta. Fuori da un'azione (un evento, una riga lasciata sul
   tappeto) al più 6 finestre al minuto a un viandante, contenitori compresi: se no un modulo che sente chiudersi la sua non lo lascerebbe più andare.

8. **`panel:opened` e `panel:closed`** sono eventi del solo modulo di cui è il pannello: con questi una scacchiera sa chi si alza. Che cosa un viandante guarda non lo sa
   nessun altro modulo.

9. **Il testo è testo.** Sulla pagina tutto passa da `textContent`, un colore è un colore o non è (`readElement`). Ciò che si scrive in un `input` arriva al
   modulo com'è, su una riga, senza caratteri invisibili, e **a nessun modello**: `council.ask` lo tratta già come testo di un viandante (ADR-0426), e la cronaca di un individuo,
   che il Narratore rilegge, rifiuta una riga che dica ciò che un viandante ha scritto in un pannello.

10. **Il Concilio li scrive**: gli elementi nuovi sono nello schema di `mechanic.design`, e `forge.code` può dare i `panels` di una cosa accanto al suo codice, come
    dà gli `events`. Ciò che scrive è tenuto al Contratto (`panelErrors`, e un modulo con qualcosa da premere ha `on_ui`); ciò che un universo ha già si legge soltanto
    (`panelsOf`), senza rifiutarlo. Sul banco dei casi ci sono i passi `select`, `write`, `cell`, `key`.

11. **La pagina** (`src/ui/modulepanel.ts`) costruisce un pannello una volta e poi cambia solo ciò che cambia: una riga a metà non si perde. Una griglia che sente i tasti li
    prende prima del gioco (frecce e WASD, Invio, Spazio e F, Canc e X), tenuti si ripetono al ritmo del Contratto; col dito ha i suoi pulsanti accanto.

## Conseguenze

- **Versione**: `Z` (0.14.48). Due funzioni, due eventi, quattro elementi, quattordici tetti; il terzo e il quarto argomento di `on_ui` sono nuovi, e chi ne legge due va come
  prima. Il protocollo cambia (client e server sono della stessa build).
- **Che cosa cambia per un universo di prima**: niente da migrare. In molti, un bottone si preme solo a scheda aperta e se esiste; in un evento o nel turno di un sistema
  `world.open` non apre più a chi capita.
- **Il costo** (24/12/2026, su una macchina carica): ciò che un pannello mostra 3-6 µs ad aggiornamento, solo per chi ne ha uno aperto; otto client coi terminali aperti e fermi
  costano quanto otto senza. Una riga nel terminale di prova 2,7 ms, una casella della scacchiera 2,2, un tasto del labirinto 0,5: è il Lua del modulo.
- **L'Ingegnere** riceve 1 400 token in più fra ruolo e riferimento, nella parte che la cache serve, e i 560 dello schema dei pannelli a ogni `forge.code`.
- **Sicurezza**: V-072, chiusa.
- **Che cosa resta**: nessun modulo del seme ne apre ancora uno (li provano `tests/contratto/prova.pannelli` e i due moduli di prova,
  `tests/espressivita/moduli/obj.terminal` e `obj.chessboard`); se l'Ingegnere li scriva bene coi modelli veri non è provato. Un nome che un viandante scrive e un modulo dà a una
  cosa (`identity.name`) entra nei prompt come ogni nome, e una riga tenuta in un magazzino e messa in cronaca un'altra sessione non si riconosce.

## Alternative scartate

- **Una finestra generica con un disegno del modulo** (una tela, un HTML): non è testo né dati (regola 11), e metterebbe sulla pagina ciò che un modulo scrive.
- **Un componente condiviso sullo schermo** (la griglia letta dall'entità): più comodo per una scacchiera, ma ogni viandante vedrebbe tutto ciò che un'entità tiene; così la
  regola 8f resta quella di prima, i campi del corpo di chi guarda.
- **Azioni `open` e `close` di `on_ui`**, come diceva lo studio: si confonderebbero con gli id dei bottoni, e un modulo che non le vuole le riceverebbe. Due eventi si chiedono.
- **Tenere aperto un pannello fra una sessione e l'altra**: una finestra è di chi sta guardando.
- **Chiudere la cronaca ai moduli con un `input`**: fermerebbe anche «ha firmato il libro degli ospiti», e la riga può passare a un altro modulo per un evento.
