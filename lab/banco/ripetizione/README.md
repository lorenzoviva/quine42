# Il tetto alla ripetizione nel compositore (T676d, ADR-0387)

I sei universi della run 4 (`worktrees/beta-run-4/universes/`, letti, mai scritti), i 169 luoghi entro 6 dal centro composti di nuovo in
memoria dal kernel, dal più vicino (come li fa un viandante che esce dal centro), ognuno salvato prima del successivo; offline, senza chiamate.
**Prima**: il kernel 0.14.8 (l'ultimo commit prima del task, estratto con `git archive`); **poi**: il kernel 0.14.9. Uscite intere in
`prima.txt`/`poi.txt`, i numeri in `prima.json`/`poi.json`.

```bash
R4=../beta-run-4/universes
npx vite-node lab/scripts/strutture-in-miniatura.ts -- $R4/{orichalcum,sidera,aurora,neapolis,astra,thalassa} --componi 6 --json lab/banco/ripetizione/poi.json
# prima: lo stesso script dentro `git archive <commit> src universe lab/scripts/png.ts` estratto in una cartella del worktree
```

## Le voci più ripetute

«Attorno» è il più di volte che la voce compare nei 49 luoghi di un 7 × 7 attorno a un luogo; «fila» la fila più lunga di luoghi uguali su
una riga o una colonna.

| Universo | Voce | Luoghi prima → poi | Attorno prima → poi | Fila prima → poi |
|---|---|---|---|---|
| orichalcum | «una casa di ringhiera a tre piani…» (l'unica `dwelling`) | 24 → 11 | 13 → 5 | 5 → 3 |
| aurora | «una torre del mago con il sotterraneo» | 20 → 16 | 8 → 5 | 3 → 3 |
| aurora | «una fucina del fabbro, con la carbonaia sotto terra» | 7 → 4 | 5 → 3 | 2 → 1 |
| sidera | «una fontana pubblica coperta…» | 11 → 6 | 7 → 2 | 1 → 1 |
| sidera | «una casa-cisterna di mattoni…» | 10 → 9 | 7 → 5 | 3 → 3 |
| sidera | «un posto di guardia di compagnia…» | 6 → 7 | 6 → 5 | 3 → 3 |

Le altre voci salgono un poco (in orichalcum i forni e la bottega da 10 a 18 luoghi) e i lotti lasciati alla casa comune poco: orichalcum
122 → 126, sidera 128 → 132, aurora 122 → 124. Le cose più larghe di una casella messe «dentro»: in orichalcum 3, una fuori da una Grande → 2,
nessuna. neapolis, astra e thalassa non cambiano: oggi i loro luoghi entro 6 non vestono quasi nessuna voce (163, 169 e 168 case comuni su 169:
le voci della libreria non passano la soglia abitabile alla taglia che i loro lotti prendono, ADR-0378; la cura è nelle riscolture di TM6).

## Le stamperie di sidera

Le due stamperie Medie senza ruolo non escono già col kernel 0.14.8 (nei 169 luoghi di sidera nessuna, prima e poi); il tetto le terrebbe
rare comunque: dove nessun ruolo pesato ha una voce per il lotto, i pesi di quei ruoli vanno alla casa comune e una voce senza ruolo
vale 1 contro ~100 (`tests/ripetizione.test.ts`, «le voci senza ruolo e la casa comune»). Il torchio (un mobile Grande «dentro») entra in un
piano composto solo con una struttura Grande o più, e a terra solo nella sua struttura, dove ci sta: anche nei piani del Cartografo di prima.

## Le voci che il generatore chiederà

Il direttore della libreria conta ora una mancanza anche per i ruoli con una voce sola (`LONE_VOICE`); sul mondo intero (`--rigenera
libreria --generi structure`, le sei voci `voci-sole` di `tools/pipeline/config.json`, ognuna con 10 $ alla settimana):

| Universo | Ruoli con una voce sola | Ruoli pesati senza voci |
|---|---|---|
| orichalcum | dwelling, harbour, defense (3) | shop, inn, storage, worship, monument, farm, nature, ruin (8) |
| sidera | dwelling, shop, inn, civic, storage, defense, farm (7) | monument, nature, harbour, ruin, worship (5) |
| aurora | dwelling, shop, worship, farm (4) | storage, harbour, nature, ruin, monument (5) |
| neapolis | dwelling, shop, civic, storage, inn, craft, harbour, farm (8) | worship, nature, monument, ruin, defense (5) |
| astra | dwelling, shop, craft, inn, civic, storage, worship, farm, harbour, defense (10) | nature, ruin, monument (3) |
| thalassa | inn, worship, civic, defense, harbour (5) | storage, nature, monument, ruin (4) |

Sono 37 voci per i ruoli a una voce e 30 per quelli senza; ognuna un concetto del Cartografo e un programma dello Scultore delle strutture
(Grandi o Enormi: i lotti sotto 7 restano alla casa comune e alle Medie). I ruoli senza voci vengono prima, alla stessa distanza.

## Nel browser

Preview della build 0.14.9, offline, da soli; per ogni universo due cloni della copia della run 4 in `universes/` del worktree: `-prima` coi
piani della run (ciò che l'autore ha visto), `-poi` senza `maps/`, che il kernel nuovo ricompone camminando dal centro (il tappeto fermo,
spostato prima a metà strada e poi sul punto). Stessa inquadratura, camera allontanata (`view.godMode`, `zoomTo(95)`).

- `browser/orichalcum-prima.jpg` e `-poi.jpg`, attorno a (-3,-4): prima nel 5 × 5 undici case di ringhiera (la colonna da -3,-2 a -3,-6 tutta
  uguale, cinque di fila), poi sei, coi forni, i lavatoi e la bottega fra loro; nell'inquadratura il forno col camino e la bottega al posto di
  due case uguali.
- `browser/sidera-prima.jpg` e `-poi.jpg`, attorno a (0,-4): prima la vecchia rimessa dei tram in quattro luoghi (tre in colonna a 1,-3..-5),
  poi in due; a destra il posto di guardia, in alto un altro edificio.

Nella console nessun errore del gioco (solo due dell'estensione del browser).
