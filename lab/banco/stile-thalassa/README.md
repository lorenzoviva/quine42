# Lo stile degli edifici di thalassa (T688)

Nella prova della run 4 (5/12, `worktrees/beta-run-4/universes/thalassa`, kernel 0.13.39) l'autore ha visto in thalassa due stili di
edifici: uno coerente (legno, porticato, finestrelle coi battenti) e uno innestato, alieno (tetti di coppi rossi, finestre da città moderna,
muri bianchi), e colori da usare con parsimonia. Qui: quali modelli sono dell'uno e dell'altro, da dove vengono, perché, che cosa cambia nel
kernel (ADR-0367) e che cosa riscolpire. Misure offline, senza chiamate; le foto con `lab/scripts/strutture-in-miniatura.ts --foto … --anche
<ids>` (in `foto/`, alla scala del mondo accanto alla persona generica, davanti e di lato).

## Da dove vengono: niente di trapelato

- Nessun modello di thalassa viene da un altro universo (T675: niente generici del seme sui suoi lotti, nessuna carta portata, nessuna
  rigenerazione; il compositore non offre in thalassa i programmi del seme, che non sono della sua epoca). Le voci del seme (la Locanda del
  Cinghiale, la Torre del mago…) stanno nella libreria ma nessun luogo le indossa. La correzione di T676 non c'entra.
- **Tutti gli edifici che si vedono sono dello Scultore di thalassa**, gemini-4-neon, scolpiti dal `ModelDirector` alla generazione (3/12
  01:27-04:39 e 5/12 11:28-12:32), con la guida di stile di thalassa (`world/style.md`, scritta dall'Artista alla Genesi).

## I due stili

| Stile | Modelli | Specialità | Come sono fatti |
|---|---|---|---|
| **coerente** (legno, porticato, scuri) | la casa comune `casa-comune-building-46b6acf9` (su quasi tutti i lotti), le Medie `struttura-la-casetta-del-sorvegli-medium`, `-casetta-del-fattore--medium`, `-casa-del-capomastro--medium`, `-sala-del-mercato-del-medium`, `-il-magazzino-della-calc-medium`, `-la-vecchia-fornace-da-c-medium`, le cose `obj-forno-a-legna-del-cortil`, `obj-fornace-da-calce` | Capomastro (`mason.md`), in una scatola | calce, porticato o veranda di legno, persiane (`2f8f7e`) e porte di legno di nave; il tetto cambia col seme fra coppi e foglie di palma («coppi rossi o foglie di palma» nel concetto della casa comune) |
| **innestato** (coppi rossi, file di finestre vetrate, muri bianchi) | le undici Grandi che crescono a regole: `struttura-la-casa-del-calcinaio-con-la-b`, `-la-casa-del-mastro-calcinaio-c`, `-il-magazzino-della-calce-dove-`, `-la-sala-del-mercato-della-calc`, `-la-fornace-della-calce-dove-si`, `-una-cisterna-comune-coperta-co`, `-una-torre-di-guardia-di-pietra`, `-un-capanno-del-molo-per-le-bar`, `-una-locanda-di-marinai-con-la-`, `-una-cappella-di-marinai-in-pie`, `-una-voliera-di-pellicani-e-fre` (e `-una-colonna-votiva-di-corallo-`, un monumento) | Architetto (`architect.md`), a blocchi | intonaco di calce su tutta la facciata, una griglia di finestre vetrate di `part-window` (vetro chiaro `7fc8c0`-`9fd8e8`, file centrate su ogni faccia), tetto a padiglione di coppi rossi in 7 su 11; voti dell'Artista 3-6 |

Le Grandi sono quelle dei luoghi vicini al centro (il Borgo della Calce: la sala del mercato, il magazzino, le due case dei calcinai, la
fornace), e da lì l'impressione: fra le case comuni basse coi tetti di palma e gli scuri verdi, sulla sabbia, un palazzo bianco a griglia col
tetto rosso. Foto: `foto/thalassa-struttura-la-casa-del-mastro-calcinaio-c.png` contro `foto/thalassa-casa-comune-building-46b6acf9.png`;
nel gioco `prima-centro.jpg`, `prima-pozzo-bianco.jpg`, `prima-contrada-delle-fornaci.jpg`.

## Perché

1. **I coppi rossi sono un accento raro solo a parole.** La guida di thalassa dice «accenti saturi e rari: rosso mattone dei tetti di coppi»
   in fondo alla riga della palette; lo Scultore scolpisce un edificio alla volta e non sa quanti tetti rossi ha già il mondo: 7 Grandi su 11
   e 5 Medie su 6 del Capomastro hanno un tetto «di coppi». Niente lo trattiene.
2. **Le finestre della città.** `part-window` mette finestre «framed and glazed» in file centrate su ogni faccia, l'Architetto lo prende alla
   lettera e l'Artista chiede «almeno 6 finestre su 3 lati»; il vetro di ogni edificio è il valore d'esempio del prompt (`9fd8e8`). Con la
   calce della guida, il risultato è una facciata a griglia, non una casa di corallo dell'età della vela.
3. **L'Artista giudica la qualità, non lo stile.** Il voto guarda la lettura, i contorni, le proporzioni; un edificio di un'altra epoca non
   prende meno di uno coerente, e la revisione (sotto il 7) non lo riporta al mondo.
4. **La guida non dice il deserto.** thalassa ha i climi temperato, deserto e giungla; la guida parla di porti di legno e corallo e di
   tetti di palma, mai di che cosa si costruisce dove la terra è calda e secca.

## Che cosa cambia (ADR-0367, kernel 0.13.49)

- La richiesta di ogni edificio (`structure`, `building`) dice che la guida vale per lui come per ogni altro: materiali dell'età e della
  terra, finestre poche e piccole dove la terra è calda, vetro solo dove l'età lo ha, mai una città moderna (`styleLine`).
- Un concetto su quattro può portare un accento raro su una parte; gli altri nessuno (`accentAllowed`, dal nome, uguale a ogni taglia).
- L'Artista giudica lo stile (`inStyle`): fuori stile al più 5, il motivo primo fra i problemi, quindi la revisione e la scelta del candidato
  nello stile (`critiqueOf`).
- La Genesi scrive nella guida «Accenti rari» ed «Edifici» (con i climi del mondo); i prompt dell'Artista, del Capomastro e
  dell'Architetto lo dicono.

Ciò che è già scolpito non cambia: `dopo-centro.jpg` e `dopo-pozzo-bianco.jpg` (kernel 0.13.49, stessa copia) mostrano gli stessi edifici.

## Che cosa riscolpire (non eseguito)

Prima, nella guida di thalassa (`world/style.md`, un commit nell'universo, mai con un mondo acceso), le due righe che una Genesi di oggi
scriverebbe, per esempio:

```
Accenti rari (su poche cose, mai su ogni tetto o muro): rosso mattone dei tetti di coppi, rosso e verde dei pappagalli, il giallo delle lanterne
Edifici: case basse e larghe di pietra di corallo imbiancata o di assi chiare, tetti spioventi di foglie di palma o di paglia, verande e porticati di legno, porte di legno di nave, finestre piccole con gli scuri, vetro raro; nel deserto muri spessi color sabbia, tetti piatti, poche aperture; nella giungla palafitte di canne e legno
```

Poi le undici Grandi dell'Architetto (la colonna votiva può aspettare):

```bash
npm run genera -- thalassa --rigenera modelli --tipi struttura-la-casa-del-calcinaio-con-la-b,struttura-la-casa-del-mastro-calcinaio-c,struttura-il-magazzino-della-calce-dove-,struttura-la-sala-del-mercato-della-calc,struttura-la-fornace-della-calce-dove-si,struttura-una-cisterna-comune-coperta-co,struttura-una-torre-di-guardia-di-pietra,struttura-un-capanno-del-molo-per-le-bar,struttura-una-locanda-di-marinai-con-la-,struttura-una-cappella-di-marinai-in-pie,struttura-una-voliera-di-pellicani-e-fre
```

Il costo: una Grande su Opus 5.5 nella run 4 è costata circa 0,64 $ (T675, il casotto dei facchini di orichalcum); con la revisione di stile,
che scatta quando l'Artista la trova fuori stile, fino a circa 0,95 $. **Fra 7 e 10,5 $** per le undici (il tetto di `--tetto` lo trattiene).
Le Medie del Capomastro restano: sono lo stile coerente; quelle in miniatura (la casetta del fattore, la vecchia fornace) le riscolpisce
T676e, a circa 0,3 $ l'una.

## Come si rifà

```bash
R4=.claude/worktrees/beta-run-4/universes   # dal checkout principale
npx vite-node lab/scripts/strutture-in-miniatura.ts -- $R4/thalassa --raggio 1 --foto lab/banco/stile-thalassa/foto --anche <id,…>
```
