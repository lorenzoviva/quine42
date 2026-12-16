# Il giro della libreria sugli universi di prima (T669, ADR-0354)

Il 5/12/2026, sui sei universi della coda (`neapolis`, `orichalcum`, `sidera`, `aurora`, `astra`, `thalassa`, in
`.claude/worktrees/step8.2A-lab3d/universes/`), dalla coda dell'abbonamento (Opus 5.5, sforzo low), col tetto per universo delle generazioni:

1. il tag `prima-del-giro-della-libreria` sulla testa di ognuno;
2. `npx vite-node lab/scripts/pulisci-offline.ts -- <universo> --estranei --scrivi` dove c'erano estranei (`orichalcum`: 21 piani di un altro
   mondo e 3 individui dei modelli locali; `sidera`: 50 piani, 6 individui dei modelli locali, 24 di un tipo che il mondo non ha, 8 trame di
   soli estranei);
3. `npm run genera -- <universo> --rigenera libreria --via coda`, due universi alla volta;
4. `node lab/scripts/giro-was.mjs <universo> --scrivi`: il concetto di prima (`was`) sulle strutture rinominate, perché i piani di prima le
   ritrovino (un difetto trovato dalle misure e corretto durante il giro).

Le misure: `npx vite-node lab/scripts/libreria-mondo.ts` prima ([`giro-prima.json`](giro-prima.json)) e dopo ([`giro-dopo.json`](giro-dopo.json)),
confrontate con `node lab/scripts/libreria-confronto.mjs giro-prima.json giro-dopo.json`: qui sotto solo le righe che cambiano, «prima → dopo».

## Il conto

| | neapolis | orichalcum | sidera | aurora | astra | thalassa |
|---|---:|---:|---:|---:|---:|---:|
| passi del giro | 66 | 67 | 63 | 56 | 61 | 66 |
| chiamate del 5/12 (`world/usage.json`) | 140 | 141 | 106 | 100 | 163 | 134 |
| token del 5/12 | 1,92 M | 2,04 M | 1,13 M | 1,09 M | 2,27 M | 1,58 M |
| commit nell'universo dal tag | 73 | 82 | 71 | 64 | 74 | 79 |

Più della previsione (80-120 chiamate e 1-1,5 milioni di token): pesano le strutture dei ruoli che le distribuzioni nuove chiedono, scolpite
e giudicate (circa 10 minuti e 5-8 chiamate ciascuna, 6-9 a universo).

## Le misure

| | neapolis | orichalcum | sidera | aurora | astra | thalassa |
|---|---:|---:|---:|---:|---:|---:|
| testa | 1ebd9ec → 9949704 | b5c3327 → d91e154 | b0836aa → fa23fbe | d8c8d46 → 0161fae | a48f668 → f52f166 | 89fe6e8 → ed6bea1 |
| kernel | 0.13.22 → 0.13.38 | 0.13.22 → 0.13.38 | 0.13.22 → 0.13.38 | 0.13.22 → 0.13.38 | 0.13.23 → 0.13.38 | 0.13.24 → 0.13.38 |
| libreria · ambienti · tutti | 22 | 18 | 22 | 24 | 13 → 22 | 22 |
| libreria · ambienti · di una regione | 13 | 13 | 13 | 10 → 13 | 6 | 13 |
| libreria · ambienti · abitati | 5 | 4 | 3 | 5 | 2 → 3 | 5 |
| libreria · ambienti · senza epoca del seme | 9 | 9 | 9 | 9 | 0 → 9 | 9 |
| libreria · terreni · tutti | 26 | 26 | 26 | 26 | 20 → 26 | 26 |
| libreria · terreni · con copertura | 5 | 5 | 6 | 6 | 5 → 6 | 7 |
| libreria · atlante · regioni | 13 | 13 → 17 | 14 → 15 | 12 → 15 | 12 | 14 |
| libreria · atlante · con un quartiere | 1 → 2 | 0 | 0 | 1 | 0 | 0 |
| libreria · atlante · luoghi in una regione (%) · entro 5 | 44.6 | 60.3 → 61.2 | 52.1 | 44.6 → 54.5 | 36.4 | 53.7 |
| libreria · atlante · luoghi in una regione (%) · entro 10 | 41.3 | 44 → 44.9 | 30.2 → 32.2 | 35.1 → 39.2 | 28.1 | 38.8 |
| libreria · atlante · luoghi in una regione (%) · entro 20 | 12.7 | 14.1 → 15.8 | 9.4 → 9.9 | 13.1 → 14.2 | 10.7 | 12.7 |
| libreria · catalogo · cose | 11 → 12 | 8 | 9 → 10 | 7 → 8 | 9 → 10 | 8 → 9 |
| libreria · catalogo · con regola di comparsa (spawn) | 19 → 20 | 18 | 18 → 19 | 16 → 17 | 18 → 19 | 18 → 19 |
| libreria · catalogo · con un contesto | 20 → 21 | 19 | 19 → 20 | 17 → 18 | 19 → 20 | 18 → 19 |
| libreria · catalogo · per origine · cartografo | 7 → 8 | 6 | 6 → 7 | 5 → 6 | 6 → 7 | 6 → 7 |
| libreria · strutture · concetti che si vestono di nuovo | 3 → 10 | 5 → 11 | 9 → 13 | 14 → 17 | 0 → 12 | 11 → 18 |
| libreria · strutture · voci | 3 → 10 | 5 → 11 | 9 → 13 | 14 → 17 | 0 → 12 | 11 → 18 |
| libreria · strutture · con la cantina | 0 → 1 | 3 → 4 | 3 | 6 → 7 | 0 → 1 | 0 → 1 |
| libreria · strutture · tipi che il mondo veste | 6 → 13 | 8 → 14 | 10 → 14 | 17 → 20 | 1 → 13 | 12 → 19 |
| libreria · strutture · voci di strutture ed edifici | 32 → 39 | 28 → 34 | 32 → 36 | 27 → 31 | 24 → 36 | 38 → 45 |
| libreria · complessi · quartieri | 3 → 4 | 2 | 2 | 3 | 2 | 2 |
| libreria · modelli · structure | 27 → 34 | 28 → 34 | 30 → 34 | 23 → 27 | 20 → 32 | 25 → 32 |
| mondo · luoghi · piani di un altro mondo, mai letti | 0 | 21 → 0 | 50 → 0 | 0 | 0 | 0 |
| mondo · persone · nel registro | 13 | 17 → 14 | 41 → 11 | 10 | 8 | 10 |
| mondo · persone · estranei: dei modelli locali | 0 | 3 → 0 | 6 → 0 | 0 | 0 | 0 |
| mondo · persone · estranei: di un tipo che il mondo non ha | 0 | 0 | 24 → 0 | 0 | 0 | 0 |
| promesse · luoghi della bibbia per ciò che il mondo ne ha · una regione senza luoghi | 5 | 2 → 6 | 5 → 6 | 1 → 4 | 3 | 5 |
| promesse · luoghi della bibbia per ciò che il mondo ne ha · niente | 2 | 3 → 0 | 1 → 0 | 3 → 0 | 3 |  |
| promesse · regioni senza un luogo pianificato | 10 | 7 → 11 | 10 → 11 | 9 → 12 | 8 | 10 |
| promesse · trame | 0 | 0 | 8 → 0 | 0 | 0 | 0 |
| promesse · trame di soli estranei | 0 | 0 | 8 → 0 | 0 | 0 | 0 |
| catena · regioni con la loro distribuzione | 0 → 12 | 0 → 16 | 0 → 14 | 0 → 14 | 0 → 12 | 0 → 14 |
| catena · distribuzioni | 0 → 12 | 0 → 15 | 0 → 14 | 0 → 13 | 0 → 10 | 0 → 14 |
| catena · terre comuni coi pesi | no → sì | no → sì | no → sì | no → sì | no → sì | no → sì |
| catena · nomi di riserva | 0 → 197 | 0 → 254 | 0 → 208 | 0 → 218 | 0 → 179 | 0 → 215 |
| catena · nomi di riserva liberi | 0 → 197 | 0 → 254 | 0 → 208 | 0 → 218 | 0 → 179 | 0 → 215 |
| catena · nomi di riserva per genere · place | 0 → 105 | 0 → 141 | 0 → 101 | 0 → 118 | 0 → 97 | 0 → 115 |
| catena · nomi di riserva per genere · water | 0 → 14 | 0 → 17 | 0 → 17 | 0 → 16 | 0 → 10 | 0 → 16 |
| catena · nomi di riserva per genere · complex | 0 → 26 | 0 → 32 | 0 → 30 | 0 → 28 | 0 → 24 | 0 → 28 |
| catena · nomi di riserva per genere · shop | 0 → 52 | 0 → 64 | 0 → 60 | 0 → 56 | 0 → 48 | 0 → 56 |
| catena · nuclei di riserva | 0 → 12 | 0 → 10 | 0 → 10 | 0 → 5 | 0 → 6 | 0 → 13 |
| catena · persone di riserva | 0 → 32 | 0 → 26 | 0 → 26 | 0 → 15 | 0 → 18 | 0 → 36 |
| catena · individui con il repertorio | 0 → 13 | 0 → 14 | 0 → 11 | 0 → 10 | 0 → 8 | 0 → 10 |
| catena · tipi di personaggio senza individuo né riserva | 3 → 0 | 3 → 0 | 4 → 0 | 4 → 0 | 4 → 0 | 3 → 0 |
| catena · strutture con il ruolo | 0 → 10 | 0 → 11 | 0 → 13 | 0 → 17 | 0 → 12 | 0 → 18 |
| catena · strutture uniche | 0 | 0 | 0 | 0 → 1 | 0 | 0 |
| catena · strutture per ruolo · dwelling | 0 → 1 | 0 → 1 | 0 → 1 | 0 → 1 | 0 → 1 | 0 → 3 |
| catena · strutture per ruolo · craft | 0 → 1 | 0 → 3 | 0 → 4 | 0 → 2 | 0 → 1 | 0 → 3 |
| catena · strutture per ruolo · storage | 0 → 1 |  | 0 → 1 |  | 0 → 1 |  |
| catena · strutture per ruolo · monument | 0 → 1 | 0 → 1 | 0 → 1 |  | 0 → 1 | 0 → 1 |
| catena · strutture per ruolo · ruin | 0 → 1 | 0 → 1 |  | 0 → 1 |  |  |
| catena · strutture per ruolo · civic | 0 → 1 | 0 → 2 | 0 → 1 | 0 → 3 | 0 → 1 | 0 → 1 |
| catena · strutture per ruolo · shop | 0 → 1 |  | 0 → 1 | 0 → 1 | 0 → 1 | 0 → 3 |
| catena · strutture per ruolo · harbour | 0 → 1 | 0 → 1 |  |  | 0 → 1 | 0 → 1 |
| catena · strutture per ruolo · nature | 0 → 1 | 0 → 1 | 0 → 1 |  | 0 → 1 | 0 → 1 |
| catena · strutture per ruolo · inn | 0 → 1 |  | 0 → 1 | 0 → 3 | 0 → 1 | 0 → 1 |
| catena · ruoli con gli interni | 0 → 10 | 0 → 10 | 0 → 10 | 0 → 10 | 0 → 10 | 0 → 10 |
| catena · promesse | 0 → 4 | 0 → 9 | 0 → 6 | 0 → 4 | 0 → 4 | 0 → 6 |
| catena · promesse per stato · open | 0 → 1 | 0 → 1 | 0 → 1 |  | 0 → 2 |  |
| catena · promesse per stato · written | 0 → 3 | 0 → 8 | 0 → 5 | 0 → 4 | 0 → 2 | 0 → 6 |
| catena · promesse della bibbia | 0 → 4 | 0 → 9 | 0 → 6 | 0 → 4 | 0 → 4 | 0 → 6 |
| catena · strutture per ruolo · defense |  | 0 → 1 | 0 → 1 | 0 → 3 | 0 → 1 | 0 → 1 |
| catena · strutture per ruolo · farm |  |  | 0 → 1 | 0 → 1 | 0 → 1 | 0 → 2 |
| catena · strutture per ruolo · worship |  |  |  | 0 → 2 | 0 → 1 | 0 → 1 |

## Che cosa dicono

- **La libreria ha ora ciò che il compositore chiede**: i pesi di ogni regione e delle terre comuni, 180-250 nomi interi di riserva, 5-13
  nuclei (15-36 persone), un interno per ognuno dei dieci ruoli, 10-18 strutture col loro ruolo. Nessun tipo di personaggio è più senza
  individuo né riserva (risposta 2 A), e ogni individuo di prima ha il suo repertorio.
- **Le promesse della bibbia**: 4-9 per universo, quasi tutte scritte; restano aperte quelle che il direttore non è riuscito a scrivere
  (una a universo, due in `astra`). Le righe che il mondo ha già con parole sue non diventano promesse (`namedAlready`): in `orichalcum`
  la prima versione ne contava 5 su 8 doppie.
- **I piani di prima** non cambiano: il loro concetto ritrova la struttura anche rinominata (`was`), e le percentuali dei modelli trovati
  sono quelle di prima.
- **Gli estranei** non ci sono più in nessun universo.
- **`astra`**: aprendolo col kernel di oggi l'aggiornamento del seme ha aggiunto i nove ambienti senza epoca e sei terreni (`aggiornamento
  dal kernel: seme`), che a un mondo del vuoto servono poco; non viene dal giro.

## Nel browser (offline, oltre l'anello 2)

- `neapolis`: luoghi composti coi nomi della riserva («Chiusa del Mulino Ranieri», «Posterla del Mulattiere»), un nucleo della riserva al
  Cantiere (Gualtiero e Cristian Casadio) che a «Parla» risponde con una riga del repertorio, la trattoria e la delegazione di quartiere
  scolpite dal giro nella Rocca di San Rocco, arredate.
- `orichalcum`: «L'Osteria del Fazzoletto Rosso», promessa dalla bibbia, composta e arredata; un nucleo al Palazzo Ardengo.
- `sidera`: nomi della riserva e strutture di ruolo (i posti di guardia, la friggitoria, la casa-cisterna); la promessa «La Costa Annegata»
  è legata a (9,-9), che è mare aperto: il kernel non la compone mai.
- `aurora`: le strutture del seme col nome comune («una torre del mago con il sotterraneo», «una casa del borgomastro, a due piani») e il
  santuario unico nel Tempio delle Lastre Chiare.
- `astra`: la stazione è un'isola di raggio 3 nel vuoto; i luoghi del bordo prendono i nomi della riserva ma sono quasi tutto vuoto, senza
  strutture né gente.
- `thalassa`: l'isola grande finisce all'anello 2, molte regioni dell'atlante sono mare aperto; sull'isola del porto a (−1,8) c'è il
  Nostromo Bartolo Gherra, promesso dalla bibbia, col suo nucleo.

## I difetti rimasti, corretti (T674, ADR-0355)

Le cause nel kernel (0.13.39, `tests/difetti-giro.test.ts`), poi i dati dei sei universi dopo il tag `prima-di-T674`, a mondo spento, con
`npx vite-node lab/scripts/difetti-giro-correggi.ts -- <universi> --scrivi` (un commit per universo); le misure con
`lab/scripts/difetti-giro.ts` prima e dopo.

| difetto | causa | dato corretto |
|---|---|---|
| la promessa di `sidera` in mare aperto | `freeLand`/`placeRegion` senza guardare la terra | «La Costa Annegata» da (9,−9), terra 0, a (10,−8), terra 0,86 |
| regioni in mare o nel vuoto | la Genesi posa le regioni per direzione e distanza | spostate sulla terra le regioni mai viste su un po' di terra: `thalassa` 10 (14 col centro in mare prima), `astra` 7, `neapolis` 4, `sidera` 3 e la promessa, `orichalcum` 2 e l'osteria promessa, `aurora` 2 e una promessa |
| il bordo della stazione di `astra` vuoto | nuclei solo delle terre comuni, ogni luogo della stazione in una regione; gli interni non sono un abitato | — (il kernel ora porta la riserva nelle regioni senza nuclei e sulla stazione) |
| i 9 ambienti del seme in `astra` | `upgradeFromSeed` li dava a ogni mondo di un'altra epoca | tolti da `astra` e dai suoi pesi; negli altri restano: sono le loro terre comuni |
| «Centro Storico di Valmora» | il Cartografo della Genesi leggeva la bibbia del seme | «di Valmora» tolto da `neapolis` (34), `sidera` (40), `thalassa` e `orichalcum` (1) |
| il brecciolino sulla `n` della neve | `madeBiome` leggeva le lettere come la bozza | — (cambia il bioma fatto: in `sidera` cinque ambienti di città non sono più «di sabbia», in `astra` la piana gelata è di neve e non d'acqua) |
| le promesse aperte | il nome promesso «somigliava» a uno scritto e il nucleo tornava sempre | restano aperte: il direttore le scrive per prime alla prossima corsa |

Restano le regioni viste sul bordo di un'isola o della stazione (`thalassa` «Porto Corallo» e «Piantagione Valdossi», le quattro attorno alla
stazione di `astra`), gli ambienti dei pianeti nelle terre comuni di `astra`, e le carte dei luoghi dei modelli locali tolti dal giro.

Gli ambienti dei pianeti nelle terre comuni di `astra` li ha corretti T713 (ADR-0384, `lab/banco/fasce-ambienti/`): un ambiente dice la sua
fascia e le terre comuni sono dell'orbita.
