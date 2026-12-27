# Il banco delle strade (T835, ADR-0455)

Tutto offline, sulle copie dei mondi di `T743` clonate in `universes/` (gli script rifiutano gli originali). L'uso è nella prima riga di ogni file.

- `prepara.ts`: mette in una copia un elenco delle cose all'aperto e i nomi di vie e linee (`--nomi`: solo quelli). `elenco.ts` lo compone; `neapolis-cinque.json` sono i cinque arredi dell'autore;
  `elenchi/` ciò che l'Artista vero ha scritto per i tre mondi.
- `rete.ts`, `carta.ts`, `fermate.ts`: i nodi e i loro angoli, le strade casella per casella con ciò che ci sta, le fermate attorno a un luogo e quanto costa saperle.
- `cammino.ts`: quanto si cammina rispetto alla linea d'aria (0,83 · 1,00 · 1,19 ai decili: da lì il 1,05 dei passi scritti).
- `segui.ts`: dalla partenza a un posto leggendo solo i pali. `costo.ts`: `placeStreet`, `streetTick`, i segnali, le fermate.
- `foto.ts`: i modelli delle cose di strada senza browser, con le azioni mostrate (`<modello>:north+east`). `segnaposti.mjs`: perché `--rigenera modelli --tipi …` scolpisca ciò che la libreria non ha ancora.
- `browser.ts`: gli aiuti nella pagina (`T835.go`, `look`, `things`, `posts`, `walkTo`, `follow`), da impacchettare: il cammino è lo stesso dei test (`tests/cammino.ts`).

Imparato: il puntatore mira al suolo, quindi un palo si legge dal piede, non dalle tavole; per vedere un segnale bisogna stare a sud del suo angolo; in Node i luoghi composti non sono
quelli del gioco (ad `aurora` quattro pali invece di cinque, e un palazzo in mezzo che là non c'era); un modello di prima più fondo del cordolo lascia il posto al generico; in un luogo già nel piano le insegne dei negozi non arrivano.
