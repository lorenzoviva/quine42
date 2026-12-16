# La corrente e le barche dei fiumi (T705, ADR-0383)

Verifica nel browser del 16/12/2026, sulla build del branch `task/T705` (preview, `?offline`).

## Il mondo

Un universo nuovo delle colline fatto con la Genesi offline (`?offline&universo=prova-t705`, tema `medievale`, coi modelli locali:
«Il Regno di Valmora», `nature.hydro: true`, il primo foglio scritto). Il fiume più grande vicino alla partenza passa per i luoghi
(-5,2) e (-5,3) (portata ≈ 460, largo circa sette caselle): pianificati con `await k.planAhead(-5, 2)` e `(-5, 3)`.

## Che cosa si è visto

- **La corrente**: 262 caselle del fiume con la corrente (`k.currentAt`), verso ovest a 0,37-0,67 caselle al secondo; 260 abbastanza
  profonde per uno scafo (`k.shallowRiverAt` falso).
- **Il nuoto**: il viandante in acqua a (-74,5; 42,5), il tappeto fermo. Fermo, la corrente lo porta 0,55 caselle a ovest in un secondo;
  nuotando 0,7 s a favore fa 2,0 caselle, controcorrente 1,24: più piano, ma avanza (si esce sempre da una corrente).
  `browser/nuoto-nel-fiume.jpg`: il viandante nel fiume, le increspature che la corrente muove (`riverCurrentsInto`).
- **La barca**: `obj.barca` del seme (`vessel`, pescaggio basso) posata sul fiume largo (`vehicleSpotIn` le dà il posto). Senza nessuno a
  bordo resta all'ancora; a bordo, salpata l'ancora (`weigh`) e senza spinta, scende il fiume verso ovest: 1,9 caselle in 4 s; poi si ferma
  dove il fiume curva, perché lo scafo (2,5 × 6 caselle) lì non entra e la corrente non lo gira (nessun urto: la corrente non fa mai
  urtare uno scafo). `browser/barca-a-valle.jpg`.

## Come rifarlo

Dalla console (`window.quine` = `k`): `k.carpet().active = false` e il tappeto spostato sul punto (`ox`, `oy`, vedi
`docs/architettura/convalida-browser.md`); `k.input.setHeld('left'|'right', true)` per nuotare; la barca con
`k.spawnModuleEntity(k.modules.get('obj.barca'), x, y)`, poi `k.perform(id, 'board')` e `k.perform(id, 'weigh')`.
