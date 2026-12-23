# Il quadro

> La fotografia che l'orchestratore riscrive e che chi lo sostituisce legge per prima (`orchestra.md`, punto 7): sotto le 75 righe e i 10 000 caratteri, niente diario.
> Gli eventi sono in [`orchestrazione.md`](orchestrazione.md).

Aggiornato il 23/12/2026, epoca 1206 (claude). Crediti: vedi `stato`.

## Stato attuale

- **Orchestratore su `claude`** (Opus 5.6 dal riavvio del 23/12 05:01 CET): `claude`/`fable`/`sonnet`/`haiku` 5h **78 %** (reset **23/12 12:00 CET**), settimana `all models` **76 %**, `Fable` **61 %** (reset 24/12 17:00 CET; **promozione Anthropic fino al 03/01/2027: limiti raddoppiati**); `Gemini Models` settimana **95 %** (reset 29/12 06:08 CET), 5h **100 %** (reset 23/12 12:33 CET); `agy-opus`/`agy-sonnet` **100 %**; modalità **manuale** dal 23/12 00:46 CET: l'autore forza i lanci (`lancia Txx --rischio`) senza fermarsi per la finestra 5h fino al reset settimanale di gio 24/12 17:00 CET.
- **Generatore (`claude`, abbonamento `api: false`):** acceso, fermo per nessun universo da generare; giri `voci-sole` e `mobili` chiusi su tutti gli universi; `sidera` e `orichalcum` (modelli-mancanti) a tetto fino al 24/12.
- **Catena di T659 (ADR-0342, il mondo dalla libreria): chiusa.** L1-L9, L11 e `T713` integrati. Restano regioni già viste in acqua sul bordo.
- **Step 44 (MJ, complessi e sottosuolo), Terreno 3D e acqua (step 45), Assistente editor (A1-A6), Spazio (S6):** chiusi (base verde salvo 2 rossi locali `forte-handmade`; S6 non provato su Gemini reale).
- **Piattaforma e pipeline:** `T648` (ADR-0331), `T692` (ADR-0356, `limiti.conto.claude: 1`), `T693` (`.pipeline/PIANO.md`) attivi; graphify **tolto** (`T766`, ADR-0409; studio e prove in `docs/archivio/`). Kernel attuale: **0.14.30** (`T737`, ADR-0410). **`AGENTS.md` a 61 122 byte, vicino al tetto di 60 KiB**: chi aggiunge deve spostare il «come» nei dettagli.

## Pronti e priorità

- **Taglia minima abitabile (`T700` → `T717`-`T722`):** chiusa (`T717`-`T722` e `T676d` integrati).
- **Catena delle scale (`T696` + `D/fuori-griglia` A → `T723`-`T744`):** Tappa 1 chiusa (`T723`-`T728` integrati), Tappa 2 chiusa (`T729`-`T733` integrati, ADR-0390, 0396, 0398, 0399, 0403), Tappe 3-5 (`T734`, `T735`, `T741`, `T742` integrati, ADR-0400..0402, 0404; `T740` via `T763`, ADR-0405; `T736` integrato, ADR-0406; `T737` integrato, ADR-0410; in corso `T738`; poi `T739`, `T744` C22 (sbloccato); bloccata la prova pagata `T743` C21).
- **Idrografia (`T698`, `T701`-`T708`):** chiusa (`T701`-`T708` integrati); restano riva dei laghi e chiuse (C19); darsena fatta da `T741`.
- **In corso:** `T738` (C16 treno di più carrozze e orario, `claude`, `extra`, browser), lanciato il 23/12 alle 07:55 CET circa.
- **Riavvio da fare con l'autore:** il codice di `T765` e `T766` (integrati) vale solo dopo `ferma --dopo` e un avvio a mano, un'ultima volta; da lì in poi basta `riavvia --dopo [Txx]`.
- **Dopo `T738`:** `T739` (C17 stazioni e banchine), poi `T744` (C22 tracciati fuori griglia, `fable` `max`), approvati; uno alla volta (`limiti.conto.claude: 1`).
- **Integrati di recente:** `T737` (`40ce4d95`, C15 binario a curve ampie, scambi, mezzo `rail` da soli e in molti, ADR-0410, 0.14.30, V-061 chiusa; browser in due schede; mancano treni sotto terra, doppi binari, mezzi che nascono sui binari; non provati viadotto, due mezzi sullo stesso binario, mezzo su rotaia dal Concilio, tocco), `T766` (`51512106`, via graphify da pipeline e documenti, ADR-0409), `T765` (`dd689f56`, config riletta a ogni giro, `orchestra.sforzo` con selettore e `/sforzo`, `riavvia --dopo [Txx]`, ADR-0408; non provati la pipeline viva, `--effort` con la CLI vera nel turno dell'orchestratore, i clic sulla pagina), `T764` (`1f209bae`, Opus 5.6 nel provider `claude` e fra i modelli del gioco, predefiniti del gioco ancora 5.5, ADR-0407, 0.14.29; mancano banco pagato dello Scultore, prova di qualità e misura dei punti sulla 5.6), `T736` (`62d5bbd7`, C14 ipogei: miniere e dungeon a più piani, `delve.ts`, `world/delves.json`, ADR-0406, 0.14.28; browser su cripte di `aurora` e miniera di `orichalcum`; mancano vestito, bestie/trappole, carrelli su binari, ipogei dal Concilio; non provati multigiocatore e bocca nel colle), `T763`+`T740` (`991c7418`, C18 reti aeree accanto al sottosuolo: campate, sostegni sul ciglio, posti `pole`, ADR-0405, 0.14.27; browser di T740 su copia di `sidera`, build non provata), `T735` (`7e51175a`, C13 sottosuolo lungo i confini: fogne e metropolitana con stazioni, tombini, allaccio dei complessi, ADR-0404, 0.14.26, `COMPLEX_VERSION` 18; browser in due schede su `neapolis` nuovo; mancano vestito del set, persone e treni, passaggio sotto trincee e tunnel; non provati rilievo vero e risalita dalla bocca), `T733` (`00e13ba5`, C11 reti sulla terra già vista: rilievo del suolo libero in `world/nets.json → land`, scala senza demolizioni, cantiere a quattro fasi di un giorno, rientro sicuro, ADR-0403, 0.14.25; browser in due schede su `sidera`; mancano quarta via, `world.net_ask` tracciate, barche sotto i ponti bassi, transenne come modello), `T742` (`5e881548`, C20 impianti: voce `precinct`, centro commerciale di `neapolis` e ippodromo di `aurora` con 4 cavalli in corsa, ADR-0402, 0.14.24; browser verificato su `neapolis` e `aurora`; mancano impianti dal Concilio, aeroporto, gente nei negozi/tribuna; non provati mezzi sul piazzale nel browser e multigiocatore), `T741` (`4f0fd03a`, C19 canali: darsena, ponte alto, banchine, bitte `canal.bollard`, ADR-0401, 0.14.23; browser su `canali-colline`; mancano chiuse, canale minore sotto vie senza opera, bitte usate; non provati multigiocatore e darsena dall'alto), `T734` (`22db97bd`, C12 opere delle reti: viadotti, gallerie coperte, ponte alto, fisica a due piani, ADR-0400, 0.14.22; browser sul Far West).

## Attese dall'autore

- **L'autore torna il 23/12 fra le 13 e le 14 (ora locale):** dirgli gli esiti di `T765`, `T766`, `T737` (integrati), a che punto è `T738` e il riavvio da dare (`ferma --dopo`, poi avvio a mano).
- **Aperte a lungo termine:** D3.4 (Fase VI), `T45f` (`domande/T45f.md`), V1-V12 di D35 prima del lancio.

## Regole attive

- **Promozione Anthropic fino al 03/01/2027:** consumo settimanale e di sessione (5h) su `claude`/`fable`/`sonnet`/`haiku` **raddoppiato** (ogni task pesa ~metà rispetto alla scala Max 5x); `limiti.conto.claude: 1` e `moltiplicatoreStima: 1` restano invariati salvo istruzione dell'autore.
- **Generazione:** sull'abbonamento (`api: false`); ordine `orichalcum` → `sidera` → `aurora` → `astra` → `thalassa` (T185); riparazioni via `T709` (ADR-0375) attive al reset 5h.
- **Tetti e modelli:** tetti fissi (3 Claude, 2 `agy` con `neon` a 2); **un solo Claude alla volta** (`limiti.conto.claude: 1`, salvo `p0`); finestra 5h protetta dallo script; nessun ripiego; `neon` fuori prova per programmazione e kernel senza browser (fuori sicurezza, studi architettura, MJ); `hydrogen`/`orchestrator` in prova senza browser.
- **Qualità e disciplina:** sforzo alto; domande per intero in chat con raccomandazione; finestra 5h sempre con ora del reset; mai `git commit -a` nel base.

## Ultime 2 epoche

- **1205 (claude):** integrato `T766`; `T737` ancora in corso.
- **1206 (claude):** integrato `T737`, lanciato `T738`.
