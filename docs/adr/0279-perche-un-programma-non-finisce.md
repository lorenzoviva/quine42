# ADR-0279 — Perché un programma non finisce: il motivo e gli avvisi sul motore allineato

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T534 (A1-9 della catena di T500)
- **Estende**: ADR-0278 (la semantica dell'originale accesa dal contratto 0.11), ADR-0263 (le stranezze dell'originale si riproducono e
  il validatore ferma col motivo ciò che non finirebbe, punto 2), ADR-0276 (la `wfc` a passi), ADR-0176 (i tetti del mondo), ADR-0118 (una
  corsa guardata è la stessa corsa), ADR-0161 (le carte fatte a mano)
- **Studio**: [`docs/design/markov-allineamento.md`](../design/markov-allineamento.md) (§ 6.4, § 8 riga A1-9)

## Contesto

Dal kernel 0.11.0 ogni programma gira con la semantica di MarkovJunior di mxgmn, e lì non finire è facile: un ramo dentro un altro si rifà
finché, dal suo inizio, un giro intero non trova niente (i piani a moneta del forte dell'autore, `l4` di T498); una regola che scrive ciò che
c'è già combacia a ogni giro in una `prl` (che guarda tutta la griglia ogni volta) o in una `all` (che ritrova le celle che ha scritto: `d8`);
un `path` riesce ogni volta che c'è una via, anche senza disegnare (`c4`). Il validatore, i controlli dello Scultore e quelli delle carte
fatte a mano facevano già girare ogni programma col tempo contato, ma dicevano solo «non finisce: ogni crescita deve avere steps», che per
questi programmi è falso (hanno tutti i passi che servono) e allo Scultore costa un giro in più senza dirgli che cosa cambiare. E con la
`wfc` a passi (un passo per osservazione) restava da rivedere se i passi che il mondo dà a un programma bastano.

## Decisione

1. **Il motivo dalla corsa** (`src/mj/stall.ts`, `StallWatch`): chi controlla un programma lo fa girare guardato. La guardia conta i passi
   di ogni nodo foglia dalla seconda metà della corsa (metà del tempo o un quarto dei passi: i turni vuoti di un ramo non li vede) e da lì
   tiene una copia della griglia e un'impronta di 64 bit aggiornata a ogni scrittura (una griglia nuova, una `map`, una `wfc` o i pezzi
   alzano l'epoca e la rifanno intera): alla fine sa se la griglia **cambia ancora**, **non cambia più** o **torna com'era**, e chi ha fatto i
   passi. Legge la griglia e il registro e nient'altro: la corsa guardata è la stessa (il test lo fissa sull'albero del seme e sulla torre dei
   piani). `stallReason` lo dice in parole, nell'ordine: un nodo di regole che combacia senza cambiare niente; un `path` che riesce senza
   disegnare; il ramo dentro un altro più interno che tiene almeno il 90 % dei passi (coi tre nodi che li fanno e, se c'è, il segno rimesso da
   chi non è una moneta); altrimenti il nodo che fa i passi e, se la griglia cresce ancora, «ogni crescita deve avere steps». Ogni motivo dice
   che cosa fare (togliere la regola o darle `steps`, `steps="1"` al `path` o un nodo prima che tolga la partenza collegata, aprire il ramo o
   cominciarlo col segno che solo una moneta rimette, l'idioma del § 6.3 dello studio).
2. **Gli avvisi dal testo** (`loopHints`, sui nodi compilati, solo con la semantica dell'originale): una regola che non cambia niente o può
   scrivere ciò che c'è (`ruleEffect`: `*`, un'unione o `[..]` che contiene ciò che scrive) in una `prl` o una `all` senza `steps`; un `path`
   senza `steps`, tranne in un `markov` dopo un nodo che consuma una sua partenza (il borgo coi sentieri); un ramo dentro un altro che non
   comincia con un segno, o il cui segno lo rimette, da ciò che il primo nodo aveva scritto, un nodo che non è una moneta (l'altalena `N → M`
   dopo `M → N`). Una crescita il cui fronte va avanti finisce da sé e non si dice; ciò che il ramo contiene e non si sa leggere (una `map`,
   una `wfc`, un `convchain`, i pezzi) nemmeno. Sono avvisi: nel motivo di una corsa che non finisce (al più due oltre quello del nodo che fa i
   passi) e accanto agli avvisi del compilatore nell'editor e nel laboratorio 3D (`loopWarnings`); mai un errore da soli. Sul seme li ha solo
   il circuito, scritto a mano, che finisce.
3. **Dove**: il validatore (`modelErrors`, `worldPartModelErrors`; il consiglio di `tempo` solo quando la griglia cresce ancora o la guardia
   non ha visto niente), i controlli dello Scultore (`checkOnce`, il piano del primo blocco, l'azione e il modello di `checkAction`; `act`
   prende una guardia, `ACT_STEPS`, `ACT_MS`), le carte fatte a mano (il modello e le sue azioni). Il testo comincia come prima («il
   programma non finisce in 8 secondi»): le misure dello Scultore (`MEANINGS`) e chi legge il motivo lo riconoscono.
4. **I tetti del mondo per la `wfc` a passi**: una `wfc` spende al più una cella della sua onda a osservazione più tre passi (il seme buono,
   i motivi, il passo vuoto che chiude il ramo: Surface su 10³ celle, 509 passi), `WFC_STEPS` = `WORLD_NODE_LIMITS.waveCells` + 3 = 32 771.
   Ogni budget di passi che il mondo dà a un programma o a una clip (5 milioni dei modelli, 200 000 delle azioni, 250 000 e 100 000 delle
   carte fatte a mano) ne regge tre di fila alla più grande, e il tempo resta ciò che ferma un'onda (misurato: su 20³ celle 3 438 passi in
   0,9 s, contro 0,8 s della nostra in un passo): i tetti non cambiano, il test lo tiene.

## Conseguenze

- `d8`, `c4` e i piani del forte (`l4`) danno il motivo giusto, nel motore e nel validatore, nei controlli dello Scultore e nelle carte
  fatte a mano (`tests/mj-stall.test.ts`).
- La guardia costa una copia della griglia nella seconda metà della corsa e un confronto per scrittura: solo dove si controlla (il
  validatore, lo Scultore, le carte), mai dove il mondo fa le forme (`runForm`).
- Kernel 0.11.1 (il contratto non cambia: i programmi e le griglie sono gli stessi, cambiano le parole).
- Non provato: gli avvisi sui programmi dei cinque universi (solo sul seme); un'impronta che si scontra (64 bit) direbbe «torna com'era» per
  una griglia che cambia; una corsa che si ferma prima della sua seconda metà guardata (una ricerca fuori tempo) tiene le parole di prima.
- Sicurezza: nessuna superficie nuova (gli stessi controlli, sugli stessi programmi, con gli stessi tetti; la guardia legge soltanto).
