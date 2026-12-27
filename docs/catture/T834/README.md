# T834 — Gli arredi all'aperto di ogni universo

Kernel 0.14.70 (ADR-0450), nel browser su copie di `neapolis` e `orichalcum` di `T743` (gli originali non sono stati toccati), da soli e offline. Il 27/12/2026 le due copie hanno chiesto
il loro elenco ai modelli veri (`npm run genera -- <copia> --rigenera libreria --generi props --giro arredi --via coda`, l'abbonamento, una chiamata l'una) e hanno scolpito
undici modelli (sei `neapolis`, cinque `orichalcum`); gli altri sono quelli che avevano già. Le ore del giorno sono tenute ferme dalla console (`lab/banco/arredi/browser.js`).

| Foto | Che cosa si vede |
|---|---|
| `neapolis-cortile-giorno.jpg` | il giardino di una villa del centro: la panchina da tre posti in due vani, i cestini, la cabina telefonica coi vetri, il cassonetto, il platano; nessun pozzo |
| `neapolis-panchina-menu.jpg` | la panchina sotto il puntatore, con le sue parole, e il suo menu (offline solo «Esamina»: «Altro…» vuole il Concilio) |
| `neapolis-lampione-giorno.jpg`, `neapolis-lampione-notte.jpg` | lo stesso lampione di un cortile: di notte rischiara il muro e il suolo |
| `orichalcum-cortile-giorno.jpg`, `orichalcum-cortile-notte.jpg` | il lampione a gas con la fiamma dietro il vetro, le panchine di ghisa, il carretto, la pompa |

La fontanella di `neapolis`, più volte nel giardino, è il modello di prima (una fontana tonda) riportato alla misura di quella nuova: ora è fra ciò che si chiede di nuovo allo Scultore.

## L'elenco che `neapolis` si è scritta

| chiave | nome | posti | misura | peso | | ciò che si legge |
|---|---|---|---|---|---|---|
| `tree` | platano del viale | yard, garden, street | 1.5 × 1.5 × 3 | 5 |  | Un grande platano con la corteccia a chiazze che fa ombra ai tavolini e al marciapiede. |
| `bush` | cespuglio dei giardini | yard, garden | 1 × 1 × 1 | 4 |  | Un cespuglio tondo e potato, dove i gatti di quartiere si nascondono a dormire. |
| `flowers` | aiuola fiorita | garden, street | 1.5 × 1 × 0.5 | 3 |  | Un'aiuola bordata di pietra con le petunie che il comune pianta a primavera. |
| `bench` | panchina | yard, garden, street | 3 × 1 × 1 | 4 |  | Una panchina di legno e ghisa dove i pensionati leggono il giornale e danno da mangiare ai piccioni. |
| `lamp` | lampione | yard, street | 1 × 1 × 3 | 4 | luce | Un lampione di ghisa che resta acceso nelle sere di nebbia. |
| `bin` | cestino dei rifiuti | yard, garden, street | 0.5 × 0.5 × 1 | 4 |  | Un cestino di lamiera appeso al palo, sempre pieno di cartacce dopo il mercato. |
| `dumpster` | cassonetto | yard, street | 1.5 × 1 × 1.5 | 4 |  | Il cassonetto verde dell'immondizia col coperchio che non si chiude mai del tutto. |
| `phone-box` | cabina telefonica | street | 1 × 1 × 2.5 | 3 |  | La cabina a gettoni e schede, con la coda la sera di chi chiama la morosa. |
| `mailbox` | cassetta delle lettere | street | 0.5 × 0.5 × 1.5 | 2 |  | La cassetta della posta sul suo palo, dove si imbucano cartoline e bollette pagate. |
| `newsstand-rack` | espositore dei giornali | street | 1.5 × 0.5 × 1.5 | 2 |  | Il trespolo dei quotidiani e dei fumetti davanti all'edicola, con le mollette e le copertine al vento. |
| `bollard` | paletti del marciapiede | street | 2 × 0.5 × 1 | 3 |  | Una fila di paletti di ghisa che tiene le Fiat lontane dai portici. |
| `barrier` | transenna del cantiere | street | 1.5 × 0.5 × 1 | 3 |  | Una transenna a strisce davanti a uno scavo, con la rete arancione legata col fil di ferro. |
| `bike-rack` | rastrelliera delle biciclette | yard, street | 2 × 1 × 1 | 2 |  | Una rastrelliera di ferro dove si lega la bici con la catena e il lucchetto. |
| `fountain` | fontanella | yard, garden, street | 0.5 × 0.5 × 1.5 | 3 |  | La fontanella di ghisa da cui i ragazzi bevono tappando il beccuccio col dito. |
| `carpet-beater-rail` | sbattitappeto del cortile | yard | 2 × 0.5 × 1.5 | 2 |  | La sbarra di ferro del cortile dove le signore battono i tappeti e i bambini fanno le capriole. |
| `laundry` | filo dei panni stesi | roof, yard | 1.5 × 0.5 × 1.5 | 4 |  | I panni stesi tra due pali, lenzuola e magliette che sventolano tra i casermoni. |
| `planter` | vasi di piante | roof, yard, street | 1 × 1 × 1 | 3 |  | Vasi di gerani e basilico messi in fila da chi non ha un balcone. |
| `antenna` | antenna sul tetto | roof | 1 × 1 × 1.5 | 5 | solo edifici alti | L'antenna della televisione, storta dopo l'ultimo temporale. |
| `tank` | cisterna sul tetto | roof | 1 × 1 × 1.5 | 3 | solo edifici alti | La vecchia cisterna dell'acqua del palazzo, sbiadita dal sole. |
| `chimney-pot` | comignolo | roof | 0.5 × 0.5 × 1 | 3 |  | Il comignolo coi coppi sul tetto del palazzo del centro, dove si posano i piccioni. |

## L'elenco che `orichalcum` si è scritto

| chiave | nome | posti | misura | peso | | ciò che si legge |
|---|---|---|---|---|---|---|
| `tree` | albero dei cortili | yard, garden | 1.5 × 1.5 × 2.5 | 4 |  | Un albero dalla chioma tonda e un po' grigia di fuliggine, che fa ombra ai cortili di mattoni. |
| `bush` | cespuglio dei giardini | garden | 1 × 1 × 1 | 4 |  | Un cespuglio basso e tondo ai margini degli orti. |
| `flowers` | aiuola fiorita | garden | 1.5 × 1 × 0.5 | 3 |  | Un'aiuola bordata di mattoni con pochi fiori che resistono al fumo. |
| `lamp` | lampione | yard, street | 1 × 1 × 3 | 5 | luce | Un lampione a gas di ghisa che il lampionaio accende al tramonto. |
| `bench` | panchina di ghisa | yard, garden, street | 2 × 1 × 1 | 4 |  | Una panchina di assi con i fianchi di ghisa, dove ci si siede a fine turno. |
| `pump` | pompa a mano | yard, street | 1 × 1 × 1.5 | 3 |  | Una pompa di ghisa con la leva lunga, da cui si attinge l'acqua per il bucato. |
| `barrels` | botti | yard, street | 1 × 1 × 1 | 4 |  | Botti di legno cerchiate di ferro, piene di vino per l'osteria o di olio per le macchine. |
| `crates` | casse di merci | yard, street | 1.5 × 1 × 1 | 4 |  | Casse di assi inchiodate, appena scaricate dal carro. |
| `coal-bin` | cassone del carbone | yard | 1.5 × 1 × 1 | 4 |  | Un cassone di legno pieno di carbone per la stufa, sempre col coperchio annerito. |
| `cart` | carretto | yard, street | 1.5 × 1 × 1 | 3 |  | Un carretto a mano a due ruote, lasciato contro il muro. |
| `laundry` | filo dei panni stesi | roof, yard | 1.5 × 0.5 × 1.5 | 4 |  | Lenzuola e camicie stese tra due pali, che prendono un po' di fuliggine. |
| `tank` | cisterna sul tetto | roof | 1.5 × 1 × 1.5 | 3 |  | Una cisterna di ferro rivettato che raccoglie l'acqua piovana. |
| `chimney-pot` | comignolo fumante | roof | 1 × 1 × 1.5 | 5 |  | Un grosso comignolo di mattoni da cui sale sempre un filo di fumo. |
| `dovecote` | piccionaia | roof | 1 × 1 × 1.5 | 2 |  | Una casetta di assi per i piccioni viaggiatori, che portano messaggi tra i quartieri. |
| `weathervane` | banderuola | roof | 1 × 1 × 1.5 | 2 |  | Una banderuola di ferro a forma di dirigibile che gira col vento. |
| `valve` | sfiato del vapore | roof, yard | 1 × 1 × 1 | 3 |  | Un tubo con la valvola a volantino da cui il vapore delle caldaie sfiata con un sibilo. |
| `well` | pozzo | yard, garden | 1.5 × 1 × 2 | 2 |  | Un pozzo di pietra con l'argano di ferro e il secchio appeso. |
| `fountain` | fontanella | street | 1 × 1 × 1.5 | 3 |  | Una fontanella di ghisa dove si beve tornando dalla fabbrica. |
| `mailbox` | cassetta delle poste | street | 0.5 × 0.5 × 1.5 | 2 |  | Una colonnina di ghisa rossa dove si imbucano le lettere per i dirigibili postali. |
| `vegetable-patch` | orto a cassoni | yard, garden | 1.5 × 1 × 1 | 3 |  | Cassoni di legno pieni di cavoli e fagioli, coltivati dietro le case operaie. |
