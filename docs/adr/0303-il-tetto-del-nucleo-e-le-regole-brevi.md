# ADR-0303 — Il tetto del nucleo a cricchetto e le regole brevi

Data: 2026-11-29 · Stato: accettato (T580, P3 della catena di ADR-0266; integrato con T608 e T609, portato da 0301 a 0303) · Aggiorna: ADR-0266 (la documentazione a livelli); precisa ADR-0120
(le regole inviolabili non si spostano) · Riferimenti: [D/T524](../pipeline/domande/T524.md), risposte 1A e 2A; lo studio
[`docs/design/documentazione.md`](../design/documentazione.md) § 4

## Contesto

ADR-0266 ha messo la panoramica sopra il nucleo e ha lasciato a una catena di task (P1-P7) il compito di asciugare `AGENTS.md`. P1 (T578) ha
portato l'indice dei sottosistemi a una riga per voce, P2 (T579) ha spostato nei dettagli i comandi e la struttura uno per uno: il nucleo è
sceso da 182,9 a 70,0 KB, ed era di nuovo a 74,2 KB all'inizio di P3, perché i task paralleli continuano a scriverci. Otto regole inviolabili
superavano i 600 caratteri (la 9 ne aveva 2 791, la 10 5 631), e ADR-0120 dice che le regole non si spostano mai. L'autore, il 28/11
(D/T524): **1A**, un tetto di 60 KB a cricchetto; **2A**, la norma resta nel nucleo, intera e senza eccezioni tolte, e si sposta il «come».

## Decisione

1. **Il tetto del nucleo.** `AGENTS.md` sta entro 60 KB (KB di 1024 byte, in UTF-8, come la mappa dei documenti): `CORE_LIMITS.bytes` in
   `tools/documenti/livelli.ts`, controllato da `coreProblems` in `tests/documenti.test.ts`. È un cricchetto: il numero lo abbassano solo i
   task della catena di ADR-0266 e nessuno lo alza; chi ha bisogno di spazio sposta nei dettagli il «come» di qualcosa.
2. **Le regole brevi.** Ogni regola inviolabile sta in 600 caratteri (`CORE_LIMITS.rule`, dal suo numero alla regola dopo, con le righe che
   la continuano). La norma resta nel nucleo, intera e con le sue eccezioni; l'elenco delle funzioni, dei file e dei casi va nella sezione
   del sottosistema che la regola nomina dopo la `→`, dove la regola sta anche per intero, com'era quando è stata accorciata («La regola N per
   intero»). ADR-0120 si legge così: non si sposta la norma.
3. **Si sposta, non si riscrive.** Ciò che lascia il nucleo arriva uguale nei dettagli (o in `docs/lingua-interna.md`, per la lingua
   interna); nel nucleo resta, detta in breve, la norma. Con P3: le otto regole lunghe (6, 8d, 8g, 8h, 8i, 8j, 9, 10; la 10 divisa fra
   `#rete` e `#veicoli`), le righe lunghe del Concilio (Cartografo, Scultore, Fisico, Referente, Scenografo, in `#concilio`), lo stack
   dell'IA (in `#gemini`), le convenzioni della versione del kernel (in `#stack`) e della lingua interna (in `docs/lingua-interna.md` § 3).
4. **Chi cambia una regola** cambia la norma nel nucleo, se cambia, e il «come» nella sua copia per intero nei dettagli; la riga della
   panoramica solo se cambia la norma (ADR-0266, punto 3).

## Alternative scartate

- **Le regole lunghe come sono** (2B): la regola 10 da sola valeva 5,6 KB, e quasi ogni task che tocca il terreno vi aggiungeva una frase;
  il nucleo non sarebbe sceso sotto i 60 KB.
- **Solo le otto regole**: da 74,2 KB il nucleo sarebbe sceso a circa 65 KB, e il tetto di 1A non si sarebbe potuto mettere nel test. Le righe
  del Concilio, lo stack dell'IA e due convenzioni avevano lo stesso difetto: le funzioni e la storia accanto alla norma.
- **Un tetto più largo, 90 KB, o nessun tetto** (1B, 1C): senza un numero che fallisce, la regola di ADR-0120 si era persa in tre settimane.
- **Il tetto alla misura di oggi** (55 KB): ogni task in volo che aggiunge una riga al nucleo fallirebbe all'integrazione; 60 KB è il numero
  dell'autore, e il margine è per loro.

## Conseguenze

- Il nucleo: da 74,2 a 55,0 KB (56 324 byte, circa 16 000 token); le regole inviolabili da 18 300 a 9 632 byte. Niente è perso (lo script del
  task: 0 righe su 278, 0 token di codice su 799, 0 ADR su 176; delle 10 994 sequenze di cinque parole mancano solo le 4 a cavallo del taglio
  della regola 10 fra `#rete` e `#veicoli`).
- Un task che allunga una regola oltre 600 caratteri, o il nucleo oltre il tetto, vede fallire `tests/documenti.test.ts` con la regola o i
  byte: sposta nei dettagli il «come», non la norma.
- I task paralleli che hanno cambiato una delle righe spostate hanno un conflitto all'integrazione: la loro frase va nella copia per intero
  dei dettagli, e nel nucleo solo se cambia la norma.
- La panoramica non cambia: le regole sono le stesse, nello stesso ordine.
