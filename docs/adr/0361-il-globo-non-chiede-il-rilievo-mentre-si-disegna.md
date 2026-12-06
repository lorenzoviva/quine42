# ADR-0361 — Il globo di un pianeta non chiede il rilievo mentre si disegna

Data: 2026-12-06 · Stato: accettato (task T684 del backlog) · Estende: ADR-0236 (i pianeti a definizione variabile e il viaggio) · Riferimenti:
ADR-0256 (il rilievo vero), ADR-0358 (l'acqua ferma del rilievo vero), ADR-0088 (le misure nei turni)

## Contesto

Nella prova della run 4 della beta (5/12) l'autore ha cambiato pianeta in `astra` e la pagina si è bloccata per circa cinque minuti (Chrome
chiedeva se aspettare). L'effetto del viaggio gli è piaciuto molto e va tenuto. Su una copia di astra, in Chrome headless con la GPU vera
(`lab/scripts/misura-frame.mjs --viaggio astra --rotte 1,3`, RTX 2070), il viaggio dall'orbita a Ocra Bassa è durato **126 s invece di 16**,
con quattro frame da 15 a **31 s** e 111 s di long task, tutti nel disegno del globo; il secondo, da Ocra Bassa a Mare Leggero, 131 s: in tutto
più di quattro minuti, i cinque dell'autore su una macchina carica.

La causa: `levelGeometry`, che fa la mesh di un livello nel frame che la vuole, leggeva il rilievo di ogni cella dei livelli fini (celle di 256
caselle o meno, dal livello 7 al 15) con `k.relief.level`. Con il rilievo vero (ADR-0256, i pianeti di astra) leggere una casella di un luogo
nuovo fa il luogo intero: `generate_relief` di 18 × 18 caselle, più i quattro vicini per allineare i varchi, circa 35 ms di Lua. Sui livelli
dal 7 al 10 ogni cella sta in un luogo diverso: **35 s a livello** (misurati in Node), quattro livelli a ogni discesa, e di nuovo in salita per
quelli che la GPU aveva lasciato (`KEPT`, 10 mesh); la cache del rilievo (2 048 luoghi) non bastava a tenerli.

Tolto quello, al salto verso un pianeta di mare il primo luogo accanto all'acqua seguiva la massa d'acqua ferma (ADR-0358) per 116 luoghi di
`generate_relief`: un frame di 0,93 s.

## Decisione

1. **I livelli tengono il rilievo delle loro celle** (`PlanetLod.rises`, `src/kernel/planets.ts`): sui livelli le cui celle sono di
   `LOD_RELIEF_CELL` (256) caselle o meno (`lodRelief`), quanti livelli il suolo della cella sta sopra il mare, un carattere a cella, campionato
   con il codice nelle pause (`PlanetLod.fill(sample, more, relief)`), mai quando un livello si disegna. La cache del browser li tiene con i
   codici (`LOD_VERSION` 2, `{ codes, rises }`; la firma dice anche il rilievo e il mare del pianeta e le colline del mondo); le chiavi di una
   versione vecchia si tolgono. Un livello letto senza il suo rilievo si rifà da lì.
2. **Un campione del rilievo è una casella** (`Relief.sample`, `src/kernel/relief.ts`): dove una casella non costa niente è `level`; il rilievo
   vero dà il luogo già fatto se c'è, altrimenti una casella sola del generatore (`generate_relief` di un luogo largo una casella,
   `Kernel.reliefTile`, come `planetTile` per la bozza), né rammendata né allineata ai varchi: un campione, non suolo da camminare. Il client
   sottile dà il suo luogo o il ripiego. `Kernel.planetLevel(k, x, y)` lo legge nelle coordinate del pianeta.
3. **Fare la mesh di un livello non chiede niente al rilievo né a Lua** (`levelGeometry(k, band, L, codes, rises)`): solo la tavolozza e i
   complessi; array tipizzati e colori fatti una volta, da 3 a 6 ms a livello in Node (prima da 6 a 18 ms senza il rilievo, 35 s col rilievo vero).
4. **Il rilievo attorno all'approdo si fa prima del salto** (`Kernel.warmLanding(band, more)`, `Relief.warm`): i luoghi entro
   `WARM_AROUND` (2) da quello dell'approdo, dal suo verso fuori, e l'acqua ferma che raggiungono, un luogo del generatore alla volta finché la
   pausa lo concede; un luogo fatto resta fatto (le cache del rilievo), e nient'altro del mondo cambia. In viaggio le pause del renderer
   (`Planets`) lo fanno per la destinazione prima dei livelli; a riposo, finiti i livelli, per l'approdo di ogni pianeta (al posto del solo
   rilievo del primo luogo di prima).

## Conseguenze

- Le misure su una copia di astra, prima → dopo (orbita → Ocra Bassa → Mare Leggero, `docs/architettura/pianeti.md`): il primo viaggio da
  126 s a 18,9 s, il frame più lungo da 30,7 s a 0,36 s, il tempo più lungo senza frame da 30,8 s a 0,85 s; il secondo da 131 s a 17,5 s e da
  31,5 s a 0,18 s (col solo punto 3 il suo salto faceva ancora un frame di 0,93 s: il punto 4 lo toglie); il globo da 96 ms a 0,1 ms a frame
  nel viaggio. La GPU non cambia: 5-7 ms a frame in viaggio (mediana), 11-12 ms a terra coi 15-17 milioni di triangoli dei due pianeti.
- Riempire i livelli costa un campione in più a cella sui livelli fini: in Node da 5,1 a 5,9 s per un pianeta, in Chrome 7,7 s di lavoro nelle
  pause per due pianeti prima e 10 s dopo; una volta per pianeta e per firma, e i livelli di prima si rifanno una volta.
- Un campione può differire di un livello dal luogo fatto dove il luogo rammenda una buca o allinea un varco: solo disegno, e dove il luogo c'è
  il campione è il suo.
- Restano, all'arrivo, i costi di un caricamento a freddo: l'arredo degli interni quando arriva la forma di un edificio (fino a 0,8 s in un
  task, gli oggetti solidi di un edificio provati uno per uno da `shutsInside`), la compilazione degli shader del pianeta (circa 0,35 s, una
  volta per sessione) e le forme nuove nei worker; e un difetto visto qui e non suo: la piazzola di un pianeta col rilievo vero non è piana
  (su Brina la prua sta un gradino sopra il ponte della capsula), chi è a bordo finisce sul suolo dentro lo scafo e perde il timone, e la
  discesa sul globo si ferma a metà.
- Il kernel sale a 0.13.43: niente cambia nel contratto (nessun file dell'universo, nessun campo sul filo; la cache del globo sta nel browser).
