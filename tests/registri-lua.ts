// The world of the tests of the registries read by Lua (T785, ADR-0422): a reader, five individuals each field of whose registry holds something,
// two ventures. Used by `registri-lua.test.ts` and by the suite of the vulnerabilities (`sicurezza/registri-lua.test.ts`).

import type { TestModule } from './eventi';

/** What no module may ever read: a word of a wanderer, or of what an individual keeps for themselves. */
export const SECRET = 'PAROLA-DEL-VIANDANTE';

/** Asks what it is told to, and gives back what it got. */
export const READER: TestModule = {
  order: 90,
  logic: `local M = {}
function M.places(x, y, r) return world.places(x, y, r) end
function M.people(place) return world.people(place) end
function M.person(name) return world.person(name) end
function M.ventures(place) return world.ventures(place) end
function M.precincts() return world.precincts() end
function M.draw(key, a, b) return world.draw(key, a, b) end
function M.knob(name) return world.knob(name) end
function M.chronicle(name, text)
  local ok, why = world.chronicle(name, text)
  return { ok = ok, why = why }
end
-- Writes in what it was given: its own.
function M.spoil(name)
  local p, all = world.person(name), world.people()
  p.job = "re"
  p.alive = false
  for _, q in ipairs(all) do q.job = "re" end
  return { kind = type(p), list = type(all) }
end
-- Every reading as many times as asked, in one call: how many came back with something.
function M.greedy(n)
  local got = 0
  for i = 1, n do if world.person("Berta") then got = got + 1 end end
  return got
end
function M.each_once()
  return { places = #world.places(1, 1, 40), people = #world.people(), ventures = #world.ventures(), person = world.person("Berta") ~= nil }
end
return M`,
};

const secret = (what: string) => `${SECRET} ${what}`;

/** An individual with every field of the registry written, those of the wanderers with the word no module may read. */
const individual = (name: string, over: Record<string, unknown>): Record<string, unknown> => ({
  name,
  species: 'person',
  gender: 'female',
  kind: 'npc.villager',
  job: 'fornaia',
  age: 'adulta',
  family: [{ name: secret('nome'), bond: 'amica', kind: 'friend', wanderer: 'anna' }],
  routine: [{ when: 'day', does: 'inforna', where: 'work' }],
  story: secret('storia'),
  place: 'Il Forno',
  origin: '0,0#0',
  persona: secret('persona'),
  look: secret('aspetto'),
  carries: [],
  memories: [{ when: 'giorno 1', text: secret('ricordo'), with: 'Anna', wanderer: 'anna', weight: 3 }],
  sheet: { text: secret('scheda'), of: 'x' },
  opinions: [{ about: 'il pane', text: secret('opinione') }],
  said: [{ wanderer: 'anna', text: secret('detto'), day: 1 }],
  repertoire: [{ on: 'greet', text: secret('battuta') }],
  ...over,
});

export const PEOPLE: ReadonlyArray<Record<string, unknown>> = [
  individual('Ugo', { gender: 'male', job: 'pescatore', age: 'anziano', died: 2, origin: '0,0#1' }),
  individual('Berta', {}),
  individual('Tìlda', { job: 'bambina', age: 'bambina', origin: '0,0#0#figlio1' }),
  // Moved in with someone of another place, not met there yet (T245i).
  individual('Nives', { origin: undefined, declared: { place: 'Il Molo', at: [3, -2], why: 'move' }, livesWith: 'Rino' }),
  // Declared by the master and still awaited (T376): where they will be is the master's plan.
  individual('Olga', { origin: undefined, declared: { place: 'La Valle', at: [7, 7] } }),
];

export const peopleFile = (people: ReadonlyArray<Record<string, unknown>> = PEOPLE): string =>
  `${JSON.stringify({ people, expected: [{ name: secret('atteso'), bond: 'figlio', of: 'Berta' }], reserve: [{ id: 'n1', members: [individual('Riserva', { origin: undefined })] }] }, null, 2)}\n`;

const venture = (over: Record<string, unknown>): Record<string, unknown> => ({
  id: 'i-prova',
  title: 'Si ricostruisce il forno',
  type: 'construction',
  state: 'active',
  chunk: '0,0',
  spot: { x: 9, y: 9 },
  concept: secret('concetto'),
  phases: [
    { name: 'muri', materials: {}, work: 100, stage: 0.5 },
    { name: 'tetto', materials: {}, work: 100, stage: 1 },
  ],
  roles: [{ role: 'manovale', job: 'any', count: 2 }],
  brought: {},
  worked: 150,
  team: [{ name: 'Berta', role: 'manovale' }],
  start: 0,
  last: 0,
  born_from: secret('azione'),
  card: { by: secret('carta') },
  ...over,
});

export const venturesFile = (): string => `${JSON.stringify({ ventures: [venture({}), venture({ id: 'i-finita', title: 'Il raccolto', type: 'harvest', state: 'finished', chunk: '3,-2', worked: 200, end: 1 })] }, null, 1)}\n`;
