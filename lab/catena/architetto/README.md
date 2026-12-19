# La prova pagata di C6: l'Architetto scrive la planimetria di una tipologia (T728)

`npx vite-node lab/scripts/catena-architetto-prova.ts -- --tetto 1` (ADR-0395): l'Architetto (Opus 5.5, via diretta ad Anthropic, pensiero
`low`) scrive la planimetria (`typology.plan`) di una tipologia che una regione chiede, in ognuna delle tre ambientazioni del seme; le forme e
la tavolozza vengono dai modelli locali (gratis), il kernel prova ogni voce nuova con `provePlan` e rimanda una volta col motivo.

**Speso in tutto: 0,5518 $ in 10 chiamate** (tetto 1 $), il 19/12/2026, in tre giri:

| Giro | Dove | Chiamate | Speso | Esito |
|---|---|---|---|---|
| `prima/` | le tre ambientazioni | 6 | 0,3590 $ | `aurora` e steampunk reggono al secondo tentativo; `neapolis` no (due risposte che non reggono: la tipologia prende la planimetria della più simile) |
| `seconda/` | `neapolis`, il prompt che chiede `new` sui livelli del piano scritto | 2 | 0,0696 $ | non regge: lo studio medico come sala (`hall`) o bottega (`shop`) a un piano alto non ha ingresso (una bottega e una sala entrano solo dalla strada) |
| la cartella | `neapolis`, la guida e il prompt che dicono dove sta un'unità per ciò che è | 2 | 0,1232 $ | regge al secondo tentativo |

Che cosa ha scritto l'Architetto, quando ha retto:

- **`aurora`, «casa del tessitore»**: un'abitazione (`casa-tessitore`, `dwelling`, almeno 4 vani) con la bottega del telaio (`shop`) accanto
  alla porta, la cucina, il soggiorno, il bagno sul fondo con la voce che corre, le camere; un piano suo (`piani-tessitore`, `like` il piano
  intero delle case) a terra. Il primo tentativo voleva sempre un ripostiglio (23 fogli su 81 senza posto) e lasciava stanze raggiunte solo dal
  bagno (10).
- **steampunk, «casa dell'orologiaio»**: una bottega (`laboratorio-orologiaio`, `shop`) col banco e la stanza degli ingranaggi, sul pian
  terreno (`terra-orologiaio`, `like` quello delle botteghe); il primo lasciava caselle `U` in 90 fogli su 101.
- **`neapolis`, «palazzo con gli studi medici»**: una casa con lo studio (`studio-medico`, `dwelling`: la stanza dello studio `shop` accanto
  alla porta, cucina, bagno, camere) sul primo piano (`piano-studi`, `like` il piano di appartamenti), dietro i programmi della palazzina rosa.

Le risposte che hanno retto sono nei test (`tests/fixtures/architetto-planimetria.json`, rigiocate da `tests/architetto-planimetria.test.ts`
senza spendere); in `risposte/` ogni chiamata col suo prompt (il motivo del rifiuto è nel prompt della seconda), in `misure.json` i conti.
