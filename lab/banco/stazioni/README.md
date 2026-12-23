# Le stazioni nel browser (T739, C17 della catena delle scale)

Data: 2026-12-23 · kernel 0.14.32 · Decisione: [ADR-0412](../../../docs/adr/0412-le-stazioni-e-le-banchine-sui-binari.md) ·
Dettagli: [`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md#le-stazioni) · Prima di questa:
[`lab/banco/treno/`](../treno/README.md)

Il «Fatto quando» di T739 chiede di **arrivare a una stazione, salire sulla banchina e prendere il treno**.

## I modelli del seme

[`costruisci.mjs`](costruisci.mjs) scrive i programmi della stazione, della pensilina e del tabellone; [`foto.ts`](foto.ts) li fotografa con
una persona accanto.

![La stazione: i quattro lati, e tagliata sotto il soffitto](stazione.png)
![La banchina: la pensilina e il tabellone, dai binari e da dietro](banchina.png)

## L'universo della prova

[`prepara.mjs`](prepara.mjs) fa quello dei treni (il seme 42 delle colline, la ferrovia col servizio, la motrice e le carrozze dei test) e gli
dà tre nomi di linee nella riserva. Nessuna chiamata ai modelli.

```sh
node lab/banco/stazioni/prepara.mjs universes/stazioni      # la cartella non deve esistere
node tools/pipeline/pipeline.mjs turno browser -- node node_modules/vite/bin/vite.js --port 4739 --strictPort
# http://localhost:4739/?skip&offline&universo=stazioni ; gli aiuti: lab/banco/treno/browser.js in un tag <script>
```

## Nel browser, da soli

1. **La stazione dalla città.** La fermata della partenza è al nodo (18, 0): tre banchine a bracci e l'edificio nel luogo (1, 0), il fronte ai binari.
   ![Dalla città](browser/01-la-stazione-dalla-citta.jpg)
2. **Nella sala.** Col tasto `a` il viandante entra dalla porta sulla città, attraversa la sala (il taglio la apre) ed esce sulla banchina; il
   treno è fermo di fronte.
   ![Nella sala](browser/02-nella-sala-il-treno-alla-banchina.jpg)
3. **Il tabellone.** «Leggi»: la linea e la prossima corsa di ogni verso, e se è a un'altra banchina.
   ![Il tabellone](browser/03-il-tabellone.jpg)
4. **Sulla banchina.** Le tre carrozze ferme, i cancelletti aperti. La banchina è a 1,25, il pianale a 1,20.
   ![Sulla banchina](browser/04-sulla-banchina-accanto-al-treno.jpg)
5. **A bordo**, «Sali» dal menu; la corsa riparte alla sua ora e dopo ottanta caselle si ferma al capolinea di sud, dove si scende: anche lì
   una stazione, nel luogo (1, 4).
   ![A bordo](browser/05-a-bordo.jpg)
6. **Un altro capolinea**, il nodo (9, 2) fra le rovine: il treno fra le due banchine, la stazione dietro quella di nord.
   ![Il capolinea](browser/06-il-capolinea.jpg)

Nessun guasto del kernel, nessun errore del gioco in console (solo due messaggi di un'estensione al caricamento).

## Che cosa ha trovato la prova

- La banchina davanti all'edificio del capolinea di sud era senza pensilina né tabellone: il kernel vi teneva sgombre sette caselle. Ora solo
  le tre davanti alla porta.
- Il tabellone diceva sue anche le corse di un altro braccio dello stesso nodo: ora la banchina è quella accanto al binario dove la corsa si ferma.

## Che cosa non è provato nel browser

In molti, una stazione della libreria di un universo vero, un universo delle ambientazioni con le sue vie e i complessi attorno, il tocco. Le
corse di questi universi aspettano un mezzo su rotaia nella loro libreria.
