# ADR-0434 — Chi cammina da sé non ferma nessuno: il corpo di una persona lo decide il kernel, la via passa dalle porte, un capo scelto si indossa

Data: 2026-12-24 · Stato: accettato · Applica: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) (K2 invariante: vale anche per gli universi già nati, senza toccarne i file; K3 budget: la via) · Estende: [ADR-0250](0250-la-regola-10-della-rete-e-delle-enclavi.md) (ciò che sembra percorribile lo è, anche per la gente), [ADR-0154](0154-la-via-va-dove-va-il-passo.md) (la via va dove va il passo), [ADR-0393](0393-le-porte-vere.md) (la gente e le porte), [ADR-0181](0181-gli-individui-vestiti.md) (vestire gli individui) · Tocca: [ADR-0340](0340-le-forme-in-un-processo-accanto-al-mondo.md) (le prove di una ricerca nel tick) · Riferimenti: i difetti 4 e 5 di [`docs/catture/T803/README.md`](../catture/T803/README.md), i dettagli [`docs/architettura/societa.md`](../architettura/societa.md) (T807)

## Contesto

Nei mondi scritti dal Concilio **nessuno faceva un passo**. Il Fisico diceva `solid: true` di 61 mestieri su 63 nelle sei copie della run 4; un corpo solido è nell'indice di ciò che ferma i
corpi, e attorno a lui `world.free` è falso in ogni direzione: ferma per primo sé stesso. `npc.villager` del seme e la gente del Fisico finto non erano solidi, e nessun test lo vedeva.

Reso libero il passo, dieci minuti di mondo in Node hanno mostrato il resto, che la gente ferma nascondeva:

- chi non ha un **programma** per il suo mestiere (quasi tutti: 62 persone su 69 nei sei centri provati) andava alla meta **in linea retta**, e spingeva contro il primo muro fino alla fase dopo;
- la via va dal mezzo di una casella al mezzo della seguente, e le **porte** delle case stanno sul bordo fra due caselle o a un quarto, in un muro largo fino a una casella: per la via una casa era
  chiusa. Con la larghezza che il Fisico dà (0,3-0,45 di mezzo lato) un corpo non passa comunque dalle porte più piccole (0,55 caselle), fatte e controllate per il corpo del viandante (0,22). Ci si
  fermava contro il muro di casa, fuori, e «a meno di 1,3 caselle» valeva come arrivati: si dormiva in strada;
- cercare la via per una meta **chiusa** guardava ogni volta 4 000 caselle.

## Decisione

1. **Un punto solo dice il corpo** di ciò che un manifest fa: `src/kernel/body.ts`, puro. `stopsWalkers`: ferma chi cammina ciò che è detto solido, non si spinge e **non cammina da sé**. Cammina da sé
   chi ha una `persona` (una persona, un animale) o un componente `wander` (un automa, un giocattolo), mai un veicolo, che muove il kernel e il cui corpo è il ponte. Lo leggono chi crea
   (`spawnModuleEntity`), chi posa (`isSolidModule`, `spotFailure`) e l'indice dei solidi, che lascia fuori anche un corpo che Lua fa solido e manda a zonzo. I file di un universo restano come sono.
2. **Non è solido per nessuno**, non solo per sé. Le ragioni per tenerlo solido per gli altri non reggono: un colpo di `world.cast` si ferma su un corpo col suo `tag`, solido o no (ADR-0433); una porta
   non si chiude su chi sta sulla soglia perché guarda i corpi, non i solidi (ADR-0393); e un corpo fermo in un corridoio lo chiuderebbe (regola 10). Come la gente del seme, si attraversa.
3. **Una persona è larga quanto il viandante** (`bodyRadius`): fino alla taglia Media al più `BODY_R` (0,22), il corpo con cui il mondo si fa e si controlla. Una bestia, chi è Grande, resta largo
   quanto dice, e in casa non entra. Il raggio di `world.path` se chi chiede non lo dice è lo stesso.
4. **Il Fisico non dice più se una persona è solida**: lo schema della sua risposta non lo chiede, e se un modello lo aggiunge la Fucina lo toglie. Il Fisico finto lo dice, come quelli veri.
5. **La casella di un personaggio in un luogo già visto** si estrae ancora come il manifest dice (`saidSolid`): estratta da non solido, il 3-7 % delle cose dopo di lui cambierebbe posto in un universo già nato.
6. **Chi non ha un programma va lungo la via** (`src/kernel/npc/walks.ts`): la meta che `sys.wander` segue è il prossimo punto della via, chiesto venti volte al secondo, e le porte gli si aprono come a chi
   lavora. Arrivato è chi ha la meta entro 1,3 caselle **senza niente in mezzo** (lo stesso in `sys.work`; in casa 0,4, se no ci si ferma sulla soglia), o si è fermato due secondi il più vicino possibile. Dove nessuna via porta passeggia lì
   attorno, e si riprova dopo venti secondi.
7. **La via passa per le aperture fuori dal mezzo** (`Places.doorway`): dove il passo non va, si prova di fianco (mezza casella, un quarto, dai due lati) fino a due caselle più in là, solo dove c'è un
   modello. Chi la cammina prima si mette in linea, poi va dritto. In una **casa piccola** (una struttura di un lotto, non un complesso) una cassa o un letto non lasciano una casella col mezzo libero: lì il
   pavimento si cammina a un quarto di casella, una volta ogni tanto, dal bordo della casa verso l'interno (`src/kernel/npc/houses.ts`). Ogni punto sa il prossimo verso l'aperto: chi è dentro esce, chi entra fa la
   stessa via al contrario.
8. **Una meta chiusa si scopre dalla meta**: dopo 128 caselle la ricerca guarda anche all'indietro; se attorno alla meta le caselle finiscono (al più 200) si ferma alla più vicina che si raggiunge, la stessa a
   cui arrivava guardandole tutte. Le prove di un tick scendono da 4 000 a 1 500 (`ROUTE_PROBES`).
9. **Chi sta fermo davanti a una porta non la chiude agli altri**: una porta che si apre la tiene solo un viandante; la gente e gli animali si scansano (`doorBlocked`), e chi stava dove va l'anta si
   ritrova accanto. Chiudersi, su nessuno.
10. **Nessuno resta dentro ciò che gli è calato addosso** (una slitta parcheggiata dal piano, un muro la cui forma è arrivata tardi): chi sta dove qualcosa lo ferma, due sguardi di fila, va al pavimento
    libero più vicino (`putOut`). Chi dorme si stende dove c'è posto, non attraverso il muro (`roomToLie`, solo disegno).
11. **Un capo scelto si indossa sempre** (`dressInventory`): a tasche piene ha un posto suo, oltre a quelle che uno ha. Le tasche si rifanno col corpo e i capi si cercano prima di aggiungerli: una ricarica non
    li perde e non li raddoppia; tolto o dato via, un capo se ne va col suo segno e il resto rimane.

**Chi altro si muove da sé** non ha il difetto: un veicolo guarda il mondo senza il proprio scafo (`vehicleFree`, `hullFits`), ciò che è portato senza i solidi della sua catena (`withoutSolids`), ciò che il vento
rotola non è mai solido (`driftOf`), i corridori dell'ippodromo sono del seme e non lo sono. Resta una cosa solida senza `wander` che un modulo muove da sé un passo alla volta con `world.free`: quella si ferma
da sola, e il modulo la dichiara non solida o le dà un `wander`.

## Conseguenze

- **Versione**: `Z` (0.14.53). Per un universo di prima la gente si muove, e basta: nessun file cambia, nessuna cosa cambia posto.
- **Si vede** ([`docs/catture/T807/`](../catture/T807/README.md)): nei sei centri provati ognuno arriva dove la sua giornata dice, nessuno sta in un muro o in acqua, nessuno si ammucchia. Delle case in cui un corpo
  entra, la gente ne raggiunge l'interno in 62 punti su 62 in `aurora` (prima, larga com'era, 20), 148 su 162 in `thalassa` (8), 53 su 53 in `sidera` (18), 21 su 24 in `neapolis` (11), 69 su 72 in `astra`, 40 su 42 in `orichalcum`.
- **Il costo** (`neapolis`, 27 luoghi, 11 persone, macchina libera, prima e dopo alternati): un tick 12,5 ms in media contro 14,7 di prima, il 99° percentile 20,5 contro 21,1: chi cammina costa meno di chi
  spinge contro il proprio corpo. Sul filo, in dieci minuti di mondo in molti, 5 490 byte al secondo contro 5 204 (il 5 % in più, ed è la gente che si muove).
- **Ciò che resta**: le case comuni di `neapolis` e `sidera` della run 4 non hanno un'apertura da cui un corpo passi, nemmeno quello del viandante: chi vi abita dorme accanto al muro. È dei loro programmi, non
  del passo. Un animale non apre le porte (ADR-0393): la notte aspetta sulla soglia.

## Alternative scartate

- **Riscrivere `physics.solid` con una migrazione**: cambia i file di chi ha già un mondo, e il modulo scritto domani da un modello o da un giocatore riporta il difetto.
- **Un corpo solido per gli altri e non per sé** (`world.free` che sa chi chiede): l'API di Lua non dice chi si muove, e un corridoio con qualcuno fermo sarebbe chiuso.
- **Un reticolo più fitto per tutta la via** (un quarto di casella): sedici volte le caselle, ovunque, per le porte; vale solo dentro le case piccole, dove le caselle sono poche.
- **Vestirsi prima di riempire le tasche**: ciò che non entra sarebbe ciò che uno porta, perso in silenzio come lo era il capo.
