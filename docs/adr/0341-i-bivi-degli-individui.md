# ADR-0341 — I bivi degli individui: `npc.decide` dell'Attore o del Narratore, `npc.choose` di Jev, il seme pesato dai tratti; tratti e opinioni nei dati dell'individuo

Data: 2026-12-03 · Stato: accettato (task T245h del backlog) · Riferimenti: D8 dell'autore (04/11) e la sua richiesta del 02/12, `docs/design/comportamento-npc.md` (sezioni 2, 8.1, 9, 10.3.4), ADR-0055 (i semi), ADR-0113 (chi paga), ADR-0116 (l'Attore), ADR-0138 (la manopola `lives`), ADR-0140 (i programmi dei mestieri), ADR-0157 (le decisioni chiuse), ADR-0166 (l'NPC come oggetto coeso), ADR-0291 (la via diretta ad Anthropic), ADR-0339 (il Narratore scrive mestieri e imprese)

## Contesto

Con i programmi dei mestieri (ADR-0140, ADR-0339) due individui con lo stesso mestiere fanno la stessa giornata: quando un compito fallisce (il
grano non c'è nel deposito, la via è chiusa) `sys.work` passa al compito dopo, per tutti allo stesso modo. Il progetto (sezione 2) chiamava
**bivio** il solo punto in cui due individui farebbero cose diverse, e voleva che a sceglierlo fosse il seme a grado 0 (Cronaca), chi recita
(l'Attore dalla scheda, o il Narratore) vicino al viandante e a gradi più alti, sempre fra opzioni chiuse ed eseguibili senza IA; e voleva tratti
e opinioni nei dati dell'individuo (sezione 8.1), perché il carattere cambi ciò che fa e non solo ciò che dice. Dal progetto, il codice di oggi
ha cambiato tre cose: il comportamento vive dietro `src/kernel/npc/` (ADR-0166), le decisioni chiuse passano da Jev (`Council.decide`,
ADR-0157) e i nomi interni sono inglesi (ADR-0153).

## Decisione

1. **Un bivio è un compito che fallisce per una ragione che il programma elenca.** I tipi sono chiusi (`FORK_WHEN`): `missing` (o
   `missing:<oggetto>`, il bivio di quella cosa sola), `blocked` (nessun posto, nessuna via, irraggiungibile, niente da usare), `full` (il
   deposito pieno). Un programma li dice in `forks` (al più 4, ognuno con 1-6 opzioni), validati per riferimento come il resto
   (`validateJobProgram`); un programma che non li dice ha quelli del kernel (`DEFAULT_FORKS`: così ogni mestiere di prima, del seme o del
   Narratore, ha i suoi bivi), `[]` nessuno. Il kernel passa i tipi a `sys.work` in `job.forks`; Lua, al fallimento, non va avanti: scrive
   `work.fork {reason, step, at}` e resta fermo, pensoso (posa `chat`). Se nessuno sceglie entro 30 secondi del mondo va avanti da sé, come
   prima: il pavimento non dipende dal kernel né da un modello (regola 7).
2. **Le opzioni sono un elenco chiuso** (`FORK_OPTIONS`: `continue`, `wait`, `go_home`, `give_up`, `ask_neighbour`, `ask_wanderer`, `buy`,
   `pray`); ognuna è qualche compito del vocabolario che il **kernel** scrive dopo quello fallito (`forkTasks`), o al posto del resto della
   fase (`go_home`, `give_up`): aspettare o pregare e riprovare, prendere la cosa al deposito della piazza, andare dal vicino (che ne dà una se
   la porta) o dal viandante e chiederla. Mai Lua dal modello. Il posto di chi si va a chiedere sta in `job.spot` (`where: "spot"`, solo nei
   compiti del kernel, mai in un programma). Restano solo le opzioni fattibili lì: un vicino entro 15 caselle, un viandante entro 10, la cosa
   nel deposito; nessuna, e vale `continue`. Al più due bivi a fase per individuo, poi `sys.work` non ne riceve più.
3. **Chi sceglie.** Il **seme** (`seedFork`): un'estrazione dal seme dell'universo, dal nome, dal giorno, dalla fase, dal compito e dal tipo
   (mai dall'orologio, ADR-0055), pesata dai tratti (`FORK_LEANING`: chi è devoto prega, chi è diffidente non chiede); è la scelta a `lives`
   0, lontano dai viandanti, coi modelli locali, in pausa, a generazione ferma, oltre il ritmo, e il pavimento di ogni altra. Vicino a un
   viandante (10 caselle: chi non si vede non recita, come i dialoghi) e dentro il ritmo, **chi recita gli individui**: con l'Attore acceso
   l'Attore dalla scheda, con l'Attore spento il Narratore dalla persona (`npc.decide`, `npcDecide`: una scelta a `enum` fra le opzioni e una
   battuta detta ad alta voce); con l'Attore spento e Jev presente, una **decisione chiusa** (`npc.choose`, `Council.decide`, la scelta del
   seme come `rule`, solo dati del mondo: nome, mestiere, tratti, opinioni, luogo, situazione), senza battuta: la dice il kernel. Una scelta
   fuori elenco o un errore valgono la scelta del seme (non `aspetta`, come diceva il progetto: il pavimento delle decisioni chiuse è la regola
   di oggi, ADR-0157).
4. **Il ritmo**, sulla manopola `lives` (nessuna regolazione nuova, già fissa a partita in corso, ADR-0133): un bivio alla volta coi modelli,
   uno ogni 20 secondi del mondo in tutto, e per lo stesso individuo uno ogni `forkEvery(lives)` = un quarto di giorno / `lives²` (una fase a 1,
   Teatro; un giorno a 0,5, Vita; sei giorni a 0,2, il «Low Detail»; mai a 0, Cronaca).
5. **Chi paga**: un bivio lo alza il mondo (un compito che fallisce), quindi `comune` (regola 8i), detto esplicito alla chiamata. Nessun
   messaggio del viandante lo causa oggi; quando uno lo farà (il progetto: «accetto?» quando porta materiale), passerà il suo `chi` dopo
   l'`await` come `npc.reply` (V-022).
6. **Tratti e opinioni** stanno nell'individuo (`world/people.json`): `traits`, otto assi chiusi da −1 a 1 (`TRAITS`, con le parole del
   mondo in `TRAIT_WORDS`), e `opinions`, al più sei `{about, text, strength}`, del mondo. Li scrive il Narratore in `npc.individuate` (schema
   esteso, non per gli animali); un asse non detto viene dal seme e dal nome, lieve (−0,3..0,3, `traitsOf`): un individuo di prima è
   qualcuno di qualunque, sempre lo stesso. Si leggono entro i limiti (`readTraits`, `readOpinions`), vanno nella scheda dell'Attore
   (`npcSheet`) e nella sua impronta **solo quando ci sono**, così nessuna scheda di prima si riscrive. Nessuna battuta, nessun bivio, nessuna
   trama li cambia: lo farà la riflessione (T245i).
7. **Il confine**: tutto in una parte nuova dell'NPC, `npc/forks.ts` (→ `people`, `trades`), i dati in `npc/jobs.ts` e `npc/society.ts`; il
   kernel non cambia (la facciata dà `forkCounts` e `decideFork`, la seconda per il banco). Lua: `sys.work` del seme (che `upgradeFromSeed`
   porta agli universi che non l'hanno riscritto).

## Conseguenze

- Kernel **0.13.25**: i campi nuovi (`forks` nei programmi, `traits` e `opinions` negli individui, `job.forks`, `job.spot`, `work.fork`) sono
  aggiuntivi; un universo di prima resta buono e ha i bivi del kernel.
- Il censimento ha due righe in più (`npc.decide`, `npc.choose`, 64), sulla manopola `lives`; la stima dell'ora conta i bivi
  (`FORKS_SEEN`: sei individui in vista, un bivio in circa un terzo delle loro fasi, un'ipotesi finché una partita non lo misura) con l'Attore
  sul suo modello o col Narratore, o Jev.
- I costi misurati su una copia di valmora con chiamate vere sulla via diretta ad Anthropic (`lab/scripts/bivi-npc.ts`): sei bivi del
  Narratore su Haiku 5.5, 8 600 token d'ingresso (7 000 dalla cache quando c'è), ~60 di risposta, 0,0008 $ l'uno, 0,005 $ in tutto; sei
  dell'Attore su Sonnet 5.5 dalla scheda, 8 300 token, 0,013 $ l'uno (0,004 $ con la cache), 0,075 $ in tutto
  (`lab/banco/bivi/misura.md`, `misura-attore.md`). A Teatro, ~43 bivi l'ora: ~0,03 $ col Narratore, ~0,5 $ con l'Attore su Sonnet.
- Non fatto: il Narratore non scrive i `forks` in `job.program` (valgono quelli del kernel); i bivi che il progetto alzava dal calendario o
  dal viandante (`pioggia`, `notte`, `chiesto:<cosa>`, `lite`, `impresa:ferma`) e le opzioni `ripara`, `aiuta`, `ignora` aspettano chi li
  alzi; la cronaca delle scelte è di T245i.

## Sicurezza

Nessuna superficie nuova: nessuna rotta né messaggio; i bivi li alza Lua del seme e li sceglie il kernel; le opzioni sono a `enum`, mai testo
eseguito, e una risposta fuori elenco vale il seme; a Jev e ai modelli solo dati del mondo (nessun testo del viandante); paga `comune`, coi
tetti e i modelli locali di chi non ha crediti come ogni spesa comune; `traits` e `opinions` passano da `readPeople` entro i limiti.
