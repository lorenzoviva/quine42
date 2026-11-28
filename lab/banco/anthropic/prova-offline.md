# La prova della via diretta ad Anthropic (T585)

Data: 2026-11-28 · **offline** (un Anthropic finto: niente speso) · tetto $0.500

| Chiamata | Modello | Esito | ms | Token (ingresso / dalla cache / risposta) | Costo dall’usage |
|---|---|---|---|---|---|
| Haiku 5.5, schema | `claude-haiku-5-5` | sì: {"name":"Prato","kind":"palude","things":[{"id":"pozzo","count":1}]} | 72 | 300 / 0 / 60 | $0.0001 |
| Flash-Lite → Haiku 5.5, testo | `claude-haiku-5-5` | sì: "Al pozzo, oltre il prato." | 1 | 300 / 0 / 60 | $0.0001 |
| Sonnet 5.5, schema nel prompt | `claude-sonnet-5-5` | sì: {"name":"Mulino","extra":{}} | 0 | 300 / 0 / 60 | $0.0012 |
| Sonnet 5.5 (l’Artista), foto | `claude-sonnet-5-5` | sì: {"color":"rosso","shape":"quadrato"} | 0 | 300 / 0 / 60 | $0.0012 |
| Opus 5.5, schema, sistema in parti (scrive la cache) | `claude-opus-5-5` | sì: {"name":"Prato","kind":"palude","things":[{"id":"pozzo","count":1}]} | 2 | 300 / 0 / 60 | $0.0024 |
| Opus 5.5, lo stesso sistema (legge la cache) | `claude-opus-5-5` | sì: {"name":"Prato","kind":"palude","things":[{"id":"pozzo","count":1}]} | 1 | 300 / 0 / 60 | $0.0024 |

In tutto: 6 chiamate · $0.0073 · input 1800 · risposta 360 · ragionamento 0; il varco ha contato $0.0073.
