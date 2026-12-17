# I mobili che mancano alla libreria (T711, ADR-0388)

## Le librerie delle sei copie della run 4 (prima)

`npx vite-node lab/scripts/mobili-mancanti.ts -- <le sei copie di beta-run-4> --case`, kernel 0.14.10, senza chiamate:

| universo | complessi | mobili offerti | cose che vuole | mancano |
|---|---|---|---|---|
| neapolis | sì | 32 | 8 | tavolo, sedia |
| aurora | sì | 24 | 8 | tavolo, sedia, armadio |
| orichalcum | sì | 23 | 8 | tavolo, sedia |
| astra | no | 28 | 6 | sedia |
| sidera | no | 25 | 6 | tavolo, sedia, fornello |
| thalassa | no | 22 | 6 | tavolo, sedia, armadio, fornello |

In tutto 13 mobili: il tavolo manca in cinque librerie (solo astra ha il «Tavolo pieghevole di famiglia»), la sedia in tutte e sei.

## Neapolis prima e poi (arredo dei complessi)

Due cloni della copia della run 4 in `universes/` del worktree: `neapolis-prima` com'è, `neapolis` coi mobili forgiati dai modelli locali
(`mobili-mancanti.ts --forgia`: «Tavolo» e «Sedia», il modello del Mobiliere offline, un commit nella copia).
`npx vite-node lab/scripts/arredo-stanze.ts -- universes/<copia>` (i complessi che i piani indossano, ai loro semi):

| | mobili nelle stanze abitate (107) | cucine (11) col tavolo / la sedia | soggiorni (18) col tavolo / la sedia | sale da pranzo (1) |
|---|---|---|---|---|
| prima | 244 | 0 / 0 (8 vuote) | 0 / 0 (3 vuote) | 0 / 0 |
| poi | 266 | 3 / 3 (8 vuote) | 9 / 9 (2 vuote) | 1 / 1 |

Le 8 cucine vuote lo erano già prima (una regola e nessun mobile che entri: cucine di una baia in un corridoio); fuori da questo task.
Le regole della cucina e del soggiorno: lo Scenografo completato nel blocco e nei soggiorni dei lotti, la regola del kernel davanti a quella
generica dello Scenografo nelle cucine dei lotti (prima nel lotto del centro la cucina prendeva credenza, letto e armadio di «ogni stanza»).

## Nel browser

Preview della build 0.14.10, offline, da soli, il lotto del centro in (-27, 27):

- `prima-cucina-lotto-centro.jpg`: la cucina con credenze, letti e armadi, nessun tavolo;
- `poi-cucina-lotto-centro.jpg`: forno, credenze, «Tavolo» e «Sedia» (i nomi da `furnitureAt`), niente letti;
- `prima-soggiorno-lotto-centro.jpg`: credenza, armadi, vasi;
- `poi-soggiorno-lotto-centro.jpg`: tavoli e una sedia accanto a credenza e armadi.

Offline i modelli del tavolo e della sedia sono il programma d'esempio della classe del Mobiliere locale: la forma vera la darà lo Scultore.
