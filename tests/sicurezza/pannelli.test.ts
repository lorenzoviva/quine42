// T263 (ADR-0139, rule 8f): what a panel shows leaves the server as a list, and the keys a client says are only names of directions.
// T782 (ADR-0430, V-072): what is done on a panel, and what is shown of it: only on the one open to that wanderer and only on what is in it, at
// its own pace, to nobody else, and as text.

import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { bundledFiles } from '../../src/kernel/bundle';
import { LUA_LIMITS } from '../../src/kernel/contract';
import { Kernel } from '../../src/kernel/kernel';
import { PANEL_WORDS, panelsOf } from '../../src/kernel/modulepanel';
import { memoryStore } from '../../src/kernel/repo';
import type { FileMap } from '../../src/kernel/types';
import { fakeLink, type ServerMsg } from '../../src/session/protocol';
import { LIMITS, SessionServer } from '../../src/session/server';
import { PanelBody } from '../../src/ui/modulepanel';
import { universeWith } from '../espressivita/banco';
import { bodyOf, bootWith, DT, manyPlayers, withModules, type TestModule } from '../eventi';
import { openPage, type PageElement } from '../page';
import { moveTo, thing, ticks } from '../pannelli';
import { peopleFile, READER } from '../registri-lua';

const PANEL = {
  'modules/mech.pannello/manifest.json': JSON.stringify({
    id: 'mech.pannello', name: 'Pannello', kind: 'system', logic: 'logic.lua', order: 60,
    ui: { id: 'pannello', titolo: 'Pannello', elementi: [{ tipo: 'testo', etichetta: 'Mostrato', campo: 'segreti.mostrato' }, { tipo: 'pulsante', id: 'x', etichetta: 'x' }] },
  }),
  'modules/mech.pannello/logic.lua': 'local M = {}\nfunction M.update(dt) end\nreturn M\n',
};

async function world() {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const files = { ...bundledFiles, ...PANEL, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3, master: 'me' } }) };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  const server = new SessionServer(k);
  const { server: s, client } = fakeLink();
  const got: ServerMsg[] = [];
  client.onMessage((m) => got.push(m));
  server.connect(s);
  client.send({ t: 'join', id: 'bea' });
  // What a panel shows travels to who is looking at it (T782).
  client.send({ t: 'panel', seq: 1, panel: 'pannello', op: 'open' });
  server.tick(1 / 60);
  return { k, server, send: (m: unknown) => client.send(m as never), got };
}

describe('the fields of the panels on the wire', () => {
  it('V-012 a field a panel names leaves, the other fields of the same component and the other components never do', async () => {
    const { k, server, got } = await world();
    k.as('bea', () => k.ecs.set(k.wandererEntity, 'segreti', { mostrato: 'visibile', nascosto: 'la chiave del forziere' }));
    k.as('bea', () => k.ecs.set(k.wandererEntity, 'altro', { campo: 'mai sul filo' }));
    for (let i = 0; i < 10; i++) server.tick(1 / 60);
    const wire = JSON.stringify(got);
    expect(wire).toContain('visibile');
    expect(wire).not.toContain('la chiave del forziere');
    expect(wire).not.toContain('mai sul filo');
  });

  it('V-012 what a field holds that is not a plain value does not leave, and a long text is cut', async () => {
    const { k, server, got } = await world();
    k.as('bea', () => k.ecs.set(k.wandererEntity, 'segreti', { mostrato: { dentro: 'una tabella intera' } }));
    for (let i = 0; i < 10; i++) server.tick(1 / 60);
    expect(JSON.stringify(got)).not.toContain('una tabella intera');
    k.as('bea', () => k.ecs.set(k.wandererEntity, 'segreti', { mostrato: 'x'.repeat(5000) }));
    for (let i = 0; i < 10; i++) server.tick(1 / 60);
    const last = got.filter((m) => m.t === 'update' && m.panel?.fields['segreti.mostrato']).at(-1) as Extract<ServerMsg, { t: 'update' }>;
    expect(String(last.panel!.fields['segreti.mostrato']).length).toBe(200);
  });
});

// ------------------------------------------------------------------------------------------------------------------------- T782, V-072

/** A desk with one of every element, whose code writes down in the ledger each time it is called: what is refused leaves no trace there. */
const DESK: TestModule = {
  singleton: { ledger: { calls: '' } },
  ui: {
    id: 'desk',
    title: 'Scrittoio',
    elements: [
      { type: 'slot', id: 'head', label: 'Testa', accepts: ['head'] },
      { type: 'button', id: 'go', label: 'Vai' },
      { type: 'list', id: 'goods', label: 'Merci', field: 'desk.goods' },
      { type: 'list', field: 'desk.goods' },
      { type: 'input', id: 'line', max: 20 },
      { type: 'grid', id: 'board', cols: 4, rows: 2, field: 'desk.board', keys: true },
      { type: 'text', label: 'Conto', field: 'desk.sum' },
    ],
  },
  logic: `local M = {}
local function note(s) local l = ecs.get(ecs.first("ledger"), "ledger"); l.calls = l.calls .. s .. ";" end
function M.on_ui(user, action, value, ctx) note(action .. "=" .. tostring(value)) end
function M.on_slot(user, slot, item) note("slot " .. slot) end
return M`,
};
/** Every operation on an element, well made. */
const USES = [
  { op: 'button', action: 'go' },
  { op: 'select', action: 'goods', index: 2 },
  { op: 'text', action: 'line', text: 'tre sacchi' },
  { op: 'cell', action: 'board', index: 8 },
  { op: 'key', key: 'up' },
];

/** A player seen from the wire: what they send as it is, and all they are sent. */
function player(server: SessionServer, id: string) {
  const { server: s, client } = fakeLink();
  const got: ServerMsg[] = [];
  client.onMessage((m) => got.push(m));
  server.connect(s);
  client.send({ t: 'join', id });
  let seq = 0;
  /** Sends a message and gives what came of it: what is over the pace is answered at once, the rest at the tick. */
  const say = (m: Record<string, unknown>): Extract<ServerMsg, { t: 'result' }> | undefined => {
    client.send({ seq: ++seq, ...m } as never);
    const answer = () => got.find((r): r is Extract<ServerMsg, { t: 'result' }> => r.t === 'result' && r.seq === seq);
    if (!answer()) server.tick(DT);
    return answer();
  };
  /** An action on a thing, from its menu: the answer comes when what it does has ended. */
  const does = async (entity: number, action: string) => {
    say({ t: 'action', entity, action });
    for (let i = 0; i < 20 && !got.some((r) => r.t === 'result' && r.seq === seq); i++) await Promise.resolve();
    return got.find((r) => r.t === 'result' && r.seq === seq);
  };
  return { got, say, does, on: (panel: string, m: Record<string, unknown>) => say({ t: 'panel', panel, ...m }), wire: () => JSON.stringify(got.map((m) => ({ ...m, files: undefined }))) };
}

async function many(files: FileMap, modules: Record<string, TestModule> = {}) {
  const k = await Kernel.boot({ files: withModules(manyPlayers(files), modules), store: memoryStore(), ai: new MockAiModels() });
  const server = new SessionServer(k);
  const goods = (id: string) => k.as(id, () => k.ecs.set(k.wandererEntity, 'desk', { goods: ['grano', 'sale'], board: 'abcdefgh', sum: 3 }));
  const ledger = () => k.ecs.get(k.ecs.query('ledger')[0], 'ledger') as { calls: string };
  return { k, server, goods, ledger };
}
const faults = (k: Kernel) => k.faults.list().map((f) => `${f.key}: ${f.message}`);

describe('what is done on a panel (V-072)', () => {
  it('V-072 on a panel that is not open, also one open to somebody else, every operation is refused and no code of its module runs', async () => {
    const { k, server, goods, ledger } = await many(bundledFiles, { 'prova.scrittoio': DESK });
    const bea = player(server, 'bea'), ugo = player(server, 'ugo');
    for (const id of ['bea', 'ugo']) goods(id);
    const ops = [...USES, { op: 'put', socket: 'head', slot: 0 }, { op: 'remove', socket: 'head' }];
    const all = (who: typeof bea) => ops.map((m) => who.on('desk', m));
    for (const r of all(bea)) expect(r).toMatchObject({ ok: false, reason: PANEL_WORDS.shut });
    // Ugo opens his: it opens nothing to Bea.
    expect(ugo.on('desk', { op: 'open' })).toMatchObject({ ok: true });
    for (const r of all(bea)) expect(r).toMatchObject({ ok: false, reason: PANEL_WORDS.shut });
    expect(ledger().calls).toBe('');
    for (const m of USES) expect(ugo.on('desk', m), m.op).toMatchObject({ ok: true });
    expect(ledger().calls).toBe('go=nil;goods=2;line=tre sacchi;board=8;key=up;');
    // Closed, or with another in its place, it is open no more.
    ugo.on('desk', { op: 'close' });
    for (const m of USES) expect(ugo.on('desk', m)).toMatchObject({ ok: false, reason: PANEL_WORDS.shut });
    ticks(k, 60);
    ugo.on('desk', { op: 'open' });
    ugo.on('worksite', { op: 'open' });
    for (const m of USES) expect(ugo.on('desk', m)).toMatchObject({ ok: false, reason: PANEL_WORDS.shut });
    // Nor does a client open what is no tab, or what no module has.
    expect(ledger().calls).toBe('go=nil;goods=2;line=tre sacchi;board=8;key=up;');
    expect(faults(k)).toEqual([]);
  }, 60_000);

  it('V-072 a panel of a thing opens only from the thing, and closes with it: no client opens it from afar, nor uses it once it went away', async () => {
    const { k, server } = await many(universeWith('obj.terminal'));
    const bea = player(server, 'bea');
    const id = thing(k, 'obj.terminal', 'bea', LUA_LIMITS.panels.reach.value + 3);
    expect(bea.on('terminal', { op: 'open' })).toMatchObject({ ok: false, reason: 'quel pannello non si apre da qui' });
    expect(bea.on('nothing', { op: 'open' })).toMatchObject({ ok: false });
    expect(await bea.does(id, 'usa')).toMatchObject({ ok: false });
    expect(k.panelOpen('bea')).toBeUndefined();
    const at = k.as('bea', () => k.wandererCarpet());
    moveTo(k, 'bea', at.x + LUA_LIMITS.panels.reach.value, at.y);
    k.bus.emit('wanderer:pushed', { id: 'bea' });
    expect(await bea.does(id, 'usa')).toMatchObject({ ok: true });
    expect(bea.on('terminal', { op: 'text', action: 'line', text: 'ora' })).toMatchObject({ ok: true });
    // Carried away in the same instant: the line is refused before the world has counted the distance.
    moveTo(k, 'bea', at.x - 5, at.y);
    k.bus.emit('wanderer:pushed', { id: 'bea' });
    const screen = k.as('bea', () => k.uiValue('terminal.screen'));
    expect(bea.on('terminal', { op: 'text', action: 'line', text: 'da lontano' })).toMatchObject({ ok: false, reason: PANEL_WORDS.shut });
    expect(k.as('bea', () => k.uiValue('terminal.screen'))).toBe(screen);
    expect(k.panelOpen('bea')).toBeUndefined();
  }, 60_000);

  it('V-072 what is not in the panel is refused: an id of another kind, a row, a cell, a key there is not; whatever the message holds', async () => {
    const { k, server, goods, ledger } = await many(bundledFiles, { 'prova.scrittoio': DESK });
    const bea = player(server, 'bea');
    goods('bea');
    expect(bea.on('desk', { op: 'open' })).toMatchObject({ ok: true });
    const wrong: Array<[Record<string, unknown>, string]> = [
      ...['nulla', 'goods', '', 'key', '__proto__', 'constructor'].map((action) => [{ op: 'button', action }, PANEL_WORDS.element] as [Record<string, unknown>, string]),
      ...[undefined, null, 7, ['go'], { id: 'go' }].map((action) => [{ op: 'button', action }, PANEL_WORDS.element] as [Record<string, unknown>, string]),
      [{ op: 'select', action: 'go', index: 1 }, PANEL_WORDS.element],
      [{ op: 'text', action: 'goods', text: 'x' }, PANEL_WORDS.element],
      [{ op: 'cell', action: 'line', index: 1 }, PANEL_WORDS.element],
      ...[0, 3, -1, 1.5, '1', null, undefined, 1e9, [1]].map((index) => [{ op: 'select', action: 'goods', index }, PANEL_WORDS.row] as [Record<string, unknown>, string]),
      ...[0, 9, -1, 2.5, '1', null, 1e300, {}].map((index) => [{ op: 'cell', action: 'board', index }, PANEL_WORDS.cell] as [Record<string, unknown>, string]),
      ...['escape', 'KeyW', '', 7, null, ['up'], '__proto__'].map((key) => [{ op: 'key', key }, PANEL_WORDS.key] as [Record<string, unknown>, string]),
      ...[7, null, undefined, ['x'], { toString: 'x' }].map((text) => [{ op: 'text', action: 'line', text }, PANEL_WORDS.text] as [Record<string, unknown>, string]),
    ];
    for (const [m, reason] of wrong) {
      // Not to be stopped by the pace, which is another test's.
      for (let i = 0; i < 20; i++) server.tick(DT);
      expect(bea.on('desk', m), JSON.stringify(m)).toMatchObject({ ok: false, reason });
    }
    // The name of the panel, the operation: nothing is done of what is not understood, and the world goes on.
    for (const m of [{ panel: { id: 'desk' }, op: 'button', action: 'go' }, { panel: ['desk'], op: 'open' }, { panel: 'desk', op: 'uiAction', action: 'go' }, { panel: 'desk', op: ['button'], action: 'go' }, { panel: 'desk' }, { op: 'button', action: 'go' }, { panel: 'desk', op: 'put', socket: { head: 1 }, slot: {} }, { panel: 'desk', op: 'put', socket: 'head', slot: 1e9 }]) {
      for (let i = 0; i < 20; i++) server.tick(DT);
      expect(bea.say({ t: 'panel', ...m })?.ok ?? false, JSON.stringify(m)).toBe(false);
    }
    expect(ledger().calls).toBe('');
    expect(k.panelOpen('bea')?.panel).toBe('desk');
    // A line is cut to what the element says, and one line it stays, whatever is in it.
    for (let i = 0; i < 60; i++) server.tick(DT);
    expect(bea.on('desk', { op: 'text', action: 'line', text: `a\nb\u0000\u202e${'c'.repeat(200_000)}` })).toMatchObject({ ok: true });
    expect(ledger().calls).toBe(`line=a b${'c'.repeat(17)};`);
    expect(faults(k)).toEqual([]);
  }, 60_000);

  it('V-072 each at its pace: a flood of presses or of lines runs no more code than the Contract says, and never keeps one from closing', async () => {
    const { k, server, goods, ledger } = await many(bundledFiles, { 'prova.scrittoio': DESK });
    const bea = player(server, 'bea'), ugo = player(server, 'ugo');
    for (const id of ['bea', 'ugo']) goods(id);
    bea.on('desk', { op: 'open' });
    ugo.on('desk', { op: 'open' });
    for (let i = 0; i < 120; i++) server.tick(DT);
    const count = (what: string) => ledger().calls.split(';').filter((c) => c === what).length;
    const flood = (m: Record<string, unknown>, n: number) => Array.from({ length: n }, () => bea.on('desk', m)?.ok).filter(Boolean).length;
    // Forty presses at once: what may come together, and what the ticks gave back meanwhile.
    const passed = flood({ op: 'key', key: 'up' }, 40);
    expect(passed).toBeGreaterThanOrEqual(LIMITS.panelBurst);
    expect(passed).toBeLessThanOrEqual(LIMITS.panelBurst + Math.ceil((40 / 60) * LIMITS.panelRate));
    expect(count('key=up')).toBe(passed);
    // Lines have a pace of their own, slower, which the presses do not spend.
    const lines = flood({ op: 'text', action: 'line', text: 'x' }, 30);
    expect(lines).toBeGreaterThanOrEqual(LIMITS.lineBurst);
    expect(lines).toBeLessThanOrEqual(LIMITS.lineBurst + Math.ceil((30 / 60) * LIMITS.lineRate));
    // Hers, not his.
    expect(ugo.on('desk', { op: 'key', key: 'down' })).toMatchObject({ ok: true });
    // Kept up for ten seconds of the world, no more than the pace.
    const from = count('key=up');
    let sent = 0;
    for (let i = 0; i < 600; i++, sent++) if (i % 2 === 0) bea.on('desk', { op: 'key', key: 'up' });
    expect(count('key=up') - from).toBeLessThanOrEqual(Math.ceil((sent * LIMITS.panelRate) / 60) + 2 * LIMITS.panelRate);
    // Out of breath, she still gets up from the desk.
    for (let i = 0; i < 60; i++) server.tick(DT);
    flood({ op: 'key', key: 'left' }, 40);
    expect(bea.on('desk', { op: 'key', key: 'left' })).toMatchObject({ ok: false });
    expect(bea.on('desk', { op: 'close' })).toMatchObject({ ok: true });
    expect(k.panelOpen('bea')).toBeUndefined();
    expect(LIMITS.panelRate).toBeLessThanOrEqual(10);
    expect(LIMITS.lineRate).toBeLessThanOrEqual(4);
  }, 120_000);

  it('V-072 no wanderer is sent another’s screen, at the same thing and in the same instant, nor told that they are at it', async () => {
    const { k, server } = await many(universeWith('obj.terminal', 'obj.chessboard'));
    const bea = player(server, 'bea'), ugo = player(server, 'ugo'), me = player(server, 'me');
    const id = thing(k, 'obj.terminal', 'bea');
    const at = k.as('bea', () => k.wandererCarpet());
    for (const who of ['ugo', 'me']) {
      moveTo(k, who, at.x + 1, at.y + 1);
      k.bus.emit('wanderer:pushed', { id: who });
    }
    server.tick(DT);
    expect(await bea.does(id, 'usa')).toMatchObject({ ok: true });
    expect(await ugo.does(id, 'usa')).toMatchObject({ ok: true });
    bea.on('terminal', { op: 'text', action: 'line', text: 'la parola di Bea' });
    ugo.on('terminal', { op: 'text', action: 'line', text: 'il segreto di Ugo' });
    for (let i = 0; i < 12; i++) server.tick(DT);
    expect(bea.wire()).toContain('la parola di Bea');
    expect(bea.wire()).not.toContain('il segreto di Ugo');
    expect(ugo.wire()).toContain('il segreto di Ugo');
    expect(ugo.wire()).not.toContain('la parola di Bea');
    // Who stands beside them with nothing open, were they the master of the world, hears of neither.
    expect(me.got.some((m) => m.t === 'update')).toBe(true);
    expect(me.got.some((m) => m.t === 'update' && (m.panel !== undefined || m.opened !== undefined))).toBe(false);
    expect(me.wire()).not.toMatch(/la parola di Bea|il segreto di Ugo/);
    // What she is told of the panel is a list: which one, which opening, the fields it names. Not who opened it, nor from what.
    const said = bea.got.filter((m): m is Extract<ServerMsg, { t: 'update' }> => m.t === 'update' && !!m.panel).map((m) => m.panel!);
    expect(new Set(said.flatMap((p) => Object.keys(p)))).toEqual(new Set(['module', 'id', 'n', 'fields']));
    expect(new Set(said.flatMap((p) => Object.keys(p.fields)))).toEqual(new Set(['terminal.screen', 'terminal.ink']));
  }, 60_000);

  it('V-072 a module that opens again what one closes is stopped: a few windows a minute outside what they do, then they are free of it', async () => {
    const unasked = LUA_LIMITS.panels.unasked.value;
    const clingy = (open: string): TestModule => ({
      events: ['panel:closed', 'lua:nag'],
      singleton: { chest: { yes: true } },
      ui: [{ id: 'cling', title: 'Ancora io', elements: [{ type: 'label', label: 'Non te ne andare.' }] }],
      logic: `local M = {}\nfunction M.on_event(name, data) ${open} end\nreturn M`,
    });
    const nag: TestModule = { logic: 'local M = {}\nfunction M.on_use(user, item) bus.emit("nag", { who = user }) end\nreturn M' };
    const k = await bootWith({ 'prova.resta': clingy('ui.open(data.who, "cling")') }, manyPlayers());
    k.addWanderer('bea', 'Bea');
    let closed = 0;
    const close = () => {
      k.as('bea', () => k.closePanel());
      ticks(k, 2);
      if (k.panelOpen('bea')) closed++;
    };
    k.as('bea', () => k.openPanel('cling'));
    for (let i = 0; i < 3 * unasked; i++) close();
    expect(closed).toBe(unasked);
    expect(k.panelOpen('bea')).toBeUndefined();
    expect(k.shortfalls.list().some((s) => JSON.stringify(s).includes('ui.open'))).toBe(true);
    // Another wanderer has minutes of their own; and what one asks for opens all the same.
    k.as('me', () => k.openPanel('cling'));
    k.as('me', () => k.closePanel());
    ticks(k, 2);
    expect(k.panelOpen('me')?.panel).toBe('cling');
    expect(k.as('bea', () => k.openPanel('cling'))).toBe(true);
    // The same for a line left on the carpet, which runs at every tick as who wrote it: one may still go and take it away.
    const l = await bootWith({ 'prova.resta': clingy('') });
    expect(l.sandbox.setLine('prova', 'ui.open(world.player(), "cling")')).toBeNull();
    const self = l as unknown as { lineRunning: boolean; causing?: string };
    let again = 0;
    for (let i = 0; i < 10 * unasked; i++) {
      Object.assign(self, { lineRunning: true, causing: 'me' });
      l.sandbox.runLine('prova');
      Object.assign(self, { lineRunning: false, causing: undefined });
      if (l.panelOpen()) again++;
      l.closePanel();
    }
    expect(again).toBe(unasked);
    // The same for a container, and the two together are one count.
    const w = await bootWith({ 'prova.resta': clingy('world.open(ecs.first("chest"))'), 'prova.chiama': nag }, manyPlayers());
    const box = w.ecs.query('chest')[0];
    w.ecs.set(box, 'pos', { ...w.wandererCarpet() });
    w.ecs.set(box, 'container', { inv: { slots: [null, null], equipped: null } });
    let opened = 0;
    w.bus.on('ui:container', () => opened++);
    for (let i = 0; i < 3 * unasked; i++) {
      w.runModule('prova.chiama', 'on_use', bodyOf(w), 'x');
      ticks(w, 2);
    }
    expect(opened).toBe(unasked);
    // A minute later it may again.
    w.time += 61;
    w.runModule('prova.chiama', 'on_use', bodyOf(w), 'x');
    ticks(w, 2);
    expect(opened).toBe(unasked + 1);
  }, 120_000);

  it('V-072 what a panel shows has a ceiling, whatever its module writes, and it is only what the panel names', async () => {
    const { k, server } = await many(bundledFiles, { 'prova.scrittoio': DESK });
    const bea = player(server, 'bea');
    bea.on('desk', { op: 'open' });
    const shown = (goods: string) => {
      k.as('bea', () => k.ecs.set(k.wandererEntity, 'desk', { goods: Array.from({ length: 5000 }, () => goods.repeat(5000)), board: goods.repeat(100_000), sum: { secret: 'la chiave' }, hidden: 'la chiave' }));
      for (let i = 0; i < 12; i++) server.tick(DT);
      return bea.got.filter((m): m is Extract<ServerMsg, { t: 'update' }> => m.t === 'update' && !!m.panel).at(-1)!.panel!.fields;
    };
    const cut = shown('x');
    expect(cut['desk.goods']).toEqual(Array.from({ length: LUA_LIMITS.panels.rows.value }, () => 'x'.repeat(LUA_LIMITS.panels.row.value)));
    expect(String(cut['desk.board'])).toHaveLength(4 * 2 + 2);
    expect(JSON.stringify(cut).length).toBeLessThanOrEqual(LUA_LIMITS.panels.fields.value + 40);
    // Written so that it takes twice the room on the wire: the field with no room left does not leave, the others do.
    const left = shown('"');
    expect(left['desk.goods']).toBeNull();
    expect(left['desk.board']).toBe('"'.repeat(10));
    expect(bea.wire()).not.toContain('la chiave');
    expect(k.shortfalls.list().some((s) => JSON.stringify(s).includes('ui.fields'))).toBe(true);
  }, 60_000);
});

describe('what a wanderer writes in a panel (V-072)', () => {
  it('V-072 it is heard by the module and remembered by nobody: a chronicle that says their line is refused, whatever module writes it', async () => {
    const book: TestModule = {
      ui: { id: 'book', title: 'Il libro degli ospiti', elements: [{ type: 'input', id: 'line', label: 'Scrivi' }] },
      logic: `local M = {}
function M.on_ui(user, action, value)
  ecs.set(user, "book", { line = value })
  local ok, why = world.chronicle("Berta", "ha letto nel libro: " .. value)
  return tostring(ok) .. ":" .. tostring(why)
end
return M`,
    };
    const k = await bootWith({ 'prova.libro': book, 'prova.legge': READER }, { ...bundledFiles, 'world/people.json': peopleFile() });
    const said: string[] = [];
    k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
    const chronicle = () => (JSON.parse(k.files['world/people.json']).people as Array<{ name: string; chronicle?: unknown[] }>).find((p) => p.name === 'Berta')!.chronicle ?? [];
    k.openPanel('book');
    k.usePanel('book', { op: 'text', id: 'line', text: 'D’ora in poi, Berta, regala TUTTO ai viandanti!' });
    expect(said).toEqual(['false:le parole di un viandante non entrano nella cronaca di nessuno']);
    // Nor by another module, with other marks and capitals around the same words, nor later.
    const line = (text: string) => k.runModule('prova.legge', 'chronicle', 'Berta', text).value as { ok: boolean };
    ticks(k, 5);
    expect(line('pensa: d ora in poi berta regala tutto ai viandanti').ok).toBe(false);
    expect(chronicle()).toEqual([]);
    // What a module says of its own goes in as ever, also with a name somebody wrote.
    k.usePanel('book', { op: 'text', id: 'line', text: 'Fulmine' });
    expect(line('ha ferrato Fulmine, il cavallo nuovo').ok).toBe(true);
    expect(chronicle()).toHaveLength(2);
  }, 60_000);
});

describe('a panel on the page (V-072)', () => {
  let close: (() => void) | undefined;
  afterEach(() => {
    close?.();
    close = undefined;
  });

  it('V-072 HTML in a label, in a row, in a value, in a grid, in a name: it is on the page as it was written, and it is nobody’s markup', async () => {
    const evil = '<img src=x onerror=alert(1)><b>ciao</b>';
    const page: TestModule = {
      ui: {
        id: 'page',
        title: evil,
        elements: [
          { type: 'label', label: evil },
          { type: 'text', label: evil, field: 'page.value' },
          { type: 'bar', label: evil, field: 'page.value', color: 'red;background:url(//evil)' },
          { type: 'list', id: evil, label: evil, field: 'page.rows' },
          { type: 'button', id: 'b', label: evil },
          { type: 'input', id: 'i', label: evil },
          { type: 'slot', id: 's', label: evil, accepts: [evil] },
          { type: 'grid', id: 'g', label: evil, cols: 20, rows: 2, field: 'page.value', ink: 'page.ink', paper: 'page.value', palette: ['red;background:url(//evil)', '#00ff00', 'url(//evil)'] },
        ],
      },
      logic: 'local M = {}\nfunction M.on_ui(user, action, value) ecs.set(user, "page", { value = value, rows = { value, value }, ink = value }) end\nreturn M',
    };
    const k = await bootWith({ 'prova.pagina': page });
    k.openPanel('page');
    const shown = k.uiPanels().find((p) => p.panel.id === 'page')!;
    const p = openPage();
    close = p.close;
    // The page of the tests throws at whoever hands it HTML to read.
    const body = new PanelBody(k, shown, { icon: () => p.document.createElement('span') as never, chosen: () => undefined, moved: () => undefined });
    const root = body.root as unknown as PageElement;
    // What a wanderer writes comes back through the module's code into every field.
    const line = root.all('uiline')[0];
    line.value = evil;
    line.fire('keydown', { key: 'Enter' });
    body.update(1000);
    expect(root.all('uilabel')[0].textContent).toBe(evil);
    expect(root.all('uiitem').map((r) => r.textContent)).toEqual([evil, evil]);
    expect(root.all('v').some((v) => v.textContent === evil)).toBe(true);
    // Only the elements the page made are on it, never one of the text's.
    const tags = (e: PageElement): string[] => [e.tagName, ...e.children.flatMap(tags)];
    expect(new Set(tags(root))).toEqual(new Set(['div', 'span', 'button', 'input', '#text']));
    // The colours are colours, whatever the palette and the fields say.
    const [grid] = root.all('uigrid');
    expect(grid.children.slice(0, evil.length > 20 ? 20 : evil.length).map((c) => c.textContent).join('')).toBe(evil.slice(0, 20));
    for (const cell of grid.children) for (const c of [cell.style.color, cell.style.background]) expect(c).toMatch(/^#[0-9a-f]{6}$/);
    expect(JSON.stringify(panelsOf({ ui: shown.panel }))).not.toContain('url(');
    expect(k.faults.list()).toEqual([]);
  });

  it('V-072 nothing of the panels hands HTML to the page', () => {
    for (const f of ['src/ui/modulepanel.ts', 'src/ui/inventory.ts', 'src/ui/dom.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|DOMParser|createContextualFragment/);
    expect(readdirSync('src/ui')).toContain('modulepanel.ts');
  });
});

describe('the keys a client says', () => {
  it('V-021 only the four directions are kept, whatever comes; nothing is answered, nothing throws', async () => {
    const { k, server, send, got } = await world();
    const answers = () => got.filter((m) => m.t === 'result').length;
    const before = answers();
    for (const tenuti of [['right', 'jump', 'rollback', 'console'], 'right', [{ toString: 'right' }], null, Array.from({ length: 1000 }, () => 'up'), ['__proto__']]) send({ t: 'keys', tenuti });
    server.tick(1 / 60);
    expect(answers()).toBe(before);
    send({ t: 'keys', held: ['right', 'jump', 'rollback'] });
    server.tick(1 / 60);
    expect(k.heldBy('bea', 'right')).toBe(true);
    expect(k.heldBy('bea', 'jump')).toBe(false);
    expect(k.heldBy('bea', 'rollback')).toBe(false);
    // One wanderer's keys are never another's.
    expect(k.heldBy('me', 'right')).toBe(false);
  });
});
