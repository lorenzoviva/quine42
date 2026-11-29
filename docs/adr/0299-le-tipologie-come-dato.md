# ADR-0299 — Le tipologie come dato: i controlli del kernel, la prova misurata, quelle del seme con le note dell'autore

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T593 (M3 della catena delle strutture modulari, `docs/design/strutture-modulari.md` § 11; D2 A e D9 A di
  `docs/pipeline/domande/T568.md`; le note dell'autore del 29/11 in `docs/userchats/to-do-2026-11-29.md`)
- **Estende**: ADR-0297 (il complesso nel gioco), ADR-0295 (il set strutturale come modulo)

## Contesto

T592 ha messo le tipologie nel modulo del set (`typologies`) con un controllo della sola forma. La riga M3 voleva le tipologie come dato
controllato: le misure della coerenza della quinta prova (le finestre una sopra l'altra, il ritmo delle campate, una forma e un colore per
edificio) come soglie, e le tipologie del seme per ambientazione. Dopo le foto di T568 l'autore ha chiesto (29/11): a `neapolis` entrambe le
architetture, le palazzine di T568 e quelle di T543 (la tromba delle scale, il pian terreno che sembra di mattoni, «le facciate di marmo di Roma»),
con un tocco brutalista (cemento, asfalto, il grigio degli anni '90, colori più freddi); nel medievale e nello steampunk le scale dentro più che
fuori, nello steampunk la scala d'emergenza di ferro scuro sul mattonato e i soppalchi di metallo; la tipologia dica le funzioni delle sue stanze.

## Decisione

1. **La tipologia resta un dato del modulo** (D9: il pacchetto è un modulo trasportabile), non un file di `models/`: la riga M3 diceva
   `models/<tipologia>.json`, ma una tipologia vale solo col set e le masse accanto.
2. **I campi nuovi**, facoltativi (gli universi della 0.12 restano buoni): `stairwell` (la tromba delle scale vista da fuori: le finestre delle
   stanze, `strip` una feritoia vetrata a ogni piano che copre le aperture del nucleo, `blind`), `plinth: "brick"` (tutto il pian terreno di
   mattoni, coi giunti), `mezzanine` (`false`: le sue stanze non prendono il soppalco, una maschera morbida dell'onda), `rooms` (`{ ground, upper }`:
   le funzioni delle stanze al pian terreno e sopra, la più grande prima, le altre come l'ultima; un piano che non dice resta del kernel).
3. **I controlli del kernel in due passi.** I **dati** (`typologyErrors`, dentro `typologiesErrors`: nel validatore dei moduli e in
   `complexModules`): le finestre stanno nella loro parte di campata e nel piano, i balconi solo con la portafinestra, i pannelli col nastro, niente
   graticcio sul cemento, una bottega con le botteghe a terra, ciò che deve leggersi sul muro (telai, cornici, tetto, persiane, travi) mai una sua
   sfumatura (la distanza dei tre canali ≥ 64, il limite della misura stessa fra un colore e le sue sfumature), il muro non del colore del vetro, le
   sale pubbliche e le camere d'albergo solo dove l'edificio le ha. **La prova** (`proveTypology`): un edificio di 4 × 3 vani e tre piani con la
   tromba delle scale su un lato (`probeXml`), fatto dai passi del complesso nel set del modulo e misurato con la coerenza delle facciate della quinta
   prova, portata nel kernel (`src/kernel/coherence.ts`, `facadeCoherence`); le soglie (`TYPOLOGY_COHERENCE`): finestre allineate ≥ 85 %, campate a
   ritmo ≥ 60 % (non per una finestra ogni due campate), lati con un'apertura ≥ 80 %, al più due forme di finestra e quattro colori; sopra botteghe e
   pilotis dal primo piano, il nucleo a parte per il ritmo e le forme. La prova costa ~1,3 s: non sta nel validatore, la chiama chi scrive una
   tipologia (il Concilio con M5) e la suite per ogni tipologia del seme.
4. **Il seme con le note dell'autore** (`tools/bricks/`): `neapolis` dieci tipologie (le palazzine di T568 coi colori più freddi, quelle di T543
   col pian terreno di mattoni o sul bugnato di travertino e la tromba delle scale a vista, la stecca brutalista, le case popolari, la villetta e la
   torre), strade d'asfalto e cortili di cemento, le scale esterne dei cortili più rare; `aurora` le case con la scala dentro e al più un profferlo
   dove resta posto, la locanda con la taverna; lo steampunk la scala d'emergenza di ferro posata dalla massa contro due edifici di un blocco con la
   porta in cima (l'onda non la sparge più nei cortili: le sue file senza porta, notate da T592), i soppalchi di ferro più frequenti, l'albergo di
   mattoni gialli e ghisa. Nei nodi `one` di una massa, sotto la semantica del contratto, il `p` di una regola non pesa: decide il numero dei passi
   (le masse di T592 lo credevano un peso).
5. **Chi le scrive nel Concilio** (D2 A: l'Architetto le forme, l'Artista la tavolozza dalla sua guida) passa a M5, dove una regione chiede una
   tipologia che non c'è: lì la risposta passa da `typologyErrors` e `proveTypology`, e l'invalido torna col motivo (regola 2).
6. Kernel **0.12.11**; `COMPLEX_VERSION` 2 (le facciate cambiano: la cache delle forme rifà i complessi).

## Conseguenze

- Un universo nuovo ha quartieri più vari e più freddi a `neapolis`, quasi niente scale esterne ad `aurora` e nello steampunk, dove le scale
  d'emergenza stanno contro un edificio e portano a una porta. Un universo della 0.12 col modulo di prima resta com'era (i suoi file sono suoi).
- Le misure e le foto delle tre ambientazioni: `lab/strutture-modulari/tipologie/` (`npx vite-node lab/scripts/strutture-tipologie.ts -- --foto`).
- Sicurezza: nessuna superficie nuova (campi di manifest con la forma controllata; niente a Lua, al filo o al server).
