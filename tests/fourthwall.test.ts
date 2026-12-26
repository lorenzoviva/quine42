import { describe, expect, it } from 'vitest';
import { bibleBreaks, cleanBible, COUNCIL_PRINCIPLES, metaBreak } from '../src/kernel/fourthwall';
import { Council, readBible, type Bible } from '../src/kernel/agents/council';
import { bundledFiles } from '../src/kernel/bundle';
import { readPlots, PLOTS_FILE, writePlots, type Plot } from '../src/kernel/npc/plots';
import type { AiModels, TextCall } from '../src/kernel/ai/models';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';

const boot = () => Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });

// The author's analysis (docs/userchats/to-do-2026-10-22.md, «Incoerenze personaggi e trame»).
const ANALYSIS = [
  'Alcuni anziani sussurrano che tornare sempre in piazza sia un dono di benevolenza per non far perdere nessuno nella vastità del mondo.',
  'Circola voce che il Re Muto, che riposa sotto le acque del lago, osservi ogni viandante attraverso il riflesso della luna.',
  'Nessun viandante è mai riuscito a superare il confine del bosco senza tornare sui suoi passi.',
  'Scava freneticamente vicino a un simbolo luminoso che sembra cambiare forma.',
];

const plot = (titolo: string, cosa: string): Plot => ({
  id: `trama-${titolo}`,
  title: titolo,
  mystery: 'un segreto di famiglia',
  involved: ['Fiocco'],
  beats: [{ day: 0, moment: 'morning', who: 'Fiocco', where: 'square', what: cosa }],
  start: 0,
  state: 'active',
});

describe('the fourth wall', () => {
  it('catches the hints of the analysis: back to the square, someone watching, borders, other glowing signs', () => {
    for (const t of ANALYSIS) expect(metaBreak(t), t).toBeTruthy();
    for (const t of ['Chi cammina troppo a lungo si ritrova in piazza.', 'Le lettere luminose affiorano dopo la pioggia.', 'Un confine invalicabile chiude la valle.', 'Il mondo si ripete ogni notte.'])
      expect(metaBreak(t), t).toBeTruthy();
  });

  it('leaves the life of the world alone', () => {
    for (const t of [
      'La sera torna in piazza a chiacchierare con le comari.',
      'Conserverà il pane per l’inverno; la guardia osserva il viandante con sospetto.',
      'Raccoglie le rune e le vende al mercato; dice che la luce del segno è più forte d’inverno.',
      'Supera il confine del regno con un carro di lana.',
    ])
      expect(metaBreak(t), t).toBeUndefined();
  });

  it('the principles name the hints and forbid doubles of the runes; they go with every request', async () => {
    for (const s of ['always comes back to the square', 'watches every wanderer', 'cannot be crossed', 'glowing symbol', 'No doubles']) expect(COUNCIL_PRINCIPLES).toContain(s);
    const systems: string[] = [];
    const models = { text: async (r: TextCall) => (systems.push(r.system ?? ''), '{}') } as unknown as AiModels;
    const c = new Council(models, () => ({ files: bundledFiles, palette: {}, catalog: [] }));
    for (const agent of ['narrator', 'arbiter', 'cartographer', 'liaison'] as const) await c.ask(agent, 'prova', 'una prova', { type: 'OBJECT' });
    for (const system of systems) expect(system).toContain('No doubles of the elements of the game');
    // The Language block follows the principles (T310): the world of the seed speaks Italian.
    for (const system of systems) expect(system).toContain('## Language of the world: Italian (it)');
    expect(systems).toHaveLength(4);
  });

  it('the seed tells no legend of the game: theme, bible, people, the Genesis', () => {
    expect(metaBreak(bundledFiles['prompts/theme.md'])).toBeUndefined();
    expect(bundledFiles['prompts/theme.md']).not.toMatch(/mistero|in piazza/);
    expect(bibleBreaks(readBible(bundledFiles)!)).toEqual([]);
    expect(bundledFiles['prompts/agents/narrator.md']).not.toMatch(/la strada che riporta in piazza/);
    for (const [path, text] of Object.entries(bundledFiles)) {
      if (!path.endsWith('manifest.json')) continue;
      const m = JSON.parse(text);
      // What the people of the world meet (systems are the kernel's, outside the world).
      if (m.kind !== 'entity' && m.kind !== 'item') continue;
      expect(metaBreak(`${m.name} ${m.description ?? ''} ${m.persona ?? ''} ${m.lore ?? ''}`), path).toBeUndefined();
    }
  });

  it('a word with two lives is read with its sentence: the programme of the radio is of the world, the program that runs is not (T818)', () => {
    // The true answers of the three Geneses of T743 the filter sent back or left out: a town of the nineties, a kingdom, a baker.
    const world = [
      'Qui si guarda la televisione e si ascolta Radio Lerno, dove ogni sera va in onda Ciok Ciok, il programma di notizie e chiacchiere di quartiere più seguito della città.',
      'Radio Ciok Ciok trasmette dal quartiere di Ponte Rosso: dediche, canzoni, notizie del traffico e un programma del venerdì sera in cui gli ascoltatori telefonano per raccontare le loro storie.',
      'Fanno il pane col sale degli altri, e prestano a chi non può rendere.',
      'Il programma della festa è appeso alla porta della chiesa.',
      'Si alza il sipario: il programma del teatro prevede due commedie.',
      'Il sindaco ha un programma di quattro pagine e nessuno l’ha letto.',
      'Hai programmi per domenica? In programma c’è la corsa dei sacchi.',
      'Prima o poi si renderà conto di avere torto, e renderlo felice sarà facile.',
    ];
    for (const t of world) expect(metaBreak(t), t).toBeUndefined();
    const meta: Array<[string, string]> = [
      ['Il mondo è un programma.', 'programma'],
      ['Siamo tutti programmi.', 'programmi'],
      ['Vive dentro un programma, e lo sa.', 'programma'],
      ['Un vecchio programma lo controlla.', 'programma'],
      ['La festa è finita, ma il programma che si esegue sotto la piazza continua.', 'programma'],
      ['Alla radio lo dicono piano: il mondo è solo un programma.', 'programma'],
      ['Il programma che regge il regno si è fermato durante la sagra.', 'programma'],
      ['Il teatro intero è un programma scritto in codice.', 'programma'],
      // The sentence decides, not the text: the radio of the first says nothing of the second.
      ['La radio canta. Un programma muove gli alberi.', 'programma'],
      ['La collina è un render del cielo.', 'render'],
      ['Aspettano il rendering della valle.', 'rendering'],
    ];
    for (const [t, word] of meta) expect(metaBreak(t), t).toBe(word);
    const b: Bible = { title: 'Borgoleone', tone: 'vivo', summary: world[0], places: [], characters: [], facts: [world[1], meta[0][0]], mysteries: [] };
    expect(bibleBreaks(b)).toHaveLength(1);
    expect(cleanBible(b).facts).toEqual([world[1]]);
  });

  it('a bible is cleaned of what breaks the wall, line by line', () => {
    const b: Bible = { title: 'Valmora', tone: 'quieto', summary: 'un regno', places: ['Piazza'], characters: ['Bastiano — fornaio'], facts: [ANALYSIS[2], 'Il mercato è il martedì.'], mysteries: [ANALYSIS[0], ANALYSIS[1], 'Il lago canta.'], cracks: ['il mondo si riavvia'] };
    expect(bibleBreaks(b)).toHaveLength(3);
    const clean = cleanBible(b);
    expect(clean.facts).toEqual(['Il mercato è il martedì.']);
    expect(clean.mysteries).toEqual(['Il lago canta.']);
    expect(clean.cracks).toBeUndefined();
    expect(bibleBreaks(clean)).toEqual([]);
  });

  it('the review cleans the bible and drops the plots that break it, also in universes reviewed before', async () => {
    const k = await boot();
    const bible = readBible(k.repo.working)!;
    k.repo.write('world/bible.json', JSON.stringify({ ...bible, fatti: [...bible.facts, ANALYSIS[2]], misteri: [...(bible.mysteries ?? []), ANALYSIS[0], ANALYSIS[1]] }, null, 2) + '\n');
    k.repo.write(PLOTS_FILE, writePlots([plot('Il Ciclo delle Lettere Dimenticate', ANALYSIS[3]), plot('Il pane rubato', 'Cerca chi ha rubato il pane del forno.')]));
    // Reviewed under the old principles: reviewed again.
    k.repo.write('world/rules.json', JSON.stringify({ regole: [{ chiave: 'revisione|quarta-parete', testo: 'revisione della quarta parete', possibile: true }] }) + '\n');
    k.applyFiles({ ...k.repo.working });
    const gone = await k.reviewFourthWall();
    expect(gone).toEqual(['trama «Il Ciclo delle Lettere Dimenticate»']);
    expect(readPlots(k.files).map((p) => p.title)).toEqual(['Il pane rubato']);
    expect(bibleBreaks(readBible(k.files)!)).toEqual([]);
    expect(readBible(k.files)!.mysteries).toEqual(bible.mysteries);
    expect(await k.reviewFourthWall()).toEqual([]);
  });
});
