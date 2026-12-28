// T851: a copy of a universe made a game of many, with two wanderers in the street by the mouth of a station.
//   node lab/banco/metropolitana/prepara.mjs universes/<copia> [x,y]     # the copy keeps the name in its universe.json: its places are filed under it
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [dir, at = '34.5,-8.5'] = process.argv.slice(2);
const [x, y] = at.split(',').map(Number);
const file = (p) => path.join(dir, p);
const cfg = JSON.parse(readFileSync(file('universe.json'), 'utf8'));
writeFileSync(file('universe.json'), JSON.stringify({ ...cfg, game: { ...cfg.game, mode: 'multiplayer', master: 'me' } }, null, 2) + '\n');
mkdirSync(file('world/players'), { recursive: true });
const full = { hunger: 100, thirst: 100, energy: 100, health: 100, mana: 100 };
for (const [id, dy] of [['me', 0], ['bea', -1.5]]) writeFileSync(file(`world/players/${id}.json`), JSON.stringify({ at: 0, pos: { x, y: y + dy }, needs: full, hand: { tokens: [], sel: 0 }, states: {}, slots: {} }, null, 1) + '\n');
const git = (...args) => execFileSync('git', ['-c', 'user.name=prova', '-c', 'user.email=prova@localhost', ...args], { cwd: dir, stdio: 'pipe' });
git('add', '-A');
git('commit', '-qm', 'prova: in molti, due viandanti accanto alla bocca della metropolitana (T851)');
console.log(`${dir}: in molti, me e bea attorno a ${x},${y}`);
