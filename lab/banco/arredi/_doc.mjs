import fs from 'node:fs';
let p, s;
const open = (f) => { p = f; s = fs.readFileSync(p, 'utf8'); };
const save = () => fs.writeFileSync(p, s);
const rep = (a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw new Error(`${p} ${c}x: ${a.slice(0, 100)}`); s = s.split(a).join(b); };
const cut = (a, b, to) => { const i = s.indexOf(a), j = b ? s.indexOf(b, i + 1) : s.length; if (i < 0 || j < 0) throw new Error(`${p}: ${a}`); s = s.slice(0, i) + to + s.slice(j); };

open('docs/architettura/strutture-modulari.md');
cut('- **I props dai tag** (ADR-0302,', '- **Il set del sottosuolo** (ADR-0306,', `- **Gli arredi all'aperto** (ADR-0449, T834; prima ADR-0302 e ADR-0327: i props dai tag, poi a posteriori; \`src/kernel/worldprops.ts\` l'elenco,
  \`src/kernel/complexprops.ts\` la posa): che cosa sta nei cortili, nei giardini, nei vicoli, lungo le strade e sui terrazzi dei complessi.
  - **L'elenco è dell'universo**: \`world/props.json\`, scritto dall'Artista (→ \`concilio.md\`), al più \`PROPS_LIMITS.most\` cose. Una cosa (\`WorldProp\`): \`key\`, \`name\` e
    \`description\` (ciò che si legge), \`look\` (lo Scultore, mai mostrato), \`class\`, \`places\` (\`roof\`, \`yard\`, \`garden\`, \`lane\`, \`street\`), \`tiles\` (larghezza, il lato lungo,
    profondità, altezza, a mezze caselle), \`weight\`, \`tall\` (solo su un edificio di \`PROP_TALL\` piani o a sé), \`light\`. Chi non ne ha uno suo ha quello da cui parte la sua epoca
    (\`propsOf\`: per l'ambientazione del set, così server e client leggono lo stesso; \`SEED_PROPS\`, dal seme impacchettato). \`worldPropsErrors\` dice perché un elenco non regge.
  - **Il tassello dice solo il posto** (T645): i voxel di un suo prop non si disegnano mai (\`propShown\`; il lucernario è del suo tetto) e il genere non decide niente.
    In ogni posto (\`replaceable\`, \`propPlace\`, \`placesOf\`) \`dressProps\` tira col seme e col vano niente (\`PROP_NOTHING\`) o una cosa di quel posto, per peso, ciò che il
    complesso ha già sempre meno; una per vano. Mai sotto un tetto a falde, sulla bocca di una scala del sottosuolo, nello spazio di un balcone.
  - **Alla sua misura, mai più piccola**: il modello è quello scolpito nella scatola di \`tiles\` (\`SculptRequest.tiles\`), o quello più grande della libreria riportato a
    quella misura (\`propPieceOf\`); lo stesso ovunque. Fino a 26 voxel sta in un vano, fino a 58 in **due in fila** (\`Site\`), a cavallo del lato comune, se quello accanto è
    aperto come il suo; se non sta tocca alla prossima tirata. \`propFit\`: di spalle a un lato chiuso se ne ha uno (\`back\`), fuori dalla fascia dei lati (\`PROP_BAND\`)
    e dal grembiule davanti alle porte (\`PROP_APRON\`; fra due vani aperti non c'è), su un pavimento, tutto nell'aria anche sopra il suo piano.
  - **Le vie** (\`Ways\`, ADR-0363): attorno al vano, un vano per lato, il terreno su cui si camminava resta uno per un corpo di 14 voxel (\`PROP_WAY\`, il varco di T710), di 13 (il
    passaggio più stretto di una persona nel cammino del kernel) e di 9 (il viandante), e in ogni vano resta il posto che il collaudo chiede (\`openOut\`). Poi il cammino del
    complesso: se perde qualcosa, i vani accanto (anche a un balcone) restano vuoti, poi tutti; mai un complesso peggiore di prima.
  - **I colori** (\`Colours.look\`): una lettera per aspetto in tutto il complesso, con ciò che brilla e il vetro; al più \`PROP_COLOURS\` per cosa e \`PROP_LETTERS\` in tutto, poi il
    più vicino dello stesso genere. Facciate e tetti non prendono mai una lettera che brilla o traspare.
  - **Sono cose**: \`complexThings\` dà di ognuna i voxel nella griglia finita, e la forma le aggiunge ai mobili (\`FormResult.furniture\`, con \`prop\` e \`light\`): \`syncFitted\` ne fa cose del
    mondo (ADR-0272), con nome e parole dell'elenco (\`Forms.propOf\`, \`FittedComp.about\`). Dove qualcosa brilla hanno un \`light\` a \`high\` caselle dal pavimento, \`night: true\`: il kernel lo
    accende al tramonto (\`lampsTick\`, \`Kernel.LAMP_DUSK\`).
  - **I modelli** \`prop-<ambientazione>-<chiave>\` li chiede il \`ModelDirector\` quando un complesso è a portata (\`propRequest\`; dalla libreria solo ciò che ha circa quella
    misura e il voto dell'Artista); uno di prima troppo piccolo per la sua cosa (\`tooSmall\`) si chiede di nuovo con lo stesso id e resta finché non c'è il suo. Alberi e cespugli senza un
    modello loro vestono quello della classe (\`propStandIn\`); senza modelli (offline) gli altri posti restano vuoti.
  - **Un complesso già visto si rifà uguale con gli arredi nuovi**: la forma non si salva, il seme che regge si sceglie senza le cose, e di ciò che è edificio non cambia niente
    (\`COMPLEX_VERSION\` 19). Le misure: \`lab/banco/arredi/\`. I test: \`tests/props-complessi.test.ts\`, \`tests/arredi-universo.test.ts\`, \`tests/vicoli-complessi.test.ts\`.
`);
save();

open('docs/architettura/concilio.md');
rep("| Artista | guida di stile (palette, accenti rari, edifici, forme, luce);", "| Artista | guida di stile (palette, accenti rari, edifici, forme, luce) e, con lei, gli arredi all'aperto di quel mondo (`world/props.json`, ADR-0449);");
rep("**Le promesse** (ADR-0351, T667,", `**Gli arredi all'aperto di ogni universo** (ADR-0449, T834; \`src/kernel/worldprops.ts\`, \`src/kernel/agents/props.ts\`): che cosa sta sui tetti, nei cortili, nei giardini e lungo le strade di quel mondo e di nessun altro. **Alla Genesi** l'elenco viene con la guida di stile (\`genesis.style\`, il campo \`props\`): la richiesta (\`propsAsk\`) dice i posti che i suoi abitati hanno (\`Kernel.propPlaces\`: quelli del set dei complessi e le strade), le misure, e come esempio le cose da cui parte la sua epoca (\`world.settings → props\`); \`propsProblems\` lo controlla (valori chiusi, misure, almeno due cose per posto, la quarta parete su nome e descrizione); ciò che non regge torna una volta coi motivi, tenendo la guida approvata, e la seconda volta resta l'elenco dell'epoca, con una mancanza (\`GenesisPlan.propsMissing\`). I modelli locali non ne scrivono. **Un universo già nato** lo chiede una volta con la generazione differita (\`library.props\`, il genere \`props\`, prima dei modelli: \`npm run genera -- <universo> --rigenera libreria --generi props --giro arredi\`, o nel giro intero); a chi scrive si dicono i modelli già scolpiti, perché ne tenga le chiavi. **A mondo acceso** solo per un posto degli abitati con meno di due cose (\`Kernel.propsLacking\`), entro «Contenuti nuovi all'ora»; paga il mondo. Poi i modelli li chiede il direttore dei modelli (→ \`strutture-modulari.md\`).

**Le promesse** (ADR-0351, T667,`);
save();

open('docs/architettura/costi.md');
rep("- Niente immagini (step 9):", `- **Gli arredi all'aperto di ogni universo** (ADR-0449, T834): venti cose sono 2 800 token di risposta, circa 140 l'una (misurato con Opus dalla coda su \`neapolis\` e \`orichalcum\`; la
  richiesta di \`library.props\` circa 3 000 nuovi oltre al contesto dell'Artista). Alla Genesi vengono con \`genesis.style\`, che passa da circa 1 900 a 4 700 token di risposta, tetto a 16 000,
  senza una chiamata in più: 0,07 $ in più con Opus, meno di un centesimo con Flash. Un elenco che non regge rifà la guida intera, una volta. La spesa vera sono i modelli: fino a venti da scolpire
  (prima 8-14), ognuno due programmi e due giudizi.
- Niente immagini (step 9):`);
save();

open('docs/architettura/struttura.md');
rep("    wordlists.ts        le parole che riconoscono", "    worldprops.ts       gli arredi all'aperto di un universo (`world/props.json`, ADR-0449): la voce (`WorldProp`), i tetti (`PROPS_LIMITS`), perché un elenco non regge (`worldPropsErrors`), quello del seme per tema (`SEED_PROPS`), chi vale (`propsOf`); la posa è di `complexprops.ts`, chi lo scrive di `agents/props.ts`\n    wordlists.ts        le parole che riconoscono");
rep("(`themesErrors`, `ridesErrors`, `furnitureErrors`, `roomsErrors`, `SETTINGS_LIMITS`)", "(`themesErrors`, `ridesErrors`, `propsByThemeErrors`, `furnitureErrors`, `roomsErrors`, `SETTINGS_LIMITS`)");
save();

open('docs/glossario.md');
cut('### Prop di un tassello\n', '### Vano aperto di un complesso', `### Prop di un tassello
- **Inglese**: \`BrickProp\`, \`BRICK_PROPS\`, \`propBox\`, \`PropRecord\`, \`propShown\`, \`replaceable\`, \`propPlace\`, \`placesOf\`
- **Definizione**: una cosa che un tassello porta, detta per genere e per le sue lettere: il kernel la trova nei voxel e ne scrive il riquadro (T591). Il voxel non si disegna mai (T645, ADR-0327) e il genere non decide niente (T834, ADR-0449): dice solo che lì c'è un **posto** (tetto, cortile, giardino, vicolo, strada), e che cosa ci sta lo dice l'elenco degli **arredi all'aperto** dell'universo. Il lucernario solo resta del suo tetto.
- **Dove vive**: \`src/kernel/bricks.ts\`, \`src/kernel/brickfabric.ts\`, \`src/kernel/complexprops.ts\`
- **Da non usare**: «decoro», «oggetto» (gli oggetti sono gli \`items\`), «prop» per ciò che si vede nel posto (è un arredo all'aperto)
- **Fermo**: i valori di \`props.kind\` nei manifest.

### Arredo all'aperto
- **Inglese**: \`WorldProp\`, \`PROPS_FILE\`, \`PropPlace\`, \`PropVoice\`, \`propsOf\`, \`ownProps\`, \`SEED_PROPS\`, \`propModelId\`, \`propPieceOf\`, \`propFit\`, \`dressProps\`, \`complexThings\`, \`PROP_WAY\`, \`PROP_NOTHING\`, \`propStandIn\`
- **Definizione**: una cosa che sta fuori negli abitati di un universo (una panchina, un cassonetto, un pozzo, un lampione), della lista che quel mondo ha di suo e che l'Artista scrive alla Genesi: nome e parole, aspetto, posti, misura in caselle, peso, se fa luce (ADR-0449). Nei complessi sta in un posto di un tassello, alla sua misura, in un vano o in due in fila, e lascia le vie; è una cosa del mondo, col menu e, di notte, la sua luce. Uno per tema nel seme, solo come punto di partenza.
- **Dove vive**: \`world/props.json\`; \`src/kernel/worldprops.ts\`, \`src/kernel/complexprops.ts\`, \`src/kernel/agents/props.ts\`
- **Da non usare**: «props» nei testi, «arredo urbano» (vale anche in campagna), «variante» (era la tabella del kernel, tolta), «mobile» (sta al chiuso)
- **Fermo**: i campi di \`world/props.json\` (\`key\`, \`name\`, \`description\`, \`look\`, \`class\`, \`places\`, \`tiles\`, \`weight\`, \`tall\`, \`light\`) e i valori di \`places\`.

`);
save();

open('docs/adr/README.md');
{
  const i = s.indexOf('| [0448]');
  const j = s.indexOf('\n', i) + 1;
  s = s.slice(0, j) + "| [0449](0449-gli-arredi-all-aperto-sono-di-ogni-universo.md) | Gli arredi all'aperto sono di ogni universo (`world/props.json`, l'Artista alla Genesi e una volta col generatore), alla loro misura anche in due vani, e sono cose con la loro luce | accettato |\n" + s.slice(j);
}
save();

open('AGENTS.md');
rep("| Artista | guida di stile (palette, accenti rari, edifici, forme, luce); guarda", "| Artista | guida di stile (palette, accenti rari, edifici, forme, luce) e gli arredi all'aperto di quel mondo (ADR-0449); guarda");
rep("- **Le taglie**:", "- **Gli arredi all'aperto**: l'elenco è di ogni universo (`world/props.json`, `worldprops.ts`), scritto dall'Artista con la guida di stile o con `library.props`; nei complessi alla loro misura, anche in due vani, cose con nome, menu e luce di notte (ADR-0449) → `strutture-modulari.md`\n- **Le taglie**:");
save();

open('docs/architettura-dettagli.md');
rep("`src/kernel/bricks.ts`, `src/kernel/brickfabric.ts`, `src/kernel/brickproof.ts`,", "`src/kernel/bricks.ts`, `src/kernel/brickfabric.ts`, `src/kernel/brickproof.ts`, `src/kernel/complexprops.ts`, `src/kernel/worldprops.ts`,");
save();
