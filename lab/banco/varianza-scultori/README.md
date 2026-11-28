# La prova pagata degli Scultori, prima e dopo T535-T536 (T571, A1-14)

Data: 2026-11-28 · Step 44 · kernel 0.12.0 · Studio: [`docs/design/markov-allineamento.md`](../../../docs/design/markov-allineamento.md) § 5.1 e
§ 8, riga A1-14 · Domande: [`T539.md`](../../../docs/pipeline/domande/T539.md) § Domanda 1, risposta A (tre giri, tetto 5 $), poi
[`T571.md`](../../../docs/pipeline/domande/T571.md), risposta B (giro2 e giro3 senza la rocca, **tetto 8 $** sul registro di questa
cartella) · Pagata coi crediti API di Anthropic (autore, 28/11).

T535 ha insegnato allo Scultore la semantica dell'originale (i rami come cicli, `p` moneta della sola `prl`, `path` che rifà, le forme come
ancore e la crescita che varia) e T536 gli ha dato come esempi i modelli di mxgmn (Hills, River e OpenCave3D al Paesaggista, gli estratti di
SeaVilla e ModernHouse al Capomastro e all'Architetto). Nessuno aveva ancora chiesto a un modello di scrivere programmi con quei prompt.
Questa prova lo fa, sugli stessi concetti, accanto ai prompt di prima, e conta se i programmi **variano di più fra i semi** e se sono
**migliori**.

**Spesa: 7,39 $** sul registro di questa cartella (tetto 8 $), in tre giri: giro1 coi cinque concetti, 4,86 $ (la rocca da sola 3,48 $);
giro2 e giro3 senza la rocca, 1,46 $ e 1,07 $. Su Opus 5.5 sulla coda un giro intero costa 4,9 $, non l'1 $ che la domanda di T539 stimava
sui modelli di Google: dopo il primo giro i 5 $ erano finiti, e l'autore ha scelto di fare gli altri due senza la rocca.

## In breve

**La risposta di A1-14: i prompt nuovi non alzano in modo misurabile né la varianza né la qualità di ciò che Opus 5.5 scrive.** Su 13
modelli per braccio (castagno, cespuglio, masso e casetta tre volte, la rocca una):

1. **La varianza è quasi la stessa.** La forma fra i semi dei programmi passati, ai semi del gioco: 0,424 prima, 0,441 dopo (24 e 26
   programmi); a semi lontani 0,417 e 0,491. Dei programmi tenuti 0,422 e 0,464. Concetto per concetto le differenze vanno nei due versi
   (il cespuglio varia di più prima ai semi del gioco, il masso dopo) e stanno nel rumore di sei semi (±0,05, `varianza-0-12.md` di T570).
   Statici fra i passati 2 prima e 1 dopo; fra i tenuti uno per braccio, sempre la casetta, sempre con l'avviso di T537.
2. **La qualità è la stessa.** Voto medio dell'Artista 5,1 prima e 5,2 dopo; 13 modelli su 13 nei due bracci. Al primo colpo 24 programmi su
   26 dopo contro 21 su 26 prima: la sola differenza che si ripete nei tre giri (8, 8, 8 su 8, 8, 8 dopo; 8, 6, 7 prima), piccola, quasi
   tutta della casetta (6 su 6 contro 4 su 6).
3. **Nessuna risposta usa ciò che T535 insegna di nuovo**: su 63 risposte dello Scultore (33 prima, 30 dopo, anche le scartate) zero
   `<markov>`, zero `<path>`, zero `<convchain>`, zero `<pieces>`. Opus varia già con `one` e `prl` a moneta (49 programmi passati su 50, nei
   due bracci) e lo faceva anche col prompt di prima: la semantica dell'originale gli serve dove usa quei costrutti, e non li usa.
4. **La casetta è il solo concetto dove gli esempi nuovi si vedono**: i suoi programmi passati variano di più dopo (forma 0,377 contro
   0,165) e passano tutti al primo colpo. Ma il tenuto dopo è più statico (0,029 contro 0,193): nel giro1 la revisione ha tolto la `prl` a
   moneta (forma 0,007), l'Artista le ha dato 6 contro 5, ed è stata tenuta, perché `sculpt` guarda l'avviso di T537 solo a parità di voto.
5. **Le rocche (solo giro1) sono cadute nei due bracci allo stesso modo**: 0 al primo colpo su 2 per braccio (piani, porta, stanza, il
   programma che non finisce in 8 s, la cantina che dalla porta non si raggiunge: 5 scarti su 10), entrate **senza cantina**; voto 6 nei due
   bracci, contro il forte dell'autore 5,4 prima e 4,8 dopo (la scala di T371). Costano 1,77 $ e 1,71 $: ogni correzione rimanda alla CLI la
   richiesta col programma di prima, che la CLI scrive in cache (26-51 mila token a 5 $ il milione) senza rileggerla.
6. **I semi del gioco ora sono semi qualunque** (T570): per i programmi tenuti la forma ai semi del gioco e a semi lontani è la stessa entro
   il rumore (0,422 e 0,411 prima, 0,464 e 0,490 dopo).
7. **Costano lo stesso**: 3,70 $ prima e 3,69 $ dopo. L'ingresso dello Scultore è più lungo dopo (gli esempi di mxgmn: 485 mila token contro
   445 mila), l'uscita più corta (91 mila contro 100 mila). La cache dell'API serve le chiamate dello stesso mestiere: nel giro3, coi
   prompt già scritti in cache, l'86-91 % dell'ingresso.

## Il metodo

```bash
# il giro (i due bracci in parallelo, i concetti uno dopo l'altro), sulla coda del banco pagata coi crediti API
npx vite-node lab/scripts/scultore-gemini.ts -- --specialita --a1-14 --giro giro1 --tetto 5 --coda-gioco <universes/.queue del generatore>
npx vite-node lab/scripts/scultore-gemini.ts -- --specialita --a1-14 --giro giro2 --solo castagno,more,masso,casetta --tetto 8 --coda-gioco <…>   # poi giro3
# senza chiamate: le misure e le foto di nuovo, la tabella
npx vite-node lab/scripts/scultore-gemini.ts -- --specialita --a1-14 --misura --giro giro1
npx vite-node lab/scripts/scultore-gemini.ts -- --specialita --a1-14 --tabella
# a costo zero: coi modelli locali, o con la CLI finta e una chiave finta sulla stessa via della coda
npx vite-node lab/scripts/scultore-gemini.ts -- --specialita --a1-14 --offline --giro offline --out lab/out/a1-14
npx vite-node lab/scripts/scultore-gemini.ts -- --specialita --a1-14 --chiave-finta --cli-cmd "node <abs>/lab/scripts/claude-finta.mjs <abs>/p.xml <abs>/log.jsonl --model claude-opus-5-5" --out lab/out/a1-14-coda
```

Il codice è [`lab/scripts/varianza-scultori.ts`](../../scripts/varianza-scultori.ts), sul percorso del banco di T473
([`scultore-specialita.ts`](../../scripts/scultore-specialita.ts), reso parametrico: `Prova`, `one`, `Traccia`, `measure`); la via della coda
è `claudeQueueModels` in [`claude-cli.ts`](../../scripts/claude-cli.ts); il test offline è `tests/banco-varianza-scultori.test.ts`.

**Due bracci, una sola differenza: il prompt dello Scultore.**

- **prima**: [`prima/`](prima/) sono `sculptor.md`, `sculptor/architect.md` e `sculptor/landscaper.md` di oggi col diff di T535
  (`e6da702e`) tolto, cioè quelli di `e6da702e^` con la sezione «Arms» di T549 che è venuta dopo; e senza
  `prompts/agents/sculptor/mxgmn/` (T536), così `originalExamples` non dà niente.
- **dopo**: il seme di oggi (kernel 0.12.0).

Tutto il resto è lo stesso: il kernel di oggi coi suoi controlli (anche l'avviso della varianza di T537, che il banco segna sulla chiamata),
il mondo e la guida di stile del seme, il piano del gioco (due programmi per una cosa semplice e l'Artista sceglie; uno e la revisione sotto
7 per l'edificio; i due blocchi, le correzioni e la revisione per la struttura). **Lo Scultore e l'Artista sono Opus 5.5** con lo sforzo
`low` del gioco, come nella rigenerazione dei modelli (ADR-0216): ogni chiamata è una richiesta nella coda di questa cartella
(`coda/<braccio>/`, una per braccio perché `serveOne` prende la più vecchia), servita subito da `serveOne` con `--api` (ADR-0262): la CLI
isolata, `ANTHROPIC_API_KEY` del `.env` della cartella principale solo al figlio, mai stampata né scritta (il test lo controlla), la corsa
prezzata al listino nel registro della coda (`coda/<braccio>/spesa-api-claude.json`, che dice anche la cifra della CLI). La coda del
generatore non è toccata: il banco la legge soltanto, per scriverla accanto.

**I concetti**, delle classi che devono cambiare a ogni seme (ADR-0282):

| concetto | classe | mestiere |
|---|---|---|
| Castagno | `tree` | Paesaggista |
| Cespuglio di more | `bush` | Paesaggista |
| Masso | `rock` | Paesaggista |
| Casetta del pastore | `building` | Capomastro |
| Rocca di confine (Grande, con la cantina) | `structure` | Architetto |

**Che cosa si misura.** Ogni chiamata col suo tipo, i token che la CLI dice e il costo; il verdetto del kernel su ogni programma; i voti
dell'Artista. **Ogni programma passato** (anche quello che l'Artista non ha scelto, e quello che è entrato senza la cantina) gira a sei
**semi del gioco** (`instanceSeed(1…6)`, i semi che il gioco dà alle istanze dal contratto 0.12) e a sei **semi lontani**
(`i × 2654435761 >>> 1`, quelli di T539): la **forma** è la mediana di `fillDistance` sulle 15 coppie (0 la stessa forma a ogni seme;
statico sotto 0,01, la soglia di T537). Poi i costrutti che tirano a caso (`one`, `prl` a moneta, `path`, `wfc`, `convchain`, `field`). Il
programma tenuto anche come lo misurava T473 (i nodi, le parti, la rocca contro il forte dell'autore), con le foto ai semi del gioco 1 e 2
(`<giro>/<braccio>/<concetto>/foto.png`: i quattro lati, una riga per seme; [`giro1/confronto.png`](giro1/confronto.png): il fronte e il
lato del seme 1, a sinistra prima, a destra dopo).

**Il tetto.** Il registro è la somma degli `esito.json` della cartella; un concetto non comincia se ciò che lo stesso concetto è costato
prima (la prima volta una stima) non ci sta, e una chiamata non comincia oltre `tetto − margine` (0,35 $, la chiamata più cara attesa).
Il giro1 si è fermato da solo a 4,86 $ (tetto 5 $); giro2 e giro3, col tetto 8 $, sono finiti a 7,39 $.

## Il risultato

La tabella intera, concetto per concetto e giro per giro, è in [`tabella.md`](tabella.md) (`--tabella` la rifà senza chiamate). Le foto
affiancate: [`giro1/confronto.png`](giro1/confronto.png), [`giro2/confronto.png`](giro2/confronto.png),
[`giro3/confronto.png`](giro3/confronto.png).

| tre giri | prima | dopo |
|---|---|---|
| modelli fatti | 13 su 13 | 13 su 13 |
| programmi al primo colpo | 21 su 26 (81 %) | 24 su 26 (92 %) |
| voto finale medio | 5,1 | 5,2 |
| programmi passati | 24 | 26 |
| forma dei passati: semi del gioco / lontani (mediana) | 0,424 / 0,417 | 0,441 / 0,491 |
| forma dei tenuti: semi del gioco / lontani | 0,422 / 0,411 | 0,464 / 0,490 |
| statici ai semi del gioco (passati) · con l'avviso di T537 | 2 · 2 | 1 · 1 |
| statici fra i tenuti | 1 (la casetta del giro3) | 1 (la casetta del giro1) |
| passati che tirano a caso | 23 su 24 | 26 su 26 |
| risposte con `markov`, `path`, `convchain`, `pieces` | 0 su 33 | 0 su 30 |
| la rocca contro il forte dell'autore (su 10, giro1) | 5,4 | 4,8 |
| ingresso dello Scultore (in cache) | 445 008 token (45 %) | 485 464 token (46 %) |
| uscita | 100 275 token | 91 074 token |
| costo | 3,70 $ | 3,69 $ |

Giro per giro, prima / dopo: al primo colpo 8 / 8, 6 / 8, 7 / 8; voto medio 5,4 / 5,4, 4,8 / 5,0, 5,0 / 5,0; forma dei passati ai semi del
gioco 0,424 / 0,429, 0,421 / 0,451, 0,469 / 0,445.

Concetto per concetto (i tre giri), la forma dei passati e dei tenuti ai semi del gioco / lontani e i voti:

| concetto | prima: passati | prima: tenuti | voti prima | dopo: passati | dopo: tenuti | voti dopo |
|---|---|---|---|---|---|---|
| castagno | 0,570 / 0,590 | 0,544 / 0,553 | 4, 5, 4 | 0,564 / 0,542 | 0,549 / 0,475 | 5, 4, 4 |
| cespuglio di more | 0,478 / 0,482 | 0,537 / 0,613 | 5, 4, 4 | 0,403 / 0,514 | 0,443 / 0,605 | 4, 4, 4 |
| masso | 0,420 / 0,423 | 0,418 / 0,402 | 6, 6, 7 | 0,436 / 0,476 | 0,464 / 0,493 | 6, 6, 6 |
| casetta del pastore | 0,165 / 0,198 | 0,193 / 0,268 | 6, 4, 5 | 0,377 / 0,343 | 0,029 / 0,154 | 6, 6, 6 |
| rocca di confine (giro1) | 0,383 / 0,398 | 0,383 / 0,398 | 6 | 0,317 / 0,541 | 0,317 / 0,541 | 6 |

Il costo per concetto e braccio a giro: castagno 0,11-0,19 $, cespuglio 0,07-0,12 $, masso 0,08-0,14 $, casetta 0,21-0,37 $, rocca
1,71-1,77 $. I voti bassi del castagno e del cespuglio (4-5) sono nei due bracci: l’Artista dice la chioma a colonna o il tronco corto del castagno, il
rovo alto e stretto come un pilastro invece che basso e largo.

Accanto, la coda del generatore (`universes/.queue/spesa-api-claude.json` del suo worktree, letta e non scritta): 11,04 $ nel mese
all'inizio del giro1, 13,46 $ alla fine; 30,69 $ all'inizio del giro2, 32,10 $ alla fine del giro3; tetto 100 $. Il banco non l'ha toccata
e non l'ha fermata; i registri delle code del banco dicono 3,70 $ (57 corse) e 3,69 $ (56 corse), come gli `esito.json`.

## Che cosa resta

- **La revisione che perde la varianza** (la casetta del giro1): `sculpt` sceglie per voto e guarda l'avviso di T537 solo a parità. Un
  tenuto statico per braccio in tre giri non è una tendenza; se lo diventa, l'avviso può pesare di più nel rango o diventare un errore
  (l'interruttore `VARIANCE_CHECK.error`).
- **Le rocche senza cantina nei due bracci**: la cantina che dalla porta non si raggiunge è il motivo di 5 scarti su 10; non dipende da T535.
  La rocca è misurata una volta per braccio.
- **Il costo della rocca sulla coda**: la CLI scrive in cache ogni richiesta (anche la correzione col programma di prima) e la rilegge di
  rado; è lo stesso costo della rigenerazione dei modelli.
- **Non provato**: gli Scultori di Google (Flash-Lite, Argon) coi prompt nuovi; i costrutti di T535 su un modello che li usi.
