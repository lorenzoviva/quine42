# T835 — L'arredo di strada e i cartelli che dicono dove si va

Kernel 0.14.77 (le foto prima del merge di `T813`), nel gioco offline sulle copie dei mondi di `T743` (gli originali non sono stati toccati). Gli elenchi delle tre copie li ha scritti l'Artista vero, le cose della strada nuove
le ha scolpite lo Scultore vero, tutto dalla coda dell'abbonamento; i nomi delle vie sono scritti a mano (in un mondo nuovo li chiede la Genesi). Il banco: [`lab/banco/strada/`](../../../lab/banco/strada/README.md).

## Un incrocio di `neapolis`

| | |
|---|---|
| ![](1-neapolis-incrocio-rosso.jpg) | ![](1-neapolis-incrocio-verde.jpg) |
| `36, 18`: sull'asse nord-sud è rosso, su quello est-ovest sta per cambiare. Il palo dei cartelli ha una tavola per strada | poco dopo: verde a nord e a sud, rosso sui fianchi |
| ![](2-neapolis-segnaletica-letta.jpg) | ![](3-neapolis-metropolitana.jpg) |
| la segnaletica letta (`E`, «Leggi»): i nomi delle due vie, poi una riga per posto, la freccia e i passi | la bocca della metropolitana col suo segnale alto, che si vede da lontano; davanti, il segnale dell'incrocio dopo |
| ![](4-neapolis-cartellone.jpg) | ![](5-neapolis-panchina.jpg) |
| il cartellone pubblicitario, tre caselle di cordolo: guarda la carreggiata, quindi dal marciapiede se ne vede il dietro coi pali | seduti su una panchina del marciapiede (il menu: «Siediti», «Sdraiati», «Esamina») |

Nove luoghi attorno alla partenza hanno: semafori, segnaletica verticale, colonnine dei pompieri e del parcheggio, targhe delle vie, lampioni, platani, panchine del mondo; cabina telefonica, cassonetto, cestino
e fontanella hanno ancora il generico del seme (la cabina è la sagoma rossa e verde dietro il semaforo), finché lo Scultore non li fa. Due viandanti (`11-neapolis-in-molti.jpg`, la seconda scheda) vedono lo stesso
segnale nello stesso stato e leggono le stesse parole.

![](11-neapolis-in-molti.jpg)

La scheda sta a 60 fotogrammi al secondo; un tick costa 2,1 ms in media, al più 7,1.

## `orichalcum`: niente semafori

| | |
|---|---|
| ![](6-orichalcum-palo.jpg) | ![](7-orichalcum-targhe.jpg) |
| il palo delle direzioni a `-14,5, 2,3`, sul verde fra due strade; accanto il carretto | l'incrocio del tram alla partenza: due targhe, «Via Ferraia · Via del Mantice» |

Nel suo elenco non c'è un segnale, e agli incroci non ce n'è nessuno. Qui si è visto un difetto, corretto: dove una via curva, la scala di caselle del marciapiede dava una targa a gradino (due uguali, vicine); ora una sola.

## `aurora`: dalla partenza all'ippodromo, solo coi cartelli

`T835.follow('L’Ippodromo')`: chi cammina non sa altro che ciò che ha letto; va dove dice la freccia, per i passi che dice, finché non vede il palo dopo.

| Il palo | Che cosa dice |
|---|---|
| `8,5, 8,5` | ↖ L'Ippodromo, 350 passi |
| `-43,5, -26,5` | ↖ L'Ippodromo, 280 passi |
| `-76,5, -63,5` | ↖ L'Ippodromo, 230 passi |
| `-156,5, -157,5` | ↖ L'Ippodromo, 100 passi |
| `-200,3, -200,3` | ↑ L'Ippodromo, 50 passi |

Arrivati dopo 393 passi e cinque pali; a mezza via si è girato attorno a un palazzo del borgo di Roccaserena.

| | | |
|---|---|---|
| ![](8-aurora-partenza.jpg) | ![](9-aurora-ultimo-palo.jpg) | ![](10-aurora-ippodromo.jpg) |

## I modelli dello Scultore

A `neapolis` il semaforo, la segnaletica e il cartellone; ad `aurora` il palo; a `orichalcum` il palo, la targa e il lampione (di due lati ciascuno). L'Artista dà da 4 a 6 su 10; ogni modello costa da 0,11 a 0,38 $ al listino.

![](modelli-neapolis.png)
![](modelli-aurora.png) ![](modelli-orichalcum.png)

## Per chi rifà i mondi (`T840`)

- **Le cinque cose dell'autore** (semaforo, segnaletica verticale, colonnina dei pompieri, colonnina del parcheggio, cartellone pubblicitario) sono solo di `neapolis` e ci arrivano dalle direttive del master, prima della
  Genesi: in `universes/neapolis/world/campaign.md`, sezione «Scultore e Artista», la riga *«Fra le cose delle strade di questa città ci sono sempre il semaforo agli incroci, la segnaletica verticale, la colonnina dei
  pompieri, la colonnina del parcheggio e il cartellone pubblicitario.»* Con questa riga l'Artista vero le ha messe tutte e cinque alla prima risposta. Se una mancasse: `lab/banco/strada/neapolis-cinque.json`, da unire a `world/props.json`.
- Gli elenchi che l'Artista ha scritto per i tre mondi sono in `lab/banco/strada/elenchi/`: solo per confronto.
- Nessuno dei tre ha scritto il segnale della metropolitana (`metro.sign`): resta il generico del seme.
- I nomi delle vie e delle linee li chiede la Genesi; un mondo già nato li riceve dall'arricchimento o con `npm run genera -- <universo> --generi names`.
