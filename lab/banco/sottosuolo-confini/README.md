# Il sottosuolo lungo i confini nel browser (T735, C13 della catena delle scale)

Data: 2026-12-22 · kernel 0.14.26 · Decisione: [ADR-0404](../../../docs/adr/0404-il-sottosuolo-lungo-i-confini-fogne-metropolitana-stazioni-allacci.md) ·
Dettagli: [`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md#il-sottosuolo-lungo-i-confini) · Studio:
[`docs/design/reti-su-piu-blocchi.md`](../../../docs/design/reti-su-piu-blocchi.md) §§ 3.2, 5.5; [`docs/design/catena-delle-scale.md`](../../../docs/design/catena-delle-scale.md) § 8.2

Il «Fatto quando» di T735 chiede **due schede in multigiocatore: scendere in un complesso di un `neapolis` nuovo, arrivare alla fogna o
alla metropolitana e raggiungere una stazione a tre luoghi**. Qui ci sono le schermate, ciò che si è misurato e i due difetti che la
prova e la suite hanno trovato (corretti nello stesso task).

## L'universo della prova

Nessun universo sul disco ha tipi di rete sotto il suolo, quindi è preparato a mano, senza chiamate: un **clone di `neapolis`** della
run 4 su cui [`prepara.mjs`](prepara.mjs) fa un mondo nuovo sulla stessa libreria (come `lab/banco/reti-luoghi/prepara.mjs`): toglie i
luoghi, lo stato e i viandanti, accende l'idrografia e i complessi, allarga le città a cinque luoghi per cinque con una via a ogni
confine dei loro quartieri, e scrive i tipi che una Genesi di oggi scriverebbe per l'ambientazione: `net.street` (le vie, coi terreni
della sua tavolozza), `net.sewer` (`under`, `grid`, `sewer`, −7) e `net.metro` (`deep`, `line`, `subway` con `station`, −14).

```sh
git clone <…>/beta-run-4/universes/neapolis universes/sottosuolo-citta   # una copia: prepara.mjs la cambia sul posto
git -C universes/sottosuolo-citta remote remove origin
node lab/banco/sottosuolo-confini/prepara.mjs universes/sottosuolo-citta --partita multiplayer
npx vite-node lab/scripts/reti-sottosuolo.ts -- universes/sottosuolo-citta --centro 3,0 --raggio 3 --via   # la carta e il percorso, senza browser
```

## Le misure (senza browser)

`lab/scripts/reti-sottosuolo.ts` sui 49 luoghi attorno al Borgo Fornaci (3,0), seme 1337, pianificati come li pianifica la generazione
differita:

```
       0  1  2  3  4  5  6
  -3  Mc M4 F4 M4 M4 F2 F0
  -2  Fc M4 M2 M4 M4 Mc S4
  -1  M4 S2 M2 Mc M4 Mc M4
   0  M0 M2 M2 Mc S4 M4 M4
   1  M1 F4 Fc M4 M4 F4 F3
   2  F2 Fc Fc M4 Mc F3 F3
   3  F0 F2 F2 F2 M2 M0 F2
F fogna · M fogna e metropolitana · S bocca di una stazione; poi i tombini del luogo, o c un complesso con la cucitura accanto a una galleria
```

| Che cosa | Misura | Lo studio di T679 misurava |
|---|---|---|
| luoghi che una fogna attraversa in cui è scavata | **49 su 49 (100 %)**, 2560 caselle | 3-8 % (solo sotto un complesso) |
| luoghi che la metropolitana attraversa in cui è scavata | **31 su 31 (100 %)**, 1317 caselle | 3-8 % |
| tombini nelle vie | 150 | 0 fuori dai complessi |
| complessi con la cucitura della fogna accanto a una galleria | **10 su 10** | nessuna coppia di complessi unita |
| dal complesso di 3,0 a una banchina a tre luoghi | **80 caselle per 6 luoghi**, percorse dal kernel coi piedi sui pavimenti | impossibile |

Il percorso che lo script trova e il kernel cammina (`walkWay`): dalla cucitura del complesso di 3,0 (62,5 · 2,7, i piedi a −1,06) per
l'allaccio (62,1 → 63,1, quota −4) nella fogna sotto la via (63,0), a est fino a 108,0, a nord fino a 108,−18, a est fino a 115,−18,
il passaggio (115,−20), la scala (115,−21) e la banchina (119,−21, quota −10) della stazione del luogo 6,−2, la cui bocca ha i pozzi
in 113,−21 e 114,−21.

## Nel browser, su due schede

Server di sviluppo nel turno del browser (`node tools/pipeline/pipeline.mjs turno browser -- node node_modules/vite/bin/vite.js --port
4735 --strictPort`), `?skip&offline&universo=sottosuolo-citta&viandante=me` (il master) e `&viandante=ospite`. Il master parte accanto al
complesso (la sua posizione scritta in `world/players/me.json`: in molti il teleport non c'è). Si cammina tenendo i tasti dalla console
dello specchio (`k.input.setHeld`), come un giocatore: ogni passo lo controlla il server. Di notte le schermate tengono la luce del
giorno nel solo disegno (`k.daylight = () => 1`).

1. **Il master scende nel complesso**: sul marciapiede accanto al tombino del complesso di 3,0 il menu della casella dice «Apri il
   tombino e scendi» (`t:_climb`, 7,25 livelli); sceso, è nella fogna del complesso coi piedi a −0,94
   ([01](browser/01-master-sceso-dal-tombino-del-complesso.jpg)).
2. **L'allaccio**: dalla fogna del complesso per la cucitura e l'allaccio nella galleria sotto la via, i piedi a −1,00 (quota −4), senza
   un muro né un salto ([02](browser/02-master-nella-fogna-dopo-l-allaccio.jpg)). Lo specchio ha gli scavi del server: gli otto
   dell'allaccio (due per lato del complesso) arrivano col luogo qualche secondo dopo che la forma è pronta.
3. **Tre luoghi di fogna**: 60 caselle in 12 secondi, da 63,0 a 115,−17 attraverso i luoghi 3,0 · 4,0 · 5,0 · 6,0 · 6,−1, sempre sul
   pavimento della galleria (quota −4, −5, −3 dove la via sale) ([03](browser/03-master-nella-fogna-a-tre-luoghi.jpg)).
4. **La stazione**: il passaggio, la scala e la banchina del luogo 6,−2, a tre luoghi dal complesso: i piedi a −2,50 (quota −10), i
   binari con le traversine e la riga gialla sotto la banchina ([04](browser/04-master-sulla-banchina.jpg)).
5. **L'ospite** (un client sottile che non è il master) apre il tombino della galleria nella via (59,0: «Apri il tombino e scendi»,
   7 livelli), scende nella fogna ([05](browser/05-ospite-nella-fogna-dal-tombino-della-via.jpg)) e fa la stessa strada fino alla scala
   della stazione.
6. **Dalla strada**: dopo il riavvio i due sono in strada sopra la stazione (il rientro è sul suolo); la bocca si vede da sopra col suo
   parapetto, i tombini nella carreggiata ([07](browser/07-ospite-in-strada-la-bocca-e-i-tombini.jpg)); tutti e due scendono a piedi dai
   pozzi e dalla scala fino alla banchina.
7. **Le due schede vedono lo stesso mondo**: gli stessi scavi (`ChunkView.under`: gallerie, binari, banchine, tombini, allacci), e
   ognuno vede l'altro dov'è: l'ospite sulla scala a −1,75 e il master sulla banchina a −2,50
   ([08](browser/08-ospite-sulla-scala-vede-il-master-sulla-banchina.jpg), [09](browser/09-master-sulla-banchina-vede-l-ospite-sulla-scala.jpg)).
   Nessun errore dell'applicazione in console.

## Ciò che la prova ha trovato

- **Chi sta sotto il suolo si vedeva in strada.** Di un altro viandante il filo portava solo `x` e `y`: lo specchio lo disegnava alla
  quota del suolo, sopra la galleria, nascosto dal taglio ([06](browser/06-ospite-alla-stazione-prima-della-correzione.jpg): l'ospite è
  sulla scala, il master sulla banchina non si vede). Corretto: `OtherView.z`, l'altezza dei piedi quando non stanno sul suolo della
  loro casella, letta senza fidarsi (`readFeet`); vale anche per le cantine, i piani e gli impalcati. Il test:
  `tests/reti-sottosuolo-mondo.test.ts`, «in molti».
- **La metropolitana raddoppiava il suolo letto** (lo ha trovato la suite: tre Genesi offline di `moderno` e `steampunk` oltre il
  minuto). Per stare sotto le sedi di superficie chiedeva a ogni confine di ogni tracciato provato dove passano la strada maestra e la
  ferrovia, facendone tracciare le tratte tutt'attorno: 783 luoghi di suolo letti invece di 398 per i sedici luoghi attorno a chi arriva,
  1168 tick invece di 236. Corretto: un tipo sotto il suolo dal tracciato cercato **misura da solo** (400 luoghi, 146 tick), e dove
  una trincea profonda o un tunnel di superficie scava sopra una galleria, lì la galleria cede.

## Ciò che non si è visto

- Il vestito del set dell'universo: gli scavi li disegna il kernel coi suoi colori (ADR-0404, «Non fatto»).
- La risalita dalla bocca nel browser (la discesa sì; la risalita la percorre il test del mondo), e la metropolitana percorsa lungo i
  binari da una stazione all'altra: i treni sono di C15-C16.
- Un mondo col rilievo vero, dove una galleria di superficie taglia la linea: il caso è provato solo dal test puro.
