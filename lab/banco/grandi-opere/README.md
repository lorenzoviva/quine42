# Il banco delle grandi opere del Concilio (T846, ADR-0462)

I mondi di `T743` si leggono soltanto (`mondi-t743/universes`); richieste, risposte e foto vanno in `lab/out/opere/`, che non è nel repository.

| Attrezzo | Che cosa fa |
|---|---|
| `prova.ts -- aurora worship [--solo-richiesta]` | il compito del gioco (`library.work`) per la terra di quel mondo guidata da quel ruolo, al più due chiamate dalla coda dell'abbonamento (`npm run abbonamento -- --coda lab/out/coda-opere` in un'altra shell; alla fine chiudere i due `node` che restano). La risposta che regge va in `<mondo>-<ruolo>.json` |
| `foto.ts -- aurora-worship [--semi 1,2] [--cammina 100]` | quella risposta (o `campione`, i modelli locali, con `--set`, `--suolo`, `--ruolo`) provata e fotografata; con `--cammina` quanti semi si camminano per intero sui voxel |
| `prepara.ts -- aurora universes/<nome>` | un mondo nato offline con due terre che ne chiedono una: il santuario con la risposta vera, il porto coi modelli locali. Cartella nuova a ogni giro |
| `browser.js` | le opere percorse nel gioco (`OPERE.list`, `stops`, `tour`), insieme a `lab/catena/browser/console.js` e `lab/banco/castello/browser.js`: le porte di casa si aprono prima, il viandante parte da `stops(id).outside` |

## La prova del 28/12/2026

«Santuario di Spigadoro» di `aurora`, sul lotto di un luogo, Opus dalla coda: **una chiamata, valida al primo colpo**, 39 s, 17 927 token di richiesta e 3 422 di risposta. Sedici piante in cento semi, cento semi su
cento camminati per intero sui voxel, 0,6 s l'uno. La chiesa, il campanile a quattro piani, la casa dei custodi col tetto di paglia, il muro col granaio delle offerte attorno al chiostro.
