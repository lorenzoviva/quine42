# T851 — La metropolitana corre

Kernel 0.14.86 (ADR-0464), nel gioco offline su una copia di `neapolis` di `T743` (nata col kernel 0.14.58; l'originale non è stato toccato). All'apertura la sua linea ha preso il servizio dalle premesse del seme:
nessuna Genesi, nessuna chiamata, i luoghi com'erano. Il banco: [`lab/banco/metropolitana/`](../../../lab/banco/metropolitana/README.md).

## Una corsa

| | |
|---|---|
| ![](1-arriva.jpg) | ![](2-sali.jpg) |
| la stazione sotto `37, 12`: il treno di tre carrozze entra fra le banchine, coi fari accesi | fermo, coi cancelletti aperti: `E`, poi `1`, «Sali» |
| ![](3-a-bordo.jpg) | ![](4-in-curva.jpg) |
| a bordo, nella galleria | nella curva di raggio sei il fianco si affaccia sulla terra, e chi viaggia resta dov'è sul pianale |
| ![](5-la-fermata-dopo.jpg) | ![](6-sceso.jpg) |
| la fermata dopo, `18, -60`: settantadue caselle più a nord | `E`, poi `2`, «Scendi»: sulla banchina, non sui binari |

## Prima e intorno

| | |
|---|---|
| ![](7-l-orario.jpg) | ![](8-dalla-strada.jpg) |
| il leggio della banchina: «Metropolitana. Verso nord: fra un minuto; verso sud: fra 2 minuti.» | la strada sopra la stessa stazione, col treno fermo sotto i piedi: non si vede, non spinge, non c’è niente su cui salire |

## In molti

| | |
|---|---|
| ![](9-in-molti-bea.jpg) | ![](10-in-molti-me.jpg) |
| lo schermo di bea | lo schermo di me, sulla stessa corsa: scesi a piedi dalla strada, saliti ognuno dal suo; bea scende alla fermata dopo e io proseguo |

## Le rotaie nel tunnel di una ferrovia

![](11-tunnel-della-ferrovia.jpg)

Un mondo western nuovo (seme 1337), sotto un colle a `-144, -80`: lo scavo coperto di una ferrovia a terra aveva il letto e niente sopra. Ora le rotaie continuano oltre il portale.

## Che cosa si è trovato qui, e non al banco

- **Il traffico spingeva chi aspettava in stazione**: un motorino in strada, dieci livelli più su, scostava il viandante sulla banchina.
- **Scendendo fra due carrozze si finiva sui binari**, a un palmo dalla banchina.
- **Le teste di chi viaggia erano tagliate** dal piano che apre lo scavo, nello schermo degli altri: le carrozze di oggi e chi ci sta sopra sono più alti della volta.
- **La pagina si fermava**: un mezzo del traffico sparito mentre la sua traiettoria si faceva a metà (è di T839; ora la si lascia, con la sua prova in `tests/guida-da-se.test.ts`).
- **Un buco celeste** sull'ultimo gradino della scala di una stazione: la faccia guardava dalla parte sbagliata.
