# T774 — L'atmosfera per regione (ADR-0427)

Viste in Chrome il 24/12/2026, kernel 0.14.45, il seme coi modelli locali; un modulo di prova di sistema che chiama `world.ambient_set`. Il passo delle
particelle 1,1-1,5 ms con circa 1 000 in aria, 60 fotogrammi al secondo.

| Foto | Che cosa si vede |
|---|---|
| `1-neve-sul-prato.jpg` | da soli: `ground` bianco sul solo prato (`tiles = "g"`), `precip` neve, `sky` coperto; i sentieri e i ciuffi restano come sono, zero caselle in `plan.edits` |
| `2-confine-in-molti.jpg` | in molti, dal client di un giocatore: la neve sulla terra fra le regioni a sinistra, la pioggia nella «Conca» a destra, dove il prato resta verde |
| `3-tempesta-nella-conca.jpg` | lo stesso giocatore dentro la «Conca»: il cielo di tempesta, la pioggia; oltre il bordo la neve |
| `4-corona.jpg`, `5-studio.jpg` | con una tempesta rossa chiesta per tutto il mondo: nella corona e nello studio non c'è niente |
| `6-pioggia-dal-chiuso.jpg` | dentro una casa, col tetto tagliato: la pioggia attorno, non sui pavimenti (le poche strisce che si vedono le portava il vento da fuori: poi tolte) |
| `7-polvere.jpg` | `precip` polvere, `tint` sabbia, `fog` 0,35 |
