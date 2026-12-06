# ADR-0359 — Nessun mobile in una porta né sulla casella davanti

Data: 2026-12-06 · Stato: accettato (task T681 del backlog) · Completa: ADR-0212 (la guardia degli interni), ADR-0214 (lo Scenografo e la via dei dati), ADR-0326 (l'arredo dei complessi senza lo Scenografo), ADR-0250 (la regola 10)

## Contesto

Nella prova della run 4 della beta, in neapolis, in uno dei dieci complessi visitati un mobile chiudeva una porta. Il piano dell'interno
(`interiorPlan`) teneva libera solo la porta d'ingresso (`frontDoor`, una per edificio, verso il davanti, e nel complesso una per ritaglio)
con la sua strada dritta, le scale e ciò che non è di una stanza; le altre porte le difendeva solo il cammino della guardia
(`InteriorGuard`), che vuole raggiunto ogni posto raggiunto prima. Un pezzo può stringere una porta fino alla larghezza di un corpo (il
cammino passa ancora), o chiuderla del tutto dove la stanza ha un'altra entrata. Misurato offline su undici complessi (lotti, villa, ogni
ambientazione): 15 mobili in una porta o sulla casella davanti, in 8 complessi; uno, un letto di steampunk, copriva 4 dei 12 voxel della porta
della camera.

## Decisione

1. **Il piano tiene ogni porta di ogni piano** (`keepDoors` in `src/kernel/interior.ts`): una porta è dove i centri del corpo di un piano
   passano un varco, una fila di centri di traverso lunga al più una porta meno un corpo (`DOOR_SPAN`, 1,25 caselle: le porte dei
   complessi sono 11 voxel a 16, quelle dello Scultore una casella o poco più), per un tratto lungo la via non più lungo di un muro di una
   casella e un corpo, aperto ai due capi su una stanza (centri più larghi del varco) o sull'aria ai piedi per più di un corpo (la strada,
   il cortile, una scala). Una nicchia, una stanza stretta chiusa in fondo (la cantina di una casella della villetta offline), un corridoio
   più lungo non sono porte: la prima prova, senza il tratto e i capi, toglieva ogni posto alla cantina stretta e alla casa di campagna. Si tiene tutta la larghezza della porta (un corpo per lato dai centri
   del varco) e una casella oltre il varco lungo la via, dai due lati: la porta e la casella davanti. Vale per ogni edificio arredato,
   i complessi, i lotti e le cantine, e per le porte che una variante, il sottosuolo o il pianerottolo aggiungono: il piano si misura sulla
   griglia finita, non sul registro.
2. **La guardia resta com'era**: il protetto toglie il posto al pezzo prima di ogni cammino (`p.free`), la guardia continua a volere ogni
   posto raggiunto.
3. **`FURNISHING` sale a 4** e il kernel a 0.13.41: un edificio arredato prima si rifà (i mobili vanno altrove); gli universi della stessa
   `0.13` restano buoni (un pezzo preso prima di T681 la cui chiave non c'è più resta nell'elenco `out` senza effetto).

## Conseguenze

- Sugli otto complessi del test: nessun mobile in una porta né davanti, con quasi tutti i mobili di prima (i pezzi trovano un altro posto);
  la prima prova, più larga, lo dava anche su un blocco per ambientazione e sulla torre di neapolis. Nel browser, sulla copia di neapolis della run 4: il blocco di `0,2` e i due lotti
  del centro, 69 mobili e 176 porte vicine, nessuna chiusa; il mobile in linea con una porta più vicino al muro sta a 22 voxel. `tests/arredo-porte.test.ts` arreda otto complessi su cui prima i mobili
  chiudevano porte e misura ogni pezzo contro le porte sulle linee fra i vani, sulla griglia tessuta.
- Le stanze piccole con più porte hanno meno posti per i mobili.
