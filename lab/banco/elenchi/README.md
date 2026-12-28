# Il banco degli elenchi di un universo: mezzi, mobili, stanze (T823, ADR-0460)

I mondi di `T743` si leggono soltanto (`mondi-t743/universes`); la richiesta e la risposta vanno in `lab/out/elenchi/`, che non è nel repository.

- `npm run abbonamento -- --coda lab/out/coda-elenchi` serve la coda dall'abbonamento, in un'altra shell (mai le API). Fermandolo restano due processi `node`: chiuderli dalla riga di comando.
- `npx vite-node lab/banco/elenchi/prova.ts -- neapolis [--soli]`: il compito del gioco (`library.props`) su quel mondo, con arredi e ornamenti o (`--soli`) gli elenchi da soli → `neapolis.json`, e ciò
  che è cambiato rispetto al tema.

**28/12, `neapolis`, Opus dalla coda**: una chiamata sola per tutti gli elenchi, valida alla prima, 31 secondi, 13 191 token di richiesta (gli elenchi circa 1 000) e 3 290 di risposta (gli elenchi circa 410: 7 769
caratteri, 970 di mezzi e mobili). Tolta la barca; nuovi l'autobus urbano arancione (`line`), il taxi, il televisore a tubo, il juke-box. Le stanze non le ha cambiate: i due mobili nuovi sono entrati da sé nel
soggiorno e nel bar.
