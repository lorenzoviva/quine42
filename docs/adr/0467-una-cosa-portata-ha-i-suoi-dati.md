# ADR-0467 — Una cosa portata ha i suoi dati, e un contenitore chiuso resta chiuso

Data: 2026-12-28 · Stato: accettato (task T856) · Riferimenti: ADR-0457 (le mancanze dei tre mondi veri), ADR-0465 (i richiami a tempo), ADR-0168 (le cose del mondo portate),
ADR-0415 (prima nel seme, poi nel kernel), ADR-0417 (il Contratto), ADR-0421 (gli eventi), ADR-0138 (il magazzino di un modulo), ADR-0071 (i doni); autore, 28/12

## Contesto

Un posto della borsa era `{item, count}`: due lanterne erano una lanterna col conto a due. L'olio della lanterna da minatore di `orichalcum` stava in un componente del viandante,
gli scatti della scheda telefonica di `neapolis` nel magazzino del modulo: chi dona la lanterna la dona piena e resta con la luce. Sei voci delle mancanze lo chiedevano.

Altre sette parlano dei contenitori. `inventory.add`, `remove` e `count` rispondevano 0 su una cassa. L'armadietto col lucchetto di `neapolis` e il baule con le cinghie di `orichalcum`
si aprivano lo stesso con «Apri» del kernel, perché il loro codice non aveva modo di dirglielo.

## Decisione

1. **Una cosa ha i suoi dati** (K5): `inventory.set_data(id, slot, data, {bar=, word=})` scrive ciò che una cosa sola sa di sé, `inventory.data(id, slot)` lo legge, senza `slot` di una
   cosa a terra. Una tabella di dati semplici, al più 256 caratteri, solo per ciò che non si impila. `on_use` e `on_action` ricevono il posto (`slot`).
2. **Li scrive solo il modulo di quella cosa** (o uno del suo stesso pacchetto, ADR-0447); chiunque li legge, in una copia.
3. **Stanno sotto una chiave che Lua non vede** (`KEPT`, un simbolo, `src/kernel/itemdata.ts`). Un posto è una tabella in cui Lua scrive, e la borsa di un abitante si rifà intera con `ecs.set`: un
   campo `data` scritto lì non è il dato, e il salvataggio non lo prende. Lo stesso simbolo fa sì che niente esca per sbaglio: JSON non lo scrive, quindi un file o un client lo hanno solo da
   chi lo mette per nome (`savedInventory`, `shownInventory`).
4. **Vanno con la cosa** in ogni passaggio: a terra, su un mobile, in mano, in uno zaino, in un contenitore, al gancio di un pannello, in dono, da un abitante, in un relitto, da un baule che
   si rompe, in una borsa rifatta da un pagamento, alla morte. Una funzione sola la consegna (`Kernel.receive`), e una cosa coi suoi dati va intera in un posto suo: non si impila, non si divide.
5. **`item:moved`**, a chi può scriverli: da che cosa a che cosa è passata, e il posto. Una lanterna accesa porta la sua luce da chi dona a chi riceve. Una sola parola per ogni passaggio, e
   nessun evento per ciò che non ha dati.
6. **La borsa mostra ciò che il modulo dice**, da un elenco chiuso: `bar`, da 0 a 1, e `word`, 24 caratteri senza segni nascosti, scritti come testo. È tutto ciò che va a un client (8f). Nessun
   compito del Concilio legge né i dati né la parola; chi li passa a `council.ask` passa per la guardia di ogni testo libero (ADR-0426).
7. **I contenitori da Lua**: `inventory.add`, `remove`, `count` valgono anche per una cassa, entro la sua capienza; `inventory.list(id)` dice posto per posto che cosa c'è, in chi porta e in una
   cassa; `inventory.move(from, slot, to, n)` passa la cosa vera. Leggere una cassa mai aperta la riempie come la prima apertura. Ciò che è in uno zaino ha `bag` e non `slot`: al primo giro l'Ingegnere
   aveva preso il posto nello zaino per quello della borsa, e avrebbe scritto sulla cosa sbagliata.
8. **`world.lock(id, shut)`** e `world.locked(id)`: il segno che un contenitore è chiuso. Lo dà il modulo della cosa e lo rispetta il kernel: niente «Apri» nel menu, `world.open` non lo apre, un
   messaggio del client non prende né mette e la risposta non dice che cosa c'è dentro. Chi lo aveva aperto davanti vede la finestra chiudersi. Dura alla riapertura, col luogo che va e viene e con la cosa
   portata altrove; uno mai aperto resta da riempire. Il suo sportello (l'azione `open` del modello) si chiude con lui e dal menu non si apre.
9. **Ciò che serve a un'azione si riconosce anche dal nome**: `requires` è una parola scritta dal Narratore («cacciavite»), e il menu la cercava solo fra gli id e i tag. Con un lucchetto che tiene davvero, chi
   ha il cacciavite deve poterlo usare: ora si trova come lo trova `items.find` nel codice del modulo.
10. **Il codice di chi li aspettava**, con `--rigenera codice` (ADR-0465) su copie: lanterna, scheda, armadietto, baule.

## Misure

Dalla coda dell'abbonamento, Opus 5.5: cinque chiamate, tutte valide alla prima, 20-31 secondi l'una (`lab/banco/cose-con-dati/README.md`). La lanterna è stata chiesta due volte: al primo giro spegneva la luce a chi
la riceveva e scriveva l'olio solo a lanterna finita; con l'esempio del riferimento più chiaro porta la luce da uno all'altro e scrive ogni minuto. Rigiocate nel kernel: dopo 150 secondi accesa la lanterna donata ha
il 28% dell'olio, prima era piena; la scheda donata ha i suoi 33 scatti; armadietto e baule non si aprono dal menu.

## Scartate

- **Un campo `data` nel posto, protetto alla scrittura**: i modi di scrivere un posto da Lua sono cinque (un campo, un posto, la lista, `ecs.set`, `ecs.spawn`), e il prossimo che si aggiunge sarebbe un buco.
- **Un nome per ogni cosa e i dati in un registro**: due copie da tenere d'accordo, e una cosa persa lascerebbe la sua riga per sempre.
- **Dire che cosa mostrare nel manifest** (`bar = "oil"`): il manifest di un modulo non cambia con `--rigenera codice`, e il kernel dovrebbe sapere che cos'è un massimo.
- **`inventory.equipped` che dà anche il posto**: `inventory.remove(user, inventory.equipped(user))` di un modulo di prima ne avrebbe tolti tanti quanti il numero del posto. La mano sta in `inventory.list` (`held`).
- **Il lucchetto come componente**: chiunque lo scriverebbe, e nei mondi veri ci sono già moduli con un componente che si chiama così.
- **Un evento per ogni cosa messa in un contenitore**: nessuno dei tre mondi ne ha bisogno oltre alle cose con dati.

## Conseguenze

- **Versione**: `Z` (0.14.89). Un salvataggio di prima si apre com'era, e una borsa senza dati si scrive uguale. Un kernel di prima ignora `data`, `show` e `locked`.
- **Costi**: il ruolo e il riferimento dell'Ingegnere passano da 77 885 a 81 702 caratteri (+3 817): in `CALL_TOKENS` `forge.code` 39 150 token, `forge.fix` 39 350, `prefix` 32 150.
- **Sicurezza**: V-089, chiusa alla nascita (`tests/sicurezza/cose-con-dati.test.ts`).
- **Confine**: K5 (i dati di una cosa, il segno di un contenitore), K1 (ciò che passa di mano in molti). La lanterna e il lucchetto sono dei moduli.
- **Da sapere**: ciò che un modulo può già fare con la borsa resta: può togliere una lanterna, e copiare un posto intero in un altro coi suoi dati.
- **Non provato**: una partita lunga coi quattro moduli; la madia e il banco del mercato di `aurora`, che le stesse funzioni servono e che `T840` richiede.
