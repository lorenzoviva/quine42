# ADR-0356 — Un tetto per conto della sessione delle 5 ore

Data: 2026-12-05 · Stato: accettato (task T692 del backlog) · Estende: ADR-0087 (tetti e slot), ADR-0115 (Fable sullo stesso conto di Claude), ADR-0119 (piani e finestra delle 5 ore), ADR-0324 (la modalità manuale dei lanci) · Riferimenti: ADR-0285 (il generatore fuori dai posti)

## Contesto

I modelli della famiglia Claude (`claude`, `fable`, `sonnet`, `haiku`, tutti sulla CLI `claude` e con `stessoContoDi: claude`) condividono la stessa sessione delle 5 ore e competono per lo stesso limite: due lanciati insieme la esauriscono.

Prima di questa decisione la pipeline li lasciava partire in parallelo: `limiti.provider.claude` era 3 e `limiti.modello` dava 3 a `claude` e 1 a `fable`, `sonnet` e `haiku`. `windowAdmits` sommava il costo stimato dei task vivi dello stesso conto, ma le stime dei task a sforzo `max` sono spesso molto sotto il consumo reale, così un `claude` e un `fable` potevano partire insieme. L'autore (5/12, dopo la regola «Un solo Claude» data a mano all'orchestratore) chiede che il limite sia strutturale nella pipeline.

## Decisione

1. **Un tetto per conto in `config.json` (`limiti.conto`)**: `limiti.conto.claude: 1`, letto da `accountCeilingOf(provider, config)` tramite `accountOf(provider, config)`. Conta tutti i task vivi che condividono quel conto (`claude`, `fable`, `sonnet`, `haiku`). `limiti.provider.claude` resta il tetto della CLI (invalicabile).
2. **In automatico (`fitsOn`)**: se i task vivi sullo stesso conto raggiungono `limiti.conto[account]`, nessun altro task di quella famiglia parte (né come nuovo lancio né in ripresa mentre un altro della famiglia gira), finché il posto del conto non si libera. I provider di un altro conto (ad esempio `agy` / `gemini` / `neon` / `agy-opus`) non sono toccati.
3. **In manuale (`launchCheck`, `launchQuestion`)**: il tetto per conto rientra nei controlli di posto (`posto`) e nel conteggio `places(prov)`: la domanda «decidi il lancio» non propone nessun modello della famiglia Claude se il posto del conto è preso (e non parte affatto se non ci sono altri provider liberi); `lancia Txx` senza `--rischio` viene rifiutato col motivo del conto pieno, mentre `--rischio` consente all'orchestratore di scavalcarlo entro i tetti invalicabili `limiti.modello` e `limiti.provider`, come per la finestra delle 5 ore e gli slot.
4. **L'urgenza dell'autore (`priorità 0`) lo scavalca**, come oggi la finestra delle 5 ore (`windowAdmits`), restando entro i tetti di modello e CLI e sopra `sogliaUnSolo`.
5. **Orchestratore e generatore restano fuori dal conto dei posti**: `live` contiene solo i task in corso; il generatore è già fuori dai posti (ADR-0285) e l'orchestratore resta protetto da `sogliaUnSolo`.
6. **Visibilità**: `stato`, `PIANO.md` (`describe`) e l'interfaccia web (`web.mjs`, `config.contoDi` e carte budget) mostrano il tetto del conto accanto al tetto del provider quando `limiti.conto` è configurato per quel conto.

## Conseguenze

- Con un task della famiglia Claude in corso (`claude`, `fable`, `sonnet`, `haiku`), la pipeline non ne lancia un altro della famiglia né in automatico né proponendolo in manuale, senza togliere la possibilità di un secondo lancio d'urgenza (priorità 0) o esplicitamente a rischio (`lancia --rischio`) entro `limiti.provider.claude`.
- Altri conti possono adottare lo stesso meccanismo aggiungendo una chiave in `limiti.conto` di `config.json`.
