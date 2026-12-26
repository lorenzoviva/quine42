# T780 — il sotterraneo e la tana come programmi del seme

Lavoro del 26/12/2026 ([ADR-0446](../../adr/0446-il-sotterraneo-e-la-tana-sono-programmi-del-seme.md)). Nessuna chiamata pagata: un mondo offline salvato col kernel 0.14.62 prima di cominciare, un mondo
offline nuovo, e una copia dell'`orichalcum` nato coi modelli veri in T743. Gli aiuti per la console: [`lab/banco/sotterranei/`](../../../lab/banco/sotterranei/README.md).

## I luoghi già scritti non si sono mossi

`lab/scripts/timbri-registra.ts --ogni`, registrato sul codice di prima e confrontato alla fine: caselle, griglia dopo il programma, lotti, varchi, moli e passi di ogni luogo salvato.

| Universi | Luoghi | Con un timbro | Sotterranei e tane | Differenze |
|---|---:|---:|---:|---:|
| le sei copie della run 4 | 705 | 277 | 18 | 0 |
| i tre mondi di T743 | 243 | 116 | 11 | 0 |
| il mondo offline di prima | 85 | 18 | 18 | 0 |

Nel browser, con la build nuova sopra il mondo di prima: le caselle dei 18 luoghi hanno la stessa impronta, e le foto sono le stesse.

| ![](1-gia-scritto-il-sotterraneo.jpg) il sotterraneo di 0,-6, scritto dal kernel 0.14.62 e riaperto oggi | ![](2-gia-scritta-la-tana.jpg) la tana di -11,-11, idem |
|---|---|

## I nuovi

| | |
|---|---|
| ![](3-un-sotterraneo-nuovo.jpg) un sotterraneo nuovo (0,-5): tre sale e una cella, la porta a sud | ![](4-davanti-all-ingresso.jpg) il viandante davanti all'ingresso |
| ![](5-nella-prima-sala.jpg) entrato coi tasti: la prima sala, le porte sugli altri lati | ![](6-la-sala-coi-pilastri.jpg) un'altra pianta (-1,-5): la sala coi quattro pilastri |
| ![](7-quattro-sotterranei-sulla-loro-terra.jpg) quattro luoghi vicini: ognuno segue la sua terra, fino alla riva | ![](8-una-tana-nuova.jpg) una tana nuova (-11,-11) con la pozza di lava, una colonna, la bocca a sud |
| ![](9-nella-tana.jpg) dentro la tana | |

**A piedi**, coi tasti veri: sei sotterranei del mondo nuovo, tutte le sale raggiunte (4 di 4, 4 di 4, 4 di 4, 2 di 2, 1 di 1, 1 di 1); la tana in cinque punti, attorno alla pozza e nella rientranza.
Nessun guasto.

## In un mondo scritto dai modelli veri

L'ambiente «Miniere della Valle Bruna» di `orichalcum` posa un `dungeon` con la roccia al posto dei muri. Il luogo dice «gallerie e sale scavate nelle colline nere».

| ![](10-orichalcum-le-miniere-di-prima.jpg) i nove luoghi scritti in T743: una miniera sola, in alto; negli altri otto la scatola non entrava, e c'è la neve. Restano com'erano (nove impronte uguali) | ![](11-orichalcum-le-miniere-di-oggi.jpg) la stessa regione più a nord, composta oggi: una miniera per luogo, attorno alla ferrovia e al fiume |
|---|---|
| ![](12-orichalcum-dentro-una-miniera.jpg) dentro il «Cumulo della Scoria Grande» (1,-12): le porte sono varchi, 47 caselle di sale tutte raggiunte | |

Quante volte un ambiente disegna qualcosa sui luoghi di terra entro cinque dalla partenza (`lab/scripts/timbri-a-programma.ts --universo`; prima, la procedura sugli stessi luoghi):

| Mondo | Ambiente | Luoghi | Prima | Ora |
|---|---|---:|---:|---:|
| `orichalcum` di T743 | miniere | 118 | 89 | 117 |
| `aurora` di T743 | miniere | 118 | 90 | 117 |
| `aurora` della run 4 | sotterraneo | 106 | 97 | 97 |
| `aurora` della run 4 | tana del drago | 106 | 97 | 97 |
| `orichalcum` della run 4 | sotterraneo | 106 | 100 | 100 |

Dove i conti restano uguali il mondo è nato prima dell'idrografia: il fiume è un'acqua del disegno, e un timbro può coprirla. I luoghi che mancano sono laghi. Porte che nessuno raggiunge: 0. Sale divise da un
dirupo: 0. Coi loro piani veri, vie e ferrovie comprese, le nove miniere di `orichalcum` composte oggi sarebbero otto (la nona è un lago con una strada), le due di `aurora` due.

## Su mille semi

Sette terre di prova; ogni disegno ha un ingresso e ogni sua casella si raggiunge (è la prova del kernel, rifatta nei test per un'altra via).

| Terra | Sotterraneo: scatola (metà dei semi) | caselle di sale (minimo, metà, massimo) | Tana: caselle di sale |
|---|---|---|---|
| aperta | 12 × 13, mai sotto 10 × 10 | 29, 44, 57 | 33, 37, 45 |
| il letto di un fiume in mezzo | 5 × 5 | 9, 9, 13 | 18, 29, 38 |
| un ruscello in mezzo | 5 × 6 | 9, 10, 28 | 30, 34, 44 |
| una via su un lato | 8 × 13 | 21, 31, 36 | 31, 37, 44 |
| due vie | 8 × 9 | 17, 21, 22 | 30, 36, 42 |
| quattro vie | 5 × 5 | 9 | 14 |
| la riva | 10 × 11 | 18, 30, 47 | 31, 37, 46 |

Un disegno prende da 5 a 30 millisecondi, una volta a luogo.

## Che cosa hanno trovato le misure

- **La prima versione della tana non si disegnava dove un ruscello divide la terra**: nell'altro pezzo di roccia scavava una seconda cava, senza ingresso, e il kernel scartava il disegno a ogni seme. I mille semi
  sulle terre di prova non lo vedevano; l'ha detto il confronto coi luoghi di `aurora`, dove la procedura disegnava e il programma no. Il ruscello ora è fra le terre di prova.
- **Sulle terre strette restava spesso una cella di 2 × 2**: ora una sala di 3 × 3 usa l'orlo della roccia come muro, e la cella è l'ultimo ripiego.
- **Il tetto dei passi era largo**: i due programmi ne fanno da 20 a 85; il programma più pesante che ho scritto prendeva 3,9 secondi a luogo con 2 000 passi, 1,2 con i 500 di oggi (V-079).
