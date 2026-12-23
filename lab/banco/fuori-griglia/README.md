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

- **In molti, col ritardo vero fra server e client, la posizione sul pianale fa dei salti** (si resta a bordo). Il primo a otto caselle
  dalla banchina, da 0,65 a 0,11 caselle lungo la carrozza a (−2, 0): chi è salito dopo aver camminato ha, per ultimo passo che il server
  ha letto, quello a piedi; il client lo vede portato a più di otto caselle da lì (`ThinClient.carried`, `CARRIED`) e lo rimette dove lo
  dice il server nel mondo, cioè più avanti della carrozza del suo specchio di quanto il treno ha corso nel frattempo (è ciò che si legge nel
  codice: non è provato con un test). Un altro, più grande, alla fine dell'arco di un nodo, a (−54, 6), dove la carrozza sotto i piedi
  cambia: lì lo specchio fa aspettare ogni carrozza al deviatoio finché il server non dice il ramo. Tutti e due sui pezzi dei confini, mai
  sulla via; nei test, dove server e client vanno allo stesso passo e nessuno cammina prima di salire, non succedono. Non sono delle vie del
  campo e non sono corretti qui: vogliono un task loro.
- Un universo delle ambientazioni coi suoi tipi scritti dalla Genesi, una via su un viadotto o in galleria (il Far West), una strada
  maestra percorsa a piedi da una contrada all'altra in molti, il tocco.
