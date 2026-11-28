# ADR-0281 — La varianza fra i semi nei controlli dello Scultore: un avviso

- **Stato**: accettato
- **Data**: 2026-11-28
- **Task**: T537 (A1-12 della catena di T500)
- **Estende**: ADR-0042 (lo Scultore e i controlli del kernel), ADR-0160 (le strutture a più semi), ADR-0275 (la copertura, i cui semi
  devono già essere forme diverse), ADR-0278 (la semantica dell'originale)
- **Studio**: [`docs/design/markov-allineamento.md`](../design/markov-allineamento.md) (§ 5, § 8 riga A1-12, § 9 domanda 6)

## Contesto

Lo studio di T500 ha misurato che la bassa varianza dei modelli dell'IA non viene dal motore: i modelli di mxgmn variano fra i semi quasi
uguale nell'originale e da noi (mediana della forma 0,55), i nostri poco (0,033 nei cinque universi, 115 programmi su 264 statici) perché
sono fatti di forme e di regole che non scelgono. Un modello che non cambia fra i semi passava i controlli dello Scultore: un albero, una
roccia, una casa del mondo che a ogni seme è la stessa. All'autore la domanda 6 (risposta del 26/11: **A**, come avviso): un controllo che
mette a confronto due semi per le classi che devono variare, un avviso sotto una soglia, poi un errore se l'autore vuole.

## Decisione

1. **La misura è la forma** (`fillDistance` in `src/mj/views.ts`): delle celle disegnate in almeno un seme, la parte disegnata in uno solo;
   un seme che ridipinge lo stesso modello non ha cambiato niente. È la «forma» del § 5 dello studio, con le celle disegnate (colore e non
   nascoste) come le legge la mesh. Più semi: la mediana delle coppie (`seedVariance`).
2. **Le classi che devono variare** (`VARIANCE_CHECK.classes`): albero, cespuglio, roccia, edificio piccolo, struttura. La copertura ha già il
   suo errore (ADR-0275); il braccio di una linea deve avere il bordo uguale a ogni seme (ADR-0280); mobili, oggetti, figure, navi e
   monumenti non sono chiesti di cambiare.
3. **Come si misura**: una cosa in una scatola fa una corsa in più, il seme 2, solo se il seme 1 passa (nessuna chiamata); una struttura che
   cresce a regole usa i `STRUCTURE_SEEDS` semi della sua taglia su cui è già provata (nessuna corsa in più).
4. **Sotto la soglia un avviso** (`VARIANCE_CHECK.shape`, 0,01, quella di `lab/banco/varianza.ts`): `Checked.warning`, in italiano come i
   motivi, con ciò che fa variare (la crescita con `one`, le `prl` con `p`, `path`, `wfc`, con le forme come ancore). Il modello entra lo
   stesso; l'avviso va nel registro del Concilio (`kernel`, `info`), nella richiesta della revisione se l'Artista la chiede, e a pari voto
   dell'Artista si tiene il programma che varia. Nessuna chiamata in più.
5. **L'interruttore dell'autore** (`VARIANCE_CHECK.error`, spento): acceso, l'avviso è un errore che torna allo Scultore col motivo, col seme
   a cui cade (`failedAt`).

## Conseguenze

- Sul seme variano gli alberi, i cespugli, le rocce, il pozzo, la fontana e le strutture che passano; hanno l'avviso gli edifici della corona,
  fatti a mano di forme (non li scolpisce lo Scultore).
- Il costo: una corsa del modello in più per le cose in una scatola delle cinque classi (un albero del seme 0,1-0,2 s).
- Non provato con chiamate pagate quanto l'avviso, con i prompt di T535, alzi la varianza dei modelli che gli Scultori scrivono (A1-14).
