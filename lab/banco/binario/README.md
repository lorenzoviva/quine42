# I binari nel browser (T737, C15 della catena delle scale)

Data: 2026-12-23 · kernel 0.14.30 · Decisione: [ADR-0410](../../../docs/adr/0410-il-binario-a-curve-ampie-e-il-mezzo-su-rotaia.md) ·
Dettagli: [`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md#i-binari-e-il-veicolo-su-rotaia),
[`docs/architettura/veicoli.md`](../../../docs/architettura/veicoli.md) · Studio:
[`docs/design/reti-su-piu-blocchi.md`](../../../docs/design/reti-su-piu-blocchi.md) § 8; [`docs/design/catena-delle-scale.md`](../../../docs/design/catena-delle-scale.md) § 8.2

Il «Fatto quando» di T737 chiede **due schede in multigiocatore: salire su un tram, percorrere la curva ampia e uno scambio**. Qui ci
sono le schermate, ciò che si è letto dalle due console e il difetto che la prova ha trovato (corretto nello stesso task).

## L'universo della prova

Nessun universo sul disco ha binari su cui corra qualcosa, quindi è fatto dal seme, senza chiamate ai modelli:
[`prepara.mjs`](prepara.mjs) copia `universe/` in una cartella nuova e ne fa un mondo delle colline del seme 42 nato con l'idrografia, con
la **ferrovia di riferimento** come suo solo tipo di rete (`net.rail`: `line` ogni due file di contrade, `railway` con le banchine,
raggio 6), il **tram dei test** (`tests/fixtures/tram-prova.xml`, un modulo con `vehicle: { medium: "rail" }`) e un piccolo sistema suo
(`sys.deposito`) che mette il tram sul binario accanto alla partenza, una volta, se il mondo non ne ha: in molti il mondo gira nel suo
processo e dalla console di un browser non vi si può posare niente. È lo stesso mondo di `tests/tram.test.ts` e
`tests/tram-molti.test.ts`: con questo seme la ferrovia corre lungo il lato nord del luogo di partenza e il nodo a est (l'angolo 18,0) è
un nodo a tre bracci, coi suoi due archi verso sud e tre scambi.

```sh
node lab/banco/binario/prepara.mjs universes/binario --partita multiplayer      # la cartella non deve esistere
node tools/pipeline/pipeline.mjs turno browser -- node node_modules/vite/bin/vite.js --port 4737 --strictPort
# http://localhost:4737/?skip&offline&universo=binario&viandante=me       (il master)
# http://localhost:4737/?skip&offline&universo=binario&viandante=ospite   (un giocatore)
```

## Nel browser, su due schede

Server di sviluppo nel turno del browser, il master (`window.quine` lo specchio) e un ospite (`window.rune.k`). Tre secondi dopo l'avvio
del mondo il tram è sul binario a (−8, 0), la prua a est: il kernel lo ha messo sulla rotaia più vicina (`railAt`: il pezzo
`s1:-18,0:0,0`). Agli specchi sono arrivati coi luoghi i pezzi del binario (14 luoghi coi binari attorno al master) e i tre scambi del
nodo: (12, 0), (24, 0) e (18, 6), tutti come stanno da sé.

1. **Salire.** Il master cammina accanto al tram: il menu dice «Sali». Salito (`aboard` il tram, i piedi a 0,95: il pianale), il menu
   dice «Mettiti ai comandi», «Togli il freno», «Scendi». L'ospite nasce accanto al master, sale dall'altro fianco e prende i comandi
   («Lascia i comandi», «Tira il freno», «Scendi»).
   ![I due viandanti a bordo, dalla scheda dell'ospite](browser/01-ospite-i-due-viandanti-a-bordo-sul-binario.jpg)
2. **La curva ampia e lo scambio.** L'ospite tiene «destra»: il tram va a est lungo il rettilineo. A otto caselle dallo scambio passa a
   «giù»: di traverso al binario il tram continua, e allo scambio (12, 0) la rotta sceglie il ramo che porta a sud: **lo scambio gira**
   (stato 1 nelle due schede) e il tram prende l'arco. Lasciati i tasti si ferma a metà curva: sul pezzo `a1:12,0:18,6` a 5,4 caselle
   dal suo inizio, la prua a 0,67 rad (fra est, 1,57, e sud, 0): girata lungo la tangente, mai di colpo. Il master, passeggero, è a bordo
   nello stesso punto del pianale.
   ![Il tram a metà della curva, dalla scheda dell'ospite che guida](browser/02-ospite-ai-comandi-sulla-curva-dopo-lo-scambio.jpg)
   ![Lo stesso momento dalla scheda del master, passeggero, con la camera alta](browser/03-master-passeggero-vede-il-tram-sulla-curva.jpg)
   Nello specchio del master il tram sta sullo stesso pezzo dell'arco (5,40 contro 5,42: la scheda in secondo piano non disegna, e alla
   prima parola del server torna dov'è).
3. **Lo scambio a mano.** Il master scende («Scendi»), gira attorno al tram e va accanto allo scambio. Il segnale ha la tavola gialla
   verso sud e le rotaie del rettilineo sono aperte sulla prima casella. Il menu della casella dice «Gira lo scambio dritto»: scelto, il
   mondo risponde «Giri lo scambio: ora porta dritto.», la tavola è bianca verso est, le rotaie del rettilineo sono continue e quelle
   dell'arco aperte. L'ospite lo vede uguale (stato 0, e il suo menu dice «Gira lo scambio verso sud»).
   ![Il master accanto allo scambio girato verso la curva](browser/04-master-accanto-allo-scambio-girato-verso-la-curva.jpg)
   ![Girato a mano: dritto](browser/05-master-ha-girato-lo-scambio-a-mano-dritto.jpg)
   ![L'ospite vede lo scambio girato dal master](browser/06-ospite-vede-lo-scambio-girato-dal-master.jpg)
4. **Più di sei luoghi.** L'ospite tiene «giù»: il tram finisce l'arco, passa lo scambio del braccio sud dal suo ramo (passa comunque sia
   girato) e scende lungo il rettilineo fino a (18, 48), tre luoghi più a sud; il binario è salito di un livello e chi è a bordo con lui
   (i piedi a 1,20). Dalla partenza: i luoghi (−1,−1) e (−1,0), (0,−1) e (0,0), l'arco in (0,0), poi (0,0)-(1,0), (0,1)-(1,1), (0,2)-(1,2).
   ![Tre luoghi a sud, sul rettilineo](browser/07-ospite-tre-luoghi-a-sud-sul-rettilineo.jpg)
5. **Il ritorno, e lo scambio preso dall'altra parte.** «Su»: il tram torna indietro (a mezza velocità, la prua resta a sud); allo
   scambio del braccio sud (18, 6), che ha due archi, «sinistra» sceglie quello verso ovest; il tram risale l'arco e torna sul rettilineo
   a ovest del nodo, fermo a (7,9, 0) nelle due schede.
   ![Il nodo dall'alto, il tram tornato a ovest](browser/08-master-il-nodo-dall-alto-il-tram-tornato.jpg)
   (Era notte nel mondo: l'ultima schermata tiene la luce del giorno nel solo disegno della scheda, `quine.daylight = () => 1`.)

Nessun errore del gioco nelle due console (solo un messaggio di un'estensione del browser al caricamento), nessun guasto del kernel.

## Che cosa ha trovato la prova

- **Lo scambio rimesso dritto restava girato nel salvataggio.** Alla fine il file `world/state.json` del server diceva ancora
  `switches: { "1:12,0:0": 1 }`, mentre il mondo e gli specchi lo avevano dritto: il campo non era fra quelli che il kernel conosce di quel
  file (`STATE_FIELDS`), e ciò che il kernel non conosce in un file che salva resta com'era. Riaprendo l'universo lo scambio sarebbe
  tornato verso la curva. Corretto (`switches` fra i campi noti) e affermato da `tests/tram.test.ts` (uno scambio rimesso com'è da sé
  non sta nel salvataggio).
- Il modulo del deposito scritto senza `return M` apriva il guasto `module:sys.deposito:load` e il tram non nasceva: era un errore dello
  script della prova, corretto prima della corsa.

## Che cosa non è provato nel browser

Da soli (lo coprono i test), un tram in galleria (lo prova `tests/tram.test.ts` sul Far West, senza browser) e su un viadotto (non
provato), due tram sullo stesso binario, il tocco. Il tram della prova è scritto a mano: nessun mezzo su rotaia è stato chiesto al Concilio.
