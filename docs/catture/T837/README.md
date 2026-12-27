# T837 — Il castello del set medievale

Kernel di `T837` (ADR-0452), il 27/12/2026, da soli e offline, su una copia dell'`aurora` di `T743` (l'originale non è stato toccato): un mondo nato prima, col set già
arricchito dal suo Concilio, che al caricamento riceve il quartiere `castello` coi suoi pezzi. La regione «Roccaserena» (`structures.defense` il ruolo più pesato) ha il castello
sul blocco di 2 × 2 luoghi `-6,-7`; fuori dalle regioni, la contrada attorno a `16,-5` una rocca sul lotto di un luogo.

| Foto | Che cosa si vede |
|---|---|
| `roccaserena-dall-alto.jpg` | il castello intero nel suo mondo: la porta fra due torri, la corte col pozzo, il carro e l'albero, la scala di pietra al camminatoio, il mastio in fondo, la sala, la casa delle guardie, la cappella; attorno le case ai suoi piedi e il fiume |
| `porta-e-torri.jpg` | sotto la porta, l'edificio tagliato sopra la testa: le torri con la scala a chiocciola, i magazzini nelle mura, la cappella con l'altare e le panche, l'armeria |
| `camminatoio.jpg` | sul camminatoio fra due torri: merli dai due lati, le porte delle torri, la corte sotto |
| `torre-della-porta.jpg` | in cima a una torre della porta, a sei caselle da terra |
| `corte-e-mastio.jpg` | nella corte ai piedi del mastio: feritoie, beccatelli, la porta aperta con `E` |
| `sala-grande-col-trono.jpg` | la sala grande al primo piano del mastio, col trono, le tavole e le panche |
| `sul-trono.jpg` | seduti sul trono (T832), la schiena al muro e la sala davanti, sulla build finale |
| `segrete.jpg` | sotto il mastio: le celle con le sbarre e i pancacci |
| `rocca-di-un-lotto.jpg` | la rocca di un luogo solo, in mezzo alla campagna |
| `castello-e-forte.png` | al banco: un castello del blocco (a sinistra) e il forte dell’autore (a destra), alla stessa luce |

## A piedi

Col passo del kernel (`stepWanderer`), lungo vie trovate con la stessa collisione, dalla campagna e senza mai saltare (`lab/banco/castello/browser.js`; le porte di casa aperte):

| verso | caselle | quota |
|---|---|---|
| la porta | 42,4 | 0,81 |
| il fondo della corte | 18,1 | 0,81 |
| il camminatoio dietro il mastio, su per la scala di pietra | 33,4 | 2,88 |
| la cima di una torre della porta | 36,0 | 6,88 |
| la cima della torre più lontana, lungo le mura | 37,6 | 4,88 |
| l'ultimo piano del mastio | 51,3 | 6,88 |
| il terrazzo della vedetta | 12,5 | 8,88 |
| le segrete | 43,5 | −1,13 |
| la sala, la cappella, l'armeria, una camerata | 29,0 · 15,0 · 18,8 · 19,8 | 0,88 |

Lo scarto dalla via è sempre 0. Il castello del blocco arriva a schermo, tessuto e arredato, 125 secondi dopo che ci si avvicina, con la suite di un altro task in corso.

Rifatto sulla build finale (kernel 0.14.72, con le pose di T832 e la grande opera che tiene il suo suolo), sulla copia riportata a com'era nata: gli stessi undici punti, a piedi, scarto 0; ci si
siede sul trono; la contrada a `16,-5` si chiama tutta «Rocca di Pietrafiera» e ha la sua rocca; riaperto il mondo ce n'è ancora una sola, e i luoghi nuovi attorno sono della stessa terra.

Trovato guardando, e corretto: dentro una torre tagliata si vedeva il prato attraverso il muro che sporge e sotto i gradini (ora il muro è un guscio col suo fondo, e il piede della
chiocciola è cavo); undici pozzi e venti fili di panni nella corte (`MassingSpec.props`); la sala grande con la bancarella del mercato (ha una funzione sua); al centro della corte
il puntatore leggeva «qualcosa» (ora il castello dice che cos'è); la sede di una rocca su un lotto con la riva di un fiume, dove poi nessun complesso poteva stare.
