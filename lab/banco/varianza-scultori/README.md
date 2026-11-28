# La prova pagata degli Scultori, prima e dopo T535-T536 (T571, A1-14)

Data: 2026-11-28 · Step 44 · kernel 0.12.0 · Studio: [`docs/design/markov-allineamento.md`](../../../docs/design/markov-allineamento.md) § 5.1 e
§ 8, riga A1-14 · Domanda: [`T539.md`](../../../docs/pipeline/domande/T539.md) § Domanda 1, risposta A (tre giri, **tetto 5 $** sul registro di
questa cartella) · Pagata coi crediti API di Anthropic (autore, 28/11).

T535 ha insegnato allo Scultore la semantica dell'originale (i rami come cicli, `p` moneta della sola `prl`, `path` che rifà, le forme come
ancore e la crescita che varia) e T536 gli ha dato come esempi i modelli di mxgmn (Hills, River e OpenCave3D al Paesaggista, gli estratti di
SeaVilla e ModernHouse al Capomastro e all'Architetto). Nessuno aveva ancora chiesto a un modello di scrivere programmi con quei prompt.
Questa prova lo fa, sugli stessi concetti, accanto ai prompt di prima, e conta se i programmi **variano di più fra i semi** e se sono
**migliori**.

**Spesa: 4,86 $** sul registro di questa cartella (tetto 5 $): **un giro solo**, non tre. Su Opus 5.5 sulla coda un giro costa 4,9 $, non
l'1 $ che la domanda stimava sui modelli di Google; la rocca da sola ne prende 3,5. Gli altri due giri aspettano l'autore:
[`docs/pipeline/domande/T571.md`](../../../docs/pipeline/domande/T571.md).

## In breve

1. **In un giro i prompt nuovi non alzano né la varianza né la qualità in modo misurabile.** Le mediane della forma fra i semi dei programmi
   passati sono le stesse ai semi del gioco (0,424 prima, 0,429 dopo); a semi lontani 0,418 contro 0,538, ma con nove e dieci programmi e
   differenze concetto per concetto nei due versi (il castagno varia di più prima, il cespuglio e il masso dopo). Voto medio 5,4 nei due
   bracci, 8 programmi al primo colpo su 10 nei due bracci, 5 modelli su 5.
2. **Nessuna risposta usa ciò che T535 insegna di nuovo**: su 14 risposte dello Scultore per braccio (anche le scartate), zero `<markov>`,
   zero `<path>`, zero `<convchain>`, zero `<pieces>`. Nei due bracci ogni programma passato varia con `one` e `prl` a moneta, come prima;
   Opus 5.5 scrive già programmi che variano (forma 0,2-0,6), e lo faceva anche col prompt di prima.
3. **L'unico programma statico è dopo**: la revisione della casetta del pastore ha tolto la `prl` a moneta (forma 0,007 ai semi del gioco,
   l'avviso di T537 detto), l'Artista le ha dato 6 contro il 5 della prima, ed è stata tenuta (il rango di `sculpt` guarda l'avviso solo a
   parità di voto). È un caso, non una tendenza; ma dice che la revisione può perdere la varianza che il primo programma aveva.
4. **Le rocche sono cadute nei due bracci allo stesso modo**: 0 al primo colpo su 2 per braccio (piani, porta, stanza, il programma che non
   finisce in 8 s, la cantina che dalla porta non si raggiunge: 5 scarti su 10), entrate **senza cantina**; voto 6 nei due bracci, contro il forte dell'autore 5,4 prima e 4,8 dopo (la
   scala di T371). Costano 1,77 $ e 1,71 $: ogni correzione rimanda alla CLI la richiesta col programma di prima, e la CLI la scrive in cache
   (26-51 mila token a 5 $ il milione) senza rileggerla.
5. **I semi del gioco ora sono semi qualunque** (T570): per i programmi tenuti la forma ai semi del gioco e a semi lontani è la stessa nei due
   bracci entro il rumore di sei semi (0,418 e 0,402 prima, 0,424 e 0,535 dopo; nessun tenuto è statico ai semi del gioco e vario a quelli lontani).
6. **Dopo costa il 5 % in più** (2,49 $ contro 2,37 $): l'ingresso dello Scultore è più lungo (gli esempi di mxgmn: il castagno 21 143 token
   contro 18 211), l'uscita la stessa. La cache dell'API serve la seconda chiamata dello stesso mestiere (8 713 token su 9 107 del castagno).

**La risposta di A1-14, per ora**: i prompt nuovi non cambiano ciò che Opus 5.5 scrive in un giro (stessa varianza, stessi voti, nessun
costrutto nuovo); la loro ragione resta la semantica giusta per chi i costrutti li usa. Tre giri non stanno nei 5 $: quanto vale saperlo
con più certezza è la domanda all'autore.

## Il metodo

```bash
# il giro (i due bracci in parallelo, i concetti uno dopo l'altro), sulla coda del banco pagata coi crediti API
npx vite-node lab/scripts/scultore-gemini.ts -- --specialita --a1-14 --giro giro1 --tetto 5 --coda-gioco <universes/.queue del generatore>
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
Il giro si è fermato da solo a 4,86 $.

## Il risultato (giro1)

La tabella intera, concetto per concetto, è in [`tabella.md`](tabella.md).

| | prima | dopo |
|---|---|---|
| modelli fatti | 5 su 5 | 5 su 5 |
| programmi al primo colpo | 8 su 10 | 8 su 10 |
| voto finale (castagno, cespuglio, masso, casetta, rocca) | 4, 5, 6, 6, 6 (5,4) | 5, 4, 6, 6, 6 (5,4) |
| programmi passati | 9 | 10 |
| forma dei passati: semi del gioco / lontani (mediana) | 0,424 / 0,418 | 0,429 / 0,538 |
| forma dei tenuti: semi del gioco / lontani | 0,418 / 0,402 | 0,424 / 0,535 |
| statici ai semi del gioco · con l'avviso di T537 | 0 · 0 | 1 · 1 (la revisione della casetta, tenuta) |
| che tirano a caso | 9 su 9 | 10 su 10 |
| risposte con `markov`, `path`, `convchain`, `pieces` | 0 su 14 | 0 su 14 |
| la rocca contro il forte dell'autore (su 10) | 5,4 | 4,8 |
| ingresso dello Scultore (in cache) | 255 170 token (28 %) | 307 728 token (32 %) |
| uscita | 63 186 token | 61 188 token |
| costo | 2,37 $ | 2,49 $ |

Concetto per concetto, la forma del programma tenuto ai semi del gioco / lontani e quella dei passati:

| concetto | prima: tenuto | prima: passati | dopo: tenuto | dopo: passati |
|---|---|---|---|---|
| castagno | 0,597 / 0,644 | 0,597 | 0,468 / 0,409 | 0,538 |
| cespuglio di more | 0,537 / 0,494 | 0,481 | 0,443 / 0,613 | 0,394 |
| masso | 0,418 / 0,402 | 0,428 | 0,424 / 0,535 | 0,429 |
| casetta del pastore | 0,193 / 0,268 | 0,179 | **0,007 / 0,010** | 0,286 |
| rocca di confine | 0,383 / 0,398 | 0,383 | 0,317 / 0,541 | 0,317 |

Il costo per concetto e braccio: castagno 0,15-0,16 $, cespuglio 0,11-0,12 $, masso 0,12-0,14 $, casetta 0,21-0,37 $, rocca 1,71-1,77 $.

Accanto, la coda del generatore (`universes/.queue/spesa-api-claude.json` del suo worktree, letta e non scritta): 11,04 $ nel mese
all'inizio del giro, 13,46 $ alla fine, tetto 100 $: il banco non l'ha toccata e non l'ha fermata.

## Che cosa resta

- **Due giri** per uscire dal rumore di un giro (la domanda [`T571.md`](../../../docs/pipeline/domande/T571.md)): con la rocca 4,9 $ a giro,
  senza 1,4 $.
- **La revisione che perde la varianza** (la casetta): `sculpt` sceglie per voto e guarda l'avviso solo a parità. Se si ripete nei giri,
  la revisione potrebbe ricevere l'avviso come errore (l'interruttore `VARIANCE_CHECK.error`) o il rango pesare l'avviso di più.
- **Le rocche senza cantina nei due bracci**: la cantina che dalla porta non si raggiunge è il motivo di 5 scarti su 10; non dipende da T535.
- **Il costo della rocca sulla coda**: la CLI scrive in cache ogni richiesta (anche la correzione col programma di prima) e la rilegge di
  rado; è lo stesso costo della rigenerazione dei modelli.
