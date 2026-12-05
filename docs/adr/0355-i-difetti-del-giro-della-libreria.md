# ADR-0355 — I difetti del giro della libreria: la terra sotto regioni e promesse, il bioma dal terreno, la Genesi che non vede il seme

Data: 2026-12-05 · Stato: accettato (task T674 del backlog) · Riferimenti: ADR-0351 (le promesse), ADR-0353 (il ripiego sul bioma), ADR-0354
(il giro della libreria), ADR-0348 (la riserva degli individui), ADR-0250 (regola 10), ADR-0134 e T433 (gli ambienti del seme senza epoca),
ADR-0229 e ADR-0233 (l'arcipelago e il vuoto); le misure in [`lab/banco/libreria-mondo/giro.md`](../../lab/banco/libreria-mondo/giro.md)

## Contesto

Il giro della libreria (T669) sui sei universi della coda ha lasciato, prima di una prova pagata, sette difetti. Cercando la causa di ognuno:

1. la promessa «La Costa Annegata» di `sidera` legata a (9,−9), mare aperto, che il kernel non compone mai: `freeLand` e `placeRegion`
   cercano il primo posto libero sulla via detta senza guardare che cosa c'è;
2. in `thalassa` 14 regioni su 15 col centro in mare profondo, in `astra` 12 su 13 nel vuoto: il Cartografo della Genesi dice direzione e
   distanza, e il kernel le posa con lo stesso `placeRegion`; un arcipelago e il vuoto sono quasi tutto acqua o niente;
3. il bordo della stazione di `astra` quasi vuoto: ogni luogo della stazione sta in una regione, i 6 nuclei della riserva sono tutti delle
   terre comuni (che lì non ci sono), e gli ambienti della stazione (cabine, hangar, serre, il ponte del mercato) sono interni, che per
   `settles` non sono mai un abitato: nessuno arrivava;
4. i 9 ambienti del seme senza epoca in `astra`: `upgradeFromSeed` li dà a ogni universo di un'altra epoca a ogni caricamento (T433), anche
   dopo una Genesi che non li aveva scelti;
5. il «Centro Storico di Valmora» di `neapolis` (e «Ambulatorio di Valmora» in `sidera`, «le isole di Valmora» in `thalassa`): durante la
   Genesi il contesto del Concilio legge ancora i file del seme, e la bibbia del seme è quella di Valmora; il Cartografo che scriveva gli
   ambienti di una città degli anni Novanta la vedeva come «bibbia del mondo»;
6. il bioma fatto (`madeBiome`, ADR-0353) leggeva le lettere come la bozza: in una città la `n` della neve è il brecciolino, la `s` della
   sabbia il marciapiede, e un parco o un condominio risultavano «di neve» o «di sabbia»;
7. le promesse rimaste aperte (una o due a universo) erano tutte persone della bibbia il cui nucleo il validatore rifiutava perché il nome
   promesso, che il nucleo doveva avere, «somiglia» a uno già scritto (Nino Ferraris a Gino Pellacani, Madre Ilde a Mare Leggero): due regole
   in contraddizione, la promessa non si sarebbe scritta mai (in `orichalcum` invece l'osteria aspettava una struttura che lo Scultore non
   era riuscito a fare, ed era anche lei in mare).

## Decisione

1. **Regioni e promesse solo su terra che si cammina** (regola 10). Una regione nuova (Genesi, libreria, ambiente chiesto al Referente) e una
   promessa legata a terra libera hanno il centro su un luogo che si cammina per almeno metà (`LAND_SHARE`, `Kernel.landShare` sulla bozza
   del generatore, `onLand`): sulla via detta o fino a `REGION_ASIDE` luoghi di lato, entro `REGION_REACH` (`placeRegionOn`); una promessa
   prova poi le vie vicine. Nessuna terra a portata: la regione della Genesi e quella della libreria non si fanno, la promessa resta aperta
   senza posto e il direttore non la chiede (aspetta); l'ambiente chiesto al Referente, già scritto, va dove andava. Anche i posti liberi
   di una regione (`freeInRegion`) sono solo su terra.
2. **Una regione del mondo di casa senza nuclei suoi nella riserva prende quelli delle terre comuni che le stanno**, e **una stazione del
   vuoto è abitata ovunque** (i suoi interni contano come abitato per chi ci arriva dalla riserva).
3. **Un universo di un'altra epoca non riceve dal seme nessun ambiente** (`upgradeFromSeed`): sceglie solo la sua Genesi (che tiene quelli
   senza epoca solo quando ne scrive troppo pochi). Chi li ha già li tiene: nei mondi di città e di isole le terre comuni del giro sono fatte
   solo di quelli.
4. **Durante la Genesi il Concilio vede il mondo che nasce** (`Council.during`): nessuna bibbia finché il Narratore non scrive la sua, poi la
   sua; i terreni della Genesi appena scritti. Tolto alla fine, comunque vada.
5. **Il bioma fatto legge il terreno**: la lettera della bozza vale dove il terreno del mondo lì è del suo genere (alberi per `j` e `t`,
   liquido per `w`, `o`, `y`, roccia o suolo nudo per `k` e `r`); le lettere del suolo `n` e `s`, e una lettera il cui terreno è d'altro
   genere, si leggono da ciò che il terreno è (`terrainBiome`: lo strato, poi le parole del nome in italiano e in inglese).
6. **Il nome promesso è già detto**: il membro di un nucleo che ha il nome di una promessa non si confronta coi nomi scritti prima
   (`ReserveContext.said`); gli altri del nucleo sì.
7. Kernel 0.13.39 (incremento: cambia il caso dei luoghi, delle regioni e delle promesse nuove; nessun formato).

I dati dei sei universi sono corretti una volta, sul disco, a mondo spento (ADR-0143), dopo il tag `prima-di-T674`, con
`lab/scripts/difetti-giro-correggi.ts`: «di Valmora» tolto dai testi dei mondi che non sono Valmora; le regioni e le promesse col centro in
mare o nel vuoto che nessuno ha visto su un po' di terra spostate sulla terra più vicina per la loro via; i 9 ambienti senza epoca tolti da
`astra`, dove le terre comuni hanno ambienti propri. Le promesse aperte restano aperte: la causa è corretta e il direttore le scrive per prime
alla prossima corsa.

## Conseguenze

- In un arcipelago e nel vuoto le regioni del Cartografo stanno sulle isole, sulle stazioni e sugli asteroidi; più lontano di prima.
- Le regioni già viste sul bordo di un'isola o della stazione restano dove sono state viste (`thalassa` «Porto Corallo», le quattro regioni
  attorno alla stazione di `astra`): il centro in acqua, i luoghi visti sulla terra.
- Nelle terre comuni di `astra` restano gli ambienti dei pianeti (il borgo d'ocra, le terrazze): sulla stazione e sugli asteroidi compongono
  luoghi che sono dei pianeti. Trovato, non corretto.
- Le carte dei luoghi dei modelli locali tolti dal giro restano in `world/cards.json` (con «di Valmora» nel nome): non hanno più un piano.
