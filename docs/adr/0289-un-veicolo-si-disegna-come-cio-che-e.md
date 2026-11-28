# ADR-0289 — Un veicolo si disegna come ciò che è: la classe del suo mezzo

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T573 (dalla run 3 della beta)
- **Estende**: ADR-0244 (ciò che sembra un veicolo si guida), ADR-0228 (lo Scultore delle navi), ADR-0216 (la rigenerazione dei modelli)

## Contesto

Nella run 3 l'autore ha «guidato un palazzo»: il «Gozzo tirato a secco» di `neapolis` aveva l'aspetto di una casa. La catena, letta dal git
della copia della run:

1. **20/11**, prima di T487: il Cartografo crea `obj.gozzo-tirato-a-secco` come cosa del mondo di classe `structure`, taglia grande; lo
   Scultore delle strutture (Argon) gli scolpisce una casa, voto 1.
2. **28/11, 12:49**: la riparazione di T487 (`repairVehicleClaims`) gli dà `vehicle` sull'acqua, ma tiene la classe: la regola era «una
   barca col modello già scolpito tiene il suo», e il modello c'era.
3. **28/11, 13:16**: la rigenerazione a1 (`--rigenera modelli`) prende la voce di classe `structure` e la fa riscolpire a Opus come «a
   building one enters», arredata dallo Scenografo (voto 2).
4. Nella run il kernel mette il gozzo in acqua (`vehicleSpot`) con la forma della casa: si sale a bordo e si guida un palazzo.

Non c'entrano il riuso di Jev (`model.reuse` offre solo la stessa classe, e `vessel` non è fra le classi che presta) né il riuso delle
strutture (solo le strutture dei piani). Il censimento degli universi a1 (`lab/scripts/veicoli-finti.ts --classi`) trova due veicoli con
un modello di un'altra classe: il gozzo di `neapolis` (una casa) e la chiatta di `orichalcum` (classe `object`, Flash-Lite, voto 5).

## Decisione

1. **Un veicolo del Concilio indossa solo un modello della classe del suo mezzo** (`vehicleWears`, `vehicleClassFor` in `src/kernel/vehicleclaim.ts`):
   sull'acqua solo `vessel`, il cui scafo lo Scultore delle navi controlla (linea, ponte dall'imbarco, timone); su terra e nel vuoto mai
   un edificio in cui si entra (`structure`, `building`). Il kernel non gli fa indossare un modello di un'altra classe anche se la libreria
   lo ha sotto il suo id (`Kernel.wears`, in `formFor` e nel ricarico che dà il modello atteso): veste il generico della sua classe. Un
   veicolo scritto a mano (senza un'origine del Concilio, `COUNCIL_ORIGINS`) indossa ciò che il suo autore gli ha dato, come la riparazione lo
   lascia: la barca dei test di T439 è di classe `object`.
2. **Lo Scultore lo rifà sotto lo stesso id**: il `ModelDirector` chiede un veicolo il cui modello è di un'altra classe come se mancasse,
   con la classe del mezzo; il modello nuovo sostituisce la voce (e il suo interno). La rigenerazione dei modelli fa lo stesso (`Wearer.vehicle`,
   `requestOf`, `regeneratedEntry`): niente «building one enters», niente interno.
3. **La riparazione dà la classe**: ogni modulo del Concilio con `vehicle` (riparato ora o prima) prende la classe del suo mezzo
   (`repairVehicleClaims → reclassed`, commit del kernel «riparazione: si disegnano come mezzi …»); una barca senza `vehicle` la prende
   insieme a `vehicle`, anche col modello scolpito. Ciò che è scritto a mano resta com'è.
4. **La Fucina** scrive la classe del mezzo per ogni veicolo (`vehicleClassFor`, prima solo `vessel` sull'acqua) e **il validatore** dei
   moduli forgiati rifiuta un veicolo di un'altra classe, col motivo.

## Conseguenze

- Il gozzo e la chiatta, aperti, sono barche (il generico `vessel`) finché lo Scultore non scolpisce la loro nave; il modello di prima
  resta nella libreria finché non è sostituito, senza che nessuno lo indossi.
- Una chiamata dello Scultore delle navi in più per ognuno dei due universi (o la rigenerazione:
  `npm run genera -- neapolis --rigenera modelli --tipi obj-gozzo-tirato-a-secco`, `npm run genera -- orichalcum --rigenera modelli --tipi
  obj-chiatta-a-vapore-della-d --classi object`).
- Il nome «tirato a secco» resta un veicolo: le sue azioni promettono il varo e i remi. Ciò che il nome dice solo decorazione
  («relitto», «arenato», «in secca») resta com'era in ADR-0244.
- Kernel 0.12.2, nessun contratto nuovo (i file di prima restano buoni, la riparazione li porta).
