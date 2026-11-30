# ADR-0317 — La Londra vittoriana di orichalcum: le schiere, il ferro e gli ornamenti delle tipologie

- **Stato**: accettato
- **Data**: 2026-11-30
- **Task**: T616 (D1 di D/T596, la risposta dell'autore del 29/11: «villette a schiera con terrazzino in metallo, ponti in metallo, scale
  esterne in metallo, tubi che escono dalla facciata e rientrano in altri punti, ciminiere in metallo (tipo industriali)»; lo stile
  dell'autore del 30/11: la Londra vittoriana coi dettagli steampunk, il riferimento in `docs/userchats/steampunk-londra-vittoriana.png`,
  mai nel gioco, regola 11)
- **Estende**: ADR-0295 (il set strutturale come modulo), ADR-0297 (le masse e le tipologie nel modulo, i due passi), ADR-0299 (le
  tipologie come dato), ADR-0301 (le premesse), ADR-0313 (il lotto di un luogo è un quartiere), ADR-0307 (la cupola)

## Contesto

Le masse di `orichalcum` (il set `bricks.steampunk` del seme) erano officine di 3 × 3 e 3 × 4 vani staccate, una sola sul lotto di un
luogo; l'autore le vuole «diverse»: case a schiera, il metallo dappertutto, i tubi, le ciminiere industriali, e poi lo stile della Londra
vittoriana (case strette e alte a schiera, mattone e intonaco con le travi a vista, la bottega con la vetrina e l’insegna, cupole di rame con
la lanterna, tetti d'ardesia con gli abbaini, orologi, ingranaggi, lampioni a gas, la luce calda delle finestre).

Due cose non si potevano col seme soltanto. Una casa stretta, due vani di fronte, non ha nel set una stanza da mettere davanti al
pianerottolo del nucleo (la porta del nucleo e due muri: il fianco e la facciata) né fra il nucleo e il muro di confine (due muri opposti).
E l'aspetto di una facciata e di un tetto è dei due passi del kernel (D2 A di T568: un programma per ambientazione, nel kernel, mai in un
tassello): orologi, ingranaggi, tubi, ciminiere di ferro e lanterne non c'erano.

## Decisione

1. **Il set** (`tools/bricks/builders.ts`, il kit dello steampunk): le stanze delle case strette (`porta-testa`, `stanza-stretta`,
   `stanza-fondo`, `ingresso-stretto`, `narrow`), il terrazzino col bordo di ferro (montanti e corrimano d'ottone al posto del parapetto,
   `edge: iron`; il coperchio del torrino del ferro del terrazzo), il ponte ad arco di ferro battuto (impalcato di lamiera, l'arco
   d'ottone sopra le ringhiere, `bridge: iron`), sui terrazzi la caldaia di rame, la banderuola e la ciminiera di ferro al posto di antenne
   e pannelli solari. Solo lo steampunk: `neapolis` e `aurora` restano voxel per voxel.
2. **Le masse** (`tools/bricks/massings.ts`, `rowsXml`): fronti di case strette (due vani per tre, il nucleo su un fianco) sulla strada o
   sull'anello, il cortile dietro: la coppia, la schiera di tre, la torre d'angolo in fondo a una casa, due case gemelle divise da un
   vicolo coi loro terrazzi (il ponte). Due case accostate hanno sempre altezze diverse (da due a quattro piani): sono due edifici, mai una
   casa sola di due nuclei. La torre d'angolo al più una per complesso (il primo fronte), l'accento; le scale d'emergenza di ferro dal
   cortile a una porta del primo piano (una sul lotto, tre sul blocco); il torrino su metà dei nuclei (la casa ha il terrazzino); poi i
   ponti di ferro fra due terrazzi alla stessa quota attraverso un vicolo o una strada. In una `one` della semantica del contratto il `p`
   non pesa: il peso di un fronte è quante maniere ha di stare (le altezze, le posizioni, le varianti della torre). Il lotto ha sei strati
   (le cupole e le ciminiere sopra quattro piani), il blocco cinque (la torre di tre piani).
3. **Le premesse** dello steampunk: da due a quattro piani, al più sedici vani, **almeno due edifici** (come neapolis, ADR-0313); le case
   ora si accostano. La sala della stazione dello steampunk, sola, è una massa a sé (`landmark`).
4. **Gli ornamenti di una tipologia** (`TypologySpec`, kernel 0.13.5, tutti facoltativi, solo aspetto, assenti nessuno):
   - `clock`: il quadrante d'orologio sull'ultimo piano di ogni facciata, sull'asse della campata di mezzo al posto della sua finestra, il
     quadrante di vetro opalino nel muro (la coerenza lo legge come una finestra: le finestre restano una sopra l'altra), la ghiera e il
     mozzo d'ottone, le ore e le lancette;
   - `gears`: ingranaggi e volani d'ottone sul muro fra due finestre, sullo spigolo fra due campate, su circa due spigoli su cinque;
   - `pipes`: tubi di rame che escono dal muro fra due finestre, salgono davanti alla facciata un piano, a volte corrono sopra le finestre
     fino al posto seguente, e rientrano; le flange e i collari d'ottone;
   - `stacks`: le ciminiere di ferro (0-3) attraverso un tetto a falde o a padiglione, tonde, alte, un anello di rame ogni cinque voxel;
   - `lantern`: la lanterna sulla cupola, il tamburo di montanti d'ottone e vetri, il cappello, il pinnacolo;
   - `palette.glass`: il vetro delle finestre di una tipologia (la luce calda), assente quello di sempre; sempre chiamato «vetro».
   La facciata li dispone (`clockOf`, `layGears`, `layPipes`) e il programma delle facciate li tiene come lettere sue (`O` `Q` `Y`); i tetti
   li fanno crescere nel programma dei tetti (le ciminiere di ferro, `s` `r`) o sulla corona della cupola (`crownLantern`). **Mai davanti a
   chi cammina**: nessun ornamento al pian terreno, né davanti a un pavimento dove sta un corpo (un pianerottolo, un terrazzo, un ponte), né
   sopra una porta; il graticcio di una tipologia con le botteghe parte dal primo piano (le travi a vista sopra la bottega di mattoni).
   I controlli: `typologiesErrors` (la forma), `typologyErrors` (la lanterna solo su una cupola, le ciminiere di ferro mai sulla cupola,
   l'ottone di orologi e ingranaggi si legge sul muro, il vetro non è una sfumatura del muro). Il Concilio li può scrivere (lo schema delle
   forme e della tavolozza, `src/kernel/agents/quarters.ts`).
5. **Le tipologie dello steampunk**: la casa a schiera di mattoni rosso-bruni (tubi), la casa d'intonaco color sabbia con le travi sopra la
   bottega di mattoni, l'officina di mattoni scuri e ferro (vetrate, orologio, ingranaggi, tubi, due ciminiere di ferro), l'albergo di
   mattoni gialli e ghisa, la torre d'angolo di pietra chiara (cupola di rame con la lanterna, orologi, ingranaggi); tetti d'ardesia con gli
   abbaini, finestre ad arco cerchiate d'ottone, il vetro caldo `e9b955`. I quartieri: le fabbriche, i viali delle botteghe.

## Conseguenze

- I complessi di `neapolis` e `aurora` sono gli stessi voxel per voxel e la stessa tavolozza (`COMPLEX_VERSION` non cambia): gli ornamenti
  entrano nella tavolozza solo dove la tipologia li ha. Quelli di `orichalcum` cambiano col modulo (la sua impronta è nella chiave della
  forma).
- Le masse del seme si tessono al loro seme ai sei semi del collaudo (`tests/massing.test.ts`), col cammino del kernel; i muri di confine
  fra due case di una schiera sono interi (il controllo `crossings` di `tests/complex.test.ts` ora cerca un varco vero, non due stanze
  accostate); i ponti si attraversano e ogni scala d'emergenza ha la sua porta (`tests/orichalcum.test.ts`).
- I test delle masse fragili (T617, T618) che usavano lo steampunk tolgono la premessa nuova dei due edifici: lì la massa cade per l'onda.
- Il fumo delle ciminiere non c'è: il fumo del gioco esce dalle entità che bruciano (ADR-0255), non dalle forme; un task suo.
- Kernel 0.13.5: il contratto non cambia (campi facoltativi).
