# ADR-0389 — I mobili che mancano alla libreria: un genere del direttore, e le stanze che li prendono appena ci sono

Data: 2026-12-17 · Stato: accettato (task T711 del backlog) · Completa: ADR-0342 (la libreria e il compositore), ADR-0350 (l'arricchimento
della libreria), ADR-0354 (il giro della libreria), ADR-0362 (le stanze dei complessi arredate tutte), ADR-0364 (il genere `rides`)

## Contesto

Da T682 (ADR-0362) ogni stanza di un complesso si arreda per la sua funzione, ma solo con ciò che la libreria ha: in `neapolis` le cucine
avevano il forno e la credenza, i soggiorni la panchina della strada e i vasi, **mai un tavolo né una sedia**. E nessun comando aggiungeva mobili
a Genesi fatta: `--rigenera modelli` riscolpisce solo i tipi che ci sono, `--porta` vale prima della Genesi, e la Fucina forgia un mobile solo
quando una richiesta capita di nominarlo. Misura offline delle sei copie della run 4 (`lab/scripts/mobili-mancanti.ts`): il tavolo manca in
cinque librerie su sei (solo `astra` ha il «Tavolo pieghevole di famiglia»), la sedia in tutte e sei, l'armadio in `aurora` e `thalassa`, il
fornello in `sidera` e `thalassa`. Le regole dello Scenografo dei complessi, scritte quando la libreria non aveva un tavolo, non lo
nominerebbero nemmeno dopo: la prima regola che corrisponde decide (`ruleFor`).

## Decisione

1. **Le cose di ogni funzione** (`src/kernel/furniture.ts`, puro): `FURNITURE_KINDS`, nell'ordine in cui si chiedono, il tavolo, la sedia,
   il letto, l'armadio, il fornello, la credenza, il bancone e lo scaffale, ognuna con le parole dei nomi (quelle delle regole del kernel per
   funzione, ora condivise con `complexinterior.ts`), le funzioni a cui serve e la richiesta alla Fucina in italiano, che comincia col nome
   della cosa e chiede quella del tempo e degli artigiani del mondo. Un mondo vuole quelle della casa (le prime sei); un mondo di complessi anche
   il bancone e lo scaffale di botteghe e osterie (`wantedFurniture`). Mai un divano: un tempo antico non ne ha, e il suo nome non lo direbbe.
   La libreria ha una cosa quando un mobile che offre (`Forms.furniture`, mai una parte `part-*`) ha quelle parole nel nome o nell'id
   (`furnitureLacking`).
2. **Un genere del direttore della libreria**, `furniture` (`LIBRARY_GENRES`, dopo `rides` e prima delle cose del catalogo; compito
   `forge.concept`): finché la libreria ha meno cose di quante il mondo ne vuole (alla manopola `entities`), una mancanza per ognuna che
   manca, la più necessaria prima (`furniture:<chiave>`). La scrive `Kernel.growFurniture`: la Fucina forgia il mobile dalla richiesta, come un
   oggetto che si sposta, con ciò che il kernel decide (`ForgePiece`, `FURNITURE_PIECE`: la classe `furniture`, il ruolo `furniture`, il peso 1,
   mai un veicolo, nessuna regola `spawn`: non è una cosa dei luoghi, lo mettono le regole delle stanze); poi lo Scultore (il Mobiliere) il suo
   modello subito, o la libreria se ne ha uno che costa niente. Vera solo se un mobile è entrato nella libreria. Dentro `ai.maxForges` per
   sessione, solo con la Fucina e lo Scultore presenti e lo Scultore libero.
3. **Il generatore** lo chiede da solo: `npm run genera -- <universo> --rigenera libreria --generi furniture --giro mobili` (il meccanismo di
   T678); il genere è anche nella generazione intera e nel gioco, come gli altri.
4. **Le stanze li prendono appena ci sono**: le regole del kernel per funzione separano il tavolo dalla sedia e danno la sedia alla cucina e alla
   sala da pranzo; il numero di una regola è almeno quante cose diverse la libreria ha per quella funzione (una di ogni cosa prima, ADR-0362).
   E **le regole dello Scenografo di un complesso si completano** (`completeUseRules`, in `Forms.interiorBase`): una regola di una funzione
   che non nomina una cosa che `ESSENTIAL_FURNITURE` le chiede (il tavolo e la sedia della cucina, del soggiorno e della sala da pranzo; mai
   altro: una camera che lo Scenografo arreda con la sola credenza resta così) prende il primo mobile della libreria di quella cosa, dopo
   i suoi, entro `INTERIOR_LIMITS`, e il suo numero cresce di uno per ognuno. E una di quelle funzioni che lo Scenografo non nomina, le cui
   stanze una sua regola senza funzione prenderebbe per prima (nel lotto del centro di `neapolis` la cucina col letto e l'armadio di «ogni
   stanza»), ha la regola del kernel per lei davanti a quella, quando la regola del kernel ha un tavolo o una sedia. Senza un tal mobile le
   regole restano quelle (la stessa forma, la stessa chiave): lo Scenografo non si richiama.
5. Kernel 0.14.11 (0.14.10 l'ha preso ADR-0388, T756; l'arredo dei complessi cambia dove la libreria ha un tavolo o una sedia; il contratto no).

## Conseguenze

- Le sei copie della run 4 chiedono 13 mobili: `neapolis` tavolo e sedia, `aurora` tavolo, sedia e armadio, `orichalcum` tavolo e sedia, `astra`
  la sedia, `sidera` tavolo, sedia e fornello, `thalassa` tavolo, sedia, armadio e fornello (in due giri: tre forge per processo). Ogni mobile
  costa una cosa della Fucina e un modello del Mobiliere; il generatore ha le sei voci in `config.json`, non ancora eseguite.
- Un mobile forgiato con un nome che non dice la sua cosa (un divano chiamato in un altro modo) entra nella libreria ma non toglie la
  mancanza; il generatore non lo richiede nello stesso giro (`--giro`, i passi fatti restano fatti).
- Le case dello Scenografo fuori dai complessi (regole per tipo di stanza, senza funzione) non si completano: il loro catalogo ha i mobili nuovi
  alla prossima richiesta dello Scenografo.
- Resta fuori: un mobile per una funzione che le regole non dicono (il bagno), i mobili dei mondi del vuoto come stanze di una stazione.
