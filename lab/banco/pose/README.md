# Il banco di T832: le pose e i posti

Che cosa se ne è visto è in [`docs/catture/T832/README.md`](../../../docs/catture/T832/README.md); com'è fatto, in [`docs/architettura/pose.md`](../../../docs/architettura/pose.md). Niente chiamate ai modelli. Le copie
si fanno nel proprio `universes/`, mai si apre l'originale né si cambia nome alla cartella (`maps/` lo porta).

```bash
npx vite-node lab/banco/pose/foto.ts -- <universo> <foto.png> npc-berta-lievito:letto:lie npc-tobia-cane-di-quartiere:-:lie   # figura:cosa[:posa], «-» è il pavimento: davanti e di fianco, senza il gioco
npx vite-node lab/banco/pose/giornata.ts -- universes/neapolis --a 3,0 --minuti 2 --ore evening,night --tutti                  # in Node: i posti di un luogo, chi si siede, chi dorme su un letto o per terra, quanto costa
node lab/banco/pose/browser.mjs http://localhost:<n> <scena> <copia> docs/catture/T832 --a x,y                                 # nel gioco (preview o server di sviluppo): casa, panchina, mezzo, treno, prato; le opzioni sono in testa al file
node lab/banco/pose/molti.mjs http://localhost:<n> <copia> docs/catture/T832                                                   # in molti, due browser: solo dal server di sviluppo, su una copia preparata con ../gente-cammina/prepara.mjs
```

- Le foto di `foto.ts` posano la figura come il renderer (`posed` in `src/mj/posture.ts`), voxel per voxel: la prima cosa da guardare quando un modello siede male. Stampa anche i posti che la cosa ha.
- In `giornata.ts` i pezzi degli interni arrivano un poco dopo le forme: aspetta che non ne arrivino più. Un letto ai piani di sopra non è di nessuno (T830: la gente non sale le scale), e in molti complessi le
  camere stanno di sopra.
- Il posto di guida di un mezzo a due ruote scolpito di traverso (T743) è girato di traverso rispetto al mezzo: è del modello, non della posa.
- Nel gioco il viandante che guarda non stia su una soglia: tiene chiusa la porta, e chi deve passare cambia impegno. Una mattina dura 72 secondi: per la colazione `--ora morning --secondi 66`.
- `vite preview` non ospita i mondi in molti («il mondo non risponde»): per quelli serve `npx vite --port <n> --strictPort`. In una carrozza il tappeto va riacceso, o a 42 caselle si è nella corona.
