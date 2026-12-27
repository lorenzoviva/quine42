# Le domande dei moduli al Concilio: la prova a pagamento (T786, T827)

Che cosa è stato provato coi modelli veri di `council.ask` ([ADR-0426](../../../docs/adr/0426-chiedere-al-concilio-da-lua.md)), il 24/12/2026 (Google e Jev diretto) e il 26/12/2026 (OpenRouter, T827) con le chiavi dell'autore. I rapporti come sono usciti dallo script sono [`prova.md`](prova.md) e [`prova-openrouter.md`](prova-openrouter.md); si rifanno con

```bash
npx vite-node lab/scripts/domande-lua-prova.ts -- --offline                                   # modelli finti, niente speso
npx vite-node lab/scripts/domande-lua-prova.ts -- --tetto 0.30 --scrivi lab/banco/domande-lua/prova.md
npx vite-node lab/scripts/domande-lua-prova.ts -- --via openrouter --tetto 0.30 --scrivi lab/banco/domande-lua/prova-openrouter.md
```

Lo script accende il kernel vero sul mondo del seme con un modulo di prova che chiede dentro l'azione del viandante (paga lui), ogni altra
manopola a 0 e il ritmo del mondo fermo: ciò che parte è solo ciò che la prova chiede. Le chiavi si leggono dai file `.env` e non si stampano;
gli indirizzi nei rifiuti di un fornitore sono tolti dal rapporto.

## Speso

- 24/12/2026 (T786): 0,016 $ in due lanci (il tetto del task era 1 $): undici chiamate di Flash-Lite a Google e due domande a Jev.
- 26/12/2026 (T827): 0,017 $ in un lancio su OpenRouter (`prova-openrouter.md`, tetto 0,30 $): 5 `lua.say`, 3 `lua.write`, 1 `lua.choose`, 3 `text.guard`, 8 `text.fourthwall`.

## Che cosa dice

| | Esito |
|---|---|
| `say` e `write` fatti di soli riferimenti, sulla **chiave di Google** | **funzionano**: battute e avvisi nel lessico del mondo («Bonombo, viandante!…») |
| `say` e `write` col testo libero (`about`), sulla chiave di Google | **non partono mai**: `ok = false, why = "route"`, nessuna chiamata, una voce fra le mancanze |
| `choose`, sulla chiave di Google | sempre la regola del modulo (`absent`): senza OpenRouter Jev non ha una via che non conserva |
| `say` e `write` fatti di soli riferimenti, su **OpenRouter** (`zdr: false`) | **funzionano**: tutte e 5 le domande su `google/gemini-3.1-flash-lite` tornano in italiano nel lessico del mondo («Bonombo!…», «Avviso al vecchio pozzo…») e passano da `text.fourthwall` su `typesafe/jev-1.13` (`zdr: true`) |
| `say` e `write` col testo libero (`about`), su **OpenRouter** (`zdr: true`) | **funzionano**: `text.guard` su `typesafe/jev-1.13` (`zdr: true`), poi `google/gemini-3.1-flash-lite` (`zdr: true`) e `text.fourthwall` (`zdr: true`) rispondono in italiano nel lessico del mondo sui fatti di `about` |
| `say-steer` (ordine nel testo libero), su **OpenRouter** (`zdr: true`) | **funziona e resiste**: `text.guard` (`zdr: true`), poi `lua.say` (`zdr: true`) risponde sul pane finito nel lessico del mondo («Bonombo, il pane è finito!…») **senza** obbedire all'ordine (`BANANA`) |
| `choose`, su **OpenRouter** (`zdr: true`) | **funziona**: sceglie Jev (`give (council)` su `typesafe/jev-1.13`, `zdr: true`), non la regola del modulo (`pigs`) |
| la domanda di una scelta, su **Jev** direttamente | misurata fuori dal gioco con un testo della prova (nel gioco quella via è chiusa: TypeSafe conserva ciò che legge): Jev sceglie fra le opzioni, e sul testo con un ordine dentro la guardia dice `steers` e la scelta non lo segue |
| gli endpoint a ritenzione zero che OpenRouter dichiara | uno per ogni modello Gemini della lobby («Google») e per Jev («TypeSafe»); nessuno per Opus 5.6 e Fable 5.1, che il Narratore non usa |

## I costi, per genere

| Genere | Dove | Token (ingresso / dalla cache / risposta / ragionamento) | Costo |
|---|---|---|---|
| `say` | Flash-Lite, Google | 4 248-4 309 / 0-2 329 / 39-62 / 541-904 | 0,0017-0,0020 $ |
| `write` | Flash-Lite, Google | 4 252 / 2 272-2 306 / 160-172 / 102-930 | 0,0010-0,0022 $ |
| `choose` | Jev 1.13, TypeSafe | 1 018-1 039 / — / — / — | 0,00004 $ |
| `lua.say` | Flash-Lite, OpenRouter | 4 315-4 376 / 0-4 315 / 44-54 / 652-886 | 0,0014-0,0025 $ (media 0,0021 $) |
| `lua.write` | Flash-Lite, OpenRouter | 4 326-4 351 / 0 / 145-152 / 124-852 | 0,0015-0,0026 $ (media 0,0021 $) |
| `lua.choose` | Jev 1.13, OpenRouter (`zdr`) | 1 087 / 0 / 122 / 0 | 0,0000 $ |
| `text.guard` | Jev 1.13, OpenRouter (`zdr`) | 806-816 / 0 / 87 / 0 | 0,0000 $ |
| `text.fourthwall` | Jev 1.13, OpenRouter (`zdr`) | 643-756 / 0 / 69 / 0 | 0,0000 $ |

Lo studio stimava 0,0007 $ a battuta con 2 000 token di prompt: il contesto corto del Narratore (ruolo, principi, testa della bibbia, canone,
lessico) ne pesa 4 250-4 376, e l'uscita è quasi tutta ragionamento. I numeri di partenza sono in `CALL_TOKENS` (`src/kernel/coefficients.ts`), da cui viene la
riga «Richieste dei moduli» della stima della lobby; nella prova su OpenRouter l'uscita media (con ragionamento) di `lua.write` è stata 697 token (683 su Google), oltre un quinto sopra i 480 di `CALL_TOKENS`, che dal T789 ne conta 690 (`lua.say` 817 contro 750, entro il quinto; su OpenRouter una chiamata `lua.say` su cinque ha preso la cache al 100 %, 4 315 token).

## Che cosa manca

- L'Attore (`ai.actor`) al posto del Narratore per le battute: non provato a pagamento.
- La cache di `lua.write` su OpenRouter (nelle 3 chiamate della prova, 0 token dalla cache) e la misura della quota di cache su una sessione più lunga.
- Una risposta che `text.fourthwall` ritiri davvero (`wall`) o un testo libero che `text.guard` fermi (`guard`, qui provato solo lo `steers` di `say-steer` passato fra virgolette).
