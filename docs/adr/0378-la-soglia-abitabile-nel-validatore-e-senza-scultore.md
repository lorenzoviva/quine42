# ADR-0378 — La soglia abitabile nel validatore e nelle vie senza Scultore; `building` senza porta né arredo

Data: 2026-12-16 · Stato: accettato (task T719 del backlog, passo TM3 della catena di T700) · Completa: ADR-0179 (ciò che entra nella taglia:
ora il validatore applica `HABITABLE` alle nuove `structure`), ADR-0369 (rivisto: la classe `building` non chiede porta né arredo), ADR-0371 (la
copia gratuita salta le `structure` sotto soglia), ADR-0374 (la soglia abitabile nel kernel), ADR-0377 (la Media dal metro)

## Contesto

Con TM1 ([ADR-0374](0374-la-soglia-abitabile-nel-kernel.md)) e TM2 ([ADR-0377](0377-la-media-dal-metro.md)) la soglia abitabile (`HABITABLE = { floor: 9, side: 3 }`)
e la Media dal metro (4 × 4 × 4 a 16) erano controllate solo dallo Scultore (`checkOnce`). Restavano aperte tutte le vie senza Scultore
([`docs/design/taglia-minima-abitabile.md`](../design/taglia-minima-abitabile.md) §§ 5.3, 6):

1. `Validator.validateFile` (`Kernel.addModel`, editor `saveFile`/`publish`) non controllava `HABITABLE` sui nuovi modelli `structure`.
2. Le carte (`handmadeProgramErrors`, `server/bring.ts → admitCard`) ammettevano strutture sotto soglia (comprese le Medie vecchie a 20).
3. Il compositore (`structuresHeld`), il riuso (`model.reuse`) e la copia gratuita di un'altra taglia o di una carta portata (`ModelDirector.free`)
   continuavano a offrire e ricopiare voci `structure` sotto soglia di prima per i luoghi nuovi.
4. La classe `building` (diventata paesaggio costruito che non si entra con TM2) chiedeva ancora porta e arredo (`furnishedClass`, `Forms.roleOf`,
   `smallDwellingErrors`/`enteredErrors` su `building`, richieste di `ModelDirector` e `--rigenera modelli`).

## Decisione

1. **Il validatore all'ingresso della libreria** (`Validator.validateFile` / `modelErrors` in `src/kernel/validator.ts`, `Kernel.addModel`, `saveFile`,
   `publish`): ogni nuovo modello di classe `structure` (escluse le parti `part-*` e `isWorldPart`) deve passare `habitableErrors` al seme 1,
   da qualunque via arrivi (Scultore, rigenerazione, copia gratuita, carta, editor; con `saveFile(…, true)` resta salva la regola 3: il giocatore
   può rompere il gioco senza committare). Il gancio `Validator.modelHabitable(id, xml)` dà la densità al validatore anche quando è chiamato
   senza `entry` (editor); `publish` controlla anche i nuovi `structure` aggiunti insieme a `models/index.json` nello stesso ramo. Le voci già
   presenti su disco al caricamento restano intatte.
2. **Le carte** (`handmadeProgramErrors` in `src/kernel/handmade.ts`, `admitCard` in `server/bring.ts`): ogni carta di classe `structure` (fatta
   a mano o portata da un altro universo, non parte del mondo) passa `habitableErrors` al seme 1; `admitCard` passa solo lato server `vpt` e
   `base` della voce su disco (`HandmadeProgram.vpt`/`base`, mai letti dal corpo HTTP del client in `server/handmade.ts`) così una Media dal
   metro portata senza `size="..."` viene provata nella sua scatola 64 × 64 × 64 a 16 e una vecchia Media a 20 viene rifiutata.
3. **`ModelInfo.floor` scritto solo dal kernel**: `ModelInfo.floor?: HabitableFloor` (`{ floor, side }`, numeri finiti non negativi, senza
   arrotondamento per rispettare la tolleranza esatta di 1 voxel) è scritto solo dal kernel al seme 1, in modo puro (`measureStructureFloor` in
   `src/kernel/forms.ts`, memoizzato sui propri ingressi, controllato da `isHabitable` in `src/mj/check.ts` e letto senza fidarsi da `readFloor`;
   `models/index.json` valida `floor` in `dressErrors`). `Kernel.addModel` scarta qualunque `floor` passato dal chiamante (mai fidarsi del
   Concilio) e scrive quello appena misurato dal validatore (`onFloor`, senza una seconda corsa); `saveFile` lo aggiorna quando una modifica
   valida viene committata; `Kernel.ensureStructureFloors` (e la versione asincrona `ensureStructureFloorsAsync` che cede il ciclo degli eventi
   fra un modello e l'altro in `composedPlan` e `ModelDirector.reuse`, così un processo del mondo multigiocatore non tace all'apertura,
   ADR-0110) lo scrive in un colpo solo (come `dressStructure`) sulle voci di prima che non lo portano ancora, mai su specchio né su universi
   in sola lettura (e `ensureCoreEntities` preserva il `form` del viandante sul mirror quando arriva l'aggiornamento dei file); le 14 strutture
   del seme in `universe/models/index.json` (escluse le parti e i generici di ambientazione di T712) portano già il loro `floor` misurato al
   seme 1, così gli universi nuovi dal seme non devono rimisurarle né riscrivere l'indice all'avvio.
4. **Compositore, riuso e copia gratuita per i luoghi nuovi**: `Kernel.structuresHeld` offre ai luoghi nuovi solo voci `structure` abitabili
   (`Kernel.habitableStructure`), tenendo separato `lotFits` dal controllo di soglia così da preservare ADR-0289 (una Media non scende su un
   lotto 7 × 7 che regge la Grande); `ModelDirector.reuseOptions`, `wearable` e `reused` escludono le `structure` sotto soglia (così `free` non
   le ricopia e non mette la richiesta in `skip`, lasciando allo Scultore il compito di scolpirne una abitabile). I luoghi già composti e salvati
   continuano a indossare ciò che indossavano (`structureModelFor` non filtra su `HABITABLE`): nessun fantasma nuovo.
5. **La classe `building` senza porta né arredo** (rivisto [ADR-0369](0369-la-casa-comune-di-un-lotto-piccolo-si-entra.md)): `furnishedClass` in
   `src/kernel/forms.ts` vale solo per `structure` (`growsByRules || fromMetre`), mai per `building`; `Forms.roleOf` toglie il ramo `building`
   (resta la casa comune Media `fromMetre`). Le richieste dello Scultore (`describe` → `BUILDING_LINE`), di `ModelDirector.missing` e della
   rigenerazione (`regenerate.ts → requestOf`) dicono paesaggio costruito in cui non si entra, senza porta né `dwelling`; `checkOnce` non applica
   più `smallDwellingErrors` né `enteredErrors` a `building` (`enteredErrors` resta su `mediumErrors` per le `structure` Medie; `smallDwellingFit`
   resta per il censimento degli universi di prima); `MockAiModels` toglie il ramo `MOCK_COTTAGE_PROGRAM` per `building`.
6. **Versione**: `KERNEL_VERSION` sale di `Z` da `0.14.0` a `0.14.1` (compatibile con il contratto `0.14`).

## Alternative scartate

- **Filtrare le voci sotto soglia dentro `reusableStructures()`**: nasconderebbe le strutture di prima anche a `structureModelFor` sui luoghi già
  salvati, rompendo la regola «niente fantasmi nuovi» dove oggi c'è una casa.
- **Arrotondare `ModelInfo.floor` a due decimali**: alla frontiera esatta di 1 voxel di tolleranza (`47² / 256 = 8,62890625`, `47 / 16 = 2,9375`)
  l'arrotondamento per difetto scarterebbe una stanza valida e quello per eccesso ne promuoverebbe una invalida.
- **Estendere il protocollo IPC del `worldProcess` per restituire `floor` da `admitCard`**: non necessario, perché `ensureStructureFloors` misura
  e scrive `floor` alla prima scelta sul kernel dell'universo che riceve la carta.

## Conseguenze

- Nessuna nuova `structure` sotto `HABITABLE` entra più nella libreria da alcuna via; le voci preesistenti restano visibili sui luoghi già salvati
  e non vengono più estratte né ricopiate per luoghi nuovi.
- Gli edifici `building` di universi di prima (come la capsula di `astra` finché TM6 non la riscolpisce Media) tengono ingresso e oggetti del
  piano, ma non ricevono più mobili di arredo finché restano `building`.
- Sicurezza: la porta del validatore e quella delle carte si stringono (nessun bypass sotto soglia); i campi server-only `vpt` e `base` su
  `HandmadeProgram` sono validati e limitati e mai letti dal corpo HTTP del client (`server/handmade.ts → programOf`).
- Test: `tests/taglia-minima-validatore.test.ts` copre validatore/`addModel`/editor, carte fatte a mano e portate, compositore/`structuresHeld`,
  `model.reuse`, `ModelDirector.free`, luoghi salvati senza fantasmi, `ModelInfo.floor` e `building` senza porta né arredo; aggiornati
  `tests/capsula-abitabile.test.ts`, `tests/edifici-piccoli.test.ts`, `tests/fantasma.test.ts`, `tests/lots.test.ts`,
  `tests/sculptor-structures.test.ts` e `tests/handmade.test.ts`.
