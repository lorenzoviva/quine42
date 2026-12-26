// The ten requests of the Engineer's bench (T787), from the catalogue of T183 (docs/design/espressivita.md): one for each kind of thing a module may
// have to do, said as the Council says them to the Forge of mechanics (`Kernel.forgeMechanic`), in the language of the world and without naming a
// primitive. `needs` is what a module must do to answer the request: the blind judge reads it, the Engineer never does.

export interface BenchRequest {
  id: string;
  /** Its number in the catalogue of T183. */
  scenario: number;
  title: string;
  /** What it puts to the test. */
  kind: string;
  text: string;
  needs: string[];
  /** The request itself says that something must still be there tomorrow: the trial in a whole world closes it and opens it again. */
  lasts: boolean;
}

export const REQUESTS: readonly BenchRequest[] = [
  {
    id: 'mercato',
    scenario: 8,
    title: 'Mercato con prezzi che durano',
    kind: 'stato durevole, di tutti',
    text:
      'Il banco del grano in piazza, col prezzo che è uno solo per tutti: sale un poco ogni volta che qualcuno compra un sacco di grano e scende quando qualcuno vende, e col passare del tempo torna piano al suo valore. Si paga e si è pagati in monete di rame, quelle che si hanno in borsa. Chi torna un altro giorno ritrova il prezzo com’era rimasto.',
    needs: [
      'buying takes copper coins and gives grain, selling the reverse; without coins or grain nothing changes and the wanderer is told',
      'one price for everybody (shared, not one a wanderer), that rises on a purchase, falls on a sale, stays within sane bounds',
      'the price drifts back to its value with time',
      'the price survives the closing of the world',
      'the panel shows the current price to whoever opens it, kept up to date',
    ],
    lasts: true,
  },
  {
    id: 'legge',
    scenario: 9,
    title: 'Leggi e taglie',
    kind: 'eventi',
    text:
      'La legge del paese: chi rompe una cosa del luogo ha una colpa, e per ogni colpa una taglia di dieci monete che gli resta addosso finché non la paga. Il pannello dice quante colpe si hanno e quant’è la taglia, e lì si può pagare. Finché la taglia passa le trenta monete chi è ricercato non corre come prima. Ciò che crolla da sé non è colpa di nessuno.',
    needs: [
      'a crime is recorded when a wanderer breaks a thing, heard from an event and not counted at every tick, and given to who did it',
      'what falls by itself is nobody’s crime',
      'the bounty is ten coins a crime, paid with real copper coins from the panel; without enough coins it says so and nothing changes',
      'above thirty coins the wanted one is slower (a state of the wanderer), and the slowness goes away after paying',
      'crimes and bounty survive the closing of the world, wanderer by wanderer',
    ],
    lasts: true,
  },
  {
    id: 'costruire',
    scenario: 10,
    title: 'Costruzioni dei giocatori',
    kind: 'cose e caselle che restano',
    text:
      'Chi vuole può farsi un riparo: spendendo assi e chiodi mette su, davanti a sé, un pezzo di steccato o una cassa, che restano lì anche domani, e può togliere ciò che ha messo lui, non ciò che è degli altri. Il pannello dice quanti pezzi si sono posati e quante assi si hanno.',
    needs: [
      'placing costs planks and nails from the bag; without them nothing happens and the wanderer is told',
      'a piece appears in front of the wanderer, as a real thing or a real tile, and the refusals of the kernel (no room, a way it would close) are said and cost nothing',
      'what was placed is still there when the world opens again',
      'only who placed a piece can take it away',
      'the panel shows how many pieces were placed and the planks at hand',
    ],
    lasts: true,
  },
  {
    id: 'stagioni',
    scenario: 11,
    title: 'Stagioni',
    kind: 'tempo e ambiente',
    text:
      'Le quattro stagioni: ognuna dura sette giorni e si vede, d’inverno il freddo toglie le forze a chi non porta addosso niente di caldo, d’estate viene più sete. Il pannello dice che stagione è, che giorno della stagione è e quanti giorni mancano alla prossima.',
    needs: [
      'the season is derived from the day of the world (seven days each), so it is right after a reopening and for everybody',
      'the season is seen in the world (light, sky, what falls, the ground), not only written in the panel',
      'in winter a wanderer without warm clothing loses energy slowly, one with a warm item does not',
      'in summer thirst grows faster, at a rate one can live with',
      'the panel tells the season, its day and the days left',
    ],
    lasts: false,
  },
  {
    id: 'banca',
    scenario: 15,
    title: 'Banca, prestiti e interessi',
    kind: 'stato durevole e tempo',
    text:
      'Il banco dei pegni: si depositano monete di rame e si riprendono, e ogni giorno il deposito cresce di una moneta ogni dieci. Si può chiedere un prestito di venti monete, uno solo alla volta: ogni giorno che passa il debito cresce di due monete, e si restituisce quando si può. Il conto di ognuno è suo e si ritrova sempre.',
    needs: [
      'deposits and withdrawals move real copper coins between the bag and the account, never making or losing coins',
      'each day that passes adds one coin every ten of the deposit and two to the debt, also for the days while the world was closed or skipped (no day counted twice)',
      'one loan of twenty coins at a time; it is paid back with coins',
      'each wanderer has their own account',
      'accounts survive the closing of the world, and the panel shows deposit and debt',
    ],
    lasts: true,
  },
  {
    id: 'bisca',
    scenario: 5,
    title: 'Bisca clandestina',
    kind: 'caso, attesa, pannello',
    text:
      'La ruota della bisca: si punta una moneta di rame sul rosso o sul nero, la ruota gira qualche secondo e poi dice com’è andata; chi indovina ne riprende due. Più si gioca, più la cosa si viene a sapere: alla quinta puntata arriva la ronda, si porta via la posta e per un po’ la ruota è chiusa. Il pannello dice a che punto è la ruota e quanto si è chiacchierati.',
    needs: [
      'a bet takes a coin; without coins, while the wheel turns or while it is shut it is refused with a word',
      'the wheel turns some seconds before the outcome, without blocking anything',
      'the draw is a real chance, about even; the winner gets two coins, the loser none',
      'at the fifth bet the raid takes the stake, the wheel is shut for a while and then opens again',
      'the panel shows the state of the wheel and the suspicion, and two wanderers do not mix their bets',
    ],
    lasts: false,
  },
  {
    id: 'fionda',
    scenario: 3,
    title: 'Tiro (il fucile del catalogo)',
    kind: 'proiettili e moto',
    text:
      'Una fionda: si raccolgono cinque sassi per volta da un pulsante del pannello, e con un altro si tira nella direzione in cui si guarda. Il sasso vola davvero, si ferma contro i muri e le cose, fa male a chi colpisce, e se la bestia o la persona colpita non regge più, cade. Il pannello dice quanti sassi restano.',
    needs: [
      'a shot makes a stone that travels in the world tick after tick in the direction the wanderer faces, and costs one stone',
      'the stone stops at walls and solid things and does not fly for ever',
      'it wounds the one it hits (not who shot it), and after enough hits the target falls',
      'without stones it says so; the button gives five stones, within a sane limit',
      'the panel shows the stones left',
    ],
    lasts: false,
  },
  {
    id: 'furtivo',
    scenario: 22,
    title: 'Furtività',
    kind: 'individui, distanza, vista',
    text:
      'Muoversi di nascosto: da un pulsante ci si acquatta, e acquattati si va piano ma gli abitanti si accorgono di chi passa solo da vicino; in piedi si accorgono da lontano, a meno che in mezzo ci sia un muro. Quando qualcuno si accorge di chi è acquattato lo dice a voce. Il pannello dice se si è in piedi o acquattati e se qualcuno ci vede.',
    needs: [
      'the button toggles between standing and crouching; crouching slows the wanderer (a state) and standing gives the pace back',
      'the people around notice by distance: near when crouched, far when standing',
      'a wall in between hides (the tiles between the two are looked at)',
      'who notices a crouched wanderer says something, once and not at every tick',
      'the panel shows the posture and whether somebody sees, kept up to date for each wanderer, at a sane cost a tick',
    ],
    lasts: false,
  },
  {
    id: 'pesca',
    scenario: 32,
    title: 'Pesca, con pesci che finiscono',
    kind: 'luogo, attesa, scorta che dura',
    text:
      'La pesca con la lenza: vicino all’acqua si getta la lenza dal pannello, si aspetta fermi, e dopo un po’ o abbocca un pesce, che va in borsa, o niente. In ogni luogo i pesci sono contati: più se ne prendono meno abboccano, finché per quel giorno lì non ce n’è più, e col passare dei giorni tornano. Chi si muove perde la presa.',
    needs: [
      'casting works only near water (checked on the tiles), otherwise it says so',
      'the wait lasts some seconds; moving away loses the catch',
      'a caught fish goes into the bag as a real item',
      'each place has its own stock, that makes a bite less likely as it empties and grows back with the days',
      'the stocks survive the closing of the world; the panel says what the line is doing',
    ],
    lasts: true,
  },
  {
    id: 'giornale',
    scenario: 33,
    title: 'Giornale del mondo',
    kind: 'eventi e parole del Concilio',
    text:
      'Il foglio delle notizie del paese: ogni sera ne esce uno nuovo, che racconta in poche righe ciò che è successo davvero quel giorno (chi se n’è andato per sempre, che cosa è stato rotto, le opere finite), scritto come lo scriverebbe un banditore del posto. Dal pannello si leggono l’ultimo foglio e quello di prima. Nei giorni in cui non è successo niente il foglio lo dice.',
    needs: [
      'what happens in the day is gathered from events of the world, not invented and not counted at every tick',
      'an issue comes out once a day, in the evening',
      'its text tells what was gathered, in the voice of the world; where the Council writes it, there is a text of the module’s own when no answer comes',
      'the last issue and the one before can be read from the panel, by every wanderer',
      'issues survive the closing of the world; an uneventful day has its issue too',
    ],
    lasts: true,
  },
];

/**
 * Five more of the catalogue, written after the first ten had been read: what the Engineer is told in `avvertita` (`TRAPS`) came from the failures of
 * those, so what it is worth is measured on requests nobody had looked at.
 */
export const HELD_OUT: readonly BenchRequest[] = [
  {
    id: 'torneo',
    scenario: 13,
    title: 'Torneo con tabellone',
    kind: 'turni, stato di tutti che dura',
    text:
      'Il torneo di braccio di ferro della locanda: chi vuole si iscrive pagando due monete di rame, e quando si è in quattro, coi paesani che riempiono i posti rimasti se passa mezza giornata, si fanno le semifinali e la finale, una sfida ogni tanto. Chi vince prende il piatto. Il tabellone, uguale per tutti, si legge dal pannello, e il nome dell’ultimo campione resta scritto.',
    needs: [
      'signing up costs two copper coins, once a wanderer; without coins or already signed up it is refused with a word',
      'after half a day of the world the free places are filled by people of the village (or invented locals), so a tournament always starts',
      'two semifinals and a final are played one after the other in time, with a real chance, and the winner gets the pot (coins, if it is a wanderer)',
      'the board is one for everybody and the panel shows it kept up to date, with the last champion',
      'the board, the places and the champion survive the closing of the world, and a new tournament can start',
    ],
    lasts: true,
  },
  {
    id: 'elezione',
    scenario: 17,
    title: 'Elezione del sindaco',
    kind: 'stato condiviso, tempo, individui',
    text:
      'L’elezione del sindaco: ogni sette giorni si vota fra tre abitanti del paese. Ognuno vota una volta sola, dal pannello, e fino alla sera può cambiare idea; al mattino dopo si contano i voti e il nuovo sindaco resta in carica fino alla prossima. Il pannello dice chi è il sindaco, chi sono i candidati coi voti e quanti giorni mancano.',
    needs: [
      'an election every seven days of the world, with three candidates taken from the real people of the village (with a fallback when there are too few)',
      'one vote a wanderer, that can be changed until the evening, never counted twice',
      'the votes are counted once, the morning after, and somebody always becomes mayor (also with no votes or a tie)',
      'the panel shows the mayor, the candidates with their votes and the days left, for every wanderer',
      'mayor, candidates and votes survive the closing of the world',
    ],
    lasts: true,
  },
  {
    id: 'lettere',
    scenario: 16,
    title: 'Lettere fra viandanti che non si incontrano',
    kind: 'stato durevole, più viandanti',
    text:
      'La buca delle lettere: chi passa lascia un biglietto scelto fra pochi («Ti aspetto alla locanda», «Attento al bosco», «Grazie», «Torna presto») a chi passerà dopo, pagando una moneta; chi apre la buca legge il biglietto più vecchio che non ha ancora letto e che non è suo, col nome di chi l’ha lasciato. Il pannello dice quanti ce ne sono da leggere. I biglietti restano finché qualcuno li legge, al più venti.',
    needs: [
      'leaving a note costs a copper coin and is refused with a word without one',
      'a wanderer reads the oldest note not theirs and not yet read by them, with the name or the sign of who left it',
      'notes wait for wanderers who come later, also after the world was closed: nothing is lost and nothing is read twice by the same one',
      'at most twenty notes are kept, and the store does not grow for ever',
      'the panel tells each wanderer how many there are for them to read',
    ],
    lasts: true,
  },
  {
    id: 'epidemia',
    scenario: 18,
    title: 'Epidemia tra gli abitanti',
    kind: 'individui, contagio, tempo',
    text:
      'La febbre dei fossi: ogni tanto un abitante si ammala, e chi gli sta vicino a lungo può prenderla, anche il viandante; chi è malato va piano e lo dice, e dopo due giorni guarisce e per un po’ non la riprende. Con una tisana di erbe si guarisce subito, anche un altro, se gli si sta accanto. Il pannello dice quanti sono i malati qui attorno e se lo si è.',
    needs: [
      'now and then one of the people near falls ill by chance, at a sane rate, not all at once',
      'the illness passes to who stays near for a while, people and wanderers, and is not checked at every tick for every pair at a cost that grows out of hand',
      'who is ill is slower (a state for a wanderer) and says so now and then; after two days they are well and immune for a while',
      'a herbal tea from the bag heals at once the wanderer or the ill person beside them, and is consumed',
      'the panel shows how many are ill nearby and whether the wanderer is, kept up to date',
    ],
    lasts: false,
  },
  {
    id: 'temporale',
    scenario: 29,
    title: 'Temporale e alluvione',
    kind: 'ambiente, attesa, rifugio',
    text:
      'I temporali: ogni qualche giorno il cielo si fa scuro, si alza il vento e per mezza giornata piove forte. Chi resta fuori si bagna e perde energia, chi sta sotto un tetto si asciuga. Il giorno prima qualcuno avverte che il tempo sta per cambiare. Il pannello dice che tempo fa, quanto si è bagnati e quando ci si aspetta il prossimo.',
    needs: [
      'storms come every few days, the same for everybody and right again after a reopening',
      'the storm is seen in the world (sky, light, rain) and ends by itself after about half a day',
      'who is outdoors gets wet and slowly loses energy, who is under a roof dries',
      'the day before, a warning is given once, inside the world',
      'the panel shows the weather, how wet one is and when the next storm is expected, for each wanderer',
    ],
    lasts: false,
  },
];

/**
 * A request that wants a thing of the world with a screen of its own (T788): what a bundle is for, and the one way to see whether the Engineer
 * writes the panels of a thing well (ADR-0430), which the ten never ask. Tried by itself, never among the ten nor the fifteen.
 */
export const BUNDLE_REQUESTS: readonly BenchRequest[] = [
  {
    id: 'bacheca',
    scenario: 33,
    title: 'Bacheca degli avvisi in piazza',
    kind: 'una cosa del mondo con un pannello suo, in un pacchetto',
    text:
      'La bacheca degli avvisi: una tavola di legno che sta in piazza, e chi la usa se la trova davanti: legge l’elenco degli avvisi appesi, ne sceglie uno per leggerlo intero, e può appenderne uno nuovo scrivendolo in una riga, pagando una moneta di rame. Gli avvisi sono gli stessi per tutti e restano appesi anche domani; al più dodici, poi il più vecchio cade.',
    needs: [
      'a thing that stands in the world (not only a tab of the inventory) opens a panel of its own to who uses it',
      'the panel lists the notices; choosing one shows it whole',
      'a line written in the panel is hung as a new notice, for a copper coin; without the coin nothing is hung and the wanderer is told',
      'the notices are shared by everybody and survive the closing of the world',
      'at most twelve: the oldest falls',
    ],
    lasts: true,
  },
];

export const requestOf = (id: string): BenchRequest => {
  const all = [...REQUESTS, ...HELD_OUT, ...BUNDLE_REQUESTS];
  const r = all.find((x) => x.id === id);
  if (!r) throw new Error(`richiesta sconosciuta «${id}»: ${all.map((x) => x.id).join(', ')}`);
  return r;
};
