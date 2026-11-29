# ADR-0293 — Neon Scultore delle strutture sulla via di Google dall'1/12

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T590 (D/T577, opzione 1)
- **Estende**: ADR-0205 (lo Scultore delle strutture per via e per data), ADR-0207 (i livelli dello Scultore), ADR-0092 (le importanti)

## Contesto

Dall'1/12 il prezzo di Gemini 4 Argon, lo Scultore delle strutture e delle importanti sulla via di Google (T395), raddoppia: 4 / 0,20 / 20 $ al
milione. Il giro pagato di T577 (`lab/banco/taglie/modelli/neon.md` § 2) ha messo Gemini 4 Neon sulla chiave di Gemini sullo stesso banco delle
strutture: 11 su 12, 0,63 $ a riuscita contro 0,74 $ di Argon dall'1/12 (6 su 8, e le fattorie fortificate), la chiamata più lunga 110 s, sotto i
120 s di `ai.timeout`, lo schema JSON 8 su 8. Neon non c'è su OpenRouter, dove dall'1/12 le strutture vanno già a Opus 5.5 (ADR-0205).
L'autore ha scelto l'opzione 1 di D/T577: lo scambio subito, datato.

## Decisione

1. **Sulla via di Google dall'1/12 le strutture e le importanti vanno a Neon** (`DEFAULT_SCULPTORS.googleStructure = 'gemini-4-neon'`,
   `googleFrom = '2026-12-01'`), come `openRouterStructure` sull'altra via: `sculptorsOn` mette Neon dove il master ha lasciato il predefinito
   (anche Argon scritto dalla lobby, che è il predefinito di prima), e dove un `universe.json` scritto a mano nomina un modello che Google non ha.
   Fino al 30/11 resta Argon (le importanti con `importanteFino`, che dall'1/12 lasciano il posto al modello delle strutture: Neon).
   Low Detail e un modello scelto dal master per la classe restano. Sulla via di Google ogni livello (`ai.sculptorTier`) è lo stesso Gemini.
2. **OpenRouter e la via diretta ad Anthropic non cambiano**: Opus 5.5 dall'1/12 (o il modello del livello). Sulla via diretta una chiamata per
   Neon la risponde il Claude del suo rango (`claudeFor`: Opus).
3. **Il prezzo di Neon è letto sulla pagina di Google** (`https://aistudio.google.com/docs/pricing`, livello a pagamento, Standard) il 29/11
   (`NEON_READ_ON`): 3,00 $ al milione in ingresso, 15,00 $ in uscita col ragionamento, 0,15 $ dalla cache, solo la cache implicita (niente
   `storage`: mai una cache esplicita), nessun cambio di prezzo detto; lo stesso listino dell'annuncio del 18/11 che il banco di T577 usava.
   In `PRICES` basta anche al varco di Gemini (`GeminiGate` ammette i modelli dei prezzi) e alla stima della lobby; la lobby non
   lo offre come modello di una classe (`pricedAiModels`), perché OpenRouter non l'ha e ogni modello della lobby va su ogni via: sulla via di
   Google è già il predefinito. La cache implicita della stima (`IMPLICIT_CACHE`) è 0,05 del prefisso, quanto Argon, misurata sul giro di T577.
4. Il seme (la riga del prompt dell'Architetto su ciò che deve cambiare col seme, punto 3 della proposta di T516) resta un task a parte.

## Conseguenze

- Dall'1/12 una struttura di un concetto nuovo costa circa 0,47 $ con Neon contro 0,63 $ di Argon al prezzo doppio (`structureCost`), e la
  stima oraria sulla via di Google scende con lei; la Genesi e la lobby dicono «Neon» per ogni livello sulla via di Google.
- La chiamata più lunga di Neon (110 s) sta sotto i 120 s di `ai.timeout` con poco margine: da guardare nel registro delle prime partite.
- Nessun formato cambia: kernel 0.12.4. Sicurezza: nessuna superficie nuova (un modello in più nell'elenco dei prezzi, già il confine del varco).
