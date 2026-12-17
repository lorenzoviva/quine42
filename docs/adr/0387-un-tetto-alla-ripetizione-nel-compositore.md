# ADR-0387 — Un tetto alla ripetizione nel compositore: il peso che si dimezza a ogni uso attorno, la casa comune per i ruoli senza voce, le cose larghe solo dove stanno, i ruoli con una voce sola arricchiti per primi

Data: 2026-12-17 · Stato: accettato (task T676d del backlog, decisione dell'autore del 15/12 su D/T676d: B insieme alle voci in più di C) ·
Completa: ADR-0344 (la composizione del luogo), ADR-0345 (le distribuzioni dei pesi), ADR-0350 (l'arricchimento della libreria), ADR-0352 (una
via sola), ADR-0377 (la Media dal metro)

## Contesto

Lo studio di T675 (`lab/banco/miniature/README.md`, § 4) ha trovato la ripetizione nei mondi della run 4: in orichalcum «una casa di ringhiera
a tre piani», l'unica voce `dwelling`, in 18 luoghi composti; in aurora la torre del mago in 7; in sidera la fontana pubblica coperta in 8, le
stamperie su ogni lotto piccolo e il torchio da stampa (un mobile Grande «dentro») in un'altra casa o per strada. La causa: le voci poche per
ruolo (in astra e neapolis ogni ruolo ne ha una), le voci senza ruolo nel gruppo `other` a peso 1 dove nessun ruolo pesato ha voci, e
`placeInside` che posa una cosa senza posto nella sua struttura in un'altra o accanto. L'autore ha scelto (D/T676d) un peso che cala con gli usi,
senza divieti, e insieme le voci in più per i ruoli che ne hanno una sola, pagate dal generatore della pipeline sull'abbonamento.

## Decisione

1. **Il peso che si dimezza** (`compose.ts`: `REPEAT_RADIUS` 3, `REPEAT_DECAY` 0,5, `repeatDamp`). Il compositore riceve gli usi di ogni
   struttura nei luoghi entro 3 (i 48 attorno, Chebyshev; `ComposeInput.uses`, per concetto); ogni uso dimezza il peso della voce, mai un
   divieto. Con le distribuzioni la voce cala nel sorteggio intero (`Voice.damp` in `drawVoice`): la quota del suo ruolo scende di ciò che i
   fattori tolgono alle voci del ruolo, e un ruolo con una voce sola cede a `none` e agli altri ruoli (il mondo un po' più spoglio invece che
   ripetuto); coi pesi di ripiego la voce pesa `repeatDamp` invece di 1. Senza usi attorno il sorteggio è quello di prima. Le strutture dei
   complessi non contano (sono il luogo, non una voce).
2. **Gli usi li conta il kernel** (`Kernel.plansAround`, `structureUses`): le strutture dei piani scritti entro il raggio (lo store), con sopra i
   piani caricati e quelli composti e non ancora salvati (`placesComposing`), letti tutti senza attese fra la lettura e il piano: lo stesso
   ordine dei luoghi dà lo stesso mondo, online e offline (via sola, ADR-0353). Come la riserva dei nomi e dei nuclei, la composizione di un
   luogo dipende da ciò che il mondo ha già scritto attorno, mai dall'orologio. `composeAt` conta gli usi ma non si segna.
3. **La casa comune per i ruoli senza voce** (`drawVoice(…, standIn)`, solo per le strutture): dove nessun ruolo che la mappa pesa ha una voce
   per il lotto, i pesi di quei ruoli vanno a `none`, la casa comune che sta per ciò che la libreria non ha per quel lotto; una voce senza ruolo
   (`other` a 1, o il peso che la mappa le dà) resta rara accanto a loro, mai su ogni lotto piccolo. Dove un ruolo pesato ha una voce, come
   prima. Le cose non cambiano.
4. **Le cose larghe solo dove stanno**: una cosa più larga di una casella (`ComposeThing.wide`, `Kernel.wideThing`: la scatola della classe del
   suo modello alla sua taglia; mai una struttura né un edificio) che la regola vuole «dentro» entra nel piano composto solo con una struttura
   di taglia `ROOMY_SIZE` (Grande) o più; a terra, solo sul pavimento della sua struttura, dove ci sta (`placeInside(…, own)`): mai in un'altra
   casa, accanto o per strada, e senza lotto non si posa. Vale anche per i piani di prima (il torchio del Cartografo in ogni stamperia).
5. **I ruoli con una voce sola arricchiti per primi** (`library.ts`: `LONE_VOICE` 1, `LONE_LACK` 0,75): il direttore della libreria conta una
   mancanza `structure` anche per un ruolo pesato che ha una struttura intera sola, a tre quarti di quella di un ruolo che non ne ha (dopo di
   lui alla stessa distanza, prima di ciò che manca meno); il Cartografo riceve la voce che c'è (`drawStructureConcept`, `alone`) e ne scrive
   un'altra, chiaramente diversa. Le voci si pagano: le lancia il generatore della pipeline (ADR-0375) con le sei voci `--rigenera libreria
   --generi structure --giro voci-sole` di `tools/pipeline/config.json`, sull'abbonamento.
6. **Kernel 0.14.9**: il caso cambia per i luoghi nuovi; i piani salvati restano come sono.

## Alternative scartate

- **A, il divieto** (una voce al più una volta per luogo, mai in due luoghi vicini): un villaggio di tre fattorie uguali è un mondo, e con le
  voci poche il divieto svuota i lotti più del peso.
- **C da sola** (nessun tetto, solo voci in più): costa per ogni universo e non tiene i mondi che il generatore non raggiunge; il tetto è
  gratuito e vale subito.
- **Contare gli usi dai luoghi vicini ricomposti dal seme** (puro dal seme e dal luogo, senza la storia): ricomporre i 48 vicini fa girare 48
  volte i programmi degli ambienti per ogni luogo, e un vicino dipende dai suoi vicini senza fine.
- **Le voci senza ruolo a un peso fisso contro `none`**: la scala delle mappe è arbitraria (5-100), e con le mappe senza `none` la voce senza
  ruolo restava su ogni lotto piccolo.

## Conseguenze

- In un mondo coi ruoli a una voce il compositore lascia alla casa comune più lotti di prima, finché il generatore non scrive le voci nuove; le
  voci che il direttore scrive sono Grandi o Enormi (`growsByRules`), quindi i lotti sotto 7 restano alla casa comune e alle Medie che ci sono.
- La misura (`lab/scripts/strutture-in-miniatura.ts --componi 6`, prima e poi sui sei universi della run 4): `lab/banco/ripetizione/`.
- Prove: `tests/ripetizione.test.ts`; `tests/arricchimento.test.ts` (la seconda voce di un ruolo).
