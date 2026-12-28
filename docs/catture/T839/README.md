# T839 — Per le strade passano le auto, e passa l'autobus

Kernel 0.14.84 (ADR-0461), nel gioco offline sulle copie dei mondi di `T743` (gli originali non sono stati toccati). La neve è di quei giorni, la luce è tenuta a mezzogiorno. Il banco:
[`lab/banco/traffico/`](../../../lab/banco/traffico/README.md).

## Un incrocio di `neapolis`, dieci minuti

| | |
|---|---|
| ![](1-neapolis-incrocio.jpg) | ![](2-neapolis-al-rosso.jpg) |
| `36, 0`: per chi va da est a ovest è verde. Tre in motorino vanno verso ovest, uno verso est; ognuno tiene la sua destra | sull'altro asse sta per cambiare: l'autobus aspetta da una parte, un'utilitaria, una bicicletta e un'altra auto in fila dall'altra |
| ![](3-neapolis-l-autobus-passa.jpg) | ![](4-neapolis-la-palina.jpg) |
| l'autobus nella sua corsia, ciglio compreso, e un'auto che gli viene incontro: ci passano tutti e due. I pali dell'incrocio stanno oltre il ciglio | la palina a `25, -4`: «Autobus verso ovest: la prossima corsa fra un minuto, poi ogni 3 minuti» |

Seicentoventidue secondi del mondo: 52 mezzi per l'incrocio (14 utilitarie, 13 Vespe, 10 moto, 8 motorini, 5 autobus, 2 biciclette), al più dieci insieme nel raggio, nessuno ne tocca un altro; chi ha aspettato di più ha aspettato
26 secondi (qualcuno a piedi per la strada, poi il rosso). Un tick 14 ms in questa scheda a macchina carica, nessun guasto, nessun errore del gioco in console.

## Una corsa

| | |
|---|---|
| ![](5-neapolis-si-sale.jpg) | ![](6-neapolis-in-viaggio.jpg) |
| alla palina `25, -4`: le porte sono aperte, `E`, «Sali» | fuori città la strada maestra curva per i campi; si vede chi guida |
| ![](7-neapolis-la-fermata-dopo.jpg) | |
| alla fermata dopo, `-59, 32`, cento caselle e trenta secondi più in là: «È la fermata: si sale e si scende». Il viandante è seduto al penultimo finestrino; poi `E`, «Scendi» | |

## `orichalcum`: niente semafori

| | |
|---|---|
| ![](8-orichalcum-incrocio.jpg) | ![](9-orichalcum-omnibus.jpg) |
| `0, 0`, l'incrocio del tram: due carrozze si incrociano sulla strada coi binari, ognuna col cocchiere a cassetta | la linea di un mondo a vapore è un omnibus col suo cavallo, alla sua palina |

Otto minuti: 25 per l'incrocio, al più 12 secondi di attesa; altri nove, con l'omnibus: 17, al più cinque e mezzo. Chi passa per primo lo dice solo la tabella delle due vie.

## Che cosa si è trovato qui, e non al banco

- **Un autobus restava in mezzo alla strada** fino alla fermata, dopo il primo palo che scansava: metà degli ingorghi venivano da lì. Ora torna accosto al ciglio in otto caselle.
- **Alla bocca di un incrocio c'era un'auto parcheggiata**: chi aspettava il verde aspettava nella corsia di chi usciva. Sei mezzi fermi per cento secondi.
- **Il capocantiere leggeva in mezzo alla carreggiata**, per minuti: era il suo posto di quell'ora. Altri ci parlavano, ci mangiavano.
- **Una strada fatta di tanti pezzi** (la maestra che curva per i campi) fermava l'autobus alla prima palina.
- In `orichalcum` passava un autobus moderno; in `aurora` la diligenza non c'era, perché al nodo della contrada si incontrano solo vie del campo.
- **Chi aspettava accanto alla palina, con `E`, leggeva la tabella** mentre l'autobus gli apriva le porte davanti. Ora `E` è dell'autobus, e il segno sopra lo dice; la palina torna quando è ripartito.
- Un livello del terreno, un quarto di casella: a schermo un mezzo ci sale al più sette centesimi di casella per fotogramma. Il tram, che sui suoi binari sale o scende fino a un terzo di casella in un colpo solo: meno di tre centesimi.
