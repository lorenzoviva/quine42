# Immergersi nel browser (T481, ADR-0323)

Build di produzione del kernel 0.13.8 (`task/T481`), `vite preview` sulla porta 4881, Claude in Chrome, modelli locali (`?offline`). Un
universo nuovo (`t481-pirati`) con la Genesi offline del tema Pirati lanciata dalla console (`quine.runGenesis`): `geography: 'archipelago'`,
`relief: 'true'`, il respiro non contato (`oxygen: false`). Il viandante spostato fermando il tappeto; `E`, `1`, Spazio e `.` premuti sulla
pagina.

## Che cosa si vede

| Prova | Esito |
|---|---|
| La cala | «Prato del Nastro» (−3,0), un porto: il molo `i` alla riga 8, la barca ormeggiata, la sabbia a est, il mare `o` da 15 a 25 livelli sopra il letto (fango, sabbia compatta, argilla, falda). Nessun forziere vi era affondato da sé: uno `obj.forziere` posato dalla console sul letto a (−45,5, 6,5), `pos.z = below.z = −5` (`01`) |
| Dalla superficie | il viandante nuota a (−44,4, 6,5) sopra il forziere: `acrossTheSurface` vero, il menu dell'acqua («Mare») ha «Immergiti» e «Altro…», non il forziere (`02`) |
| Immergiti (`E`, `1`) | «Trattieni il fiato e ti immergi.»; il corpo scende sotto l'onda (1,2 caselle/s) fino al letto, `depth` 4,04, `pos.z` −5; la barra «ossigeno» compare e cala; con la testa sotto la superficie il disco del taglio alla testa (`Cut.water`, `cut` −3,81), la superficie tagliata attorno, i tappi delle colonne della riva negli strati (la falda in blu, il fango e l'argilla in bruno), la luce più fioca e la nebbia verde acqua (`03`, `05`) |
| Sul fondo | `E` apre il menu «Forziere — Mare»: Prendi, Apri, Tocca forziere, Esamina, Altro… e «Risali in superficie» (`04`) |
| Spazio | risale (1,8 caselle/s); in superficie si respira, l'ossigeno torna pieno e il bisogno se ne va (la barra sparisce), il forziere torna fuori portata |
| Il fiato che finisce | sott'acqua con l'ossigeno a 1: «Il fiato finisce: risali.», il corpo risale da sé, la salute cala di poco (asfissia mentre sale) |
| La riva da sotto | sott'acqua `bodyFree` sulla sabbia a (−39,5, 6,5) falso, sull'acqua vero; in superficie la sabbia è libera |
| Console | nessun errore del gioco (solo i messaggi del canale dell'estensione del browser), nessun guasto in `k.faults` |

## Non provato

- Il multigiocatore nel browser (due schede su `vite` di sviluppo): provato coi collegamenti finti (`tests/immersione.test.ts`,
  `tests/sicurezza/immersione-molti.test.ts`).
- Un forziere affondato dal Cartografo offline in questo mondo: posato dalla console (il percorso del kernel è quello di T480 e di T540).
- I tempi dei frame (la scheda di Claude in Chrome va a circa 1 Hz).
