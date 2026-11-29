# ADR-0306 — Il set del sottosuolo nel kernel

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T611 (U1 della catena dello studio [`docs/design/sottosuolo-a-blocchi.md`](../design/sottosuolo-a-blocchi.md), § 7; D1-D6 di T598 chiuse
  dall'autore tutte **A**)
- **Estende**: ADR-0295 (il set strutturale), ADR-0297 (il complesso)

## Contesto

Lo studio di T598 ha provato nel laboratorio un sottosuolo a blocchi sotto i complessi di `neapolis` (cantine, fogne col tombino, la metropolitana
con la stazione), una lettera per vano così che due spazi sotto terra non si sovrappongano, col formato del set strutturale di T591. Il formato però
era della superficie: le lettere della massa di un tassello erano solo quelle di `MASSING_ROLES` e i tag quelli di `BRICK_TAGS` (58 motivi del
validatore); il collaudo di un tassello da solo (`walkBrick`) raggiungeva solo i pavimenti entro un gradino dal fondo della griglia (la banchina a
sei voxel e il pianerottolo della scala della metropolitana «non si raggiungevano»), e il segmento di una scala che passa uno strato, senza passaggi
suoi, era un errore; il set non aveva masse di prova sue.

## Decisione

1. **Il campo**: il set del sottosuolo sta nel modulo `data` del set dell'ambientazione, accanto a `bricks`, nel campo `under`: lo stesso
   `BrickSetSpec` con `layer: "under"` (`BRICK_LAYERS`; assente, la superficie). Un modulo, due cartelle di programmi: `bricks/` per la superficie,
   `under/` per il sottosuolo, nessun nome in comune. Il modulo resta autosufficiente (regola 5): portato in un altro universo porta anche il
   suo sottosuolo.
2. **Le lettere e i tag**: i ruoli di un tassello del sottosuolo sono le lettere della **massa del sottosuolo** (`UNDER_ROLES`: terra, cantina,
   fogna, tombino, galleria, binario della stazione, banchina e i due vani di ogni scala); alcune sono lettere della superficie con un altro senso, e
   lo strato del set dice quale tabella vale. I tag nuovi (`UNDER_TAGS`: `earth`, `cellar`, `sewer`, `manhole`, `tunnel`, `station`,
   `platform`) valgono solo nel sottosuolo; le famiglie bastano (`room`, `corridor`, `core`, `air` per la terra).
3. **Il validatore** (`brickSetErrors(raw, layer)`, `underSetErrors`): il campo decide lo strato in cui si leggono i tasselli e il set deve dire
   lo stesso; `under` solo in un modulo `data`, accanto a `bricks`, dello stesso `setting`; `bricks` è sempre la superficie. Un sottosuolo che non
   regge non toglie la superficie: `brickModules` lo lascia fuori, i complessi restano.
4. **Il collaudo dai pavimenti dei passaggi**: `walkIn` ha `fromFloors`, che fa raggiunti, come quelli del fondo, i pavimenti da cui il cammino
   parte (`bodyGround`, `groundOfForm` con `from`); `walkBrick` lo usa sempre (dalla bocca di un passaggio, qualunque sia la sua altezza) e così
   `compareWalk` dove la massa di prova lo chiede. Un segmento di scala con la tromba e senza passaggi suoi si collauda **solo impilato**
   (`stackedOnly`): da solo non dice niente, e `proveSet` vuole una massa di prova che lo impili.
5. **Le masse di prova del sottosuolo** (`underTestMassings`, scelte dai tasselli per le lettere della massa, non per nome, la terra attorno): la
   cantina sotto il nucleo (il piede della scala e due cantine dietro la sua porta), la fogna con la scala di servizio e il tombino, la scala della
   metropolitana dalla banchina al segmento sotto la bocca, col binario della stazione e le gallerie. Una rete di cui il set non ha nessuna lettera
   non si prova.
6. **Il seme**: `bricks.neapolis` porta il set di T598 (35 tasselli, costruttori in `tools/bricks/under.ts`, i programmi scritti da `seme.ts`);
   D1 A: la banchina sta un gradino sopra il letto del binario nel piano di 32 voxel. `aurora` e lo steampunk non ne hanno (U4).
7. **Fuori da qui**: il complesso non tesse ancora il sottosuolo (`complexModules`, le forme e `buildComplex` lo ignorano: U2, T612), e ai client
   il campo e i programmi `under/` non arrivano (regola 8f: li nominerà U2 quando il client li tesse). Kernel 0.12.18: un campo facoltativo nuovo e
   un'opzione del cammino; gli universi del contratto 0.12 restano buoni.

## Conseguenze

- Il collaudo del set del sottosuolo passa intero: ogni tassello dai suoi passaggi, le tre masse di prova con grafo e cammino d'accordo (0,3 s).
- Il manifest di `bricks.neapolis` cambia: la chiave delle forme dei complessi di `neapolis` cambia con lui, e i complessi si rifanno una volta.
- U2 legge il set dal modulo (`brickModules(...).under`) e ne tesse il sottosuolo; i giunti, la massa del sottosuolo come programma, la regola
  delle cantine e il cammino sui voxel uniti sono suoi.
- I test: `tests/sottosuolo.test.ts`.
