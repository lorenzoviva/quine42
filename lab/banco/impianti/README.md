# I modelli dell’ippodromo (T742)

I modelli del seme che l’ippodromo di aurora veste: il cavallo (`universe/models/cavallo.xml`, il modulo `npc.cavallo`), la tribuna
(`impianto-tribuna.xml`) e le scuderie (`impianto-scuderia.xml`), scritti a mano. Le foto sono il cartone del gioco, fatte come il mondo
fa le forme (`Forms.request` senza interno, il seme mescolato), senza chiamate:

```bash
npx vite-node lab/banco/impianti/foto.ts
```

I programmi della tribuna e delle scuderie li scrivono `costruisci-tribuna.mjs` e `costruisci-scuderia.mjs` (`node lab/banco/impianti/…`):
le scatole calcolate, perché pali, strisce, balze, porte e poste restino regolari; il cavallo è scritto a mano nel suo XML. Dopo una modifica
si riprendono le impronte del motore (`tests/fixtures/mj-engine-hashes.json`, le voci `universe/impianto-…#1` e `#2`), il pavimento della
voce in `models/index.json` (`measureStructureFloor`) e le foto.

| Foto | Che cosa mostra |
|---|---|
| `cavallo.png` | In alto i quattro lati del cavallo al seme 1 (davanti, destra, dietro, sinistra). In basso i quattro semi di profilo, ognuno con la gualdrappa di un altro colore (la tinta `Q` della voce: rosso di suo, poi azzurro, verde, oro, come il servizio la può dare con `form.tint`) e le balzane che il seme sceglie, con la contadina accanto: tutti a 20 voxel per casella. |
| `tribuna.png` | In alto i quattro lati (il primo è il fronte, verso la pista). In basso la tribuna tagliata sotto la balza, vista dal fronte: la passerella, le tre gradinate, le scale alle due estremità, i pali; persone portate a 16 voxel per casella sulla passerella, su ogni gradinata e sulla scala di sinistra. |
| `scuderia.png` | In alto i quattro lati. In basso le scuderie tagliate sotto il fienile: il passaggio dalla porta, il corridoio lungo il muro di fondo con gli abbeveratoi e le selle, le sei poste con la paglia, il mucchio e la mangiatoia; una persona sulla porta, un cavallo nel corridoio. |
| `insieme.png` | La tribuna, davanti la sabbia della pista coi quattro cavalli che corrono e due persone sulla passerella, tutto a 16 voxel per casella: le misure fra loro. |

## Le misure

| Modello | Voxel | Caselle | Altezze |
|---|---|---|---|
| cavallo (`animal`, taglia Grande) | 40 × 55 × 40 a 20 | 2 × 2,75 × 2 | garrese 1,5, orecchie 1,9 |
| tribuna (`structure`, ruolo `civic`) | 224 × 64 × 72 a 16 | 14 × 4 | tenda 3,25, padiglione 3,75, pennone 4,4 |
| scuderie (`structure`, ruolo `farm`) | 224 × 64 × 60 a 16 | 14 × 4 | muri 2, colmo 2,9, banderuola 3,6 |

Il fronte di tutti e tre è il lato delle y grandi: il kernel ce lo volta col `yaw` 0 verso il fronte del lotto. Il pavimento dalla porta
(`habitableFloor` al seme 1, nella voce come `floor`): la tribuna 12,2 caselle² larghe 1,1, sotto la soglia di `HABITABLE` perché è fatta
di gradinate e non di una stanza; le scuderie 40,8 caselle² larghe 3,25.

## La prova nel browser (T742)

Sulle copie della run 4 (`git clone …/beta-run-4/universes/neapolis universes/neapolis`, lo stesso per `aurora`, nel proprio `universes/`),
la build del worktree, `npx vite preview --port 4871 --strictPort`, `?skip&offline&universo=<nome>`, gli aiuti di `browser.js` (copiato in
`dist/t742.js` e caricato con un `<script src>`: `T742.bound()`, `keep()`, `day()`, `go(x, y)`, `race(s)`, `horses()`, `complex()`,
`unitPoints(tipo)`, `places(id)`); la camera lontana con `view.godMode = true; view.distance = 60`, girata con `view.yaw = Math.PI`.

| Foto | Che cosa mostra |
|---|---|
| `browser-girasole-fuori.jpg` | Il centro commerciale nella regione «Centro Commerciale Il Girasole» di `neapolis` (legato a 10,-7): l'edificio a due piani con le vetrate sul blocco di 2 × 2 luoghi, l'anello di strada coi suoi arredi, a sud il piazzale d'asfalto della sosta. |
| `browser-girasole-galleria.jpg` | Dentro la galleria coperta (il tetto tagliato sopra la testa): il corridoio, i negozi ai due lati coi banchi e gli scaffali, la scala. |
| `browser-girasole-negozio.jpg` | Dentro il negozio di vestiti della galleria, coi camerini. |
| `browser-ippodromo-alto.jpg` | L'ippodromo di `aurora` (legato sulla terra libera a -13,-15, la regione «L’Ippodromo»): le scuderie a nord, l'anello di sabbia, il prato, i cavalli sul rettilineo est, la tribuna a sud. |
| `browser-ippodromo-tribuna.jpg` | I quattro cavalli, ognuno nella sua corsia e con la gualdrappa del suo colore, davanti alla tribuna. |
| `browser-ippodromo-galoppo.jpg` | I cavalli senza persona (nessuna identità, il componente `service`) col passo delle zampe. |
| `browser-ippodromo-scuderie.jpg` | Le scuderie col fronte dei box verso la pista. |

Nel browser, col passo del kernel (`quine.stepWanderer`, un sedicesimo di casella): dalla galleria si entra in otto unità dalle loro
porte (cinque negozi, il negozio di vestiti, i bagni, la sala ristoro); un giro intero della pista dell'ippodromo, 128,5 caselle in 257
passi di mezza casella, mai fermato, di nuovo alla partenza.

Dove una copia lega i suoi impianti e come ne posa i luoghi, senza browser e senza scrivere niente nella copia:
`npx vite-node lab/banco/impianti/copia.ts -- universes/<nome>` (con `--diag=x,y,w,h` l'acqua, la roccia e il rilievo di un'impronta).
