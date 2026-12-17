# Le reti del mondo su più blocchi: strade, rotaie e stazioni, metropolitana, fogne, vicoli (T679)

> **Rivisto e unito** alla planimetria, dopo le risposte dell'autore del 6/12, in [`catena-delle-scale.md`](catena-delle-scale.md) (T696): lì le
> strade larghe il doppio, la primitiva generica di rete, i tipi a mondo acceso, la terra già vista e la catena dei task rivista (§ 6-8). Questo
> studio resta il riferimento per le misure, il perché dei fallimenti e il modello delle reti sui confini.
>
> **Il grafo è nel kernel** (R1, la tappa C7 della catena rivista: `T729`, [ADR-0390](../adr/0390-le-reti-del-mondo-sui-confini.md),
> [`architettura/reti-del-mondo.md`](../architettura/reti-del-mondo.md)): puro, nessun luogo ha ancora una sede.

Data: 2026-12-06 · Richiesta: l'autore, 5/12 sera e 6/12 ([`docs/userchats/to-do-2026-12-05.md`](../userchats/to-do-2026-12-05.md), «Dopo la
pianificazione»): «per le strutture fisiche che si estendono su più blocchi, abbiamo già fallito sistematicamente ogni tentativo di implementazione
[…] Le strade, le rotaie, le metropolitane, la rete fognaria connessa, non sono mai entrate con successo nel gioco. Ci serve un piano lungimirante
[…] Fagli tenere in considerazione sia la formazione del terreno […] ma anche gli edifici e i seminterrati» · Nasce da: le strade larghe
([ADR-0271](../adr/0271-il-rientro-dei-terreni-e-le-strade-larghe.md)), i bracci delle linee ([ADR-0280](../adr/0280-i-modelli-allineati.md)), lo scavo
([ADR-0284](../adr/0284-lo-scavo-del-layout.md)), le reti del sottosuolo e il passante ([ADR-0316](../adr/0316-le-reti-del-sottosuolo-del-mondo.md),
[ADR-0321](../adr/0321-il-passante-sotto-l-anello.md)), i blocchi ([ADR-0206](../adr/0206-il-lotto-di-piu-luoghi.md)), i complessi e i props
([ADR-0297](../adr/0297-il-complesso-nel-gioco.md), [ADR-0327](../adr/0327-i-props-dei-complessi-a-posteriori.md)), la direzione
([ADR-0342](../adr/0342-l-ia-scrive-la-libreria-il-kernel-compone-il-mondo.md)) · Misure: `npx vite-node lab/scripts/reti-mondo.ts -- universes/<nome> [--vicoli]`
e la prova del modello `npx vite-node lab/scripts/reti-prova.ts -- universes/<nome>|<tema> [--semi n]`, le uscite in
[`lab/reti/`](../../lab/reti/README.md) · Domande: [`docs/pipeline/domande/T679.md`](../pipeline/domande/T679.md).

Niente codice del gioco: il codice nuovo sta solo in `lab/`. Nessun modello chiamato. Le misure sono su **copie** dei sei universi della run 4
(`neapolis`, `orichalcum`, `sidera`, `aurora`, `thalassa`, `astra`, clonati nel worktree): gli originali non sono stati toccati.

Nota sulle parole: l'autore dice «più blocchi» per «più pezzi di mondo». Nel codice un **luogo** è il riquadro di 18 × 18 caselle che si compone
da solo, un **blocco** è un lotto di 2 × 2 o 3 × 3 luoghi (ADR-0206). Qui «una rete su più blocchi» è una cosa che attraversa più luoghi.

## In breve

1. **Oggi nel mondo non esiste niente di più grande di un luogo**, tranne la bozza del terreno, un varco di una casella per lato e i blocchi di
   una struttura. Una «strada» è ciò che il programma di ogni luogo disegna più i sentieri che il kernel scava per unire i varchi. Misurato sui
   sei universi: dall'**85 al 93 % dei tratti di via sta dentro un luogo solo**; solo dall'**1 al 13 % dei varchi** ha la via da tutte e due le
   parti; le traversate di un luogo da varco a varco fatte tutte di via sono **0-6 %**; i due varchi che si guardano distano in media **4,5 caselle**:
   una via che attraversa il mondo fa uno scarto a ogni luogo. In `neapolis` l'asfalto c'è in 14 luoghi su 243, in 37 tratti, e **nessuno arriva
   a un bordo**; i binari del tram sono 9 tratti isolati (78 caselle), in `sidera` 22 tratti di al più 6 caselle, in `orichalcum` nessuna casella.
2. **Il sottosuolo vive dentro i complessi.** Le linee del seme (fogne ogni 2 file di luoghi, metropolitana ogni 4) attraversano 45-184 luoghi nei
   due universi che le scavano, ma solo sotto un complesso: dal **3 all'8 %** dei luoghi attraversati. In tutti e sei gli universi **nessuna coppia di
   complessi è unita sotto terra**; l'unica stazione della metropolitana (`orichalcum`) ha 12 vani di galleria che finiscono nella terra; l'unico
   blocco di `neapolis` ha perso tutto il suo sottosuolo («più di 255 colori in un complesso»).
3. **I vicoli dei complessi non sono chiusi, sono stretti.** Nei 13 complessi veri il corpo del viandante arriva a piedi in 994 vani aperti a
   terra su 1 001 (99,3 %), anche camminando nel mondo vero con la collisione del kernel. Ma i modelli che vestono i props stanno **al centro del
   vano** dove passa la via (in `aurora` 26 carretti su 26, con 0,56-0,63 caselle libere per lato contro un corpo largo 0,44; un abitante, largo
   0,70, non passa), e in `orichalcum` i props vestiti sono **3 su 185**. È ciò che l'autore ha visto: «pochi e spesso in mezzo al passaggio».
4. **Il perché, in una riga**: ogni tentativo ha lavorato *dentro* il luogo (allargare, girare, scavare ciò che il luogo aveva già) o *dentro* una
   forma (il complesso), e nessuno ha deciso **prima dei luoghi** dove passa una rete. Le cuciture sono state lasciate al caso di un hash per lato
   o a ciò che è caricato in quel momento (§ 4, dieci cause con le prove).
5. **Il modello proposto: il demanio del mondo** (§ 5). Le reti stanno **sui confini fra i luoghi**, i lotti stanno **dentro** i luoghi, come le
   strade fra gli isolati. Un confine è l'unica cosa su cui due luoghi vicini sono già d'accordo per costruzione, e la fascia lungo i bordi oggi è
   quasi sempre libera (edifici nello 0,0-0,5 % delle sue caselle). Un grafo deciso dal seme (un nodo per contrada, tratte lungo i confini, linee
   su file e colonne di contrade, griglia nelle città), una **sede** con le sue **fasce** (carreggiata, marciapiede, binario, banchina), i suoi
   **livelli di quota** (sopra, a terra, sotto la strada, in profondità) e i suoi **posti** per l'arredo. Reti e cantine non si toccano mai:
   stanno in parti diverse della pianta.
6. **Il terreno** (§ 6): ogni tratta ha un profilo con la pendenza massima del suo tipo (un livello ogni 2 caselle una strada, ogni 8 una
   ferrovia) e le sue **opere** (terrapieno, trincea, ponte, viadotto, galleria); una tratta che non si può fare **non c'è**, intera. Provato sui
   rilievi veri: nei mondi collinari si fa l'87-100 % delle tratte, con terra mossa di al più 3 livelli e nessuna galleria; col rilievo vero del
   Far West il 57-86 % delle strade e il 50-75 % delle ferrovie, con gallerie sul 3-16 % della ferrovia.
7. **Che cosa fa il kernel e che cosa il Concilio** (§ 9): il kernel conosce sedi, fasce, pendenze, opere, posti e binari; non sa che cosa sia
   un semaforo. I **tipi di rete** di un universo li scrive il Cartografo alla Genesi (come gli strati e i sottosuoli), i pezzi sono programmi
   MarkovJunior della libreria, il comportamento è Lua dei moduli (`world.net_at`, `world.net_spots`, il mezzo `rail`).
8. **I veicoli su rotaia** (§ 8): il binario è una fascia con un percorso; un mezzo `rail` vi scorre in una dimensione, i vagoni lo seguono lungo
   il binario, un servizio a orario è una funzione del tempo del mondo. Dove la libreria non ha il mezzo, i binari restano vuoti.
9. **La catena** (§ 10): una correzione subito per i vicoli (4 %), poi tredici task in quattro tappe, circa il 77 %; la prima tappa
   (strade, marciapiedi e arredo in un `neapolis` nuovo, 24 %) è già un gioco diverso. Ogni task ha un numero da battere misurato dallo stesso
   script di oggi e una prova di continuità su molti semi e in più ordini di caricamento **prima** di vestire qualcosa.
10. **Le domande** per l'autore sono nove, in [`domande/T679.md`](../pipeline/domande/T679.md): il principio dei confini, gli universi di prima,
    chi scrive i tipi, le misure, la griglia in città, il treno, l'acqua, miniere e dungeon, l'ordine.

## 1. Che cosa chiede l'autore

- Un piano che regga per **tutte** le cose che attraversano i luoghi: strade (maestra, via, vicolo, sentiero), ferrovia, tram e metropolitana con
  le stazioni, fogne e acquedotto, e in più tralicci, tubi (`orichalcum`), miniere (`orichalcum`, `aurora`), dungeon (`aurora`), canali, fiumi,
  laghi.
- Che tenga conto del **terreno** («una rotaia non può impennarsi a 75°») e degli **edifici coi loro seminterrati**.
- Gli esempi di `neapolis`: marciapiedi continui, **cabine solo sui marciapiedi**, semafori, idranti, segnaletica, parcheggi, entrate dei garage.
- Il principio della visione: il kernel dà **primitive generiche e sufficienti**; i Concili e i moduli dell'universo (Lua e programmi
  MarkovJunior) cuciono ogni rete sulla loro ambientazione, con modelli ad alta varianza che entrano nella libreria e che il kernel compone.
- E il fatto della run 4: «né treni, tram e metro né rotaie e stazioni vengono generati».

## 2. Che cosa mette d'accordo oggi due luoghi vicini

| Meccanismo | Che cosa garantisce | Che cosa non fa |
|---|---|---|
| la bozza del generatore (`generate_chunk`, `genDraft`) | biomi, acqua e rilievo continui: funzioni delle coordinate del mondo | non disegna vie |
| l'anello di bordo (`layout.ts`: una casella) | il bordo di un luogo resta la bozza, i luoghi combaciano | niente lo attraversa, tranne il varco |
| i varchi (`gates`: una casella per lato, da un hash del lato) | ogni luogo è raggiunto dai vicini (regola 10) | il posto è a caso; il varco diventa camminabile, non «strada» |
| la rete di ogni luogo (`placeNetwork`, ADR-0250) | varchi, porte e orlo dei lotti uniti a gradini, con le rampe | finisce al bordo del luogo |
| le strade larghe (`widenStreets`, ADR-0271) | allarga la via del luogo, uguale ai due lati di un varco | solo se la via del layout «è una strada per il suo nome»; non decide un tracciato |
| i bracci (`align: 'line'`, ADR-0280) | il verso di binari, staccionate e tubi dai vicini dello stesso codice | solo aspetto |
| lo scavo (`cut`, ADR-0284) | 1-2 livelli, dentro il gradino | locale, e nei sei universi lo dice un terreno solo (il cratere di `astra`) |
| i blocchi (ADR-0206, ADR-0208) | una struttura su 2 × 2 o 3 × 3 luoghi, l'anello attorno, i varchi spostati | li prende chi pianifica per primo, se i vicini sono liberi (`claimBlock`) |
| le reti del sottosuolo (`undernet.ts`, ADR-0316) | file e colonne di luoghi dal seme | si scavano solo sotto i complessi |
| il passante (`knitUnderground`, ADR-0321) | unisce due complessi accanto della stessa forma | a mondo acceso, fra forme caricate e pronte, allo stesso livello |
| contrade e regioni (ADR-0345) | l'ambiente di un luogo senza guardare i vicini | non portano vie |

Due cose di questo elenco hanno sempre funzionato, e il modello del § 5 parte da lì: **il varco** (un accordo fra due luoghi che è una funzione
del loro confine) e **l'anello** (una fascia che il luogo non scrive).

## 3. Le misure sugli universi della run 4

`lab/scripts/reti-mondo.ts` legge un universo come lo prende il browser, ricarica ogni luogo dal suo piano (mai pianificato di nuovo) e misura
dalle caselle del mondo. Le uscite intere sono in [`lab/reti/misure/`](../../lab/reti/misure/).

### 3.1 Le vie in superficie

| | `neapolis` | `orichalcum` | `sidera` | `aurora` | `thalassa` | `astra` |
|---|---|---|---|---|---|---|
| luoghi pianificati | 243 | 111 | 107 | 119 | 135 | 280 |
| la via del layout | marciapiede | strada battuta | asfalto | sentiero | sentiero battuto | lamiera di ponte |
| strada larga (ADR-0271) | **no**: la via non è una strada per il nome | 2 caselle, senza marciapiede | 2 caselle col marciapiede | no | no | no |
| tratti della via · dentro un luogo solo | 322 · 84,5 % | 279 · 91,0 % | 326 · 93,3 % | 226 · 85,4 % | 46 · 93,5 % | 280 · 92,1 % |
| il tratto più lungo | 425 caselle, 17 luoghi | 888, 19 | 524, 11 | 470, 10 | 252, 5 | 5 501, 32 |
| caselle di via che arrivano a un bordo e continuano oltre | 62,9 % | 69,1 % | 67,2 % | 67,0 % | 72,7 % | 91,2 % |
| varchi con la via da tutte e due le parti | 11,4 % | 12,7 % | 9,4 % | 13,3 % | 1,6 % | 12,0 % |
| traversate da varco a varco fatte solo di via | 2 su 468 | 1 su 202 | 1 su 214 | 0 su 220 | 0 su 270 | 31 su 560 |
| scarto fra i due varchi che si guardano (media, caselle) | 4,7 | 4,5 | 4,5 | 4,5 | 4,5 | 4,6 |
| coppie di caselle di via con un dislivello (1 livello = 25 %) | 19,5 % | 12,9 % | 20,2 % | 14,6 % | 40,3 %, 26 oltre il gradino | 8,2 %, 380 oltre il gradino |
| binari (terreno `align`) | 78 caselle, 9 tratti, nessuno al bordo | nella tavolozza, 0 caselle | 132 caselle, 22 tratti di al più 6 | — | — | condotta: 24 caselle, 23 tratti |
| fascia di 2 caselle lungo i bordi: muri e interni · luoghi con un edificio nella fascia | 0,0 % · 0,9 % | 0,0 % · 0 % | 0,5 % · 15,0 % | 0,1 % · 1,8 % | 0,0 % · 0 % | 0,1 % · 4,3 % |

- **`neapolis` non ha strade larghe.** Sei suoi ambienti dicono `street: { width: 2-3 }`, ma la Genesi ha chiamato la via del layout
  «marciapiede», e `streetOf` allarga solo una via che è «una strada per il suo nome». L'asfalto (`a`) è un terreno che i programmi posano a
  pezzi: 188 caselle, 37 tratti, il più lungo di 12, nessuno tocca un bordo. La primitiva di ADR-0271 dipende da una parola.
- **La via è un sottoprodotto.** Un varco diventa «via» solo se la casella non si camminava; un sentiero si scava solo dove serve a unire. Per
  questo solo un varco su otto ha la via da tutte e due le parti, e quasi nessun luogo è attraversato da una via continua.
- **Le pendenze.** Nei mondi collinari una via su 5-8 coppie di caselle sale o scende di un livello: a piedi non si nota, una rotaia non lo regge.
- **La fascia lungo i bordi è libera.** Entro due caselle dal bordo ci sono muri o interni nello 0,0-0,5 % delle caselle: i programmi degli
  ambienti e i timbri si tengono già lontani dal bordo (ADR-0211), i complessi tengono un anello di due caselle (`RING`).

### 3.2 Il sottosuolo

| | `neapolis` | `orichalcum` | `aurora` |
|---|---|---|---|
| complessi nel mondo (su un lotto · su un blocco) | 6 (5 · 1) | 4 (2 · 2) | 3 (1 · 2) |
| luoghi attraversati da una dorsale delle fogne · dove può essere scavata | 184 · 8 (4,3 %) | 83 · 7 (8,4 %) | il set scava solo cantine |
| luoghi attraversati da una linea della metropolitana · dove può essere scavata | 109 · 3 (2,8 %) | 45 · 2 (4,4 %) | — |
| complessi accanto (coppie) · uniti davvero sotto terra | 2 · **0** | 0 · 0 | 0 · 0 |
| dal lotto di un complesso al più vicino (caselle) | 4, 4, 4, 4, 10, 80 | 5, 5, 26, 102 | 5, 5, 60 |
| che cosa è scavato davvero | fogne in 3 lotti su 5 (12-18 vani), nessuna metropolitana | fogne in 3 su 4; una stazione con 12 vani di galleria | cantine (3-9 vani) |

`sidera`, `thalassa` e `astra` non costruiscono complessi: lì nessuna rete del sottosuolo può esistere.

Che cosa è successo ai complessi veri di `neapolis` (le forme rifatte come le fa il mondo):

- il lotto in (−2, 0) **rinuncia alle fogne** (nessuna sua scala arriva alla dorsale): il suo vicino (−2, 1) ha le fogne con 4 cuciture, e il
  passante fra i due non può stare;
- il blocco in (−1, 2), l'unico che può avere la metropolitana, **non ha nessun sottosuolo**: «i giunti non si fanno: più di 255 colori in un
  complesso», e in più due linee vi si incrociano e una rinuncia;
- il lotto in (4, −1), che il mondo aveva alimentato dal vicino (3, −1), non ha sottosuolo: «la massa del sottosuolo lascia "u"» (il programma
  lascia una lettera indecisa); la cucitura del vicino dà sulla terra.

In `orichalcum` il blocco in (−1, −3) ha una stazione vera (3 vani di binario, 3 di banchina, 12 di galleria, 25 di fogna, 4 tombini, 6
cuciture): **sei cuciture, nessuna con qualcosa dall'altra parte**.

### 3.3 Rotaie, stazioni, veicoli

- Moduli che sono veicoli: `neapolis` 1 (lo slittino), `aurora` 1, `thalassa` 1 (il barchino), `astra` 1 (la capsula del seme), `orichalcum` e
  `sidera` **0**. Il compositore mette un veicolo in metà degli abitati (`RIDE_CHANCE`), ma solo fra quelli che la libreria ha.
- Niente su rotaia: `vehicleclaim.ts` esclude per disegno ciò che va su rotaia (ADR-0244: «aspettano una primitiva»). In `sidera` c'è la
  «Pensilina del tram sotto il pilone» (4 sul marciapiede, 2 sulla carreggiata) e sei strutture dei piani sono rimesse o fermate del tram: tre
  non hanno un binario nel loro luogo, le altre tre ne hanno 6-18 caselle che non vanno da nessuna parte. In `orichalcum` c'è «la stazione di
  Ferrolva, con la pensilina di ferro e la sala d'aspetto» in un mondo con **zero caselle di binari**.
- Dove sta l'arredo oggi: in `neapolis` le cabine del telefono stanno sul marciapiede (tre, nessuna sull'asfalto) solo perché la via del
  layout è il marciapiede; in `sidera`, dove la via è l'asfalto, 20 cose solide all'aperto stanno sulla carreggiata, fra cui due cabine del
  telefono (altre due sono sul marciapiede) e due pensiline del tram (altre quattro sul marciapiede).
- Nelle mancanze di `neapolis`: il modello dei «binari del tram» è stato rifiutato (il braccio non è simmetrico) e i binari portano il generico.

### 3.4 I vicoli e i props dei complessi

Con `--vicoli` lo script rifà la forma di ogni complesso del mondo come la fa il gioco, poi cammina: sulla forma da sola (a piedi, e col salto del
mondo come fa `proveComplex`) e **nel mondo vero**, con la collisione del kernel (`bodyFree`, `floorAt`) ogni ottavo di casella, partendo dalle
caselle che la rete di ogni luogo raggiunge, col corpo del viandante (raggio 0,22) e con quello di un abitante (0,35).

| | `neapolis` | `orichalcum` | `aurora` | in tutto |
|---|---|---|---|---|
| complessi | 6 | 4 | 3 | 13 |
| vani aperti a terra (strade, vicoli, cortili, giardini, portici) | 239 | 394 | 368 | 1 001 |
| raggiunti a piedi, la forma da sola | 236 | 390 | 368 | 994 (99,3 %) |
| raggiunti solo saltando | 0 | 0 | 0 | 0 |
| raggiunti dal viandante nel mondo vero | 236 | 390 | 368 | 994 (99,3 %) |
| raggiunti da un abitante (raggio 0,35) | 227 | 390 | 362 | 979 (97,8 %) |
| lati aperti sul bordo del lotto · chiusi da fuori | 178 · 0 | 176 · 0 | 148 · 0 | 502 · 0 |
| props vestiti con un modello · posti lasciati vuoti | 124 · 46 | **3 · 182** | 207 · 48 | 334 · 276 |
| modelli in un vano di strada o di vicolo · al centro del vano | 18 · 9 | 0 · 0 | 26 · **26** | 44 · 35 |

- **Chiusi davvero** sono 7 vani su 1 001: tre cortili di `neapolis` senza un ingresso, quattro vani di strada sul bordo in `orichalcum`. Il
  collaudo di oggi li lascia passare perché chiede solo le stanze dei pian terreni.
- **Stretti**: in `aurora` ogni carretto sta al centro del suo vano di vicolo e lascia 0,56-0,63 caselle per lato. Il viandante (0,44) passa con
  6-10 centesimi di casella di gioco per parte: con la tastiera ci si sbatte contro, ed è con ogni probabilità il «vicolo bloccato» della
  run 4. In `neapolis` 9 panchine su 18 stanno al centro del loro vano di strada (0,50 caselle su due lati, 1,13 sul terzo). `propFit` mette
  il modello «il più vicino a dove stava il prop del set», cioè al centro, e il collaudo del tassello chiede solo che un corpo di 0,44 passi.
- **Pochi**: `orichalcum` ha tre modelli di prop (albero, cespuglio, aiuola) su sedici generi: 182 posti su 185 restano vuoti.
- **Il collaudo salta**: `proveComplex` cammina col salto del mondo, i tasselli e gli abitanti vanno a piedi. Nei 13 complessi il salto non cambia
  niente (0 vani), ma è una differenza che un set nuovo può far pesare.
- Lo studio della planimetria (T680, [`planimetria-complessi.md`](planimetria-complessi.md)) ha contato a parte i vani chiusi **dentro** gli edifici.

Che cosa questa misura non vede: il mondo online mentre lo Scultore lavora (i generici al posto dei modelli attesi), il client sottile, le cose
che la Fucina fa nascere a mondo acceso.

Una cosa l'ha vista per caso. In una corsa fatta a macchina carica (la suite dei test girava accanto) la forma di un blocco di `aurora` è uscita
**diversa**: 151 vani aperti a terra invece di 155, e 15 vani che un abitante non raggiunge invece di 6. Il seme di un complesso che non chiude
in tempo passa al seguente (`COMPLEX_TIME`, ADR-0309), e il tempo è quello dell'orologio: il kernel lo sa e non tiene una forma così («una mezza
forma»), ma è la prova che oggi ciò che si vede di un complesso può dipendere dal carico della macchina. I numeri della tabella sono quelli a
macchina libera, uguali a ogni corsa; quella corsa è in `lab/reti/misure/aurora-macchina-carica.txt`.

## 4. Il perché dei fallimenti

Dieci cause, dalla più profonda. Per ognuna la prova (le misure del § 3, il codice, gli esiti dei task).

1. **Nessun oggetto alla scala del mondo.** Una via esiste solo come caselle di un luogo. Niente dice «qui passa la strada da A a B», quindi
   niente la può tenere dritta, larga uguale, alla stessa quota, continua. La prova: § 3.1, righe 4-8.
2. **L'unico accordo fra due luoghi è a caso.** Il varco è una casella a uno scostamento tirato da un hash del lato. Funziona sempre per
   camminare, e per questo è stato usato per tutto; ma una rete vuole lo stesso scostamento lungo tutta la sua linea, non uno nuovo a ogni lato.
   La metropolitana l'ha scoperto per prima: T635 ha dovuto fissare la riga «per linea» (`lineBay`).
3. **Le primitive fatte finora sono locali e d'aspetto.** Le strade larghe allargano ciò che c'è (e in `neapolis` niente, per una parola); i
   bracci girano un modello verso il vicino; lo scavo abbassa di uno o due livelli. Tutte corrette e verdi nei test, e nessuna crea un tracciato.
   Gli esiti lo dicevano: T548 «non provati multigiocatore e Cartografo vero», T549 «`mesa` non ha linee nei luoghi pianificati», T550 «non fatto:
   un terreno del seme che si scavi».
4. **Il sottosuolo è stato messo dentro la forma di un complesso.** Per T598 era giusto (una massa, una lettera per vano, niente
   sovrapposizioni); ma una rete del mondo così esiste solo dove il seme tira un complesso (il 30 % dei luoghi abitati dal secondo anello in poi) e
   si unisce solo se due complessi sono accanto, della stessa forma, allo stesso livello, con le cuciture che si guardano e le scale proprie che
   le raggiungono. La prova: § 3.2, zero coppie unite su sei universi.
5. **Le cuciture decise a mondo acceso.** `knitUnderground` guarda le forme caricate e pronte, dà e toglie `fed`, rifà le forme (fino a tre
   volte, `FED_TURNS`). `claimBlock` dà un blocco a chi pianifica per primo. Sono le due dipendenze dall'ordine che restano nel mondo, e stanno
   tutte e due sulla strada di una rete.
6. **Il terreno non entra nella decisione.** Nessuna primitiva ha un profilo: una via prende il rilievo che trova (un livello di dislivello ogni
   5-8 caselle nei colli, dirupi di sei livelli col rilievo vero), e l'unico strumento è la rampa dentro un luogo. `gateEdgeLevel` allinea il
   varco, non la linea.
7. **I lotti non sanno delle reti, e le reti dei lotti.** I lotti si riconoscono dopo che il programma ha girato (`findLots`), dovunque; il
   lotto di un blocco e di un complesso sta nel mezzo, dove passerebbe una linea che corre per file di luoghi. Le strutture «stazione» nascono dove capita
   (§ 3.3). Le strade di un complesso sono dentro la sua forma e finiscono al bordo del lotto.
8. **Un difetto solo toglie tutto.** Il sottosuolo di un blocco cade intero per un colore di troppo o una lettera indecisa (§ 3.2), e la regola
   7 lo toglie in silenzio (una riga fra le mancanze). Una rete fatta di pezzi che possono mancare uno per uno non è una rete.
9. **La regola 10 si prova per luogo, la continuità mai.** Ogni luogo ha la sua rete, zero caselle staccate nelle misure di sempre
   (`rete-gradini.ts`); nessun test dice «una strada che esce da un luogo entra nel successivo», né «da questa stazione si arriva a quella». I test
   erano verdi e il gioco no.
10. **Integrati senza essere visti.** T613 e T635 avevano «Browser: no»; l'esito di T613 dice «non provato: browser», quello di T635 «non
    provato: browser, due blocchi lungo una linea della metropolitana caricati nel mondo». T549 e T550: non provati in molti. T612, che il
    browser l'aveva, vi ha trovato due difetti che i test non vedevano (`floorAt` senza pavimento su una colonna scavata, lo specchio con le
    forme non girate). Una rete è la cosa che più ha bisogno di essere percorsa.

E i veicoli: su rotaia sono esclusi per disegno finché non c'è il binario (ADR-0244), e la libreria ha 0-1 mezzi per universo. Non è un
fallimento di una rete, è la sua assenza.

## 5. Il modello: il demanio del mondo

### 5.1 Il principio

**Le reti stanno sui confini fra i luoghi. I lotti stanno dentro i luoghi.** Come in una città le strade sono del demanio e le case stanno
negli isolati: un luogo è l'isolato, il suo bordo è la strada.

Un **confine** è il lato che due luoghi hanno in comune (18 caselle), e ha già un nome uguale per i due (quello con cui `gates` tira il varco).
Su un confine può correre una **sede**: una striscia profonda `w` caselle in ognuno dei due luoghi (2 di regola, 3 per una sede larga: 4 o 6
caselle in tutto). Dove quattro luoghi si toccano c'è un **nodo**: il quadrato di `2w × 2w` caselle dei quattro angoli.

Perché i confini, e non il mezzo dei luoghi come le linee di oggi:

- **l'accordo c'è già**: tutto ciò che è funzione del confine è uguale per i due luoghi, in qualunque ordine si carichino (è ciò che fa
  funzionare i varchi);
- **la fascia è già libera** (§ 3.1, ultima riga) e i complessi la tengono già: il lotto di un luogo è di 14 caselle su 18, quello di un blocco
  di 30 su 36; il passante di oggi corre già «sotto l'anello»;
- **il rilievo sul bordo è quello del campo**: i lotti spianano il loro interno e lasciano il bordo com'è (`chunkLevels`), quindi una quota
  decisa sul confine vale per tutti e due;
- **reti e lotti non si sovrappongono**, né sopra né sotto: cantine e sottosuoli dei complessi stanno sotto i lotti, fogne e metropolitana sotto
  le sedi. Il problema dei seminterrati sparisce dalla pianta invece di essere risolto vano per vano;
- **una sede finisce sempre in un nodo**, mai a metà: o c'è per tutto il confine o non c'è.

Che cosa costa: le reti corrono su una griglia (a tratti dritti, con le curve nei nodi). Per una città moderna o vittoriana è il disegno giusto;
per una campagna medievale la sede può serpeggiare dentro la sua fascia e le vie sono poche (§ 5.2). I tracciati liberi, che seguono le valli,
restano fuori: è la domanda D1.

### 5.2 Il grafo: nodi, tratte, linee

Tutto è una funzione del seme, dei tipi di rete dell'universo (§ 9.2, fissi dalla Genesi) e dei campi puri del terreno (il rilievo, la bozza):
mai di ciò che è caricato.

- **I nodi maestri**: uno per **contrada** (`wardOf`, una ogni 4 luoghi: la cella in cui il compositore tira già l'ambiente), sull'angolo di
  quattro luoghi più vicino al centro della contrada che sta all'asciutto. Una contrada tutta d'acqua non ha nodo. Le regioni
  dell'atlante e i luoghi promessi non aggiungono nodi: si attaccano a quello della loro contrada.
- **Le tratte**: fra i nodi di due contrade vicine sul reticolo. Il tracciato corre lungo i confini: prima una fila poi una colonna, o il
  contrario; si prende quello che si può costruire e costa meno, a parità lo decide un hash della tratta. **Una tratta c'è intera o non c'è**
  (§ 6.2).
- **Le linee**: una sequenza di tratte dello stesso tipo, con un nome dalla riserva dei nomi (una via, una linea del tram). Le linee lunghe
  (ferrovia, tralicci, acquedotto) corrono su **file e colonne di contrade** tirate dal seme, come oggi `lineAt` fa per i luoghi; dove una
  tratta manca la linea ha un capolinea.
- **La griglia di città**: dentro una contrada abitata i confini fra i suoi luoghi portano la sede locale (la via, col tram e sotto le fogne e
  la metropolitana), secondo ciò che dice il suo ambiente o il suo quartiere: `every` (ogni confine: isolati di un luogo), `sparse` (uno su
  due) o `none` (il borgo medievale: solo la maestra che lo tocca e i suoi sentieri di dentro).
- **I vicoli** restano dei luoghi e dei complessi: sboccano sulla sede.

Tre scale, quindi: la **maestra** fra le contrade (una ogni 72 caselle circa), la **via** sui confini di città (ogni 18), il **vicolo** dentro
il luogo. Una sola regola di cucitura per tutte: il confine.

### 5.3 La sede, le fasce, i nodi

Una sede è una **sezione**: l'elenco ordinato delle sue fasce da un lotto all'altro. Ogni fascia dice il terreno che scrive (un codice della
tavolozza dell'universo, per riferimento e non per nome), se si cammina, se è un binario, se vi si posa l'arredo.

| Sede (esempi) | Sezione, in caselle |
|---|---|
| via di città | marciapiede 1 · carreggiata 2 · marciapiede 1 |
| viale (sede larga) | marciapiede 1 · carreggiata 4 · marciapiede 1, oppure marciapiede 1 · sosta 1 · carreggiata 2 · sosta 1 · marciapiede 1 |
| via col tram | marciapiede 1 · carreggiata 1 · binario 2 · carreggiata 1 · marciapiede 1 |
| strada maestra di campagna | ciglio 1 · carreggiata 2 · ciglio 1 |
| sentiero | sentiero 1-2 al centro, il resto com'è |
| ferrovia | ciglio 1 · binario 2 · ciglio 1; in stazione banchina 2 · binario 2 · banchina 2 |
| canale | banchina 1 · acqua 2 · banchina 1 |

Il **nodo** si scrive dalla lista delle sedi che vi arrivano: l'incrocio (la carreggiata al centro, i marciapiedi ai quattro angoli), la curva
(col raggio del tipo: per una ferrovia la curva taglia l'angolo di un luogo, che lo sa prima), il capolinea (uno slargo, il paraurti di un
binario). Su un confine sta **una sede di superficie**: se due tipi lo vogliono, vince la sezione che l'universo ha scritto per i due insieme
(la via col tram), altrimenti la priorità, e l'altro prende il secondo tracciato o rinuncia alla tratta.

### 5.4 Come un luogo ritaglia la sua parte e la cuce

1. Per ognuno dei suoi quattro confini e dei suoi quattro angoli chiede al grafo la sede (tipo, sezione, quota casella per casella, opere,
   percorso del binario, posti). È una funzione pura, tenuta in memoria per tratta.
2. Le caselle della fascia sono **del kernel**: le scrive prima che il programma dell'ambiente giri, il programma non le tocca (come oggi le
   caselle riservate di un blocco), nessun lotto le prende, niente vi si posa se non per i posti. Sono bersagli della rete del luogo: l'interno
   si unisce alla sede con le rampe di sempre. Su un confine con una sede che si cammina il varco è tutta la sede; su un confine senza resta il
   varco di oggi.
3. La **quota** della fascia è quella del profilo della tratta (§ 6.1): terra mossa come le rampe (`Chunk.ramps`, già sul filo), uguale dai
   due lati per costruzione.
4. Il piano prende un **segno** (`nets`) e la firma delle sue quattro sedi. Un piano senza segno è di prima e resta com'è. Chi compone un luogo
   accanto a uno già scritto **legge la firma del vicino**: ciò che è stato scritto vince sul calcolo, così un cambio dei tipi o della libreria (un ambiente
   nuovo che fa abitata una contrada) non spezza mai una cucitura.
5. Un **blocco** non si prende a cavallo di un confine che porta una linea (una maestra, un binario, la metropolitana); le vie locali e le
   fogne che finiscono sotto il suo lotto le assorbono la sua croce di strade e il suo sottosuolo, e attorno al blocco la rete resta chiusa
   sul suo anello: una linea non passa mai *attraverso* una forma che potrebbe mancare.
6. Il **client sottile** riceve caselle, terra mossa, forme ed entità come oggi: nessun calcolo suo, nessun messaggio nuovo per le strade.

L'ordine in cui i luoghi si caricano non entra in nessun passo. La prova che lo deve dimostrare è nel § 10.1.

### 5.5 I livelli di quota

| Livello | Che cosa ci sta | Dove, in pianta |
|---|---|---|
| +2 aereo | fili fra i pali e i tralicci, tubi sospesi, il canale di un acquedotto | sopra una sede, i sostegni sul ciglio |
| +1 impalcato | viadotti, ponti alti | sulla sede |
| 0 superficie | carreggiata, marciapiede, binario, banchina, acqua di un canale | la sede |
| −1 sotto la strada | fogne, condotte (fino a 2 caselle sotto) | sotto la sede |
| −2 profondo | metropolitana (da 2 a 4 caselle sotto) | sotto la sede |
| sotto i lotti | cantine dei modelli (fino a 3 caselle), sottosuolo dei complessi (4) | dentro il lotto |
| profondo fuori città | miniere, dungeon, a più piani | un blocco loro, senza complesso sopra (§ 7.5) |

Fra un lotto e la rete sotto la strada c'è l'**allaccio**: un tratto corto dalla cucitura del complesso alla linea, cioè il passante di oggi con
un capo solo. In un nodo la fogna passa sopra la metropolitana; due linee della stessa quota che si incrociano hanno una stazione di scambio o
una scende di un piano.

### 5.6 I posti

Un **posto** è un punto della sede dove il kernel posa una cosa della libreria: è la parola che T645 usa già per i props («il voxel del
tassello è solo il posto»). I posti nascono dalla geometria: lungo una fascia a passo fisso con uno scarto dal seme, agli angoli di un nodo, al
capo di una banchina, sul muro di una galleria. Il tipo di rete dice le sue **regole dei posti**: dove (`kerb`, `sidewalk`, `corner`, `verge`,
`platform`, `trackside`, `wall`, `pole`: un asse chiuso), ogni quante caselle, e un **nome di posto** suo (`road.signal`, `road.hydrant`). Un
modulo della libreria dice per quali posti è fatto (`spot`), col suo peso; il kernel tira col seme fra quelli che ci sono, e **«niente» è sempre
fra le scelte** (ADR-0327). Tre garanzie che sono del kernel e non di chi scrive l'universo:

- un posto non sta mai sulla carreggiata, sul binario, davanti a una porta, a uno sbocco di vicolo o a una bocca;
- sul marciapiede resta sempre una via larga un corpo e mezzo: su quello di una casella entra solo ciò che sta contro il muro;
- ogni cosa posata ha la sua origine, come le cose di un piano: presa o rotta, resta presa o rotta.

Le cose di oggi con `spawn.tiles` restano: una cabina che dice «sul codice del marciapiede» va già solo lì.

### 5.7 Gli esempi dell'autore, uno per uno

| Che cosa | Nel modello | Chi lo scrive |
|---|---|---|
| strade coi marciapiedi (`neapolis`) | sede `via` e `viale`, le fasce coi codici dell'asfalto e del marciapiede, il cordolo col rientro (ADR-0271) | il Cartografo alla Genesi |
| cabine solo sui marciapiedi | posto `sidewalk`, mai in carreggiata | il Mobiliere il modello, il kernel il posto |
| semafori | posto `corner` nei nodi; le luci che cambiano in Lua (`update`) | Mobiliere, Ingegnere |
| idranti e piloni dei vigili del fuoco | posto `kerb` ogni tante caselle; l'azione in Lua | Mobiliere, Ingegnere |
| segnaletica | posto `kerb` prima di un nodo (`approach`), il testo dal nome della linea | Mobiliere, Narratore (la riserva dei nomi) |
| parcheggi | fascia `sosta` del viale: lì nascono i veicoli del luogo | il Cartografo la sezione, il compositore i mezzi |
| entrate dei garage | un lotto con una porta carraia dà un posto `driveway`: il cordolo si abbassa, niente vi si posa | l'Architetto la porta |
| tralicci | rete aerea su file di contrade, sostegni sul ciglio, i fili fra i sostegni | Cartografo, Capomastro |
| tubi (`orichalcum`) | rete aerea di città: campate sospese su sostegni, si passa sotto | Cartografo, Capomastro |
| miniere (`orichalcum`, `aurora`), dungeon (`aurora`) | un sottosuolo a blocco senza complesso sopra, gallerie sotto i confini, la bocca in un lotto | Architetto (il set), Ingegnere (ciò che vi accade) |
| metropolitana, fogne | linee sotto le sedi, stazioni sotto i nodi, tombini come posti | il set del sottosuolo che c'è già |
| ferrovia, tram | fascia `binario`, il mezzo `rail`, il servizio | Carrozziere, Ingegnere |
| canali | sede d'acqua al pelo del mare o di un lago, banchine, ponti nei nodi | Cartografo |
| fiumi, laghi, stagni | restano del generatore e dell'acqua (§ 6.4) | — |

## 6. Il terreno e l'acqua

### 6.1 Il profilo

Ogni tipo di rete dice la sua **pendenza massima** in livelli per casella (un livello è un quarto di casella; il gradino che si cammina è due):

| Tipo | Pendenza massima | In percento |
|---|---|---|
| sentiero, scala | 1 livello a casella | 25 % |
| strada, via | 1 ogni 2 caselle | 12,5 % |
| ferrovia, tram | 1 ogni 8 | 3 % |
| metropolitana | 1 ogni 8 | 3 % |
| fogna, condotta | 1 ogni 4, sempre in discesa verso lo sbocco | 6 % |
| galleria di miniera o di dungeon | 1 a casella, più scale e pozzi | 25 % |
| canale | 0 | in piano per tratto |

Il **profilo** di una tratta si fa così: si legge il suolo lungo il tracciato (il rilievo, puro), si prende il profilo più dolce che rispetta la
pendenza (il mezzo fra i due inviluppi del suolo a quella pendenza), e lo si porta alla quota dei due nodi, che è quella del loro suolo. Ogni
casella della sede va a quella quota. I numeri sono proposte: è la domanda D4.

Le **curve**: una strada gira nel nodo; una ferrovia ha un raggio minimo (6 caselle) e taglia l'angolo di uno dei quattro luoghi del nodo, che
lo riserva. I mezzi lunghi vogliono rettifili: per questo le linee corrono su file e colonne.

### 6.2 Le opere

Che cosa il profilo chiede al suolo, casella per casella:

| Il profilo sta | Opera | Come si fa nel kernel |
|---|---|---|
| entro un livello dal suolo | niente | — |
| fino a 4 livelli sopra | **terrapieno** | terra mossa (`Chunk.ramps`); i fianchi li piega il luogo come fa attorno a un lotto |
| fino a 4 livelli sotto | **trincea** | terra mossa; un fianco oltre il gradino è un muro di sostegno, e non si cammina (regola 10) |
| sull'acqua | **ponte** | il terreno ponte che ogni tavolozza ha già; più tardi un ponte alto sotto cui passa una barca |
| più di 4 sopra | **viadotto** | una forma del kernel tessuta dal set dell'universo: l'impalcato è un pavimento, sotto si passa |
| più di 4 sotto | **galleria** | una forma sotto il terreno che **non lo apre** (lo scavo coperto, § 9.1): si entra dai due portali |

Ogni tipo dice quanto può essere lunga ogni sua opera. **Una tratta che chiede un'opera troppo lunga, o i cui nodi sono troppo distanti in quota
per la sua pendenza, non si fa**: è una rinuncia scritta fra le mancanze (ADR-0130), decisa dal seme, uguale per tutti. Mai una strada che
finisce contro un dirupo.

### 6.3 La prova sui rilievi veri

`lab/scripts/reti-prova.ts` fa esattamente questo, senza toccare il gioco: i nodi delle contrade entro 8 luoghi dal centro, le tratte lungo i
confini, il profilo, le opere, i rifiuti.

| Mondo | Tipo | Tratte fatte | Contrade unite | In piano | Terrapieno e trincea | Ponte | Viadotto | Galleria |
|---|---|---|---|---|---|---|---|---|
| collinare, 4 semi (21-27 contrade) | strada | 26-34 su 28-38 | 19-26 su 21-27 | 90-92 % | 0,1-0,8 % | 8-10 % | 0 | 0 |
| | ferrovia | 28-36 su 28-38 | 20-26 su 21-27 | 75-84 % | 5-13 % | 10-12 % | 0 | 0 |
| Far West, rilievo vero, 3 semi (21-27 contrade) | strada | 17-26 su 28-38 | 15-21 su 21-27 | 55-76 % | 11-26 % | 8-9 % | 0,3-2,5 % | 0,6-8,7 % |
| | ferrovia | 17-21 su 28-38 | 11-15 su 21-27 | 49-76 % | 7-19 % | 8-12 % | 1-8 % | 3-16 % |
| `thalassa`, arcipelago (8 contrade asciutte su 25) | strada | 4 su 5 | 4 su 8 | 38 % | 52 % | 0 | 0 | 10 % |

Le carte (`--foto`, tre pixel a casella; il reticolo sono i luoghi, i quadrati bianchi i nodi delle contrade): le tratte fatte in chiaro, i
ponti in celeste, i terrapieni in arancio, le trincee in marrone, i viadotti in viola, le gallerie in nero; in rosso sottile le tratte
rifiutate. Sotto, la strada sul rilievo collinare di `aurora` e la ferrovia sul rilievo vero del Far West (i massicci in arancio); le altre
due in [`lab/reti/foto/`](../../lab/reti/foto/).

![La strada lungo i confini sul rilievo collinare: quasi tutta in piano, i ponti dove incontra l'acqua](../../lab/reti/foto/aurora-strada.png)

![La ferrovia sul rilievo vero del Far West: in galleria sotto i massicci, rifiutata dove i nodi stanno su terrazze troppo distanti](../../lab/reti/foto/western-ferrovia.png)

- **Nei mondi collinari** (`neapolis`, `orichalcum`, `sidera`, `aurora`) la terra mossa non supera 3,3 livelli e non serve né un viadotto né una
  galleria: bastano i terrapieni e i ponti bassi. La prima tappa della catena non ha bisogno delle opere difficili.
- **Col rilievo vero** una ferrovia rinuncia soprattutto perché i due nodi stanno su terrazze diverse (7-17 tratte su 28-38): la ferrovia non
  sale sui massicci, li passa in galleria dove può. È un mondo credibile, e vuole le opere (R5). Dove una tratta è rifiutata non resta un
  buco: restano i varchi e la rete di ogni luogo, e si passa a piedi come oggi.
- **Nell'arcipelago** le reti sono delle isole; fra le isole resta il nuoto e il mezzo d'acqua (un traghetto è una tratta d'acqua, più avanti).
  Nei mondi del vuoto vale lo stesso: una tratta non attraversa mai il vuoto, fra due terre resta la capsula (non misurato: `astra` è fuori
  dalla prova).
- **L'acqua** è dal 16 al 31 % della fascia lungo i bordi nei mondi collinari: senza scegliere fra i due tracciati e senza mettere il nodo all'asciutto,
  due tratte su tre cadevano in acqua. Le due regole sono nel modello per questo.
- **Il tempo**: 0,3 ms a tratta quando rilievo e bozze sono già in memoria; la prima volta 50-65 ms nei colli e 150-185 col rilievo vero, quasi
  tutto per le bozze dei luoghi lungo il tracciato, che il mondo fa comunque.
- **Un canale** fra due nodi di contrada non riesce quasi mai (i nodi non stanno alla stessa quota): un canale non è una maestra, parte
  dall'acqua (§ 6.4).

### 6.4 L'acqua: di chi è che cosa

- **Del generatore e del sottosistema acqua** (restano come sono): il mare, le coste, i laghi, gli stagni, i fiumi della bozza, il pelo unico di
  ogni massa d'acqua ferma (ADR-0358), le cascate, l'acqua che scorre e le correnti (ADR-0328). I fiumi di oggi sono curve di livello di un
  rumore, non corsi che scendono da una sorgente: non seguono le valli.
- **Del Cartografo** (resta): gli ambienti d'acqua (il porto, il lungomare, i navigli) dentro un luogo.
- **Delle reti** (nuovo): dove una sede incontra l'acqua (il ponte, la banchina), e il **canale**: una sede la cui fascia centrale è acqua, al
  pelo della massa da cui parte (il mare, un lago), scavata come una trincea e riempita come fa già lo scavo del layout (`fillCut`). Una barca vi
  naviga come in ogni acqua. Un canale non ha pendenza: dove il suolo sale più di quattro livelli finisce in una darsena.
- **Non in questo piano**: un'idrografia vera (sorgenti, torrenti, fiumi che scendono al mare allargandosi, laghi nelle conche). Cambia la bozza
  del seme, quindi il contratto: va studiata a parte, dopo le strade. Il modello la può ospitare (un fiume sarebbe una rete che segue le valli
  invece dei confini, con le stesse opere dove incrocia le altre). È la domanda D7.

## 7. Gli edifici, i marciapiedi, i seminterrati

### 7.1 I fronti

Con la sede sul confine ogni luogo abitato ha fino a quattro fronti sulla strada. Il layout conosce la fascia prima di girare: le porte dei
lotti sono già unite alla via dalla rete del luogo (lo script lo misura: oggi il 100 % dei lotti ha una porta entro due caselle da una via, e non cambia), e il
compositore può pesare di più ciò che ha la porta verso la sede. Un complesso sa quali lati danno sulla strada: lì le botteghe (`cellMasks` lo
fa già per le strade della sua massa).

### 7.2 I marciapiedi e l'arredo

Il marciapiede è una fascia della sede, continua da nodo a nodo per costruzione. L'arredo va solo nei posti (§ 5.6). Le cabine, i semafori, gli
idranti, i cartelli, le panchine sono moduli della libreria con un posto; i veicoli fermi nascono nella fascia di sosta, che è anche la risposta
più semplice a «mi aspettavo motorini, moto» della run 4.

### 7.3 I vicoli e i props dei complessi

Il vicolo di un complesso sbocca sul bordo del lotto, cioè sul marciapiede: uno sbocco è sempre aperto (oggi lo è già: 502 lati su 502). Dentro
il complesso servono tre correzioni piccole, indipendenti dal resto, che il § 3.4 misura:

- un modello in un vano di passaggio lascia **una via larga almeno una casella** da una parte (va contro un muro, o si rimpicciolisce, o il posto
  resta vuoto);
- il collaudo del complesso cammina **a piedi**, e conta come difetto un vano aperto a terra che nessuno raggiunge;
- il collaudo passa anche col **corpo di un abitante**.

E una di sostanza: i generi di prop che un set usa devono esserci nella libreria (`orichalcum` ne ha 3 su 16); è lavoro dell'arricchimento.

### 7.4 Le cantine, i sottosuoli dei complessi, gli allacci

- Le **cantine** dei modelli e i **sottosuoli dei complessi** restano come sono, sotto il loro lotto: nessuna rete passa sotto un lotto.
- Le **fogne** corrono sotto le sedi di città; la **metropolitana** più in basso. Sono forme del kernel fatte a tratti (un tratto dritto, una
  curva, un incrocio, una stazione), tessute dal set del sottosuolo che l'universo ha già (ADR-0306): il passante di T635 è il primo di questi
  tratti. Lo stesso tratto ha la stessa forma dovunque: si tesse una volta.
- L'**allaccio**: la cucitura di un complesso (al mezzo di un lato) raggiunge la linea sotto la strada accanto. La linea ha le sue scale di
  servizio e i suoi tombini nei nodi, quindi **è sempre raggiunta**: la regola per rete di ADR-0316 vale senza guardare che cosa è caricato, e
  `fed` diventa un dato del confine. Un complesso senza sottosuolo non spezza niente: la linea passa lo stesso.
- Una **casa con la cantina** per ora non si allaccia (la cantina resta chiusa): un tombino nel cortile è un seguito.
- Le **fondazioni**: nessuna interferenza per costruzione; resta il controllo che la bocca di una scala non cada davanti a una porta (`mouthAllowed`).

### 7.5 Le stazioni, le bocche, le miniere, i dungeon

- **In superficie**: una stazione è una sede con le banchine più il lotto del luogo accanto, che chiede al compositore una struttura di ruolo
  stazione. Se la libreria non ce l'ha resta la fermata: le banchine e una pensilina in un posto. Mai più una «stazione di Ferrolva» senza binari.
- **Sotto**: la stazione della metropolitana è un tratto sotto un nodo, con le scale fino a una **bocca** sul marciapiede di uno dei quattro
  angoli (la bocca con la ringhiera c'è già fra i giunti di T612).
- **Miniere e dungeon**: un **sottosuolo a blocco senza complesso sopra**. È la macchina di `complexunder.ts` (una massa, un set, l'onda, il
  collaudo col cammino) su un blocco il cui sopra è il terreno del luogo; la **bocca** è una struttura di un lotto (il castelletto del pozzo,
  l'arco di una rovina) o un portale nel fianco di un colle; i piani sono più di due, uniti da scale e da pozzi con la scala a pioli (ADR-0305);
  due blocchi vicini si uniscono con gallerie sotto i confini. Che cosa c'è dentro (vene, carrelli, trappole, bestie) è dell'universo: posti e Lua.

## 8. I veicoli su rotaia

- **Il binario** è una fascia che porta un **percorso**: una spezzata con gli archi delle curve, da nodo a nodo. Nei nodi gli **scambi**.
- **Il mezzo** `rail`: accanto a `water`, `land`, `void`. Dice su quale rete va. Il kernel lo muove in una dimensione lungo il percorso
  (posizione e velocità), col timone di sempre: i tasti dicono la rotta (ADR-0357), e a uno scambio la rotta sceglie il ramo. Lua lo comanda come
  ogni veicolo (`world.vehicle_set`).
- **Il treno**: i vagoni sono veicoli portati (ADR-0298) non più rigidi dietro la motrice ma **in coda lungo il binario** (un campo in più del
  componente `carrier`: la distanza lungo il percorso). Sul ponte di un vagone si sta e si cammina come su una barca.
- **A orario**: un tipo di rete può dire un **servizio** (quale mezzo, ogni quanto, quanto si ferma). La posizione di una corsa è una funzione
  del tempo del mondo e della lunghezza della linea: quando un luogo della linea entra nel mondo il kernel vi mette il mezzo dov'è a quell'ora,
  come fa con la capsula di un approdo, e lo toglie quando esce. Nessuno simula un treno che nessuno vede.
- **Guidato**: salire in cabina e prendere i comandi è il menu di ogni veicolo. Se il viandante possa guidare un tram di linea lo decide
  l'universo (è la domanda D6).
- **In molti**: lo muove il server; lo specchio lo porta avanti lungo il percorso, che conosce dalle caselle, invece che in linea retta.
- **Le epoche** non sono del kernel: un universo medievale non ha tipi di rete con un binario (se non il carrello di una miniera), uno steampunk
  ha la ferrovia a vapore e il tram, uno moderno il tram e la metropolitana. `vehicleclaim.ts` lascia presentarsi come mezzo su rotaia solo in
  un mondo che ha binari, come oggi fa con la capsula nel vuoto.
- **Dove manca** il mezzo nella libreria, i binari restano senza corse: è coerente, e l'arricchimento lo chiede al Carrozziere.

## 9. Le primitive del kernel, il Concilio, i moduli Lua, la libreria

### 9.1 Che cosa espone il kernel

Poche primitive, nessuna con il nome di una cosa di un universo:

1. **I tipi di rete** (`universe.json → nets`, fissi dalla Genesi come la natura): per ogni tipo il livello di quota, la portata (maestra, di
   città, linea), la sezione con le fasce, la pendenza, il raggio, le opere che costruisce e quanto lunghe, il set dei suoi pezzi, le regole dei
   posti, il servizio. Entro tetti del kernel (`NET_LIMITS`), letti senza fidarsi.
2. **Il grafo** (`src/kernel/worldnet.ts`, puro): nodi, tratte, linee, la sede di un confine, il profilo, le opere.
3. **La sede nel layout**: le caselle della fascia riservate e scritte, bersagli della rete del luogo; il segno nel piano.
4. **La quota**: la terra mossa lungo la sede, nello stesso canale delle rampe.
5. **Le opere come forme**: il viadotto (un impalcato), la galleria (lo **scavo coperto**: una forma sotto il terreno che non apre il buco se non
   ai portali; oggi una colonna scavata apre sempre il terreno sopra), i tratti del sottosuolo; ognuna tessuta dal set dell'universo e collaudata
   col cammino come un tassello.
6. **I posti**: dalla geometria alle entità, per nome di posto, peso e seme.
7. **Il binario**: il percorso, il mezzo `rail`, la coda lungo il binario, il servizio.
8. **I collaudi** (regola 10): del pezzo, della tratta (un corpo la percorre da nodo a nodo), del luogo (l'interno unito alla sede).

### 9.2 Che cosa scrive il Concilio

- **Il Cartografo, alla Genesi** (`genesis.nets`, come `genesis.strata` e `genesis.under`): quali reti ha questo mondo, coi nomi nella sua
  lingua, le sezioni coi terreni della sua tavolozza, le regole dei posti, i servizi. Entro le **premesse** dell'autore per ambientazione, come
  per i sottosuoli (ADR-0317): niente binari nel medievale, vapore nello steampunk.
- **Lo Scultore**: il Paesaggista i bracci dei binari e i cordoli; il Capomastro e l'Architetto i set (galleria, stazione, fogna, viadotto,
  miniera, dungeon) e le strutture di ruolo stazione; il Mobiliere l'arredo per posto; il Carrozziere i mezzi. Un programma per tipo, le istanze
  sono semi (regola 11): un lampione scritto una volta dà tutti i lampioni.
- **L'Ingegnere**: il Lua di ciò che si muove e si usa (i semafori, il tram che ferma, l'idrante, il carrello).
- **Il Narratore**: i nomi delle vie, delle linee, delle stazioni (la riserva dei nomi ha un genere in più), i concetti dei mezzi.
- **L'arricchimento**: ciò che manca alla libreria per le reti che il mondo ha (un posto senza modelli, un binario senza mezzi) è una mancanza
  della libreria come le altre.

Il kernel sa che cosa è una fascia, un posto, una pendenza. Non sa che cosa è un semaforo: lo sa `neapolis`.

### 9.3 L'API per Lua

Sola lettura, copie, mai dove sta un luogo non caricato:

- `world.net_at(x, y)`: le reti in quella casella (il tipo, la fascia, il verso, la quota);
- `world.net_near(tipo, x, y, raggio)`: il punto più vicino di una rete;
- `world.net_route(tipo, x0, y0, x1, y1)`: la via lungo la rete fra due punti, per chi fa muovere qualcosa;
- `world.net_spots(x, y, raggio, posto?)`: i posti attorno, con ciò che vi sta.

I comandi restano quelli dei veicoli. Ogni nome nuovo passa da `Host`, `prelude.lua`, `LUA_API` e dal prompt dell'Ingegnere, come dice la convenzione.

### 9.4 La regola 10

- Una sede che si cammina ha la pendenza entro il gradino per costruzione, e i nodi alla quota delle sedi che vi arrivano: **la rete delle sedi
  è connessa a piedi per come è fatta**; un test lo percorre.
- Un fianco di trincea o di terrapieno oltre il gradino è un muro: non sembra percorribile e non lo è.
- Un binario si cammina (è una fascia a terra); una banchina sta un gradino sopra.
- Ciò che sembra un mezzo su rotaia si guida, dove il mondo ha binari (la sorella di ADR-0244).
- Una galleria o una fogna si raggiungono dalle loro bocche: vale la regola delle cantine, per rete.

### 9.5 Le prestazioni

- Il grafo: pochi hash per luogo, una tratta 0,3 ms a caldo (§ 6.3). Il costo vero è leggere rilievo e bozze lungo una tratta la prima volta:
  va misurato nel primo task, col rilievo vero prima di tutto.
- Il layout: le caselle riservate non costano.
- Le forme del sottosuolo: un tratto è una forma condivisa (9 vani, circa 0,6 MB di voxel), tessuta una volta; va misurato quante se ne
  disegnano insieme quando si scende.
- Le entità dei posti: oggi un universo ha una o due cose solide a luogo; l'arredo di una via ne aggiunge una decina. Serve un tetto per luogo fra i
  limiti dei tipi, e la misura dei frame (`misura-frame.mjs`) nel task dei posti.

### 9.6 La compatibilità

- **Gli universi di prima non cambiano**: un universo senza `nets` non ha reti; un piano senza il segno resta com'è. Nessuna migrazione, il
  contratto resta quello: campi nuovi e facoltativi, `KERNEL_VERSION` sale di `Z` a ogni task.
- **Portarci un universo di prima**: `npm run genera -- <universo> --rigenera reti` fa scrivere i tipi al Cartografo; le reti nascono solo nei
  **luoghi nuovi**. Dove un luogo nuovo tocca uno di prima il confine non porta sede e resta il varco: la maestra finisce nel nodo prima. Al
  centro di `neapolis` di oggi le strade non arriverebbero mai: per vederle serve un universo nuovo. È la domanda D2.
- **Le reti del sottosuolo di oggi** (ADR-0316, ADR-0321): per i complessi già fatti restano; nei luoghi nuovi di un universo con `nets` le
  linee sono quelle dei confini e il passante a mondo acceso non serve più.
- **Le strade larghe** (ADR-0271) restano per i luoghi di prima; nei nuovi la larghezza è della sede, e non dipende più da un nome.

### 9.7 In molti, e la sicurezza

Ai client vanno caselle, terra mossa, forme ed entità: canali che ci sono. Di nuovo: i tipi di rete fra i file pubblici (sono aspetto e
geometria), il mezzo `rail` nei campi dei veicoli, il messaggio dei tasti per gli scambi. Ogni task che tocca `src/session/` o la sandbox dice
nel suo esito la superficie: i nomi nuovi di Lua sono letture, il percorso di un binario non lo scrive mai un client.

## 10. La catena

### 10.1 I criteri per non fallire ancora

1. **Prima la geometria, poi il vestito.** Il grafo è puro e si misura da solo (R1) prima che un luogo cambi.
2. **Una prova di continuità nella suite, per sempre**: un mondo di 9 × 9 luoghi composto in tre ordini diversi (a spirale, al contrario, a
   caso) dà le stesse caselle e le stesse quote, e un corpo percorre ogni tratta da nodo a nodo. Su 8 semi, sui due rilievi. Senza questo verde
   non si passa al task dopo.
3. **Un numero da battere per ogni task**, dallo stesso script di oggi su un universo nuovo: tratti di via dentro un luogo solo (oggi 85-93 %),
   caselle di via che continuano oltre il bordo (63-91 %), luoghi di una linea dove la linea è scavata (3-8 %), props al centro di un vano di
   passaggio (35 su 44).
4. **Una tratta c'è intera o non c'è; un pezzo che manca ha il suo ripiego.** Nessun difetto di un pezzo toglie la rete: il generico del seme
   al posto del modello, la fermata al posto della stazione, la rinuncia scritta al posto del buco.
5. **Niente si decide a mondo acceso, né con l'orologio.** Nessuna parte di una rete dipende da forme caricate, e nessuna geometria da quanto
   tempo ha avuto una forma per tessersi (§ 3.4): il tempo può togliere un vestito, mai spostare un binario.
6. **Il browser a ogni task che cambia ciò che si vede**, su un universo generato e non su una forma posata a mano, camminando una linea per
   almeno quattro luoghi; e **due schede** per ogni task che cambia ciò che va sul filo.
7. **Dietro un segno**: ogni task lascia uguali gli universi di prima, e lo prova l'impronta del seme.
8. **Il costo misurato**: millisecondi a luogo, forme ed entità a luogo, nell'esito di ogni task.

### 10.2 I task

Le stime sono in percento di una settimana del provider; chi li scrive nel backlog è l'orchestratore.

| | Che cosa | Fatto quando | Dipende da | Browser | Stima |
|---|---|---|---|---|---|
| V1 | **I vicoli e i props** (subito, fuori dalla catena): il modello in un vano di passaggio lascia una casella libera o non si posa; il collaudo del complesso a piedi, coi vani aperti chiusi e col corpo di un abitante; il sottosuolo che non cade per i colori (contati prima dei giunti) né per una lettera indecisa | nei 13 complessi delle copie: 0 modelli al centro di un vano di passaggio, 0 vani aperti chiusi; il blocco di `neapolis` ha il suo sottosuolo | — | sì (`neapolis`, `aurora`) | claude · high · 4 % |
| R1 | **Il grafo e i confini**, puro: i tipi di rete letti e controllati, nodi, tratte, linee, la sede di un confine, il profilo, le opere, i rifiuti; la prova di continuità e d'ordine; le carte del grafo sul rilievo (PNG) per 8 semi | `tests/reti-mondo.test.ts` verde su 8 semi e due rilievi; nessun universo cambia | — | no | fable · max · 6 % |
| R2 | **La sede in superficie nei luoghi nuovi**: la fascia riservata e scritta nel layout, i nodi, il segno e la firma nel piano, la quota come terra mossa, i ponti bassi, i blocchi che non scavalcano una linea, la larghezza dalla sede | un universo nuovo: il 100 % delle caselle di sede continua oltre il bordo, un corpo percorre ogni tratta; tre ordini, lo stesso mondo; le rampe di ogni luogo arrivano alla sede | R1 | sì, e due schede | fable · max · 8 % |
| R3 | **I posti e l'arredo**: le regole dei posti, dai posti alle entità per peso e seme, le tre garanzie, la fascia di sosta coi mezzi, il tetto per luogo | in `neapolis` nuovo: nessuna cosa dell'arredo in carreggiata (oggi in `sidera` 20 cose all'aperto, fra cui due cabine), marciapiede sempre percorribile; i frame misurati | R2 | sì | claude · high · 5 % |
| R4 | **La Genesi delle reti**: `genesis.nets`, le premesse per ambientazione, i tipi del seme per `neapolis`, steampunk e `aurora`, i modelli locali, la manopola, `--rigenera reti` | una Genesi offline scrive tipi che passano il validatore; un universo di prima li riceve e non cambia nei luoghi scritti | R2 | no | claude · high · 5 % |
| R5 | **Le opere**: i fianchi di terrapieni e trincee, il viadotto, la galleria con lo scavo coperto, il ponte alto | Far West offline: le tratte fatte salgono dal ripiego (solo terra e ponti bassi) ai numeri del § 6.3; un corpo passa ogni galleria e ogni viadotto | R2 | sì (rilievo vero) | fable · max · 7 % |
| R6 | **Il sottosuolo lungo i confini**: fogne e metropolitana a tratti sotto le sedi, le stazioni sotto i nodi con le bocche, i tombini come posti, l'allaccio dei complessi, la regola per rete senza `fed` a mondo acceso | in `neapolis` nuovo: la linea è scavata nel 100 % dei luoghi che attraversa in città; da un complesso si arriva sotto terra a una stazione a tre luoghi di distanza | R2, R4 | sì, e due schede | fable · max · 8 % |
| R7 | **Il binario e il mezzo su rotaia**: il percorso, `rail` nel manifest, il moto lungo il binario, gli scambi, le parole dei mezzi, la Fucina e il validatore, la classe del Carrozziere, lo specchio | un tram posato dalla console percorre una linea di 6 luoghi con una curva e uno scambio; in molti | R2 | sì, e due schede | fable · max · 7 % |
| R8 | **Il treno e il servizio**: la coda lungo il binario, il servizio a orario, la fermata in stazione, salire e scendere, l'API `world.net_*` | una corsa passa a orario, si sale a una fermata e si scende a un'altra; tre vagoni in curva senza staccarsi | R7 | sì | claude · extra · 6 % |
| R9 | **Le stazioni e i fronti**: il lotto di stazione accanto alle banchine, il ruolo, le porte verso la sede, i passi carrai, le promesse sui nodi | nessuna struttura stazione lontana da un binario (oggi in `sidera` tre su sei, e la stazione di `orichalcum`); ogni stazione ha la sua banchina | R3, R7 | sì | claude · high · 5 % |
| R10 | **Le reti aeree**: tralicci e pali coi fili (un tratto disegnato fra due sostegni), i tubi sospesi | una linea di tralicci attraversa 8 luoghi; sotto i tubi di `orichalcum` si passa | R3 | sì | claude · high · 4 % |
| R11 | **Miniere e dungeon**: il sottosuolo a blocco senza complesso, più piani, le bocche, i set per universo, due blocchi uniti | in `aurora` nuovo un dungeon di due blocchi e tre piani percorso dalla bocca al fondo; in `orichalcum` una miniera col carrello sul binario | R5, R6 | sì | fable · max · 8 % |
| R12 | **I canali**: la sede d'acqua al pelo della massa, le banchine, i ponti nei nodi, la darsena | un canale di 4 luoghi dal mare, navigato con la barca del mondo, attraversato su due ponti | R5 | sì | claude · high · 5 % |
| R13 | **La prova pagata**: la Genesi di un `neapolis`, di un `orichalcum` e di un'`aurora` nuovi con le reti, il giro del generatore, la misura con lo script | i numeri del § 10.1 punto 3 sugli universi veri | tutti | sì | claude · high · 3 %, più il tetto del generatore |

In tutto circa l'**81 %**. Le tappe: **la città in superficie** (V1, R1-R4: 28 %, ed è già ciò che l'autore chiede per `neapolis`); **sopra e
sotto** (R5, R6: 15 %); **le rotaie** (R7-R9: 18 %); **il resto del mondo** (R10-R12: 17 %); la prova (R13). R1, R2, R6 e R7 toccano il
cuore del kernel: uno alla volta. R10, R11 e R12 non dipendono fra loro. L'idrografia (§ 6.4) è uno studio a parte, dopo.

## 11. I nomi proposti

Entrano nel glossario col task che li crea.

| Concetto | Italiano | Inglese nel codice | Note |
|---|---|---|---|
| una rete alla scala del mondo, e il suo tipo | rete del mondo, tipo di rete | `WorldNet`, `NetType` (`universe.json → nets`) | «la rete di un luogo» resta quella della regola 10 (`Network`) |
| il principio | demanio | — | solo nei documenti: le strisce che sono delle reti e non dei lotti |
| il lato fra due luoghi | confine | `border` | ha già l'identità che usa `gates` |
| dove quattro luoghi si toccano | nodo | `node` | il nodo maestro è quello di una contrada |
| la via fra due nodi maestri | tratta | `span` | intera o assente |
| tratte dello stesso tipo, con un nome | linea | `line` | le «linee» di ADR-0280 sono terreni allineati: lì si dice «terreno allineato» |
| la striscia di una rete su un confine | sede | `course` | |
| le parti della sede | fascia | `strip` | carreggiata `roadway`, marciapiede `sidewalk`, binario `track`, banchina `platform`, ciglio `verge`, sosta `parking`, acqua `channel` |
| le fasce di una sede in ordine | sezione | `section` | |
| quanto sale una sede | profilo, pendenza | `profile`, `slope` | |
| terrapieno, trincea, ponte, viadotto, galleria | opera | `work` | |
| una forma sotto il terreno che non lo apre | scavo coperto | `covered` | |
| dove va l'arredo | posto | `spot` | come il posto di un prop (ADR-0327) |
| dal sottosuolo di un lotto alla linea | allaccio | `spur` | il passante con un capo solo |
| il mezzo su rotaia | — | `rail` (`vehicle.medium`) | |
| il vagone che segue lungo il binario | coda | `trail` (in `carrier`) | |
| le corse a orario | servizio | `service` | |

## 12. Che cosa non è provato

- **Il modello nel gioco**: niente. La prova del § 6.3 fa i conti del profilo sui rilievi veri, non scrive una casella.
- **La griglia in un luogo abitato**: che i programmi degli ambienti di oggi diano buoni isolati con la fascia già scritta è da vedere nel primo
  universo nuovo (R2); i timbri grandi potrebbero non entrare in 14 caselle.
- **La sede larga accanto a un complesso**: il lotto di un luogo è di 14 caselle e la sede larga ne lascia 13 da quel lato: il viale e il
  complesso di un lotto non stanno sullo stesso confine senza spostare il lotto.
- **Il raggio delle curve** e la larghezza dei mezzi: sono numeri scelti a tavolino (D4).
- **Lo scavo coperto**: oggi una colonna scavata apre sempre il terreno; il passante lo copre con una lastra del colore della terra. Una
  galleria sotto un prato che resta prato non c'è ancora.
- **Il costo del rilievo vero** lungo le tratte (150-185 ms la prima volta) dentro il tick di un mondo di molti.
- **I vicoli nel gioco online**: le misure del § 3.4 sono offline sulle copie.
- **Quanto pesa l'arredo** a schermo: nessuna misura dei frame.
