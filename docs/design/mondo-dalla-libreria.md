# Il mondo dalla libreria

Studio di T659 (3/12/2026) · Decisione: [ADR-0342](../adr/0342-l-ia-scrive-la-libreria-il-kernel-compone-il-mondo.md) · Domande per
l'autore: [`pipeline/domande/T659.md`](../pipeline/domande/T659.md) · Nasce da [D/offline](../pipeline/domande/D-offline.md), chiusa
dall'autore il 2/12.

L'autore ha chiesto che tutto il mondo si componga col solo algoritmo, che l'IA generativa serva alla Genesi e ad aggiungere contenuti alla
libreria, che i contenuti si distribuiscano da soli «in proporzione coerente», e che offline non manchi niente tranne le richieste dirette al
Concilio e le conversazioni. Ha lasciato aperti sei problemi. Qui: come nasce un luogo oggi (§ 2), che cosa hanno e che cosa non hanno le
librerie di quattro universi veri (§ 3), come il kernel compone un luogo (§ 4), una proposta per ognuno dei sei problemi (§ 5-10),
l'arricchimento e ciò che cambia attorno (§ 11), i nomi proposti per i concetti nuovi (§ 12), la catena dei task (§ 13).

Il principio che l'autore ha dato regge tutto lo studio: **la coerenza è alta, e dove non è disponibile non si genera il dettaglio
problematico.**

## 1. In breve

- **Oggi** un luogo nuovo è una chiamata al Cartografo, e senza i modelli del mondo resta bozza. Il viandante lascia i 25 luoghi di una
  generazione in meno di dieci secondi di cammino.
- **Il compositore**: una funzione pura del kernel scrive il piano di un luogo dalla libreria, col seme del luogo, nello stesso formato di
  oggi. Usa ciò che il kernel sa già fare da sé (i complessi coi pesi, le strutture vestite di nuovo, il bottino del terreno, la regola di
  comparsa dei moduli) e sceglie solo fra ciò che la libreria ha per intero.
- **I nomi**: una riserva di nomi interi scritti dall'IA, per regione e per genere (luogo, complesso, bottega, acqua). Finita la riserva il luogo si
  chiama come la sua regione, o come il suo ambiente; il nome arriva al primo passaggio online. I nomi che oggi il kernel conia a sillabe
  (pianeti, persone) finiscono.
- **Gli interni**: vale ciò che è scelto per il tipo; un tipo senza scelta prende quella del suo **ruolo** (scritta una volta alla Genesi)
  e la tiene; senza nemmeno quella resta com'è oggi, vuoto e percorribile.
- **Le promesse**: chi nomina una cosa che il mondo non ha la dichiara; la promessa si lega subito alla **terra libera** (mai vista da
  nessuno), e l'arricchimento la scrive per prima. Chi ci arriva prima, offline, trova lo **scheletro vero**: il nome e un edificio chiuso
  del mondo, mai un prato né un carcere inventato. La sostituzione proposta dall'autore è confrontata con questa via (§ 7.5): la scelta è sua.
- **Gli individui**: nascono solo dall'IA, anche in anticipo (una **riserva** di nuclei familiari per regione); il kernel li posa una volta
  sola, con nome e ricordi loro. Finita la riserva non nasce nessuno. Le frasi di circostanza oggi sono 11 in tutto e non sono del mondo:
  le scrive il Narratore con l'individuo.
- **I pesi**: due livelli. Ogni voce dice i suoi tag (su assi chiusi: il ruolo, il bioma) e il suo peso; una **distribuzione** per regione
  pesa i tag. Fuori dalle regioni le **terre comuni** si dividono in contrade col seme, senza dipendere dall'ordine in cui si esplora.
- **Senza il Concilio** spariscono dal menu le azioni libere, le fabbricazioni libere e le combinazioni nuove; «Esamina» legge ciò che è già
  scritto; chi parla a un individuo riceve una frase sua. Nessun testo dei modelli locali entra più in un mondo.
- **La catena**: dieci task, circa il 44 % di una settimana, più uno facoltativo per la sostituzione (4 %); il primo toglie già le bozze
  offline con le librerie di oggi, l'ultimo è il giro del generatore sugli universi esistenti.

## 2. Come nasce un luogo oggi

### 2.1 Il piano

`Kernel.develop` (`src/kernel/kernel.ts`) porta un luogo da bozza a pianificato. Prima prova ciò che non costa: il piano salvato, il luogo
di un blocco, la regione del master (riempitivo o trattenuta), il mare aperto e il vuoto. Poi chiama il Cartografo (`makePlan` →
`planChunk`, compito `chunk.plan`), entro il raggio (ADR-0245), la quota al minuto e il budget. Il piano si salva una volta e non si riscrive.

| Parte del piano | Chi la decide oggi | Che cosa il kernel sa già fare da sé |
|---|---|---|
| ambiente | il Cartografo, fra quelli offerti | in una regione dell'atlante l'ambiente è già uno solo (`environmentsFor`) |
| nome e descrizione | il Cartografo, uno per luogo | il riempitivo prende il nome della regione, il mare il suo nome comune |
| cose e personaggi (2-6) | il Cartografo, fra i moduli del catalogo | ogni modulo dice già `spawn` (su quali caselle, quanto spesso, quanti) e `context` |
| nomi a terra (0-4) | il Cartografo, anche nomi nuovi, che poi il Narratore definisce | il bottino del terreno lo tira già il kernel col seme (`content.roll`) |
| cose nuove (`fresh`) | il Cartografo, e la Fucina le crea | — |
| rune (0-2) | il Cartografo, fra i frammenti | l'elenco è chiuso |
| strutture (0-2) | il Cartografo: un concetto del mondo, o uno nuovo per lo Scultore | il seme (`reuseSeed`), la taglia (`claimSizes`), le case comuni sugli altri lotti, i complessi (`askComplex`, coi pesi del quartiere) |

### 2.2 Chi risponde quando il Concilio non c'è

`Council.ask` manda ai modelli locali (`MockAiModels`) ogni chiamata di un universo che si legge soltanto, di chi paga senza crediti, e la
parte che una manopola abbassata non lascia passare; con `?offline` o senza chiave i modelli locali sono i soli. I modelli locali scrivono
Valmora: luoghi come «Prato di Valmora» (un nome di bioma più un suffisso, combinati), individui con la stessa storia, risposte fisse. Fuori
da Valmora ADR-0222 ferma i due casi peggiori quando i modelli del kernel sono locali: il luogo resta bozza, il personaggio resta archetipo.
Non ferma la parte razionata: con la manopola dei luoghi sotto 1 una parte dei luoghi la pianificano i modelli locali anche in un altro mondo
(è scritto così nella lobby: «ogni luogo è abbozzato dai modelli locali, con nomi e cose più semplici»).

### 2.3 I compiti del Concilio, per ciò che diventano

`CENSUS` (`src/kernel/coefficients.ts`) ha 62 compiti.

| Che cosa sono | Quanti | Con la visione |
|---|---:|---|
| la Genesi (`genesis.*`) | 12 | scrivono la libreria, come oggi; ne guadagnano altri per riserve, distribuzioni e interni per ruolo |
| la composizione di un luogo (`chunk.plan`, `region.quarter`) | 2 | passano al kernel; il quartiere si scrive con la regione |
| contenuti che oggi nascono da un luogo, da un ritmo o da un direttore (Fucina, pacchetti, individui, trame, mestieri, modelli, tipologie, masse, interni, suoni, rune, sessioni, filtri) | 30 | restano, ma li chiede l'arricchimento: in sottofondo, per ciò che manca alla libreria |
| conversazioni e richieste dirette (`npc.reply`, `npc.dialogue`, `action.judge`, `craft.judge`, `craft.free`, `model.action`, `text.examine`, `text.read`, `spell.name`, `player.death`, il Referente e le squadre, `text.guard`) | 18 | solo col Concilio; senza, il kernel non chiama una controfigura (§ 10) |

## 3. Le misure

Quattro copie (`git clone` dei repository veri, lette e mai scritte) alle teste `1ebd9ec` (`neapolis`), `b5c3327` (`orichalcum`), `b0836aa`
(`sidera`), `d8c8d46` (`aurora`), tutte del kernel 0.13.22, generate dalla coda fra il 30/11 e il 2/12. Lo script:
`npx vite-node lab/scripts/libreria-mondo.ts -- <copia> […] [--json f]`, senza chiamate. Conta solo i piani che il kernel legge davvero per
quel mondo (salvati sotto il suo nome, il suo seme e l'impronta del titolo della bibbia) e solo gli individui di un tipo che il mondo ha.
La tabella intera e i dati sono in [`lab/banco/libreria-mondo/`](../../lab/banco/libreria-mondo/misure.md): sono il «prima» che l'ultimo
task della catena confronterà.

### 3.1 La libreria

| | neapolis | orichalcum | sidera | aurora |
|---|---:|---:|---:|---:|
| ambienti (di cui abitati) | 22 (5) | 18 (4) | 22 (3) | 24 (5) |
| regioni dell'atlante (con un quartiere scelto) | 13 (1) | 13 (0) | 14 (0) | 12 (1) |
| luoghi dentro una regione, entro 5 / 10 / 20 luoghi dal centro | 45 / 41 / 13 % | 60 / 44 / 14 % | 52 / 30 / 9 % | 45 / 35 / 13 % |
| tipi di personaggio · cose del catalogo | 9 · 11 | 11 · 8 | 10 · 9 | 10 · 7 |
| moduli con la regola di comparsa `spawn` | 19 di 20 | 18 di 19 | 18 di 19 | 16 di 17 |
| oggetti definiti · ricette | 147 · 51 | 217 · 76 | 208 · 96 | 193 · 76 |
| strutture che un luogo può vestire di nuovo (concetti) | 3 | 5 | 9 | 14 |
| complessi: masse · tipologie · quartieri | 6 · 12 · 3 | 4 · 6 · 2 | spenti | 4 · 6 · 3 |
| tipi di prop dei complessi con un modello | 14 di 14 | 3 di 11 | — | 8 di 8 |
| mobili della libreria | 26 | 17 | 19 | 18 |
| tipi di edificio che il mondo veste, con una scelta degli interni | 3 di 6 | 8 di 8 | 10 di 10 | 3 di 17 |
| programmi dei mestieri (scritti dal Narratore) | 12 (0) | 12 (0) | 12 (0) | 12 (0) |
| frasi dette lavorando (`says`) | 11 | 11 | 11 | 11 |
| nomi di riserva (luoghi, botteghe, acque) | 0 | 0 | 0 | 0 |
| individui di riserva | 0 | 0 | 0 | 0 |

### 3.2 Il mondo composto finora

| | neapolis | orichalcum | sidera | aurora |
|---|---:|---:|---:|---:|
| luoghi pianificati (l'anello 2, cioè 5 × 5, più i blocchi) | 27 | 27 | 25 | 29 |
| ambienti usati | 7 | 6 | 4 | 3 |
| cose a luogo, in media · luoghi con un personaggio | 4,7 · 89 % | 4,4 · 89 % | 5,3 · 100 % | 3,6 · 76 % |
| coppie ambiente-cosa viste una volta sola | 54 % | 43 % | 42 % | 20 % |
| nomi a terra · di cui oggetti definiti | 79 · 87 % | 85 · 73 % | 82 · 84 % | 87 · 82 % |
| strutture nei piani · concetti diversi | 26 · 25 | 27 · 27 | 23 · 23 | 11 · 5 |
| strutture dei piani col loro modello scolpito | 31 % | 26 % | 57 % | 100 % |
| nomi di luogo diversi | 22 | 22 | 19 | 21 |
| luoghi di una regione il cui nome comincia col nome della regione | 7 di 7 | 11 di 12 | 8 di 8 | 13 di 13 |
| individui del mondo · luoghi che ne hanno · tipi con un individuo | 13 · 11 · 6 di 9 | 14 · 13 · 8 di 11 | 11 · 10 · 6 di 10 | 10 · 9 · 6 di 10 |
| mestieri degli individui senza un programma | 5 di 7 | 6 di 10 | 3 di 6 | 6 di 7 |

### 3.3 Le promesse che ci sono già

| | neapolis | orichalcum | sidera | aurora |
|---|---:|---:|---:|---:|
| luoghi nominati dalla bibbia | 9 | 10 | 10 | 8 |
| … che sono un luogo pianificato | 2 | 4 | 4 | 4 |
| … che sono una regione ancora senza luoghi | 5 | 2 | 5 | 1 |
| … che il mondo non ha in nessuna forma | 2 | 3 | 1 | 3 |
| regioni dell'atlante senza un luogo pianificato | 10 di 13 | 7 di 13 | 10 di 14 | 9 di 12 |
| persone che la bibbia nomina e che non esistono | 6 di 6 | 6 di 6 | 6 di 6 | 6 di 6 |
| tipi di personaggio della Genesi senza un individuo | 3 | 3 | 4 | 4 |

Il decimo luogo di `orichalcum` è il nome di una struttura. Esempi: in `neapolis` il «Bar Sport Da Nino» (4 citazioni nei testi del mondo) e
«Radio Ciok Ciok Centocinque» non esistono; il «Centro Commerciale Il Girasole» e il «Colle San Rocco» (10 citazioni) sono regioni a 8 e 9
luoghi dal centro, dove non c'è ancora niente; Nino Ferraris, il barista, non esiste. In `orichalcum` «L'Osteria del Fazzoletto Rosso»
(6 citazioni) e «Il Vicolo degli Orologiai» (10) non esistono; in `aurora` il «Mulino del Guado» (16).

### 3.4 Il conto di una generazione

| Gruppo di compiti | neapolis | orichalcum | sidera | aurora |
|---|---:|---:|---:|---:|
| chiamate · token in tutto | 529 · 5,2 M | 476 · 4,8 M | 471 · 5,3 M | 517 · 3,4 M |
| modelli, interni, suoni | 50 % | 58 % | 68 % | 49 % |
| cose (Fucina, pacchetti, definizioni) | 37 % | 27 % | 23 % | 35 % |
| luoghi (`chunk.plan`, quartieri) | 6 % | 5 % | 4 % | 6 % |
| persone, trame | 3 % | 4 % | 3 % | 4 % |
| Genesi | 2 % | 5 % | 1 % | 4 % |
| conversazioni | 1 % | 1 % | 1 % | 1 % |

Un piano costa circa 13 500 token, quasi tutti di richiesta (il catalogo, gli ambienti, le strutture del mondo): con Flash-Lite 0,004 $,
cioè 0,8 $ l'ora ai 200 luoghi nuovi l'ora del cammino (`HOUR.luoghi`). Il piano in sé pesa poco: pesa ciò che ogni piano fa nascere.

### 3.5 Che cosa dicono i numeri

1. **I complessi sono già fatti come la visione chiede**: masse, tipologie e quartieri coi pesi, il seme del luogo, «niente» fra le scelte.
2. **Le strutture singole no.** Il Cartografo inventa un concetto per quasi ogni luogo (25 concetti in 26 strutture) e la libreria ne tiene
   3-14 da vestire di nuovo. Comporre con 3 concetti ai 200 luoghi l'ora vuol dire lo stesso «forno di quartiere» decine di volte, anche se
   ogni seme è un altro edificio. È il primo vuoto che l'arricchimento deve colmare, per ruolo.
3. **Il catalogo delle cose basta per cominciare**: quasi ogni modulo ha già `spawn` e `context`, gli oggetti definiti sono 150-200, tre nomi
   a terra su quattro sono già oggetti. Le coppie ambiente-cosa viste una volta sola sono metà: da 25 piani i pesi non si ricavano contando,
   vanno scritti.
4. **I nomi sono il vuoto più netto**: uno per luogo, scritto apposta, e nessuna riserva. Dentro una regione il Cartografo li fa già
   cominciare col nome della regione.
5. **L'atlante copre poco**: meno della metà dei luoghi entro 10 dal centro, un ottavo entro 20. Fuori dalle regioni oggi sceglie il
   Cartografo fra 5-14 ambienti liberi, senza nessun peso.
6. **Gli individui sono pochi e legati ai luoghi fatti**: 10-14 per universo, in 9-13 luoghi. Dei mestieri che hanno, più della metà non ha
   un programma (ADR-0339 è del 2/12: nessun programma dei quattro universi è ancora del Narratore).
7. **Le promesse non mantenute esistono già**, senza che nessuno abbia giocato: le fa la Genesi. Le sei persone di ogni bibbia non esistono,
   da uno a tre luoghi della bibbia nemmeno, e la maggior parte delle regioni aspetta oltre l'anello 2. Il confronto dei nomi è fatto sulle
   parole che li distinguono e riletto a mano: è una misura di ordine di grandezza.
8. **Gli interni**: `orichalcum` e `sidera` hanno una scelta per ogni tipo che vestono; `neapolis` no per le tre strutture scolpite; `aurora`
   veste le dodici strutture medievali del seme, che non ne hanno.

### 3.6 Trovato per strada: gli estranei

- `orichalcum` e `sidera` hanno in `maps/` 21 e 50 piani salvati sotto l'impronta di Valmora, cioè quando la bibbia era ancora quella del
  seme: li hanno scritti i modelli locali attorno al centro prima della Genesi (in `orichalcum` entrano col commit `b197c7e`, il primo
  della generazione; in `sidera` l'1/12, da `9ce43c7`). Il kernel non li legge mai; restano nel repository.
- Il registro `world/people.json` ha 3 e 6 individui dei modelli locali («Ilde, contadina», di un tipo `npc.villager` che quei mondi non
  hanno).
- `sidera` ha poi 24 individui di tipi che il mondo non ha più (ingegneri della fusione, mediche criogeniche: il mondo che la cartella aveva
  prima) e 8 trame aperte, con le loro missioni, che riguardano solo loro: sono entrati con un salvataggio della partita dell'1/12
  (`8ceb344`), prima della Genesi.

Non cambia le proposte, ma dice due cose: chi posa un individuo deve controllare che sia di questo mondo, e il giro del generatore (§ 13,
l'ultimo task) comincia pulendo, con `lab/scripts/pulisci-offline.ts` che lo sa già fare per i casi dei modelli locali.

## 4. Comporre un luogo

### 4.1 La funzione

`composePlace` (proposta: `src/kernel/compose.ts`, pura) riceve il seme del mondo, il luogo, la sua bozza (il terreno del generatore), la
regione dell'atlante, la libreria e i piani dei luoghi accanto già scritti; restituisce un `ChunkPlan` del formato di oggi. Passa da
`validatePlan` come il piano del Cartografo (regola 2) e da `applyPlan` senza che questo cambi; si salva come ogni piano. Ogni scelta è
un'estrazione pesata con un sale suo (`hash32(seed, cx, cy, sale)`, `pickWeighted`), sulle voci in ordine di id: la stessa su ogni macchina,
mai dall'orologio né dall'ordine in cui le cose accadono (ADR-0055).

I passi, nell'ordine:

1. **La regione**: quella dell'atlante, o le terre comuni (§ 9.3).
2. **L'ambiente**: quello della regione; nelle terre comuni quello della contrada, tirato fra gli ambienti liberi che stanno sul bioma della
   bozza. Un ambiente che chiede ciò che la libreria non ha per intero (un abitato senza una casa da vestire) non entra nel sorteggio.
3. **Le strutture**: i lotti li dà il programma dell'ambiente, come oggi. Il lotto più grande prende, per peso, una struttura della libreria
   del ruolo che la distribuzione chiede, alla taglia che il lotto tiene, col seme del luogo (`reuseSeed`); le meno usate pesano di più; gli
   altri lotti le case comuni. Il complesso si tira come oggi, col quartiere che la regione dice.
4. **Le cose**: tante quante la densità dell'ambiente, fra i moduli del catalogo che stanno sulle caselle del luogo, pesati dalla
   distribuzione e dal loro `spawn`.
5. **Le persone**: solo individui della riserva (§ 8), a nuclei. Nessuna riserva, nessuna persona.
6. **A terra**: il bottino del terreno, come oggi, fra gli oggetti definiti. Niente nomi nuovi.
7. **Le rune**: da zero a due frammenti dell'elenco.
8. **Il nome**: dalla riserva (§ 5), o quello della regione, o quello dell'ambiente.
9. **Una promessa** legata a quel luogo (§ 7) viene prima di tutto: la sua struttura sul lotto più grande, i suoi individui, il suo nome.

### 4.2 Si sceglie fra ciò che c'è

È la regola dei props (ADR-0327) portata a tutto il luogo: una voce entra nel sorteggio solo se la libreria la ha completa (il programma che
regge ai controlli, il ruolo, gli interni suoi o del ruolo), e fra le scelte c'è sempre «niente». Un mondo con poca libreria è più spoglio,
mai sbagliato. Lo stesso vale per i livelli: senza un nome proprio resta il nome della regione; senza individui resta il luogo senza gente;
senza una struttura del ruolo resta una casa comune.

### 4.3 Quando si compone, e che cosa si salva

Comporre non costa chiamate, quindi il raggio (ADR-0245) non serve più a decidere che cosa pianificare: il kernel compone ogni luogo che
carica, e ai bordi della vista non restano bozze. Il piano si salva alla prima composizione, come oggi, perché la libreria cresce e la stessa
funzione domani darebbe un altro luogo: ciò che è stato composto resta. Il costo misurato è quello di oggi (il programma dell'ambiente gira
comunque): va misurato nel primo task quanti luoghi al secondo regge il mondo di molti.

### 4.4 Programmi di riscrittura e onda

L'autore dice che le proporzioni si possono tenere anche con WFC o MarkovJunior. Dentro un luogo è già così (l'ambiente è un programma, il
complesso è un'onda). Alla scala del mondo, quale ambiente accanto a quale, la prima versione usa le contrade (§ 9.3), che non dipendono
dall'ordine di esplorazione. Un programma di riscrittura per la carta a grana grossa («il porto sta sul mare, il quartiere accanto al
quartiere») è possibile, a celle di qualche luogo con le cuciture fissate dal seme come fanno le reti del sottosuolo fra i blocchi; costa di
più e non è nella catena: è un seguito, se le contrade risultano monotone.

## 5. I nomi

**Il vincolo dell'autore**: solo nomi interi scritti dall'IA, legati a regione e tipo, mai combinati dal kernel; se mancano, niente nome
inventato; il nome arriva al primo passaggio online.

**Oggi** i nomi propri che non vengono dall'IA sono: quelli dei modelli locali (nome di bioma più suffisso); «Terra senza nome» del piano di
ripiego; i **nomi coniati** a sillabe dal seme (T462) per un pianeta senza nome (`planetName`) e per una persona il cui nome somiglia a un
altro (`freshName`); i saluti scritti nel kernel coi nomi inseriti (`greeting`). Botteghe e acque non hanno un nome.

**La proposta.**

1. **La riserva dei nomi** è un file della libreria, `world/names.json`: ogni voce un nome intero, il suo genere (`place`, `complex`, `shop`,
   `water`, `island`), la regione a cui appartiene (o nessuna: le terre comuni), l'ambiente o il ruolo a cui sta bene, e per un luogo la sua riga di
   descrizione. La scrive il Cartografo alla Genesi (insieme all'atlante: conosce già le regioni) e l'arricchimento quando una regione sta
   per finirli. Passa dai controlli di ogni testo del mondo (`cleanText`, la quarta parete, nessun nome uguale a uno già scritto).
2. **Il kernel assegna, non scrive.** Componendo un luogo tira un nome libero della sua regione e del suo ambiente e lo scrive nel piano; la
   voce è presa (`at`), e non torna più. Per una bottega (una struttura o una stanza di un complesso col ruolo di bottega, osteria, officina)
   tira un nome `shop` e posa il cartello del seme col nome come testo: «Leggi» funziona senza chiamate. Un complesso tira un nome
   `complex` («Palazzo Ardengo», un rione), che vale per i luoghi del suo blocco. Per l'acqua, una regione che ha acqua tira un nome
   `water`, che vale per l'acqua dei suoi luoghi.
3. **Finita la riserva, niente nome proprio.** Il luogo si chiama come la sua regione, come fa già un luogo riempitivo; nelle terre comuni
   come il suo ambiente («Bosco», «Campi»), che è una riga scritta dalla Genesi. La bottega non ha insegna, l'acqua non ha nome.
4. **Il nome arriva al primo passaggio online**: un luogo senza nome proprio in raggio di un viandante che ha il Concilio è una mancanza
   della libreria; l'arricchimento scrive nomi per quella regione e il kernel dà il suo al luogo. Aggiungere un nome a un luogo che non ne
   aveva non contraddice niente che qualcuno abbia letto.
5. **Il concetto di una struttura è un nome comune.** Oggi il Cartografo scrive concetti che sono già nomi propri («il forno di mastro
   Abbondio», «la stazione di Ferrolva»): vestiti di nuovo in dieci luoghi sarebbero dieci forni dello stesso mastro. Una struttura entra
   nella libreria col suo nome comune («un forno di quartiere con la carbonaia in cantina») e dice se è **unica** (una stazione, un
   palazzo: si veste una volta sola); il nome proprio di ogni sua istanza viene dalla riserva. Le voci di oggi le rivede il giro del
   generatore.
6. **I nomi coniati finiscono.** Un pianeta che la Genesi non ha nominato non ha nome proprio finché l'arricchimento non glielo dà; una
   persona il cui nome somiglia a un altro torna al Narratore una volta, e se torna uguale non nasce. I nomi coniati già scritti negli
   universi restano: sono dati.

**Quanti ne servono.** Le regioni di `neapolis` coprono circa 210 luoghi. Con un nome per ogni luogo abitato, uno ogni tre nel resto, una
quarantina di insegne e una decina di acque sono circa 190 voci: 10 000 token di risposta, due centesimi con Flash-Lite. Ai 200 luoghi
l'ora del cammino una riserva sola non basta mai: per questo il livello sotto, il nome della regione, deve essere sempre buono.

## 6. I mobili dell'Architetto e dello Scenografo

**Oggi.** Lo Scenografo sceglie una volta per tipo di edificio quali mobili della libreria in quale stanza (`interior.design`); il kernel li
posa a ogni seme con la guardia degli interni. Non lavora coi modelli locali. Un complesso senza la sua scelta prende le regole del kernel
per funzione della stanza (ADR-0326). L'Architetto scrive masse, tipologie e varianti dei vani, e il kernel le collauda con l'onda e gli
rimanda ciò che non regge: è l'IA nel ciclo.

**La proposta.**

1. **Ciò che è scelto per il tipo vale sempre**, a ogni seme, online e offline: è già così, le regole sono dati sulla voce della libreria.
2. **Un tipo senza scelta prende quella del suo ruolo.** Ogni struttura dice un **ruolo** su un asse chiuso (abitazione, bottega, officina,
   osteria, culto, deposito, stalla, difesa, civico). Lo Scenografo scrive alla Genesi un interno per ogni ruolo che il mondo usa: sei-otto
   chiamate, 1,4 centesimi l'una con Opus (la misura di ADR-0214). La prima volta che un luogo veste un tipo senza scelta sua, il kernel
   scrive sulla voce le regole del ruolo, con l'autore `role:<ruolo>`, e il tipo le tiene.
3. **Senza nemmeno il ruolo** resta com'è oggi: un complesso prende le regole del kernel per funzione, un edificio resta vuoto, valido e
   percorribile. È il dettaglio che non si genera.
4. **Una scelta scritta non cambia**, come un quartiere: lo Scenografo scrive la scelta propria di un tipo solo finché nessuna sua istanza è
   stata vestita in un luogo. Così un interno visto non cambia mai.
5. **Una struttura nuova entra nella libreria completa**: il programma che regge ai controlli, il ruolo, la scelta degli interni (sua o del
   ruolo). Finché non lo è, il compositore non la tira.
6. **L'Architetto.** Senza il Concilio l'onda tesse solo con ciò che il modulo ha già collaudato; ciò che una regione «chiede di crescere»
   (ADR-0302) è arricchimento e aspetta. Il quartiere di una regione, che oggi è una chiamata al primo complesso, si scrive con la regione;
   dove manca vale la regola che c'è (`ruleQuarter`).

**Il vuoto di oggi** (§ 3.1): 3 tipi in `neapolis` e 14 in `aurora`. Con gli interni per ruolo si chiude alla Genesi o nel giro del generatore.

## 7. I luoghi promessi

### 7.1 Che cos'è una promessa

Online un individuo dice che la chiave è «nel carcere di Slutosta». Il mondo non ha nessuna Slutosta. Da quel momento il mondo deve una
cosa: è una **promessa**. Oggi una promessa esiste solo per gli oggetti: ciò che una battuta cita (`mentioned`) entra fra le cose volute
(`wanted`, al più 24, in memoria) e compare quando è coerente. Per luoghi, strutture e persone non c'è niente, e la Genesi ne lascia già
in ogni universo (§ 3.3): da uno a tre luoghi che non esistono in nessuna forma, sei persone, e da 7 a 10 regioni disegnate dove non c'è
ancora un luogo.

### 7.2 Chi nomina, dichiara

- Ogni testo del Concilio che può affermare un fatto del mondo (battute, dialoghi, trame, missioni, storie degli individui, cartelli) dice
  nello schema ciò che nomina di nuovo: il nome, il genere (luogo, struttura, persona), e se lo sa dove sta (una regione, una direzione).
- Il kernel controlla: un nome proprio che il mondo non conosce e che il testo non ha dichiarato torna a chi l'ha scritto una volta, col
  motivo, come ogni invalido (regola 2).
- **Si narra dalla libreria**: chi scrive riceve ciò che il mondo ha attorno e la riserva dei luoghi notevoli non ancora posati (un nome e
  una riga), e sceglie lì quando può. Oltre un tetto orario di promesse nuove lo schema lascia passare solo i nomi che il mondo o la riserva
  hanno, come fa già per le strutture oltre il tetto (ADR-0247).

### 7.3 La promessa si lega alla terra libera, e viene per prima

- **Il registro** (`world/promises.json`): che cosa, chi l'ha detto e a chi, dove, e lo stato (aperta, scritta, mantenuta). Non esce ai client.
- **Si lega subito**: il kernel le dà un posto nella **terra libera**, quella dove non c'è ancora un piano e che quindi nessuno ha visto,
  nella direzione detta, su un terreno adatto (lo dice la bozza, che è una funzione del seme), e riserva la regione sull'atlante. È ciò che `placeRegion` fa
  già per un ambiente chiesto nello studio. Da quel momento cartelli e indicazioni concordano.
- **L'arricchimento la scrive per prima**: la regione con la sua distribuzione e i suoi nomi, la struttura, gli individui. Una regione costa
  le stesse poche chiamate che sia di 9 luoghi o di 500: per questo un mondo che il Concilio immagina grande non va pregenerato. Si scrive
  la sua libreria, e i luoghi li compone il kernel quando qualcuno arriva.
- Quando un luogo legato a una promessa si compone, la promessa viene prima di ogni sorteggio (§ 4.1, passo 9).

### 7.4 Chi arriva prima, offline

Il caso che resta: la promessa è stata detta, poi il Concilio non c'è più, e il viandante cammina fin lì prima che sia scritta.

Vede lo **scheletro vero**: ciò che la promessa stessa dice, cioè il nome e il genere, scritti dall'IA quando è stata fatta, e niente di più.
La regione ha il suo nome e l'ambiente del suo genere; dove sta la struttura promessa c'è un edificio chiuso del mondo (la struttura della
libreria del suo ruolo, o la casa comune), col nome detto e la porta sbarrata. Non vede un prato dove gli hanno detto un carcere, e non vede
un carcere che il kernel ha inventato. La missione aspetta. Al primo passaggio col Concilio l'arricchimento scrive ciò che nessuno ha visto:
l'interno, chi ci sta, la chiave. L'esterno, visto, resta. Una persona promessa e non scritta non c'è ancora; un oggetto promesso segue la
via di oggi.

Da provare nel browser: la porta deve sembrare chiusa (regola 10), e l'edificio chiuso non deve dividere la rete del luogo.

### 7.5 La sostituzione che l'autore propone, e la via più semplice

L'autore: pregenerare non regge un mondo grande; quando la trama lo chiede il Concilio può sostituire ciò che è già composto.

Le due vie non si escludono, e hanno lo stesso confine: **ciò che un viandante ha visto non cambia** (regola 3). Differiscono su quanto del
già composto si può toccare.

| | A. Terra libera e scheletro (§ 7.3-7.4) | B. A, più il completamento del non visto | C. B, più la sostituzione di luoghi composti |
|---|---|---|---|
| Che cosa tocca | niente di composto: la promessa va dove non c'è ancora un piano | dentro un luogo composto, solo ciò che nessuno ha visto: l'interno di un edificio mai entrato, chi ci abita se nessuno l'ha incontrato, un contenitore mai aperto, un nome mai mostrato | il piano intero di un luogo composto che nessun viandante ha mai avuto in vista: complessi, strutture, cose |
| Che cosa garantisce | la trama in un mondo grande, a costo fisso | anche «mia sorella tiene la locanda al crocicchio»: una casa vista da fuori diventa la locanda | anche una cosa nuova vicino, nella fascia caricata e mai vista |
| Dove cede | ciò che è detto vicino finisce più lontano, oltre l'esplorato | l'esterno resta quello che era | poco in più: ciò che è composto e mai visto è una fascia di un luogo attorno alla vista |
| Che cosa serve | il registro, il legame, la priorità | i segni di ciò che è stato visto nel piano (edifici entrati, contenitori aperti) | riscrivere un piano, riprovarne la rete, il blocco di un complesso su quattro luoghi, i viandanti presenti |
| Rischio | basso | basso: è la pigrizia che c'è già per gli individui (nascono solo a 9 caselle) | medio: un errore nei segni del visto si vede; ogni sottosistema che legge i piani va riprovato |
| Costo | un task | un task piccolo in più | un task grosso in più (§ 13, L10) |

Per la via C lo studio dice ciò che l'autore chiede:

- **Chi decide**: il kernel decide se si può (le regole qui sotto, senza eccezioni); il Concilio decide che cosa (la trama del Narratore dice
  il bisogno, il Cartografo sceglie il posto fra quelli che il kernel offre, come sceglie un ambiente da un elenco). In molti vale il ritmo
  del master: in pausa non si sostituisce.
- **Il tetto**: dentro quello dell'arricchimento; al più due sostituzioni per ora del mondo, un luogo (o un blocco) alla volta.
- **Che cosa si può**: ciò che il kernel ha composto e nessun viandante ha mai avuto in vista.
- **Che cosa mai**: ciò che un viandante porta; ciò che ha visto; ciò che ha cambiato (le caselle modificate, gli scavi, l'acqua, le case
  delle imprese, i mobili spostati, i file toccati da lui); il primo luogo; le regioni del master; ciò che dividerebbe la rete del luogo o
  lascerebbe una stanza senza porta (regola 10: il piano nuovo passa dalle stesse prove di uno nuovo).
- **Come si salva**: il piano nuovo prende il posto del vecchio dallo stesso archivio, dopo il validatore, in un passo solo; il vecchio resta
  nella storia del repository e `R` torna all'ultimo stato valido (regola 6).
- **Coi viandanti presenti**: solo dove nessuno è in vista né in raggio in quel momento; il luogo si ricarica fra due tick; nessuno può
  avere visto il prima.
- **Con la promessa mantenuta in anticipo**: è l'ultima porta. Prima la riserva dei luoghi notevoli, poi la terra libera, poi il non visto
  dentro i luoghi; la sostituzione solo se la trama vuole la cosa più vicina di ogni terra libera.

**Consiglio: B.** A è la base che serve comunque e garantisce da sola la trama in un mondo grande, che è il caso che l'autore teme. B
aggiunge con poco il caso più comune delle conversazioni (una cosa detta vicino) senza cambiare niente che si sia visto. C costa un task
grosso per una fascia stretta di mondo: si può aggiungere dopo, se le trame risultano costrette. La scelta è nella domanda 1.

## 8. Gli individui

**Il vincolo dell'autore**: realistici; offline non nascono; si riusano quelli nati online, con le loro memorie; varietà; nomi mai condivisi;
frasi di circostanza scritte dall'IA o parole già dette; mai storie brutte.

**Oggi.** Un personaggio è un tipo (un modulo con la sua `persona`, scritto alla Genesi o dalla Fucina); l'individuo nasce quando un
viandante arriva a nove caselle (`npc.individuate`: nome, mestiere, famiglia, giornata, storia, abiti) e sta in `world/people.json` con
l'origine del suo posto. Coi modelli locali fuori da Valmora resta l'archetipo: il nome del tipo, nessun individuo.

**Le frasi di circostanza esistono già?** Poche, e non sono del mondo: 11 righe `says` nei 12 programmi dei mestieri del seme (le stesse nei
quattro universi); 7 coppie di saluti scritte nel kernel, in italiano, coi nomi inseriti (`greeting`); le battute delle trame; e le risposte
fisse dei modelli locali, scritte per Valmora («Tanto si torna sempre qui»), che in un altro mondo sfiorano la regola 0. Niente è scritto dal
Narratore per l'universo o per l'individuo.

**La proposta.**

1. **Un individuo nasce solo dall'IA**, in due modi: come oggi, quando il viandante lo incontra e il Concilio c'è; oppure **in anticipo**,
   nella **riserva** (`world/people.json → reserve`): individui interi, senza un posto, scritti dal Narratore alla Genesi e
   dall'arricchimento per una regione e un tipo. Sono nati online: è il riuso che l'autore chiede, non un sorteggio di nomi.
2. **La riserva è fatta di nuclei**: due-quattro persone legate fra loro (una famiglia, una bottega), scritte insieme, così i legami sono
   veri. Il compositore posa un nucleo intero nello stesso luogo, per i mestieri che le sue strutture chiedono (la fornaia col forno).
3. **Un individuo sta in un posto solo.** Posato, ha la sua origine ed esce dalla riserva: un nome, una memoria, una volta. Chi posa
   controlla che sia di questo mondo (il suo tipo esiste, non è dei modelli locali): § 3.6.
4. **Finita la riserva non nasce nessuno.** Il luogo ha case e cose e nessuna persona nuova. Nelle terre comuni un abitato entra nel
   sorteggio dell'ambiente solo se la riserva ha gente per lui: senza gente nasce campagna, che senza gente è coerente. In una regione
   abitata le case restano chiuse finché l'arricchimento non scrive chi ci vive.
5. **Varietà**: quanti individui per luogo abitato lo dice la distribuzione della regione (§ 9), e l'arricchimento tiene la riserva sopra
   quel bisogno per le regioni vicine ai viandanti. Un nome che somiglia a uno già scritto è rifiutato quando il nucleo entra nella riserva.
6. **Le frasi le scrive il Narratore con l'individuo**, nella stessa chiamata: un **repertorio** di sei-dieci righe corte per occasione
   (il saluto, il lavoro, il riposo, il congedo, quando ha da fare), nella lingua del mondo. Si aggiungono le righe `says` dei programmi dei
   mestieri, che il Narratore ora scrive (ADR-0339), e **le parole già dette**: le ultime battute che l'individuo ha detto a quel viandante,
   che oggi si perdono con la sessione e vanno tenute con i ricordi. Il kernel sceglie una riga intera e non la cambia: niente nomi inseriti.
   I saluti scritti nel kernel e le risposte dei modelli locali escono dai mondi.
7. **Senza il Concilio, «Parla»** dà una riga del repertorio adatta al momento e al legame, e non apre il campo di testo: la conversazione è
   ciò che manca. Un individuo senza repertorio (quelli di oggi, finché il giro del generatore non glielo scrive) saluta con un gesto.
8. **I tipi senza individuo dei piani già scritti** (§ 3.3: tre o quattro per universo) oggi offline si vedono come archetipi. Lo studio
   propone di lasciarli finché il giro del generatore non dà loro un individuo: sono scritti dall'IA e non hanno un nome inventato. È la
   domanda 2.

**I costi.** Un individuo oggi costa circa 12 000 token (la misura dei quattro universi): 0,004 $ con Flash-Lite. Un nucleo di tre in una
chiamata sola costa meno di tre chiamate; una riserva di venti nuclei per universo, 60 individui, sta sotto i 30 centesimi.

**Fuori dalla proposta**: gli individui che viaggiano e si incontrano altrove (il carrettiere, la tranviera). È un modo vero di riusare chi
è nato, ma tocca la giornata e i luoghi degli individui: un seguito.

## 9. La distribuzione dei pesi

### 9.1 Due livelli

Come le masse dei complessi (`QuarterSpec`: pesi da 0 a 1 per nome), ma su due livelli, perché la libreria cresce:

- **La voce** dice i suoi **tag** e il suo **peso**. I tag che il kernel confronta stanno su assi chiusi, in inglese (la lingua interna): il
  **ruolo** di una struttura o di una cosa, il **bioma** su cui sta un ambiente. L'IA li sceglie da un elenco nello schema. I tag liberi
  nella lingua del mondo restano per il racconto.
- **La distribuzione** pesa i tag, non le voci: «abitazioni 60 %, botteghe 30 %, un luogo di culto ogni tanto». La probabilità di una voce è
  il suo peso per il peso dei suoi tag. Una voce nuova entra nel sorteggio senza riscrivere nessuna distribuzione. Una distribuzione può
  anche pesare una voce per nome, per i casi particolari.

### 9.2 Dove sta

Un modulo di dati dell'universo (regola 5), `distributions`: ogni distribuzione ha un nome, ciò che il mondo la chiama, i pesi dei ruoli
delle strutture, i pesi delle cose per tag, quante persone per luogo abitato e di quali tipi, quanti luoghi hanno un nome proprio, e il
quartiere dei suoi complessi. La regione dell'atlante dice la sua (`region.distribution`), come oggi dice il quartiere. Una distribuzione
scritta non cambia, come un quartiere: una regione che vuole altri pesi ne ha una nuova. La scrive il Cartografo quando disegna la regione.

### 9.3 Le terre comuni e le contrade

Fuori dalle regioni (più della metà del mondo entro 10 luoghi, quasi tutto oltre) vale la distribuzione delle **terre comuni**, scritta alla
Genesi, con un peso per ogni ambiente libero su ogni bioma. Per dare continuità senza guardare i vicini (che renderebbe il mondo diverso
secondo l'ordine in cui lo si esplora) le terre comuni si dividono in **contrade**: celle di qualche luogo attorno ai punti di un reticolo
spostati dal seme, come le isole di un arcipelago. La contrada tira il suo ambiente una volta, dal bioma del suo centro; i suoi luoghi lo
ereditano, salvo dove la bozza è di un altro bioma. Il bosco sfuma, l'abitato non finisce di colpo, e due macchine che esplorano in ordine
diverso compongono lo stesso mondo. Quando l'arricchimento disegna una regione nuova la mette su contrade che nessuno ha visto.

### 9.4 Senza distribuzione

Un universo che non ne ha (tutti quelli di oggi) compone coi pesi di ripiego: gli ambienti liberi alla pari sul loro bioma, a contrade (T673:
un ambiente che non dice il suo bioma sta su quello che il suo programma fa), le strutture
alla pari fra quelle che il lotto tiene, le cose col loro `spawn`. È ciò che il primo task della catena usa. I pesi veri non si ricavano
dai 25 piani di una generazione (§ 3.5, punto 3): li scrive il Cartografo, nel giro del generatore.

## 10. Che cosa si spegne senza il Concilio

«Senza il Concilio» è un caso solo, qualunque ne sia la causa: senza chiave o con `?offline`, un universo che si legge soltanto, chi paga
senza crediti, una manopola a zero, la parte che una manopola abbassata non lascia passare, il mondo in pausa. Oggi in tutti questi casi
risponde una controfigura; con la visione il kernel non chiama nessuno e usa la libreria.

| Che cosa | Col Concilio | Senza |
|---|---|---|
| «Altro…» (azione libera) | il Narratore giudica, e il giudizio diventa regola | la voce non c'è nel menu; le azioni già imparate restano, sono regole |
| fabbricazione libera | il Narratore giudica | si fabbrica con le ricette scritte |
| combinare due cose | il Narratore giudica una combinazione nuova | le combinazioni già giudicate valgono; una nuova non si propone |
| «Esamina» | un testo scritto apposta | si legge ciò che è già scritto: la descrizione e la storia della cosa, e il testo scritto online se c'è (domanda 3) |
| «Leggi» | un testo scritto apposta | il testo già scritto; un cartello di bottega dice il suo nome |
| parlare a un individuo | la conversazione | una riga sua (§ 8) |
| il Referente e le squadre nello studio | la richiesta | nello studio non risponde nessuno |
| un incantesimo nuovo | il Narratore gli dà un nome | la formula si esegue; il nome arriva dopo |
| la morte | il racconto | la punizione scelta alla Genesi, alla lettera, come oggi a manopola zero |

**Come lo vede il viandante.** Dentro il mondo niente dice che qualcosa manca: una voce di menu che non c'è non rompe la quarta parete, un
individuo che saluta e torna al lavoro nemmeno. Nessun messaggio del mondo parla di rete, modelli o Concilio (regola 0). Lo dice l'altro
tavolo: il pannello dei consumi e la riga di stato dell'HUD, che già oggi dicono quando i modelli sono locali.

**Che cosa non si spegne**: camminare, i luoghi, le strutture e i complessi, i veicoli, gli oggetti e le ricette, i mestieri e le imprese
delle regole del kernel, la magia del canone, le regole imparate, le missioni già date. È la frase dell'autore: fuori dalle richieste
dirette e dalle conversazioni, nessuna limitazione.

## 11. L'arricchimento, e ciò che cambia attorno

### 11.1 Il direttore della libreria

Un direttore come quelli dei modelli, degli interni e dei mestieri. A ogni giro misura le **mancanze della libreria**: ciò che le
distribuzioni chiedono e la libreria non ha (un ruolo senza strutture, un tipo senza interni, un mestiere senza programma), le riserve che
stanno per finire nelle regioni vicine ai viandanti (nomi, nuclei), le terre comuni che un viandante sta per raggiungere senza una regione,
e le promesse aperte. Chiede una cosa alla volta al Concilio, in quest'ordine: le promesse, poi ciò che è più vicino a un viandante, poi il
resto. Lavora solo quando c'è chi paga, entro un tetto orario del mondo fissato nella lobby (ADR-0133, ADR-0247), mai in pausa, e non ferma
mai il gioco: ciò che non arriva è una mancanza nel registro (ADR-0130), e il mondo resta com'era.

I ritmi di oggi (un pacchetto ogni 10 luoghi, un tipo di abitante ogni 7, le sessioni) passano a lui: la libreria cresce per ciò che le
manca, non per quanti luoghi si attraversano.

### 11.2 Ciò che cambia attorno

- **La lobby e la stima.** La manopola «Luoghi nuovi» non regola più niente di suo: diventa il ritmo dell'arricchimento. La stima oraria si
  rifà: spariscono i 200 piani l'ora e ciò che ogni piano faceva nascere; resta ciò che l'arricchimento scrive entro il suo tetto (un tetto
  solo o uno per genere: domanda 5).
- **Le carte.** Oggi ogni luogo del Cartografo è una carta, col suo titolare e il suo costo. Un luogo composto non è scritto da nessuno e non
  è una carta, come già un luogo riempitivo. La carta passa a ciò che l'IA scrive davvero: la regione, la struttura, il nucleo. È la domanda 4.
- **La generazione differita** (`npm run genera`) non pianifica più la spirale dei 25 luoghi: scrive la libreria (riserve, distribuzioni,
  interni, promesse della bibbia) con lo stesso direttore, senza tetto orario.
- **I modelli locali** restano per i test e per la Genesi del loro mondo; non rispondono più dentro un mondo che gioca.
- **Il raggio** (ADR-0245) resta per ciò che costa: l'arricchimento guarda dove vanno i viandanti.
- **La versione.** I piani non cambiano formato e i piani scritti restano: gli universi restano buoni. Riserve e distribuzioni sono file e
  campi nuovi, facoltativi.
- **La sicurezza.** File nuovi dell'universo sotto `world/` (già ammesso); il Concilio li scrive solo se entrano in `councilMayWrite`; ai
  client non va niente che non sia nominato. Ogni task della catena lo dice nel suo esito.

## 12. I nomi proposti

Entrano nel glossario col task che li crea; qui perché la catena (§ 13) li usi uguali.

| Concetto | Italiano | Inglese nel codice | Note |
|---|---|---|---|
| ciò che l'IA scrive e il kernel usa | libreria del mondo | `library` | la voce c'è da questo task; la Biblioteca è un edificio della corona |
| scrivere il piano di un luogo dalla libreria | composizione del luogo | `composePlace` | «Composizione» da solo è delle strutture (`Composition`): si usa il nome lungo |
| l'IA che aggiunge in sottofondo | arricchimento | `enrichment`, `LibraryDirector` | non «generazione differita», che è il comando |
| ciò che la libreria non ha per le sue proporzioni | mancanze della libreria | `deficits` | «Mancanze» è il registro di ciò che il Concilio non è riuscito a fare |
| nomi e individui scritti in anticipo | riserva dei nomi, riserva degli individui | `reserve` | «Riserva del file di spesa» è un'altra cosa |
| persone scritte insieme | nucleo | `household` | |
| le righe che un individuo dice | repertorio | `lines` | |
| i pesi di una regione | distribuzione | `distribution` | il quartiere resta dei complessi |
| il mondo fuori dalle regioni | terre comuni | `commons` | «comune» è anche chi paga: sempre «terre comuni» |
| una cella delle terre comuni | contrada | `ward` | |
| che cosa fa una struttura | ruolo | `role` | |
| una cosa detta che il mondo non ha | promessa | `promise` | |
| la terra che nessuno ha visto | terra libera | `freeLand` | |
| ciò che di una promessa si vede prima | scheletro | `shell` | |
| ciò che un viandante ha visto | visto | `seen` | non «osservato»: l'osservazione è di MarkovJunior |

## 13. La catena dei task

Dieci task e uno facoltativo (L10), in ordine. Le stime sono in percento di una settimana del provider. Chi li scrive nel backlog è
l'orchestratore.

| | Che cosa | Dipende da | Browser | Stima |
|---|---|---|---|---|
| L1 | Il compositore dei luoghi: senza il Cartografo il luogo lo compone il kernel | — | sì | claude · sforzo extra · 5 % |
| L2 | Le distribuzioni, i tag sugli assi chiusi, le terre comuni e le contrade | L1 | no | claude · sforzo high · 4 % |
| L3 | La riserva dei nomi | L1 | sì | claude · sforzo high · 4 % |
| L4 | La riserva degli individui, il repertorio, le parole già dette | L1 | sì | claude · sforzo extra · 5 % |
| L5 | I ruoli delle strutture e gli interni per ruolo | L1 | sì | claude · sforzo high · 3 % |
| L6 | Ciò che si spegne senza il Concilio | L4 | sì | claude · sforzo high · 3 % |
| L7 | L'arricchimento: il direttore della libreria | L2-L5 | no | claude · sforzo extra · 6 %, più una prova pagata entro 1 $ |
| L8 | Le promesse: chi nomina dichiara, il registro, la terra libera, lo scheletro, il non visto | L3, L7 | sì | claude · sforzo extra · 5 % |
| L9 | Una via sola anche online | L7, L8 | sì | fable · sforzo high · 6 % |
| L10 | La sostituzione dei luoghi composti e mai visti (solo se l'autore sceglie C) | L8 | sì | claude · sforzo extra · 4 % |
| L11 | Il giro del generatore sugli universi esistenti | tutti | sì | claude · sforzo high · 3 %, più il tetto del generatore |

In tutto circa il 44 %, più il 4 % di L10. L2, L3, L4 e L5 non dipendono fra loro, ma toccano tutti `kernel.ts`: meglio uno dopo l'altro.

**L1 · Il compositore dei luoghi.**
- Contesto: § 2 e § 4. Oggi fuori da Valmora un luogo senza il Cartografo resta bozza (ADR-0222), e il piano di ripiego si chiama «Terra senza nome».
- Cosa fare: `src/kernel/compose.ts`, puro (§ 4.1, coi pesi di ripiego di § 9.4, il nome dalla regione o dall'ambiente, nessuna persona
  senza individuo). In `develop`: dove oggi il luogo resta bozza per i modelli locali, dove risponde il piano di ripiego, e dove la chiamata
  andrebbe ai modelli locali (sola lettura, nessun credito, manopola), compone il kernel. Col Cartografo vero niente cambia ancora. Dove
  compone lui, il kernel compone ogni luogo caricato, non solo quelli in raggio. ADR, dettagli, glossario.
- Test: lo stesso luogo due volte e su due kernel dà lo stesso piano; 300 luoghi di ognuno dei mondi del seme passano `validatePlan` e hanno
  la rete connessa (regola 10); nessun testo in un mondo che non sia dei suoi file (una guardia sulle stringhe di Valmora); nessuna chiamata;
  il tempo a luogo.
- Browser: su una copia offline di `neapolis`, oltre l'anello 2: luoghi composti, nessuna bozza, il nome della regione nell'HUD, edifici in cui si entra.
- Fatto quando: offline un universo del Concilio non ha più bozze, e la suite è verde.

**L2 · Le distribuzioni.**
- Contesto: § 9.
- Cosa fare: gli assi chiusi (`role`, `biome`) e il peso sulle voci (manifest, indice dei modelli), col validatore; il modulo `distributions`
  e `region.distribution`; le terre comuni e le contrade; il compositore tira coi pesi veri dove ci sono. La Genesi li scrive (i campi in
  più dell'atlante e degli ambienti, la risposta dei modelli locali, la riga del censimento). `AGENTS.md` (il manifest), ADR, glossario.
- Test: su 2 000 luoghi le frequenze stanno entro una tolleranza dai pesi; comporre in due ordini diversi dà gli stessi piani; un universo
  senza distribuzioni compone come L1; una distribuzione scritta male torna col motivo.
- Browser: no.

**L3 · La riserva dei nomi.**
- Contesto: § 5.
- Cosa fare: `world/names.json` (formato, lettura senza fidarsi, i controlli dei testi del mondo); la Genesi la scrive; il compositore
  assegna nomi di luogo, di complesso, di bottega (col cartello) e d'acqua; il livello sotto (regione, ambiente); il nome che arriva
  dopo a un luogo che non l'aveva. Finiscono i nomi coniati per i mondi nuovi (`planetName`, `freshName`) e «Terra senza nome». ADR,
  dettagli, glossario.
- Test: un nome non è mai dato due volte; finita la riserva nessun nome proprio; il nome dato resta a ogni caricamento; un pianeta senza
  nome non ne riceve uno a sillabe; un nome che somiglia a uno scritto è rifiutato.
- Browser: i nomi nell'HUD e sull'atlante, un cartello di bottega letto offline.

**L4 · La riserva degli individui.**
- Contesto: § 8 e § 3.6.
- Cosa fare: `people.json → reserve` a nuclei; la Genesi e (poi) l'arricchimento li scrivono, col repertorio; il compositore li posa una
  volta; chi posa controlla che siano di questo mondo; senza il Concilio nessuna individuazione; le ultime battute dette tenute coi ricordi;
  «Parla» senza il Concilio. Escono dai mondi i saluti del kernel e le risposte dei modelli locali.
- Test: un individuo mai in due posti; nomi mai simili; i ricordi restano; nessuna chiamata senza il Concilio; un estraneo non è mai
  posato; un nucleo sta insieme; un abitato senza riserva non nasce nelle terre comuni.
- Browser: offline, un luogo composto con un nucleo, e una riga del repertorio a «Parla».

**L5 · Gli interni per ruolo.**
- Contesto: § 6.
- Cosa fare: il ruolo sulla voce di una struttura, il suo nome comune e se è unica (§ 5, punto 5); gli interni per ruolo alla Genesi
  (un compito dello Scenografo, la sua riga del censimento, la risposta dei modelli locali); l'ordine (del tipo, del ruolo, del kernel
  per i complessi, vuoto); la scelta fissata alla prima vestizione; la struttura completa prima di entrare nel sorteggio.
- Test: la stessa forma a ogni seme e su ogni macchina; un tipo senza ruolo resta com'è oggi; lo Scenografo non è chiamato senza il
  Concilio; una scelta fissata non cambia; una struttura unica non è mai vestita due volte.
- Browser: offline in `neapolis`, dentro una delle tre strutture oggi vuote.

**L6 · Ciò che si spegne senza il Concilio.**
- Contesto: § 10 e § 2.2.
- Cosa fare: un solo predicato nel kernel per «il Concilio non c'è per questo compito»; il menu senza azioni libere, fabbricazioni libere e
  combinazioni nuove; «Esamina» e «Leggi» da ciò che è scritto, col testo scritto online tenuto; nessuna risposta dei modelli locali in un
  mondo che gioca, nemmeno per la parte razionata; la riga di stato nell'HUD. La lobby dice che cosa fa una manopola a zero con le parole nuove.
- Test: senza il Concilio nessuna chiamata per quei compiti; nessuna stringa di Valmora in una sessione di un altro mondo; le regole
  imparate e le ricette valgono; il menu nelle due condizioni.
- Browser: il menu di una cosa e di un individuo, offline e online.

**L7 · L'arricchimento.**
- Contesto: § 11.1.
- Cosa fare: il direttore della libreria (le mancanze come funzione pura; l'ordine; il tetto orario nella lobby; chi paga, regola 8i;
  niente in pausa né senza il Concilio); i compiti che scrivono regioni, nomi, nuclei, interni, strutture per ruolo, ognuno una voce
  completa, validata, in un commit del Concilio; i ritmi di oggi passano a lui; il censimento, la stima oraria, il registro delle mancanze.
  `npm run genera` lo usa senza tetto.
- Test: le mancanze contate su librerie finte; l'ordine (prima le promesse, poi il più vicino); il tetto; niente senza chi paga; ciò che
  torna invalido non entra; la stima contro una sessione rigiocata. Una prova pagata con Flash-Lite su una copia in memoria, col tetto
  dell'autore, per i costi veri.
- Browser: no.

**L8 · Le promesse.**
- Contesto: § 7.
- Cosa fare: il campo di ciò che si nomina negli schemi dei testi che affermano fatti, e il rinvio di un nome non dichiarato; la riserva dei
  luoghi notevoli nel contesto di chi scrive, e il tetto delle promesse nuove; `world/promises.json`; il legame alla terra libera e la
  regione riservata; la priorità nell'arricchimento; lo scheletro vero; i segni del visto nel piano e il completamento del non visto (la via
  B, se l'autore la sceglie). Le promesse della bibbia alla Genesi.
- Test: una promessa detta è legata, scritta e composta giusta al primo arrivo; arrivando prima si trova lo scheletro, e poi l'interno senza
  che l'esterno cambi; un edificio entrato non cambia mai; la missione aspetta e si compie; un nome non dichiarato torna indietro; la rete
  del luogo con l'edificio chiuso.
- Browser: una promessa fatta online e raggiunta offline, prima e dopo.

**L9 · Una via sola anche online.**
- Contesto: la risposta 1 dell'autore.
- Cosa fare: `chunk.plan` esce dalla nascita dei luoghi, anche col Concilio e anche per Valmora; il Cartografo scrive regioni; le cose nuove
  nascono dall'arricchimento; quota al minuto, raggio e budget smettono di trattenere i luoghi; la manopola dei luoghi, la stima della lobby,
  le carte (domanda 4); i test che oggi contano sui piani del Cartografo finto. Un ADR che dice che cosa resta di ADR-0222, 0245 e 0247.
- Test: online e offline lo stesso luogo dà lo stesso piano con la stessa libreria; nessuna chiamata per luogo; la suite intera.
- Browser: una sessione online su una copia: i luoghi nascono senza attesa, i consumi nel pannello.

**L10 · La sostituzione** (solo con la scelta C della domanda 1).
- Contesto: § 7.5, la colonna C e l'elenco che la segue.
- Cosa fare: il segno dei luoghi che un viandante ha avuto in vista; l'elenco dei luoghi che si possono sostituire, offerto al Cartografo
  come un elenco chiuso; il piano nuovo composto attorno alla promessa, provato come uno nuovo (validatore, rete, stanze, il blocco intero
  di un complesso), salvato in un passo solo; mai con qualcuno in vista o in raggio; il tetto di due l'ora dentro quello dell'arricchimento.
- Test: un luogo visto o cambiato da un viandante, o dove sta una cosa che ha posato, non entra mai nell'elenco; il primo luogo e le
  regioni del master nemmeno; una sostituzione che dividerebbe la rete è rifiutata e il luogo resta com'era; `R` torna al piano di prima;
  in molti nessun client riceve un luogo cambiato mentre lo guarda.
- Browser: una cosa promessa vicino che compare in un luogo mai visto, e un luogo visto che resta com'era.

**L11 · Il giro del generatore.**
- Contesto: § 3. Gli universi: `neapolis`, `orichalcum`, `sidera`, `aurora` (e gli altri che l'autore dice: domanda 6).
- Cosa fare: un tag prima; la pulizia degli estranei (§ 3.6); poi il direttore senza tetto orario scrive ciò che manca: le distribuzioni
  delle regioni e delle terre comuni, la riserva dei nomi, i nuclei col repertorio, il repertorio degli individui che ci sono, i ruoli e gli
  interni dei tipi senza scelta, il nome comune delle strutture il cui concetto è un nome proprio, le promesse della bibbia. Si rimisura
  con `libreria-mondo.ts`, prima e dopo.
- La spesa prevista: 80-120 chiamate e 1-1,5 milioni di token a universo, un quarto di una generazione intera (§ 3.4).
- Browser: un cammino offline di cinque minuti in ognuno, oltre l'anello 2.
