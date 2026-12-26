# ADR-0444 — Un quartiere ha la gente delle sue case

Data: 2026-12-26 · Stato: accettato (task T819 del backlog; nasce dai «Difetti grandi» 3 e 4 di T743) · Riferimenti: ADR-0348 (la riserva degli
individui, che questa decisione cambia ai punti 4, 5 e 7), ADR-0350 (l'arricchimento), ADR-0394 (le famiglie nelle case di un complesso), ADR-0387 (i
luoghi attorno), ADR-0396 (i blocchi del distretto), ADR-0440 (la prova coi modelli veri)

## Contesto

Un luogo composto prendeva al più un nucleo della riserva, da due a quattro persone: la densità di quando un luogo era una casa. Nei tre mondi nuovi
di T743 un isolato di dodici appartamenti ha tre abitanti, e attorno alla partenza di `neapolis` le case ci sono e la gente no. Le misure
([`docs/catture/T819/README.md`](../catture/T819/README.md)) hanno trovato altre quattro cose, che nessuno aveva visto:

- **Di tutta la gente scritta nei piani ne compariva una parte.** I tipi di abitante che la Fucina fa coi modelli veri sono una persona sola col suo
  nome (`unique`), e gli individui della riserva sono di quei tipi: nel mondo caricato ne stava uno per tipo, sei in tutto. E attorno a un
  complesso il suolo del luogo è l'anello del lotto: chi non trovava una casella libera non nasceva.
- **La gente si dava prima di sapere se il complesso c'era.** Un complesso che non trova un lotto libero non si posa; la sua famiglia restava, senza
  una casa (`2,-1` e `2,-2` di `neapolis`, `3,3` di `orichalcum`).
- **Una famiglia non aveva una casa.** Fuori dai complessi ognuno dormiva nel lotto che gli dava il proprio nome, ciascuno in un altro.
- **Un nucleo scritto per una regione che non gli sta la chiudeva**: finché la regione ne aveva uno suo, anche per altro, quelli delle terre comuni
  non ci arrivavano.

## Decisione

1. **Le famiglie di un luogo crescono con le sue case** (`HOUSEHOLDS`, `householdsWanted` in `homes.ts`): una ogni quattro, da una a quattro. Le case
   (`Kernel.homesOf`) sono le abitazioni di un complesso, contate dalla sua massa e dalla sua planimetria al seme che ha, prima di tesserlo
   (`complexHomes`, 30-60 ms); in un abitato i lotti, meno quelli di un edificio dove non si abita (una chiesa, un magazzino: ci sta solo chi è
   scritto per lui); fuori da un abitato gli edifici dove si abita o si lavora. Dove non c'è una casa non vive nessuno.
2. **Un tetto a chi sta vicino**: al più 60 persone nei piani dei 7 × 7 luoghi attorno (`HOUSEHOLDS.near`, `radius`). È quanto un viandante carica
   attorno a sé, e quindi quanto pesano sul passo del mondo, sul filo e su un telefono. Chi non ci sta non arriva nemmeno dopo.
3. **Ogni famiglia ha la sua casa**, scritta nel piano (`PlacedObject.home`: il lotto, o quale delle abitazioni del complesso): quella del suo mestiere
   se c'è, poi una casa comune, poi quella che resta (`homeFor`). Ci dorme e ci torna tutta la famiglia, coi figli che nascono e chi vi si sposa. Due
   famiglie di uno stesso luogo non hanno mai lo stesso cognome (`surnameOf`).
4. **Si sceglie dopo il lotto** (`Kernel.settleHouseholds`, chiamata quando il blocco è preso): il nucleo dal seme del luogo e dal numero della
   famiglia. Prima la regione, poi le terre comuni se nella regione nessuno sta a quel luogo.
5. **La partenza**: nel primo luogo o in uno accanto vive qualcuno, se il mondo ha gente. Se nessuno dei nove ha una casa, il primo luogo si estrae di
   nuovo fra gli ambienti che gliene danno una (`homelyStart`); se nessun nucleo sta a quelle case, ne viene uno scritto per altro.
6. **Chi manca arriva dopo, solo dove nessuno ha guardato.** Il piano dice quante famiglie aspetta (`awaits`); quando il luogo si ricarica e la riserva
   ha chi gli sta, arrivano, dopo le cose che c'erano (`householdsLate`, come il nome di ADR-0346). Quando un viandante ha il luogo dentro il cerchio
   il conto si chiude per sempre (`noteSights`). I piani di prima non hanno il segno: valgono come mai visti solo in un universo che nessuno ha mai
   giocato, e da lì in poi lo stato dice che il kernel segna ciò che si vede (`world/state.json → sights`). In un universo già giocato nessun piano di
   prima cambia.
7. **La riserva**: la Genesi chiede a ogni terra i nuclei dei suoi luoghi entro quattro dalla partenza (`startNuclei`: 0,8 a luogo dove si abita, 0,2
   altrove, al più dodici a terra, tre a chiamata, ogni terra una volta prima delle seconde); l'arricchimento tiene il doppio di prima dove si
   abita, più ciò che i luoghi caricati aspettano; la generazione differita, composti i luoghi, chiede chi manca e lo fa entrare subito
   (`gente:<terra>:<n>`, al più dodici chiamate).
8. **Chi ha un nome c'è**: un individuo del registro compare qualunque sia il suo tipo, anche `unique`, e anche dove non resta una casella libera (una
   persona non ferma nessuno: sta accanto alle altre).

## Alternative scartate

- **Contare le abitazioni dalla forma tessuta**: sono le stesse, ma la forma arriva secondi dopo, in un altro processo, e la gente dipenderebbe da
  quando è pronta. La massa e la planimetria le dicono prima, uguali online e offline.
- **Una famiglia per casa**: in `neapolis` 95 nuclei attorno alla partenza invece di 29, cioè sei volte la riserva di T743 e 20 ms in più a passo.
- **Riempire anche i luoghi già visti**: chi è passato davanti a una casa vuota la ritroverebbe abitata da sempre. L'autore l'ha escluso.
- **Segnare i luoghi visti invece di quelli che aspettano**: un universo già giocato non ha segni, e i suoi luoghi parrebbero tutti mai visti.
- **Un complesso accanto alla partenza** quando nessun ambiente dà case: la partenza resta sgombra (ADR-0297), e basta un altro ambiente.

## Conseguenze

- La Genesi costa qualche chiamata in più al Narratore (i numeri in [`costi.md`](../architettura/costi.md)); i mondi già generati hanno una riserva
  scritta per la densità di prima, e le famiglie che mancano arrivano con l'arricchimento o col giro del generatore.
- Tre sistemi del seme (`sys.follow`, `sys.wander`, `sys.physics`) chiedono a ognuno solo ciò che serve a decidere se occuparsene: una persona in più
  costa meno di prima. Gli universi che non li hanno cambiati li prendono dal seme.
- Le imprese contano le abitazioni di un complesso fra le case (`NpcHost.homesIn`): quattro famiglie in un palazzo non costruiscono una capanna in cortile.
- La carta di una famiglia posata va ai suoi individui col costo diviso fra loro: prima ognuno diceva il costo di tutta la famiglia, e la somma delle carte superava le chiamate.
- Il piano ha due campi facoltativi e lo stato uno: gli universi della stessa `0.14` restano buoni.
