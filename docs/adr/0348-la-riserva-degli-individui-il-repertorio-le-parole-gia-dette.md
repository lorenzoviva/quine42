# ADR-0348 — La riserva degli individui, il repertorio, le parole già dette

Data: 2026-12-04 · Stato: accettato (task T664 del backlog, il passo L4 della catena di
[`docs/design/mondo-dalla-libreria.md`](../design/mondo-dalla-libreria.md) § 8, § 3.6 e § 13) · Riferimenti: ADR-0342 (la direzione), ADR-0344
(il compositore), ADR-0345 (le distribuzioni, le terre comuni), ADR-0346 (la riserva dei nomi), ADR-0347 (i ruoli delle strutture), ADR-0222 (i
modelli locali fuori dal loro mondo), ADR-0020 (la società), ADR-0192 (gli individui dichiarati dal master)

## Contesto

Un individuo nasceva solo quando un viandante gli arrivava vicino e il Narratore lo scriveva (`npc.individuate`). Senza il Concilio i luoghi che il
kernel compone (ADR-0344) non avevano nessuno, e dove la chiamata andava ai modelli locali in un mondo che non è il loro (chi paga senza crediti,
un universo che si legge soltanto, la manopola a zero) l'individuo nasceva coi nomi e le storie di Valmora, salvato come del Narratore. Le frasi
di circostanza erano sette coppie di saluti scritte nel kernel in italiano, coi nomi inseriti (`greeting`), e le risposte fisse dei modelli
locali («Tanto si torna sempre qui»), che in un altro mondo sfiorano la regola 0. Ciò che un individuo diceva a un viandante si perdeva con la
sessione (`mind.history` sta nell'ECS). L'autore (D/offline, T659 domanda 2): offline non nasce nessuno; si riusano quelli nati online, con le loro
memorie, frasi scritte dall'IA o parole già dette, mai nomi casuali; i tipi senza individuo dei piani già scritti restano archetipi finché il giro
del generatore non dà loro un individuo, e nei luoghi nuovi il compositore non posa mai un tipo senza individuo.

## Decisione

1. **La riserva** sta nel registro, `world/people.json → reserve` (`src/kernel/npc/society.ts`, `readReserve`): nuclei `{ region?, fits?, world,
   members }`, due-quattro individui legati fra loro (una famiglia, una bottega), interi come all'individuazione (nome, tipo, mestiere, storia,
   persona, aspetto, giornata, carattere) e senza un posto. `region` l'id di una regione dell'atlante (assente: le terre comuni), `fits` un ruolo di
   un edificio o un ambiente (ADR-0345), `world` il titolo della bibbia per cui è scritto. Si legge senza fidarsi: un membro senza nome o tipo resta
   fuori, i legami solo dentro il nucleo. La riserva non esce al client (`publicFiles` taglia `people.json` ai campi nominati, regola 8f).
2. **I controlli** (`reserveErrors`, `src/kernel/npc/reserve.ts`, regola 2): ogni membro di un tipo di abitante del mondo (un modulo con la
   `persona`), un nome che non somiglia a nessun nome scritto (persone, regioni, pianeti, la riserva dei nomi, gli altri del nucleo e della
   risposta: `similarNames`), almeno quattro righe di repertorio, niente oltre la quarta parete; ognuno legato a un altro del nucleo, i legami resi
   coerenti nei due versi (`repairSociety`).
3. **Il repertorio**: ogni individuo ha `repertoire`, righe corte sue `{ on, text }` per occasione (`greet`, `work`, `rest`, `bye`, `busy`), al più
   dodici. Lo scrive il Narratore con l'individuo nella stessa chiamata, nella riserva e anche in `npc.individuate` (il campo `lines` dello schema).
   Il kernel dice una riga intera e non la cambia: niente nomi inseriti.
4. **La Genesi la scrive** (`Kernel.drawGenesisPeople`, `genesis.people`, una riga del censimento, non regolabile come ogni compito della
   Genesi; una carta della Genesi), dopo che la Fucina ha fatto i tipi di abitante: una chiamata per regione dell'atlante (due o tre nuclei per una
   regione abitata, uno altrimenti, `nucleiWanted`) e una per le terre comuni (due), quattro alla volta; ciò che non regge torna una volta col
   motivo. La riserva è del mondo e si scrive intera. Solo col Concilio: i modelli locali fuori dal loro mondo non scrivono nessuno. I modelli
   locali rispondono con nuclei di nessun mondo in particolare. L'arricchimento (L7) la terrà sopra il bisogno.
5. **Il compositore posa un nucleo una volta** (`Kernel.peopleComposed`, `drawNucleus`): un luogo composto abitato (il suo ambiente un abitato,
   `settles`, o la struttura del suo lotto più grande di un ruolo dove si vive o si lavora: `dwelling`, `shop`, `craft`, `inn`, `farm`, `harbour`)
   prende, col seme del luogo, un nucleo della riserva della sua terra (la sua regione se l'ambiente è quello della regione, altrimenti le terre
   comuni): prima quelli che stanno al suo ambiente o ai ruoli delle sue strutture, poi quelli generici, mai uno pensato per altro. I suoi
   individui sono personaggi del piano marcati col loro nome (`individual`, come i dichiarati del master: né il tetto della varietà né la manopola
   delle persone li toglie) ed entrano nel registro con l'origine del loro personaggio e il nome del luogo (`settleNucleus`); il nucleo esce dalla
   riserva. Un piano composto che non si salva rende il nucleo (`unsettleNucleus`). Finita la riserva non nasce nessuno.
6. **Chi posa controlla che sia di questo mondo** (`foreignNucleus`, lo studio § 3.6): un nucleo scritto per un'altra bibbia, o con un individuo di
   un tipo che il mondo non ha (l'`npc.villager` dei modelli locali, gli ingegneri di un mondo che la cartella aveva prima), non è mai posato.
7. **Le terre comuni senza gente**: fuori dalle regioni un abitato entra nel sorteggio dell'ambiente solo se la riserva ha gente per le terre
   comuni (`ComposeInput.peopled`); senza, nasce campagna, salvo all'inizio e in un mondo che non ha altro. In una regione abitata le case
   restano chiuse finché l'arricchimento non scrive chi ci vive.
8. **Senza il Concilio** (`Kernel.councilAbsent(task, chi)`): la chiamata non arriverebbe a nessun modello di questo mondo (i modelli locali fuori
   dal loro mondo, oppure una chiamata che va ai locali, per la sola lettura, la manopola del compito a zero o chi paga senza crediti, in un mondo
   che non è il loro). Allora nessuna individuazione (il personaggio resta il suo archetipo, nulla si scrive, nessun oggetto nuovo per ciò che
   porta), nessun dialogo fra individui (`npc.dialogue`), e **«Parla»** non apre il campo di testo: dà una riga del repertorio adatta al momento
   (a riposo la sera o nel sonno, al lavoro quando il gesto è d'un mestiere, un saluto, ogni tanto un congedo; `pickLine`), o una delle parole già
   dette a quel viandante; chi non ha niente di suo fa un cenno. In molti la finestra si apre sul client sottile e il server risponde con la riga.
   Nel mondo dei modelli locali (il seme) i locali sono il suo Concilio e niente cambia. La parte che una manopola sopra zero razione resta com'era
   (L6 la porta nel predicato).
9. **Le parole già dette**: le battute che un individuo dice a un viandante col Concilio stanno nel registro coi ricordi (`said`, le ultime
   otto, `rememberSaid`); una sessione nuova apre la conversazione con loro, e senza il Concilio «Parla» può ridirne una.
10. **Escono dai mondi i saluti del kernel** (`greeting` non c'è più): due legati che si incontrano si salutano ciascuno con una riga del suo
    repertorio, e chi non ne ha non dice niente. Le risposte dei modelli locali a «Parla» non arrivano più a un mondo che non è il loro.

## Alternative scartate

- **Individui coi nomi del kernel offline** (un sorteggio di nomi e mestieri): è il «mai nomi casuali» dell'autore, e un nome inventato oggi è
  un individuo che domani il Narratore non conosce.
- **Una chiamata per individuo nella riserva**: un nucleo scritto insieme ha legami veri e costa meno di tre chiamate.
- **Il nucleo segnato nella riserva col luogo (`at`), come i nomi**: un individuo vive nel registro, con i ricordi e la giornata; tenerlo in due
  posti del file vorrebbe dire due verità. Posato, esce.
- **Posare i nuclei anche nei luoghi del Cartografo**: è la via sola di L9; finché c'è il Cartografo, gli individui dei suoi luoghi li fa
  l'individuazione.
- **Dare un individuo della riserva ai tipi senza individuo dei piani già scritti**: l'autore ha scelto che restino archetipi fino al giro del
  generatore (domanda 2 di T659).
- **Il repertorio come frasi del kernel con i nomi inseriti** (i saluti di prima): parole che non sono del mondo e che il mondo non ha scritto.

## Conseguenze

- Gli universi di oggi non hanno la riserva: offline i luoghi composti restano senza persone e le terre comuni senza abitati, finché il giro del
  generatore (L11) o l'arricchimento (L7) non la scrive; gli individui già nati non hanno repertorio e senza il Concilio fanno un cenno, finché il
  giro non glielo scrive.
- `npc.individuate` chiede anche il repertorio: qualche centinaio di token in più a individuo.
- Un mondo nuovo con la Genesi ha 15-25 nuclei (una chiamata per regione), che offline popolano i primi luoghi abitati che il kernel compone.
- La riga del censimento è la 70; il compito sta fra quelli della carta della Genesi.
- Kernel 0.13.31: campi facoltativi in più nel registro (`reserve`, `repertoire`, `said`), gli universi restano buoni. Sicurezza: nessuna
  superficie nuova (nessuna rotta, nessuna API Lua, nessun campo nuovo al client: la riserva, il repertorio e le parole dette stanno in
  `world/people.json`, che al client esce tagliato ai campi nominati).
