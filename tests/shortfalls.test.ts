// What the Council could not do (T238, ADR-0130): a request that ends badly is one line of the report, and stays on the server.

import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { groupGaps, MAX_MISSING, readMissing, readShortfalls, shortfallReport, ShortfallLog, SHORTFALLS_FILE, type ShortfallNote } from '../src/kernel/shortfalls';
import { unknownApiCalls } from '../src/kernel/validator';
import { STORE_KEYS } from '../src/kernel/store';
import { shortfallsOnDisk } from '../tools/mancanze/leggi';

/** The offline models, but some tasks answer what the test says (or throw). */
class Scripted extends MockAiModels {
  constructor(private script: Record<string, (call: TextCall) => unknown>) {
    super();
    this.latency = 0;
  }

  override async text(call: TextCall): Promise<string> {
    const answer = this.script[call.task];
    if (!answer) return super.text(call);
    const a = answer(call);
    return typeof a === 'string' ? a : JSON.stringify(a);
  }
}

const boot = (script: Record<string, (call: TextCall) => unknown> = {}, files = bundledFiles) => Kernel.boot({ files, store: memoryStore(), ai: new Scripted(script) });

const REFUSED = { 'referente.coordinate': () => ({ risposta: 'Questo no.', incarico: 'nessuno', rifiuto: 'distruggerebbe il mondo' }) };

const NOTE: ShortfallNote = { request: 'una torre che vola', who: 'me', agent: 'engineer', task: 'forge.code', outcome: 'invalid', reason: 'funzione sconosciuta' };

describe('il registro delle mancanze', () => {
  it('una richiesta rifiutata dal Referente diventa una riga del rapporto, con chi, agente, motivo e volte', async () => {
    const k = await boot(REFUSED);
    await k.talkToAgent('liaison', 'cancella il mondo');
    await k.talkToAgent('liaison', 'Cancella  il mondo');
    expect(k.shortfalls.list()).toHaveLength(1);
    const report = shortfallReport([{ universo: 'prova', voci: k.shortfalls.list() }]);
    expect(report).toContain('| 2 | cancella il mondo | me | liaison | referente.coordinate | refusal | distruggerebbe il mondo | prova |');
  });

  it('la Fucina: il validatore che rifiuta anche l\'ultimo tentativo finisce sull\'Ingegnere', async () => {
    const k = await boot({ 'forge.code': () => ({ logic: 'questo non è lua (', note: '' }) });
    const r = await k.forgeModule('una madia di legno', 'agente', 'object', true);
    expect(r.ok).toBe(false);
    expect(k.shortfalls.list()).toEqual([expect.objectContaining({ request: 'una madia di legno', who: ['me'], agent: 'engineer', task: 'forge.concept', outcome: 'invalid', times: 1 })]);
    expect(k.shortfalls.list()[0].reason).toContain('modulo non valido');
  });

  it('la Fucina: un modello che tace dice di quale agente era la chiamata, e ciò che chiede il mondo è del mondo', async () => {
    const k = await boot({
      'forge.physics': () => {
        throw new Error('rete caduta');
      },
    });
    await k.forgeModule('un abitante', 'cartografo', 'npc');
    expect(k.shortfalls.list()).toEqual([expect.objectContaining({ who: ['comune'], agent: 'physicist', outcome: 'error', reason: 'rete caduta' })]);
  });

  it('le azioni libere: il rifiuto si conta anche quando è già una regola, il silenzio del modello è un errore', async () => {
    const k = await boot({ 'action.judge': () => ({ possibile: false, racconto: 'Non si vola.', effetti: [], ripetibile: false, etichetta: '' }) });
    const pc = k.wandererCarpet();
    const npc = k.spawnModuleEntity(k.modules.get('npc.villager')!, pc.x + 2, pc.y, undefined, 'prova');
    await k.freeAction(npc, 'volo via');
    await k.freeAction(npc, 'volo via');
    const [v] = k.shortfalls.list();
    expect(v).toMatchObject({ who: ['me'], agent: 'narrator', task: 'action.judge', outcome: 'refusal', reason: 'Non si vola.', times: 2 });

    const silent = await boot({
      'action.judge': () => {
        throw new Error('scaduta');
      },
    });
    const p2 = silent.wandererCarpet();
    await silent.freeAction(silent.spawnModuleEntity(silent.modules.get('npc.villager')!, p2.x + 2, p2.y, undefined, 'prova'), 'volo via');
    expect(silent.shortfalls.list()[0]).toMatchObject({ outcome: 'error', reason: 'scaduta' });
  });

  it('l\'Ingegnere che non ripara lascia una voce, chi è del mondo', async () => {
    const k = await boot({ 'forge.fix': () => ({ logic: 'ancora non lua (', note: '' }) });
    const f = await k.forgeModule('una madia di legno per il pane', 'agente', 'object');
    expect(f.ok).toBe(true);
    expect(await k.repairGenerated(`module:${f.id}:on_act`, 'attempt to index nil')).toBe(false);
    const [v] = k.shortfalls.list();
    expect(v).toMatchObject({ who: ['comune'], agent: 'engineer', task: 'forge.fix', outcome: 'fault' });
    expect(v.request).toContain('attempt to index nil');
  });

  it('sul ramo del master la voce va al registro del mondo, a nome del master', async () => {
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3, master: 'capo' } }, null, 2) };
    const k = await boot(REFUSED, files);
    expect(k.giveCredits('capo', 10)).toBe(true);
    const fork = await k.branchKernel({ ...k.files }, 'capo');
    await fork.talkToAgent('liaison', 'cancella il mondo');
    expect(fork.shortfalls.list()).toEqual([]);
    expect(k.shortfalls.list()).toEqual([expect.objectContaining({ request: 'cancella il mondo', who: ['capo'], outcome: 'refusal' })]);
  });

  it('il salvataggio porta le voci anche se non è cambiato altro, un rollback non le perde, un riavvio le ritrova', async () => {
    const store = memoryStore();
    const k = await Kernel.boot({ files: bundledFiles, store, ai: new Scripted(REFUSED) });
    k.tick(1 / 60);
    k.saveState();
    expect(k.repo.head().files[SHORTFALLS_FILE]).toBeUndefined();
    await k.talkToAgent('liaison', 'cancella il mondo');
    expect(k.saveState()).toBe(true);
    const saved = k.repo.head().files[SHORTFALLS_FILE]!;
    expect(readShortfalls(saved)).toHaveLength(1);
    expect(k.files[SHORTFALLS_FILE]).toBe(saved);
    expect(k.saveState()).toBe(false);

    const first = k.repo.log().at(-1)!;
    k.rollback(first.id);
    expect(k.repo.working[SHORTFALLS_FILE]).toBeUndefined();
    k.saveFile('world/style.md', '# Stile\n', true);
    expect(k.repo.head().files[SHORTFALLS_FILE]).toBe(saved);

    const again = await Kernel.boot({ files: bundledFiles, store, ai: new Scripted(REFUSED) });
    await again.talkToAgent('liaison', 'cancella il mondo');
    expect(again.shortfalls.list()[0].times).toBe(2);
  });
});

describe('ShortfallLog', () => {
  it('ciò che scrive un giocatore resta una riga e una cella', () => {
    const log = new ShortfallLog();
    log.note({ ...NOTE, request: 'a | b\n# titolo\t\u0007fine', reason: 'x'.repeat(1000) }, '2026-11-04');
    const [v] = log.list();
    expect(v.request).toBe('a | b # titolo fine');
    expect(v.reason).toHaveLength(300);
    const lines = shortfallReport([{ universo: 'u', voci: log.list() }]).split('\n');
    expect(lines.filter((l) => l.includes('# titolo'))).toEqual([expect.stringContaining('a \\| b # titolo fine')]);
  });

  it('i testi troppo lunghi e le richieste vuote', () => {
    const log = new ShortfallLog();
    log.note({ ...NOTE, request: '   ' });
    expect(log.list()).toEqual([]);
    expect(log.version).toBe(0);
    log.note({ ...NOTE, request: 'r'.repeat(500) });
    expect(log.list()[0].request).toHaveLength(200);
  });

  it('oltre il tetto se ne va la più vecchia tra le meno contate, e chi è una sola volta', () => {
    const log = new ShortfallLog();
    log.note(NOTE);
    log.note({ ...NOTE, who: 'altro' });
    log.note(NOTE);
    expect(log.list()[0].who).toEqual(['altro', 'me']);
    expect(log.list()[0].times).toBe(3);
    for (let i = 0; i < 600; i++) log.note({ ...NOTE, request: `inventata ${i}` });
    const all = log.list();
    expect(all).toHaveLength(500);
    expect(all.some((v) => v.request === NOTE.request)).toBe(true);
    expect(all.some((v) => v.request === 'inventata 0')).toBe(false);
    expect(all.some((v) => v.request === 'inventata 599')).toBe(true);
  });

  it('un file rotto o scritto a mano non rompe niente', () => {
    expect(readShortfalls('non json')).toEqual([]);
    expect(readShortfalls('{"voci":3}')).toEqual([]);
    const [v, ...rest] = readShortfalls(JSON.stringify({ voci: [null, { richiesta: 'senza esito' }, { richiesta: 'ok', esito: 'rifiuto', volte: -2, chi: [1, 'me'] }] }));
    expect(rest).toEqual([]);
    expect(v).toMatchObject({ request: 'ok', times: 1, who: ['me'] });
    const log = new ShortfallLog();
    log.note(NOTE, '2026-11-04');
    const round = new ShortfallLog();
    round.load(log.toJson());
    expect(round.toJson()).toBe(log.toJson());
  });
});

describe('il rapporto', () => {
  const dir = () => mkdtempSync(path.join(tmpdir(), 'mancanze-'));

  it('legge ogni universo sul disco, le cartelle con un punto no, i più frequenti prima', () => {
    const root = dir();
    try {
      const put = (name: string, volte: number) => {
        mkdirSync(path.join(root, name, 'world'), { recursive: true });
        writeFileSync(path.join(root, name, 'world', 'mancanze.json'), JSON.stringify({ voci: [{ richiesta: `in ${name}`, chi: ['me'], agente: 'narrator', compito: 'action.judge', esito: 'rifiuto', motivo: 'no', volte, primo: '2026-11-04', ultimo: '2026-11-04' }] }));
      };
      put('alfa', 1);
      put('beta', 7);
      put('.trash', 99);
      mkdirSync(path.join(root, 'vuoto'));
      const all = shortfallsOnDisk(root);
      expect(all.map((u) => u.universo)).toEqual(['alfa', 'beta', 'vuoto']);
      const report = shortfallReport(all);
      expect(report).toContain('Richieste: 2. Volte: 8. Universi con voci: 2.');
      expect(report.indexOf('in beta')).toBeLessThan(report.indexOf('in alfa'));
      expect(report).not.toContain('.trash');
      expect(shortfallsOnDisk(root, 'alfa').map((u) => u.universo)).toEqual(['alfa']);
      expect(() => shortfallsOnDisk(root, '../alfa')).toThrow('universo sconosciuto');
      expect(() => shortfallsOnDisk(root, 'manca')).toThrow('universo sconosciuto');
      expect(shortfallReport(shortfallsOnDisk(root, 'vuoto'))).toContain('Nessuna voce in «vuoto».');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('senza cartella di universi non c\'è niente da dire', () => {
    expect(shortfallsOnDisk(path.join(tmpdir(), 'non-esiste-mancanze'))).toEqual([]);
  });
});

describe('le mancanze di primitive (gap, T776)', () => {
  it('il validatore registra ogni funzione inesistente col nome esatto, anche quando il modulo riesce al tentativo dopo', async () => {
    expect(unknownApiCalls('-- world.fake()\nlocal s = "ecs.nope()"\nworld.conjure(1, 2)\necs:teleport(id)\nos.execute("x")\nworld.say("ok")')).toEqual(['world.conjure', 'ecs.teleport']);

    let calls = 0;
    const k = await boot({
      'forge.code': () => {
        calls++;
        if (calls === 1) return { logic: 'local M = {}\nfunction M.on_act(id, u)\n  world.conjure(1, 2)\n  ecs.teleport(id, 3, 4)\n  return "ok"\nend\nreturn M', note: '' };
        return { logic: 'local M = {}\nfunction M.on_act(id, u) return "ok" end\nreturn M', note: '' };
      },
    });
    const r = await k.forgeModule('un altare portatile', 'agente', 'object', true);
    expect(r.ok).toBe(true);
    const gaps = k.shortfalls.list().filter((s) => s.outcome === 'gap');
    expect(gaps).toHaveLength(2);
    expect(gaps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ request: 'un altare portatile', who: ['me'], agent: 'engineer', task: 'forge.code', outcome: 'gap', needs: { kind: 'primitive', name: 'world.conjure' }, times: 1 }),
        expect.objectContaining({ request: 'un altare portatile', who: ['me'], agent: 'engineer', task: 'forge.code', outcome: 'gap', needs: { kind: 'primitive', name: 'ecs.teleport' }, times: 1 }),
      ]),
    );
  });

  it('se il modulo fallisce comunque per una funzione inesistente, il gap e l\'invalido convivono senza schiacciarsi', async () => {
    const k = await boot({
      'forge.code': () => ({ logic: 'local M = {}\nfunction M.on_act(id, u) world.conjure(1, 2) end\nreturn M', note: '' }),
    });
    const r = await k.forgeModule('un banco di pietra', 'agente', 'object', true);
    expect(r.ok).toBe(false);
    const list = k.shortfalls.list();
    expect(list.some((s) => s.outcome === 'gap' && s.needs?.kind === 'primitive' && s.needs.name === 'world.conjure' && s.times === 1)).toBe(true);
    expect(list.some((s) => s.outcome === 'invalid' && s.task === 'forge.concept')).toBe(true);
  });

  it('l\'Ingegnere dichiara fino a tre voci in missing (anche quando il modulo riesce), e le normalizza', async () => {
    expect(
      readMissing([
        { kind: 'primitive', name: '`world.conjure(x, y)`', reason: 'posare un oggetto' },
        { kind: 'schema', name: 'panel.input', reason: 'testo libero' },
        { kind: 'limit', name: 'world.store_set' },
        { kind: 'task', name: 'extra.fourth' },
      ]),
    ).toEqual([
      { kind: 'primitive', name: 'world.conjure', reason: 'posare un oggetto' },
      { kind: 'schema', name: 'panel.input', reason: 'testo libero' },
      { kind: 'limit', name: 'world.store_set' },
    ]);
    expect(MAX_MISSING).toBe(3);

    const k = await boot({
      'forge.code': () => ({
        logic: 'local M = {}\nfunction M.on_act(id, u) return "fatto" end\nreturn M',
        note: '',
        missing: [
          { kind: 'primitive', name: 'world.conjure()', reason: 'manca posa persistente' },
          { kind: 'schema', name: 'manifest.hooks', reason: 'ascolto eventi' },
          { kind: 'task', name: 'lua.say' },
          { kind: 'limit', name: 'ignored.fourth' },
        ],
      }),
    });
    const r = await k.forgeModule('una bacheca pubblica', 'agente', 'object', true);
    expect(r.ok).toBe(true);
    const gaps = k.shortfalls.list().filter((s) => s.outcome === 'gap');
    expect(gaps).toHaveLength(3);
    expect(gaps.map((g) => g.needs)).toEqual([
      { kind: 'primitive', name: 'world.conjure' },
      { kind: 'schema', name: 'manifest.hooks' },
      { kind: 'task', name: 'lua.say' },
    ]);
  });

  it('il validatore e missing funzionano anche su mechanic.design e forge.fix', async () => {
    const k = await boot({
      'mechanic.design': () => ({
        name: 'Bussola',
        description: 'Mostra il nord',
        panel: { title: 'Bussola', elements: [{ type: 'text', label: 'Nord', field: 'compass.dir' }] },
        logic: 'local M = {}\nfunction M.update(dt) world.compass_angle() end\nreturn M',
        cases: [],
        missing: [{ kind: 'schema', name: 'ui.canvas', reason: 'disegnare un ago' }],
      }),
      'forge.fix': () => ({
        logic: 'local M = {}\nfunction M.on_act(id, u) world.missing_fix() end\nreturn M',
        note: '',
        missing: [{ kind: 'primitive', name: 'world.weather' }],
      }),
    });
    const m = await k.forgeMechanic('una bussola sul pannello');
    expect(m.ok).toBe(false);
    expect(k.shortfalls.list()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ outcome: 'gap', task: 'mechanic.design', needs: { kind: 'primitive', name: 'world.compass_angle' } }),
        expect.objectContaining({ outcome: 'gap', task: 'mechanic.design', needs: { kind: 'schema', name: 'ui.canvas' } }),
      ]),
    );

    const f = await k.forgeModule('un lanternino', 'agente', 'object');
    expect(f.ok).toBe(true);
    expect(await k.repairGenerated(`module:${f.id}:on_act`, 'boom')).toBe(false);
    expect(k.shortfalls.list()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ outcome: 'gap', task: 'forge.fix', needs: { kind: 'primitive', name: 'world.missing_fix' } }),
        expect.objectContaining({ outcome: 'gap', task: 'forge.fix', needs: { kind: 'primitive', name: 'world.weather' } }),
      ]),
    );
  });

  it('il Narratore su azione libera registra un gap quando manca un effetto (mantenendo la storia dentro il mondo), e anche per effetti sconosciuti', async () => {
    const k = await boot({
      'action.judge': (call) => {
        if (call.prompt.includes('volo sopra')) return { possible: false, story: 'I piedi restano ben piantati a terra.', effects: [], repeatable: false, label: '', missing: { kind: 'primitive', name: 'effect.fly' } };
        return { possible: true, story: 'Svanisci in un lampo.', effects: [{ type: 'teleport', x: 10, y: 10 }], repeatable: false, label: 'Teletrasporto' };
      },
    });
    const pc = k.wandererCarpet();
    const npc = k.spawnModuleEntity(k.modules.get('npc.villager')!, pc.x + 2, pc.y, undefined, 'prova');
    const story = await k.freeAction(npc, 'volo sopra le mura');
    expect(story).toBe('I piedi restano ben piantati a terra.');
    await k.freeAction(npc, 'mi teletrasporto lontano');

    const gaps = k.shortfalls.list().filter((s) => s.outcome === 'gap');
    expect(gaps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ agent: 'narrator', task: 'action.judge', outcome: 'gap', needs: { kind: 'primitive', name: 'effect.fly' }, reason: 'I piedi restano ben piantati a terra.' }),
        expect.objectContaining({ agent: 'narrator', task: 'action.judge', outcome: 'gap', needs: { kind: 'primitive', name: 'effect.teleport' } }),
      ]),
    );
  });

  it('il kernel registra un gap limit quando un tetto rifiuta (store_set e carry)', async () => {
    const files = {
      ...bundledFiles,
      'modules/test.limits/manifest.json': JSON.stringify({ id: 'test.limits', name: 'Prova limiti', kind: 'system', logic: 'logic.lua', order: 99 }),
      'modules/test.limits/logic.lua': `local M = {}
local done = false
function M.update(dt)
  if done then return end
  done = true
  for i = 1, ${STORE_KEYS + 2} do world.store_set("k" .. i, i) end
end
function M.too_high(a, b)
  return world.carry(a, b, { lz = 9 })
end
return M
`,
    };
    const k = await boot({}, files);
    k.tick(1 / 60);
    const pc = k.wandererCarpet();
    const a = k.spawnModuleEntity(k.modules.get('npc.villager')!, pc.x + 1, pc.y, undefined, 'prova-a');
    const b = k.spawnModuleEntity(k.modules.get('npc.villager')!, pc.x + 1.5, pc.y, undefined, 'prova-b');
    expect(k.sandbox.run('test.limits', 'too_high', a, b)).toBe(false);

    const gaps = k.shortfalls.list().filter((s) => s.outcome === 'gap');
    expect(gaps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ request: 'test.limits: world.store_set', agent: 'kernel', task: 'kernel.limit', outcome: 'gap', needs: { kind: 'limit', name: 'world.store_set' }, times: 1 }),
        expect.objectContaining({ agent: 'kernel', task: 'kernel.limit', outcome: 'gap', needs: { kind: 'limit', name: 'world.carry' }, times: 1 }),
      ]),
    );
  });

  it('il rapporto raggruppa i gap per needs.name su tutti gli universi, i più frequenti prima', () => {
    const u1 = new ShortfallLog();
    u1.note({ request: 'una torre', who: 'me', agent: 'engineer', task: 'forge.code', outcome: 'gap', needs: { kind: 'primitive', name: 'world.conjure' }, reason: "world.conjure non esiste nell'API" }, '2026-12-23');
    u1.note({ request: 'un ponte', who: 'me', agent: 'engineer', task: 'forge.code', outcome: 'gap', needs: { kind: 'primitive', name: 'world.conjure' }, reason: "world.conjure non esiste nell'API" }, '2026-12-24');
    u1.note({ request: 'un deposito', who: 'comune', agent: 'kernel', task: 'kernel.limit', outcome: 'gap', needs: { kind: 'limit', name: 'world.store_set' }, reason: 'al più 256 chiavi' }, '2026-12-22');

    const u2 = new ShortfallLog();
    u2.note({ request: 'una bacheca', who: 'anna', agent: 'engineer', task: 'mechanic.design', outcome: 'gap', needs: { kind: 'primitive', name: 'world.conjure' }, reason: 'manca posa' }, '2026-12-24');
    u2.note({ request: 'una bacheca', who: 'anna', agent: 'engineer', task: 'mechanic.design', outcome: 'gap', needs: { kind: 'primitive', name: 'world.conjure' }, reason: 'manca posa' }, '2026-12-24');

    const universes = [
      { universo: 'alfa', voci: u1.list() },
      { universo: 'beta', voci: u2.list() },
    ];
    expect(groupGaps(universes)).toEqual([
      { name: 'world.conjure', kinds: ['primitive'], times: 4, requests: 3, universes: ['alfa', 'beta'], tasks: ['forge.code', 'mechanic.design'], last: '2026-12-24' },
      { name: 'world.store_set', kinds: ['limit'], times: 1, requests: 1, universes: ['alfa'], tasks: ['kernel.limit'], last: '2026-12-22' },
    ]);
    const report = shortfallReport(universes);
    expect(report).toContain('## Primitive e limiti mancanti');
    expect(report).toContain('| world.conjure | primitive | 4 | 3 | alfa, beta | forge.code, mechanic.design | 2026-12-24 |');
    expect(report).toContain('| world.store_set | limit | 1 | 1 | alfa | kernel.limit | 2026-12-22 |');
    expect(report.indexOf('| world.conjure |')).toBeLessThan(report.indexOf('| world.store_set |'));
  });

  it('un file con voci di gap si legge anche senza conoscerle (compatibilità in avanti e indietro)', () => {
    const log = new ShortfallLog();
    log.note({ request: 'cancella il mondo', who: 'me', agent: 'liaison', task: 'referente.coordinate', outcome: 'refusal', reason: 'no' }, '2026-12-24');
    log.note({ request: 'una sedia', who: 'me', agent: 'engineer', task: 'forge.code', outcome: 'gap', needs: { kind: 'primitive', name: 'world.conjure' }, reason: 'manca' }, '2026-12-24');
    const json = log.toJson();

    // This kernel round-trips both entries cleanly.
    const round = new ShortfallLog();
    round.load(json);
    expect(round.toJson()).toBe(json);

    // An older kernel that only knows the 4 previous outcomes discards `gap` entries and reads the rest intact.
    const legacyOutcomes = new Set(['refusal', 'invalid', 'error', 'fault']);
    const parsed = JSON.parse(json) as { entries: Array<{ request: string; outcome: string }> };
    const legacyKept = parsed.entries.filter((e) => legacyOutcomes.has(e.outcome));
    expect(legacyKept).toHaveLength(1);
    expect(legacyKept[0]).toMatchObject({ request: 'cancella il mondo', outcome: 'refusal' });

    // This kernel also skips unknown future outcomes and unknown `needs.kind` without failing.
    const futureFile = JSON.stringify({
      entries: [
        ...parsed.entries,
        { request: 'voce futura', who: ['me'], agent: 'engineer', task: 'forge.code', outcome: 'future_outcome', reason: 'boh', times: 1, first: '2026-12-24', last: '2026-12-24' },
        { request: 'need futuro', who: ['me'], agent: 'engineer', task: 'forge.code', outcome: 'gap', needs: { kind: 'unknown_kind', name: 'x' }, reason: 'boh', times: 1, first: '2026-12-24', last: '2026-12-24' },
      ],
    });
    const read = readShortfalls(futureFile);
    expect(read.map((e) => e.request)).toEqual(['cancella il mondo', 'una sedia', 'need futuro']);
    expect(read[1].needs).toEqual({ kind: 'primitive', name: 'world.conjure' });
    expect(read[2].needs).toBeUndefined();
  });
});
