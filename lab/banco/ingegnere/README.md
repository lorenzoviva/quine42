# Il banco dell'Ingegnere a turni (T787)

Data: 2026-12-24 · kernel 0.14.46 (con `council.ask`, l'ora e l'atmosfera, le cose che restano e le azioni di forma: `T801` e `T802` nel base) ·
Studio: [`docs/design/confine-kernel-universo.md`](../../../docs/design/confine-kernel-universo.md) §§ 7.2-7.3 · Risposta 7 A dell'autore: prima il
banco, e se il ciclo non batte la chiamata sola ci si ferma al livello forte senza ciclo.

La domanda: un Ingegnere che lavora a turni, con gli strumenti del kernel, scrive moduli migliori di uno che risponde in una volta?

## In breve

1. **Il ciclo com'è scritto nel § 7.2 non vince.** Batte la chiamata di oggi sui modelli piccoli, è pari su Sonnet e **perde a `max`**: con Opus 5.6
   4,9 contro 6,5, e nessuna delle quindici volte è arrivato a consegnare: lo ferma il tetto di 0,60 $ al terzo turno.
2. **La chiamata di oggi è debole per ciò che non le si dice.** L'Ingegnere non sa quali oggetti ha il mondo (indovina l'id della moneta) e
   cade in quattro trappole del kernel che il riferimento dell'API non nomina. Dirgliele, nella stessa chiamata e allo stesso prezzo, vale più del
   ciclo: **53 confronti vinti a 10** su cinque modelli. È la cosa da fare per prima, a ogni livello.
3. **Un ciclo corretto e avvertito vince ancora**, ma non dappertutto: a `max` 12 confronti a 3, a `standard` su Haiku 13 a 2; a `strong` su Sonnet
   perde 4 a 11.
4. **Sopra `max` non c'è margine**, con ciò che oggi si dice all'Ingegnere: Fable 5.2, visto accanto a Opus 5.6, prende 4,1 contro 7,6 in una
   chiamata e 5,4 contro 5,5 nel ciclo, a un prezzo a token doppio.

## La raccomandazione, livello per livello

«Avvertita» è la chiamata di oggi che riceve in più gli oggetti del mondo e le trappole ([sotto](#perché-la-chiamata-di-oggi-è-debole)); «ciclo corretto» è il
ciclo del § 7.2 avvertito allo stesso modo e corretto nei [due punti che lo rovinavano](#che-cosa-rovinava-il-ciclo). Voti da 0 a 10 dello stesso giudice; per Claude su
quindici richieste, per Google su dieci (nove per Flash avvertita); un modulo che non entra vale 0.

| Livello | Modello | Oggi | Avvertita | Ciclo corretto | Che cosa fare |
|---|---|---:|---:|---:|---|
| `standard` | Haiku 5.5 | 2,2 · 0,003 $ | 3,6 · 0,004 $ | **6,3 · 0,014 $** | **ciclo corretto**, 6 turni: è il guadagno più grande e resta sotto i due centesimi |
| `standard` | Gemini 3.1 Flash-Lite | 1,5 · 0,018 $ | **4,3 · 0,009 $** | provato in `T788`: perde | **chiamata sola avvertita**; il ciclo del § 7.2 fa 2,3, quello corretto col codice del gioco perde 4 confronti a 6 al doppio del prezzo ([sotto](#il-ciclo-nel-gioco-e-flash-lite-t788)) |
| `strong` | Sonnet 5.5 | 3,5 · 0,061 $ | **6,1 · 0,061 $** | 5,9 · 0,103 $ | **chiamata sola avvertita**: il ciclo costa 1,7 volte tanto e perde 4 a 11 |
| `strong` | Gemini 3.8 Flash | 2,1 · 0,026 $ | **5,0 · 0,034 $** | non provato | **chiamata sola avvertita**: il ciclo del § 7.2 fa 3,3 a 0,104 $, e Flash non serve quasi niente dalla cache |
| `max` | Opus 5.6 | 6,1 · 0,275 $ | 7,3 · 0,248 $ | **7,7 · 0,433 $** | **ciclo corretto**, tetto 0,60 $: mezzo punto in più al 75 % di spesa in più, 12 confronti a 3. Se se ne fa una sola, l'avvertita. Nel gioco, a cache fredda, sono due turni e 0,46 $, con la regola dei soldi di un turno ([sotto](#il-ciclo-nel-gioco-e-flash-lite-t788)) |
| `max` | Gemini 4 Argon | — | — | — | **non provato**, i soldi non bastavano. Dai token di Flash al suo prezzo: circa 0,18 $ la chiamata, 0,40 $ il ciclo corretto. Partire con la chiamata avvertita |

Per `T788`: la regola della risposta 7 A, alla lettera, dice di fermarsi (il ciclo del § 7.2 non batte la chiamata sola). Il ciclo corretto sì, a `max` e su
Haiku. Quindi: **prima l'avviso e i difetti del kernel** ([sotto](#che-cosa-chiede-al-kernel)), che valgono per tutti e costano poco; **poi il ciclo corretto, a `max` e a `standard`
su Haiku**, mai a `strong`. Il testo del task oggi dà i turni a `strong` e `max`: va cambiato.

I livelli restano distinti. Visti insieme dallo stesso giudice, dieci richieste:

| Livello e modo | Voto | Volte prima |
|---|---:|---:|
| Opus, ciclo corretto | 8,4 | 8 |
| Opus, come oggi | 6,9 | 2 |
| Sonnet, avvertita | 5,0 | 0 |
| Haiku, ciclo corretto | 4,9 | 0 |

Haiku nel ciclo corretto vale quanto Sonnet avvertito, a un quarto del prezzo.

## Perché la chiamata di oggi è debole

Quattro cose che il riferimento dell'API non dice, trovate leggendo i giudizi; le prime due provate nel kernel, le altre lette nel codice:

- **`type(x)` di ciò che viene dal kernel dice `"userdata"`**, non `"table"`: un componente di `ecs.get`, un valore di `world.store_get`, le liste di
  `world` (solo `world.day()` è una tabella vera). Chi controlla ciò che legge con `type(x) == "table"` butta via i propri dati. Ci cade di più **chi
  programma meglio**: nella chiamata di oggi 8 moduli su 10 di Fable, 4 di Sonnet, 1 di Opus. Prezzi che non si muovono, conti che si azzerano a ogni pulsante.
- **Ciò che sta in un componente del viandante sparisce** quando il mondo si riapre, e chi arriva dopo non l'ha mai avuto. Il riferimento lo dice
  del magazzino, non dei componenti di partenza.
- **L'id del pannello** (`ui.slot(panel, …)`) è il nome della meccanica in minuscolo: nessuno glielo dice, e se lo inventa.
- **`world.say` dentro `update`** arriva a chi sta agendo in quel momento, non al viandante a cui si pensa.

E **gli oggetti del mondo**: la Fucina delle meccaniche nomina solo ciò che si indossa o si impugna. «Si paga in monete di rame» diventa
`item.rame`, `item.moneta_rame`, e il pulsante risponde per sempre che non hai monete. Dire solo gli oggetti (il braccio `contesto`) vale poco più di un punto su
tutti tranne Opus, che se la cava; le trappole danno il resto.

Il segno più netto non viene dal giudice. Fra i moduli a cui la richiesta chiede di durare, il numero che il pannello mostrava c'è ancora
dopo aver chiuso e riaperto il mondo in **25 casi su 62** senza l'avviso, in **44 su 46** con l'avviso.

L'avviso è `TRAPS` in [`lab/scripts/ingegnere-ciclo.ts`](../../scripts/ingegnere-ciclo.ts), 1 100 caratteri. Dal kernel 0.14.54 non ha più la prima voce, che non è più vera: i
numeri di questa pagina l'avevano.

## Che cosa rovinava il ciclo

- **Entrava una prova.** Un modello forte usa il banco per capire il mondo: ci mette un modulo provvisorio che fa nascere un abitante, alza un muro e
  stampa ciò che vede, e scrive «da non consegnare». Poi il tetto finisce, e la regola del § 7.2 («entra l'ultimo pacchetto validato») fa entrare
  proprio quello. Nella furtività di Opus il voto è 0, nella fionda 2.
- **Nessuno gli dice che i soldi stanno finendo.** Gli si annunciano 8 turni, e ne ha 3. Una testa di 26 000 token e risposte di 4 000 (lo studio ne stimava 14 000 e
  1 500) fanno 0,18 $ a turno.

Il ciclo corretto ha due righe in più: un pacchetto si può dire **prova** (`probe`), serve a quel turno e non entra mai; e l'ultimo turno si annuncia **anche
quando i soldi bastano per uno e non per due**. Opus consegna 13 volte su 15 invece di 0, in 2,4 turni.

Altre cose viste, che `T788` deve sapere:

- **Gemini lascia fuori i campi facoltativi.** Con un pacchetto tutto facoltativo Flash e Flash-Lite hanno risposto sei turni di fila con nome e
  pannello, mai il codice. Lo schema del primo turno deve volere il modulo intero, quelli dopo almeno codice e casi.
- **I casi dell'Ingegnere dicono poco.** Li scrive lui e guardano ciò che già funziona. Flash-Lite, che non riusciva a dare una moneta al caso, ha
  fatto regalare monete al modulo. E non mostrano che cosa si dimentica: alla riapertura il ciclo del § 7.2 ritrova i suoi numeri 10
  volte su 21, la chiamata sola 8 su 24. La **prova nel mondo** di questo banco (`prove.ts`: ogni pulsante, un giorno, la riapertura, due viandanti) lo mostra, e può diventare uno strumento o un controllo del kernel.
- **Una revisione sola con quella prova** (il braccio `revisione`, due chiamate, senza trappole) vale quanto l'avviso a `max`, meno altrove: non lo sostituisce.
- Più chiamate insieme nello stesso turno (leggere tre file, validare e provare) sono ciò che tiene i turni sotto i quattro.

## Che cosa chiede al kernel

Difetti e mancanze trovati qui, da pianificare. Questo task non ha toccato `src/`. I punti 1, 2 e 5 li ha corretti `T804`
([ADR-0435](../../../docs/adr/0435-cio-che-il-kernel-da-a-lua-e-una-tabella.md), kernel 0.14.54): `type` dice `"table"`, una lista vuota resta una lista, il banco ha i luoghi e la scena.

1. **Le tabelle del kernel in Lua**: `type` dovrebbe dire `"table"`. O le letture diventano tabelle vere, come gli eventi (ADR-0421), o il
   riferimento lo dice.
2. **Una lista vuota messa nel magazzino torna come un oggetto**: `#` resta 0 qualunque cosa vi si aggiunga. Il torneo di Sonnet riempiva i posti con
   `while #s.names < 4`: il ciclo non finisce, il kernel lo taglia a 2 secondi, **a ogni tick**, e il mondo sta fermo. La regola 7 regge (niente cade), ma non si gioca. Trovato
   dopo: all'avviso manca.
3. **Il contesto dell'Ingegnere**: gli oggetti del mondo con l'id, e i moduli che si possono posare: senza, `world.place("steccato")` è rifiutato per sempre
   e metà di «costruire» non accade mai.
4. **Un tetto ai token di risposta** nelle chiamate del gioco (`maxOutputTokens`): senza, una risposta su dieci di Flash e una su venticinque di
   Flash-Lite non finisce mai: 65 000 token che si ripetono (0,10 $ su Flash-Lite, quasi venti volte una chiamata) o cinque minuti e nessuna risposta.
5. **Il banco**: `world.places` vi fallisce (`Cannot read properties of undefined (reading 'config')`). E lo schema dei casi non offre all'Ingegnere il
   terreno né le cose della scena, che `cleanCases` già accetta (`terrain`, `entities`): la pesca non ha acqua e la furtività non ha abitanti. Va con il
   «banco su un luogo pianificato» di `T788`.

## Il ciclo nel gioco, e Flash-Lite (T788)

Data: 2026-12-26 · kernel 0.14.66 · [ADR-0446](../../../docs/adr/0446-il-pacchetto-di-moduli-e-l-ingegnere-a-turni.md). Il ciclo corretto è entrato nel kernel
(`src/kernel/agents/engineerloop.ts`), acceso a `max` su Opus 5.6 e a `standard` su Haiku 5.5, con tre cose che questo banco non aveva: una meccanica può arrivare in un
**pacchetto** con le sue cose, i suoi strumenti e i suoi oggetti, tutto o niente; il kernel **prova** da sé ciò che sta per entrare (la prova nel mondo di `prove.ts`, portata nel
kernel in miniatura: `src/kernel/trial.ts`) e la dà all'Ingegnere col banco; e la chiamata sola rimanda una volta la prima risposta che in quella prova ha guasti. Due bracci nuovi
passano dal codice del gioco (`Kernel.forgeMechanic`): `gioco` (una chiamata, e una seconda coi motivi) e `gioco-turni` (il ciclo). Le prime dieci richieste, una corsa ciascuna;
il giudice cieco è Opus 5.6 e vede i due moduli di ogni richiesta, con le cose e gli oggetti che portano.

| Riga | Braccio | Entra (alla prima) | In un pacchetto | Casi che passano | Ricorda | Voto | Chiamate | Prompt (dalla cache) | Uscita | $ a richiesta |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `standard`, Flash-Lite 3.1 | gioco | 8 (4) | 0 | 7/10 | 2/3 | 4,1 | 1,7 | 37k (81 %) | 6,5k | 0,012 |
| | gioco-turni | 10 | 4 | 9/12 | 3/4 | 3,4 | 4,1 | 100k (84 %) | 10,9k | 0,022 |
| `standard`, Haiku 5.5 | gioco | 8 (4) | 2 | 13/17 | 2/3 | 4,2 | 1,6 | 56k (65 %) | 10,1k | 0,008 |
| | gioco-turni | 10 | 1 | 18/18 | 4/4 | 5,2 | 4,0 | 168k (64 %) | 11,2k | 0,014 |

| | Flash-Lite | Haiku |
|---|---:|---:|
| gioco-turni contro gioco (chi non entra perde) | 4 a 6 | 6 a 4 |
| dove entrano tutti e due | 2 a 6 | 4 a 4 |

- **Su Flash-Lite il ciclo non vince**, ed era la domanda approvata dall'autore: entra sempre (10 su 10 contro 8), ma dove entrano tutti e due il giudice sceglie la chiamata
  sola sei volte su otto. Per far passare i controlli Flash-Lite semplifica: una ruota che non gira mai, chi è acquattato che non rallenta, stagioni che non cambiano il cielo.
  Costa quasi il doppio. **Lì resta la chiamata sola**, come su Gemini 3.8 Flash e su Argon.
- **Su Haiku vince ancora, di meno**: 6 a 4, dove al banco di prima erano 13 a 2. Il vantaggio che resta è che col ciclo entra sempre; dove entrano tutti e due sono pari. La
  chiamata sola è cresciuta (da 3,6 a 4,2; 5,3 fra quelli entrati): la prova del kernel le rimanda la prima risposta. Dieci richieste e una corsa: sei a quattro sta dentro il
  rumore di un voto, e non smentisce né conferma i 13 a 2. I voti di questa tabella non si confrontano con quelli delle tabelle di prima (gruppi diversi).
- **Tutto o niente costa a chi sbaglia.** Le quattro richieste non entrate con la chiamata sola: due volte un id che il codice nomina e che non esiste né nel mondo né nel
  pacchetto, una volta `on_event` senza `events`, una volta un errore di Lua in una cosa. Col ciclo il motivo torna e si corregge. Nessuno dei 36 moduli entrati ha guasti nella prova nel mondo di `prove.ts`: li ferma prima la
  prova del kernel.
- **I pannelli di una cosa** (la domanda lasciata da `T782`): una richiesta in più, `bacheca` (una bacheca degli avvisi in piazza col suo elenco e la sua riga; `BUNDLE_REQUESTS`
  in [`richieste.ts`](richieste.ts)). Opus 5.6 a turni: valida alla prima stesura, un sistema senza scheda che posa la bacheca e la bacheca col suo pannello, tre casi su tre; giocata
  nel browser, funziona (`docs/catture/T788/`). Haiku 5.5 a turni: entra al quarto turno, ma come scheda dell'inventario, senza la cosa nel mondo. Flash-Lite in una chiamata: non
  entra in due risposte (un elenco senza `field`, `on_event` senza `events`).
- **A `max` il ciclo fa due turni, non uno: i soldi di un turno.** La prima misura, quattro richieste col ciclo del gioco (mercato, banca, furtività e la bacheca), ognuna
  a cache fredda: il primo turno costa 0,31-0,38 $ al listino (37 000 token di prompt, 27 600 dei quali sono la testa scritta in cache, e una risposta di 6 000-9 600), e la
  regola delle chiamate sole, «una in più cara quanto la più cara», chiudeva lì il ciclo quattro volte su quattro: entrava la prima stesura, e l'Ingegnere non leggeva mai che
  cosa ne dicevano il banco e la prova. Al banco di prima i turni erano 2,4 perché la testa (26 000 token) era quasi sempre già in cache dalle corse accanto: lì il primo turno
  costava 0,20 $. Nel gioco una meccanica si chiede ogni tanto, e la cache è fredda. Ora il kernel **stima il prompt del turno dopo** (la testa letta dalla cache a un
  venticinquesimo, la conversazione cresciuta a un token ogni due caratteri) e **ciò che resta del tetto è lo spazio della risposta**: la chiamata è tagliata lì, e
  all'Ingegnere si dice quanto spazio ha. Le misure a cache fredda (`--fredda`), sulle stesse quattro richieste:

  | La regola | Consegnano al secondo turno | $ a richiesta | Che cosa entra |
  |---|---:|---:|---|
  | una in più, cara quanto la più cara (ADR-0424) | 0 su 4 | 0,34 | la prima stesura, mai riletta |
  | il turno dopo stimato con una risposta lunga quanto la più lunga | 1 su 4 | 0,39 | la prima stesura tre volte su quattro |
  | **lo spazio della risposta dato dai soldi** (quella del kernel) | **4 su 4** | **0,457** (0,43-0,48) | ciò che l'Ingegnere consegna dopo aver letto banco e prova |

  Con l'ultima: 12 casi su 12, nessun guasto nella prova nel mondo, due pacchetti di tre moduli; il secondo turno costa 0,09-0,18 $ e in tre richieste è un `submit` (la
  stesura reggeva), in una riscrive codice e casi («la mia prova del muro non provava niente: quell'abitante non aveva `mind`»). Un terzo turno nei 0,60 $ non ci sta quasi
  mai: con 1 $ ce ne starebbero tre, ed è una decisione dell'autore. A cache calda (le stesse richieste rifatte entro l'ora) i turni sono 2-3 e la richiesta costa
  0,31-0,42 $. Niente giudice su queste quattro: dicono che il ciclo gira, non di quanto è migliore. Una misura in mezzo non è in tabella: una stima che contava corti i token
  della conversazione (tre caratteri a token: nei testi dell'Ingegnere sono 2,6) e larga la testa in cache aveva lasciato partire il secondo turno tre volte su quattro.
- **Quanto è costato**: 0,362 $ veri sulla chiave di Google (le venti corse 0,346 $, la bacheca 0,016 $; tetto 0,40 $ nel registro del freno). Claude sull'abbonamento: al
  listino 0,22 $ di Haiku, 7,85 $ di Opus (le quattro richieste cinque volte: la prima misura, una a cache calda, tre a cache fredda), 1,45 $ di giudizi.

```sh
npx vite-node lab/scripts/banco-ingegnere.ts -- --righe standard-google --bracci gioco,gioco-turni --tetto 0.40   # le corse, col codice del gioco
npx vite-node lab/scripts/banco-ingegnere.ts -- --prove --righe standard-google --bracci gioco,gioco-turni
npx vite-node lab/scripts/banco-ingegnere.ts -- --giudizio claude-opus-5-6 --righe standard-google --bracci gioco,gioco-turni --gruppo t788
npx vite-node lab/scripts/banco-ingegnere.ts -- --righe max-claude --bracci gioco-turni --richieste bacheca                # un pacchetto con una cosa e il suo pannello
npx vite-node lab/scripts/banco-ingegnere.ts -- --righe max-claude --bracci gioco-turni --richieste mercato,banca,furtivo,bacheca --paralleli 4 --fredda --out lab/out/ingegnere-fredda   # Opus a cache fredda
npx vite-node lab/scripts/banco-ingegnere.ts -- --rapporto --righe standard-google,standard-claude,max-claude --bracci gioco,gioco-turni --scrivi --esiti lab/banco/ingegnere/esiti-t788.json
```

I numeri di ogni corsa di questa sezione stanno in [`esiti-t788.json`](esiti-t788.json) (46 righe: le venti su Flash-Lite, le venti su Haiku, la bacheca sui tre modelli, le tre
richieste di Opus a `max`; le quattro di Opus sono quelle dell'ultima misura a cache fredda), accanto all'[`esiti.json`](esiti.json) di T787, che non è toccato.

## Come si è misurato

- **Dieci richieste** del catalogo di T183, una per genere di cosa che un modulo deve fare ([`richieste.ts`](richieste.ts)): mercato (8), leggi e taglie (9), costruzioni (10),
  stagioni (11), banca (15), bisca (5), tiro (3), furtività (22), pesca (32), giornale (33). Dette come le dice il Concilio, senza nominare
  primitive. **Altre cinque** (torneo, elezione, lettere, epidemia, temporale) scritte dopo, per provare l'avviso su richieste da cui non veniva.
- **Il mondo** è il seme, in memoria. La chiamata sola è quella della Fucina (`designMechanic`, e la seconda con i motivi se la prima è rifiutata);
  il ciclo ha i cinque strumenti e i percorsi leggibili del § 7.2. Ragionamento `low`, quello del gioco.
- **Se entra e se i casi passano** lo dicono il validatore e `runCase`, gli stessi del gioco. **La prova nel mondo** è uguale per tutti e non
  sa niente del modulo.
- **Il giudizio cieco** ([`giudice.ts`](giudice.ts)): il giudice vede la richiesta, che cosa un modulo deve fare per soddisfarla, e i moduli di un modello chiamati A, B, C
  in ordine sorteggiato, col codice, i casi e la prova. Mai chi li ha scritti, come, in quanti turni. Giudica Opus 5.6; Sonnet 5.5 ha rifatto il
  confronto finale e quello con Fable.

### Tutte le righe

Le prime dieci richieste, tranne dove si dice 15. «Ricorda»: fra i moduli che dovevano durare e avevano cambiato un numero, quanti lo ritrovano alla riapertura.

| Riga | Modo | Richieste | Entra (alla prima) | Casi che passano | Ricorda | Voto | Chiamate | Prompt (dalla cache) | Uscita | $ a richiesta |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| oltre `max`, Fable 5.2 | singola | 10 | 10 (8) | 20/24 | 1/3 | 5,0 | 1,2 | 29k (71 %) | 8,9k | 0,443 |
| | ciclo § 7.2 | 10 | 10 | 24/24 | 2/4 | 6,2 | 2,8 | 88k (67 %) | 10,8k | 0,733 |
| `max`, Opus 5.6 | singola | 15 | 15 (13) | 33/36 | 6/6 | 6,1 | 1,1 | 27k (75 %) | 11,9k | 0,275 |
| | ciclo § 7.2 | 15 | 15 | 32/37 | 4/4 | 4,7 | 2,9 | 106k (58 %) | 14,0k | 0,513 |
| | contesto | 10 | 10 (9) | 23/23 | 4/4 | 6,6 | 1,1 | 27k (84 %) | 9,7k | 0,221 |
| | revisione | 10 | 10 (10) | 24/24 | 4/4 | 7,5 | 2,0 | 55k (82 %) | 15,5k | 0,367 |
| | avvertita | 15 | 15 (14) | 36/38 | 3/3 | 7,3 | 1,1 | 27k (82 %) | 11,0k | 0,248 |
| | ciclo avvertito | 15 | 15 | 36/40 | 4/4 | 5,8 | 2,6 | 88k (65 %) | 13,8k | 0,442 |
| | ciclo corretto | 15 | 15 | 33/33 | 4/4 | 7,7 | 2,4 | 76k (62 %) | 13,9k | 0,433 |
| `strong`, Sonnet 5.5 | singola | 15 | 15 (12) | 20/29 | 1/4 | 3,5 | 1,2 | 29k (82 %) | 4,6k | 0,061 |
| | ciclo § 7.2 | 15 | 13 | 13/17 | 3/6 | 3,9 | 4,3 | 116k (80 %) | 10,7k | 0,174 |
| | contesto | 10 | 10 (9) | 18/21 | 2/4 | 4,9 | 1,1 | 27k (83 %) | 3,6k | 0,049 |
| | revisione | 10 | 10 (9) | 16/19 | 3/5 | 5,5 | 2,0 | 53k (84 %) | 6,6k | 0,091 |
| | avvertita | 15 | 15 (13) | 24/28 | 2/3 | 6,1 | 1,1 | 29k (82 %) | 4,5k | 0,061 |
| | ciclo avvertito | 15 | 15 | 17/18 | 6/6 | 5,4 | 3,9 | 116k (75 %) | 14,9k | 0,231 |
| | ciclo corretto | 15 | 15 | 21/21 | 5/6 | 5,9 | 2,6 | 73k (76 %) | 5,4k | 0,103 |
| `strong`, Gemini 3.8 Flash | singola | 10 | 8 (5) | 14/16 | 0/2 | 2,1 | 1,3 | 18k (15 %) | 3,9k | 0,026 |
| | ciclo § 7.2 | 10 | 9 | 9/13 | 0/2 | 3,3 | 5,5 | 136k (15 %) | 4,4k | 0,104 |
| | contesto | 10 | 8 (4) | 9/11 | 0/4 | 3,4 | 1,4 | 22k (21 %) | 3,6k | 0,027 |
| | revisione | 10 | 8 (7) | 6/12 | 2/4 | 4,0 | 1,8 | 32k (14 %) | 6,9k | 0,047 |
| | avvertita | 9 | 7 (6) | 9/11 | 3/3 | 5,0 | 1,1 | 19k (0 %) | 5,2k | 0,034 |
| `standard`, Haiku 5.5 | singola | 15 | 14 (6) | 17/33 | 0/6 | 2,2 | 1,6 | 39k (82 %) | 3,9k | 0,003 |
| | ciclo § 7.2 | 15 | 15 | 29/30 | 1/4 | 4,1 | 3,9 | 122k (68 %) | 15,7k | 0,014 |
| | contesto | 10 | 10 (6) | 12/22 | 0/4 | 4,1 | 1,4 | 35k (83 %) | 4,4k | 0,003 |
| | revisione | 10 | 10 (9) | 15/22 | 2/4 | 4,6 | 2,0 | 53k (85 %) | 11,0k | 0,007 |
| | avvertita | 15 | 15 (9) | 22/29 | 4/4 | 3,6 | 1,4 | 35k (82 %) | 5,6k | 0,004 |
| | ciclo avvertito | 15 | 15 | 25/28 | 5/5 | 5,6 | 4,3 | 148k (64 %) | 17,1k | 0,016 |
| | ciclo corretto | 15 | 15 | 30/32 | 5/5 | 6,3 | 3,9 | 124k (68 %) | 16,4k | 0,014 |
| `standard`, Flash-Lite 3.1 | singola | 10 | 9 (3) | 7/17 | 0/3 | 1,5 | 1,7 | 28k (74 %) | 10,6k | 0,018 |
| | ciclo § 7.2 | 10 | 8 | 6/13 | 0/1 | 2,3 | 5,1 | 102k (83 %) | 16,8k | 0,032 |
| | contesto | 10 | 7 (4) | 7/13 | 1/1 | 2,8 | 1,4 | 24k (81 %) | 17,2k | 0,027 |
| | revisione | 10 | 10 (10) | 9/16 | 2/3 | 4,0 | 2,0 | 35k (76 %) | 7,3k | 0,014 |
| | avvertita | 10 | 9 (6) | 11/16 | 3/3 | 4,3 | 1,3 | 22k (80 %) | 5,2k | 0,009 |

### I confronti, richiesta per richiesta

Quante volte il giudice (Opus) mette il primo davanti al secondo. Dove la somma non torna, nessuno dei due era entrato.

| | Opus | Sonnet | Flash | Haiku | Flash-Lite | Fable |
|---|---:|---:|---:|---:|---:|---:|
| ciclo § 7.2 contro singola | 6 a 9 | 9 a 6 | 8 a 2 | 13 a 2 | 6 a 4 | 7 a 3 |
| avvertita contro singola | 11 a 4 | 14 a 1 | 7 a 1 | 12 a 3 | 9 a 1 | — |
| ciclo § 7.2 contro avvertita | 2 a 13 | 2 a 13 | 3 a 6 | 8 a 7 | 3 a 6 | — |
| ciclo corretto contro avvertita | **12 a 3** | 4 a 11 | — | **13 a 2** | — | — |
| di queste, sulle cinque mai viste | 4 a 1 | 2 a 3 | — | 5 a 0 | — | — |

Sonnet, da giudice, sulle prime dieci: ciclo corretto contro avvertita 7 a 3 su Opus, 5 a 5 su Sonnet, 8 a 2 su Haiku.

### Sopra il livello massimo

I moduli di Fable e di Opus insieme, dieci richieste, coi due giudici (Opus e Sonnet):

| | Voto di Opus | Voto di Sonnet |
|---|---:|---:|
| Opus, singola | 7,6 | 7,4 |
| Opus, ciclo § 7.2 | 5,5 | 5,5 |
| Fable, ciclo § 7.2 | 5,4 | 5,5 |
| Fable, singola | 4,1 | 4,6 |

Fable perde sulla prima trappola: controlla ogni tabella con `type`, e metà dei suoi moduli non ricorda niente. Nel ciclo a volte se ne accorge (nel mercato ha
stampato il tipo e ha capito), ed è il suo solo guadagno. Quanto varrebbe avvertito non si sa: la sua settimana è finita alle 12:58, a venti corse fatte. Il suo tetto
era 1,50 $ a richiesta.

## Quanto è costato

- **Google**: 3,36 $ misurati dai token, più 0,27 $ di prove di funzionamento e cinque chiamate senza risposta, che forse Google fattura. Il registro del
  freno le conta al massimo e segna **4,98 $ su 5**; lì ha fermato da solo l'ultima corsa (giornale, Flash avvertita). Niente OpenRouter, niente crediti di Anthropic.
- **Claude, sull'abbonamento**: al listino sarebbero 58 $ di corse (Opus 35, Fable 12, Sonnet 11, Haiku 1) e 22 $ di giudizi. La settimana è passata dal 64 al
  71 %, con dentro anche gli altri task della giornata.
- **Contro la stima del § 7.3**: un turno costa due o tre volte di più (il riferimento dell'API è cresciuto, le risposte sono di 3-5 000 token), ma i turni sono tre, non otto. A
  richiesta torna: 0,43 $ su Opus contro 0,45 stimati. Gemini 3.8 Flash raddoppia di prezzo dal 1/1/2027.
- I dollari di Claude sono al listino con la testa in una cache di cinque minuti, come sulla via diretta del gioco. La conversazione non era in cache:
  segnandola, il ciclo costerebbe meno.

## Che cosa non dice

- **Un tiro per richiesta.** Un voto si muove in media di 0,8 fra due giudizi dello stesso modulo, tanto quanto fra i due giudici (che vanno insieme: 0,84 di correlazione su 90
  moduli). Le medie e i confronti reggono, il singolo voto no. Il mezzo punto di Opus sta in quel margine: lo dicono i 12 confronti a 3, non la media.
- **I voti si confrontano dentro una riga.** Fra righe diverse contano solo le due tabelle in cui i moduli sono stati visti insieme.
- **L'avviso è nato leggendo gli errori delle prime dieci richieste.** Per questo le altre cinque: lì l'avvertita batte la singola 13 a 2 (sulle prime dieci, coi tre stessi modelli, 24 a 6) e
  il ciclo corretto batte l'avvertita 11 a 4.
- Il giudice ha visto la stessa prova nel mondo che il braccio `revisione` dà all'Ingegnere: un piccolo vantaggio suo.
- **Un mondo solo**, il seme, medievale e in italiano; solo meccaniche con un pannello (`mechanic.design`), non cose forgiate né pacchetti; nessun modulo è stato
  giocato a schermo.
- **Il ciclo corretto su Google**, e tutto Argon, non sono provati.
- Con la CLI Sonnet a volte ha risposto con la sintassi di uno strumento vero invece del JSON: un turno perso. Sulla via diretta lo schema è imposto.

## Rifarlo

```sh
npx vite-node lab/scripts/banco-ingegnere.ts -- --locale                          # un Ingegnere finto: niente speso
npx vite-node lab/scripts/banco-ingegnere.ts -- --righe max-claude --bracci avvertita,ciclo-corretto   # chiama i modelli
npx vite-node lab/scripts/banco-ingegnere.ts -- --prove --righe max-claude         # la prova nel mondo, senza chiamate
npx vite-node lab/scripts/banco-ingegnere.ts -- --giudizio claude-opus-5-6 --righe max-claude --bracci avvertita,ciclo-corretto --gruppo mio
npx vite-node lab/scripts/banco-ingegnere.ts -- --rapporto --tutte                 # le tabelle
```

Le corse stanno in `lab/out/ingegnere/` (fuori da git), i numeri di ognuna in [`esiti.json`](esiti.json). Il prototipo del ciclo è
[`lab/scripts/ingegnere-ciclo.ts`](../../scripts/ingegnere-ciclo.ts), i test in `tests/banco-ingegnere.test.ts` (il freno, gli strumenti, il ciclo con un copione, il giudice cieco).
