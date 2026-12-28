# ADR-0463 — Ogni mondo dice qual è la sua moneta: un campo dell'universo, scritto con gli oggetti, e un pagamento solo per tutti i venditori

Data: 2026-12-28 · Stato: accettato (task T855) · Riferimenti: ADR-0457 (le mancanze dei tre mondi veri), ADR-0415 (prima nel seme, poi nel kernel), ADR-0417 (il
Contratto), ADR-0251 (ogni oggetto ha un uso), ADR-0437 (il contesto dell'Ingegnere), ADR-0458 (ciò che si legge nel gioco), ADR-0460 (gli elenchi di ogni universo)

## Contesto

Cinque mancanze dei mondi di T743 chiedevano la stessa cosa: con che cosa ci si paga. Il frigorifero dei gelati e il distributore di `neapolis`, il carretto delle
caldarroste di `orichalcum` e la fornaia di `aurora` provano più nomi (`items.find("Lire") or items.find("Monete")…`), e di solito non trovano niente: i tre mondi hanno un
borsellino, un sacchetto, un gettone, e nessuna moneta. Ogni venditore riscriveva poi il conto, il resto e il caso della borsa piena, ognuno coi suoi errori.

## Decisione

1. **Un campo, `currency`**, in un modulo di dati: il nome dell'unità dopo un numero (`unit`, «lire») e di una sola (`one`, «lira»), gli oggetti che sono moneta e quante unità
   vale ognuno (`coins`: `item`, `value`), oppure `barter: true` e nient'altro. Il modulo dell'universo è `world.currency`; il seme la dice accanto ai suoi oggetti
   (`items.base`: monete di rame), e così se ne va con loro alla Genesi e non arriva mai in un mondo nato prima, dove nominerebbe una moneta che non c'è.
2. **I valori sono interi, e multipli del più piccolo.** È ciò che fa tornare sempre il resto: si danno prima le monete grandi, e a ciò che manca basta la più piccola che avanza.
   Un prezzo che le monete non fanno si rifiuta, non si arrotonda.
3. **Lua**: `items.currency()` la legge; `items.pay(user, price, item, n)` prende il prezzo, dà il resto e, se è detto, la cosa comprata: tutto o niente. Torna `true`, o `false` e
   il perché, uno di sette (`poor`, `full`, `price`, `thing`, `who`, `barter`, `none`).
4. **Il conto lo fa il kernel** (K2, un'invariante): su una copia della borsa, che prende il posto di quella vera solo se ci sta tutto. Una moneta non si compra, e ciò che esce da
   una borsa vale il prezzo: nessuna moneta nasce da un pagamento. Dove va il prezzo il kernel non lo dice: chi vende non ha una cassa.
5. **La scrive il Narratore, nella risposta degli oggetti della Genesi** (`content.items`), ogni moneta col suo valore accanto a ciò che è. Quella che non regge non fa rifare trenta
   oggetti: si chiede da sola, col motivo, col compito leggero dei mondi già nati. I pacchetti dopo non la chiedono.
6. **Un mondo già nato** la chiede una volta: `npm run genera -- <universo> --rigenera moneta` (`library.currency`, `Kernel.writeCurrency`), una chiamata; le monete che mancano si
   aggiungono in un pacchetto loro (`items.money`). Alla seconda risposta sbagliata resta senza, e una mancanza lo dice.
7. **Ciò che il Concilio dice moneta** è un oggetto che esiste, della categoria `misc` o `material`, che non serve ad altro (`mayBeMoney`): non si mangia, non si indossa, non contiene,
   non ha un'azione sua. A mano il master può dire qualunque oggetto che non contiene: un mondo che paga in sale.
8. **Chi la sa**: chi parla per il mondo (Narratore, Attore, Arbitro) nel lessico, tre righe; l'Ingegnere in una riga del contesto del suo mondo, con gli id; il viandante nella borsa
   («Ci si paga: vale 100 lire»). Al client arrivano solo unità, oggetti e valori.

## Misure

Con modelli veri dalla coda, sui tre mondi di T743 letti e mai scritti (`lab/banco/moneta/README.md`):

- La prima forma della richiesta (le monete per nome fra gli oggetti, quelle nuove in un elenco a parte) è fallita su tutti e tre con Haiku: pagnotte e formaggi col loro prezzo, monete
  senza valore. Con valore e cosa nella stessa voce due mondi reggono alla prima, in 7-8 secondi; a `neapolis` Haiku ha dato due volte 200 e 500 senza il 100, e
  da allora il motivo dice quale pezzo manca; Sonnet regge alla prima.
- Il comando intero (`--rigenera moneta`) su tre copie, col modello predefinito (Opus 5.5): una chiamata a mondo, tutte valide alla prima; a `neapolis` lire da 50 a 10 000, a
  `orichalcum` soldi (1, 5, 20, 100), ad `aurora` denari (1, 12, 240). Con Haiku regge, ma ad `aurora` ha contato come moneta una tacca di legno dei debiti.
- Un distributore di gomme forgiato a `neapolis` (Sonnet) chiama `items.pay` e risponde a `poor` e a `full`; nessuna moneta cercata per nome.
- Sei battute di chi vende: tutti i prezzi nella moneta del mondo.

## Scartate

- **`world/currency.json`**: non avrebbe una riga nel Contratto dei manifest né il validatore dei moduli, e il seme arriverebbe nei mondi di prima.
- **Il pagamento come funzione pura di `lib`**: Lua non sa se il resto ci sta prima di darlo, e un modulo che si ferma a metà lascerebbe il pagamento a metà.
- **Le borse come monete** (il borsellino vale ciò che contiene): provate, tolte. Sono contenitori: con una se ne andrebbe ciò che ci si è messo dentro. Le monete che
  ci stanno dentro si spendono.
- **Arrotondare un prezzo**: chi vende direbbe un prezzo e ne prenderebbe un altro.

## Conseguenze

- **Versione**: `Z` (0.14.85). Un universo che non dice la moneta è come prima, e `items.pay` risponde `none`.
- **Costi**: il riferimento dell'Ingegnere cresce di 1 317 caratteri; il conto è rifatto con dentro T839 (+5 098): 75 261 col ruolo, e in `CALL_TOKENS` `forge.code` 37 300 token, `forge.fix` 37 500, `prefix` 30 300. `library.currency`: 17 700 token
  di richiesta, quasi tutti di testa in cache, e 750 di risposta. Circa 350 token in più nella sola `content.items` della Genesi.
- **Il codice già scritto** dei tre mondi cerca ancora per nome: lo sistema chi lo rigenera, o l'Ingegnere quando lo ripara.
- **Sicurezza**: V-085, chiusa alla nascita (`tests/sicurezza/moneta.test.ts`).
- **Non provato**: una Genesi vera coi campi nuovi.
