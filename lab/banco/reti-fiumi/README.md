# I fiumi e le reti nel browser (T707, I7 dell'idrografia)

Data: 2026-12-20 · kernel 0.14.19 · Decisione: [ADR-0397](../../../docs/adr/0397-i-fiumi-e-le-reti-la-riva-i-suoi-posti-la-presa-dei-canali.md) ·
Dettagli: [`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md#i-fiumi-e-le-reti) · Studio:
[`docs/design/idrografia.md`](../../../docs/design/idrografia.md) § 6.1, § 6.3

## L'universo della prova

Nessun universo ha ancora i suoi tipi di rete (li scriverà la Genesi delle reti, C10): [`prepara.ts`](prepara.ts) scrive su disco, senza
chiamate, il mondo di `tests/reti-fiumi.test.ts`: le colline del seme (1337) nate con l'idrografia, una città di borghi sulla sua erba
migliore con la griglia fitta, e quattro tipi scritti a mano: la maestra, le vie, **l'alzaia** (`route: 'bank'`, `along: 'all'`, un
sentiero di due caselle per riva, col mulino, il lavatoio e il pontile) e **il canale** (`section: 'canal'`, prima della maestra).

```sh
npx vite-node lab/banco/reti-fiumi/prepara.ts -- universes/t707-fiumi    # dice anche i luoghi da guardare
node node_modules/vite/bin/vite.js --port <n> --strictPort               # nel turno browser
# http://localhost:<n>/?skip&offline&universo=t707-fiumi
```

Lo script elenca, dei 81 luoghi attorno alla città (-4,-6), quelli con l'alzaia, i ponti sul fiume, la presa del canale e i posti: 26
luoghi, per esempio (-3,-10): 25 caselle d'alzaia, 44 di ponte sul fiume, 40 di presa, un mulino in 12,6 e un pontile in 16,16.

## Che cosa si è visto

Una scheda di Claude in Chrome, partita singola; il viandante portato nei luoghi spostando il tappeto (`carpet().ox/oy`), la camera
allontanata e alzata dalla console (`view.godMode`, `zoomTo(40)`, `pitch` 1,2), la luce del giorno solo nel disegno (`daylight`).

- **Il luogo nel gioco è quello dei test**: in (-3,-10) la firma del piano porta l'alzaia, 153 caselle tenute di cui 128 appuntate (le
  sedi dei confini) e 25 della riva, e gli stessi due posti (il mulino sulla casella 120 guardando a est, il pontile sulla 304 guardando a
  nord) che lo script ha calcolato fuori dal browser.
- [`browser/canale-al-pelo-e-ponti.jpg`](browser/canale-al-pelo-e-ponti.jpg): (-3,-10) dall'alto. Il **canale** corre dritto lungo i
  confini (in alto e a sinistra), fra le sue banchine, e **sbocca nel fiume largo allo stesso pelo**, senza gradino; le banchine sopra
  l'acqua del fiume sono di tavole (il terreno ponte), come la via che lo attraversa; a destra la **riva** di sabbia lungo l'acqua.
- [`browser/alzaia-sulle-due-rive.jpg`](browser/alzaia-sulle-due-rive.jpg): (-8,-5), le Rovine e i campi della città. **L'alzaia
  segue le due rive** del fiume che gira, due caselle per parte, e continua oltre i bordi del luogo verso sud e verso est; il pontile è
  sulla riva ovest dove il fiume è largo quattro caselle.
- **L'alzaia si cammina**: in (-8,-5), (-4,-9) e (-6,-5) 235 coppie di caselle vicine dell'alzaia, nessuna a più di un gradino (`STEP`)
  l'una dall'altra; tutte di suolo che si cammina (il codice dei sentieri, `p`).
- Errori nella console: nessuno del gioco (solo messaggi dell'estensione del browser).

## Che cosa non è provato qui

- Il multigiocatore (le caselle della riva arrivano col luogo come le altre: niente di nuovo sul filo) e il Far West nel browser.
- Le cose sui posti della riva: sono dati, i modelli arrivano coi posti delle sedi (C9).
- Una barca che entra nel canale dal fiume: il canale finisce nei nodi, dove la via lo trova d'acqua, e i ponti alti sono di C19 e C12.
