# T819 — un quartiere ha la gente delle sue case

Lavoro del 26/12/2026 (ADR-0441), sulle copie dei tre mondi nuovi di T743 (`neapolis`, `orichalcum`, `aurora`: 81 luoghi ciascuno attorno alla partenza). Nessuna chiamata pagata: la gente in più per le
prove è dei modelli locali, o quella dei mondi con altri nomi. Il banco: [`lab/banco/abitanti/`](../../../lab/banco/abitanti/README.md).

## Quante case, quanta gente

| | `neapolis` | `orichalcum` | `aurora` |
|---|---:|---:|---:|
| case, in quanti luoghi | 95 in 16 | 48 in 23 | 20 in 16 |
| famiglie scritte nei piani, prima (T743) | 10 | 12 | 6 |
| persone scritte nei piani, prima | 30 | 35 | 21 |
| famiglie che quelle case vogliono (una ogni quattro, da una a quattro) | 29 | 25 | 16 |
| di cui ci sono con la riserva di T743 | 10 | 12 | 8 |
| nuclei che la Genesi chiederebbe a un mondo così: prima → dopo | 26 → 51 | 20 → 38 | 18 → 38 |

Con la riserva scritta per la densità di prima le famiglie non bastano: mancano finché l'arricchimento o il generatore non le scrivono (`gente:<terra>:<n>`). Con la gente dei modelli locali `neapolis` ne ha 27 in
14 luoghi, e due sole mancano.

## Ciò che le misure hanno trovato

- **Nel mondo caricato di `neapolis` stavano cinque persone, non trenta.** I tipi di abitante che la Fucina scrive coi modelli veri sono una persona sola col suo nome (`unique`), e il kernel non ne faceva
  comparire due dello stesso tipo: Nando Galli non c'era perché il suo tipo è «Gino Bertolazzi», e un altro di quel tipo era già lì. Vale per tutti i mondi nati dai modelli veri. **Corretto**.
- **Attorno a un complesso chi non trovava una casella libera non nasceva**: il suolo del luogo è l'anello del lotto, e dopo i cespugli e i lampioni non ne resta. **Corretto**: una persona non ferma nessuno, sta
  accanto alle altre.
- **Famiglie senza casa**: a `2,-1` e `2,-2` di `neapolis` e a `3,3` di `orichalcum` la famiglia era stata scelta per un complesso che poi non aveva trovato posto. **Corretto**: si sceglie dopo.
- **I familiari dormivano ciascuno in una casa diversa** fuori dai complessi (il lotto lo dava il nome di ognuno). **Corretto**: la casa è della famiglia.

## Quanto costa una persona in più

Il centro di `neapolis` (3,0), 25 luoghi caricati, un minuto di mondo dopo venti secondi; somma dei sistemi Lua, che è ciò che cambia con la gente (il passo intero è 20-22 ms in Node, quasi tutto per la città):

| Persone nel mondo caricato | ms a passo | a persona |
|---|---:|---:|
| 5 (il codice di prima) | 8,4 | |
| 37 (la regola), coi sistemi di prima | 14,2 | 0,18 |
| 37 (la regola), coi sistemi di oggi | 11,0 | 0,08 |
| 89 (molto oltre la regola) | 16-20 | 0,09-0,13 |

- `sys.follow`, `sys.wander` e `sys.physics` chiedevano posto e corpo a tutti prima di sapere se servivano; `sys.work` cercava la via di ogni lavoratore a ogni passo (0,7 ms l'uno), ora uno ogni tre (0,3). In sei
  minuti nessuna delle 37 persone resta ferma o finisce in un muro; un cane passa 100 secondi senza una via (T821).
- **In molti** (`filo.ts`): il passo del server 11,4 → 11,7 ms con la regola (17,3 con 89 persone); sul filo 233 → 4 900 byte al secondo per cinque persone in vista, 35 600 per ventotto: **1,3 KB al secondo a
  persona vista**. Al master arriva anche `world/people.json` intero a ogni ricordo nuovo: con 180 persone scritte 6-25 KB al secondo in più, solo a lui (era già così).
- **Nel browser** (Chrome headless, RTX 2070, 1600 × 900, la strada di 2,1): a macchina libera 48,8 → 44,7 fotogrammi al secondo a mezzogiorno e 46,6 → 39,4 la sera, con 28 persone invece di 5; il passo 6,9 →
  7,2 e 6,7 → 7,7 ms. Con un processore quattro volte più lento e la macchina occupata la città non regge né prima né dopo (3,6 e 2,4 fotogrammi al secondo): da soli su un telefono il peso è di `neapolis`; in molti il
  telefono non fa il passo.

Il tetto di 60 persone nei 7 × 7 luoghi attorno (circa quaranta caricate) viene da qui: al più 4 ms di passo su questa macchina e 13 KB al secondo con dieci persone in vista.

## La strada, prima e dopo

| | |
|---|---|
| ![](1-prima-la-sera.jpg) prima: il blocco di Via Ancona quando comincia la sera, cinque persone in tutto il mondo caricato | ![](2-dopo-la-sera.jpg) dopo, lo stesso momento: due famiglie si dirigono al bar e a casa |
| ![](3-a-mezzogiorno-in-strada.jpg) a mezzogiorno, sul marciapiede di 2,2 | ![](4-la-sera-in-casa.jpg) la sera, un minuto dopo: chi abita lì è nell'androne e nelle stanze |

A mezzogiorno 22 persone nel cerchio, 10-11 dentro un edificio; la sera ne camminano 15-16, un minuto dopo 16 sono dentro. Nessun guasto, nessun errore nella console.
