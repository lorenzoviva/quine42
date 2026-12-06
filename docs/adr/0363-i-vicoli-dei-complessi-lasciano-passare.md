# ADR-0363 — I vicoli dei complessi lasciano passare, il sottosuolo del blocco non cade

Data: 2026-12-06 · Stato: accettato (task T697 del backlog, V1 dello studio [`reti-su-piu-blocchi.md`](../design/reti-su-piu-blocchi.md)) ·
Completa: ADR-0250 (regola 10), ADR-0297 (i complessi), ADR-0309 (il collaudo e i semi), ADR-0314 (il sottosuolo del complesso), ADR-0316 (la
regola per rete), ADR-0327 (i props a posteriori)

## Contesto

Lo studio delle reti su più blocchi (T679, § 3.4 e § 7.3) ha misurato i 13 complessi veri delle copie di `neapolis`, `orichalcum` e `aurora`:

- **I vicoli non sono chiusi, sono stretti.** `propFit` metteva il modello che veste un prop «il più vicino a dove stava il prop del set»,
  cioè al centro del vano, e chiedeva solo che il viandante (0,44 caselle) passasse. In `aurora` 26 carretti su 26 stavano al centro del loro
  vicolo con 0,56-0,63 caselle libere per lato: con la tastiera ci si sbatte, un abitante (0,70) non passa. In `neapolis` 9 panchine su 18.
- **Il collaudo non guardava i vani aperti.** `proveComplex` contava le stanze del pian terreno, non le strade, i cortili e i portici: tre
  cortili di `neapolis` senza un ingresso, quattro vani di strada sul bordo in `orichalcum`. E camminava col salto del mondo, mentre gli
  abitanti e chi non salta vanno a piedi.
- **Un difetto solo toglieva tutto il sottosuolo.** Il blocco di `neapolis`, l'unico che può avere la metropolitana, non aveva sottosuolo: le
  facciate e i tetti avevano riempito le 255 lettere del complesso e i giunti non trovavano più un colore («più di 255 colori in un
  complesso»). Il lotto in (4, −1) lo perdeva perché il programma aveva lasciato indecisa la cucitura `u` che il blocco accanto alimenta.

L'autore ha approvato la correzione il 6/12 (D9 A di T679: «V1 subito»), senza anticipare la planimetria (T696).

## Decisione

1. **Un modello in un vano di passaggio lascia la via** (`propFit`, `src/kernel/complexprops.ts`). In un vano di strada o di vicolo
   (`PASSAGE_PLACES`) il kernel legge le vie del vano senza il prop: ogni coppia di passaggi di cui almeno uno largo una casella, col corpo
   quadrato più largo (fino a `PROP_WAY`, una casella) che andava dall'uno all'altro fra ciò che sta ad altezza d'uomo sopra un gradino
   (`waysOf`, `wayGoes`). Il modello si posa nel posto più vicino a quello del prop **che lascia ogni via larga com'era** (fino a una casella):
   contro un lato; se a nessuna posizione regge, si rimpicciolisce (`PROP_SCALES`); se nemmeno così, il posto resta vuoto.
2. **Il collaudo del complesso va a piedi, coi vani aperti e col corpo di un abitante** (`proveComplex`, `src/kernel/complex.ts`): il cammino
   del viandante non salta più; un secondo cammino da fuori col corpo di una persona del mondo (`PERSON_R`, 0,35, l'opzione `radius` di
   `walkIn`) cerca ogni vano aperto del pian terreno (strada, vicolo, cortile, giardino, portico: `openGround`); quelli che non raggiunge sono
   `ComplexProof.openOut`. Dove un modello sta nel vano chiuso o accanto, il kernel riveste il seme senza i modelli vicini (come per una
   stanza persa); fra due vestiti o due semi dello stesso punteggio vince quello con meno vani chiusi. Ma un vano aperto chiuso **non fa
   tentare un altro seme**: ciò che chiude i set di oggi (una scala esterna bassa sopra una strada di bordo in `orichalcum`, gli archi di un
   portico più stretti di un abitante in `neapolis`) è in ogni seme, e un seme di un blocco costa 10-14 s: tre semi passano `COMPLEX_TIME` e
   la forma diventa una mezza forma che non si tiene (provato: 36-40 s, «in ritardo»). Il collaudo lo dice e la misura lo conta. La **ricucitura** (`stitch`) vuole raggiunti anche i vani aperti del pian terreno, come le stanze: un cortile chiuso prende
   un passaggio, se le maschere lo permettono.
3. **I colori del sottosuolo si contano prima dei passi** (`reserveUnderColours`): dopo l'assemblaggio, prima dei props, delle facciate e dei
   tetti, il complesso prende i colori del suo sottosuolo (la ringhiera, il ferro, ogni lettera che le sue colonne scavate tengono); le facciate e i tetti, oltre le 255
   lettere, prendono il colore più vicino che il complesso ha (`Colours.near`), i props restano vuoti come prima.
4. **Una cucitura lasciata indecisa è terra** (`readUnder`, `src/kernel/complexunder.ts`): se il programma del sottosuolo lascia la lettera
   di una cucitura che il blocco accanto alimenta (`u` delle fogne, `n` della metropolitana: esistono solo nel mondo, mai sui semi del
   collaudo), quel vano è terra, il resto del sottosuolo regge e la cucitura è detta fra le rinunce (`sewer-seam`, `metro-seam`, le mancanze).
   Ogni altra lettera lasciata resta un errore del programma, che torna all'Architetto (regola 2).
5. `COMPLEX_VERSION` 9: le forme dei complessi tenute prima si rifanno. Il contratto non cambia (kernel 0.13.45).

## Conseguenze

- I vicoli di `aurora` e le strade di `neapolis` hanno una casella libera accanto a ogni carretto e a ogni panchina; un abitante ci passa.
- Il secondo cammino del collaudo costa quanto il primo; i semi tentati sono quelli di prima.
- I vani aperti che i tasselli stessi chiudono restano (il seguito: i set, e la planimetria di T696).
- Il blocco di `neapolis` tiene il suo sottosuolo (solo le lettere delle colonne scavate, `underCodes`); una facciata oltre le 255 lettere può
  prendere un colore vicino invece del suo, e i mobili di un blocco pieno prendono i colori più vicini che il complesso ha (come diceva già
  ADR-0326 oltre le 255 lettere).
- Restano fuori (lo studio, § 7.3 e § 10): i generi di prop che la libreria non ha (`orichalcum` ne ha 3 su 16, lavoro dell'arricchimento),
  la planimetria (T696), le reti fra i blocchi.
