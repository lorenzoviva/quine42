# ADR-0394 — L'arredo per unità, le zone e le famiglie nelle abitazioni

Data: 2026-12-19 · Stato: accettato (task T727 del backlog, tappa C5 della catena delle scale) · Completa: ADR-0391 (il set veste la
planimetria), ADR-0389 (i mobili delle stanze per funzione), ADR-0358 (un mobile non chiude una porta), ADR-0362 (l'arredo dei complessi),
ADR-0368 (le cantine grandi e arredate), ADR-0348 (la riserva a nuclei), ADR-0364 (i mezzi della libreria)

## Contesto

Con ADR-0391 i complessi sono vestiti sulla loro planimetria: ogni abitazione ha cucina, bagno e camera, le botteghe, i box, l'androne e i
camerini sono stanze della planimetria. L'arredo però leggeva ancora il mondo di prima: il record dava all'androne la funzione `entrance`
e nessuna al box, ai camerini e ai distributori; le porte si cercavano nei voxel (ADR-0358); restava il ripiego di ADR-0362 che dava una
funzione alle celle di corridoio, che dopo ADR-0391 non ci sono più; il bagno restava sgombro apposta, perché nessuna libreria aveva un
mobile da bagno; le famiglie della riserva stavano «nel luogo», non in una casa. Lo studio
([`catena-delle-scale.md`](../design/catena-delle-scale.md) §§ 4.6, 4.8, 8.2 riga C5) chiede l'arredo per unità, le **zone**, la guardia dalle
porte della planimetria, la cantina come stanza della sua unità, un nucleo in un'abitazione con la sua porta, il mezzo nel box, e un genere
del direttore per «una funzione usata senza mobili».

## Decisione

1. **Le funzioni della planimetria sono funzioni delle stanze** (`ROOM_USES` += `hall`, `garage`, `fitting`, `vending`; `PLAN_USES` è lo
   stesso asse). Il record di un complesso vestito sulla planimetria (`withPlan`) dà a ogni stanza la sua funzione, l'androne compreso.
   Una regola che non nomina una funzione (lo Scenografo, «ogni stanza») non prende mai l'androne, il box, i camerini e i distributori
   (`NAMED_ONLY`): il box resta al mezzo, l'androne è un passaggio.
2. **Le regole per unità e per zona** (`InteriorRule.unit`, `InteriorRule.zone`): una regola può dire che cosa è l'unità della stanza
   (`UnitKind`: il bagno di casa e quello della camera d'ostello sono due regole) e una zona. Il kernel le legge dalla planimetria
   (`planUnits`, `RoomsOf.unitOf`); **la cantina è una stanza della sua unità**: quella da cui scende la sua scala, o la prima unità del suo
   edificio a terra che non è una parte comune.
3. **Le zone** (`ZONE_KINDS`: `fitting` i camerini, `till` la cassa, `vending` un distributore, `kitchenette` l'angolo cottura, `closet` lo
   sgabuzzino a muro): ciò che è più piccolo di un vano è arredo, mai muri. Il tipo di unità dice le sue (`units[].zones`: quale, nella prima
   stanza di quale funzione, vicino alla porta o in fondo); senza, il kernel dà la cassa a una bottega (`KIND_ZONES`). `planZones` le posa
   sulla planimetria (il vano della stanza da cui si entra o il più lontano, contro un muro che non è una porta né aperto sul resto della
   stanza) e la forma le porta in `PlanInfo.zones`. Nell'arredo una zona è una striscia di mezzo vano contro il suo muro, una stanza a sé
   piccola della stessa funzione e unità (`RoomsOf.zoneOf`), arredata solo da una regola che la nomina; i suoi mobili stanno nella striscia
   e quelli della stanza fuori. Una zona che nessuna regola nomina è il pavimento della sua stanza. Nel seme: la cassa delle botteghe, dei
   negozi di vestiti, delle officine e delle sale; lo sgabuzzino in fondo alla camera da affittare.
4. **La guardia dalle porte della planimetria** (`doorColumns`, `InteriorBuilding.doorsAt`): in un complesso le colonne che restano libere
   sono quelle che la planimetria dice, su ognuno dei due vani che una porta unisce, profonde una casella dal muro, larghe la porta e un corpo
   per parte dove la porta sta sul lato (`off`), più ciò che l'anta spazza; la lettura dei voxel di ADR-0358 resta per gli edifici senza
   planimetria e per le cantine.
5. **Il ripiego delle celle di ADR-0362 è tolto**: `furnishingRooms` sono le stanze del record, cioè della planimetria.
6. **Le regole del kernel per le funzioni nuove** (`complexSeedInterior`): il bagno coi pezzi da bagno (`BATH_WORDS`), i camerini
   (`FITTING_WORDS`), i distributori (`VENDING_WORDS`), le zone coi loro pezzi (la cassa col registratore e il banco, l'angolo cottura col
   fornello e la credenza, lo sgabuzzino con l'armadio o lo scaffale), il divano per primo nel salone (un salone di un vano tiene un mobile
   solo). `ESSENTIAL_FURNITURE` vale anche per bagno, camerini e distributori (e il divano del salone): la regola del kernel passa davanti a «ogni
   stanza» dello Scenografo, e nelle sue regole di quelle funzioni il mobile della libreria viene **per primo** (in una stanza di un vano ne
   sta uno); le parti di un modello (`part-*`) che una sua regola nomina non si posano (la run 4 aveva le ante di prova nei bagni). Senza quei pezzi nella libreria il bagno resta com'era, e la chiave della forma non cambia.
7. **Il genere «una funzione usata senza mobili»** (T711 esteso, non duplicato): i tipi `bath`, `sofa`, `fitting`, `vending` di
   `FURNITURE_KINDS` sono chiesti dal direttore della libreria (genere `furniture`) solo dove i tipi di unità dei complessi del mondo usano
   quella funzione (`FurnitureKind.used`, `usedFunctions` dalle lettere e dalle zone dei tipi di unità).
8. **Le famiglie nelle abitazioni** (`src/kernel/homes.ts`): chi abita un luogo di un complesso vive in una casa della planimetria con la
   sua porta (`homeUnits`: le abitazioni con un ingresso e una porta della planimetria su di esso, a terra prima, poi le camere da affittare;
   `homeUnitOf`: una casa sua per ogni luogo del blocco, per l'ordine del luogo nel blocco, finché ce ne sono). `Kernel.homePoints` (porta
   `NpcHost.homePoints`) dà i punti del suo pavimento a terra, o, per una casa di sopra, dell'androne o della sala del suo edificio (`wayHome`):
   le persone non salgono ancora ai piani. Non si salva niente: la casa si ricava dalla planimetria e dal luogo, uguale su ogni macchina.
9. **Il mezzo nel box** (`garageSpots`, `Kernel.parkGarages` in `syncFitted`): in ognuno dei primi `GARAGES_PARKED` box a terra di un
   complesso pronto, un mezzo di terra della libreria il cui corpo ci sta (`Kernel.GARAGE_BODY`), dal seme del mondo e dal box, in mezzo ai
   suoi vani con la prua verso la sua porta, al suo ormeggio come un mezzo del luogo (`berths`); una volta sola per box (origine
   `<edificio>#garage<unità>`). Una libreria senza un mezzo così lascia il box vuoto: una mancanza per il Carrozziere.
10. **Le versioni**: `COMPLEX_VERSION` 16 (il record e le zone cambiano, i voxel no), `FURNISHING` 8, `INTERIOR_LIMITS.rules` 24 (le regole
    del kernel per funzione e per zona), kernel 0.14.16: gli universi della stessa `0.14` restano buoni.

## Conseguenze

- Su una libreria con una vasca, un divano, un camerino e un registratore, i complessi di `neapolis` hanno la vasca nei bagni, il divano
  nei saloni, il camerino nei camerini, il registratore nella cassa delle botteghe (`tests/arredo-unita.test.ts`).
- Le porte della planimetria tengono libero quanto la lettura dei voxel di ADR-0358 (il muro, la casella davanti e un corpo, 20 voxel dal
  confine dei vani, 26 nel mezzo della porta per chi sta una casella oltre): in una stanza di un vano sta un mobile di una casella, non una credenza. Nella copia di `neapolis` arricchita offline il
  blocco ha la vasca in 19 bagni su 21 e il divano in 5 saloni su 12 (i saloni sono spesso la stanza della porta di casa).
- Le persone di un'abitazione al piano di sopra aspettano nell'androne: salire ai piani è un passo a parte (le vie a caselle attraverso le
  scale dei complessi).
- Lo Scenografo non conosce ancora `unit` e `zone` nel suo schema: le sue regole valgono come prima, le zone le arreda il kernel.
- Sicurezza: nessuna superficie nuova (dati della planimetria, regole lette entro i loro tetti, niente sul filo né in Lua).
