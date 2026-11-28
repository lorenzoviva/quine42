# La prova della via diretta ad Anthropic (T585)

Data: 2026-11-28 · con la chiave dell’autore · tetto $0.500

| Chiamata | Modello | Esito | ms | Token (ingresso / dalla cache / risposta) | Costo dall’usage |
|---|---|---|---|---|---|
| Haiku 5.5, schema | `claude-haiku-5-5` | sì: {"name":"Pendici del Pozzo Bianco","kind":"villaggio","things":[{"id":"pecore"," | 3011 | 519 / 0 / 100 | $0.0001 |
| Flash-Lite → Haiku 5.5, testo | `claude-haiku-5-5` | sì: "Scendi per il sentiero di sinistra fino al bosco di castagni, dove sgorga una f | 1198 | 54 / 0 / 55 | $0.0000 |
| Sonnet 5.5, schema nel prompt | `claude-sonnet-5-5` | sì: {"name":"Molinvalle","extra":{"fatto_1":"Il mulino di pietra sorge sul torrente  | 2208 | 163 / 0 / 172 | $0.0020 |
| Sonnet 5.5 (l’Artista), foto | `claude-sonnet-5-5` | sì: {"color":"rosso","shape":"quadrato"} | 2255 | 322 / 0 / 21 | $0.0009 |
| Opus 5.5, schema, sistema in parti (scrive la cache) | `claude-opus-5-5` | sì: {"name":"Bosco delle Querce Antiche","kind":"bosco","things":[{"id":"quercia","c | 3449 | 7988 / 0 / 108 | $0.042 |
| Opus 5.5, lo stesso sistema (legge la cache) | `claude-opus-5-5` | sì: {"name":"Palude delle Canne Sussurranti","kind":"palude","things":[{"id":"canne" | 2029 | 7988 / 7954 / 93 | $0.0036 |

In tutto: 6 chiamate · $0.05 · input 17k (cache 7954) · risposta 549 · ragionamento 0; il varco ha contato $0.049.
