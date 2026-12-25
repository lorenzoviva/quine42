// T807: a copy of a universe made a game of many, its two wanderers (`me`, the master, and `bea`) at a point, its clock a little before a phase of the day.
//   node lab/banco/gente-cammina/prepara.mjs universes/<copy> <x,y> [night]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [dir, at, phase = 'night'] = process.argv.slice(2);
const [x, y] = at.split(',').map(Number);
const read = (p) => JSON.parse(fs.readFileSync(path.join(dir, p), 'utf8'));
const write = (p, v) => fs.writeFileSync(path.join(dir, p), JSON.stringify(v, null, 1) + '\n');
const cfg = read('universe.json');
write('universe.json', { ...cfg, name: path.basename(dir), game: { ...cfg.game, mode: 'multiplayer', master: 'me' } });
// The places it has seen are filed under its name.
const maps = path.join(dir, 'maps'), name = path.basename(dir);
for (const f of fs.readdirSync(maps)) if (f.startsWith(`${cfg.name}_`)) fs.renameSync(path.join(maps, f), path.join(maps, name + f.slice(cfg.name.length)));
const me = read('world/players/me.json'), full = { hunger: 100, thirst: 100, energy: 100, health: 100, mana: 100 };
write('world/players/me.json', { ...me, pos: { x, y }, needs: full });
write('world/players/bea.json', { ...me, pos: { x: x + 1.5, y: y + 0.5 }, needs: full });
// Sixty seconds before the phase, on a new day: the time two pages take to open.
const day = cfg.nature?.day || 600, state = read('world/state.json');
state.time = (Math.floor(state.time / day) + 2 + { morning: 0, day: 0.12, evening: 0.42, night: 0.58 }[phase] - 0.12) * day - 60;
write('world/state.json', state);
execFileSync('git', ['-C', dir, 'add', '-A']);
execFileSync('git', ['-C', dir, '-c', 'user.name=banco', '-c', 'user.email=banco@localhost', 'commit', '-qm', 'prova T807: in molti']);
console.log(name, 'at', x, y, 'time', state.time);
