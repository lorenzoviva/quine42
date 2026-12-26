# ADR-0442 — Dalla porta si scende in cantina: la via la apre il kernel

Data: 2026-12-26 · Stato: accettato (task T820) · Riferimenti: ADR-0091 (i sotterranei), ADR-0179 (le misure delle parti), ADR-0206 (la semina
dei controlli), ADR-0250 (regola 10), ADR-0368 (la cantina sotto tutta la casa), ADR-0374 (il pavimento abitabile), ADR-0415 (il confine)

## Contesto

Nei tre mondi generati da T743 coi modelli veri, 51 delle 91 volte che una struttura è tornata allo Scultore il motivo, o uno dei motivi, era
«cantina: dalla porta non si scende in cantina» (24 volte il solo). Una correzione costa in media un minuto e 0,3 $ al listino, e lo Scultore è più di
metà della spesa di un universo.

I programmi rigiocati senza chiamate (`lab/banco/cantine-porta/`) dicono un'altra cosa da quella che il motivo fa pensare:

- **in 44 casi su 51 il corpo scendeva**, ma la cantina era larga quanto la sua scala. Il contratto di `part-cellar` diceva «D must hold 44 × 14
  at least», e l'Architetto segna 9 celle × 3, cioè 45 × 15 voxel: tolti due voxel di muro per lato e i dieci della scala, giù non resta dove stare
  in piedi. I controlli guardavano la casa **prima** che il kernel vi scavasse la cantina sotto tutto il pavimento (`widenCellar`, ADR-0368),
  quindi rimandavano indietro case che nel mondo sarebbero state giuste;
- in quattro la scala sbuca in una stanza dove la porta non arriva (in due, sopra la cantina manca anche il pavimento); in tre è la porta di casa
  che non si apre.

## Decisione

1. **Una casa sola.** Ciò che il kernel fa della cantina (`houseCellar`, `src/kernel/cellar.ts`) viene dopo il programma e prima di chiunque la
   guardi: i controlli dello Scultore (`checkOnce`, e con loro le viste, le foto dell'Artista e le misure), il validatore (`modelErrors`), la
   misura del pavimento (`measureStructureFloor`) e il mondo (`runForm`) leggono gli stessi voxel.
2. **La via del programma prima di tutto.** Dove la cantina si raggiunge, una stanza è grande quanto una stanza deve essere e la tromba non ne
   chiude nessuna, la casa è voxel per voxel quella di `widenCellar`.
3. **Altrimenti il kernel apre la via**, la prima che regge:
   - il **piede della scala**: vanno i muri vecchi accanto alle prime due pedate, o tutti (di solito restano, perché l'arredo vi si appoggi);
   - **un vano** nel muro interno più sottile fra il pavimento che la porta raggiunge e la stanza sopra la cantina dove non si entra: 15 voxel o
     almeno quanto una porta, alto 30, col muro sopra, solo dove il muro è pieno (mai una finestra, uno scaffale, una scala);
   - **la scala spostata**: la scala del programma va via, il pavimento si richiude con le sue assi, la cantina si scava sotto tutta la casa, e una
     scala del kernel con le misure di `part-cellar` si posa dove la tromba toglie meno pavimento, col piede nella cantina e l'uscita su un pavimento
     che la porta raggiunge, senza tagliare né le scale che salgono né una stanza.
4. **Il collaudo è il cammino di sempre**: la regola delle cantine (`groundOfForm`), gli stessi piani della casa senza cantina, una stanza, nessuna
   stanza chiusa in più. Al più sei posti provati a piedi, scelti sulla pianta; niente dadi: la stessa casa a ogni seme e su ogni macchina.
   `CELLAR_RULE` 2 nella chiave delle forme.
5. **Allo Scultore torna solo ciò che così non si apre**, col posto che serve (`cellarSeat`: 29 × 10 voxel liberi al piano terra, 39 di cantina nella stessa fila).
6. **Il prompt dell'Architetto** dice la misura giusta al posto di quella che ingannava (9 celle × 5: tre sono la sola scala), nella sezione, nella richiesta e
   nel contratto della parte, senza crescere; la richiesta dice in celle anche la larghezza minima dentro i muri (48 voxel, dieci celle), che
   dodici programmi su 91 mancavano di una cella.

**Confine** (ADR-0415): K4, una derivazione della forma accanto a `widenCellar`, e K2, la regola 10. Niente di nuovo si espone.

## Conseguenze

- Dei 51 programmi 20 entrano così come sono; gli altri 31 tornano ancora, ma per altro (la larghezza dentro i muri, i piani, la misura di
  un'abitazione): la cantina resta un motivo per 4, tre con la porta di casa chiusa e uno troppo piccolo. Le tre Genesi avrebbero chiesto 22 risposte
  in meno. I conti in [`costi.md`](../architettura/costi.md).
- Le strutture già nei mondi restano come sono: su 91 con la cantina in undici universi salvati, a quattro semi, ne cambia una, a due semi, dove
  oggi in cantina non si scende.
- Un controllo di una struttura con la cantina costa 0,3-0,5 secondi in più a seme (lo scavo che prima faceva solo il mondo), 1-2 dove il kernel deve
  cercare un posto alla scala; nel mondo una casa giusta costa solo la lettura delle sue stanze.

## Alternative scartate

- **Solo la riga del prompt**: la misura sbagliata si corregge, ma le case con la scala in una stanza chiusa o sotto un mobile restano un'altra
  risposta, e la prossima regola fraintesa anche.
- **Allargare la cantina e basta**: bastava per 32 casi; in otto la tromba in mezzo alla stanza la tagliava sotto la misura di una stanza, o
  nessun muro vecchio lasciava uscire dal piede della scala.
- **Una scala sempre del kernel**: cambierebbe tutte le case dei mondi, e la scala del programma, dove regge, è quella del disegno.
- **Spostare la scala anche per il pavimento di un'abitazione** (10 caselle² a terra; a due case ne mancano due decimi): il mondo non sa se una
  struttura è un'abitazione, e una casa diversa fra i controlli e il mondo è l'errore che questa decisione toglie.
