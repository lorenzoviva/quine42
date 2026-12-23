# Le vie del campo nel browser (T744, C22 della catena delle scale)

Data: 2026-12-23 · kernel 0.14.33 · Decisione: [ADR-0413](../../../docs/adr/0413-le-vie-del-campo-i-tracciati-fuori-griglia.md) ·
Dettagli: [`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md#le-vie-del-campo) · Prima di questa:
[`lab/banco/stazioni/`](../stazioni/README.md)

Il «Fatto quando» di T744 chiede, su **due schede in multigiocatore**, un mondo collinare con una strada maestra che segue una valle o la
costa e un treno che percorre un tratto di ferrovia diagonale e curvo fuori città, raccordandosi alla stazione in città.

## L'universo della prova

[`prepara.mjs`](prepara.mjs) fa un universo dal seme, senza chiamate ai modelli: le colline del seme 42 nate con l'idrografia, una città
attorno alla partenza («Borgo della Stazione», una regione dell'atlante col suo distretto), e tre tipi di rete come suoi moduli: la
**ferrovia** e la **strada maestra** fuori griglia (`support: "field"`), le vie di città sulla griglia. La ferrovia dice un servizio (una
motrice e due carrozze ogni 160 secondi, 12 a ogni fermata), coi mezzi dei test.

```sh
node lab/banco/fuori-griglia/prepara.mjs universes/fuori-griglia                          # da soli; la cartella non deve esistere
node lab/banco/fuori-griglia/prepara.mjs universes/fuori-griglia-molti --partita multiplayer
node tools/pipeline/pipeline.mjs turno browser -- node node_modules/vite/bin/vite.js --port 4744 --strictPort
# http://localhost:4744/?skip&offline&universo=fuori-griglia-molti&viandante=me   (il master) e &viandante=ospite (l'altra scheda)
# gli aiuti: lab/banco/fuori-griglia/browser.js in un tag <script> (window.T744: here, walk, board, record, ridden, vehicles, free, carved)
```

Che cosa c'è nel mondo lo dicono due script, che leggono l'universo dal disco e non lo scrivono:

```sh
npx vite-node lab/banco/fuori-griglia/vie.ts -- universes/fuori-griglia --corse --foto lab/banco/fuori-griglia/carta.png
npx vite-node lab/banco/fuori-griglia/corsa.ts -- universes/fuori-griglia --corsa net.rail:0:0:-2 --da 0 --verso 1 [--posto 0.3,0]
```

`vie.ts`: 28 tratte fatte su 48 attorno alla partenza, **23 fuori griglia**; di ognuna i confini che tiene, quanto è lunga la via, i pezzi
d'arco e di sbieco, le opere, un punto ogni dodici caselle dove andare a guardarla; con `--corse` le fermate di ogni corsa. `corsa.ts` fa
salire il viandante sulla carrozza di mezzo di una corsa e dice se arriva alla fermata dopo fermo sul suo pianale, e che cosa ferma il
suo corpo dove non viene portato.

![La carta attorno alla partenza: la città al centro, le ferrovie (scure) e le maestre che lasciano la griglia](carta.png)

## Nel browser

Da soli (`universo=fuori-griglia`):

1. **La ferrovia lascia la città con una curva ampia.** Dall'orlo del distretto, al confine (36, 0), i binari partono dritti e girano a
   sud su un arco di raggio 12; traversine e rotaie seguono i pezzi liberi. Il luogo (2, 0) firma sei pezzi.
   ![La ferrovia lascia la città](browser/01-la-ferrovia-lascia-la-citta-con-una-curva-ampia.jpg)
2. **La strada maestra lungo la costa**: fuori dalla griglia, parallela alla riva, poi di sbieco verso l'interno.
   ![La maestra lungo la costa](browser/02-la-strada-maestra-lungo-la-costa.jpg)

In molti, due schede (`universo=fuori-griglia-molti`), la corsa `net.rail:0:0:-2`: Borgo della Stazione (6, 0) → (−54, 24) → (−132, 36), con
la via del campo fra (−72, 36) e (−126, 36): sei archi coi loro rettilinei di sbieco, e il ponte sul lago.

3. **Tutti e due sulla stessa carrozza, alla stazione.** Ognuno sale dal suo client («Sali» quando i cancelletti sono aperti); la scheda
   dell'ospite vede il master accanto a sé.
   ![I due viandanti sulla carrozza](browser/04-ospite-i-due-viandanti-sulla-carrozza-alla-stazione-del-borgo.jpg)
   ![Il borgo, la stazione e il bivio visti dal master](browser/05-master-il-borgo-la-stazione-e-il-bivio-dall-alto.jpg)
4. **Il treno imbocca la via** sull'argine del lago: la prima carrozza gira sull'arco, le altre sono ancora sul rettilineo che lascia i confini.
   ![L'ospite](browser/08-ospite-il-treno-imbocca-la-via-sull-argine-del-lago.jpg)
   ![Il master](browser/09-master-il-treno-imbocca-la-via-sull-argine-del-lago.jpg)
5. **Sulla diagonale**, tutti e due a bordo, nelle due schede: il treno di sbieco rispetto al reticolo, la via che prosegue su un arco ampio.
   ![Il master, dall'alto](browser/06-master-il-treno-sulla-diagonale-della-via-coi-due-viandanti-a-bordo.jpg)
   ![L'ospite, sulla carrozza](browser/07-ospite-i-due-viandanti-sulla-carrozza-lungo-la-diagonale.jpg)

Che cosa dicono i numeri delle due schede (`T744.record()` dieci volte al secondo per sei minuti e mezzo: tre passaggi sulla via, andata,
ritorno e andata; `T744.ridden()`):

| | ospite | master |
|---|---|---|
| campioni a bordo | 2337 | 2256 |
| pezzi di via percorsi (di cui archi) | 11 (6) | 11 (6) |
| lo scarto più grande sul pianale fra due campioni, **lungo la via** | 0,011 caselle | 0,011 caselle |
| campioni fuori da un pianale dopo essere saliti | 0 | 13 (1,3 s in tutto; i salti letti sono nei due punti detti sotto) |

Lo stesso treno nello stesso punto nelle due schede: la carrozza di mezzo a (−82,78, 37,78) nella prima e a (−84,99, 39,99) nella seconda
0,79 s dopo, cioè 3,1 caselle più avanti alla velocità del treno (4 caselle al secondo). Nessun guasto del kernel; in console solo i
messaggi dell'estensione del browser.

## Che cosa ha trovato la prova

- **Chi stava accanto alla sponda restava a terra alla prima curva della via.** Nel primo giro il master, che stava accanto alla sponda
  della carrozza, è stato lasciato sul binario a (−113, 36), dove la via gira («La carrozza ti spinge da parte»:
  [la schermata](browser/03-prima-della-correzione-il-master-lasciato-sulla-prima-curva-della-via.jpg)). `corsa.ts --posto 0.3,0` lo
  ripete in Node (a 0,3 caselle dal mezzo della carrozza, nello stesso punto): su un rettilineo lungo il reticolo il corpo sta, girato con la carrozza la sua scatola è più larga nel riferimento
  della carrozza e tocca la sponda. Ora chi sta su un pianale non è fermato dal pianale che lo porta (ADR-0413, decisione 9); i test
  `fuori-griglia-corsa` e `fuori-griglia-molti` fanno il viaggio accanto alla sponda.
- **L'ospite è morto di sete a metà del primo viaggio**: in questo universo la sete finisce in una decina di minuti, e un morto non viene
  portato. Non è un difetto: la prova va fatta entro quel tempo (il master, in god mode, non ha bisogni).
- `vie.ts --corse` contava tre tratte per corsa; il kernel le conta dal servizio e dal mezzo (`servedLines`): ora lo script chiede a lui.

## Che cosa non è provato, e che cosa resta

- I due salti sul pianale che questa prova aveva visto in molti (a otto caselle dalla banchina e a (−54, 6)) sono corretti da T767: sotto.
- Un universo delle ambientazioni coi suoi tipi scritti dalla Genesi, una via su un viadotto o in galleria (il Far West), una strada
  maestra percorsa a piedi da una contrada all'altra in molti, il tocco.

## Dopo T767: nessun salto sul pianale

Data: 2026-12-23 · kernel 0.14.34 · Decisione: [ADR-0416](../../../docs/adr/0416-chi-viaggia-in-piedi-resta-al-suo-posto-sul-pianale.md) · Test:
`tests/ritardo-pianale.test.ts`, col ritardo di `tests/ritardo.ts` (rosso sul codice di prima di T767 e su quello di prima di T744)

Le stesse due schede, i due viandanti saliti dal menu e poi fermi in piedi. `T744.jumps()` elenca ogni coppia di campioni in cui il posto sul pianale cambia di
più di 0,03 caselle o la carrozza è un'altra; `T744.freeze([1.7, …])` tiene ferma la pagina per quei secondi, come quando entra un luogo: tutte le carrozze
balzano insieme dov'è il treno, che era la causa del secondo salto.

```sh
node lab/banco/fuori-griglia/prepara.mjs universes/fuori-griglia-molti --partita multiplayer                       # il borgo, (6, 0) → (−132, 36)
node lab/banco/fuori-griglia/prepara.mjs universes/fuori-griglia-molti --partita multiplayer --posto 61.2,-92.2    # la fermata coi deviatoi
```

| Corsa | Blocchi della pagina | Campioni a bordo (ospite, master) | Salti | Scarto più grande |
|---|---|---|---|---|
| borgo → (−132, 36), curve e via del campo | nessuno | 762, 776 | 0 | 0,008 |
| la stessa | 12 per scheda, 1,5-1,9 s, balzi fino a 10,9 caselle | 730, 724 | 0 | 0,009 |
| (60, −90) → (−42, −108) e ritorno, i deviatoi del nodo di (54, −102) | 19 per scheda, 0,6-1,9 s, balzi fino a 11,2 caselle | 1431, 1369 | 0 | 0,008 |

![L'ospite alla fine dell'arco dove saltava](browser/10-dopo-t767-ospite-alla-fine-dell-arco-di-meno-54.jpg)
![L'ospite sulla via del campo](browser/11-dopo-t767-ospite-sulla-via-del-campo.jpg)
![Il master alla fermata coi deviatoi, l'ospite sulla motrice](browser/12-dopo-t767-master-alla-fermata-coi-deviatoi.jpg)
![L'ospite: la prima carrozza già sull'arco](browser/13-dopo-t767-ospite-la-prima-carrozza-sull-arco-del-deviatoio.jpg)

Sulla prima linea **non ci sono deviatoi**: il sospetto di T744 per (−54, 6) non era la causa. Nel ritorno della seconda riga Chrome ha sospeso la scheda
dell'ospite per 55 secondi: al risveglio è rimasto mezzo secondo fuori dal pianale, perché il balzo lo portava fuori dal cerchio. Corretto dopo, e provato
nel test (la pagina che dorme), non rifatto nel browser.
