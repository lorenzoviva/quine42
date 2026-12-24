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

export const requestOf = (id: string): BenchRequest => {
  const r = REQUESTS.find((x) => x.id === id);
  if (!r) throw new Error(`richiesta sconosciuta «${id}»: ${REQUESTS.map((x) => x.id).join(', ')}`);
  return r;
};
