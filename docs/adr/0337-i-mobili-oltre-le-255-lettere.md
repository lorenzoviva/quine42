# ADR-0337 — I mobili di un edificio dalle 255 lettere prese, e il suo arredo a passi

Data: 2026-12-02 · Stato: accettato (task T654 del backlog) · Completa: ADR-0326 (l'arredo dei complessi senza lo Scenografo), ADR-0335 (il complesso a passi), ADR-0214 (lo Scenografo e la via dei dati)

## Contesto

Sulla copia di neapolis (T650) l'arredo per funzione dei complessi del centro non posava nessun mobile: «154 pezzi rifiutati dalla
guardia». Rifatto offline coi piani del mondo (T654), i due lotti del centro (`-2,0`, `-2,1`) posano 4 e 16 mobili; è il blocco di `0,2`
(seme 10012468, col sottosuolo `~usfm0@13r`) a restare vuoto. I suoi 154 «cut» non erano la guardia: erano i posti davanti alle porte, che il controllo dei
centri taglia a ragione; ogni posto buono si perdeva in silenzio prima della guardia, e ogni pezzo provava tutti i suoi 400 tentativi. Il blocco tesse **256
lettere** (l'aria e 255 colori), e `furnishWithRules` lasciava fuori un pezzo i cui colori non entravano nella griglia
(`alphabet.length + nuovi > 255`): con l'alfabeto pieno, ogni pezzo, anche senza un colore nuovo. `furnishComplex` (T646) dava già il
colore più vicino oltre le 255 lettere, ma solo quando rimetteva i mobili di un edificio nel complesso: dentro il ritaglio, che porta
tutto l'alfabeto del complesso, il pezzo era già perso.

## Decisione

1. **Oltre le 255 lettere il colore di un mobile è il più vicino della griglia** (`nearestLetter` in `src/kernel/furnish.ts`, lo stesso
   che `furnishComplex` usa nel rimettere i mobili): mai l'aria, mai una lettera che non si vede come un colore pieno (nascosta, vetro,
   parte di un rig, area del suolo), una luce solo per una luce dove la griglia ne ha una; il primo dei più vicini, uguale su ogni
   macchina. Vale per un edificio **senza azioni sulle sue lettere** (un complesso): dove una porta si apre per lettera, il mobile che ne
   prendesse il colore si aprirebbe con lei, e quell'edificio lascia fuori il pezzo come prima. Il posto di un mobile non dipende dai
   suoi colori: con l'alfabeto pieno o no, gli stessi mobili negli stessi voxel.
2. **L'arredo di un edificio è a passi** (`furnishWithRulesSteps`; `furnishWithRules` lo scola): rende dopo ogni cammino della guardia
   e dopo ogni cammino del kernel alla fine, e `furnishComplexSteps` lo segue passo per passo. Con i mobili posati il blocco faceva un
   passo di 13 s (l'edificio di dodici stanze); ora il passo più lungo dell'arredo è 2,3 s, la pianta di un ritaglio.

## Alternative scartate

- **Compattare l'alfabeto del ritaglio** alle lettere che usa: il ritaglio avrebbe posto, ma rimettendo i mobili nel complesso, pieno,
  i colori nuovi diventerebbero comunque i più vicini; una mappa delle lettere in più per lo stesso risultato.
- **Il colore più vicino anche negli edifici con le azioni**: una porta che si apre per lettera porterebbe via il mobile del suo colore.

## Conseguenze

- Il kernel sale a 0.13.21 (nessun formato cambia; un complesso pieno ora ha i mobili, uno non pieno è lo stesso di prima).
- Sulla copia di neapolis il blocco del centro passa da 0 a 51 mobili in quattro edifici; il test è `tests/arredo-alfabeto-pieno.test.ts`
  (il lotto del seme con l'alfabeto riempito fino a 256: gli stessi mobili negli stessi posti, nessuna lettera nuova).
- L'arredo intero del blocco resta ~30 s di lavoro, ora in 64 passi: nel browser è del worker, nel processo del mondo un turno a passo.
- Sicurezza: nessuna superficie nuova.
