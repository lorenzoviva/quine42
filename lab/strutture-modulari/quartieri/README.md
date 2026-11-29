# I quartieri e i props dai tag (T595, M5)

Lo studio è [`docs/design/strutture-modulari.md`](../../../docs/design/strutture-modulari.md) (§ 11, M5), la decisione
[ADR-0302](../../../docs/adr/0302-i-quartieri-e-cio-che-cresce.md). Lo script:

```bash
npx vite-node lab/scripts/strutture-quartieri.ts -- --foto --json lab/strutture-modulari/quartieri/misure.json
```

Senza chiamate. Per ogni quartiere del seme (`quarters` dei moduli `bricks.*`) le masse del lotto di un luogo a quattro semi: le tipologie che
gli edifici hanno tirato contro i pesi del quartiere, e i lati fra due edifici accostati con la stessa tipologia (zero: un edificio non prende
mai la tipologia di un vicino se il quartiere ne ha un'altra). Poi il blocco di ogni ambientazione coi props dei tasselli vestiti: al posto dei
modelli approvati dall'Artista che un universo avrà, i modelli scritti a mano del seme della classe di ogni prop (l'albero, il cespuglio, il
mobile, l'edificio piccolo, la colonna, l'oggetto), quanti props per posto, quali varianti, il collaudo del seme. Le misure in `misure.json`.

Le foto (`foto/`): `<ambientazione>-props-prima-e-dopo.png`, lo stesso blocco con i props del set (a sinistra) e coi modelli (a destra). A
`aurora` i cubi su un bastone diventano gli alberi e i cespugli del seme; a `neapolis` la «transenna» bianca e rossa dei terrazzi (i pali dei
panni stesi) diventa, vano per vano, il filo dei panni o il lavatoio, e gli alberi dei cortili quello del seme.

Che cosa si è visto (29/11):

- **Le tipologie tirate** stanno vicine ai pesi (su pochi edifici: 7-20 a quartiere su quattro semi); a `neapolis` nel centro tufo e mattoni,
  nella periferia popolari, stecche, torri e villette; la regola dei vicini non lascia mai due palazzi accostati uguali (28 lati a quartiere).
- **I props**: 81-105 per blocco vestiti coi modelli, nessuno lasciato al set; il collaudo del seme regge (nessuna stanza a terra fuori). La
  prima prova senza il **grembiule** davanti al mezzo dei lati aperti lasciava fuori quattro stanze a terra a `neapolis` (un modello largo davanti
  alla porta di un vicino, che le facce del vano non vedono): da qui `PROP_APRON` e il ripiego del collaudo (i vani accanto a ciò che si perde
  tornano come il set li ha).
- **La misura del vano**: un albero della libreria entra in un vano di un piano (32 voxel), con la chioma ad altezza d'uomo fuori dal grembiule:
  è più piccolo del modello nel mondo. Un albero alto due piani, dove sopra c'è l'aria, è un passo che questa prova non ha fatto.
