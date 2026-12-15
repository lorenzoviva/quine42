# ADR-0370 — Il foglio idrografico: l'acqua del mondo decisa a bacini, prima dei luoghi

Data: 2026-12-15 · Stato: accettato (task T701 del backlog, I1 dello studio [`idrografia.md`](../design/idrografia.md); risposte dell'autore
del 15/12 in [`domande/T698.md`](../pipeline/domande/T698.md): D1 B, D2 A, D3 A senza sentiero, D4 A, D5 A) · Completa: ADR-0256 (il rilievo
vero), ADR-0229 (l'arcipelago), ADR-0236 (i pianeti), ADR-0250 (regola 10), ADR-0103 (i percorsi ammessi), ADR-0342 (la direzione: l'IA scrive
la libreria, il kernel compone il mondo)

## Contesto

Oggi un fiume è una linea di livello di un rumore del generatore: non ha sorgente né foce, gira in anelli, si spezza da sé e lo spezzano i
programmi degli ambienti, nel rilievo vero sale sui massicci; gli stagni non stanno nelle conche (studio T698, § 2). Lo studio propone uno
strato nuovo della catena delle scale, **2a, l'idrografia**, fra la carta del mondo e il terreno dei luoghi: un foglio di 48 × 48 luoghi
inondato dal mare, con la portata dal clima, e a ogni luogo i suoi fronti d'acqua. La catena è di otto task (I1-I8); questo è il primo, **il
foglio nel kernel, puro**: niente nel gioco lo usa ancora e nessun universo cambia.

Il prototipo del laboratorio (`lab/idrografia/bacini.ts`) reggeva i criteri sui fogli provati, ma portandolo nel kernel sono venuti fuori
quattro punti in cui non bastava:

- **i livelli erano una toppa**: un lago più profondo del suo tetto si abbassava e il fiume a valle prendeva «il minimo con ciò che sta a
  monte»; le celle della conca prosciugata restavano al livello dell'orlo, sopra il loro suolo, e un fiume che vi scendeva correva per aria
  e cadeva nel lago; un fiume tagliato poteva entrare in un lago più alto di lui (il controllo guardava solo le celle di uno stesso fiume);
- **i laghi versavano da più celle**: la portata si divideva fra le uscite di un orlo a un livello solo, e l'evaporazione di un lago
  contava solo sulle celle attraversate dall'acqua: quasi nessun lago risultava salato, e uno salato restava pieno fino all'orlo meno uno;
- **le coste erano laghi**: una cella di terra con qualche casella di mare aveva il livello del fondale, e l'inondazione ne faceva una conca;
- **i fogli dopo il primo** e **il campione nel kernel** erano descritti, non fatti: il campione del laboratorio costava 16 s a foglio nel
  rilievo vero (ogni casella in Lua) e approssimava le isole su una casella per cella.

## Decisione

1. **Due file puri**: `src/kernel/hydro.ts` (premesse, cornice, inondazione, laghi, portata, fiumi, fronti, foglio su disco) e
   `src/kernel/hydrosample.ts` (il campione). Niente legge un luogo né ciò che è caricato: uno strato della catena riceve da sopra e dal
   seme. Il kernel dà solo la sorgente del campione (`Kernel.hydroSource(fascia)`) e le premesse (`Kernel.hydroPremises(fascia)`); niente
   nel gioco li chiama ancora. I dettagli sono in [`architettura/idrografia.md`](../architettura/idrografia.md).
2. **I livelli sono sempre quelli di un'inondazione**. Ciò che deve stare più in basso di quanto l'inondazione dà si **scava nel suolo che
   l'inondazione legge e si inonda di nuovo** (al più 16 passate): un lago oltre la profondità o la larghezza delle premesse, un fiume che
   entra più in basso della terra che trova, una conca contro un muro. «Nessun livello sale a valle» è così una proprietà della
   costruzione, non un controllo a posteriori; il letto scavato si legge (`cut`), ed è la gola dello studio. I livelli sono interi (quelli
   del rilievo) e il piccolo rilievo del seme sta sotto mezzo livello: ordina le piane, non scavalca un dislivello vero.
3. **Un lago è un'acqua sola**: versa da una cella (l'albero dentro di lui si rifà verso quella) e il suo bilancio si fa insieme. Un lago
   da cui esce meno di una cella di pioggia **non versa**: sta alto quanto ciò che arriva lo tiene, dal fondo in su, e diventa la fine del
   suo bacino come il mare; dove non arriva niente la conca resta asciutta. Un lago non è più largo di `lakeArea` (una premessa nuova, 200
   celle di riferimento): una piana chiusa da massicci non diventa un mare interno nemmeno quando è bassa.
4. **I laghi di pianura** (D2 A): nei mondi collinari il seme scava ogni tanto una conca dove un fiume attraversa una piana, quanto spesso
   lo dicono le premesse (`plainLakes`); l'inondazione la riempie e il fiume la attraversa. Il rilievo vero non ne ha.
5. **Un fiume che esce resta fiume finché porta mezzo ruscello**: senza questa soglia un fiume attorno alla portata di un ruscello sarebbe
   una fila di spezzoni. Sotto, si secca; il letto asciutto resta dove le premesse lo dicono (`dryBeds`).
6. **I legami non passano per l'angolo di quattro luoghi**: ogni legame fra due luoghi attraversa un lato solo, e il **fronte** è funzione
   di quel legame (dove passa il lato, la larghezza, il pelo a monte), mai del luogo che chiede. I due luoghi di un lato lo hanno uguale in
   ogni ordine. `frontAt` tiene il fronte dentro il lato e, se si dicono i varchi del luogo, fuori dal varco.
7. **I fogli dopo il primo prendono come fissi i fronti dei vicini scritti**: i fiumi che ne escono entrano dove sono usciti, con la loro
   portata e il loro pelo; il lato verso un foglio scritto è chiuso, e niente di nuovo entra in ciò che è scritto. Dipende dall'ordine in
   cui il mondo si esplora: è ammesso perché è deciso una volta e scritto (studio, § 4.1).
8. **I muri**: il visto (D1 B), i lati chiusi e **la partenza della fascia**, che il kernel tiene sgombra (le celle attorno all'origine).
   Sulle celle accanto a un muro l'acqua non sta sopra il suolo: nessun lago contro il visto, contro un foglio scritto, sulla partenza.
9. **Il campione legge il generatore con due funzioni nuove, facoltative**: `sample_relief` (il livello più basso della terra di ogni
   cella di una riga, su nove punti) e `sample_climate` (l'umidità e il mare aperto), nel generatore del seme
   (`universe/modules/world.terrain/logic.lua`). Un generatore che non le ha, o che risponde ciò che non è una riga, si legge per la via
   lenta (il rilievo del kernel casella per casella, la bozza luogo per luogo) e, se ha risposto male, alza un guasto. Le isole si leggono
   sempre dal rilievo del kernel: sono sue. Le righe non contano e non estraggono, come i campioni del globo di un pianeta.
10. **Il foglio si scrive in `world/hydro/<fascia>_<i>_<j>.json`** e si legge **senza fidarsi**: `parseSheet` tiene solo un foglio intero
    della versione, del posto e del seme chiesti, che supera `sheetErrors` (i criteri 14 e 15 e la forma). Non è fra ciò che esce a un
    client. La regola dei fronti ha la versione del foglio.
11. **Le premesse per ambientazione** (`HydroPremises`) stanno entro i tetti del kernel (`HYDRO_LIMITS`) e oggi si ricavano dalla natura
    e dal tema (`hydroPremisesOf`, `WorldTheme.hydro`): la frontiera è secca, le isole hanno la cella di tre caselle e ruscelli da bacini
    piccoli, un pianeta ha le sue dai suoi climi. La Genesi le scriverà accanto alla natura (I6).
12. **La versione**: `Z` sale (0.13.52). Gli universi della stessa `X.Y` restano buoni: il generatore del seme ha due funzioni in più e
    nessuna cambiata (un universo che non l'ha toccato lo riceve al prossimo caricamento, con la stessa bozza e lo stesso rilievo).

## Conseguenze

- **I criteri reggono** su otto semi per natura (colline, rilievo vero, arcipelago), col generatore del seme, e su mondi fatti apposta:
  nessun livello sale a valle (14), ogni fiume arriva e nasce da qualche parte, mai un anello né uno spezzone (15), i fronti sono uguali dai
  due lati, anche fra due fogli e in ogni ordine (17). I controlli dei test sono scritti fuori dal codice che fa il foglio.
- **Costa meno dello studio**: il campione 0,2-0,3 s nelle colline, 2-3 s nel rilievo vero, 3-4 s in un arcipelago (16 s nello studio);
  i bacini 15-115 ms. Il campione è a righe, perché un mondo acceso lo faccia nelle sue pause (I2 decide dove).
- **I numeri non sono quelli delle tabelle dello studio**, perché le regole sono più strette: nel rilievo vero 8-23 laghi a foglio (lo
  studio 37-39, coste comprese) e nessuno oltre 200 celle (senza il tetto, di 550-1 400 in tre semi su otto); nelle colline 4-12 laghi di
  pianura; negli arcipelaghi nessun lago (l'unico, in ogni seme, stava sulla partenza). Le misure sono in `lab/idrografia/misure/foglio-*`.
- **I fiumi di un foglio nuovo corrono a volte lungo il lato chiuso** verso un foglio scritto, e dove la terra sale possono scavare: è il
  prezzo del «niente di nuovo entra in ciò che è scritto». Non misurato quanto spesso né quanto in profondità nel rilievo vero.
- **La frontiera** coi parametri dello studio dà pochi fiumi (6-30 a foglio), pochi laghi salati (0-2) e letti asciutti rari (0-2): il
  meccanismo c'è e i test lo provano su mondi fatti apposta; i numeri sono da tarare con la Genesi (I6).
- **Il letto scavato può essere profondo**: nel rilievo vero fino a 32 livelli in un seme su otto (71 celle di gola; negli altri 0-17), e
  sull'isola di partenza di un arcipelago, che sta in una conca della sua cupola, 7-9 livelli (35 in un seme): sono le gole dello studio, e
  come si attraversano lo dice I3.
- **Il generatore del seme cambia testo** (due funzioni in più): un universo che non l'ha riscritto lo riceve al prossimo caricamento, come
  ogni file del seme, e rifà una volta i livelli di dettaglio dei suoi pianeti, la cui firma tiene il sorgente del generatore
  (`planetSignature`); la bozza, il rilievo e i luoghi restano quelli.
- **Non provato**: niente nel gioco né nel browser (nessun universo cambia); i fogli di un pianeta oltre il campione; il visto vero di un
  universo (I4: qui `blocked` e gli ingressi dei fiumi vecchi si danno a mano); un generatore riscritto da un universo vero; un foglio
  chiuso su tutti e quattro i lati; quanto pesa sul server campionare a mondo acceso.
- **Scartato**: tenere il prototipo com'era (i quattro punti del contesto); l'idrografia decisa dal solo calcolo a ogni caricamento (i
  fogli dopo il primo e il visto la rendono una scelta presa una volta); lasciar entrare l'acqua di un foglio nuovo in uno scritto (lo
  cambierebbe) o farla sparire sul lato (uno spezzone); campionare ogni casella in Lua (cinque volte più lento per lo stesso foglio nel
  99,5 % delle celle entro un livello).
