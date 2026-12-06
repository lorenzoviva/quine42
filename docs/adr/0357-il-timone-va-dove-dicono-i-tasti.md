# ADR-0357 — Il timone va dove dicono i tasti

Data: 2026-12-06 · Stato: accettato (task T677 del backlog) · Estende: ADR-0227 (il veicolo come primitiva), ADR-0232 (in molti), ADR-0244 (ciò che sembra un veicolo si guida), ADR-0300 (la sella) · Riferimenti: ADR-0250 (regola 10)

## Contesto

Nella prova della run 4 della beta (5/12) l'autore ha trovato in `neapolis` uno slittino «con i comandi stranamente invertiti» e in
`thalassa` barche che «sembrano ruotare e basta». Due cause, entrambe del kernel:

1. **I tasti del timone erano relativi alla prua** (`helmOrders`): su spingeva avanti, giù indietro, sinistra girava la prua alla sua
   sinistra, qualunque fosse il verso del veicolo. Con la prua verso la camera (lo `heading` 0 guarda verso +y, il basso dello schermo) su
   portava lo slittino in giù e sinistra lo girava a destra dello schermo. In più i tasti arrivano al timone già girati dalla camera
   (`Input.isHeld` traduce lo schermo in direzioni del mondo, anche per il messaggio `keys` dei client): con la camera girata di mezzo giro
   su era «indietro». Il modello dello slittino invece è giusto: la sua punta sta verso y grande, come la prua delle navi.
2. **Il Lua del modulo può togliere tutta la spinta**: il barchino di `thalassa` tiene `power` 0 finché è ormeggiato (`on_spawn`,
   «Ormeggia al palo») e prendere il timone leva l'ancora; il giro non dipende dalla spinta, l'abbrivio sì, quindi chi governava lo girava
   su sé stesso e basta.

## Decisione

1. **I tasti dicono dove andare, come quando si cammina** (`helmOrders(held, heading)` in `src/kernel/vehicle.ts`): la direzione del mondo
   dei tasti premuti (anche in diagonale) è la rotta; la prua le gira incontro (`steer`, che si addolcisce entro `HELM_EASE`, 0,35 rad, e
   non la scavalca) e lo scafo va avanti al coseno dell'angolo, almeno a metà (`HELM_TURN_WAY`) mentre la rotta è di lato; da
   fermo, oltre `HELM_BEHIND` (120°), la rotta è dietro e lo scafo va indietro mentre la prua le gira incontro, come un carro che fa manovra;
   va indietro anche quando la prua ha urtato (`bumped`) e deve ancora girare (la barca con la prua sulla riva e la rotta di lato, che sul
   posto non gira: la prova nel browser lo ha mostrato); andando indietro continua così finché la rotta non è entro `HELM_KEEP` (45°) dalla
   prua, poi va avanti; una poppa che urta torna avanti; chi va già avanti gira andando avanti. `helmOrders` legge del veicolo solo il verso,
   l'abbrivio, gli ultimi ordini e se l'ultimo passo è stato fermato. Nessun tasto, nessun ordine. Vale per terra, acqua e vuoto, da soli e in molti (il server legge i tasti del client, già del
   mondo). `thrust` e `steer` restano relativi alla prua per Lua (`world.vehicle_set`) e nel componente.
2. **Chi tiene il timone ha sempre la spinta delle sue mani** (`HELM_POWER`, 0,4): `vehicleStep` usa `max(power, HELM_POWER)` quando c'è un
   timoniere; senza timoniere la `power` di Lua vale com'è. Lo slittino fuori dalla neve (0,2) va piano, mai fermo; l'ancora ferma ancora.
3. Kernel 0.13.40 (il contratto con gli universi non cambia: nessun formato, nessun dato su disco).

## Conseguenze

- «Avanti è avanti, a destra è a destra» qualunque sia il verso del veicolo e della camera; per tornare indietro si preme la direzione da cui
  si viene e lo scafo fa manovra; contro una riva, dove la manovra non sta, va dritto indietro (`hullFits` prova anche solo l'andare).
- Un modulo che vuole un veicolo fermo lo dice con l'ancora, non con la spinta; con un timoniere la spinta non scende sotto `HELM_POWER`.
- I test dei veicoli premono il tasto verso la prua invece di «su» (`tests/veicolo.test.ts` ha i due casi nuovi e la camera girata).
