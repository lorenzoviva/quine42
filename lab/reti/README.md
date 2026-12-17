# Le reti del mondo su più blocchi: le misure (T679)

Lo studio è [`docs/design/reti-su-piu-blocchi.md`](../../docs/design/reti-su-piu-blocchi.md); qui stanno le uscite degli script che lo reggono.
Niente codice del gioco, nessun modello chiamato, niente scritto negli universi.

## Gli script

- **`lab/scripts/reti-mondo.ts`**: dove le reti di un universo sul disco si spezzano, si bloccano o non compaiono.
  `npx vite-node lab/scripts/reti-mondo.ts -- universes/<nome>… [--vicoli] [--esempi 6] [--json <file>]`
  - A. le vie in superficie: la via del layout e se è una strada per il nome, i tratti (caselle unite per i lati, oltre i luoghi), che cosa fa
    una via al bordo di due luoghi, i varchi, lo scarto fra i due varchi che si guardano, le traversate, la pendenza, ciò che sta in carreggiata
    e sul marciapiede, le porte dei lotti, che cosa c'è nella fascia di 2 e di 3 caselle lungo i bordi;
  - B. il sottosuolo: le linee del seme sui luoghi dell'universo, i complessi, il pezzo che ricevono, i passanti possibili, quanto è scavato;
  - C. rotaie, stazioni, veicoli: i moduli che sono veicoli, ciò che il nome dice su rotaia, le strutture che sono stazioni;
  - D. (`--vicoli`) ogni complesso rifatto come lo fa il mondo: i vani aperti a terra raggiunti a piedi, solo saltando, mai; i props vestiti, i
    posti vuoti, i modelli al centro di un vano di passaggio;
  - E. (`--vicoli`) ogni complesso nel suo mondo: il cammino con la collisione del kernel (`bodyFree`, `floorAt`) ogni ottavo di casella, col
    corpo del viandante (0,22) e con quello di un abitante (0,35), dalle caselle che la rete dei suoi luoghi raggiunge; il bordo del lotto.
- **`lab/scripts/reti-prova.ts`**: la prova del modello dello studio (§ 6.3) sui rilievi veri.
  `npx vite-node lab/scripts/reti-prova.ts -- universes/<nome>|western|pirates|… [--raggio 8] [--semi 4] [--json <file>] [--foto <cartella>]`
  I nodi delle contrade (all'asciutto), le tratte lungo i confini fra i luoghi (il meno caro di due tracciati), il profilo con la pendenza di
  ogni tipo (sentiero, strada, ferrovia, canale), le opere casella per casella, le tratte rifiutate e perché, le contrade che restano unite.

- **`lab/scripts/reti-grafo.ts`** (T729, ADR-0390): il grafo delle reti del mondo del kernel (`src/kernel/worldnet.ts`) sui rilievi del gioco.
  `npx vite-node lab/scripts/reti-grafo.ts -- colline|far-west|universes/<nome> [--semi 8] [--contrade 2] [--tipi …] [--idro] [--foto <cartella>] [--json <file>]`
  Il suolo letto da `Kernel.netSource`, i sei tipi di riferimento dei test (`tests/reti-mondo-criteri.ts`), le tratte fatte e rifiutate e
  perché, le caselle per opera, le curve, i capolinea, i criteri (tre ordini lo stesso mondo, le sedi che continuano oltre i bordi, un corpo
  da nodo a nodo) e il costo (i luoghi letti, il tempo a freddo e col suolo già letto).

## Come rifare le misure

Gli universi misurati sono **copie** di quelli della run 4 (`.claude/worktrees/beta-run-4/universes/`, kernel 0.13.39), clonate nel worktree:

```bash
for u in neapolis orichalcum sidera aurora thalassa astra; do git clone <run-4>/universes/$u universes/$u; done
npx vite-node lab/scripts/reti-mondo.ts -- universes/neapolis --vicoli --esempi 14 --json lab/reti/misure/neapolis.json
npx vite-node lab/scripts/reti-prova.ts -- universes/aurora --raggio 8 --semi 4
npx vite-node lab/scripts/reti-prova.ts -- western --raggio 8 --semi 3
```

`universes/` è fuori da git. Un universo senza complessi sta in 2 minuti; con `--vicoli` `neapolis` (5 lotti e un blocco) in 8-10.

## Le uscite

In [`misure/`](misure/): `<universo>.txt` (il testo intero) e `<universo>.json` per i sei universi; `prova-collinare.txt` (quattro semi sul
rilievo collinare di `aurora`), `prova-far-west.txt` (tre semi del Far West offline, rilievo vero), `prova-thalassa.txt` (l'arcipelago).
`aurora-macchina-carica.txt` è una corsa di `aurora` fatta mentre girava la suite dei test: nella parte E il blocco in (0, 54) ha 151 vani
aperti invece di 155, perché il seme del complesso ha perso il tempo ed è passato al seguente (§ 3.4 dello studio). Le misure si fanno a
macchina libera.

In [`foto/`](foto/) le carte della prova (`--foto`): `aurora-strada.png`, `aurora-ferrovia.png` (rilievo collinare), `western-strada.png`,
`western-ferrovia.png` (rilievo vero). Tre pixel a casella, il reticolo sono i luoghi, i quadrati bianchi i nodi; le tratte fatte in chiaro, i
ponti in celeste, i terrapieni in arancio, le trincee in marrone, i viadotti in viola, le gallerie in nero, le tratte rifiutate in rosso.

## I numeri in breve

| | `neapolis` | `orichalcum` | `sidera` | `aurora` | `thalassa` | `astra` |
|---|---|---|---|---|---|---|
| tratti della via del layout dentro un luogo solo | 84,5 % | 91,0 % | 93,3 % | 85,4 % | 93,5 % | 92,1 % |
| caselle di via che continuano oltre il bordo | 62,9 % | 69,1 % | 67,2 % | 67,0 % | 72,7 % | 91,2 % |
| varchi con la via da tutte e due le parti | 11,4 % | 12,7 % | 9,4 % | 13,3 % | 1,6 % | 12,0 % |
| luoghi di una dorsale delle fogne dove può essere scavata | 4,3 % | 8,4 % | — | — | — | — |
| complessi uniti sotto terra | 0 | 0 | — | 0 | — | — |
| vani aperti a terra dei complessi raggiunti a piedi | 236 su 239 | 390 su 394 | — | 368 su 368 | — | — |
| modelli al centro di un vano di passaggio | 9 su 18 | 0 su 0 | — | 26 su 26 | — | — |
| props vestiti · posti vuoti | 124 · 46 | 3 · 182 | — | 207 · 48 | — | — |

La prova del modello: nei mondi collinari si costruisce l'87-97 % delle tratte di strada e il 95-100 % di quelle di ferrovia, senza viadotti né
gallerie; nel Far West (rilievo vero) il 57-86 % e il 50-75 %, con gallerie sul 3-16 % della ferrovia.

## Dopo la correzione V1 (T697, ADR-0363)

In [`misure/t697/`](misure/t697/): `prima-<universo>.txt` col kernel di prima (0.13.44: le parti A-E) e `dopo-<universo>.txt` col kernel
0.13.45 (solo le forme, `--senza-mondo`, la parte D) sulle stesse copie della run 4, a macchina libera. La parte D dice ora «al centro del
vano» un modello che non lascia una casella libera da nessun lato (prima: col mezzo a meno di un quarto del vano dal centro, che conta anche
un modello spinto contro un lato), conta i vani aperti chiusi del collaudo (`ComplexProof.openOut`) e dove il sottosuolo regge.

| | prima | dopo |
|---|---|---|
| modelli in un vano di strada o di vicolo · senza una casella libera accanto | 44 · 35 | 43 · **0** |
| complessi col sottosuolo che la massa scava · che lo tengono | 12 · 10 | 12 · **12** |
| il blocco di `neapolis`: sottosuolo | perso («più di 255 colori») | fogne, stazione e linea della metropolitana |
| il lotto di `neapolis` in (4, −1) | perso (`u` indecisa) | cantina; la cucitura detta fra le rinunce (`sewer-seam`) |
| vani aperti a terra che una persona del mondo non raggiunge (il collaudo) | — | 16 (`neapolis` 12, `orichalcum` 4, `aurora` 0) |
| tempi della forma: blocchi · lotti | 12-29 s · 2-4 s | 10-28 s · 2-6 s (il secondo cammino), nessuna forma in ritardo |

I 16 vani chiusi sono dei tasselli e ci sono in ogni seme: in `orichalcum` una scala esterna bassa sopra una strada del bordo (12 voxel
liberi sopra il selciato), in `neapolis` gli archi dei portici più stretti di una persona (0,70 caselle) e tre cortili senza ingresso che la
ricucitura non apre. Farli ripartire dal seme seguente portava i blocchi a 36-40 s, oltre `COMPLEX_TIME`.

## I vani chiusi dai tasselli (T710, ADR-0388)

`lab/scripts/vani-chiusi.ts` rifà ogni complesso di un universo sul disco al suo seme e ad altri (`--semi 3`), dice i vani aperti che il
collaudo trova chiusi a una persona del mondo coi tasselli attorno e le colonne di voxel sopra (`--mappa` i piedi attorno, `--intera` tutto il
complesso): `npx vite-node lab/scripts/vani-chiusi.ts -- universes/<nome>… [--semi 3] [--mappa] [--intera] [--solo <parte del modello>]`.

In [`misure/t710/`](misure/t710/): `prima-<universo>.txt` col kernel 0.14.8 (un seme), `dopo-<universo>.txt` col kernel 0.14.9 (tre semi per
complesso), `dopo-reti-mondo.txt` la parte D di `reti-mondo.ts` dopo, sulle stesse copie della run 4.

| | prima (0.14.8) | dopo (0.14.9) |
|---|---|---|
| vani aperti chiusi a una persona, `neapolis` | 8 (6 complessi) | 0 (18 complessi: 6 a tre semi) |
| vani aperti chiusi a una persona, `orichalcum` | 4 (4 complessi; 12 a tre semi) | 0 (12 complessi) |
| vani aperti chiusi a una persona, `aurora` | 0 | 0 (9 complessi) |
| il blocco di `neapolis` (0, 54) al seme del mondo | 4 chiusi su 107 (due cortili, due bocche) | 0; a piedi 105 su 105, e 2 sopra le rampe di una bocca |

Le cause non erano quelle che T697 aveva scritto (la scala esterna, gli archi): in `neapolis` cinque vani erano cortili e portici chiusi fra le
case e raggiunti solo da porte, fondi di corridoio o dalla porta della tromba larghi 12 voxel, dove il corpo di una persona (11,2 voxel) non
passa sul cammino del kernel (ora 14, come il portone); gli altri tre di `neapolis` e i quattro di `orichalcum` erano il vano sopra le rampe di
una scala delle fogne che sale sulla strada di bordo, aperto dai giunti con la ringhiera attorno: è della scala, ora fuori dal conto.

Nel browser (copie della run 4, da soli, offline; preview col kernel 0.14.8 e poi col 0.14.9; foto in [`foto/t710/`](foto/t710/)): una
ricerca a piedi con la collisione del mondo (`bodyFree`, `floorAt`, passi di 1/16 di casella) dal cortile chiuso del blocco di `neapolis`
(−8, 61). Prima il viandante (0,22) esce; una persona (0,35) esce solo coi centri allineati al voxel, coi centri a mezzo voxel (come il
cammino del collaudo) resta nel cortile (989 punti); dopo esce in tutti e due i modi, e dal portico del lotto del centro (−29, 27) arriva
fuori dal lotto. In `orichalcum` la bocca della strada di bordo del blocco (−14, −32) è la stessa prima e dopo: il viandante scende fino
alle fogne (−1,1), una persona si ferma all'inizio delle rampe (vedi ADR-0388, conseguenze).

## Il grafo nel kernel (T729, ADR-0390)

La tappa C7 della catena delle scale ha portato il modello nel kernel, puro: nessun luogo ha ancora una sede. Il dettaglio è in
[`docs/architettura/reti-del-mondo.md`](../../docs/architettura/reti-del-mondo.md).

```bash
npx vite-node lab/scripts/reti-grafo.ts -- colline --semi 8 --contrade 2 --foto lab/reti/grafo --json lab/reti/misure/grafo-colline.json > lab/reti/misure/grafo-colline.txt
npx vite-node lab/scripts/reti-grafo.ts -- far-west --semi 8 --contrade 2 --foto lab/reti/grafo --json lab/reti/misure/grafo-far-west.json > lab/reti/misure/grafo-far-west.txt
```

In [`grafo/`](grafo/) le **carte** degli otto semi dei due rilievi (`colline-<seme>.png`, `far-west-<seme>.png`; 25 contrade, tre pixel a
casella): il rilievo in verde e arancio, l'acqua in blu, il reticolo dei luoghi, le città di prova col suolo più caldo, i quadrati bianchi i
nodi delle contrade. Le sedi sono disegnate per fascia (la carreggiata grigio scuro, il marciapiede chiaro, il binario bruno, la banchina
sabbia, il ciglio verde) e tinte per opera (il terrapieno arancio, la trincea marrone, il ponte celeste, il viadotto viola, la galleria una
casella su due in nero); le fogne un punto viola al centro della casella, i tubi un punto giallo; in rosso sottile le tratte rifiutate. Da
guardare: **`grafo/colline-1337.png`** (le vie di tre città, la maestra fra i nodi, la ferrovia con le sue curve) e
**`grafo/far-west-1337.png`** (le terrazze, le gallerie, le vie spezzate dai dirupi).

In [`misure/`](misure/) `grafo-colline.txt` e `grafo-far-west.txt` (il testo intero, seme per seme e gli otto insieme) coi loro `.json`.

| otto semi, 25 contrade a seme | colline | Far West (rilievo vero) |
|---|---|---|
| tre ordini lo stesso mondo · caselle di bordo che non continuano · tratte che un corpo non percorre | sì · 0 · 0 | sì · 0 · 0 |
| maestra: tratte fatte fra le contrade col nodo · da sola (`--tipi net.road`, `misure/grafo-strada-sola.txt`) | 261 su 287 (91 %) · 262 (91 %) | 156 su 289 (54 %) · 164 (57 %) |
| ferrovia: tratte fatte · curve (raggio 6) · gomiti | 100 su 141 (71 %) · 232 · 0 | 40 su 142 (28 %) · 95 · 0 |
| viadotti e gallerie sulle caselle della maestra · della ferrovia | 0 · 0 | 9 % · 20 % |
| luoghi letti · a freddo · col suolo già letto | 2 260-2 620 · 21-24 s · 0,4-0,5 s | 2 320-2 500 · 42-47 s · 0,4-0,5 s |

Le misure del costo sono fatte a macchina condivisa (gli altri agenti della pipeline giravano): due corse del Far West hanno 1,9 e 2,6 s col
suolo già letto.
