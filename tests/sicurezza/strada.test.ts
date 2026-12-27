// V-082 (T835, ADR-0455): what stands along the streets says something to everybody near: a post, a sign, a signal a module drives. What a module may do with it is bounded (rule 8e): how many
// things it shows doing something in a tick, what of; the words of a \`status\` reach a client cut and cleaned, and nothing else of the component does (rule 8f); what the kernel knows of a post
// (what it was written from, the list of the world with what the Sculptor is told) stays home; a list of the outdoor things that would do more than a list is refused (rule 2).
import { beforeAll, describe, expect, it } from 'vitest';
import { bundledFiles } from '../../src/kernel/bundle';
import { publicFiles } from '../../src/session/files';
import { SessionServer } from '../../src/session/server';
import { Validator } from '../../src/kernel/validator';
import { ENTITY_PARTS } from '../../src/session/protocol';
import { LUA_LIMITS } from '../../src/kernel/contract';
import { propsProblems } from '../../src/kernel/agents/props';
import { PROPS_FILE, startingProps, writeWorldProps, type WorldProp } from '../../src/kernel/worldprops';
import { boot, clearField, withCarriers } from '../carriers';
import { run, thin } from '../fleet';
import type { ThinClient } from '../../src/session/thin';

const NOISY = `local M = {}
function M.update(dt)
  local n = 0
  ecs.each("signal, pos", function(id) for i = 1, 40 do world.form_show(id, i % 2 == 0 and "go-x" or "go-y") n = n + 1 end end)
  ecs.set(world.player(), "tried", { n = n, me = world.form_show(world.player(), "go-x"), none = world.form_show(999999, "go-x"), odd = world.form_show("1", {}) })
end
return M`;

const files = () => ({
  ...withCarriers({ mode: 'multiplayer', death: 3 }),
  'modules/prova.rumore/manifest.json': JSON.stringify({ id: 'prova.rumore', name: 'Rumore', kind: 'system', version: '0.1.0', description: 'prova', logic: 'logic.lua', order: 90 }),
  'modules/prova.rumore/logic.lua': NOISY,
});

describe('V-082 · ciò che sta lungo le strade parla a tutti, entro i suoi tetti', () => {
  let k: Awaited<ReturnType<typeof boot>>, server: SessionServer, all: ThinClient[], signal: number, post: number;
  beforeAll(async () => {
    k = await boot(files());
    k.carpet()!.active = false;
    server = new SessionServer(k);
    all = [await thin(server, 'anna', 'Anna'), await thin(server, 'bruno', 'Bruno')];
    const { x0, y0 } = clearField(k);
    for (const id of ['anna', 'bruno']) k.as(id, () => Object.assign(k.carpet()!, { ox: x0 + 3, oy: y0 + 3 }));
    signal = k.spawnModuleEntity(k.modules.get('object.signal')!, x0 + 4.5, y0 + 4.5);
    post = k.spawnModuleEntity(k.modules.get('object.signpost')!, x0 + 2.5, y0 + 4.5);
    k.ecs.set(signal, 'spot', { name: 'segnale' });
    k.ecs.set(post, 'spot', { name: 'palo', about: 'Dice dove si va.', secret: 'i conti del kernel' });
    k.ecs.set(post, 'sign', { text: '→ Mulino, 40 passi', marks: [{ name: 'una terra che il master tiene per sé' }] });
    run(server, all, 90);
  }, 120_000);

  it('V-082 ognuno vede lo stesso segnale: ciò che mostra e ciò che dice, una riga tagliata; mai altro', () => {
    k.ecs.set(signal, 'status', { text: `via libera\u0000 ${'a'.repeat(3000)}`, who: 'anna' });
    run(server, all, 6);
    for (const c of all) {
      const e = c.k.ecs.query('module').find((id) => c.k.ecs.get(id, 'module').id === 'object.signal')!;
      expect(c.k.ecs.get(e, 'form').show).toEqual(k.ecs.get(signal, 'form').show);
      const said = c.k.ecs.get(e, 'status');
      expect(Object.keys(said)).toEqual(['text']);
      expect(said.text.length).toBeLessThanOrEqual(800);
      const p = c.k.ecs.get(e, 'pos'), o = c.k.carpet()!;
      const hover = c.k.hoverAt(p.x - o.ox, p.y - o.oy) as { extra?: string };
      expect(hover.extra!.length).toBeLessThanOrEqual(80);
      expect(hover.extra).toMatch(/^via libera\s/);
      const s = c.k.ecs.query('module').find((id) => c.k.ecs.get(id, 'module').id === 'object.signpost')!;
      expect(c.k.ecs.get(s, 'spot')).toEqual({ name: 'palo', about: 'Dice dove si va.' });
      expect(c.k.ecs.get(s, 'sign')).toEqual({ text: '→ Mulino, 40 passi' });
    }
    expect(ENTITY_PARTS).not.toContain('signal');
  });

  it('V-082 un modulo mostra al più tante cose a tick, mai un viandante, mai ciò che non c’è; oltre ha il suo guasto', () => {
    const body = k.wandererAt('anna')!.entity;
    const tried = k.ecs.query('tried').map((e) => k.ecs.get(e, 'tried'))[0];
    expect(tried).toMatchObject({ me: false, none: false, odd: false });
    expect(k.ecs.get(body, 'form').show).toBeUndefined();
    expect(LUA_LIMITS.forms.shows.value).toBe(64);
    // Two signals: eighty shows in a tick.
    const p = k.ecs.get(signal, 'pos');
    k.spawnModuleEntity(k.modules.get('object.signal')!, p.x + 1, p.y);
    run(server, all, 3);
    expect(k.faults.list().map((f) => f.key)).toContain('module:prova.rumore:form');
  });

  it('V-082 l’elenco degli arredi non apre altro: un posto inventato, un nome che rompe la quarta parete, due segnali tornano indietro; al client mai l’aspetto per lo Scultore', () => {
    const v = new Validator({ check: () => undefined } as never);
    const base = startingProps('moderno');
    const signal: WorldProp = { key: 'light', name: 'semaforo', description: 'Dice chi passa.', look: 'a post', class: 'monument', places: ['street'], tiles: [1, 1, 3], spot: 'road.signal' };
    const file = (list: unknown[]) => v.validateFile(PROPS_FILE, JSON.stringify({ props: list }));
    expect(file([...base, signal])).toEqual([]);
    expect(file([...base, { ...signal, spot: 'race.runner' }]).join()).toMatch(/spot/);
    expect(file([...base, signal, { ...signal, key: 'light-2' }]).join()).toMatch(/una cosa sola/);
    expect(propsProblems([...base, { ...signal, description: 'Lo ha messo il kernel del gioco.' }], [], []).join()).toMatch(/quarta parete/);
    const out = publicFiles({ ...bundledFiles, [PROPS_FILE]: writeWorldProps([...base, signal]) });
    expect(out[PROPS_FILE]).toContain('"spot"');
    expect(out[PROPS_FILE]).not.toContain('a post');
  });
});
