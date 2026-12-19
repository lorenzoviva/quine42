# La sede delle reti nei luoghi nel browser (T730, C8 della catena delle scale)

Data: 2026-12-19 · kernel 0.14.14 · Decisione: [ADR-0392](../../../docs/adr/0392-la-sede-nei-luoghi-il-distretto-e-i-fronti.md) ·
Dettagli: [`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md) · Studio:
[`docs/design/catena-delle-scale.md`](../../../docs/design/catena-delle-scale.md) §§ 6.1, 8.2

Il «Fatto quando» di T730 chiede **due schede in multigiocatore su un universo nuovo moderno e collinare: strade doppie continue fra
luoghi, marciapiedi, incroci, ponti sui fiumi**, e le schermate per il punto di controllo dell'autore. Qui ci sono le schermate, ciò che si
è misurato dalle due schede e il difetto che la prova ha trovato (corretto nello stesso task).

## L'universo della prova

Nessun universo ha ancora i suoi tipi di rete (li scriverà la Genesi delle reti, C10), quindi l'universo è preparato a mano, senza
chiamate: un **clone di `neapolis`** della run 4 (la libreria moderna del Concilio: ambienti, quartieri, complessi, nomi, persone), su cui
[`prepara.mjs`](prepara.mjs) fa **un mondo nuovo sulla stessa libreria**:

- toglie i luoghi, lo stato, i viandanti, le promesse e ciò che è stato detto; lascia la libreria e la riserva;
- accende l'idrografia (`nature.hydro`, come la scrive una Genesi di oggi) e i complessi; il rilievo è quello collinare di `neapolis`;
- allarga a cinque luoghi per cinque le città dell'atlante (il Centro Storico in -3,0, il Borgo Fornaci in 3,0, il Cantiere di Piazza
  Garibaldi, gli Orti di Porta Verde) e dà al quartiere `centro` la griglia fitta (`grid: "every"`); gli altri abitati la rada;
- scrive due tipi di rete: `net.maestra` (fra le contrade, sezione `highroad`) e `net.via` (la griglia delle città, sezione `street`: due
  marciapiedi di due caselle e una carreggiata di quattro), coi terreni della sua tavolozza (l'asfalto `a`, il marciapiede `p`).

```sh
git clone <…>/beta-run-4/universes/neapolis universes/reti-citta     # una copia: prepara.mjs la cambia sul posto
git -C universes/reti-citta remote remove origin
node lab/banco/reti-luoghi/prepara.mjs universes/reti-citta --partita multiplayer
npx vite-node lab/scripts/reti-luoghi.ts -- universes/reti-citta --centro 0,0 --raggio 6   # la carta, senza browser
```

La carta di [`carta-0-0.txt`](carta-0-0.txt) (169 luoghi attorno alla partenza, pianificati come la generazione differita): **nessuna casella
di sede che non continua oltre il bordo** (3455 di bordo), 72 tratte su 98 fatte, le 9 che stanno intere nel quadrato percorse da un corpo,
1796 caselle di ponte, 35 complessi di un lotto, 7 piazze e 5 parchi; **36 luoghi abitati in città, tutti su una via**. Nessun blocco del
distretto qui: il Centro Storico ha la griglia fitta (un complesso per isolato), e nel Borgo le celle fra le linee rade hanno una maestra
dentro o un luogo che non è un isolato; i blocchi li provano i test (`tests/reti-distretto.test.ts`).

## La prova nel browser

Il server di sviluppo nel turno `browser` (`node node_modules/vite/bin/vite.js --port 4873 --strictPort`: `vite preview` non aggancia il
canale delle sessioni), due schede di Claude in Chrome: `?skip&offline&universo=reti-citta&viandante=me` (il master) e
`&viandante=ospite`. Il mondo è un processo sul server; le schede ricevono le caselle e, nuove, le **quote appuntate delle sedi**
(`ChunkView.pins`).

- Il mondo parte e compone dodici luoghi attorno al master (nel Centro Storico, -2,2); **tutti e dodici hanno le quote delle sedi**, e
  sui bordi fra loro 278 caselle di sede, nessuna che si interrompa (né di casella né di quota).
- **Le due schede vedono lo stesso mondo**: per ognuno dei dodici luoghi le caselle, le quote appuntate e il livello di ogni casella
  (`groundAt`) hanno la stessa impronta nella scheda del master e in quella dell'ospite.
- **Si cammina sulle vie**: l'ospite tiene premuto «destra» per tre secondi e percorre 21 caselle d'asfalto verso est, attraverso il bordo
  fra (-2,2) e (-1,2), senza che il server lo corregga; il master lo vede nello stesso punto (-6,2, 37,74), sulla quota della via (3
  livelli). Il master cammina fino al nodo (-18,36), l'incrocio di quattro luoghi.
- **I complessi danno sulla via**: i due tessuti in vista portano `~wff` nell'id della forma (lati e angoli tutti su una via): l'anello non
  si disegna, l'edificio sta sul marciapiede.
- Errori nella console: nessuno del gioco (solo messaggi dell'estensione del browser).
- La luce: il giorno del mondo era al tramonto e poi alla notte; per le schermate le due schede tengono la luce del giorno solo nel
  disegno (`daylight` dello specchio dalla console), niente che il mondo salvi. La camera del master (che ha l'orbita libera) è
  allontanata e alzata dalla console (`view.distance`, `view.pitch`).

| Schermata | Scheda | Che cosa |
|---|---|---|
| [`browser/ponte-dall-alto.jpg`](browser/ponte-dall-alto.jpg) | master | il Centro Storico dall'alto: le carreggiate d'asfalto, i marciapiedi chiari lungo ogni via, i complessi negli isolati (i palazzi di mattoni e d'intonaco), i laghi dell'idrografia in due luoghi senza edifici, e il **ponte** (le tavole marroni) dove la via nord passa il fiume, col master sopra |
| [`browser/due-schede-sul-ponte.jpg`](browser/due-schede-sul-ponte.jpg) | ospite | la stessa via vista dalla camera del giocatore: i due viandanti sul ponte, il fiume dietro, l'asfalto e i marciapiedi attorno |
| [`browser/incrocio.jpg`](browser/incrocio.jpg) | master | l'**incrocio** del nodo (-18,36): le due vie doppie che si incrociano, i marciapiedi ai quattro angoli, i laghi a nord, i complessi a sud, l'ospite più a est sulla stessa via |

## Il difetto trovato e corretto

In (-2,2) un fiume entra da nord e corre verso ovest **tutto dentro la fascia** delle due vie (le prime quattro righe e le prime quattro
colonne del luogo). Il grafo dà un ponte solo dove l'acqua sta dai due lati del confine (lì c'era, cinque caselle sulla via nord e cinque
sulla via ovest); il resto della fascia era una riva, e la sede ci scriveva sopra l'asfalto e il marciapiede: **il fiume spariva per un
luogo** e i due ponti sembravano passare sul niente. Ora una fascia che si cammina, sopra l'acqua della bozza, è il **terreno ponte**
(`seatGround`): la via passa sul fiume su tavole, alla quota del profilo. Un ponte allora può cominciare a metà via (sopra l'acqua di un
lato solo): i test confrontano il terreno ai due lati di un bordo tranne che per il ponte, la quota sempre.

## Che cosa non è provato qui

- Il Borgo Fornaci (la griglia rada) e i blocchi del distretto nel browser; il Far West e l'arcipelago nel browser (sono nei test).
- I luoghi di città senza edifici del Borgo (`_` nella carta) non sono un difetto della sede: piazze e parchi del distretto, la regione del
  parco, i luoghi troppo vicini alla partenza per un complesso, tre lotti sull'acqua rifiutati, e l'ambiente «quartiere-condomini» di
  questa libreria che su queste bozze non posa lotti.
- Un universo coi tipi scritti dalla Genesi (C10), e quindi il Cartografo che scrive ambienti per l'isolato.
- I posti sul marciapiede (C9): le vie sono nude.
