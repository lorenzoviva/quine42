// V-074 (T783, ADR-0433): the keys and the aim a client says, the tool it uses on nothing, and the lines of sight a module asks. A lie goes no
// farther than the reach and moves only who says it; a flood costs a client its own words; what one points at is told to nobody; a shot is stopped by the
// wall of the server's world, whatever the client says; and no module looks along so many lines that the world waits.

import { describe, expect, it } from 'vitest';
import { LUA_LIMITS } from '../../src/kernel/contract';
import { Kernel } from '../../src/kernel/kernel';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { memoryStore } from '../../src/kernel/repo';
import { fakeLink, type ServerMsg } from '../../src/session/protocol';
import { LIMITS, SessionServer } from '../../src/session/server';
import { bootWith, DT, manyPlayers, singleton, type TestModule } from '../eventi';
import { armed, bootArmed, browser, frames, RIFLE, seenOf, shotOf, wield } from '../mira';
import { moveTo } from '../pannelli';

const REACH = LUA_LIMITS.input.reach.value;
/** A client that says what it likes. */
function liar(server: SessionServer, id: string) {
  const { server: s, client } = fakeLink();
  const got: ServerMsg[] = [];
  let closed = false;
  client.onMessage((m) => got.push(m));
  client.onClose(() => (closed = true));
  server.connect(s);
  client.send({ t: 'join', id });
  server.tick(DT);
  let seq = 0;
  return {
    got,
    say: (m: Record<string, unknown>) => client.send(m as never),
    ask: (m: Record<string, unknown>) => (client.send({ seq: ++seq, ...m } as never), seq),
    answer: (n: number) => got.find((m): m is Extract<ServerMsg, { t: 'result' }> => m.t === 'result' && m.seq === n),
    closed: () => closed,
  };
}
const moduleFaults = (k: Kernel) => k.faults.list().filter((f) => f.key.startsWith('module:')).map((f) => `${f.key}: ${f.message}`);

describe('V-074 · i tasti e la mira dei client, il tiro senza bersaglio, le linee di vista dei moduli', () => {
  it('V-074 una mira falsa: ciò che non è due numeri finiti non è una mira, ciò che è lontano si taglia, e muove solo la sua', async () => {
    const k = await bootArmed(true);
    const server = new SessionServer(k);
    const anna = liar(server, 'anna');
    liar(server, 'bruno');
    wield(k, 'anna', RIFLE);
    wield(k, 'bruno', RIFLE);
    const far = [[1e300, 1e300], [-1e9, 3], [12.1, 0], [0, -4000], [Number.MAX_VALUE, -Number.MAX_VALUE]];
    for (const aim of far) {
      anna.say({ t: 'keys', held: [], aim });
      server.tick(DT);
      const at = k.wandererAt('anna')!, a = seenOf(k, 'anna');
      expect(Math.hypot(a.x - at.x, a.y - at.y), String(aim)).toBeLessThanOrEqual(REACH + 1e-9);
      expect(Math.hypot(a.dx, a.dy), String(aim)).toBeCloseTo(1, 9);
      expect(Math.sign(a.dx) * Math.sign(aim[0]), String(aim)).toBeGreaterThanOrEqual(0);
    }
    // Then what is no aim: where one faces, as who has no cursor.
    const facing = () => {
      const at = k.wandererAt('anna')!, a = seenOf(k, 'anna');
      return [a.x - at.x, a.y - at.y];
    };
    for (const aim of [null, 'x', 7, {}, [], [1], [1, 2, 3], ['1', '2'], [null, 1], [{}, []], { 0: 1, 1: 2, length: 2 }, { __proto__: [3, 3] }]) {
      anna.say({ t: 'keys', held: [], aim: [5, 0] });
      server.tick(DT);
      anna.say({ t: 'keys', held: [], aim });
      server.tick(DT);
      expect(Math.hypot(...(facing() as [number, number])), JSON.stringify(aim)).toBeCloseTo(LUA_LIMITS.input.ahead.value, 9);
    }
    // Bruno's never moved.
    const b = k.wandererAt('bruno')!, seen = seenOf(k, 'bruno');
    expect(Math.hypot(seen.x - b.x, seen.y - b.y)).toBeCloseTo(LUA_LIMITS.input.ahead.value, 9);
    expect(moduleFaults(k)).toEqual([]);
  });

  it('V-074 la mira di chi non ha in mano niente che mira non si tiene, e non torna quando lo prende', async () => {
    const k = await bootArmed(true);
    const server = new SessionServer(k);
    const anna = liar(server, 'anna');
    anna.say({ t: 'keys', held: [], aim: [6, 6] });
    server.tick(DT);
    wield(k, 'anna', RIFLE);
    server.tick(DT);
    const at = k.wandererAt('anna')!, a = seenOf(k, 'anna');
    expect(Math.hypot(a.x - at.x, a.y - at.y)).toBeCloseTo(LUA_LIMITS.input.ahead.value, 9);
  });

  it('V-074 a raffica: oltre il ritmo la mira cade, i tasti no; di pressioni ne aspettano poche; il collegamento resta', async () => {
    const k = await bootArmed(true);
    const server = new SessionServer(k);
    const anna = liar(server, 'anna');
    wield(k, 'anna', RIFLE);
    server.tick(DT);
    // As many as the door lets in at once, each another way, in one tick; the last one lets go of the key.
    const n = LIMITS.burst - 5;
    for (let i = 0; i < n; i++) anna.say({ t: 'keys', held: i === n - 1 ? [] : ['use'], pressed: ['use', 'alt'], aim: [i / 10, 1] });
    server.tick(DT);
    const at = k.wandererAt('anna')!, a = seenOf(k, 'anna');
    expect(a.x - at.x).toBeLessThanOrEqual(LIMITS.aimBurst / 10 + 0.25);
    expect(a.held).toBe('');
    for (let i = 0; i < 30; i++) server.tick(DT);
    expect(seenOf(k, 'anna')).toMatchObject({ use: LUA_LIMITS.input.presses.value, alt: LUA_LIMITS.input.presses.value });
    expect(anna.closed()).toBe(false);
    // A list without end, names nobody has, what is no list: nothing of it is a press, and what is held is only what the Contract names.
    for (const pressed of [Array.from({ length: 1e5 }, () => 'jump'), ['__proto__', 'constructor', 7, null, {}], 'use', { length: 3 }, 5]) {
      anna.say({ t: 'keys', held: ['fly', '__proto__', null], pressed });
      server.tick(DT);
    }
    for (let i = 0; i < 10; i++) server.tick(DT);
    expect(seenOf(k, 'anna')).toMatchObject({ use: LUA_LIMITS.input.presses.value, alt: LUA_LIMITS.input.presses.value, up: 0, held: '' });
    expect(moduleFaults(k)).toEqual([]);
  });

  it('V-074 dove uno mira e che cosa preme non va a nessun altro client, né torna a lui', async () => {
    const k = await bootArmed(true);
    const server = new SessionServer(k);
    const anna = await browser(server, 'anna'), bruno = await browser(server, 'bruno');
    frames(server, [anna, bruno], 6);
    wield(k, 'anna', RIFLE);
    frames(server, [anna, bruno], 12);
    // The two stand near: Bruno sees her, and what she holds.
    const b = k.wandererAt('bruno')!;
    expect(Math.hypot(k.wandererAt('anna')!.x - b.x, k.wandererAt('anna')!.y - b.y)).toBeLessThan(server.near);
    for (const x of [anna, bruno]) x.got.length = 0;
    anna.cursor = { x: 7.25, y: -5.75 };
    anna.thin.k.input.setHeld('alt', true);
    frames(server, [anna, bruno], 30);
    expect(seenOf(k, 'anna').held).toBe('alt;');
    for (const x of [anna, bruno]) {
      const wire = JSON.stringify(x.got);
      expect(wire).not.toMatch(/"aim"|"pressed"|"held":\[/);
      expect(wire).not.toMatch(/7\.25|-5\.75/);
    }
    expect(bruno.got.length).toBeGreaterThan(0);
  });

  it('V-074 il tiro senza bersaglio: solo lo strumento impugnato, dal corpo che ha il server; ogni altra azione senza una cosa è rifiutata', async () => {
    const k = await bootArmed(true);
    const server = new SessionServer(k);
    const anna = liar(server, 'anna');
    // Nothing in hand: nothing runs.
    let n = anna.ask({ t: 'action', action: 'strumento' });
    server.tick(DT);
    expect(shotOf(k, 'anna')).toBeUndefined();
    expect(anna.answer(n)).toMatchObject({ messages: ['Non impugni nulla (1–6 o inventario).'] });
    wield(k, 'anna', RIFLE);
    n = anna.ask({ t: 'action', action: 'strumento', x: 900, y: 900, user: 1 });
    server.tick(DT);
    expect(shotOf(k, 'anna')!.n).toBe(1);
    // A thing that is not there is not «nothing»: it is refused, as it was.
    for (const entity of [-1, 1e9, 'x', null, {}, 1.5]) {
      n = anna.ask({ t: 'action', action: 'strumento', entity });
      server.tick(DT);
      expect(anna.answer(n), String(entity)).toMatchObject({ ok: false });
    }
    for (const action of ['raccogli', 'apri', 'usa', 'prendi', 'helm', 'esamina', 'modello:open', '', undefined]) {
      n = anna.ask({ t: 'action', action });
      server.tick(DT);
      expect(anna.answer(n), String(action)).toMatchObject({ ok: false });
    }
    expect(shotOf(k, 'anna')!.n).toBe(1);
  });

  it('V-074 non si spara attraverso un muro, ovunque il client dica di mirare: la linea la fa il mondo del server', async () => {
    const files = manyPlayers(armed());
    files[`modules/${RIFLE}/logic.lua`] = `local M = {}
function M.on_action(user, target, item)
  local a, p = input.aim(user), world.player_pos()
  local r = world.cast(p.x, p.y, a.dx, a.dy, 12, { tag = "bersaglio" })
  if r.id and world.has_tag(r.id, "bersaglio") then world.break_entity(r.id) return "Colpito." end
  return "Il colpo si ferma: " .. tostring(r.hit)
end
return M`;
    files['modules/prova.uomo/manifest.json'] = JSON.stringify({ id: 'prova.uomo', name: 'Uomo', kind: 'entity', appearance: { glyph: 'u', color: '#ffffff' }, physics: { solid: false, radius: 0.35 }, tags: ['bersaglio'] });
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    const server = new SessionServer(k);
    const anna = liar(server, 'anna');
    for (let i = 0; i < 200 && k.chunkAt(0, 0)?.stage !== 'planned'; i++) {
      server.tick(DT);
      await new Promise((r) => setTimeout(r, 15));
    }
    for (const id of k.ecs.query('body')) if (!k.ecs.has(id, 'player')) k.ecs.destroy(id);
    server.tick(DT);
    // A row where nothing is, six tiles long.
    let at: { x: number; y: number } | undefined;
    for (let y = -8; y < 8 && !at; y++) for (let x = -8; x < 2 && !at; x++) if ([0, 1, 2, 3, 4, 5, 6].every((i) => k.free(x + i + 0.5, y + 0.5, 0.4) && k.chunkAt(x + i, y)?.stage === 'planned') && k.sees(x + 0.5, y + 0.5, x + 6.5, y + 0.5)) at = { x: x + 0.5, y: y + 0.5 };
    expect(at).toBeDefined();
    moveTo(k, 'anna', at!.x, at!.y);
    wield(k, 'anna', RIFLE);
    const man = () => k.spawnModuleEntity(k.modules.get('prova.uomo')!, at!.x + 5, at!.y);
    const shoot = async (aim: number[]) => {
      anna.say({ t: 'keys', held: [], pressed: ['use'], aim });
      const n = anna.ask({ t: 'action', action: 'strumento' });
      server.tick(DT);
      await Promise.resolve();
      return anna.answer(n)?.messages?.at(-1);
    };
    let target = man();
    expect(await shoot([5, 0])).toBe('Colpito.');
    expect(k.ecs.alive.has(target)).toBe(false);
    // A wall between them, in the server's world.
    target = man();
    const wall = Object.entries(k.palette).find(([, t]) => t.solid && t.layer === 'wall')![0];
    k.as('anna', () => expect(k.setTile(Math.floor(at!.x) + 2, Math.floor(at!.y), wall)).toBe(true));
    for (const aim of [[5, 0], [12, 0], [2.5, 0], [1e9, 0]]) expect(await shoot(aim), String(aim)).toBe('Il colpo si ferma: ground');
    expect(k.ecs.alive.has(target)).toBe(true);
  }, 60_000);

  it('V-074 un modulo che guarda senza fine: si ferma alla sua quota, ha il suo guasto, gli altri vedono, e il tick dopo vede di nuovo', async () => {
    const greedy: TestModule = {
      order: 61,
      singleton: { greedy: { on: 0, yes: 0, no: 0 } },
      logic: `local M = {}
function M.update(dt)
  local g = ecs.get(ecs.first("greedy"), "greedy")
  if g.on == 0 then return end
  g.yes, g.no = 0, 0
  for i = 1, 3000 do
    local r = world.cast(0.5, 0.5, 1, 0.3, 32)
    if r.d > 0 then g.yes = g.yes + 1 else g.no = g.no + 1 end
  end
  g.los = world.los(0.5, 0.5, 0.5, 0.5)
end
return M`,
    };
    const other: TestModule = {
      order: 62,
      singleton: { other: { sees: false } },
      logic: 'local M = {}\nfunction M.update(dt) ecs.get(ecs.first("other"), "other").sees = world.los(0.5, 0.5, 0.5, 0.5) end\nreturn M',
    };
    const k = await bootWith({ 'prova.greedy': greedy, 'prova.other': other }, undefined, { develop: true });
    const g = singleton<{ on: number; yes: number; no: number; los: boolean }>(k, 'greedy');
    g.on = 1;
    k.tick(DT);
    expect(g.yes).toBeGreaterThan(5);
    expect(g.yes).toBeLessThanOrEqual(LUA_LIMITS.sight.tiles.value);
    expect(g.yes + g.no).toBe(3000);
    expect(g.los).toBe(false);
    expect(singleton<{ sees: boolean }>(k, 'other').sees).toBe(true);
    expect(k.faults.list().map((f) => f.key)).toContain('module:prova.greedy:sight');
    const first = g.yes;
    k.tick(DT);
    expect(g.yes).toBe(first);
    g.on = 0;
    for (let i = 0; i < 90; i++) k.tick(DT);
    expect(k.faults.list().map((f) => f.key)).not.toContain('module:prova.greedy:sight');
  }, 60_000);

  it('V-074 ciò che non è una linea: numeri senza fine, testi, tabelle; mai un ciclo, mai un guasto del kernel', async () => {
    const odd: TestModule = {
      order: 61,
      singleton: { odd: { log: '' } },
      logic: `local M = {}
function M.probe()
  local inf, nan, out = math.huge, 0 / 0, {}
  local bad = { inf, -inf, nan, 1e300, -1e300, 2 ^ 53, "1", {}, true }
  for _, v in ipairs(bad) do
    out[#out + 1] = tostring(world.los(v, 0, 0, 0)) .. tostring(world.los(0, 0, 0, v)) .. tostring(world.los(v, v, v, v))
    world.los(0, 0, 1, 0, v, v)
    local a, b, c = world.cast(v, 0, 1, 0, 8), world.cast(0, 0, v, 0, 8), world.cast(0, 0, 1, 0, v)
    world.cast(0, 0, 1, 0, 4, { tag = v, z = v })
    for _, r in ipairs({ a or false, b or false, c or false }) do if r and not (r.d >= 0 and r.d <= 32) then return "a line of " .. tostring(r.d) end end
    input.aim(v)
    input.pressed(v, v)
  end
  return table.concat(out, ",")
end
return M`,
    };
    const k = await bootWith({ 'prova.odd': odd }, undefined, { develop: true });
    const t = performance.now();
    const { value, failed } = k.runModule('prova.odd', 'probe');
    expect(failed, moduleFaults(k).join()).toBe(false);
    expect(value).toMatch(/^(falsefalsefalse,?)+$/);
    expect(performance.now() - t).toBeLessThan(2000);
    expect(k.faults.list().filter((f) => f.key.startsWith('kernel'))).toEqual([]);
  }, 60_000);
});
