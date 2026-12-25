# ADR-0439 — Un mondo nuovo coi modelli veri: la gente nei complessi, la terra attorno alla partenza, gli impianti e le reti

Data: 2026-12-25 · Stato: accettato · Applica: [ADR-0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) (K2 invarianti, K4 derivazione) · Estende: [ADR-0345](0345-le-distribuzioni-dei-pesi-le-terre-comuni-e-le-contrade.md) (le contrade),
[ADR-0348](0348-la-riserva-degli-individui-il-repertorio-le-parole-gia-dette.md) (la riserva della gente), [ADR-0396](0396-la-sede-nei-luoghi-il-distretto-e-i-fronti.md) e [ADR-0402](0402-gli-impianti-centro-commerciale-e-ippodromo.md) (reti e impianti) · Task: T743

## Contesto

`T743` ha fatto nascere `neapolis`, `orichalcum` e `aurora` dal seme di oggi coi modelli veri, dopo tutta la catena delle scale. Ognuna delle sue parti era stata provata da sola e coi modelli finti; insieme, i mondi
nuovi avevano difetti che nessuna prova mostrava (`docs/catture/T743/README.md`): la città di `neapolis` senza una persona, quattro case su undici di `orichalcum` murate, trentasei luoghi comuni su quarantaquattro
fatti di una sola miniera, la ferrovia dentro il centro commerciale.

## Decisione

1. **Un complesso ha i ruoli delle sue unità.** Un nucleo della riserva dice il ruolo dell'edificio in cui vive (`dwelling`, `craft`, `shop`, `inn`…), e un complesso non ne diceva: ora vale quelli dei tipi
   di unità del suo modulo (`UNIT_ROLES`: un appartamento è una casa, un negozio una bottega o un'officina, una sala e una camera una locanda). Un luogo abitato con dei lotti ha case; una piazza o un parco senza
   lotti no, e non vi nasce chi è scritto per una casa; fuori da un abitato non nasce nessuno dove l'edificio che il luogo vuole non ha trovato un lotto.
2. **Un ambiente solo sul suo bioma non è una scelta.** La contrada tirava il suo ambiente fra quelli che stanno sul bioma del suo centro; dove ne sta uno solo, quello copre metà della terra e l'altra metà
   quelli delle terre comuni che stanno sul prato, coi loro pesi (mai una giungla sulla neve); dove non ne sta nessuno, solo quelli (prima alla pari, luogo per luogo, a pezze). Il distretto legge la stessa funzione.
3. **Le sale scavate nella roccia non sono un lotto.** Un ambiente che timbra un sotterraneo (`dungeon`) si leggeva come un edificio, e una casa posata sopra restava chiusa dalla roccia fra le sale. Un piano nuovo di
   quell'ambiente ha il segno `carved`: ciò che è pavimento per meno di quattro quinti dentro i suoi muri non è un lotto. Un piano di prima non ha il segno e tiene le sue case.
4. **Una rete non passa dentro un impianto**: i confini fra due suoi luoghi sono tenuti (`borderHeld`) e nessuna via del campo lo attraversa. L'acqua e la roccia si contano luogo per luogo (un quarto al più), non su
   tutta l'impronta.
5. **Le pause delle reti hanno un tempo**, 25 ms, non un numero di letture: anche le acque di un luogo sono una lettura. La prima lettura di una linea non ferma più il mondo per secondi.
6. **Un nome di persona somiglia a quello di un luogo solo se comincia con la stessa parola**; fra due persone resta la somiglianza larga di prima. Le terre che si chiedono insieme per la riserva hanno iniziali diverse e
   sentono i nomi già scelti.
7. **Al Narratore si dicono i terreni col nome**, non solo il codice, e che cosa una figura non può avere (scritte, luce propria).

8. **Gli ambienti che la Genesi ha scelto restano i soli**, anche in un mondo dell'epoca del seme: dove non ne ha tenuto nessuno del seme, nessun caricamento glieli riporta (`mergeKeyed`). In `aurora` il primo
   caricamento dopo la Genesi rimetteva i venti ambienti di Valmora, e tutta la terra fuori dalle regioni era fatta di quelli: un deserto accanto a un villaggio, una tana di drago.

9. **Un mondo sa di avere la sua Genesi quanti che siano i suoi commit.** Il server dà al kernel gli ultimi 300, e il commit «genesi:» ne restava fuori: il mondo ne chiedeva un'altra, sopra. Ora lo porta sempre
   (`log` di `server/universeStore.ts`).
10. **I gradini di una bocca sotto il suolo, e la casella che hanno davanti, si camminano**: dove la bozza ci metteva un bosco o un altro terreno pieno, va il codice della via. Si mette dopo il layout, così in un
   luogo già visto non si sposta nient'altro.

## Perché nel kernel

1-4 sono invarianti di ogni universo (la gente ha una casa, in una casa si entra, una linea è intera) o derivazioni dalla libreria al mondo, che il kernel fa uguali online e offline; nessuna si poteva scrivere nel
seme senza riscriverla in ogni universo. 5 è un budget. 6 e 7 sono i controlli e i testi con cui il kernel parla al Concilio.

## Conseguenze

- Cambia solo ciò che si compone da ora: i piani scritti restano. In un universo già nato una contrada vista a metà può continuare con un altro ambiente, dove il suo bioma ne aveva uno solo o nessuno.
- `orichalcum` e `neapolis` di T743 sono stati composti di nuovo con queste regole, senza chiamate.
- Resta: un nucleo solo per luogo (un isolato di dodici appartamenti ha tre persone); il tetto di tre cose della Fucina a sessione vale anche per il generatore, e a una libreria nuova servono tre giri per avere
  bagno e divano.
