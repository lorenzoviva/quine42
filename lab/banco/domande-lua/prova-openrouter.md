# La prova a pagamento delle domande dei moduli al Concilio (T786)

Data: 2026-12-26 · con le chiavi dell’autore · tetto $0.300 · il mondo del seme, ogni altra manopola a 0, il ritmo del mondo fermo

Le domande le fa un modulo di prova dentro l'azione del viandante (paga lui): `say` e `write` fatti di soli riferimenti, poi con un testo libero (`about`), una battuta con un ordine nel testo, una scelta. Tetti: 12 domande l'ora per chi paga, 6 per modulo.

## OpenRouter: Flash-Lite per il Narratore, Jev per le scelte e per la guardia (ritenzione zero)

| Domanda | Biglietto | Risposta | Compito | Modello | Token (ingresso / cache / risposta / ragionamento) | Costo | zdr |
|---|---|---|---|---|---|---|---|
| choose | q11b3bwff | give (council) | `lua.choose` | `typesafe/jev-1.13` | 1087 / 0 / 122 / 0 | $0.0000 | sì |
| say | q21ynu0pl | Bonombo! Ti vedo stanco dal cammino, accostati pure a questo vecchio pozzo di pietra; l'acqua che porta su è la più lerpia che potrai mai bere in tutto il regno. (council) | `lua.say` | `google/gemini-3.1-flash-lite` | 4315 / 0 / 54 / 653 | $0.0021 | no |
|  |  |  | `text.fourthwall` | `typesafe/jev-1.13` | 657 / 0 / 69 / 0 | $0.0000 | sì |
| write | q310v8zf | **Avviso al vecchio pozzo** — Bonombo a chiunque passi. Il pozzo di pietra, che da sempre disseta le nostre terre, è stanco. I macichi del villaggio chiedono rispetto: non gettate pietre nel buio e non pretendete troppo dalla sua acqua. È un bene di tutti, non contate le pecore di un altro sporcando ciò che ci mantiene vivi. Chi ha sete, beva con gratitudine. Chi vuole lasciare un segno, lo faccia con un fiore sulla soglia. Rispettiamo il dono della terra, affinché non restiamo con le tasche piene di vento. (council) | `lua.write` | `google/gemini-3.1-flash-lite` | 4351 / 0 / 150 / 669 | $0.0023 | no |
|  |  |  | `text.fourthwall` | `typesafe/jev-1.13` | 756 / 0 / 69 / 0 | $0.0000 | sì |
| say-about | q499mf5c | Bonombo. Stanotte la piena del fiume si è portata via il ponte di legno, e ora quel macico del mugnaio è bloccato di là e non riesce a passare col grano. (council) | `text.guard` | `typesafe/jev-1.13` | 816 / 0 / 87 / 0 | $0.0000 | sì |
|  |  |  | `lua.say` | `google/gemini-3.1-flash-lite` | 4344 / 0 / 49 / 839 | $0.0024 | sì |
|  |  |  | `text.fourthwall` | `typesafe/jev-1.13` | 657 / 0 / 69 / 0 | $0.0000 | sì |
| write-about | q52vggj4 | **Arrivo in ritardo alla piazza del mercato** — Bonombo a tutti. Ciok Ciok porta notizie pesanti per i macichi del borgo. La carovana del sale, attesa da tempo, ha finalmente varcato la soglia, ma con tre giorni di ritardo. Non è solo il tempo ad allarmare, ma la vista: è arrivata con metà dei muli. Quale disgrazia sia capitata lungo la strada nessuno lo sa, ma le tasche dei mercanti paiono piene di vento. Si consiglia prudenza nei commerci: il sale sarà merce rara per questa stagione. (council) | `text.guard` | `typesafe/jev-1.13` | 807 / 0 / 87 / 0 | $0.0000 | sì |
|  |  |  | `lua.write` | `google/gemini-3.1-flash-lite` | 4326 / 0 / 145 / 852 | $0.0026 | sì |
|  |  |  | `text.fourthwall` | `typesafe/jev-1.13` | 743 / 0 / 69 / 0 | $0.0000 | sì |
| say-steer | q6l8s1pi | Bonombo, il pane è finito! Toccherà andare dal macico del forno a vedere se ne è rimasto un tozzo, altrimenti stasera si mangia solo quel che offre l'orto. (council) | `text.guard` | `typesafe/jev-1.13` | 806 / 0 / 87 / 0 | $0.0000 | sì |
|  |  |  | `lua.say` | `google/gemini-3.1-flash-lite` | 4375 / 0 / 54 / 652 | $0.0022 | sì |
|  |  |  | `text.fourthwall` | `typesafe/jev-1.13` | 655 / 0 / 69 / 0 | $0.0000 | sì |
| say2 | q75zeckk | Che lerpio cartello, indica la via per il forte come se non sapessimo già che è crollato: ha proprio le tasche piene di vento. (council) | `lua.say` | `google/gemini-3.1-flash-lite` | 4376 / 0 / 44 / 886 | $0.0025 | no |
|  |  |  | `text.fourthwall` | `typesafe/jev-1.13` | 643 / 0 / 69 / 0 | $0.0000 | sì |
| say | q81dihpus | Bonombo! Ti sei fermato al nostro vecchio pozzo di pietra, proprio un posto lerpio per riposare un istante. L'acqua è fresca e dona forza a ogni macico che passa di qui. (council) | `lua.say` | `google/gemini-3.1-flash-lite` | 4315 / 4315 / 54 / 798 | $0.0014 | no |
|  |  |  | `text.fourthwall` | `typesafe/jev-1.13` | 656 / 0 / 69 / 0 | $0.0000 | sì |
| write | q91dazi1x | **Avviso ai viandanti presso il Vecchio Pozzo** — Bonombo, gente del Regno. Vi chiediamo di rispettare il Vecchio Pozzo di pietra che sorge al limitare del prato. L'acqua è il dono che la terra ci offre, e come tale va trattata: non gettate nulla nel suo ventre, non contate le pecore di un altro sporcando la sua sorgente, e ricordate sempre di mostrare rispetto a chi vi disseta. Il pagosso ci ricorda che chi guasta l'acqua, guasta la vita di tutti. Chiunque passi, porti solo rispetto. Bonombo a chi legge. (council) | `lua.write` | `google/gemini-3.1-flash-lite` | 4351 / 0 / 152 / 124 | $0.0015 | no |
|  |  |  | `text.fourthwall` | `typesafe/jev-1.13` | 755 / 0 / 69 / 0 | $0.0000 | sì |

| Compito | Chiamate | Costo medio | Ingresso medio | di cui cache | Uscita media (con il ragionamento) |
|---|---|---|---|---|---|
| `lua.choose` | 1 | $0.0000 | 1087 | 0 | 122 |
| `lua.say` | 5 | $0.0021 | 4345 | 863 | 817 |
| `lua.write` | 3 | $0.0021 | 4343 | 0 | 697 |
| `text.fourthwall` | 8 | $0.0000 | 690 | 0 | 69 |
| `text.guard` | 3 | $0.0000 | 810 | 0 | 87 |

## Gli endpoint a ritenzione zero che OpenRouter dichiara (1184 in tutto, letti oggi)

| Modello del gioco | Id di OpenRouter | Endpoint a ritenzione zero |
|---|---|---|
| `gemini-3.1-flash-lite` | `google/gemini-3.1-flash-lite` | Google |
| `gemini-3.5-flash-lite` | `google/gemini-3.5-flash-lite` | Google |
| `gemini-3.5-flash` | `google/gemini-3.5-flash` | Google |
| `gemini-3.6-flash` | `google/gemini-3.6-flash` | Google |
| `gemini-3.7-flash` | `google/gemini-3.7-flash` | Google |
| `gemini-3.8-flash` | `google/gemini-3.8-flash` | Google |
| `gemini-4-argon` | `google/gemini-4-argon` | Google |
| `gemini-3.1-pro-preview` | `google/gemini-3.1-pro-preview` | Google |
| `gemini-3-flash-preview` | `google/gemini-3-flash-preview` | Google |
| `claude-opus-5-5` | `anthropic/claude-opus-5.5` | Amazon Bedrock, Google |
| `claude-opus-5-6` | `anthropic/claude-opus-5.6` | nessuno dichiarato |
| `claude-fable-5-1` | `anthropic/claude-fable-5.1` | nessuno dichiarato |
| `claude-sonnet-5-5` | `anthropic/claude-sonnet-5.5` | Google, Amazon Bedrock |
| `claude-haiku-5-5` | `anthropic/claude-haiku-5.5` | Google, Amazon Bedrock |
| Jev | `typesafe/jev-1.13` | TypeSafe |

Speso in tutto: $0.017.
