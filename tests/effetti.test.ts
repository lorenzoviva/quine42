// The sounds and the effects a module makes one hear and see (T784, ADR-0439): from Lua to the page alone and to the clients of a game of many, how
// loud from where, what the renderer makes of an effect. What a module may not do with them is in `sicurezza/effetti.test.ts` (V-077).

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SoundDirector, readPrograms } from '../src/audio/director';
import type { SoundPlace } from '../src/audio/sfx';
import { buildEngineerContext, ENGINEER_CONTEXT_LIMIT } from '../src/kernel/agents/engineer';
import { bundledFiles } from '../src/kernel/bundle';
import { LUA_FLASHES, LUA_LIMITS } from '../src/kernel/contract';
import { CUE_SEEDS, flashOf, loudness, sideOf, worldSounds } from '../src/kernel/cues';
import { Flashes, glowAt, piecesOf, pieceSize, pieceStep, SHAKE_MOST, shakeAt } from '../src/render/flashes';
import { SessionServer } from '../src/session/server';
import { heard, join, open, run, world } from './effetti';
import { DT, manyPlayers } from './eventi';

const L = LUA_LIMITS.cues;

describe('i suoni e gli effetti da Lua', () => {
  it('un suono: il programma della libreria, un’istanza fra poche, dove; il mondo non ne tiene niente', async () => {
    const k = await open();
    const cues = heard(k);
    const p = k.wandererCarpet();
    k.tick(DT);
    const files = k.files, entities = k.ecs.alive.size;
    expect(run(k, 'sound', 'forge-hammer', p.x + 2, p.y)).toEqual({ ok: true });
    expect(cues).toEqual([{ sound: 'sound-effect-forge-hammer', seed: expect.any(Number), x: expect.closeTo(p.x + 2, 1), y: expect.closeTo(p.y, 1) }]);
    const seeds = new Set<number>();
    for (let i = 0; i < 120; i++) {
      k.tick(DT);
      if (i % 6 === 0) run(k, 'sound', 'forge-hammer', p.x, p.y);
    }
    for (const c of cues) if ('sound' in c) seeds.add(c.seed);
    expect(seeds.size).toBeGreaterThan(1);
    for (const s of seeds) expect(s >= 1 && s <= CUE_SEEDS && Number.isInteger(s)).toBe(true);
    expect(k.files).toBe(files);
    expect(k.ecs.alive.size).toBe(entities);
  }, 60_000);

  it('un effetto: ciò che non dice lo dice il Contratto, ciò che è troppo è il suo massimo', async () => {
    const k = await open();
    const cues = heard(k);
    const p = k.wandererCarpet();
    k.tick(DT);
    expect(run(k, 'flash', 'spark', p.x + 5, p.y)).toEqual({ ok: true });
    expect(run(k, 'flash', 'glow', p.x + 5, p.y, { color: '#FF0000', size: 90, seconds: 90, z: 3 })).toEqual({ ok: true });
    const S = LUA_FLASHES.spark, G = LUA_FLASHES.glow;
    expect(cues[0]).toMatchObject({ flash: 'spark', color: S.color, size: S.size.unsaid, seconds: S.seconds.unsaid });
    expect(cues[0]).not.toHaveProperty('z');
    expect(cues[1]).toMatchObject({ flash: 'glow', color: '#ff0000', size: G.size.most, seconds: G.seconds.most, z: 3 });
    // A shake has no colour.
    expect(flashOf('shake', 0, 0, '#ff0000')).toEqual({ ok: { flash: 'shake', x: 0, y: 0, size: 1, seconds: 0.4 } });
  }, 60_000);

  it('lontano da tutti non si sente: è sì, non costa niente e non parte', async () => {
    const k = await open();
    const cues = heard(k);
    const p = k.wandererCarpet();
    for (let i = 0; i < 60; i++) {
      k.tick(DT);
      expect(run(k, 'sound', 'forge-hammer', p.x + L.reach.value + 1, p.y).ok).toBe(true);
    }
    expect(cues).toEqual([]);
    expect(run(k, 'sound', 'forge-hammer', p.x + L.reach.value - 1, p.y).ok).toBe(true);
    expect(cues).toHaveLength(1);
  }, 60_000);

  it('in molti: arriva a chi è vicino, una volta, con l’aggiornamento dopo; chi è lontano e chi entra poi non ne sa niente', async () => {
    const k = await open(manyPlayers(world()));
    const server = new SessionServer(k);
    const anna = await join(server, 'anna'), bruno = await join(server, 'bruno');
    const at = k.wandererAt('anna')!;
    const far = k.ecs.get(k.wandererAt('bruno')!.entity, 'pos') as { x: number; y: number };
    far.x += L.reach.value + 20;
    const mine = heard(anna.mirror), his = heard(bruno.mirror);
    expect(run(k, 'sound', 'heavy-door', at.x + 3, at.y).ok).toBe(true);
    expect(run(k, 'flash', 'dust', at.x + 3, at.y).ok).toBe(true);
    for (let i = 0; i < 30; i++) server.tick(DT);
    expect(mine).toEqual([expect.objectContaining({ sound: 'sound-effect-heavy-door' }), expect.objectContaining({ flash: 'dust' })]);
    expect(his).toEqual([]);
    const carla = await join(server, 'carla');
    for (const m of carla.said) expect(m).not.toHaveProperty('cues');
    expect(anna.mirror.cueSeen(mine[0]!, 0)).toMatchObject({ d: expect.closeTo(3, 0) });
  }, 60_000);

  it('quanto forte e da che parte: intero da vicino, niente al limite, a destra ciò che la camera ha a destra', () => {
    expect(loudness(0)).toBe(1);
    expect(loudness(3)).toBe(1);
    expect(loudness(L.reach.value)).toBe(0);
    for (let d = 3; d < L.reach.value; d++) expect(loudness(d + 1)).toBeLessThan(loudness(d));
    const east = { d: 10, dx: 10, dy: 0 };
    expect(sideOf(east, 0)).toBeCloseTo(0.8);
    expect(sideOf(east, Math.PI)).toBeCloseTo(-0.8);
    expect(sideOf(east, Math.PI / 2)).toBeCloseTo(0);
    // A camera from the east (yaw a quarter) has the north on its right.
    expect(sideOf({ d: 10, dx: 0, dy: -10 }, Math.PI / 2)).toBeCloseTo(0.8);
    expect(Math.abs(sideOf({ d: 0.1, dx: 0.1, dy: 0 }, 0))).toBeLessThan(0.05);
  });

  it('il direttore suona l’effetto che il mondo nomina, col suo seme e il suo posto; un brano o un nome che non ha, no', async () => {
    const played: Array<{ place?: SoundPlace }> = [], asked: Array<{ xml: string; seed: number }> = [];
    const out = { playMusic() {}, stopMusic() {}, playEffect: (_s: unknown, place?: SoundPlace) => void played.push({ place }) };
    const sound = { samples: new Float32Array(4).fill(0.5), sampleRate: 44100 };
    const director = new SoundDirector(out, { get: async (r: { xml: string; seed: number }) => (asked.push(r), sound) } as never, () => 0);
    director.setPrograms(readPrograms(bundledFiles));
    const place = { gain: 0.5, side: -0.2 };
    director.play('sound-effect-forge-hammer', 2, place);
    expect(asked).toEqual([]);
    director.unlock();
    await Promise.resolve();
    asked.length = played.length = 0;
    director.play('sound-effect-forge-hammer', 2, place);
    for (const id of ['sound-music-night', 'sound-melodic-path', 'nessuno', '__proto__']) director.play(id, 1, place);
    director.play('sound-effect-forge-hammer', 2, { gain: 0, side: 0 });
    await new Promise((r) => setTimeout(r));
    expect(asked).toEqual([{ xml: bundledFiles['models/sound-effect-forge-hammer.xml'], seed: 2, use: 'effect' }]);
    expect(played).toEqual([{ place }]);
  });

  it('l’Ingegnere sa i suoni del mondo, entro il suo tetto; mai quelli del gioco', async () => {
    const k = await open();
    const ctx = k.engineerContext('una fucina');
    expect(ctx.sounds).toContain('forge-hammer');
    expect(ctx.sounds).toHaveLength(worldSounds(k.files).size);
    for (const own of ['fault', 'rollback', 'threshold']) expect(ctx.sounds).not.toContain(own);
    expect(ctx.text).toContain('world.sound');
    const many = buildEngineerContext([], [], { sounds: Array.from({ length: 900 }, (_, i) => `suono-${i}`), hint: 'suono-777' });
    expect(many.text.length).toBeLessThanOrEqual(ENGINEER_CONTEXT_LIMIT);
    expect(many.sounds[0]).toBe('suono-777');
  }, 60_000);
});

describe('gli effetti a schermo', () => {
  const draw = () => 0.5;
  const effect = (kind: string, size?: number) => {
    const r = flashOf(kind, 10, 20, undefined, size);
    if (!('ok' in r)) throw new Error(r.why);
    return r.ok;
  };

  it('ogni effetto dell’elenco si disegna: pezzi che finiscono entro i suoi secondi, o una luce, o una scossa', () => {
    for (const kind of Object.keys(LUA_FLASHES)) {
      const f = effect(kind);
      const pieces = piecesOf(f, 1, draw);
      expect(pieces.length > 0, kind).toBe(kind !== 'glow' && kind !== 'shake');
      for (const p of pieces) {
        expect(p.life).toBeLessThanOrEqual(f.seconds);
        let n = 0;
        while (pieceStep(p, DT, [0.5, 0])) {
          expect(Number.isFinite(p.x + p.y + p.h) && pieceSize(p) >= 0, kind).toBe(true);
          expect(p.h, kind).toBeGreaterThan(1);
          expect(++n).toBeLessThan(600);
        }
      }
    }
    expect(piecesOf(effect('spark', 2), 0, draw).length).toBeGreaterThan(piecesOf(effect('spark', 0.5), 0, draw).length);
    expect(glowAt(0)).toBe(0);
    expect(glowAt(1)).toBe(0);
    expect(glowAt(0.12)).toBeCloseTo(1);
    expect(shakeAt(4, 0, 0)).toBeGreaterThan(shakeAt(4, 10, 0));
    expect(shakeAt(4, L.reach.value, 0)).toBe(0);
  });

  it('lo strato: comincia al fotogramma dopo, finisce da sé, ha i suoi tetti, tace dove non si mostra e per chi chiede meno movimento', async () => {
    const k = await open();
    const { x, y } = k.wandererCarpet();
    const camera = new THREE.PerspectiveCamera(), at = { ox: 0, oy: 0 };
    const layer = new Flashes(new THREE.Group());
    const here = (kind: string, size?: number) => ({ ...effect(kind, size), x, y });
    layer.add(here('spark'));
    layer.add(here('glow'));
    layer.add(here('shake', 4));
    let light = layer.update(k, DT, at, camera, true, false);
    expect(layer.stats).toMatchObject({ glows: 1, shakes: 1 });
    expect(layer.stats.pieces).toBeGreaterThan(3);
    expect(light?.color).toBe(LUA_FLASHES.glow.color);
    let most = 0;
    for (let i = 0; i < 120; i++) {
      light = layer.update(k, DT, at, camera, true, false);
      most = Math.max(most, layer.shaken.length());
    }
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(SHAKE_MOST);
    expect(layer.stats).toEqual({ pieces: 0, glows: 0, shakes: 0 });
    expect(light).toBeUndefined();
    // Whoever asked the system for less motion: no shake.
    layer.add(here('shake', 4));
    for (let i = 0; i < 10; i++) {
      layer.update(k, DT, at, camera, true, true);
      expect(layer.shaken.length()).toBe(0);
    }
    for (let i = 0; i < 40; i++) {
      for (let j = 0; j < 20; j++) layer.add(here(j % 2 ? 'smoke' : 'glow', 4));
      layer.update(k, DT, at, camera, true, false);
      expect(layer.stats.pieces).toBeLessThanOrEqual(L.pieces.value);
      expect(layer.stats.glows).toBeLessThanOrEqual(L.glows.value);
    }
    // The corona: nothing is left of any.
    layer.add(here('glow'));
    expect(layer.update(k, DT, at, camera, false, false)).toBeUndefined();
    expect(layer.stats).toEqual({ pieces: 0, glows: 0, shakes: 0 });
  }, 60_000);
});
