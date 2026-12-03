# La libreria di quattro universi, prima della catena di ADR-0341

Le misure di T659 (3/12/2026) per lo studio [`docs/design/mondo-dalla-libreria.md`](../../../docs/design/mondo-dalla-libreria.md), § 3.
Sono il «prima»: l'ultimo task della catena (il giro del generatore) le rifà e le confronta.

- Le copie: `git clone` dei repository veri, lette e mai scritte, alle teste `1ebd9ec` (`neapolis`), `b5c3327` (`orichalcum`), `b0836aa`
  (`sidera`), `d8c8d46` (`aurora`); kernel 0.13.22.
- Il comando: `npx vite-node lab/scripts/libreria-mondo.ts -- <copia> […] --json lab/banco/libreria-mondo/misure.json`. Nessuna chiamata,
  niente scritto negli universi.
- Che cosa conta: solo i piani che il kernel legge per quel mondo (salvati sotto il suo nome, il suo seme e l'impronta del titolo della
  bibbia) e solo gli individui di un tipo che il mondo ha, non dei modelli locali; gli altri sono contati a parte (gli «estranei»).
- Le promesse: un luogo della bibbia è confrontato coi nomi dei luoghi pianificati, delle regioni e delle cose sulle parole che lo
  distinguono. È una misura di ordine di grandezza: lo studio l'ha riletta a mano.
- I dati per intero, con gli elenchi: [`misure.json`](misure.json).

## La tabella

| | neapolis | orichalcum | sidera | aurora |
|---|---:|---:|---:|---:|
| universo | neapolis | orichalcum | sidera | aurora |
| testa | 1ebd9ec | b5c3327 | b0836aa | d8c8d46 |
| kernel | 0.13.22 | 0.13.22 | 0.13.22 | 0.13.22 |
| titolo | La Città dei Platani | Le Città del Vapore | Neon sulla Pioggia | Il Regno di Valmora |
| libreria · ambienti · tutti | 22 | 18 | 22 | 24 |
| libreria · ambienti · di una regione | 13 | 13 | 13 | 10 |
| libreria · ambienti · abitati | 5 | 4 | 3 | 5 |
| libreria · ambienti · senza epoca del seme | 9 | 9 | 9 | 9 |
| libreria · terreni · tutti | 26 | 26 | 26 | 26 |
| libreria · terreni · con copertura | 5 | 5 | 6 | 6 |
| libreria · atlante · regioni | 13 | 13 | 14 | 12 |
| libreria · atlante · del master | 0 | 0 | 0 | 0 |
| libreria · atlante · con un quartiere | 1 | 0 | 0 | 1 |
| libreria · atlante · isole | 0 | 0 | 0 | 0 |
| libreria · atlante · luoghi in una regione (%) · entro 2 | 28 | 48 | 32 | 44 |
| libreria · atlante · luoghi in una regione (%) · entro 5 | 44.6 | 60.3 | 52.1 | 44.6 |
| libreria · atlante · luoghi in una regione (%) · entro 10 | 41.3 | 44 | 30.2 | 35.1 |
| libreria · atlante · luoghi in una regione (%) · entro 20 | 12.7 | 14.1 | 9.4 | 13.1 |
| libreria · catalogo · personaggi | 9 | 11 | 10 | 10 |
| libreria · catalogo · cose | 11 | 8 | 9 | 7 |
| libreria · catalogo · con regola di comparsa (spawn) | 19 | 18 | 18 | 16 |
| libreria · catalogo · con un contesto | 20 | 19 | 19 | 17 |
| libreria · catalogo · con un modello proprio | 20 | 18 | 19 | 17 |
| libreria · catalogo · veicoli | 1 | 0 | 0 | 0 |
| libreria · catalogo · scale | 0 | 0 | 0 | 0 |
| libreria · catalogo · per origine · genesi | 10 | 10 | 10 | 10 |
| libreria · catalogo · per origine · agente | 2 | 2 | 2 | 1 |
| libreria · catalogo · per origine · cartografo | 7 | 6 | 6 | 5 |
| libreria · catalogo · per origine · esempio | 1 | 1 | 1 | 1 |
| libreria · oggetti · definiti | 147 | 217 | 208 | 193 |
| libreria · oggetti · ricette | 51 | 76 | 96 | 76 |
| libreria · oggetti · con i tag | 147 | 217 | 208 | 193 |
| libreria · strutture · concetti che si vestono di nuovo | 3 | 5 | 9 | 14 |
| libreria · strutture · voci | 3 | 5 | 9 | 14 |
| libreria · strutture · con la cantina | 0 | 3 | 3 | 6 |
| libreria · strutture · tipi che il mondo veste | 6 | 8 | 10 | 17 |
| libreria · strutture · di cui con una scelta degli interni | 3 | 8 | 10 | 3 |
| libreria · strutture · voci di strutture ed edifici | 32 | 28 | 32 | 27 |
| libreria · strutture · complessi | 2 | 2 | 0 | 3 |
| libreria · strutture · con l'interno | 3 | 8 | 10 | 3 |
| libreria · strutture · autori dell'interno · gemini-3.1-flash-lite | 3 | 8 | 10 | 3 |
| libreria · complessi · accesi | sì | sì | no | sì |
| libreria · complessi · ambientazione | neapolis | steampunk | aurora | aurora |
| libreria · complessi · masse | 6 | 4 | 3 | 4 |
| libreria · complessi · tipologie | 12 | 6 | 6 | 6 |
| libreria · complessi · quartieri | 3 | 2 | 2 | 3 |
| libreria · complessi · tipi di prop | 14 | 11 | 8 | 8 |
| libreria · complessi · prop con un modello | 14 | 3 | 0 | 8 |
| libreria · modelli · person | 14 | 13 | 12 | 12 |
| libreria · modelli · animal | 2 | 2 | 2 | 1 |
| libreria · modelli · beast | 1 | 1 | 1 | 2 |
| libreria · modelli · tree | 6 | 7 | 4 | 7 |
| libreria · modelli · bush | 6 | 5 | 3 | 5 |
| libreria · modelli · rock | 4 | 5 | 2 | 4 |
| libreria · modelli · pebble | 3 | 3 | 1 | 1 |
| libreria · modelli · furniture | 26 | 17 | 19 | 18 |
| libreria · modelli · monument | 6 | 2 | 2 | 2 |
| libreria · modelli · object | 27 | 21 | 29 | 33 |
| libreria · modelli · building | 7 | 2 | 2 | 7 |
| libreria · modelli · structure | 27 | 28 | 30 | 23 |
| libreria · modelli · vessel | 2 | 2 | 2 | 2 |
| libreria · modelli · suono | 50 | 48 | 50 | 46 |
| libreria · modelli · cover | 6 | 8 | 4 | 6 |
| libreria · modelli · arm | 8 | 7 | 5 | 6 |
| libreria · mestieri · programmi | 12 | 12 | 12 | 12 |
| libreria · mestieri · scritti dal Narratore | 0 | 0 | 0 | 0 |
| libreria · mestieri · nomi | 167 | 167 | 167 | 167 |
| libreria · mestieri · frasi di circostanza (says) | 11 | 11 | 11 | 11 |
| libreria · mestieri · frasi diverse | 11 | 11 | 11 | 11 |
| libreria · rune · frammenti | 19 | 19 | 19 | 19 |
| libreria · rune · incantesimi | 0 | 0 | 0 | 0 |
| mondo · luoghi · pianificati | 27 | 27 | 25 | 29 |
| mondo · luoghi · piani di un altro mondo, mai letti | 0 | 21 | 50 | 0 |
| mondo · luoghi · anello intero attorno al centro | 2 | 2 | 2 | 2 |
| mondo · luoghi · in una regione | 7 | 12 | 8 | 13 |
| mondo · luoghi · con l'ambiente della regione | 7 | 12 | 8 | 13 |
| mondo · luoghi · dei modelli locali | 0 | 0 | 0 | 0 |
| mondo · luoghi · senza nome («Terra senza nome») | 0 | 0 | 0 | 0 |
| mondo · luoghi · per autore · cartographer | 24 | 24 | 25 | 23 |
| mondo · luoghi · per autore · kernel | 3 | 3 |  | 6 |
| mondo · luoghi · ambienti usati | 7 | 6 | 4 | 3 |
| mondo · piani · cose a luogo (media) | 4.67 | 4.44 | 5.28 | 3.59 |
| mondo · piani · luoghi con un personaggio (%) | 88.9 | 88.9 | 100 | 75.9 |
| mondo · piani · cose per genere · personaggio | 27 | 31 | 29 | 27 |
| mondo · piani · cose per genere · cosa | 99 | 89 | 103 | 76 |
| mondo · piani · coppie ambiente-cosa | 48 | 44 | 31 | 25 |
| mondo · piani · coppie viste una volta sola (%) | 54.2 | 43.2 | 41.9 | 20 |
| mondo · piani · nomi a terra | 79 | 85 | 82 | 87 |
| mondo · piani · nomi a terra diversi | 38 | 60 | 56 | 63 |
| mondo · piani · nomi a terra che sono oggetti definiti (%) | 87.3 | 72.9 | 84.1 | 81.6 |
| mondo · piani · strutture | 26 | 27 | 23 | 11 |
| mondo · piani · concetti diversi | 25 | 27 | 23 | 5 |
| mondo · piani · di un concetto della libreria (%) | 15.4 | 18.5 | 43.5 | 72.7 |
| mondo · piani · col loro modello scolpito (%) | 30.8 | 25.9 | 56.5 | 100 |
| mondo · piani · col seme del luogo (vestite di nuovo) | 0 | 0 | 0 | 3 |
| mondo · piani · complessi | 3 | 2 | 0 | 3 |
| mondo · piani · cose nuove chieste alla Fucina | 7 | 11 | 2 | 5 |
| mondo · piani · rune a luogo (media) | 0.89 | 0.81 | 0.72 | 0.79 |
| mondo · nomi · diversi | 22 | 22 | 19 | 21 |
| mondo · nomi · uguali a quello della regione | 0 | 0 | 0 | 0 |
| mondo · nomi · che cominciano col nome della regione | 7 | 11 | 8 | 13 |
| mondo · nomi · che nominano la regione | 7 | 12 | 8 | 13 |
| mondo · persone · nel registro | 13 | 17 | 41 | 10 |
| mondo · persone · estranei: dei modelli locali | 0 | 3 | 6 | 0 |
| mondo · persone · estranei: di un tipo che il mondo non ha | 0 | 0 | 24 | 0 |
| mondo · persone · individui di questo mondo | 13 | 14 | 11 | 10 |
| mondo · persone · animali | 1 | 2 | 2 | 0 |
| mondo · persone · luoghi che ne hanno | 11 | 13 | 10 | 9 |
| mondo · persone · per tipo (al più) | 3 | 2 | 2 | 2 |
| mondo · persone · tipi con un individuo | 6 | 8 | 6 | 6 |
| mondo · persone · con la scheda dell’Attore | 0 | 0 | 0 | 0 |
| mondo · persone · con ricordi | 0 | 0 | 0 | 0 |
| mondo · persone · ricordi | 0 | 0 | 0 | 0 |
| mondo · persone · nomi di battesimo ripetuti | 0 | 0 | 0 | 0 |
| mondo · persone · mestieri diversi | 7 | 10 | 6 | 7 |
| mondo · persone · mestieri senza programma | 5 | 6 | 3 (strillone dei fogli; tranviera; lattoniere delle grondaie) | 6 |
| mondo · persone · dichiarati | 0 | 0 | 0 | 0 |
| promesse · luoghi della bibbia | 9 | 10 | 10 | 8 |
| promesse · luoghi della bibbia per ciò che il mondo ne ha · un luogo | 2 | 4 | 4 | 4 |
| promesse · luoghi della bibbia per ciò che il mondo ne ha · una regione senza luoghi | 5 | 2 | 5 | 1 |
| promesse · luoghi della bibbia per ciò che il mondo ne ha · niente | 2 | 3 | 1 | 3 |
| promesse · regioni senza un luogo pianificato | 10 | 7 | 10 | 9 |
| promesse · persone della bibbia | 15 | 17 | 16 | 16 |
| promesse · persone della bibbia per ciò che il mondo ne ha · una persona che non c’è | 6 | 6 | 6 | 6 |
| promesse · persone della bibbia per ciò che il mondo ne ha · un tipo senza individui | 3 | 3 | 4 | 4 |
| promesse · persone della bibbia per ciò che il mondo ne ha · un tipo con individui | 6 | 8 | 6 | 6 |
| promesse · trame | 0 | 0 | 8 | 0 |
| promesse · trame di soli estranei | 0 | 0 | 8 | 0 |
| conto · in tutto · chiamate | 529 | 476 | 471 | 517 |
| conto · in tutto · token | 5222543 | 4755771 | 5337565 | 3373557 |
| conto · genesi · chiamate | 13 | 22 | 10 | 12 |
| conto · genesi · token | 129518 | 223669 | 69243 | 119670 |
| conto · genesi · % dei token | 2.5 | 4.7 | 1.3 | 3.5 |
| conto · genesi · usd | 0.93 | 0 | 0 | 0 |
| conto · cose · chiamate | 165 | 182 | 174 | 173 |
| conto · cose · token | 1907037 | 1273061 | 1207083 | 1195451 |
| conto · cose · % dei token | 36.5 | 26.8 | 22.6 | 35.4 |
| conto · cose · usd | 7.105 | 0 | 0 | 0 |
| conto · luoghi · chiamate | 25 | 27 | 26 | 24 |
| conto · luoghi · token | 338885 | 251624 | 228847 | 209593 |
| conto · luoghi · % dei token | 6.5 | 5.3 | 4.3 | 6.2 |
| conto · luoghi · usd | 1.23 | 0 | 0 | 0 |
| conto · persone · chiamate | 14 | 14 | 11 | 10 |
| conto · persone · token | 169073 | 196840 | 155907 | 134965 |
| conto · persone · % dei token | 3.2 | 4.1 | 2.9 | 4 |
| conto · persone · usd | 0.57 | 0 | 0 | 0 |
| conto · conversazioni · chiamate | 3 | 3 | 3 | 3 |
| conto · conversazioni · token | 33140 | 28686 | 27764 | 36646 |
| conto · conversazioni · % dei token | 0.6 | 0.6 | 0.5 | 1.1 |
| conto · conversazioni · usd | 0.177 | 0 | 0 | 0 |
| conto · altro · chiamate | 1 | 1 | 1 | 1 |
| conto · altro · token | 12845 | 15546 | 14919 | 14211 |
| conto · altro · % dei token | 0.2 | 0.3 | 0.3 | 0.4 |
| conto · altro · usd | 0.064 | 0 | 0 | 0 |
| conto · modelli · chiamate | 308 | 227 | 246 | 294 |
| conto · modelli · token | 2632045 | 2766345 | 3633802 | 1663021 |
| conto · modelli · % dei token | 50.4 | 58.2 | 68.1 | 49.3 |
| conto · modelli · usd | 0.4 | 0 | 0 | 0 |
| promesse · luoghi della bibbia per ciò che il mondo ne ha · una cosa o una struttura |  | 1 |  |  |
| mondo · piani · cose per genere · modulo che non c’è più |  |  |  | 1 |

## I luoghi e le persone della bibbia

```text
neapolis: i luoghi della bibbia
  Viale dei Platani: un luogo (24 citazioni)
  Quartiere Borgo Fornaci: un luogo (46 citazioni)
  Mercato delle Pulci di Porta Sale: una regione senza luoghi (7 citazioni)
  Centro Commerciale Il Girasole: una regione senza luoghi (2 citazioni)
  Cantiere della metropolitana linea due: una regione senza luoghi (0 citazioni)
  Il porto vecchio: una regione senza luoghi (4 citazioni)
  Colle San Rocco: una regione senza luoghi (10 citazioni)
  Bar Sport Da Nino: niente (4 citazioni)
  Radio Ciok Ciok Centocinque: niente (2 citazioni)
neapolis: le persone della bibbia che il mondo non ha: Nino Ferraris (una persona che non c’è), Rosaria Lunetti (una persona che non c’è), Dario Pace (una persona che non c’è), Giulia Ferri (una persona che non c’è), Amedeo Salvi (una persona che non c’è), Totò Mancuso (una persona che non c’è), Bruno il maniscalco (un tipo senza individui), Padre Anselmo (un tipo senza individui), Tranviere della linea 9 (un tipo senza individui)

orichalcum: i luoghi della bibbia
  Ferrolva: un luogo (46 citazioni)
  Il Viadotto delle Cento Arcate: niente (4 citazioni)
  La Torre degli Ormeggi: un luogo (3 citazioni)
  Il Vicolo degli Orologiai: niente (10 citazioni)
  La Filanda Corvara: un luogo (8 citazioni)
  Le Miniere di Brunasca: una cosa o una struttura (0 citazioni)
  Porto Salmastro: una regione senza luoghi (5 citazioni)
  La campagna di Pianalba: una regione senza luoghi (6 citazioni)
  La Piazza della Stazione di Ferrolva: un luogo (16 citazioni)
  L'Osteria del Fazzoletto Rosso: niente (6 citazioni)
orichalcum: le persone della bibbia che il mondo non ha: Tobia Granelli (una persona che non c’è), Nina Ruggeri (una persona che non c’è), Augusto Bellini (una persona che non c’è), Mastro Ezio Valsecchi (una persona che non c’è), Pippo Scarsella (una persona che non c’è), Madre Teodora (una persona che non c’è), Pesatore di magazzino (un tipo senza individui), Ormeggiatore della Torre (un tipo senza individui), Carbonaio del Borgo (un tipo senza individui)

sidera: i luoghi della bibbia
  Piazza del Viadotto Grande: un luogo (27 citazioni)
  Mercato delle Lanterne: un luogo (23 citazioni)
  Torre Halvane: una regione senza luoghi (2 citazioni)
  Serre di Ponente: una regione senza luoghi (8 citazioni)
  Stazione Sospesa di Quarto Ponte: una regione senza luoghi (6 citazioni)
  Vicolo dei Riparatori: un luogo (22 citazioni)
  I Tetti del Rione Basso: un luogo (10 citazioni)
  Le Mura del Molo Vecchio: una regione senza luoghi (5 citazioni)
  La Costa Annegata: niente (3 citazioni)
  La Distesa dei Rottami: una regione senza luoghi (0 citazioni)
sidera: le persone della bibbia che il mondo non ha: Nonna Ottavia Brena (una persona che non c’è), Teo Varga (una persona che non c’è), Sira Moll (una persona che non c’è), Dottor Elio Rasca (una persona che non c’è), Capitana Dalia Ferrante (una persona che non c’è), Brunetto Kai (una persona che non c’è), Brodaia del banco al neon (un tipo senza individui), Riparatore di automi del Vicolo (un tipo senza individui), Compositrice della stamperia (un tipo senza individui), Medica dell'Ambulatorio di Vicolo Storto (un tipo senza individui)

aurora: i luoghi della bibbia
  Piazza di Valmora: un luogo (39 citazioni)
  Bosco dei Sussurri: niente (2 citazioni)
  Lago del Re Muto: un luogo (12 citazioni)
  Mulino del Guado: niente (16 citazioni)
  Colline delle Pecore Bianche: niente (3 citazioni)
  Castello di Rocca Bruna: una regione senza luoghi (3 citazioni)
  Borgo di Fontescura: un luogo (22 citazioni)
  Crocevia delle Tre Querce: un luogo (13 citazioni)
aurora: le persone della bibbia che il mondo non ha: Mastro Gualtiero (una persona che non c’è), Nonna Ilde (una persona che non c’è), Berto il Pastore (una persona che non c’è), Sorella Agnese (una persona che non c’è), Fiorenzo detto Lanterna (una persona che non c’è), Rosalba la Rossa (una persona che non c’è), Pescatore del Lago (un tipo senza individui), Asino del mugnaio (un tipo senza individui), Maga della contrada del lago (un tipo senza individui), Pittrice di porte (un tipo senza individui)
```
