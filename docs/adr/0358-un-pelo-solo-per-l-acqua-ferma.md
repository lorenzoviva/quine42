# ADR-0358 — Un pelo solo per l'acqua ferma del rilievo vero

Data: 2026-12-06 · Stato: accettato (task T687 del backlog) · Estende: ADR-0258 (l'acqua di ogni luogo col rilievo vero), ADR-0256 (il rilievo vero), ADR-0328 (l'acqua del mondo come automa) · Riferimenti: ADR-0250 (regola 10), ADR-0259 (il fondale)

## Contesto

Nella prova della run 4 della beta (5/12) l'autore ha visto in `thalassa` «blocchi d'acqua con sezioni che finiscono ad altezze diverse»,
per lui un errore fisico grave. Su una copia di thalassa (135 luoghi, `lab/scripts/acqua-gradini.ts`) le coppie di caselle d'acqua accanto a
livelli diversi erano 58, **tutte sul bordo fra due luoghi** e nessuna dentro un luogo, in tre stagni delle isole (311, 95 e 47 caselle), con
dislivelli fino a 10 livelli. Le tre cause possibili del task:

1. **Il dato**: il generatore (`relief_at` in `world.terrain/logic.lua`) disegna stagni e fiumi con la superficie «continua con le rive»,
   quindi in pendio; sulle isole la cupola di `islandRelief` li inclina ancora: lo stagno più grande va da 2 a 14 livelli in 16 caselle.
2. **La simulazione**: da ADR-0258 il rilievo vero livella ogni luogo da solo (`worldLevels` con `keepCliffs`), ogni massa d'acqua al più
   basso delle sue caselle **del luogo**: uno stagno diviso da un bordo aveva un pelo per luogo (11 di qua, 1 di là), e il gradino cadeva sul
   bordo, dove il rilievo non ha niente. Era la causa.
3. **Il disegno**: innocente; `terrainmesh` disegna i livelli del kernel, e il fianco trasparente dell'acqua più alta è il muro che si vedeva.

ADR-0258 aveva deciso il livellamento da soli per far coincidere la rete di un luogo (`networkOf`, fatta da sola) con i piedi
(`levelsOf`, il mondo caricato); un livellamento sul mondo caricato avrebbe rotto di nuovo quella coincidenza (T503) e reso il pelo dipendente
da quali luoghi sono caricati. Serviva un pelo che fosse una proprietà del mondo.

## Decisione

1. **L'acqua ferma del rilievo** (`Relief.still(col, row)`, `TrueRelief.still` in `src/kernel/relief.ts`): l'acqua del rilievo vero è dove il
   letto sta sotto la superficie (`bed < level`: secche, stagni, fiumi), il mare aperto a parte. Una **massa** è quell'acqua unita dove le
   superfici di due caselle accanto stanno entro un gradino (`RELIEF_STEP`, 2 livelli); più di un gradino è un dirupo del rilievo, e lì una
   cascata. Ogni massa sta alla superficie più bassa delle sue caselle, a quella del mare se lo tocca entro un gradino. La massa si segue per
   intero, oltre i luoghi, fino a `STILL_REACH` (8 192 caselle): da qualunque casella si parta il pelo è lo stesso; una massa più grande
   (nessuna vista: la più grande di un Far West di 81 luoghi ne ha 2 088) tiene le superfici delle sue caselle. Con `Hills` niente: i collinari
   livellano come prima.
2. **Lo appuntano tutti** (`Kernel.stillAt`, `stillHeld`): il campo del mondo caricato (`levelsOf`), i livelli dell'acqua disegnata dei mondi
   con l'automa (`drawnLevels`), la rete di un luogo da solo (`networkOf`) e la sua miniatura lo passano a `worldLevels` come `pinned`, e
   `chunkLevels` non lo rispiana con le altre acque del luogo (`waterLevels` con `held`). Così la rete e i piedi coincidono ancora casella per
   casella (ADR-0258), e il pelo non dipende da quali luoghi sono caricati né dall'ordine. L'acqua che un luogo mette dove il rilievo ha terra
   resta del suo luogo, come prima.
3. **Le cascate dove il rilievo le vuole**: fra due masse a più di un gradino, anche dentro un luogo. L'acqua che scorre non le passa
   (`fallBetween` e `cascadeSides` contano anche due caselle d'acqua dello stesso luogo più di un gradino distanti); chi nuota sì, come per le
   cascate fra luoghi di ADR-0258.
4. **Il client sottile**: il server manda il rilievo di un luogo con l'acqua ferma già posata sulle sue caselle d'acqua (`laidStill` in
   `Kernel.chunkReliefOf`/`chunkBedOf`: la superficie della massa e il letto sotto di lei profondo quanto nel rilievo, gli stessi array finché
   caselle e rilievo restano), e lo specchio legge il pelo dai livelli (`still` con `cacheMissing` falso); la terra resta quella del rilievo.
5. **La disposizione dei luoghi non cambia**: `layoutOf` legge ancora l'acqua della bozza come prima (le case, i timbri, i porti degli
   universi di oggi restano dove sono). Kernel 0.13.41: cambiano i livelli dell'acqua e, accanto agli stagni, le rampe, non i formati né i dati
   su disco.

## Conseguenze

- thalassa: da 58 coppie a livelli diversi a nessuna, da tre masse con più peli a nessuna; l'acqua più sprofondata sotto la superficie del
  rilievo resta a 12 livelli. Far West offline di 81 luoghi: i 171 gradini sui bordi diventano 137 cascate del rilievo (fra 3 e 28 livelli,
  dentro i luoghi e sui bordi dove c'è il dirupo) e 3 dislivelli fra acqua del rilievo e acqua che il luogo mette sulla terra; l'acqua più
  sprofondata da 51 a 23 livelli. Il costo: una ricerca in ampiezza per massa e per luogo, coi luoghi del rilievo già in cache.
- Uno stagno in pendio sta al suo punto più basso anche dove le rive sono alte: è la gola che già c'era dentro un luogo, ora uguale in tutti.
- Una rampa della rete può attraversare a nuoto una cascata dentro un luogo; il passo dei piedi lo concede come fra due luoghi.
- `tests/acqua-un-pelo.test.ts` prova la causa; `acqua-rete-passo`, `fondale` e `rilievo-vero` seguono il pelo nuovo (il «dirupo» di
  (5,1) del T504 era uno di questi gradini falsi; la prova dell'acqua che non scavalca usa ora una cascata vera dentro il luogo).
- La gola che `taglio-camera` trovava attorno alla partenza era uno stagno sprofondato nel pozzo del suo luogo: il rilievo vero lì non ne ha
  altre così strette, e il test la scava col rialzo sintetico (`syntheticRise`).
