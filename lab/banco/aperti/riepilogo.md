# Il banco dei modelli aperti: riepilogo

Generato da `npx vite-node lab/scripts/aperti-banco.ts -- --rapporto` su 298 esiti e 372 richieste. Lo studio: `docs/design/modelli-aperti.md`.

## Retti per compito (retti/chiesti)

| compito | qwen/qwen3.8-27b | google/gemma-4-31b-it | mistralai/mistral-small-2603 | openai/gpt-oss-120b | deepseek/deepseek-v4.1-flash-1017 | z-ai/glm-5.3 | google/gemini-3.1-flash-lite |
|---|---|---|---|---|---|---|---|
| agent.chat | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| chunk.plan | 2/2 | 0/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 |
| content.define | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| content.items | 0/1 | 1/1 | 0/1 | 1/1 | 0/1 | 0/1 | 1/1 |
| content.physics | 1/1 | 1/1 | 0/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| content.recipes | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| content.review | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| craft.free | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| forge.code | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 |
| forge.concept | 2/2 | 2/2 | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 |
| forge.physics | 2/2 | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 |
| forge.review | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 1/2 | 2/2 |
| genesis.atlas | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| genesis.bible | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| genesis.cast | 1/1 | 1/1 | 1/1 | 0/1 | 1/1 | 0/1 | 1/1 |
| genesis.cover | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| genesis.layouts | 2/2 | 2/2 | 2/2 | 2/2 | 0/2 | 1/2 | 2/2 |
| genesis.physics | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| genesis.review | 0/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| genesis.strata | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 |
| genesis.style | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 0/1 | 1/1 |
| genesis.terrain | 0/1 | 0/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| npc.dialogue | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 |
| npc.reply | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 |
| npc.sheet | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| referente.coordinate | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 |
| scultore: barca | — | 0/1 | 0/1 | 0/1 | — | — | 0/1 |
| scultore: baule | — | 0/1 | 1/1 | 1/1 | 0/1 | — | 1/1 |
| scultore: cappello | — | 0/1 | 0/1 | 1/1 | — | — | 1/1 |
| scultore: casetta | — | 0/1 | 0/1 | 1/1 | — | — | 1/1 |
| scultore: castagno | — | 1/1 | 0/1 | 1/1 | 0/1 | — | 1/1 |
| scultore: credenza | — | 1/1 | 1/1 | 1/1 | 1/1 | — | 1/1 |
| scultore: gatto | — | 1/1 | 0/1 | 1/1 | — | — | 1/1 |
| scultore: mugnaia | — | 1/1 | 1/1 | 1/1 | — | — | 1/1 |
| scultore: rocca | — | 0/1 | 0/1 | 0/1 | — | — | 0/1 |
| text.examine | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |

## Per modello

| modello | JSON retti | Scultore retti | richieste | token in | token out | $ | s medi |
|---|---|---|---|---|---|---|---|
| qwen/qwen3.8-27b | 33/37 | — | 52 | 243958 | 515940 | 0.9286 | 51.8 |
| google/gemma-4-31b-it | 33/37 | 4/9 | 57 | 325866 | 104212 | 0.0715 | 10.4 |
| mistralai/mistral-small-2603 | 34/37 | 3/9 | 59 | 357544 | 72873 | 0.0786 | 7.7 |
| openai/gpt-oss-120b | 36/37 | 7/9 | 53 | 298827 | 85967 | 0.0397 | 8.2 |
| deepseek/deepseek-v4.1-flash-1017 | 34/37 | 1/3 | 54 | 272381 | 413133 | 0.2516 | 41.3 |
| z-ai/glm-5.3 | 32/37 | — | 44 | 201592 | 390359 | 1.0866 | 58.8 |
| google/gemini-3.1-flash-lite | 37/37 | 7/9 | 53 | 312498 | 29795 | 0.1228 | 2.3 |

Speso in tutto: 2.5793 $.

## Perché no

- qwen/qwen3.8-27b · genesis.terrain#1: non è JSON
- qwen/qwen3.8-27b · genesis.review#1: non è JSON
- qwen/qwen3.8-27b · genesis.strata#1: errore: OpenRouter google/gemini-3.1-flash-lite: 502 endpoint compatibile: risposta senza testo
- qwen/qwen3.8-27b · content.items#1: errore: OpenRouter google/gemini-3.1-flash-lite: 502 endpoint compatibile: risposta senza testo
- google/gemma-4-31b-it · genesis.terrain#1: non è JSON
- google/gemma-4-31b-it · forge.physics#2: non è JSON
- google/gemma-4-31b-it · chunk.plan#1: non è JSON
- google/gemma-4-31b-it · chunk.plan#2: non è JSON
- google/gemma-4-31b-it · scultore: baule: [sculptor] errore: «Baule da viaggio»: nessun programma valido
- google/gemma-4-31b-it · scultore: cappello: [sculptor] errore: «Cappello di paglia»: nessun programma valido
- google/gemma-4-31b-it · scultore: casetta: [sculptor] errore: «Casetta del pastore»: nessun programma valido
- google/gemma-4-31b-it · scultore: barca: [sculptor] errore: «Barca da pesca»: nessun programma valido
- google/gemma-4-31b-it · scultore: rocca: [sculptor] errore: «rocca di confine»: nessun programma valido
- mistralai/mistral-small-2603 · content.physics#1: in inglese
- mistralai/mistral-small-2603 · forge.concept#2: quarta parete: renderla
- mistralai/mistral-small-2603 · content.items#1: $.items[32].look: manca
- mistralai/mistral-small-2603 · scultore: castagno: [sculptor] errore: «Castagno»: nessun programma valido
- mistralai/mistral-small-2603 · scultore: cappello: [sculptor] errore: «Cappello di paglia»: nessun programma valido
- mistralai/mistral-small-2603 · scultore: gatto: [sculptor] errore: «Gatto rosso»: nessun programma valido
- mistralai/mistral-small-2603 · scultore: casetta: [sculptor] errore: «Casetta del pastore»: nessun programma valido
- mistralai/mistral-small-2603 · scultore: barca: [sculptor] errore: «Barca da pesca»: nessun programma valido
- mistralai/mistral-small-2603 · scultore: rocca: [sculptor] errore: «rocca di confine»: nessun programma valido
- openai/gpt-oss-120b · genesis.cast#1: quarta parete: Rendere
- openai/gpt-oss-120b · scultore: barca: [sculptor] errore: «Barca da pesca»: nessun programma valido
- openai/gpt-oss-120b · scultore: rocca: [sculptor] errore: «rocca di confine»: nessun programma valido
- deepseek/deepseek-v4.1-flash-1017 · genesis.layouts#2: non è JSON
- deepseek/deepseek-v4.1-flash-1017 · genesis.layouts#1: errore: OpenRouter google/gemini-3.1-flash-lite: 502 endpoint compatibile: risposta senza testo
- deepseek/deepseek-v4.1-flash-1017 · content.items#1: non è JSON
- deepseek/deepseek-v4.1-flash-1017 · scultore: baule: errore: OpenRouter google/gemini-3.1-flash-lite: 502 endpoint compatibile: risposta senza testo
- deepseek/deepseek-v4.1-flash-1017 · scultore: castagno: errore: OpenRouter google/gemini-3.1-flash-lite: 502 endpoint compatibile: risposta senza testo
- z-ai/glm-5.3 · genesis.style#1: non è JSON
- z-ai/glm-5.3 · genesis.cast#1: in inglese
- z-ai/glm-5.3 · genesis.layouts#1: non è JSON
- z-ai/glm-5.3 · content.items#1: non è JSON
- z-ai/glm-5.3 · forge.review#1: quarta parete: simulato
- google/gemini-3.1-flash-lite · scultore: barca: [sculptor] errore: «Barca da pesca»: nessun programma valido
- google/gemini-3.1-flash-lite · scultore: rocca: [sculptor] errore: «rocca di confine»: nessun programma valido
