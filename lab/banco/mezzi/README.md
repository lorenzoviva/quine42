# Il banco di T833: i mezzi di terra

Che cosa se ne è visto è in [`docs/catture/T833/README.md`](../../../docs/catture/T833/README.md); com'è fatto, in [`docs/architettura/veicoli.md`](../../../docs/architettura/veicoli.md#mezzi-di-terra). Niente chiamate ai modelli. Le copie si
fanno nel proprio `universes/`, mai si apre l'originale.

```bash
npx vite-node lab/banco/mezzi/foto.ts -- universe <foto.png> bicycle car van …                         # i generici del seme: misurati e fotografati, con chi guida; car=obj-… un modello di un universo come quel genere
npx vite-node lab/banco/mezzi/guida.ts -- [car,bicycle] [--vicolo|--viale] [--ferme] [--carta]          # il giro di un isolato in una città disegnata (tests/strade.ts); --prima e --dritto per confronto, DBG=<svolta> che cosa fa chi guida
npx vite-node lab/banco/mezzi/dove.ts -- universes/<copia> [--a cx,cy] [--raggio 1] [--guida 4] [--carta] # i mezzi di terra di un mondo: dove stanno, quanto passaggio lasciano; con --guida ci si sale e si va avanti e indietro
npx vite-node lab/banco/mezzi/isolato.ts -- universes/<copia> "Carrozza di" [--giri 1] [--sinistra]      # trova un isolato attorno a un mezzo e lo gira nel kernel; stampa la riga per il gioco
node lab/banco/mezzi/browser.mjs http://localhost:<n> <copia> docs/catture/T833 --cosa <parola> --a x,y --giro x0,y0,x1,y1   # lo stesso giro nel gioco (preview), tasti e mouse veri, una foto per lato
node lab/banco/mezzi/molti.mjs http://localhost:<n> <copia> docs/catture/T833 --cosa <parola>            # in molti, due browser: solo dal server di sviluppo, su una copia preparata con ../gente-cammina/prepara.mjs
npx vite-node lab/banco/mezzi/strade.ts -- universes/<copia> [--a cx,cy] --carta                         # le strade di un luogo come le trova un mezzo
```

- `guida.ts` va prima: una città senza mondo dice in pochi secondi se chi guida passa. Le strade vere hanno marciapiedi, stagni e panchine: si vedono con `isolato.ts`.
- Una copia rinominata (`prepara.mjs` scrive il nome della cartella) parcheggia altrove: il sorteggio dei posti guarda il nome. Si cerca il mezzo con `dove.ts` sulla copia rinominata, poi si mettono lì i due viandanti.
- Se in un mondo del Concilio un mezzo non parte, si guarda chi gli tira il freno: il codice di un altro modulo (`world.vehicle_set`), non le ruote.
