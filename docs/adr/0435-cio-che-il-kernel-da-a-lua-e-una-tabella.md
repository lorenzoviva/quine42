# ADR-0435 — Ciò che il kernel dà a Lua è una tabella: copie vere, viste solo per ciò che si scrive, le liste vuote del magazzino, l'ordine di `pairs`, la scena dei casi

Data: 2026-12-25 · Stato: accettato · Applica: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) (K5 primitiva: `type` e le liste mentivano a chi scrive un modulo; K2 invariante: un magazzino non ferma il mondo) · Estende: [ADR-0421](0421-gli-eventi-in-ascolto-e-la-tabella-piana.md) (la tabella piana, che lì valeva per gli eventi), [ADR-0101](0101-il-confine-tra-js-e-lua.md) (il confine) · Tocca: [ADR-0138](0138-il-magazzino-dei-moduli-e-vite.md) (il magazzino), [ADR-0055](0055-semi-condivisi.md) (il determinismo), [ADR-0288](0288-la-natura-nella-bozza.md) (il generatore che non vedeva la natura), [ADR-0105](0105-i-limiti-dentro-la-sandbox.md) (il budget) · Riferimenti: [`lab/banco/ingegnere/README.md`](../../lab/banco/ingegnere/README.md), [`docs/architettura/lua-sandbox.md`](../architettura/lua-sandbox.md), la voce V-075 del [registro](../sicurezza/registro.md) (T804)

## Contesto

Il banco dell'Ingegnere (T787) ha trovato che tre difetti del kernel rompevano i moduli scritti bene.

- `type()` di un componente, di un valore del magazzino o di una lista di `world` diceva `"userdata"`. Chi controlla ciò che legge con
  `type(x) == "table"` buttava via i propri dati: 8 moduli su 10 di Fable, 4 su 10 di Sonnet, e diversi degli universi delle run
  (`if type(s.given) ~= "table" then s.given = {} end` a ogni azione).
- Una lista vuota messa nel magazzino tornava come un oggetto, e `#` restava 0 qualunque cosa vi si aggiungesse. Il torneo del banco la riempiva con
  `while #s.names < 4`: il ciclo non finiva, il kernel lo tagliava dopo due secondi, a ogni tick.
- Nel banco di prova dei casi `world.places` falliva, e l'Ingegnere non sapeva di poter dare a un caso un terreno e delle cose: la pesca non aveva acqua.

Guardando come la vista rispondeva ne sono venuti altri, della stessa famiglia: `pairs` su una lista dava `"0"`, `"1"` e `"length"`; `table.remove` e `t[#t] = nil`
non accorciavano; `t[17]` scritto in una tabella di Lua e riletto dal magazzino stava sotto 18; il campo `length` di un componente era la sua lunghezza.

## Decisione

1. **Una copia è una tabella vera; una vista resta solo dove si scrive nel mondo.** Tutto ciò che una funzione dell'`Host` restituisce attraversa come tabella piana
   (`flat`, ADR-0421), qualunque funzione sia: i valori del magazzino, le liste di `world`, un luogo, una via. Lo decide il confine in un punto (`hostFunctions`), non chi scrive la
   funzione, quindi una funzione nuova non può dare a Lua un oggetto vivo del kernel per distrazione. Fanno eccezione le due che sono il mondo (`LIVE`): **`ecs.get`**, dove
   sta lo stato, e **il tappeto**. Quelle restano viste, perché ciò che un modulo vi scrive deve scriversi.

2. **Per il codice dell'universo una vista è una tabella.** `type` della sandbox dice `"table"`, gli errori di Lua anche (`__name`), `next` la scorre. `#`, `ipairs`, `pairs` e le funzioni di
   `table` rispondono come su una tabella: una lista ha i suoi numeri e nient'altro, `pairs` salta ciò che è `nil`, togliere l'ultimo elemento accorcia. Una lista del kernel cresce ancora di un
   elemento alla volta (V-027), e i posti di un inventario restano anche vuoti: `slots[24] = nil` svuota un posto, non accorcia lo zaino.
   *Scartate*: tabelle vere anche per i componenti, copiate all'andata e riscritte al ritorno (due letture dello stesso componente non sarebbero più la stessa cosa, e il kernel non vedrebbe
   le scritture finché l'hook non finisce); una tabella vuota con la metatabella al posto dello userdata (più cara a ogni lettura, e `next` andrebbe comunque rifatto).

3. **Una tabella di Lua in JS** (`src/kernel/luatable.ts`, puro). Un numero che non è di una lista si scrive come lo scrive Lua, `{"[17]": …}`, anche su disco: `t[17]` e `t["17"]` sono
   due campi. `{}` resta `{}`: se sia una lista o no lo dice ciò che vi si mette, e un oggetto coi numeri 1, 2, 3… è una lista per `#` e per chi la mostra (un pannello).
   *Scartata*: scrivere `[]` per una tabella vuota. Un componente vuoto (`solid = {}`) è la forma più comune, e il kernel lo legge come oggetto.

4. **Ciò che era salvato si legge come prima.** Fino a 0.14.53 ciò che un modulo scriveva per numero attraverso una vista finiva sotto il testo del numero prima (`"16"` per 17). Dove c'è quello e
   non il numero di oggi, risponde ancora quello, nei componenti (`numberField`) e nelle copie del magazzino (una metatabella del preludio, solo su chi ha tali testi). Nessuna
   conversione: `"16"` può essere anche un testo vero (`given[tostring(user)]`, il caso più comune), e non c'è modo di distinguerli.

5. **L'ordine di `pairs` non viene dall'orologio.** Lua mescola nell'impronta dei testi il secondo in cui nasce: la stessa tabella si scorreva in un ordine diverso a ogni apertura del mondo. Con le viste non si
   vedeva, con le copie sì. La VM ora nasce con l'orologio fermo (`outOfTime`): due kernel, o due aperture, scorrono la stessa tabella nello stesso ordine. Vale anche per le tabelle dei moduli, dove il buco
   c'era già (ADR-0055).

6. **La lettura di un campo si fa sulla pila di Lua.** La stessa misura che la chiedeva ha mostrato che nove decimi del suo costo erano il modo in cui wasmoon chiama una funzione JS. `__index` della
   vista è ora una funzione C sola (`Crossing.index`): da 11 µs a poco più di 1.

7. **Ciò che C fa su una vista pesa sul budget** (`VIEW_WEIGHT`): `table.sort`, `insert`, `remove`, `concat`, `unpack`, `move` leggono e scrivono fuori dalla vista del contatore, e ordinare ventimila
   elementi di un componente fermava il mondo per sette secondi. Ora è un guasto; cinquemila si ordinano, in 0,6 secondi invece di 2,2.

8. **Un generatore che non vedeva la natura continua a non vederla.** Il seme fino a T541 leggeva `type(nature) == "table" and nature.geography`, sempre falso (ADR-0288). Un universo che ha
   riscritto il suo generatore da quello comincerebbe a vedere l'arcipelago e il rilievo vero, e il suolo si sposterebbe sotto i luoghi già posati. A chi ha quella riga il kernel non li dice (`blindToNature`).

9. **La scena dei casi.** Lo schema di un caso offre `terrain` (cinque righe di cinque codici) ed `entities` (un modulo, dove, coi suoi componenti), che `cleanCases` leggeva già; la richiesta dice i codici
   dei terreni e i moduli che il mondo ha. Il terreno c'è dal primo passo (`Kernel.layScene`: prima arrivava coi tick, e un pulsante premuto subito trovava il vuoto); uno che non è 5 × 5 si dice invece di
   cadere in silenzio. `world.places` nel mondo in miniatura, che non ha una bibbia, risponde: nessun luogo.

## Conseguenze

- **Versione**: `Z` (0.14.54). Nessuna primitiva nuova; `type`, `#` e `pairs` rispondono la verità dove mentivano, e ciò che è su disco si legge com'era.
- **Costo, misurato** (`lab/scripts/letture-da-lua.ts`, quattro giri alternati col codice di prima, mediane): un campo di un componente 11,3 → 1,3 µs; `ecs.get` con due campi 30 → 14; una lista di 16 letta tutta 208 → 47;
  `world.store_get` di sette campi 104 → 8, di 50 righe 1 560 → 76; `world.player_pos` 30 → 4,4; un tick del mondo del seme 1 160 → 940. In più costano solo `type` (0,25 → 0,38) e, entro il rumore, scrivere un campo (10,7 → 11,6).
  Il torneo del banco: un tick da 2 020 ms a 2.
- **I moduli degli universi già nati cambiano di comportamento, nel verso giusto**: quelli che azzeravano la propria memoria a ogni azione adesso ricordano. Nessuno di quelli letti sul disco (tutti gli universi delle
  run) si appoggiava a `"userdata"`; chi accetta tutti e due i tipi regge ancora.
- **L'Ingegnere**: il riferimento dice che un componente è una tabella viva e tutto il resto una copia; il divieto di `pairs` sui componenti cade; l'avviso del banco (`TRAPS`) perde la sua prima voce.
- **Che cosa resta**: in un componente una lista non prende un campo col nome né un indice lontano (cadono in silenzio, come prima: chi li vuole parte da `{}`). Un numero chiesto a una tabella che ha solo il testo del numero
  prima (`t[18]` dove c'è `t["17"]`) trova quello: è il prezzo del punto 4. `pairs` e le scritture su una vista passano ancora da wasmoon (10-20 µs l'una).
