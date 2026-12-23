# Il banco degli ipogei (T736)

La prova nel browser degli ipogei ([ADR-0406](../../../docs/adr/0406-gli-ipogei-miniere-e-dungeon-a-blocchi-su-piu-piani.md),
[`ipogei.md`](../../../docs/architettura/ipogei.md)): entrare dalla bocca in un dungeon di `aurora` e in una miniera di `orichalcum` e scendere
fino in fondo. Il 23/12/2026, kernel 0.14.28, sulle copie di `aurora` e `orichalcum` della run 4 (clonate nel worktree del task, gli originali
non toccati), `npm run build` e `vite preview` su una porta libera, `?skip&offline&universo=<nome>` (i modelli locali: nessuna chiamata).

Gli aiuti della console sono in [`browser.js`](browser.js): si copiano in `dist/t736.js` e si caricano con un tag `<script src>` (la CSP vieta
`eval`): `T736.bound()` (gli ipogei legati), `T736.mouth()` (la casella prima della bocca), `T736.way(goal, from)` (una via di casella in
casella entro un gradino, dagli strati di `PlaceUnder`), `T736.walk(way)` (il viandante lungo la via coi passi del kernel, `stepWanderer`),
`T736.go(x, y, f)`, `T736.where()`, `T736.keep()`, `T736.day()` (la luce del giorno nel solo disegno: niente si salva).

## Le cripte di aurora

- **Il legame**: alla prima apertura il kernel lega le cripte sotto la regione dell'atlante che le dice, «Castello di Rocca Bruna»
  (`castle-5`), su −7,−7 e −6,−7 (due blocchi), tre piani a −16, −24, −32 livelli; `world/delves.json` scritto e committato nella copia.
  I due luoghi, composti quando il viandante arriva, portano la firma (`plan.delve`), quattro strati sotto il suolo (8, 66, 77, 101 caselle
  scavate sul primo) e nessun lotto sopra la bocca.
- **La bocca** ([01](browser/01-cripte-la-bocca-e-la-colonna.jpg)): nella «Spianata dei Tornei» ai piedi del castello, due pozzi a cielo
  aperto (0 e −2 livelli, il prato a 2) col parapetto e la colonna della voce accanto alla casella prima della bocca.
- **La discesa**: dalla casella prima della bocca al primo piano nove gradini (2, 0, −2 … −16) col passo del kernel, senza fermarsi; poi
  diciassette caselle di corridoio fino alle torce ([02](browser/02-cripte-primo-piano-le-torce.jpg)); poi novantuno caselle dal primo al
  terzo piano per le scale e la galleria sotto il confine, fino ai sarcofagi del fondo ([03](browser/03-cripte-terzo-piano-i-sarcofagi.jpg):
  i piedi a −32 livelli, 8,5 caselle sotto il suolo). L'unico arresto: la casella di un sarcofago, solido, che la via di prova attraversava.
- **Il Lua**: accanto al sarcofago il menu dice «Apri», «Leggi l'iscrizione», «Esamina»; «Leggi l'iscrizione» risponde dal suo `logic.lua`
  («Le lettere sono consumate: resta soltanto un anno, e un fiore inciso.»).
- **Dopo il cambio di nome delle cose** (da `delve.*` a `object.*`, con l'origine `esempio` del seme, e la torcia con la barra fino a terra;
  le schermate 01-08 sono di prima): su una copia nuova di `aurora` lo stesso legame (il composto è deterministico), quindici cose nelle sale
  (nove `object.wall-torch`, sei `object.sarcophagus`), la colonna alla bocca; ottantotto caselle a piedi dalla bocca a una cripta del
  secondo piano coi sarcofagi e la torcia ([09](browser/09-cripte-secondo-piano-i-sarcofagi-e-la-torcia.jpg)).

## La miniera di orichalcum

- **Il legame**: sotto «Le Miniere di Brunasca» (la regione della promessa `promise-p3`, 15,15), un blocco, tre livelli a −17, −25, −33,
  due pozzi; il luogo è «Case Basse della Lanterna» (ambiente montagna). Il fianco del colle non c'era (il suolo non sale di quattro livelli
  in due gradini), quindi la bocca è quella di un lotto: due pozzi fra le rocce della montagna ([07](browser/07-miniera-la-bocca-fra-le-rocce.png)).
- **La discesa**: dieci gradini fino al primo livello (3, 1, −1 … −17; [08](browser/08-miniera-sulla-scala-della-bocca.jpg) sulla scala,
  col taglio del sotterraneo che apre lo scavo); la vena accanto ([04](browser/04-miniera-primo-livello-la-vena.jpg)): «Scava la vena» due
  volte, due pezzi di «Minerale grezzo» nell'inventario e `vein.left` da 3 a 1, dal suo `logic.lua`.
- **I pozzi**: accanto al buco il menu dice «Scendi nel pozzo con la scala a pioli»; la scalata porta il viandante da −17 a −25 al piede
  del pozzo ([05](browser/05-miniera-sceso-dal-pozzo-al-secondo-livello.jpg)), poi dal secondo pozzo a −33, il fondo, nove caselle sotto il
  suolo, coi pioli del pozzo accanto ([06](browser/06-miniera-terzo-livello-il-pozzo-coi-pioli.jpg)).

## Che cosa la prova ha trovato

- **La copertura dentro la bocca**: i sassi e i ciuffi del prato si disegnavano anche sui pozzi della bocca, nella buca. Corretto: niente
  copertura sui pozzi di una bocca e sulle caselle tenute davanti (`coverBare`, anche per le bocche delle stazioni di ADR-0404); dopo la
  correzione le caselle della bocca della miniera hanno copertura 0.
- Nessun errore dell'app nella console (solo quelli di un'estensione del browser).

## Che cosa non è provato

- Due schede in multigiocatore (il filo degli strati è provato nei test: `underView` e `readUnder` danno lo stesso `PlaceUnder`).
- Un mondo col rilievo vero e una bocca nel fianco di un colle vista nel browser (provata solo nei test puri, sui colli sintetici).
- La luce delle torce: sotto il suolo la scena è scura (il sole si attenua con la profondità) e le torce si vedono poco.
