// T782 (ADR-0430, the primitive `U` of T183): the panels of the modules, more than one and of things too, with a list, a line one writes and a grid
// of characters (a board, a terminal, a small game); opened by a module (`ui.open`) before the wanderer it is the doing of, also from an event,
// and before nobody else. What no one may do on them is in `sicurezza/pannelli.test.ts` (V-072).

import { afterEach, describe, expect, it } from 'vitest';
import { cleanPanel } from '../src/kernel/agents/panels';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { cleanCases } from '../src/kernel/bench';
import { bundledFiles } from '../src/kernel/bundle';
import { engineerReference, LUA_LIMITS, PANEL_ELEMENTS } from '../src/kernel/contract';
import { countItem } from '../src/kernel/inventory';
import { Kernel } from '../src/kernel/kernel';
import { GRID_PALETTE, gridCells, gridView, lineWritten, listRows, panelErrors, panelsOf, panelUse, panelValues, readableOn, readPanelView } from '../src/kernel/modulepanel';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap, Manifest, UiElement, UiPanel } from '../src/kernel/types';
import { SessionClient } from '../src/session/client';
import { fakeLink, type ServerMsg } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { KeyPresses, PanelBody } from '../src/ui/modulepanel';
import { logicOf, manifestOf, universeWith } from './espressivita/banco';
import { bodyOf, bootWith, DT, manyPlayers, withModules, type TestModule } from './eventi';
import { ask, run, thin } from './fleet';
import { openPage, type PageElement } from './page';
import { ASKER, GIFT, LETTER, moveTo, thing, ticks, wayOut } from './pannelli';

const P = LUA_LIMITS.panels;
const SHUT = 'quel pannello non è aperto';
const faults = (k: Kernel) => k.faults.list().filter((f) => f.key.startsWith('module:') || f.key.startsWith('kernel:'));

describe('the panels of a manifest', () => {
  const button = { type: 'button', id: 'x', label: 'X' } as const;

  it('`ui` is a panel or a list of them: at most four, each id once; of what is written only what can be drawn', () => {
    const one: UiPanel = { id: 'a', title: 'A', elements: [button] };
    expect(panelsOf({ ui: one })).toEqual([one]);
    // The same manifest is read once.
    expect(panelsOf({ ui: one })).toBe(panelsOf({ ui: one }));
    expect(panelsOf({ ui: ['a', 'b', 'a', 'c', 'd'].map((id) => ({ ...one, id })) }).map((p) => p.id)).toEqual(['a', 'b', 'c']);
    expect(panelsOf({})).toEqual([]);
    for (const ui of [null, 7, 'x', [], [null], { id: 'a' }, { id: 'a', elements: [] }, { id: '', elements: [button] }]) expect(panelsOf({ ui: ui as never })).toEqual([]);
    const messy = [
      null,
      { type: 'canvas', id: 'c' },
      { type: 'button' },
      { type: 'grid', cols: 99, rows: 2, field: 'a.b' },
      { type: 'grid', cols: 2, rows: 2 },
      { type: 'text', label: 'T', field: 'a.b; drop' },
      { type: 'input', id: 'r', max: 5000 },
      { type: 'grid', cols: 2, rows: 1, field: 'a.b', palette: ['red', '#ABCDEF'], paper: '__proto__.x', keys: 'yes', tall: true },
      { type: 'list', id: 'l', field: 'constructor.__proto__' },
      ...Array.from({ length: 40 }, () => button),
    ];
    const [read] = panelsOf({ ui: { id: 'm', title: 7, tab: 'no', elements: messy } as never });
    expect(read).toMatchObject({ id: 'm', title: 'm' });
    expect(read.tab).toBeUndefined();
    expect(read.elements.slice(0, 4)).toEqual([
      { type: 'text', label: 'T' },
      { type: 'input', id: 'r', max: P.line.value },
      // A colour that is none keeps its place: the digits after it still mean what they did.
      { type: 'grid', field: 'a.b', cols: 2, rows: 1, palette: ['#000000', '#abcdef'], tall: true },
      { type: 'list', id: 'l' },
    ]);
    expect(read.elements.length).toBeLessThanOrEqual(P.elements.value);
  });

  it('what the Council writes is held to the Contract, and each wrong thing goes back with its reason', () => {
    const errors = (...elements: unknown[]) => panelErrors({ id: 'p', title: 'P', elements }).join(' | ');
    for (const e of Object.values(PANEL_ELEMENTS)) expect(errors(JSON.parse(e.example)), e.example).toBe('');
    expect(errors({ type: 'canvas' })).toContain('elemento di tipo sconosciuto «canvas»');
    expect(errors({ type: 'constructor' })).toContain('elemento di tipo sconosciuto');
    expect(errors({ type: 'grid', cols: 8, rows: 8 })).toContain('manca field');
    expect(errors({ type: 'grid', cols: 33, rows: 8, field: 'a.b' })).toContain(`cols da 1 a ${P.cols.value}`);
    expect(errors({ type: 'grid', cols: 8, rows: 8, field: 'a.b', palette: ['red'] })).toContain('palette');
    expect(errors({ type: 'grid', cols: 8, rows: 8, field: 'a.b', ink: 'colour' })).toContain('componente.campo');
    expect(errors({ type: 'input', id: 'a', max: 500 })).toContain(`max da 1 a ${P.line.value}`);
    expect(errors(button, button)).toContain('c’è già'.replace('’', "'"));
    // A key says `"key"`: a button of that name could not be told from it.
    expect(errors({ ...button, id: 'key' })).toContain('non è «key»');
    expect(errors(...Array.from({ length: P.elements.value + 1 }, (_, i) => ({ ...button, id: `b${i}` })))).toContain(`da 1 a ${P.elements.value} elementi`);
    expect(panelErrors(Array.from({ length: P.panels.value + 1 }, (_, i) => ({ id: `p${i}`, title: 'P', elements: [button] }))).join()).toContain(`al più ${P.panels.value}`);
    expect(panelErrors([{ id: 'p', title: 'P', elements: [button] }, { id: 'p', title: 'P', elements: [button] }]).join()).toContain('due pannelli');
  });

  it('a grid lays its text out a character a cell, with two more fields for the colours', () => {
    // The rows parted by line breaks, or the text going on from a row to the next.
    expect(gridCells('ab\nc', 3, 2).join('')).toBe('ab c  ');
    expect(gridCells('abcdefgh', 3, 2).join('')).toBe('abcdef');
    expect(gridCells(undefined, 2, 1)).toEqual([' ', ' ']);
    // A figure of more than one unit is one cell; what cannot be seen is a blank, not a shift of the row.
    expect(gridCells('♞😀\u0007x', 4, 1)).toEqual(['♞', '😀', ' ', 'x']);
    const e: UiElement = { type: 'grid', cols: 3, rows: 1, field: 'g.t', ink: 'g.i', paper: 'g.p', palette: ['#101010', '#f0f0f0', '#cc0000'] };
    const g: Record<string, string> = { 'g.t': 'abc', 'g.i': '2', 'g.p': '019' };
    expect(gridView(e, (f) => g[f])).toEqual([
      { ch: 'a', ink: '#cc0000', paper: '#101010' },
      // No ink said: what reads on that paper. A digit that is no colour of the palette says nothing.
      { ch: 'b', ink: '#000000', paper: '#f0f0f0' },
      { ch: 'c', ink: '#ffffff', paper: '#101010' },
    ]);
    // Without a palette, the sixteen colours of the old terminals, from black to white.
    expect(gridView({ type: 'grid', cols: 2, rows: 1, field: 'g.t', paper: 'g.f' }, (f) => ({ 'g.t': 'ab', 'g.f': '0f' })[f]).map((c) => c.paper)).toEqual([GRID_PALETTE[0], GRID_PALETTE[15]]);
    for (const c of GRID_PALETTE) expect(['#000000', '#ffffff']).toContain(readableOn(c));
  });

  it('what is shown is cut to what is drawn, and a panel shows within its room: what is left out is said', () => {
    expect(listRows('uno\ndue')).toEqual(['uno', 'due']);
    expect(listRows([1, 'due', { x: 1 }, true])).toEqual(['1', 'due', '', 'true']);
    expect(listRows(Array.from({ length: 99 }, () => 'x'.repeat(500)))).toEqual(Array.from({ length: P.rows.value }, () => 'x'.repeat(P.row.value)));
    const panel: UiPanel = { id: 'p', title: 'P', elements: [{ type: 'text', field: 'a.short' }, { type: 'list', field: 'a.long' }, { type: 'bar', field: 'a.n' }] };
    const a: Record<string, unknown> = { 'a.short': 'y'.repeat(999), 'a.long': Array.from({ length: 99 }, () => 'x'.repeat(500)), 'a.n': 3 };
    const { fields, left } = panelValues(panel, (f) => a[f]);
    expect(fields).toEqual({ 'a.short': 'y'.repeat(P.text.value), 'a.n': 3 });
    expect(left).toEqual(['a.long']);
    expect(panelValues(panel, (f) => ({ 'a.n': Number.NaN, 'a.short': { secret: 1 } })[f])).toEqual({ fields: {}, left: [] });
  });

  it('what is done on an element gives its module the action, the value and where', () => {
    const panel: UiPanel = {
      id: 'p',
      title: 'P',
      elements: [{ type: 'button', id: 'b' }, { type: 'list', id: 'l', field: 'a.rows' }, { type: 'input', id: 'i', max: 5 }, { type: 'grid', id: 'g', cols: 4, rows: 3, field: 'a.g', keys: true }, { type: 'list', field: 'a.rows' }],
    };
    const read = () => ['uno', 'due'];
    expect(panelUse(panel, { op: 'button', id: 'b' }, read)).toEqual({ action: 'b', ctx: {} });
    expect(panelUse(panel, { op: 'select', id: 'l', index: 2 }, read)).toEqual({ action: 'l', value: 2, ctx: { row: 2, text: 'due' } });
    expect(panelUse(panel, { op: 'text', id: 'i', text: 'ciao mondo' }, read)).toEqual({ action: 'i', value: 'ciao ', ctx: {} });
    expect(panelUse(panel, { op: 'cell', id: 'g', index: 7 }, read)).toEqual({ action: 'g', value: 7, ctx: { row: 2, col: 3 } });
    expect(panelUse(panel, { op: 'cell', id: 'g', index: 12 }, read)).toEqual({ action: 'g', value: 12, ctx: { row: 3, col: 4 } });
    expect(panelUse(panel, { op: 'key', key: 'left' }, read)).toEqual({ action: 'key', value: 'left', ctx: {} });
    // A line is one line: no break, no control, no character nobody sees.
    expect(lineWritten('a‮b\nc\u0000d​\t e')).toBe('ab cd  e');
    expect(lineWritten('x'.repeat(5000))).toHaveLength(P.line.value);
    expect(lineWritten(7)).toBeUndefined();
  });

  it('the Engineer is taught every element, and the Forge mends a panel with them and refuses the code that would not hear them', async () => {
    const said = engineerReference();
    for (const e of Object.values(PANEL_ELEMENTS)) expect(said).toContain(e.example);
    expect(said).toContain('`ui.open(user, panel, {entity=})`');
    const { panel, errors } = cleanPanel(
      {
        title: 'La bottega',
        elements: [
          { type: 'list', id: 'In Vendita', label: 'In vendita', field: 'shop.goods' },
          { type: 'input', id: 'riga', label: 'Dici', max: 40 },
          { type: 'grid', id: 'g', label: '', cols: 8, rows: 8, field: 'shop.board', palette: ['#e8d8b8', '#8a6a4a'] },
          { type: 'etichetta', label: 'Si paga in contanti.' },
          { type: 'text', label: 'Chiuso di lunedì' },
        ],
      },
      'shop',
    );
    expect(panel!.elements).toEqual([
      { type: 'list', id: 'in_vendita', label: 'In vendita', field: 'shop.goods' },
      { type: 'input', id: 'riga', label: 'Dici', max: 40 },
      { type: 'grid', id: 'g', label: '', field: 'shop.board', cols: 8, rows: 8, palette: ['#e8d8b8', '#8a6a4a'] },
      { type: 'label', label: 'Chiuso di lunedì' },
    ]);
    expect(errors).toEqual([]);
    const k = await bootWith({});
    const manifest: Manifest = { id: 'mech.bottega', name: 'Bottega', kind: 'system', logic: 'logic.lua', ui: panel! };
    const forged = (logic: string, m: Manifest = manifest) => k.validator.validateForged(m, logic, new Set(k.modules.keys()), { system: true }).join(' | ');
    expect(forged('local M = {}\nfunction M.on_ui(user, action, value, ctx) end\nreturn M')).toBe('');
    expect(forged('local M = {}\nfunction M.update(dt) end\nreturn M')).toContain('non ha M.on_ui');
    // What is only looked at asks for no function.
    expect(forged('local M = {}\nfunction M.update(dt) end\nreturn M', { ...manifest, ui: { id: 'p', title: 'P', elements: [{ type: 'grid', cols: 2, rows: 2, field: 'a.b' }] } })).toBe('');
    expect(forged('local M = {}\nfunction M.on_ui() end\nreturn M', { ...manifest, ui: { id: 'p', title: 'P', elements: [{ type: 'grid', cols: 2, rows: 2 }] } })).toContain('manca field');
  });
});

describe('a thing with panels, from the Forge', () => {
  it('the Engineer writes them beside the code: what is no panel goes back to them with the reason, what is one enters the world and opens', async () => {
    const asked: string[] = [];
    const logic = `local M = {}
local function sit(id, user)
  ecs.set(user, "shop", { goods = { "grano", "sale" }, last = "" })
  ui.open(user, "wares", { entity = id })
end
function M.on_act(id, user, action) sit(id, user) end
function M.on_interact(id, user) sit(id, user) end
function M.on_ui(user, action, value, ctx)
  ecs.get(user, "shop").last = ctx.text
end
return M`;
    const good = { id: 'Wares', title: 'Il banco', elements: [{ type: 'list', id: 'goods', label: 'In vendita', field: 'shop.goods' }, { type: 'text', label: 'Scelto', field: 'shop.last' }] };
    class Engineer extends MockAiModels {
      override async text(call: TextCall): Promise<string> {
        if (call.task !== 'forge.code') return super.text(call);
        asked.push(call.prompt);
        const panels = asked.length === 1 ? [{ ...good, elements: [{ type: 'grid', label: '', cols: 99, rows: 2, field: 'shop.board' }, { type: 'canvas', label: '' }] }] : [good];
        return JSON.stringify({ logic, panels });
      }
    }
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: Object.assign(new Engineer(), { latency: 0 }) });
    const r = await k.forgeModule('un banco con la merce esposta', 'agente', 'object', true);
    expect(r.ok, r.summary).toBe(true);
    expect(asked).toHaveLength(2);
    expect(asked[1]).toContain(`cols da 1 a ${P.cols.value}`);
    expect(asked[1]).toContain('elemento di tipo sconosciuto «canvas»');
    // The name of the panel is the one the code calls it by, and the manifest holds the elements as the game reads them.
    const { manifest } = k.modules.get(r.id!)!;
    expect(manifest.ui).toEqual({ id: 'wares', title: 'Il banco', elements: good.elements });
    const id = thing(k, r.id!);
    const use = k.actionsFor(id).find((a) => a.id.startsWith('act:') || a.id === 'usa')!;
    await k.perform(id, use.id);
    expect(k.panelOpen()).toMatchObject({ module: r.id, panel: 'wares', entity: id });
    expect(k.usePanel('wares', { op: 'select', id: 'goods', index: 2 })).toBe(true);
    expect(k.panelFields()).toEqual({ 'shop.goods': ['grano', 'sale'], 'shop.last': 'sale' });
    expect(faults(k)).toEqual([]);
  }, 60_000);
});

describe('a panel opened by a module, alone', () => {
  it('a terminal: a line written, a screen that goes on, a game with the keys in a second panel; one goes away and it is closed', async () => {
    const files = universeWith('obj.terminal');
    const k = await bootWith({}, files);
    expect(k.validator.validateForged(manifestOf('obj.terminal'), logicOf('obj.terminal'), new Set())).toEqual([]);
    const id = thing(k, 'obj.terminal');
    const turns: Array<Record<string, unknown>> = [];
    const told: string[] = [];
    k.bus.on('ui:panel', (e) => turns.push(e));
    k.bus.on('ui:message', (m: { text: string }) => told.push(m.text));
    // It is a thing's: no tab of the inventory, and nothing opens it but its module.
    expect(k.uiPanels().filter((p) => p.module === 'obj.terminal').map((p) => [p.panel.id, p.tab])).toEqual([['terminal', false], ['maze', false]]);
    expect(k.openPanel('terminal')).toBe(false);
    await k.perform(id, 'usa');
    expect(k.panelOpen()).toMatchObject({ module: 'obj.terminal', panel: 'terminal', entity: id, by: 'obj.terminal' });
    expect(turns).toEqual([{ chi: 'me', module: 'obj.terminal', panel: 'terminal', n: 1, entity: id, by: 'obj.terminal' }]);
    const screen = () => String(k.panelFields()['terminal.screen']).split('\n');
    const write = (text: string) => k.usePanel('terminal', { op: 'text', id: 'line', text });
    expect(screen()).toEqual(['MULINO, macchina dei conti', 'Scrivi aiuto.']);
    expect(write('leggi conti')).toBe(true);
    expect(screen().slice(2)).toEqual(['> leggi conti', 'Grano 1200 sacchi', 'Sale 88 sacchi', 'Debiti: troppi']);
    // Each row in its ink, as long as the row.
    expect(String(k.panelFields()['terminal.ink']).split('\n').map((l) => l.length)).toEqual(screen().map((l) => l.length));
    write('leggi leggimi');
    write('ora');
    expect(screen().at(-1)).toMatch(/^Giorno 1, /);
    for (let i = 0; i < 6; i++) write('balla');
    expect(screen()).toHaveLength(12);
    expect(screen().every((l) => l.length <= 32)).toBe(true);
    // The game: the other panel takes the place of the first, on the same thing.
    write('  LABIRINTO ');
    expect(k.panelOpen()).toMatchObject({ panel: 'maze', entity: id });
    expect(write('aiuto')).toBe(SHUT);
    const maze = () => k.panelFields() as Record<string, string>;
    const way = wayOut(maze()['maze.map'], maze()['maze.floor']);
    expect(k.usePanel('maze', { op: 'key', key: 'up' })).toBe(true);
    expect(maze()['maze.steps']).toBe(0);
    for (const key of way.slice(0, -1)) expect(k.usePanel('maze', { op: 'key', key })).toBe(true);
    expect(maze()['maze.steps']).toBe(way.length - 1);
    k.usePanel('maze', { op: 'key', key: way.at(-1) });
    // Out: the terminal is back, and says so; the record is the module's, and lasts.
    expect(k.panelOpen()?.panel).toBe('terminal');
    expect(screen().at(-1)).toBe(`Labirinto: fuori in ${way.length} passi.`);
    expect(k.stores.get('obj.terminal', 'best')).toBe(way.length);
    write('esci');
    expect(k.panelOpen()).toBeUndefined();
    expect(turns.map((t) => t.panel)).toEqual(['terminal', 'maze', 'terminal', undefined]);
    expect(turns.at(-1)).toEqual({ chi: 'me' });
    // Nothing was said of an action that opened a window: the window is the answer.
    expect(told).toEqual([]);

    // One walks away from it, and it is closed; near again, it opens as it was left.
    const at = k.wandererCarpet();
    await k.perform(id, 'usa');
    moveTo(k, 'me', at.x - 3, at.y);
    ticks(k, 12);
    expect(k.panelOpen()?.panel).toBe('terminal');
    moveTo(k, 'me', at.x - P.reach.value - 2, at.y);
    ticks(k, 12);
    expect(k.panelOpen()).toBeUndefined();
    moveTo(k, 'me', at.x, at.y);
    await k.perform(id, 'usa');
    expect(screen().at(-1)).toBe('> esci');
    // The thing is no more: neither is its screen.
    k.ecs.destroy(id);
    ticks(k, 12);
    expect(k.panelOpen()).toBeUndefined();
    expect(faults(k)).toEqual([]);
  }, 120_000);

  it('a system has more than one panel: a tab each, but for the one that says it is none; one is before the wanderer at a time', async () => {
    const k = await bootWith({ 'prova.chiede': ASKER });
    const seen: Array<string | undefined> = [];
    k.bus.on('ui:panel', (e: { panel?: string }) => seen.push(e.panel));
    expect(k.uiPanels().filter((p) => p.module === 'prova.chiede').map((p) => [p.panel.id, p.tab])).toEqual([['plain', false], ['desk', true]]);
    expect(k.openPanel('plain')).toBe(false);
    expect(k.openPanel('desk')).toBe(true);
    // Opened again it is the same one; another takes its place.
    expect(k.openPanel('desk')).toBe(true);
    expect(k.openPanel('worksite')).toBe(true);
    expect(k.panelOpen()?.panel).toBe('worksite');
    // Closed by its name only when it is that one.
    k.closePanel('desk');
    expect(k.panelOpen()?.panel).toBe('worksite');
    k.closePanel();
    k.closePanel();
    expect(seen).toEqual(['desk', 'worksite', undefined]);
    // A rollback closes what was open: what was before the wanderer is not there any more.
    k.openPanel('desk');
    k.applyFiles({ ...k.files }, { reset: true });
    expect(k.panelOpen()).toBeUndefined();
  });

  it('`ui.open` is for the wanderer it is the doing of: what it says when it does not open', async () => {
    const k = await bootWith({ 'prova.chiede': ASKER }, manyPlayers(universeWith('obj.terminal')));
    const anna = k.addWanderer('anna', 'Anna')!;
    const me = bodyOf(k);
    const act = (what: string, on = me, who = 'me') => k.as(who, () => k.runModule('prova.chiede', 'on_act', on, k.wandererAt(who)!.entity, what).value);
    expect(act('open plain')).toBe('true');
    expect(k.panelOpen('me')).toMatchObject({ module: 'prova.chiede', panel: 'plain' });
    // Neither another wanderer, nor who is none.
    expect(act(`open plain ${anna}`)).toBe('false:user');
    expect(act('open plain 999999')).toBe('false:user');
    expect(k.panelOpen('anna')).toBeUndefined();
    expect(act('open nothing')).toBe('false:panel');
    // From a thing that is not there, or is too far.
    expect(act('from plain', 999999)).toBe('false:entity');
    const far = thing(k, 'obj.terminal', 'me', P.reach.value + 2);
    expect(act('from plain', far)).toBe('false:entity');
    // Another module's panel is opened too, and closed by who opened it.
    expect(act('open worksite')).toBe('true');
    expect(k.panelOpen('me')).toMatchObject({ module: 'sys.work', panel: 'worksite', by: 'prova.chiede' });
    expect(act('close')).toBe('true');
    // Not one it neither has nor opened; nor somebody else's.
    k.as('me', () => k.openPanel('worksite'));
    expect(act('close')).toBe('false');
    expect(act('close', me, 'anna')).toBe('false');
    expect(k.panelOpen('me')?.panel).toBe('worksite');
    // In the turn of a system nobody is doing anything: nothing opens, also to who plays alone.
    for (const world of [k, await bootWith({ 'prova.chiede': ASKER })]) {
      const a = world.ecs.get(world.ecs.query('asker')[0], 'asker');
      a.turn = 'ask';
      ticks(world, 2);
      expect(a.turn).toBe('false:user');
    }
    expect(faults(k)).toEqual([]);
  });

  it('a module is told when its panel opens and closes, and no other module is', async () => {
    const hears = (name: string, ui = true): TestModule => ({
      events: ['panel:opened', 'panel:closed'],
      singleton: { [name]: { log: '' } },
      ...(ui ? { ui: { id: name, title: name, elements: [{ type: 'label', label: 'x' }] } } : {}),
      logic: `local M = {}\nfunction M.on_event(name, data)\n  local e = ecs.get(ecs.first("${name}"), "${name}")\n  e.log = e.log .. name .. "=" .. data.panel .. "/" .. tostring(data.who == world.player()) .. ";"\nend\nreturn M`,
    });
    const k = await bootWith({ 'prova.uno': hears('uno'), 'prova.due': hears('due'), 'prova.tre': hears('tre', false) });
    const log = (name: string) => k.ecs.get(k.ecs.query(name)[0], name).log as string;
    k.openPanel('uno');
    k.openPanel('due');
    k.closePanel();
    ticks(k, 1);
    expect(log('uno')).toBe('panel:opened=uno/true;panel:closed=uno/true;');
    expect(log('due')).toBe('panel:opened=due/true;panel:closed=due/true;');
    expect(log('tre')).toBe('');
  });

  it('the bench of the Systems Hall runs the steps of the new elements', async () => {
    const logic = `local M = {}
function M.on_ui(user, action, value, ctx)
  local d = ecs.get(user, "desk")
  d.log = d.log .. action .. "=" .. tostring(value) .. (ctx.text and ("(" .. ctx.text .. ")") or "") .. (ctx.col and ("@" .. ctx.row .. "," .. ctx.col) or "") .. ";"
end
return M`;
    const manifest: Manifest = {
      id: 'mech.banco',
      name: 'Banco',
      kind: 'system',
      logic: 'logic.lua',
      order: 60,
      ui: [
        { id: 'one', title: 'Uno', elements: [{ type: 'list', id: 'goods', field: 'desk.goods' }, { type: 'input', id: 'line', max: 6 }] },
        { id: 'two', title: 'Due', elements: [{ type: 'grid', id: 'board', cols: 4, rows: 3, field: 'desk.board', keys: true }, { type: 'button', id: 'go', label: 'Vai' }] },
      ],
    };
    const steps = [{ type: 'select', action: 'goods', row: 2 }, { type: 'write', action: 'line', text: 'tre sacchi' }, { type: 'cell', action: 'board', row: 2, col: 3 }, { type: 'key', key: 'up' }, { type: 'button', action: 'go' }];
    const { cases, errors } = cleanCases([{ title: 'Il banco', story: 'Si prova tutto.', wanderer: { components: { desk: { log: '', goods: ['grano', 'sale'] } } }, steps, duration: 1, watch: ['desk.log'] }], manifest.ui, 5);
    expect(errors).toEqual([]);
    expect(cases[0].steps).toEqual([steps[0], { ...steps[1], text: 'tre sa' }, ...steps.slice(2)]);
    const k = await bootWith({});
    const done = await k.runBenchCase(manifest, logic, cases[0]);
    expect(done.errori).toEqual([]);
    expect(done.dopo['desk.log']).toBe('goods=2(sale)@;line=tre sa;board=7@2,3;key=up;go=nil;'.replace('(sale)@', '(sale)'));
    // A step on what the panels have not goes back to who wrote it.
    const wrong = cleanCases([{ title: 'x', steps: [{ type: 'select', action: 'line', row: 1 }, { type: 'write', action: 'goods', text: 'x' }, { type: 'cell', action: 'go', row: 1, col: 1 }, { type: 'key', key: 'escape' }], duration: 1, watch: ['desk.log'] }], manifest.ui, 5);
    expect(wrong.errors).toHaveLength(4);
  }, 60_000);
});

// ------------------------------------------------------------------------------------------------------------------ in a game of many

describe('a chessboard for two, and who watches', () => {
  it('each sees the game from their side, plays only at their turn, and leaves their place when they get up; the game lasts', async () => {
    const files = manyPlayers(universeWith('obj.chessboard'));
    const k = await bootWith({}, files);
    expect(k.validator.validateForged(manifestOf('obj.chessboard'), logicOf('obj.chessboard'), new Set())).toEqual([]);
    const id = thing(k, 'obj.chessboard', 'me', 1.5, 'prova#scacchi');
    const at = k.wandererCarpet();
    for (const [i, who] of ['anna', 'bruno', 'carla'].entries()) {
      k.addWanderer(who, who);
      moveTo(k, who, at.x + 1.5, at.y - 1 + i);
    }
    const sit = (who: string) => k.as(who, () => k.perform(id, 'act:play'));
    const press = (who: string, square: number) => k.as(who, () => k.usePanel('chess', { op: 'cell', id: 'board', index: square }));
    const sees = (who: string) => k.as(who, () => k.panelFields()) as Record<string, string>;
    const said: string[] = [];
    k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
    for (const who of ['anna', 'bruno', 'carla']) await sit(who);
    expect(['anna', 'bruno', 'carla'].map((w) => sees(w)['chess.seat'])).toEqual(['col bianco', 'col nero', 'guardi']);
    // Each their own side near them: the queen of the white is left of her king for the white, right of him for the black.
    expect(sees('anna')['chess.pieces'].slice(-8)).toBe('♜♞♝♛♚♝♞♜');
    expect(sees('bruno')['chess.pieces'].slice(-8)).toBe('♜♞♝♚♛♝♞♜');
    expect(sees('anna')['chess.ink'].slice(-8)).toBe('33333333');
    expect(sees('bruno')['chess.ink'].slice(-8)).toBe('44444444');
    expect(sees('carla')['chess.pieces']).toBe(sees('anna')['chess.pieces']);
    // The white: from e2 (row 7, column 5) to e4. What she holds she alone sees.
    const e2 = 53, e4 = 37;
    expect(press('anna', e2)).toBe(true);
    expect(sees('anna')['chess.squares'][e2 - 1]).toBe('2');
    expect(sees('bruno')['chess.squares']).not.toContain('2');
    expect(sees('carla')['chess.squares']).not.toContain('2');
    press('anna', e4);
    expect([sees('anna')['chess.pieces'][e4 - 1], sees('anna')['chess.pieces'][e2 - 1]]).toEqual(['♟', ' ']);
    expect([sees('bruno')['chess.pieces'][64 - e4], sees('bruno')['chess.ink'][64 - e4]]).toEqual(['♟', '3']);
    expect(sees('carla')['chess.turn']).toBe('il nero');
    expect(said).toEqual([]);
    // Not her turn; never who watches; not a move that piece makes.
    press('anna', 52);
    press('carla', 13);
    expect(said).toEqual(['Non tocca a te.', 'Non tocca a te.']);
    const before = sees('anna')['chess.pieces'];
    press('bruno', 64);
    press('bruno', 40);
    expect(sees('anna')['chess.pieces']).toBe(before);
    // Bruno's pawn from e7 to e5: on his board the fourth column, from the row next to the last.
    press('bruno', 52);
    press('bruno', 36);
    expect(sees('anna')['chess.pieces'][28]).toBe('♟');
    expect(sees('anna')['chess.ink'][28]).toBe('4');
    // Bruno gets up: his place is free, and the game goes on with who sits down.
    k.as('bruno', () => k.closePanel());
    ticks(k, 2);
    await sit('carla');
    expect(sees('carla')['chess.seat']).toBe('col nero');
    expect(sees('carla')['chess.pieces']).toBe([...sees('anna')['chess.pieces']].reverse().join(''));
    // Who leaves the world leaves the board.
    k.removeWanderer('anna');
    ticks(k, 2);
    await sit('me');
    expect((k.panelFields() as Record<string, string>)['chess.seat']).toBe('col bianco');
    // The game is the board's: a world opened again has it as it was left.
    k.saveState();
    const again = await bootWith({}, { ...k.files });
    await again.perform(thing(again, 'obj.chessboard', 'me', 1.5, 'prova#scacchi'), 'act:play');
    expect((again.panelFields() as Record<string, string>)['chess.pieces'][e4 - 1]).toBe('♟');
    expect(faults(k)).toEqual([]);
  }, 120_000);
});

/** A client that keeps what the server says, and nothing of a kernel. */
async function listener(server: SessionServer, id: string): Promise<{ client: SessionClient; got: ServerMsg[]; updates: () => Array<Extract<ServerMsg, { t: 'update' }>> }> {
  const { server: s, client: c } = fakeLink();
  const got: ServerMsg[] = [];
  c.onMessage((m) => got.push(JSON.parse(JSON.stringify(m))));
  server.connect(s);
  const client = new SessionClient(c, { id });
  await client.ready;
  return { client, got, updates: () => got.filter((m): m is Extract<ServerMsg, { t: 'update' }> => m.t === 'update') };
}

async function many(files: FileMap, modules: Record<string, TestModule> = {}): Promise<{ k: Kernel; server: SessionServer }> {
  const k = await Kernel.boot({ files: withModules(manyPlayers(files), modules), store: memoryStore(), ai: new MockAiModels() });
  return { k, server: new SessionServer(k) };
}

describe('the panels in a game of many', () => {
  it('a client hears of its own panel alone: all of it when it opens, then what changed, `null` when it closes', async () => {
    const { k, server } = await many(universeWith('obj.terminal'));
    const anna = await listener(server, 'anna');
    const bruno = await listener(server, 'bruno');
    const id = thing(k, 'obj.terminal', 'anna');
    const go = async (p: Promise<unknown>) => {
      for (let i = 0; i < 8; i++) server.tick(DT);
      return p;
    };
    expect(await go(anna.client.act({ t: 'action', entity: id, action: 'usa' }))).toMatchObject({ ok: true });
    const opened = anna.updates().filter((u) => u.panel);
    expect(opened).toHaveLength(1);
    expect(opened[0].panel).toEqual({ module: 'obj.terminal', id: 'terminal', n: expect.any(Number), fields: { 'terminal.screen': 'MULINO, macchina dei conti\nScrivi aiuto.', 'terminal.ink': `${'2'.repeat(26)}\n${'1'.repeat(13)}` } });
    expect(anna.client.panel?.fields['terminal.screen']).toContain('MULINO');
    // Nothing changes: nothing is said.
    await go(Promise.resolve());
    expect(anna.updates().filter((u) => u.panel)).toHaveLength(1);
    // The maze: the floor is said once, and with each step only what moved.
    await go(anna.client.act({ t: 'panel', panel: 'terminal', op: 'text', action: 'line', text: 'labirinto' }));
    const key = wayOut(String(anna.client.panel!.fields['maze.map']), String(anna.client.panel!.fields['maze.floor']))[0];
    await go(anna.client.act({ t: 'panel', panel: 'maze', op: 'key', key }));
    expect(Object.keys(anna.updates().filter((u) => u.panel).at(-1)!.panel!.fields).sort()).toEqual(['maze.map', 'maze.steps']);
    expect(anna.client.panel!.fields['maze.floor']).toBeDefined();
    expect(anna.client.panel!.fields['maze.steps']).toBe(1);
    // Closed.
    await go(anna.client.act({ t: 'panel', panel: 'maze', op: 'close' }));
    expect(anna.updates().at(-1)!.panel ?? anna.updates().filter((u) => u.panel !== undefined).at(-1)!.panel).toBeNull();
    expect(anna.client.panel).toBeUndefined();
    // Bruno, beside her all the time, has heard of none of it.
    expect(bruno.updates().length).toBeGreaterThan(0);
    expect(bruno.updates().some((u) => u.panel !== undefined || u.opened !== undefined)).toBe(false);
    expect(JSON.stringify(bruno.got.map((m) => ({ ...m, files: undefined })))).not.toContain('MULINO');
  }, 60_000);

  it('opened outside an action, a panel and a container reach the wanderer who caused the event, and nobody else (T773’s gap)', async () => {
    const { k, server } = await many(universeWith(), { 'prova.lettera': LETTER, 'prova.dono': GIFT });
    const anna = await thin(server, 'anna', 'Anna');
    const bruno = await thin(server, 'bruno', 'Bruno');
    const all = [anna, bruno];
    const got: Record<string, ServerMsg[]> = { anna: [], bruno: [] };
    anna.session.onMessage = ((was) => (m: ServerMsg) => (got.anna.push(m), was?.(m)))(anna.session.onMessage);
    bruno.session.onMessage = ((was) => (m: ServerMsg) => (got.bruno.push(m), was?.(m)))(bruno.session.onMessage);
    const shown: Record<string, unknown[]> = { anna: [], bruno: [] };
    for (const [name, c] of [['anna', anna], ['bruno', bruno]] as const) {
      c.k.bus.on('ui:panel', (e) => shown[name].push(['panel', e.panel]));
      c.k.bus.on('ui:container', (e) => shown[name].push(['container', c.k.container(e.id)?.inv.slots.some((s) => s?.item === 'item.pane')]));
    }
    run(server, all, 12);
    const at = k.as('anna', () => k.wandererCarpet());
    // Anna takes a thing from the ground: at the next tick the letter is before her.
    const lying = k.spawnItem('item.pane', at.x + 0.6, at.y, 1);
    run(server, all, 12);
    const mine = anna.k.ecs.query('pickup').find((e) => anna.k.ecs.get(e, 'pickup').item === 'item.pane')!;
    await ask(server, all, anna.k.perform(mine, 'raccogli'));
    run(server, all, 12);
    expect(k.ecs.alive.has(lying)).toBe(false);
    expect(k.panelOpen('anna')).toMatchObject({ module: 'prova.lettera', panel: 'letter' });
    expect(shown.anna).toEqual([['panel', 'letter']]);
    expect(anna.k.panelOpen()?.panel).toBe('letter');
    expect(anna.k.uiValue('letter.text')).toBe('Per anna');
    // What the panel does not name stays home.
    expect(anna.k.uiValue('letter.hidden')).toBeUndefined();
    // She answers on it, from her page: the same door.
    anna.k.usePanel('letter', { op: 'button', id: 'burn' });
    run(server, all, 12);
    expect(anna.k.uiValue('letter.text')).toBe('cenere');
    // She puts it down: the box opens before her, with what is in it.
    const box = k.spawnModuleEntity(k.modules.get('obj.chest')!, at.x + 1.5, at.y);
    k.ecs.set(box, 'gift_box', { yes: true });
    k.container(box)!.inv.slots[0] = { item: 'item.pane', count: 2 };
    run(server, all, 12);
    anna.k.dropSlot(anna.k.inventory().slots.findIndex((s) => s?.item === 'item.pane'), 1);
    run(server, all, 24);
    expect(shown.anna).toEqual([['panel', 'letter'], ['container', true]]);
    expect(countItem(k.as('anna', () => k.inventory()), 'item.pane')).toBe(0);
    // Bruno, who stood by, was shown nothing, and nothing of it was said to him.
    expect(shown.bruno).toEqual([]);
    expect(k.panelOpen('bruno')).toBeUndefined();
    const heard = got.bruno.filter((m): m is Extract<ServerMsg, { t: 'update' }> => m.t === 'update');
    expect(heard.length).toBeGreaterThan(0);
    expect(heard.some((u) => u.panel !== undefined || u.opened !== undefined)).toBe(false);
    expect(JSON.stringify(heard)).not.toContain('Per anna');
    expect(faults(k)).toEqual([]);
  }, 120_000);

  it('on the page of a client a tab opens at once and the server follows; what it opens, or refuses, holds', async () => {
    const { k, server } = await many(universeWith('mech.partita', 'obj.terminal'));
    const anna = await thin(server, 'anna', 'Anna');
    const all = [anna];
    const turns: Array<string | undefined> = [];
    anna.k.bus.on('ui:panel', (e: { panel?: string }) => turns.push(e.panel));
    run(server, all, 12);
    expect(anna.k.openPanel('partita')).toBe(true);
    expect(anna.k.panelOpen()?.panel).toBe('partita');
    expect(k.panelOpen('anna')).toBeUndefined();
    run(server, all, 12);
    expect(k.panelOpen('anna')?.panel).toBe('partita');
    await ask(server, all, Promise.resolve());
    k.as('anna', () => k.ecs.set(k.wandererEntity, 'partita', { noi: 3, loro: 1, via: false }));
    run(server, all, 12);
    expect(anna.k.uiValue('partita.noi')).toBe(3);
    // The world puts another before her: it takes the place of the tab, and the tab left does not come back.
    const id = thing(k, 'obj.terminal', 'anna');
    run(server, all, 12);
    const mine = anna.k.ecs.query('module').find((e) => anna.k.ecs.get(e, 'module').id === 'obj.terminal')!;
    await ask(server, all, anna.k.perform(mine, 'usa'));
    run(server, all, 12);
    await ask(server, all, Promise.resolve());
    run(server, all, 6);
    expect(anna.k.panelOpen()?.panel).toBe('terminal');
    expect(k.panelOpen('anna')).toMatchObject({ panel: 'terminal', entity: id });
    // She closes it: gone here at once, and there.
    anna.k.closePanel();
    expect(anna.k.panelOpen()).toBeUndefined();
    run(server, all, 12);
    await ask(server, all, Promise.resolve());
    run(server, all, 6);
    expect(k.panelOpen('anna')).toBeUndefined();
    expect(anna.k.panelOpen()).toBeUndefined();
    // Two openings and the thing's, no more: nothing flickers while the two sides agree.
    expect(turns).toEqual(['partita', 'terminal', undefined]);
    // A tab her files have and the server's do not is refused, and is gone from her page.
    const refused: string[] = [];
    anna.k.bus.on('ui:message', (m: { text: string }) => refused.push(m.text));
    anna.k.openPanel('partita');
    k.modules.delete('mech.partita');
    run(server, all, 12);
    await ask(server, all, Promise.resolve());
    expect(refused).toEqual(['quel pannello non si apre da qui']);
    expect(anna.k.panelOpen()).toBeUndefined();
  }, 120_000);

  it('the world begins again for a client: what was open is open no more', async () => {
    const { k, server } = await many(universeWith('mech.partita'));
    const anna = await thin(server, 'anna', 'Anna');
    run(server, [anna], 12);
    anna.k.openPanel('partita');
    run(server, [anna], 12);
    expect(anna.k.panelOpen()?.panel).toBe('partita');
    k.applyFiles({ ...k.files }, { reset: true });
    run(server, [anna], 24);
    expect(k.panelOpen('anna')).toBeUndefined();
    expect(anna.k.panelOpen()).toBeUndefined();
  }, 60_000);

  it('what comes of a panel from the wire is read, never taken as it came', () => {
    expect(readPanelView({ id: 'a', module: 'm', n: 3, fields: { 'c.f': 1, 'c.t': 'x', 'c.l': ['a', 2, { x: 1 }], 'c.o': { deep: 1 }, 'no': 1, '__proto__.x': 1, 'c.n': null, 'c.nan': Number.NaN } })).toEqual({ id: 'a', module: 'm', n: 3, fields: { 'c.f': 1, 'c.t': 'x', 'c.l': ['a', '2', ''], 'c.n': null } });
    for (const v of [null, 7, 'x', [], {}, { id: 'a', module: 'm', n: 1.5, fields: {} }, { id: 'a', module: 'm', n: 1, fields: [] }]) expect(readPanelView(v)).toBeUndefined();
  });
});

// ------------------------------------------------------------------------------------------------------------------------- on the page

describe('a panel on the page', () => {
  let close: (() => void) | undefined;
  afterEach(() => {
    close?.();
    close = undefined;
  });
  const el = (e: unknown) => e as PageElement;
  const win = { icon: () => ({}) as HTMLElement, chosen: () => undefined, moved: () => undefined };
  /** The panel open now, on the page. */
  const body = (k: Kernel): PanelBody => {
    const o = k.panelOpen()!;
    return new PanelBody(k, k.uiPanels().find((p) => p.module === o.module && p.panel.id === o.panel)!, win);
  };
  const rowsOf = (grid: PageElement, cols: number): string[] => {
    const all = grid.children.map((c) => c.textContent).join('');
    return Array.from({ length: Math.ceil(grid.children.length / cols) }, (_, r) => [...all].slice(r * cols, (r + 1) * cols).join('').trimEnd());
  };

  it('a terminal: what one writes goes with Enter, the screen follows, and what is half written stays', async () => {
    const k = await bootWith({}, universeWith('obj.terminal'));
    const page = openPage();
    close = page.close;
    await k.perform(thing(k, 'obj.terminal'), 'usa');
    const b = body(k);
    const root = el(b.root);
    const [grid] = root.all('uigrid');
    expect(grid.classList.contains('tall')).toBe(true);
    expect(grid.children).toHaveLength(32 * 12);
    expect(rowsOf(grid, 32).slice(0, 3)).toEqual(['MULINO, macchina dei conti', 'Scrivi aiuto.', '']);
    expect([grid.children[0].style.color, grid.children[0].style.background, grid.children[32].style.color]).toEqual(['#b7ffcf', '#04140a', '#2fae5e']);
    const line = root.all('uiline')[0];
    b.focus();
    expect(page.document.activeElement).toBe(line);
    line.value = 'elenco';
    // The keys of a line are the line's: the game does not hear them, and the panel has no keys of its own.
    let heard = 0;
    root.addEventListener('keydown', () => heard++);
    line.fire('keydown', { key: 'e', code: 'KeyE' });
    expect(heard).toBe(0);
    expect(b.key({ code: 'KeyW', target: line } as never, true)).toBe(false);
    line.fire('keydown', { key: 'Enter', code: 'Enter' });
    expect(line.value).toBe('');
    b.update(1000);
    expect(rowsOf(grid, 32).slice(2, 5)).toEqual(['> elenco', '  leggimi', '  conti']);
    // Half a line, and the world goes on under it.
    line.value = 'leg';
    for (let t = 1100; t < 2000; t += 16) b.update(t);
    expect(line.value).toBe('leg');
    expect(root.all('uiline')[0]).toBe(line);
  });

  it('a board: a click on a cell says which; a list says its row; a cell alone changes', async () => {
    const k = await bootWith({}, universeWith('obj.chessboard'));
    const page = openPage();
    close = page.close;
    await k.perform(thing(k, 'obj.chessboard'), 'act:play');
    const b = body(k);
    const [grid] = el(b.root).all('uigrid');
    expect(grid.classList.contains('pick')).toBe(true);
    expect(rowsOf(grid, 8)[0]).toBe('♜♞♝♛♚♝♞♜');
    // The first square of the board, at the far left, is light; the one beside it is dark.
    expect([grid.children[0].style.background, grid.children[1].style.background]).toEqual(['#d9b98a', '#8a5c36']);
    grid.children[52].click();
    b.update(1000);
    expect(grid.children[52].style.background).toBe('#d8c24a');
    grid.children[36].click();
    b.update(2000);
    expect([grid.children[36].textContent, grid.children[52].textContent]).toEqual(['♟', ' ']);
    // Between two cells there is nothing to press.
    grid.click();
    expect(faults(k)).toEqual([]);
  });

  it('the keys of a grid: pressed on the keyboard or with a finger, held they are said again, and never too often', async () => {
    const k = await bootWith({}, universeWith('obj.terminal'));
    const page = openPage();
    close = page.close;
    await k.perform(thing(k, 'obj.terminal'), 'usa');
    k.usePanel('terminal', { op: 'text', id: 'line', text: 'labirinto' });
    const b = body(k);
    expect(b.hearsKeys).toBe(true);
    const root = el(b.root);
    const steps = () => Number((k.panelFields() as Record<string, number>)['maze.steps']);
    const [first] = wayOut(...(['maze.map', 'maze.floor'].map((f) => String(k.panelFields()[f])) as [string, string]));
    const code = { up: 'ArrowUp', down: 'KeyS', left: 'KeyA', right: 'ArrowRight' }[first as 'up'];
    expect(b.key({ code, target: root } as never, true)).toBe(true);
    b.key({ code, target: root } as never, false);
    expect(steps()).toBe(1);
    // Another key is the game's (the window's own way out, for one); so is one with Ctrl.
    expect(b.key({ code: 'Escape', target: root } as never, true)).toBe(false);
    expect(b.key({ code, ctrlKey: true, target: root } as never, true)).toBe(false);
    // A button of it does not take the keyboard from the grid; one reached with Tab is pressed with Enter, and the arrows are still the grid's.
    const back = root.children.find((c) => c.tagName === 'button')!;
    expect(back.fire('pointerdown')).toBe(true);
    expect(b.key({ code: 'Enter', target: back } as never, true)).toBe(false);
    expect(b.key({ code: 'KeyW', target: back } as never, true)).toBe(true);
    b.key({ code: 'KeyW', target: back } as never, false);
    // With a finger: the pad under the grid.
    const pad = root.all('uikeys')[0];
    expect(pad.children.map((c) => c.textContent)).toEqual(['▲', '◀', '▼', '▶', '●', '○']);
    pad.children[4].fire('pointerdown', { pointerType: 'touch' });
    pad.children[4].fire('pointerup');
    // Each in its turn: the W of before, then the finger's.
    b.update(performance.now() + 5000);
    b.update(performance.now() + 6000);
    expect(steps()).toBe(0);
  });

  it('a press is said at once, two quick ones one after the other, a held one again and again within the Contract’s pace', () => {
    const said: Array<[string, number]> = [];
    let now = 0;
    const keys = new KeyPresses((k) => said.push([k, now]));
    const until = (t: number) => {
      for (; now <= t; now += 5) keys.step(now);
    };
    keys.down('up', 0);
    keys.up('up');
    keys.down('left', 0);
    keys.up('left');
    until(300);
    expect(said.map(([k]) => k)).toEqual(['up', 'left']);
    expect(said[0][1]).toBe(0);
    keys.down('right', now);
    // The keyboard repeats the press by itself: it is the same one.
    for (let i = 0; i < 50; i++) keys.down('right', now);
    const from = now;
    until(from + 2000);
    keys.up('right');
    until(from + 3000);
    const right = said.filter(([k]) => k === 'right').map(([, t]) => t);
    expect(right[0] - from).toBeLessThan(10);
    expect(right[1] - right[0]).toBeGreaterThanOrEqual(250);
    expect(right.length).toBeGreaterThan(10);
    for (let i = 1; i < said.length; i++) expect(said[i][1] - said[i - 1][1]).toBeGreaterThanOrEqual(1000 / P.uses.value);
    // The window loses the page: nothing stays held.
    keys.down('up', now);
    keys.release();
    const count = said.length;
    until(now + 2000);
    expect(said).toHaveLength(count);
  });
});

describe('the seed', () => {
  it('its own panel is read as it was: a tab, with what it shows and its button', async () => {
    const k = await bootWith({}, bundledFiles);
    expect(k.uiPanels().map((p) => [p.module, p.panel.id, p.tab])).toEqual([['sys.work', 'worksite', true]]);
    expect(panelErrors(k.modules.get('sys.work')!.manifest.ui)).toEqual([]);
  });
});
