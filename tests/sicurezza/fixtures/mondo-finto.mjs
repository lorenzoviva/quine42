// A world that does nothing but speak the channel (src/session/worldwire.ts): how the watcher behaves, without booting a kernel each time.
// argv[2]: `pronto` it opens and beats (`lento`: and takes its time to save), `muore` it opens and dies at once, `errore` it says it cannot open,
// `apre-e-muore`: it takes argv[3] ms to open, beats, and dies argv[4] ms later. `sonda-posti`: its beats say those places (T650).
// Started as a process of forms (`forms`, T658) it says it is ready and its flags, and answers `make` as the request's model asks: `nome` a
// name, `byte` bytes, `lungo` a long error, `muori` it dies. As a world, `sonda-fai` asks a form and every answer of the server comes back.

const mode = process.argv[2];
let places;
process.on('disconnect', () => process.exit(0));
process.on('message', (m) => {
  if (m?.t === 'forms') return process.send({ t: 'forms-ready', argv: process.execArgv, dir: m.dir });
  if (m?.t === 'make') {
    const how = m.q?.model;
    if (how === 'muori') process.exit(1);
    if (how === 'nome') return process.send({ t: 'made', id: m.id, file: '../../fuori', data: 'x' });
    if (how === 'byte') return process.send({ t: 'made', id: m.id, data: 'QUJD', extra: 'non passa' });
    return process.send({ t: 'made', id: m.id, error: 'e'.repeat(5000) });
  }
  if (m?.t === 'sonda-fai') return process.send({ t: 'make', id: m.id, q: m.q });
  if (m?.t === 'sonda-finta') return process.send({ t: 'made', id: 1, file: 'dal mondo' });
  if (m?.t === 'made' || m?.t === 'forms-stopped') return process.send({ t: 'visto-forme', m });
  if (m?.t === 'apri') {
    if (mode === 'errore') return process.send({ t: 'errore', motivo: 'non si apre' });
    process.send({ t: 'visto', open: m.open });
    if (mode === 'apre-e-muore') {
      return void setTimeout(() => {
        process.send({ t: 'pronto' });
        setInterval(() => process.send({ t: 'vivo', tick: 1, ...(places ? { places } : {}) }), 20);
        setTimeout(() => process.exit(1), Number(process.argv[4]));
      }, Number(process.argv[3]));
    }
    process.send({ t: 'pronto' });
    if (mode === 'muore') return setTimeout(() => process.exit(1), 20);
    setInterval(() => process.send({ t: 'vivo', tick: 1, ...(places ? { places } : {}) }), 20);
  }
  if (m?.t === 'chiedi') process.send({ t: 'risposta', id: m.id, ok: true, value: true });
  if (m?.t === 'sonda-posti') places = m.places;
  if (m?.t === 'sonda-muori') process.exit(1);
  if (m?.t === 'sonda-blocca') for (;;);
  if (m?.t === 'ferma') setTimeout(() => process.exit(0), mode === 'lento' ? 400 : 0);
});
