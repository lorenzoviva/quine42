# ADR-0425 — La gente del mondo nei dati: `world.society`

Data: 2026-12-24 · Stato: accettato · Riferimenti: ADR-0166 (`src/kernel/npc/`), ADR-0341 (bivi e tratti), ADR-0343 (vite lunghe), ADR-0415 (prima nel seme, poi nel kernel), ADR-0417 (il Contratto vivente), ADR-0423 (i moduli di base e il guasto `seed:<modulo>`), studio `docs/design/confine-kernel-universo.md` § 6.4 passo 1, T790

## Contesto

`src/kernel/npc/` mescolava il motore e i validatori della società con tutte le tabelle del mondo d'esempio: dodici espressioni regolari sulle attività, ventidue sui legami, parole italiane per tratti, stadi della vita, letti, campi, botteghe e verbi umani, pool di nomi, le costanti delle vite lunghe, le fasi e gli oggetti della casa (`item.ciocco`, `item.chiodi`), i ruoli (`smith`, `farmer`), il codice casella `'p'` in `places.ts`, le inclinazioni dei bivi e le routine predefinite. In aggiunta:

- `npc/life.ts` leggeva il testo come dato (`e.text.startsWith('è nata')`, `e.text.includes('ha trovato un mestiere')`), rompendo ogni lingua diversa dall'italiano;
- la durata del giorno era cablata a 600 secondi in tre punti (`FORK_DAY` in `npc/forks.ts`, `AWAY_WORK` in `npc/away.ts`, `HOUR_SECONDS` / `25` in `npc/ventures.ts`) invece di leggere la giornata vera del mondo (`Kernel.daySeconds()`);
- `readPeople` faceva `JSON.parse` di `world/people.json` a ogni chiamata, anche dentro il ciclo a ogni secondo per squadra e materiale in `npc/worksites.ts`.

## Decisione

1. **Modulo di base `universe/modules/world.society/manifest.json`** (`kind: "data"`, senza `origin`, come da ADR-0423): contiene il campo `society` con:
   - `life` (giorni dei legami, `maxChildren`, `chance`, `order`, `weights`, `rivalThreshold`, `reflect`);
   - `ventures` (`yearDays`, regole del raccolto e della casa comune, `house` con `smallScale`, `phases`, oggetti e ruoli, `away` con `dayShare` e `depositCap`);
   - `forks` (`defaults`, `leaning`, `minWeight`);
   - `words` per lingua (`it`, `en`, `fr`, `es`): `activities`, `relations` (le 22 voci del grafo strutturale), `traits`, `names` (filler, particelle, articoli, pool per specie/genere, regole di genere), `life` (stadi, neonato, modelli di eventi e cronaca), `places` (letti, campi, botteghe), `plots` (verbi umani e particelle dei legami), `ventures` (titoli, etichette del cantiere, ricordi), `forks` (significati e battute), `routines` (`default`, `child`, `wandererChild`). Mai espressioni regolari nei dati: solo elenchi di parole o radici piane.
2. **Schema, validatore e ripiego in `src/kernel/societydata.ts`**: `societyErrors` (K2, registrato nel Contratto su `MANIFEST_FIELDS.society` e chiamato da `Validator.parseManifest`) verifica i tetti, i valori finiti, le chiavi lingua e rifiuta caratteri di espressioni regolari negli elenchi di parole. `societyOf` legge il modulo `data` valido dell'universo per la sua lingua (`languageOf`), ripiegando sul seme impacchettato (`SEED_SOCIETY`) se il modulo manca o è guasto (mentre `Kernel.seedFaults` segnala `seed:world.society`).
3. **Niente testo come dato in `npc/life.ts`**: `calendarDay` allega i metadati dell'evento (genere del neonato, primo mestiere) in una `WeakMap` in memoria, con ripiego sul registro e sul pool dei nomi se l'evento arriva da disco, senza cambiare i formati di `life.json`, `people.json` o `ventures.json`.
4. **Giornata vera in `forks`, `away` e `ventures`**: `NpcHost` espone `daySeconds()` e `society()`. `Forks.decide` usa `forkEvery(lives, daySeconds)`, `Away.awayTick` usa `awayWork(daySeconds, society)`, `Worksites.worksitePanels` e `VenturePlans.plan` passano `daySeconds` a `missingWords` e `validateVenturePlan` (`daySeconds / 24`).
5. **Cache di `readPeople` e indice O(1)**: `readPeopleView` mette in cache il parsing per testo esatto di `world/people.json` e `SocietyData`; `readPeople` restituisce una copia mutabile dalla cache senza rifare `JSON.parse`; `People.registry()` e `People.individualOf(name)` tengono una mappa per nome O(1) usata da `worksites`, `away`, `lifetimes`, `stories`, `talk` e `forks`.
6. **Cricchetto delle parole**: le 15 espressioni regolari di `npc/places.ts`, `npc/plots.ts`, `npc/society.ts` e `npc/worksites.ts` escono dal kernel (`WORLD_WORDS` scende da 111 a 96), insieme agli id cablati (`item.ciocco`, `item.chiodi`, `smith`, `farmer`, `'p'`). Le dodici estrazioni dal seme (`hashStr`, `hash32`) non cambiano.

## Conseguenze

- Sulle sei copie di riferimento (`astra`, `aurora`, `neapolis`, `orichalcum`, `sidera`, `thalassa`), registrate prima e confrontate dopo con `lab/scripts/societa-registra.ts`, 90 giorni di calendario, tutti gli abiti, tutti i bivi, le imprese da regole e la contabilità fuori vista danno **0 differenze** (tutte le sei copie hanno giornata da 600 s); sulla prova dedicata con giornata da 900 s cambiano esattamente i 3 punti corretti (`awayWorked` 144 → 216, `panelMissing` 8 → 6 ore, secondo bivio `model` → `seed`).
- Un universo può personalizzare le tabelle della sua società o cambiare lingua in `world.society` senza toccare il kernel; i test di società esistenti restano verdi senza modifiche.
- Solo il passo 1 del § 6.4 dello studio: abiti e bivi in Lua restano a `T791`, il calendario come politica a `T792`.
- Confine: seme (`universe/modules/world.society/`) e validatore/schema nel kernel (K2, K3); esposto `MANIFEST_FIELDS.society` nel Contratto. Nessun nuovo campo esce ai client (regola 8f); il contratto non si rompe, sale solo la `Z` (`0.14.41`).

## Alternative scartate

- **Mettere le tabelle in `src/kernel/npc/` come costanti importate da `bundledFiles`**: avrebbe portato tutto `universe/` nei bundle di server e sito e violato l'isolamento di `world.society` come modulo riscrivibile dall'universo. Importare direttamente il solo JSON di `world.society/manifest.json` tiene una sola fonte di verità e un bundle minimo.
- **Spostare subito anche abiti, bivi e calendario in Lua**: accoppierebbe il cambio di schema dei dati al cambio di esecuzione in Lua, rendendo impossibile verificare la parità bit-a-bit sulle sei copie prima di cambiare la politica (passi 2 e 3, `T791` e `T792`).
