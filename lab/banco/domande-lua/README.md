# Le domande dei moduli al Concilio: la prova a pagamento (T786)

Che cosa è stato provato coi modelli veri di `council.ask` ([ADR-0424](../../../docs/adr/0424-chiedere-al-concilio-da-lua.md)), il 24/12/2026, con le
chiavi dell'autore. Il rapporto come è uscito dallo script è [`prova.md`](prova.md); si rifà con

```bash
npx vite-node lab/scripts/domande-lua-prova.ts -- --offline                                   # modelli finti, niente speso
npx vite-node lab/scripts/domande-lua-prova.ts -- --tetto 0.30 --scrivi lab/banco/domande-lua/prova.md
```

Lo script accende il kernel vero sul mondo del seme con un modulo di prova che chiede dentro l'azione del viandante (paga lui), ogni altra
manopola a 0 e il ritmo del mondo fermo: ciò che parte è solo ciò che la prova chiede. Le chiavi si leggono dai file `.env` e non si stampano;
gli indirizzi nei rifiuti di un fornitore sono tolti dal rapporto.

## Speso

0,016 $ in due lanci (il tetto del task era 1 $): undici chiamate di Flash-Lite a Google e due domande a Jev.

## Che cosa dice

| | Esito |
|---|---|
| `say` e `write` fatti di soli riferimenti, sulla **chiave di Google** | **funzionano**: battute e avvisi nel lessico del mondo («Bonombo, viandante!…») |
| `say` e `write` col testo libero (`about`), sulla chiave di Google | **non partono mai**: `ok = false, why = "route"`, nessuna chiamata, una voce fra le mancanze |
| `choose`, sulla chiave di Google | sempre la regola del modulo (`absent`): senza OpenRouter Jev non ha una via che non conserva |
| tutto, su **OpenRouter** | **non provato**: la chiave dell'autore aveva finito il suo limite (403, «5,12 $ di 5,00, non si azzera»). Le battute e i testi tornano `failed`, la scelta torna la regola con `why = "failed"`, e ogni rifiuto è una voce delle mancanze |
| la domanda di una scelta, su **Jev** direttamente | misurata fuori dal gioco con un testo della prova (nel gioco quella via è chiusa: TypeSafe conserva ciò che legge): Jev sceglie fra le opzioni, e sul testo con un ordine dentro la guardia dice `steers` e la scelta non lo segue |
| gli endpoint a ritenzione zero che OpenRouter dichiara | uno per ogni modello Gemini della lobby («Google») e per Jev («TypeSafe»); nessuno per Opus 5.6 e Fable 5.1, che il Narratore non usa |

## I costi, per genere

| Genere | Dove | Token (ingresso / dalla cache / risposta / ragionamento) | Costo |
|---|---|---|---|
| `say` | Flash-Lite, Google | 4 248-4 309 / 0-2 329 / 39-62 / 541-904 | 0,0017-0,0020 $ |
| `write` | Flash-Lite, Google | 4 252 / 2 272-2 306 / 160-172 / 102-930 | 0,0010-0,0022 $ |
| `choose` | Jev 1.13, TypeSafe | 1 018-1 039 / — / — / — | 0,00004 $ |

Lo studio stimava 0,0007 $ a battuta con 2 000 token di prompt: il contesto corto del Narratore (ruolo, principi, testa della bibbia, canone,
lessico) ne pesa 4 250, e l'uscita è quasi tutta ragionamento. I numeri sono in `CALL_TOKENS` (`src/kernel/coefficients.ts`), da cui viene la
riga «Richieste dei moduli» della stima della lobby.

## Che cosa manca

- Una chiamata vera su OpenRouter con `provider.zdr` per `say` e `write` col testo libero, e una scelta di Jev da lì: appena la chiave ha di
  nuovo credito basta rilanciare lo script (`--via openrouter`). Il corpo con `zdr`, il varco e i rifiuti sono provati con un OpenRouter finto
  (`tests/sicurezza/domande-lua.test.ts`).
- L'Attore (`ai.actor`) al posto del Narratore per le battute: non provato a pagamento.
- La cache di Jev e i prezzi di OpenRouter per queste chiamate.
