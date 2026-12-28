# Il banco delle cose coi loro dati (T856, ADR-0467)

I mondi di `T743` si leggono soltanto. Il codice di prima e quello riscritto dall'Ingegnere sono in `orichalcum/` e `neapolis/`.

- Le copie: `cp -r <mondi-t743>/universes/{orichalcum,neapolis} lab/out/mondi/`, poi `npm run abbonamento -- --coda lab/out/mondi/.queue` in un'altra shell e
  `npm run genera -- <copia> --rigenera codice --moduli <id,…> --via coda --universi lab/out/mondi`. Mai le API.
- `npx vite-node lab/banco/cose-con-dati/esito.ts`: le quattro cose rigiocate nel kernel, prima e dopo.
- `node lab/banco/cose-con-dati/prepara.mjs`: le due copie in molti per il browser (`universes/t856-lanterna`, `universes/t856-armadietto`), col server di sviluppo (la preview non ha i mondi).

**28/12/2026**, cinque chiamate a Opus 5.5 dalla coda, tutte valide alla prima:

| Modulo | Tempo | Che cosa ha fatto |
|---|---:|---|
| lanterna da minatore (`orichalcum`), primo giro | 26 s | l'olio sulla lanterna; un richiamo solo, a olio finito: la barra ferma, e la luce spenta a chi la riceve |
| la stessa, coll'esempio del riferimento più chiaro | 27 s | un richiamo al minuto che riscrive barra e parola; con `item:moved` la luce passa a chi la riceve, a terra si spegne |
| baule da viaggio (`orichalcum`) | 20 s | cinghie strette = `world.lock`, anche alla nascita |
| scheda telefonica (`neapolis`) | 31 s | gli scatti sulla scheda; la regala con `inventory.move` |
| armadietto (`neapolis`) | 25 s | il lucchetto = `world.lock` in ogni punto dove cambia |

**Rigiocate**:

| | prima | dopo |
|---|---|---|
| lanterna accesa 150 secondi e donata | piena, e la luce resta a chi l'ha data | al 28%, e la luce è di chi l'ha |
| scheda con 33 scatti donata | gli scatti restano nel magazzino del modulo | 33 scatti sulla scheda |
| baule con le cinghie strette, «Apri» | si apre | no; dopo «Apri il baule» sì |
| armadietto col lucchetto, «Apri» | si apre | no; forzato col cacciavite sì |

**Quali moduli dei tre mondi li aspettavano**: `--mancanze "item instance,container,inventory.list,world.lock"` ne prende undici (`aurora` 5, `neapolis` 4, `orichalcum` 2). Quelli che lo dicevano con altre parole, o non lo dicevano, vanno per nome:
`aurora` `obj.fornello-di-pietra-e-fer,obj.armadio-di-castagno-a-du`; `neapolis` `obj.tavolo-da-pranzo-di-form,obj.cucina-a-gas-con-forno-s`; `orichalcum` `obj.tavolo-da-pranzo-di-abet,obj.armadietto-di-lamiera-da,item.chiave-inglese-da-fuochi`.
