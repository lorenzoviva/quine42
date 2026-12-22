# Le reti aeree e la prova della primitiva (T740, C18 della catena delle scale)

Data: 2026-12-23 · kernel 0.14.26 · Decisione:
[ADR-0405](../../../docs/adr/0405-le-reti-aeree-campate-sostegni-sul-ciglio-e-la-prova-della-primitiva.md) · Dettagli:
[`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md#le-reti-aeree) · Studio:
[`docs/design/catena-delle-scale.md`](../../../docs/design/catena-delle-scale.md) §§ 6.3, 8.2

Il «Fatto quando» di T740 chiede una linea di tralicci su otto luoghi e, **su una copia di `sidera`** (la terra vista), di entrare in una
bocca pneumatica e uscire da un'altra, coi tubi scritti come un modulo dell'universo coi soli tre livelli della primitiva; nel browser i
tralicci e i tubi sospesi e il viaggio. Qui ci sono il modulo, l'universo della prova, la misura in Node e ciò che si è visto.

## Il modulo dei tubi pneumatici

[`tubi/modules/`](tubi/modules/) è ciò che un universo riceve, e basta: nessun file del kernel nomina i tubi (lo controlla
`tests/reti-aeree.test.ts`).

- [`net.tubi`](tubi/modules/net.tubi/manifest.json): un tipo di rete come dati (livello 1 della primitiva): `above` a dodici livelli
  (tre caselle) dal suolo, la griglia dei distretti abitati, la sezione `tube`, un sostegno ogni sei caselle, il posto `pole` della bocca
  ai piedi di ogni sostegno.
- [`tubi.bocca`](tubi/modules/tubi.bocca/): la bocca, un modulo fatto per quel posto (`spot`), con l'azione «Entra nel tubo» e il suo
  [`logic.lua`](tubi/modules/tubi.bocca/logic.lua) (livello 3): `world.net_near` trova il tubo sopra la bocca, `world.net_route` la via
  lungo i tubi fino alle altre bocche (non quelle a meno di otto caselle), `world.net_ride` il viaggio, ogni volta verso la successiva.
  Il kernel porta il corpo alla quota del tubo e lo posa a terra all'arrivo.

## L'universo della prova

Una copia di `sidera` della run 4 (107 luoghi pianificati dal Concilio: la terra vista), su cui [`prepara.mjs`](prepara.mjs) lascia
tutto com'è e scrive a mano la maestra e la via della prova di T733 e i due moduli dei tubi. Il nome dell'universo resta quello che ha.

```sh
git clone <…>/beta-run-4/universes/sidera universes/sidera-tubi
git -C universes/sidera-tubi remote remove origin
node lab/banco/reti-aeree/prepara.mjs universes/sidera-tubi --partita single --giorno 120
```

## La misura in Node

`npx vite-node lab/scripts/reti-aeree.ts -- universes/sidera-tubi --json lab/banco/reti-aeree/misure.json` apre la copia come la prende
il browser e **non la scrive**: rileva la terra vista, fa decidere alla scala i cantieri, fa avanzare le fasi, conta sostegni e tubi,
trova le bocche e fa entrare il viandante in ognuna ([`misure.json`](misure.json)).

| | `sidera` (107 luoghi di prima) |
|---|---|
| cantieri | **51**: 32 dei tubi, 11 della maestra, 8 della via; 80 luoghi rivisti |
| fasi: transenne · fondo · sede · finito | sostegni 0 · **89** · 89 · 89; caselle di tubo 0 · 0 · **1108** · 1108 |
| caselle cambiate (di tutte le reti) | 0 · 326 · 1679 · 1679, tutte di un cantiere |
| sostegni su terra non libera · campate a meno di 4 livelli dal suolo | **0 · 0** |
| bocche | 9 |
| viaggi | da −86,−17 a −61,−18 (26 caselle) e da −80,−17 a −61,−18 (20 caselle), fino a 14 livelli da terra, l'arrivo accanto a un'altra bocca |
| costruito toccato · guasti | **nessuno · nessuno** |

## La linea di tralicci

`tests/reti-aeree.test.ts`, sul mondo delle colline del seme 1337 con l'elettrodotto del seme di `neapolis`: la fila −3 delle contrade
dà 13 confini e 22 luoghi; 444 caselle di campata, tutte almeno 4 livelli sopra il suolo e uguali dalle due parti del confine; 24 sostegni
ogni nove caselle del mondo, 12 tralicci a due gambe, muri a terra; 397 caselle sotto le campate che un corpo attraversa.

## La prova nel browser

Il server di sviluppo nel turno `browser` (`node node_modules/vite/bin/vite.js --port 4891 --strictPort`), una scheda di Claude in
Chrome su `?skip&offline&universo=sidera-tubi`, il viandante portato fra le bocche di ovest spostando il tappeto. Vedi la sezione
«Ciò che si è visto» qui sotto e le schermate in [`browser/`](browser/).

### Ciò che si è visto

La scheda è in partita da soli: il mondo gira nella pagina, che in secondo piano va lenta. Per non aspettare quattro giorni del mondo,
i cantieri dei luoghi attorno sono stati decisi dalla console (`quine.decideWorks`, ciò che il mondo fa nelle pause: 17 cantieri, 10 dei
tubi), le fasi fatte avanzare un giorno alla volta (`quine.time += quine.daySeconds()` e `advanceWorks`) e i luoghi accanto posati con
`planAhead`; di notte la luce del giorno solo nel disegno (`quine.daylight = () => 1`). Niente di questo si salva diversamente dal mondo.

1. [Le transenne](browser/1-transenne.jpg) della prima fase, a sinistra, sulle fasce dei cantieri.
2. [La scena nera](browser/2-scena-nera-prima-della-correzione.jpg): appena i sostegni sono entrati in vista. Il difetto già visto in
   T733: il colore nuovo del ferro (`IRON`) non era nella tavola `rgb` che il terreno passa al worker. Corretto (`src/render/terrain.ts`).
3. [I sostegni al fondo](browser/3-sostegni-al-fondo.jpg): due pali ai lati della via (la fase 2), nessun tubo ancora.
4. [I tubi alla sede](browser/4-tubi-alla-sede.jpg): le campate sospese lungo il confine, i sostegni coi loro bracci; sotto, la via e il
   prato del luogo come erano.
5. [La bocca](browser/5-bocca-entra-nel-tubo.jpg): il piedistallo d'ottone ai piedi del sostegno; `E` apre «Bocca pneumatica —
   marciapiede» con «Entra nel tubo».
6. [Nel tubo](browser/6-nel-tubo.jpg): «Lo sportello si chiude alle tue spalle…»; la camera sale col viandante, che viaggia dentro il tubo
   da −84 verso −60.
7. [L'arrivo](browser/7-arrivo-altra-bocca.jpg): il viandante è a terra a −60,5, −17,5, libero, a una casella dall'altra bocca (la sua `E`
   già accesa). Nessun errore del gioco in console.

Non provato nel browser: il multigiocatore (le campate e i sostegni vanno sul filo, `s` e `m`, provati solo nel test), le fasi lasciate
all'orologio del mondo, l'elettrodotto (provato nel test, non disegnato).
