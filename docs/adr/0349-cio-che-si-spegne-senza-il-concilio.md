# ADR-0349 — Ciò che si spegne senza il Concilio

Data: 2026-12-04 · Stato: accettato (task T665 del backlog, il passo L6 della catena di
[`docs/design/mondo-dalla-libreria.md`](../design/mondo-dalla-libreria.md) § 10, § 2.2 e § 13) · Riferimenti: ADR-0342 (la direzione), ADR-0348
(la riserva degli individui e il primo `councilAbsent`), ADR-0222 (i modelli locali fuori dal loro mondo), ADR-0133 (le manopole), ADR-0156 (l'universo
che si legge soltanto), ADR-0044 («Altro…» che cambia la forma)

## Contesto

Quando una chiamata non poteva andare ai modelli del mondo (senza chiave o con `?offline`, un universo che si legge soltanto, chi paga senza
crediti, una manopola a zero, la parte che una manopola abbassata non lascia passare) `Council.write` la dava ai modelli locali, che scrivono
Valmora: in un mondo del Concilio «Esamina» diceva «Per un istante ti sembra di averla già vista», «Altro…» giudicava con le regole di Valmora,
una combinazione non riusciva mai e una fabbricazione libera nasceva dai suoi nomi. ADR-0222 fermava solo i due casi peggiori (il luogo, il
personaggio) e ADR-0348 aggiungeva gli individui, con un predicato (`councilAbsent`) che lasciava fuori la parte razionata. L'autore (D/offline,
T659 domanda 3): offline niente azioni libere, fabbricazioni libere né combinazioni nuove; «Esamina» resta ma legge solo ciò che è già scritto,
la descrizione e la storia della cosa e il testo scritto online se c'è; nessun testo nuovo.

## Decisione

1. **Un predicato solo**: `Council.absent(task, chi?, draw?)`, che il kernel chiama `councilAbsent(task, chi?)`. Il Concilio non c'è per un
   compito quando la chiamata arriverebbe solo a modelli che scrivono un altro mondo (`strangerModels`: i modelli dicono il loro mondo,
   `AiModels.world`, e la bibbia dell'universo ha un altro titolo), qualunque sia la via che li sceglie (`route`: sola lettura, chi paga senza
   crediti, la manopola). Nel mondo dei modelli locali (il seme) loro sono il Concilio. Un menu lo chiede senza estrarre la quota di una manopola
   sopra lo zero (conta solo lo zero); una chiamata la estrae.
2. **Nessuna risposta dei modelli locali in un mondo che gioca**: `Council.write` (e quindi `ask`) non chiama nessuno e getta `CouncilAbsent` quando
   il predicato, con la quota estratta, dice che il Concilio non c'è, anche per la parte razionata. Chi chiede fa senza, da ciò che è scritto:
   «Altro…» dice «Non succede niente.» e non impara niente, la fabbricazione libera e una combinazione nuova non succedono, la morte vale la
   punizione alla lettera, una sequenza nuova di rune si spegne senza nome, nello studio non risponde nessuno, ciò che il mondo fa da sé (Fucina,
   pacchetti, sessioni) fallisce come una chiamata che non riesce. Le decisioni chiuse (`Council.decide`) restano: la regola è il pavimento.
3. **Il menu**: senza il Concilio per `action.judge` non c'è «Altro…» (di una cosa, di un individuo, di un altro viandante, di una casella); le
   azioni imparate restano, sono regole. Senza `craft.free` la riga della fabbricazione libera non c'è: si fabbrica con le ricette. Senza
   `craft.judge` «Combina» si offre solo per una combinazione già giudicata (`canCombine`).
4. **Le combinazioni giudicate restano**: una combinazione possibile diventa una ricetta del mondo (un pezzo di ciascuno, nel pacchetto delle
   ricette scoperte) e una regola; una impossibile una regola (`combine|<a>+<b>`). Si rifanno senza chiedere, col Concilio o senza.
5. **«Esamina» e «Leggi» da ciò che è scritto**: il testo che il Narratore scrive per uno sguardo resta nell'universo, `world/looks.json`
   (`{ looks: { chiave: testo } }`, gli ultimi 600, un commit `sguardo: <nome>`, letto senza fidarsi), e chi guarda di nuovo, online o no, legge
   quello. Senza il Concilio e senza un testo tenuto: «Esamina» la descrizione e la storia della cosa (`description`, `lore`, l'aspetto
   dell'individuo, l'uso), «Leggi» la storia o la descrizione; un cartello di bottega il suo nome (ADR-0346).
6. **Il filo**: il server manda a ogni client, nello stato, i compiti del viandante per cui il Concilio non c'è (`MyState.absent`, solo quelli di
   `WANDERER_TASKS`); lo specchio li usa nel menu (`setAbsentTasks`), non decide da sé.
7. **L'altro tavolo lo dice**: la riga di stato dell'HUD aggiunge «senza il Concilio: …» (`councilLine`), offline in un mondo del Concilio dice
   «il mondo dalla sua libreria»; la lobby dice che cosa fa una manopola a zero con le parole nuove (`COEFFICIENT_INFO.minimo` di `words`,
   `looks`, `actions`, `magic`, `studio`, `dialogues`) e che a crediti finiti si gioca senza il Concilio. Nel mondo niente lo dice (regola 0).
8. Kernel 0.13.32: `world/looks.json` è un file nuovo che gli universi di prima non hanno (si legge vuoto); il contratto resta.

## Conseguenze

- In un mondo del Concilio giocato offline, o da chi non ha crediti, non entra più niente di Valmora, per nessun compito.
- Con una manopola a metà il menu offre «Altro…» e una chiamata su due non giudica niente: è la quota della lobby, detta dalle parole nuove.
- Un universo di prima non ha gli sguardi tenuti: offline legge la descrizione e la storia, finché qualcuno online non guarda.
- Un mondo di Valmora con una manopola a zero resta com'era: i modelli locali sono il suo Concilio.
- Prove: `tests/senza-concilio.test.ts`.
