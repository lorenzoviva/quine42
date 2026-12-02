# ADR-0335 — Il complesso a passi nel processo del mondo, e le posizioni dei viandanti nel battito

Data: 2026-12-02 · Stato: accettato (task T650 del backlog) · Completa: ADR-0110 (ogni mondo di molti è un processo, i programmi uno per turno), ADR-0297 (i complessi)

## Contesto

Il 2/12 l'autore ha giocato neapolis, appena finito dal generatore con il centro a complessi, dal server di sviluppo: due volte
`[mondo neapolis] uscito (SIGKILL): riparte`, senza righe prima, e a ogni ripartenza di nuovo vicino al centro. Il SIGKILL è del
sorvegliante (`server/worldHost.ts`): un mondo che non batte per 45 s (`WORLD_TIMES.kill`) si uccide. Su una copia offline (T650) la
forma del blocco di `0,2`, tessuta e arredata in un colpo solo dentro un turno di `TurnRunner`, tiene fermo il processo **40 s** su una
macchina scarica: `buildComplex` 18 s (tre semi, ognuno con la sua prova del cammino, ~5 s), l'arredo per funzione 24 s (quattro
edifici, la pianta e le regole su ritagli di 256 × 256 × 160 voxel). Con il browser che tesse gli stessi complessi nei suoi worker,
la macchina dell'autore passa i 45 s. I lotti del centro tengono il processo fermo 4 e 11 s.

Il ritorno al centro è l'altra metà: la partita si salva ogni due minuti di tick (`saveState`); un SIGKILL non salva, e il mondo che
riparte rimette ognuno dove l'ultimo salvataggio lo aveva, nella sessione dell'autore il primo, a −7,9, −1,6.

## Decisione

1. **Un lavoro lungo del kernel si può fare a passi** (`Steps<T>` in `src/kernel/steps.ts`): un generatore che rende fra un passo e
   l'altro e riceve, a ogni resa, quanto è stato fermo. `drain` lo fa in un colpo, come prima: il worker del browser, i test e gli
   strumenti non cambiano, e il complesso è lo stesso voxel per voxel.
2. **Il complesso è a passi**: `buildComplexSteps` rende prima di ogni seme dopo il primo, prima della vestizione di un seme e prima di
   ogni vestizione di nuovo; `furnishComplexSteps` dopo la pianta di ogni ritaglio e dopo l'arredo di ogni edificio; la forma
   (`runFormSteps`, `InlineRunner.steps`) dopo i props e prima dell'arredo. `buildComplex` e `furnishComplex` scolano i loro passi.
3. **Il tempo fermo non è del complesso**: le pause date al mondo spostano `COMPLEX_TIME` (e il totale misurato), così i turni del mondo
   non tolgono mai un seme alla forma, che resta la stessa su ogni macchina come prima (il seme preso per orologio, `late`, resta
   mezza forma).
4. **`TurnRunner` dà un turno a ogni passo** (`FormRunner.steps`, facoltativo): il silenzio del mondo è un passo, mai la forma intera.
   Sulla copia di neapolis il buco peggiore passa da 40,7 s a 9,8 s (l'arredo di un edificio di 12 stanze, entro `FURNISH_CAPS`). Il
   limite del sorvegliante non si alza: 45 s restano più del passo più lungo con margine.
5. **Il battito dice dove stanno i viandanti** (`vivo` con `places`, `Kernel.wandererPlaces`, la stessa regola del salvataggio): il
   sorvegliante li tiene, letti (`readPlaces`: solo id validi e numeri finiti, al più `MAX_PLACES`), e li dà al mondo che riparte
   (`WorldOpen.places`, `keepPlaces`), che li ridà una volta a chi rientra, al posto della posizione del suo file. Il battito di un mondo
   appena ripartito, prima che i viandanti rientrino, non li cancella: chi c'è prima, chi c'era poi.

## Alternative scartate

- **Alzare `kill`**: rimanda il problema al primo complesso più grande; un mondo fermo 40 s è fermo anche per chi gioca.
- **Un worker nel processo del mondo**: niente silenzio, ma vuole `--allow-worker` nel modello dei permessi del processo (regola 8g) e
  un secondo programma nella build del server; i passi stanno dentro ciò che ADR-0110 già chiede.
- **Salvare più spesso**: un commit dell'universo ogni pochi secondi per una posizione; il battito c'è già, ogni secondo.

## Conseguenze

- Il kernel sale a 0.13.18 (nessun formato cambia). Il passo più lungo resta l'arredo di un edificio, una camminata della guardia per
  pezzo provato: lo si spezza se un complesso più grande lo porta vicino al limite.
- Sulla copia di neapolis l'arredo per funzione dei complessi del centro non posa niente: ogni pezzo è tolto dalla guardia («cut») dopo
  24 s di camminate. È un difetto dell'arredo (T646), fuori da questo ADR, segnalato nell'esito di T650.
- Sicurezza: nessuna superficie nuova. Le posizioni vanno dal mondo al server e dal server al mondo che lo sostituisce, lette da entrambe
  le parti; un mondo poteva già scrivere le posizioni nel suo universo.
