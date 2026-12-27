# Registro delle decisioni (ADR)

Ogni decisione architetturale ha un ADR: contesto, decisione, conseguenze. Un ADR non si riscrive:
se una decisione cambia, se ne scrive uno nuovo che sostituisce il precedente (e si aggiorna `AGENTS.md`).

| # | Titolo | Stato |
|---|---|---|
| [0001](0001-stack.md) | Stack: Vite + TypeScript + Canvas 2D + Lua 5.4 (wasmoon) | accettato; Canvas 2D sostituito da 0040 |
| [0002](0002-grammatica-ed-esecuzione-delle-rune.md) | Grammatica ed esecuzione delle rune | accettato |
| [0003](0003-sandbox-moduli-e-pavimento.md) | Sandbox, moduli e il kernel come pavimento | accettato |
| [0004](0004-tappeto-spazi-e-corona.md) | Tappeto, spazi di coordinate e corona | accettato |
| [0005](0005-gateway-ia-e-validazione.md) | Gateway IA e validazione | sostituito da 0008 |
| [0006](0006-versionamento.md) | Versionamento dell'universo | accettato |
| [0007](0007-universo-di-prova-e-rottura.md) | Universo di prova, resa grafica e stato "rotto" | in parte sostituito da 0008 |
| [0008](0008-concilio-degli-agenti-e-gemini.md) | Il Concilio degli agenti e Google Gemini | accettato; in parte sostituito da 0011, 0037, 0040 |
| [0009](0009-corona-nascosta.md) | La corona è davvero nascosta finché il tappeto ti tiene | accettato |
| [0010](0010-oggetti-inventario-personaggi.md) | Oggetti, inventario e personaggi simulati | accettato |
| [0011](0011-tile-e-layout-markovjunior.md) | Mappe a tile e layout con regole stile MarkovJunior | accettato; resa sostituita da 0040 |
| [0012](0012-contenuti-guidati-dai-dati.md) | Contenuti guidati dai dati: oggetti, bottino, ricette, bisogni, azioni | accettato |
| [0013](0013-atelier-e-individui.md) | L'Atelier (immagini in contesto) e gli NPC come individui | accettato; Atelier sostituito da 0040 |
| [0014](0014-azioni-libere-ed-effetti.md) | Azioni libere («Altro…») e il motore degli effetti | accettato |
| [0015](0015-rune-magia-giorno-notte.md) | Una runa per casella, magia, incantesimi, giorno e notte | accettato |
| [0016](0016-corona-archivio-e-concilio.md) | La corona come archivio, il Concilio in carne e ossa | accettato |
| [0017](0017-varieta-delle-persone.md) | Varietà delle persone | accettato; sprite sostituiti da 0041 |
| [0018](0018-rune-oggetto-mana-borse.md) | Rune come oggetti, frase, mana e cristalli, borse nell'inventario | accettato |
| [0019](0019-decisioni-regole.md) | Le decisioni del Concilio diventano regole | accettato |
| [0020](0020-societa-degli-npc.md) | La società degli NPC | accettato |
| [0021](0021-due-repository.md) | Due repository: il kernel (seme) e l'universo (su disco) | accettato |
| [0022](0022-corona-studio-e-referente.md) | La corona come studio, il Referente, il viandante trasceso | accettato; supera 0016 |
| [0023](0023-geografia-atlante-timbri.md) | Geografia: biomi, atlante, timbri di strutture | accettato |
| [0024](0024-vita-degli-npc.md) | La vita degli NPC: attività, dialoghi, ricordi, trame, famiglia | accettato |
| [0025](0025-due-tavoli.md) | Due tavoli: il Concilio è il Dungeon Master, dentro il mondo niente meta-gioco | accettato; supera le «crepe» |
| [0026](0026-meccaniche-morte-trascendenza.md) | Meccaniche nuove (stati), morte, trascendenza, camminate valide | accettato |
| [0027](0027-studi-neon-e-atlante.md) | Studi neon-punk, sala del Concilio, atlante navigabile | accettato |
| [0028](0028-meccaniche-con-interfacce.md) | Meccaniche con interfacce: il Concilio aggiunge pannelli al gioco | accettato |
| [0029](0029-menu-delle-caselle.md) | Menu contestuale delle caselle | accettato |
| [0030](0030-prospettiva-tre-quarti-e-scontorno.md) | Prospettiva 3/4 e scontorno delle immagini | sostituito da 0040 |
| [0031](0031-laboratorio-voxel.md) | Laboratorio voxel: MarkovJunior 3D fotografato in 3/4 | sostituito da 0038 |
| [0032](0032-scala-fotogrammi-strutture.md) | Laboratorio voxel: scala unica, fotogrammi dal modello, strutture a blocchi | sostituito da 0038 |
| [0033](0033-protocollo-blocchi-wfc.md) | Laboratorio voxel: protocollo tra i due scultori, WFC a bit, foto per blocchi | sostituito da 0038 |
| [0034](0034-strutture-alla-markovjunior.md) | Laboratorio voxel: strutture scritte come gli esempi di MarkovJunior (crescita, contorno, dettaglio sulla struttura intera) | sostituito da 0038 |
| [0035](0035-commissione-dei-blocchi.md) | Laboratorio voxel: l'Architetto commissiona i blocchi (pianta prima, configurazioni, vuoti di tipo diverso) | sostituito da 0038 |
| [0036](0036-markovjunior-alla-lettera-in-3d.md) | Laboratorio voxel: MarkovJunior alla lettera, modelli interi e una sandbox 3D | accettato (0038) |
| [0037](0037-passaggio-al-3d.md) | Si passa al 3D | attuato |
| [0038](0038-laboratorio-di-markovjunior.md) | MarkovJunior nel gioco (`src/mj`), il laboratorio diventa il laboratorio di MarkovJunior | accettato |
| [0039](0039-registro-dei-consumi.md) | Registro dei consumi e chiamate senza sorprese | accettato |
| [0040](0040-il-gioco-in-3d.md) | Il gioco è 3D: renderer three.js, niente immagini | accettato |
| [0041](0041-asset-come-programmi.md) | Gli asset sono programmi MarkovJunior; collisione dai voxel | accettato |
| [0042](0042-scultore-e-artista.md) | Lo Scultore nel Concilio, l'Artista giudica | accettato |
| [0043](0043-spazio-a-scale-lotti-strutture.md) | Lo spazio a scale: piano, lotti, strutture | accettato |
| [0044](0044-azioni-come-regole-sul-modello.md) | Le azioni sono regole sul modello | accettato |
| [0045](0045-grafo-del-mondo.md) | Il grafo del mondo (nel kernel) e Graphify (per lo sviluppo) | accettato (graphify aggiornato da 0325) |
| [0046](0046-voxel-luminosi.md) | Voxel luminosi | accettato |
| [0047](0047-telecamera-che-ruota.md) | La telecamera che ruota e la camera libera | accettato |
| [0048](0048-terreno-con-le-altezze.md) | Il terreno con le altezze (Hills) | accettato |
| [0049](0049-densita-dei-modelli-e-campus.md) | La densità di ogni modello e gli edifici del campus come modelli | accettato |
| [0050](0050-multiplayer-server-unica-fonte.md) | Multiplayer: il server è l'unica fonte di verità | accettato (piano) |
| [0051](0051-ufficio-dei-luoghi-e-cartografo.md) | Lo Studio del Cartografo è l'Ufficio dei luoghi | accettato |
| [0052](0052-banco-della-sala-sistemi.md) | I casi dei sistemi e il kernel in miniatura | accettato |
| [0053](0053-la-partita-alla-genesi.md) | La partita si sceglie alla Genesi | accettato |
| [0054](0054-il-viandante-con-un-id.md) | Il viandante con un id e lo stato per giocatore | accettato |
| [0055](0055-semi-condivisi.md) | Semi condivisi e determinismo | accettato |
| [0056](0056-le-carte.md) | Chi paga e le carte | accettato |
| [0057](0057-rune-per-ruolo.md) | Rune e binding per ruolo | accettato |
| [0058](0058-il-kernel-sul-server.md) | Il kernel sul server | accettato |
| [0059](0059-il-client-sottile.md) | Il client sottile e gli avatar | accettato |
| [0060](0060-luoghi-nuovi-con-il-lock.md) | Luoghi nuovi con il lock, a spese di chi esplora | accettato |
| [0061](0061-il-client-del-giocatore.md) | Il client del giocatore senza corona né Concilio | accettato |
| [0062](0062-da-rune-a-quine42.md) | Da Rune a QUINE42: refactoring del nome del gioco | accettato |
| [0063](0063-raggio-42-passi-corona.md) | Il raggio 42: i 42 passi verso la corona | accettato |
| [0064](0064-niente-cose-sui-passaggi-obbligati.md) | Niente cose solide sui passaggi obbligati | accettato |
| [0065](0065-il-master-in-god-mode.md) | Il master in god mode, visibile solo nel mondo | accettato |
| [0066](0066-il-ramo-del-master.md) | Il ramo del master e la pubblicazione | accettato |
| [0067](0067-i-giocatori-dalla-corona.md) | I giocatori dalla corona | accettato |
| [0068](0068-il-clone-con-un-altro-master.md) | Il clone con un altro master | accettato |
| [0069](0069-il-concilio-sul-ramo-del-master.md) | Il Concilio sul ramo del master | accettato |
| [0070](0070-le-rune-chieste-al-referente.md) | Le rune chieste al Referente | accettato |
| [0071](0071-parole-e-doni-tra-viandanti.md) | Parole e doni tra viandanti | accettato |
| [0072](0072-la-pipeline-agentica.md) | La pipeline agentica | accettato |
| [0073](0073-altro-e-pvp-tra-viandanti.md) | «Altro…» e PvP tra viandanti | accettato |
| [0074](0074-il-profilo-del-viandante.md) | Il profilo del viandante | accettato |
| [0075](0075-il-lessico.md) | Il lessico di QUINE42 | accettato |
| [0076](0076-morte-e-ricollegamento-in-multigiocatore.md) | Morte e ricollegamento in multigiocatore | accettato |
| [0077](0077-generare-con-gli-abbonamenti.md) | Generare l'universo con gli abbonamenti | accettato; aggiornato da 0106 |
| [0078](0078-l-orchestratore-della-pipeline.md) | L'orchestratore della pipeline | accettato |
| [0079](0079-l-ambiente-dell-orchestratore.md) | L'ambiente dell'orchestratore | accettato |
| [0080](0080-il-salto.md) | Il salto | accettato |
| [0081](0081-crediti-e-spese-comuni.md) | Crediti per viandante e spese comuni divise | accettato |
| [0082](0082-l-account.md) | L'account e l'autenticazione | accettato |
| [0083](0083-i-pagamenti-con-stripe.md) | I pagamenti con Stripe | accettato |
| [0084](0084-l-eredita-dei-cloni.md) | L'eredità dei cloni | accettato |
| [0085](0085-i-coefficienti-di-generazione.md) | I coefficienti di generazione e la partita «Low Detail» | accettato |
| [0086](0086-la-lobby-multigiocatore.md) | La lobby multigiocatore e la gestione dei crediti di sessione | accettato |
| [0087](0087-un-task-per-provider.md) | Un task per provider: tetti e slot dinamici | accettato |
| [0088](0088-i-turni-delle-operazioni-pesanti.md) | I turni delle operazioni pesanti | accettato |
| [0089](0089-l-orchestratore-sobrio.md) | L'orchestratore sobrio: chiamate solo su decisioni, contesto corretto e avvio compatto | accettato |
| [0090](0090-spegnere-la-pipeline.md) | Spegnere la pipeline in modo sicuro: `ferma --ora`, `ferma --dopo`, il riepilogo al riavvio | accettato |
| [0091](0091-i-sotterranei.md) | I sotterranei | accettato, attuato in parte |
| [0092](0092-le-taglie-di-dnd.md) | Le taglie di D&D per strutture e creature | accettato |
| [0093](0093-la-grafica-a-cartone.md) | La grafica a cartone | accettato |
| [0094](0094-il-motore-dell-acqua.md) | Il motore dell'acqua: un automa cellulare del kernel | accettato |
| [0095](0095-il-sito-progetto-pagine-e-stile.md) | Il sito web: progetto, pagine, navigazione e stile pop art comics / retro arcade | accettato |
| [0096](0096-effetto-rilievo-e-terraformazione.md) | L'effetto rilievo e la terraformazione | accettato |
| [0097](0097-rune-nuove-dal-concilio.md) | Rune nuove dal Concilio | accettato |
| [0098](0098-il-processo-delle-vulnerabilita.md) | Il processo delle vulnerabilità | accettato |
| [0099](0099-il-proxy-di-gemini.md) | Il proxy di Gemini: un solo varco per la chiave | accettato |
| [0100](0100-vite-7-vitest-4-e-il-primo-npm-audit.md) | Vite 7, Vitest 4 e il primo `npm audit` | accettato |
| [0101](0101-il-confine-tra-js-e-lua.md) | Il confine tra JS e Lua: una sola traversata, solo dati | accettato |
| [0102](0102-chi-puo-scrivere-il-modello-di-minaccia.md) | Chi può scrivere: il modello di minaccia e le regole d'accesso | accettato |
| [0103](0103-percorsi-ammessi-e-git-del-server.md) | I percorsi ammessi in un universo e il git del server | accettato |
| [0104](0104-saldi-e-pagamenti-fuori-dall-universo.md) | Saldi e pagamenti fuori dall'universo | accettato |
| [0105](0105-i-limiti-dentro-la-sandbox.md) | I limiti dentro la sandbox: il lavoro del C si conta, la memoria la tiene l'allocatore | accettato |
| [0106](0106-la-coda-delle-cli-blindata.md) | La coda delle CLI blindata | accettato |
| [0107](0107-limiti-ai-messaggi.md) | I limiti ai messaggi | accettato |
| [0108](0108-la-cache-delle-forme-nel-processo.md) | La cache delle forme è del processo, e su disco solo per i test | accettato |
| [0109](0109-cio-che-esce-e-cio-che-il-concilio-scrive.md) | Ciò che esce e ciò che il Concilio scrive: due elenchi | accettato |
| [0110](0110-ogni-mondo-in-un-processo-con-un-sorvegliante.md) | Ogni mondo in un processo, con un sorvegliante | accettato |
| [0111](0111-la-csp-delle-pagine.md) | La CSP delle pagine: un'intestazione del server | accettato |
| [0112](0112-il-server-di-produzione.md) | Il server di produzione | accettato |
| [0113](0113-il-secondo-audit-chi-paga-e-cosa-si-ascolta.md) | Il secondo audit: chi paga, chi può far spendere, cosa si ascolta prima di sapere chi è | accettato |
| [0114](0114-le-risorse-per-account.md) | Le risorse per account: chi avvia un mondo, quanto dura, quanto si chiede | accettato |
| [0115](0115-fable-nella-pipeline.md) | Fable nella pipeline | accettato; aggiornato da 0146 |
| [0116](0116-l-attore.md) | L'Attore: chi interpreta le persone, un'opzione del master | accettato |
| [0117](0117-il-glossario.md) | Il glossario: un nome per ogni concetto | accettato |
| [0118](0118-la-traccia-di-un-programma.md) | La traccia di un programma MarkovJunior, in testo | accettato |
| [0119](0119-piani-finestra-e-contesto-dei-task.md) | La pipeline: piani di abbonamento, finestra delle 5 ore, nessun ripiego, contesto dei task | accettato |
| [0120](0120-agents-nucleo-e-dettagli.md) | `AGENTS.md` è il nucleo, i sottosistemi stanno in `docs/architettura-dettagli.md` | accettato; precisato da 0303, aggiornato da 0311 |
| [0121](0121-il-sorvegliante-conta-da-pronto-e-aspetta-i-git.md) | Il sorvegliante conta `healthy` da `pronto`; `stop()` aspetta i git e non lascia lock | accettato |
| [0122](0122-un-commit-non-si-perde-per-la-rete.md) | Un commit non si perde per la rete: resta in fila, in ordine | accettato; aggiornato da 0144 |
| [0123](0123-il-suono-e-un-programma-markovjunior.md) | Il suono è un programma MarkovJunior: XML, una partitura, una sola fonte dei campioni | accettato |
| [0124](0124-la-corona-si-disegna-solo-fuori-dal-cerchio.md) | La corona si disegna solo fuori dal cerchio, per chiunque e con qualunque camera | accettato |
| [0125](0125-il-suono-si-misura-con-soglie-calibrate-sui-preset.md) | Il suono si misura in testo con soglie calibrate sui preset | accettato |
| [0126](0126-il-suono-nel-gioco-e-del-client.md) | Il suono nel gioco è del client: un direttore puro, un worker con la cache, nessun messaggio | accettato |
| [0127](0127-il-musicista-e-una-stanza-con-piu-squadre.md) | Il Musicista sta nella casa dell'Artista: una stanza ha un elenco di squadre, e il mondo chiede la musica che gli manca | accettato |
| [0128](0128-fasi-e-step.md) | Lo sviluppo si divide in quattro fasi e in step, cioè obiettivi condivisi tra task | accettato |
| [0129](0129-le-notizie-sono-file-nella-build.md) | Le notizie del sito sono file Markdown raccolti alla build | accettato |
| [0130](0130-il-registro-delle-mancanze.md) | Ciò che il Concilio non riesce a fare si conta in un file di mondo che non esce | accettato |
| [0131](0131-video-e-istruzioni-della-beta.md) | I video stanno sul server e si servono a pezzi; le istruzioni della beta entrano nella build solo se accese | accettato |
| [0132](0132-la-commissione-la-decide-il-server.md) | La commissione la decide il server | accettato |
| [0133](0133-tutto-il-consumo-si-regola-prima-di-entrare.md) | Tutto il consumo si regola prima di entrare, e a partita in corso non cambia | accettato |
| [0134](0134-le-ambientazioni-della-genesi.md) | Le ambientazioni della Genesi: testo tra cui scegliere, un seme solo | accettato |
| [0135](0135-la-lettera-del-suolo.md) | La lettera del suolo: il kernel segna dove sta il suolo, lo stesso programma serve ogni taglia | accettato |
| [0136](0136-la-versione-del-kernel.md) | La versione del kernel: `X.Y.Z`, e un contratto nuovo vuole un universo nuovo | accettato |
| [0137](0137-il-salvataggio-che-non-si-ferma.md) | Il salvataggio che non si ferma: un guasto invalida il codice, non i dati | accettato |
| [0138](0138-il-magazzino-dei-moduli-e-vite.md) | Il magazzino dei moduli, il salvataggio che conserva ciò che non conosce, la manopola `vite` | accettato |
| [0139](0139-i-pannelli-e-i-tasti-di-ogni-viandante.md) | I pannelli e i tasti di ogni viandante in una partita di molti | accettato |
| [0140](0140-i-mestieri-come-programmi.md) | I mestieri come programmi: `sys.lavoro`, la via, ciò che matura | accettato |
| [0141](0141-gli-altri-mestieri-e-il-deposito.md) | Gli altri mestieri del seme, `produci` e `usa`, il deposito del luogo | accettato |
| [0142](0142-il-motore-guarda-solo-dove-serve.md) | Il motore MarkovJunior guarda solo dove serve, senza cambiare un voxel | accettato |
| [0143](0143-la-generazione-differita.md) | La generazione differita: un universo generato prima, senza browser, solo dagli abbonamenti | accettato |
| [0144](0144-la-fila-delle-scritture-sopravvive-alla-pagina.md) | La fila delle scritture: ogni scrittura, salvata nella pagina, con un tetto; un 401 rinnova il token | accettato |
| [0145](0145-le-vesti-del-sito.md) | Il sito ha una base comune e tante vesti: una cartella per veste, un attributo sulla radice | accettato |
| [0146](0146-i-modelli-e-lo-sforzo-nella-pipeline.md) | I modelli e lo sforzo nella pipeline | accettato |
| [0147](0147-le-imprese.md) | Le imprese: `world/imprese.json`, la squadra, i materiali, le regole del kernel, `costruisci`, il pannello del cantiere | accettato |
| [0148](0148-l-edificio-per-stadi.md) | L'edificio per stadi: il filtro della griglia finita, il cantiere attorno, lo stadio nel piano del luogo | accettato |
| [0149](0149-fuori-vista.md) | Fuori vista: la contabilità dei luoghi che nessuno vede, il ritorno, `on_return` | accettato |
| [0150](0150-posare-sui-mobili.md) | Posare sui mobili: il ripiano vero, l'impronta, il componente `posato` | accettato |
| [0151](0151-la-veste-futuristica.md) | La veste futuristica: la scritta estratta dalla proposta, gli effetti a tick, il motore delle luci scelto coi numeri | accettato; aggiornato da 0164 |
| [0152](0152-intervallo-dei-kernel.md) | L'intervallo dei kernel: ogni universo dice su quali kernel gira, e le migrazioni hanno un posto solo | accettato |
| [0153](0153-lingua-interna.md) | L'inglese è la lingua interna; il mondo ha la lingua del suo universo; le rune in latino | accettato |
| [0154](0154-la-via-va-dove-va-il-passo.md) | La via va dove va il passo: un passo vale solo se il corpo ci cammina, e chi non ha via rinuncia | accettato |
| [0155](0155-la-prima-migrazione.md) | La prima migrazione: 0.1 → 0.2, la lingua interna della simulazione | accettato |
| [0156](0156-universo-in-sola-lettura.md) | Un universo fuori dall'intervallo dei kernel si legge soltanto: niente arriva al suo repository, il Concilio non chiama i modelli | accettato |
| [0157](0157-jev-per-le-decisioni-chiuse.md) | Jev per le decisioni chiuse: un varco sul server come `GeminiGate`, la regola di oggi come pavimento e come risposta dei modelli locali | accettato |
| [0158](0158-la-seconda-migrazione.md) | La seconda migrazione: 0.2 → 0.3, la lingua interna della società e del Concilio | accettato |
| [0159](0159-la-terza-migrazione.md) | La terza migrazione: 0.3 → 0.4, i campi e i percorsi dei file dell'universo | accettato |
| [0160](0160-strutture-procedurali-nel-gioco.md) | Le strutture grandi crescono a regole nel gioco: il prompt procedurale dello Scultore, un programma per più taglie e più semi | accettato |
| [0161](0161-le-carte-fatte-a-mano.md) | Le carte fatte a mano: forma, archivio, rotte, controllo del programma, interruttore | accettato |
| [0162](0162-due-piani-raggiungibili-nei-controlli-delle-strutture.md) | Almeno due piani raggiungibili a piedi nei controlli delle strutture grandi | accettato |
| [0163](0163-la-quarta-migrazione.md) | La quarta migrazione: 0.4 → 0.5, il filo e Lua | accettato |
| [0164](0164-la-veste-futuristica-mista.md) | La veste futuristica mista: il labirinto sotto l'hero, il passo persistente del motore, il palco 3D a richiesta | accettato |
| [0165](0165-i-prompt-in-inglese-e-il-blocco-lingua.md) | I prompt del Concilio in inglese, il blocco «Lingua», la quarta parete in tre lingue | accettato |
| [0166](0166-l-npc-come-oggetto-coeso.md) | L'NPC come oggetto coeso: il comportamento in `src/kernel/npc/`, dietro una facciata | accettato |
| [0167](0167-cio-che-si-impugna-si-vede.md) | Ciò che si impugna si vede addosso: la mesh di terra, la mano dal rig, la presa dalla forma, un punto di aggancio per posto | accettato |
| [0168](0168-prendere-e-spostare-i-mobili.md) | Prendere e spostare i mobili: `takeable`, la cosa portata `thing:<modulo>`, la posa che rispetta la regola 10, `moved` | accettato |
| [0169](0169-i-laboratori-dei-giocatori.md) | I laboratori dei giocatori: serviti con l'interruttore, fork, bozza, salvataggio, carte nel sito | accettato |
| [0170](0170-le-carte-portate-prima-della-genesi.md) | Le carte portate prima della Genesi: la radice del contratto, la scelta aperta, ciò che una carta diventa dove entra | accettato |
| [0171](0171-in-out-figli-e-file-inclusi.md) | MarkovJunior: `<in>` e `<out>` figli delle regole, le regole da file, `<import>` | accettato |
| [0172](0172-le-carte-guaste.md) | Le carte guaste: una carta portata che non funziona si isola, si mostra al master, si toglie con un commit | accettato |
| [0173](0173-l-inferenza-di-markovjunior-nel-motore.md) | L'inferenza di MarkovJunior nel motore: `field`, `temperature`, `observe`, `search` | accettato |
| [0174](0174-wfc-convchain-e-map-frazionaria.md) | MarkovJunior: `wfc` a tessere e a sovrapposizione, `convchain`, la `map` frazionaria, solo testo | accettato |
| [0175](0175-i-simboli-numerati-di-markovjunior.md) | MarkovJunior: i simboli sono lettere o `#` e un numero; le cifre da sole non lo sono più (contratto 0.6) | accettato |
| [0176](0176-i-nodi-nuovi-nel-mondo.md) | I nodi nuovi di MarkovJunior nel mondo: i tetti del mondo, i tileset nel validatore, lo Scultore | accettato |
| [0177](0177-il-generatore-sui-crediti-che-avanzano.md) | Il generatore sui crediti che avanzano: la generazione differita lanciata dalla pipeline | accettato; in parte superato da 0285 |
| [0178](0178-la-griglia-a-pezzi.md) | La griglia a pezzi: modelli grandi a parti coerenti | accettato |
| [0179](0179-cio-che-entra-nella-taglia.md) | Le strutture che si adattano alla taglia: ciò che entra, non l'edificio intero rimpicciolito | accettato |
| [0180](0180-cio-che-si-indossa-si-vede.md) | Ciò che si indossa si vede sul corpo: i colori del kernel per tutto, la sezione `<worn>` dove lo Scultore la scrive | accettato |
| [0181](0181-gli-individui-vestiti.md) | Gli individui vestiti: gli abiti dalla scheda del Narratore o dal mestiere, senza una chiamata in più | accettato |
| [0182](0182-parti-abitabili-aree-mappe-che-tornano.md) | Le parti abitabili come sottoblocchi del seme, le aree di una struttura, le `map` che tornano alla scatola | accettato |
| [0183](0183-scultore-senza-scheletro-a-blocchi.md) | Lo Scultore delle strutture senza scheletro: la composizione dal concetto, le parti nella richiesta, i blocchi col ritorno in testo | accettato |
| [0184](0184-la-open-beta-senza-pagamenti-all-autore.md) | La open beta senza pagamenti all'autore: le chiavi OpenRouter dei giocatori, le comuni a turno, un pacchetto per ogni hosting | accettato; punto 6 cambiato da 0193 |
| [0185](0185-il-tetto-dei-voxel-delle-gargantuesche.md) | Il tetto dei voxel delle strutture gargantuesche: le misure, la mesh in due passate senza il fondo, 32 milioni di celle | accettato |
| [0186](0186-la-cache-esplicita-dell-attore.md) | La cache esplicita dell'Attore: le sue istruzioni di sistema tenute da Gemini 3.8 Flash | accettato |
| [0187](0187-hydrogen-e-orchestrator-nella-pipeline.md) | Gemini 4 Hydrogen e Orchestrator nella pipeline | accettato |
| [0188](0188-la-campagna-del-master.md) | La Campagna del Master: le spese a carico del master, l'universo privato su invito, il ritmo del mondo che scende soltanto, le direttive a sezioni per competenza | accettato |
| [0189](0189-la-modalita-senza-pagamenti.md) | La modalità senza pagamenti del server di produzione e il controllo di salute | accettato |
| [0190](0190-i-campi-degli-schemi-in-inglese-e-il-tipo-di-legame.md) | I campi degli schemi del Concilio in inglese, il tipo di legame come id, i valori italiani che restavano (contratto 0.7) | accettato |
| [0191](0191-le-direttive-del-master.md) | Le direttive del master: `world/campaign.md` a sezioni nelle richieste del Concilio, scritte dal master e dal Referente, con la sola quarta parete locale | accettato |
| [0192](0192-individui-e-trame-dichiarati-dal-master.md) | Individui e trame dichiarati dal master: l'incarico `individual` del Referente, gli attesi nel piano del loro luogo, «Scrivi trama» e «Modifica» sul leggio | accettato |
| [0193](0193-l-adattatore-openrouter.md) | L'adattatore OpenRouter: gli stessi modelli e Jev con il costo detto dalla risposta | accettato |
| [0194](0194-l-universo-privato-e-il-verificatore-a-inviti.md) | L'universo privato e il verificatore a inviti: ospiti e inviti fuori dall'universo, identità firmate per chi ospita senza Firebase | accettato |
| [0195](0195-il-costo-di-ogni-carta.md) | Il costo di ogni carta e il server che l'ha misurato | accettato |
| [0196](0196-il-ritmo-del-mondo.md) | Il ritmo del mondo: la manopola del master che scende soltanto, la pausa che trattiene ciò che il mondo fa da sé | accettato |
| [0197](0197-le-chiavi-dei-giocatori-e-il-turno-delle-comuni.md) | Le chiavi dei giocatori sul server e il turno delle comuni: il varco di OpenRouter | accettato |
| [0198](0198-il-gioco-al-tocco.md) | Il gioco al tocco: la levetta tiene i tasti, i pulsanti premono i tasti, le dita sono i tasti del mouse | accettato |
| [0199](0199-ogni-finestra-ha-una-croce.md) | Ogni finestra ha una via d'uscita al tocco: la croce e il tocco fuori, da un censimento | accettato |
| [0200](0200-collega-openrouter.md) | «Collega OpenRouter» nel gioco e nel sito: il PKCE dalla pagina, il limite letto da OpenRouter, la chiave accanto agli universi da soli | accettato |
| [0201](0201-le-regioni-del-master.md) | Le regioni del master: il riempitivo che ripete un ambiente del mondo senza chiamate, la regione trattenuta | accettato |
| [0202](0202-la-campagna-nel-sito.md) | La campagna nel sito: la pagina della sessione fa ciò che fanno la console e la Direzione | accettato |
| [0203](0203-il-pacchetto-del-self-hosting.md) | Il pacchetto del self-hosting: un'immagine con l'etichetta del kernel, compose col tunnel facoltativo, la guida | accettato |
| [0204](0204-il-testo-del-viandante-a-jev-con-la-ritenzione-zero.md) | Il testo del viandante a Jev solo da OpenRouter con la ritenzione zero | accettato |
| [0205](0205-opus-scultore-delle-strutture-su-openrouter.md) | Opus 5.5 Scultore delle strutture sulla via di OpenRouter, dall'1/12 | accettato |
| [0206](0206-il-lotto-di-piu-luoghi.md) | Il lotto di più luoghi: la gargantuesca delle strutture su un blocco di 2 × 2 luoghi, 25 × 25 caselle | accettato |
| [0207](0207-lo-scultore-delle-strutture-scelto-dal-master.md) | Lo Scultore delle strutture scelto dal master: standard, performante, massimo | accettato |
| [0208](0208-il-blocco-grande-quanto-la-sua-struttura.md) | Il blocco grande quanto la sua struttura: il forte dell'autore a 10 voxel per casella su 3 × 3 luoghi | accettato |
| [0209](0209-le-strutture-a-16-voxel-per-casella.md) | Le strutture a 16 voxel per casella: gli stessi voxel, un quarto più grandi accanto al viandante | accettato |
| [0210](0210-il-forte-dell-autore-riferimento-dell-ottima.md) | Il forte dell'autore come riferimento dell'ottima: versionato nel banco, un metro nel prompt dello Scultore, una scala di giudizio | accettato |
| [0211](0211-i-timbri-e-gli-ambienti-per-le-strutture-a-16.md) | I timbri e gli ambienti del seme tagliati per le strutture a 16 voxel per casella | accettato |
| [0212](0212-la-guardia-degli-interni-nel-kernel.md) | La guardia degli interni nel kernel: il palco a classi e il cammino che nessun mobile chiude | accettato |
| [0213](0213-la-casa-che-usa-la-grande.md) | La casa che usa la Grande: il pavimento di un'abitazione, misurato dal kernel e chiesto allo Scultore | accettato |
| [0214](0214-lo-scenografo-nel-gioco-la-via-dei-dati.md) | Lo Scenografo nel gioco, la via dei dati: le regole del tipo, i mobili della libreria, la posa del kernel | accettato |
| [0215](0215-la-cantina-arredata.md) | La cantina arredata: la cantina come stanza dello Scenografo, i mobili portati al soffitto, la guardia esatta | accettato |
| [0216](0216-la-rigenerazione-dei-modelli.md) | La rigenerazione dei modelli di un universo, dalla coda degli abbonamenti | accettato |
| [0217](0217-una-scrittura-entra-solo-nel-suo-universo.md) | Una scrittura in fila entra solo nell'universo su cui è stata fatta | accettato |
| [0218](0218-il-cartografo-riscrive-gli-ambienti-di-prima.md) | Il Cartografo riscrive l'ambiente che il kernel non sa allargare | accettato |
| [0219](0219-gli-edifici-alla-misura-della-classe.md) | Gli edifici alla misura della loro classe | accettato |
| [0220](0220-la-stella-di-cio-che-non-ha-un-modello.md) | La stella di ciò che non ha un modello | accettato |
| [0221](0221-frontiera-isole-colonia.md) | La frontiera, le isole e la colonia: tre ambientazioni senza kernel nuovo | accettato |
| [0222](0222-i-modelli-locali-fuori-dal-loro-mondo.md) | I modelli locali fuori dal loro mondo, e gli ambienti del seme fuori dal medioevo | accettato |
| [0223](0223-gli-ambienti-chiesti-e-la-taglia-mostrata.md) | Gli ambienti chiesti al Cartografo, il giro a parte e la taglia mostrata | accettato |
| [0224](0224-la-fisica-rimodellabile-e-il-nuoto-ovunque.md) | La fisica rimodellabile, la natura del mondo e l'acqua che si nuota ovunque | accettato |
| [0225](0225-il-corpo-che-nuota-e-il-layout-che-non-scava-l-acqua.md) | Il corpo che nuota e il layout che non scava l'acqua | accettato |
| [0226](0226-la-gravita.md) | La gravità | accettato |
| [0227](0227-il-veicolo.md) | Il veicolo, da soli | accettato |
| [0228](0228-lo-scultore-delle-navi.md) | Lo Scultore delle navi | accettato |
| [0229](0229-l-arcipelago.md) | L'arcipelago: le isole del kernel e lo stretto più lungo | accettato |
| [0230](0230-porti-moli-secche.md) | Porti, moli e secche | accettato |
| [0231](0231-il-luogo-che-il-budget-ferma.md) | Il luogo che il budget ferma resta una bozza | accettato |
| [0232](0232-il-veicolo-in-molti.md) | Il veicolo in molti | accettato |
| [0233](0233-il-vuoto-il-cielo-il-giorno.md) | Il vuoto, il cielo di stelle, il giorno della natura | accettato |
| [0234](0234-le-astronavi-e-le-capsule.md) | Le astronavi e le capsule | accettato |
| [0235](0235-il-fisico-a-mondo-acceso.md) | Il Fisico a mondo acceso | accettato |
| [0236](0236-i-pianeti-e-il-viaggio.md) | I pianeti a definizione variabile e il viaggio | accettato |
| [0237](0237-gemini-4-neon-nella-pipeline.md) | Gemini 4 Neon nella pipeline | accettato |
| [0238](0238-l-aria-e-l-ossigeno.md) | L'aria e l'ossigeno | accettato |
| [0239](0239-lo-scultore-a-specialita-e-le-parti-del-mondo.md) | Lo Scultore a specialità e le parti del mondo | accettato |
| [0240](0240-convchain-nelle-strutture.md) | `convchain` nelle strutture: il campione nel nodo, strato per strato | accettato |
| [0241](0241-le-parti-dei-mestieri.md) | Le parti dei mestieri: la ruota, le finestre, le ante, offerte per specialità | accettato |
| [0242](0242-la-mesh-dei-luoghi-in-un-worker.md) | La mesh dei luoghi in un worker | accettato |
| [0243](0243-le-parti-del-mondo-estratte.md) | Le parti del mondo estratte da un modello buono: la stessa griglia, il nome del programma, il viaggio con le carte | accettato |
| [0244](0244-cio-che-sembra-un-veicolo-si-guida.md) | Ciò che sembra un veicolo si guida: la Fucina lo scrive, il validatore lo vuole, il kernel lo ripara e lo mette dove si muove | accettato |
| [0245](0245-il-raggio.md) | Il raggio: il Concilio lavora solo per i luoghi che un viandante può raggiungere presto | accettato |
| [0246](0246-cantina-e-densita-sulla-radice.md) | La cantina e la densità sulla radice del programma (`under`, `vpt` predefinito) | accettato |
| [0247](0247-strutture-riusate-e-tetto-orario.md) | Le strutture del mondo si vestono di nuovo con un seme del luogo, e i programmi nuovi delle strutture hanno un tetto orario | accettato |
| [0248](0248-consumo-dichiarato.md) | Il consumo dichiarato: la stima della lobby con la cache misurata, e in gioco il consumo della sessione con il suo ritmo orario | accettato |
| [0249](0249-gli-strati-come-regole.md) | Gli strati come regole: il programma degli strati di ogni ambiente | accettato |
| [0250](0250-la-regola-10-della-rete-e-delle-enclavi.md) | Il terreno vero a colonne, la regola 10 della rete e delle enclavi, gli automi del kernel | accettato |
| [0251](0251-ogni-oggetto-ha-un-uso.md) | Ogni oggetto ha un uso: il Narratore lo dà, il validatore lo vuole, il mondo lo dice | accettato |
| [0252](0252-arrampicarsi.md) | Arrampicarsi, e il salto e l'arrampicata in molti fatti dal server | accettato |
| [0253](0253-gli-strati-nel-concilio.md) | Gli strati nel Concilio | accettato |
| [0254](0254-la-primitiva-degli-automi.md) | La primitiva degli automi cellulari (D3: due celle per lato di casella) | accettato |
| [0255](0255-il-vento.md) | Il vento (A2 di T459: la risoluzione di D3, il vento dominante, la vela, il fuoco, il fumo, la vegetazione, il vento grossolano ai client) | accettato |
| [0256](0256-il-rilievo-vero.md) | Il rilievo vero (R1 di T459: `nature.relief`, `generate_relief`, `TrueRelief`, `k` camminabile, lotti sulle terrazze, Cartografo, client sottili) | accettato |
| [0257](0257-il-taglio-verso-la-camera.md) | Il taglio verso la camera (R2 di T459: il disco di T416 quando il terreno davanti copre il viandante) | accettato |
| [0258](0258-l-acqua-di-ogni-luogo-col-rilievo-vero.md) | L'acqua di ogni luogo col rilievo vero: un livello solo per la rete e per il passo | accettato |
| [0259](0259-il-fondale.md) | Il fondale (R4) | accettato |
| [0260](0260-le-case-si-percorrono.md) | Le case si percorrono: il salto che guarda la via, la stanza chiusa, la cosa solida che non chiude | accettato |
| [0261](0261-i-climi-della-bozza.md) | I climi della bozza: la neve solo dove il mondo, o il pianeta, la ammette | accettato |
| [0262](0262-la-coda-sui-crediti-api.md) | La coda degli abbonamenti pagata coi crediti API di Anthropic | accettato |
| [0263](0263-la-semantica-dell-originale.md) | La semantica di MarkovJunior di mxgmn: l'interruttore, System.Random, il criterio voxel per voxel | accettato |
| [0264](0264-il-paesaggio-costruito.md) | Il paesaggio costruito: una fontana chiesta al Concilio è una cosa del luogo | accettato |
| [0265](0265-il-testo-dell-originale.md) | Il compilatore legge il testo di MarkovJunior di mxgmn così com'è | accettato |
| [0266](0266-la-documentazione-a-livelli.md) | La documentazione a livelli: la panoramica sopra il nucleo | accettato; aggiornato da 0303, 0311, 0312 |
| [0267](0267-la-grana-del-suolo.md) | La grana del suolo: le macchie di un voxel nel materiale del terreno | accettato |
| [0268](0268-le-regole-e-le-corrispondenze-dell-originale.md) | Le regole e le corrispondenze di MarkovJunior di mxgmn: le simmetrie, la lista pigra, `one`, `all`, `prl`, i passi | accettato |
| [0269](0269-la-copertura-dei-terreni.md) | La copertura dei terreni, aperta a mondo acceso | accettato |
| [0270](0270-i-semi-per-classe.md) | I semi per classe sui terreni e nella copertura | accettato |
| [0271](0271-il-rientro-dei-terreni-e-le-strade-larghe.md) | Il rientro dei terreni, il cordolo e le strade larghe | accettato |
| [0272](0272-i-mobili-degli-interni-si-usano.md) | I mobili degli interni si usano | accettato |
| [0273](0273-i-rami-dell-originale.md) | I rami di MarkovJunior di mxgmn: il turno, il passo vuoto, il ricominciare, il `markov` dal primo figlio, la `map` e la `wfc` che chiudono la corsa | accettato |
| [0274](0274-map-path-convolution-convchain-dell-originale.md) | `map`, `path`, `convolution`, `convchain` di MarkovJunior di mxgmn, e `d` ignorato | accettato |
| [0275](0275-il-paesaggista-della-copertura.md) | Il Paesaggista della copertura | accettato |
| [0276](0276-la-wfc-e-l-inferenza-dell-originale.md) | La `wfc` e l'inferenza di MarkovJunior di mxgmn: un'osservazione per passo, ciò che resta fuori dalla lista dei cambi, `search` dell'originale | accettato |
| [0277](0277-le-prestazioni-del-motore-allineato.md) | Le prestazioni del motore allineato: la scansione dall'àncora e ricordata, le maschere a un bit, il registro compattato | accettato |
| [0278](0278-la-migrazione-0-10-0-11.md) | La migrazione 0.10 → 0.11: la semantica di MarkovJunior di mxgmn per ogni programma | accettato |
| [0279](0279-perche-un-programma-non-finisce.md) | Perché un programma non finisce: il motivo e gli avvisi sul motore allineato | accettato |
| [0280](0280-i-modelli-allineati.md) | I modelli allineati: binari, staccionate, cancellate, siepi, tubi | accettato |
| [0281](0281-i-modelli-di-mxgmn-come-esempi.md) | I modelli di MarkovJunior di mxgmn come esempi dello Scultore | accettato |
| [0282](0282-la-varianza-fra-i-semi.md) | La varianza fra i semi nei controlli dello Scultore: un avviso | accettato |
| [0283](0283-l-esportazione-verso-l-originale.md) | L'esportazione verso MarkovJunior di mxgmn | accettato |
| [0284](0284-lo-scavo-del-layout.md) | Lo scavo del layout: fossi, trincee, strade incassate | accettato |
| [0285](0285-il-generatore-fuori-dai-posti.md) | Il generatore fuori dai posti dei task, senza la condizione dell'avanzo | accettato |
| [0286](0286-i-semi-delle-istanze-mescolati.md) | I semi delle istanze mescolati prima della corsa (contratto 0.12) | accettato |
| [0287](0287-le-facce-fuse.md) | Le facce fuse: meno triangoli nelle forme, lo stesso aspetto | accettato |
| [0288](0288-la-natura-nella-bozza.md) | La natura nella bozza: il generatore legge il rilievo vero e l'arcipelago | accettato |
| [0289](0289-le-case-alla-misura-del-lotto.md) | Le case alla misura del loro lotto | accettato |
| [0290](0290-un-veicolo-si-disegna-come-cio-che-e.md) | Un veicolo si disegna come ciò che è: la classe del suo mezzo | accettato |
| [0291](0291-la-via-diretta-ad-anthropic.md) | La via diretta ad Anthropic: `AnthropicGate` | accettato |
| [0292](0292-un-registro-della-spesa-rovinato-non-vale-zero.md) | Un registro della spesa rovinato non vale zero | accettato |
| [0293](0293-neon-scultore-delle-strutture-sulla-via-di-google.md) | Neon Scultore delle strutture sulla via di Google dall'1/12 | accettato |
| [0294](0294-cio-che-il-vento-porta.md) | Ciò che il vento porta: le particelle e le cose, una primitiva a due livelli | accettato |
| [0295](0295-il-set-strutturale-come-modulo-dell-universo.md) | Il set strutturale come modulo dell'universo, letto e collaudato dal kernel | accettato |
| [0296](0296-la-riparazione-dei-terreni-col-paesaggista.md) | La riparazione dei terreni col Paesaggista e il vento alla Genesi | accettato |
| [0297](0297-il-complesso-nel-gioco.md) | Il complesso nel gioco: la massa, l'onda, i due passi del kernel, sul lotto di un luogo e di un blocco | accettato |
| [0298](0298-portato-da.md) | Portato da: ogni entità può ancorare il suo moto a un'altra | accettato |
| [0299](0299-le-tipologie-come-dato.md) | Le tipologie come dato: i controlli del kernel, la prova misurata, quelle del seme con le note dell'autore | accettato |
| [0300](0300-la-sella.md) | La sella: il motorino di neapolis si guida | accettato |
| [0301](0301-le-masse-scritte-dall-architetto.md) | Le masse per ambientazione: le premesse dell'autore, l'Architetto che scrive la massa del suo universo, le scale esterne dove la massa le posa | accettato |
| [0302](0302-i-quartieri-e-cio-che-cresce.md) | I quartieri delle regioni, ciò che cresce a mondo acceso, i props dai tag | accettato |
| [0303](0303-il-tetto-del-nucleo-e-le-regole-brevi.md) | Il tetto del nucleo a cricchetto e le regole brevi | accettato |
| [0304](0304-l-interno-di-un-complesso.md) | L'interno di un complesso resta sulla sua voce della libreria; il torrino si apre dal pianerottolo | accettato |
| [0305](0305-la-scala-a-pioli.md) | La scala a pioli: un mezzo del luogo per l'arrampicata | accettato |
| [0306](0306-il-set-del-sottosuolo.md) | Il set del sottosuolo nel kernel | accettato |
| [0307](0307-i-pianeti-e-le-stazioni-coi-complessi.md) | I pianeti e le stazioni coi complessi | accettato |
| [0308](0308-il-debugger-dell-editor-mj.md) | Il debugger dell'editor MJ: la corsa a passi, la riga del nodo, i conti | accettato |
| [0309](0309-il-collaudo-di-una-massa-su-tre-semi.md) | Il collaudo di una massa su tre semi, e il seme seguente nel mondo | accettato |
| [0310](0310-l-ambientazione-detta.md) | L'ambientazione del mondo si dice in `universe.json`, non si indovina dal tema | accettato |
| [0311](0311-i-dettagli-in-un-file-per-sottosistema.md) | I dettagli dell'architettura in un file per sottosistema | accettato |
| [0312](0312-cricchetto-link-e-pulizia-dei-documenti.md) | Il cricchetto, i link dei livelli 2 e 3, il quadro in caratteri e la pulizia dei documenti | accettato |
| [0313](0313-il-lotto-di-un-luogo-e-un-quartiere.md) | Il lotto di un luogo è un quartiere: almeno due edifici, la torre a sé | accettato |
| [0314](0314-il-sottosuolo-del-complesso.md) | Il sottosuolo del complesso nel gioco: la massa del sottosuolo come programma, i giunti, la terra per colonna, il tombino | accettato |
| [0315](0315-il-motivo-quando-l-onda-di-una-massa-non-si-chiude.md) | Il motivo quando l'onda di una massa non si chiude: i vani che la contraddicono | accettato |
| [0316](0316-le-reti-del-sottosuolo-del-mondo.md) | Le reti del sottosuolo del mondo: le linee e le dorsali del kernel, il pezzo di ogni blocco, la regola per rete | accettato |
| [0317](0317-il-sottosuolo-per-universo.md) | Il sottosuolo per universo: le premesse dei sottosuoli, aurora e lo steampunk, l'Architetto che scrive il sottosuolo della sua massa | accettato |
| [0318](0318-la-londra-vittoriana-di-orichalcum.md) | La Londra vittoriana di orichalcum: le schiere, il ferro e gli ornamenti delle tipologie | accettato |
| [0319](0319-le-carte-di-prima-nella-rigenerazione-dal-seme.md) | Le carte di prima nella rigenerazione dal seme: un'eccezione locale alla parentela | accettato |
| [0320](0320-le-regole-dei-tasselli-sulle-lettere.md) | Le regole dei tasselli sulle lettere: la porta del pianerottolo, la stanza che ha da dove entrare, il solaio, prima dell'onda | accettato |
| [0321](0321-il-passante-sotto-l-anello.md) | Il passante sotto l'anello: la riga fissa di ogni linea, le cuciture che il mondo alimenta | accettato |
| [0322](0322-la-rotta-dell-assistente-dell-editor.md) | La rotta dell'assistente dell'editor: la chiave del giocatore, il prompt del server, i laboratori che costano solo quando si chiede (aggiorna 0169) | accettato |
| [0323](0323-immergersi.md) | Immergersi: il corpo sotto la superficie fino al letto, il fiato dell'ossigeno in ogni mondo, ciò che giace sul fondo solo così, il server che tiene la profondità | accettato |
| [0324](0324-la-modalita-manuale-dei-lanci.md) | La modalità manuale dei lanci: ogni lancio è una decisione dell'orchestratore, `lancia --rischio` scavalca solo la finestra e la settimana | accettato |
| [0325](0325-il-grafo-del-codice-a-meta-dei-task.md) | Il grafo del codice a metà dei task: una prova di tre settimane nella pipeline, sorteggio riproducibile, un grafo per worktree (aggiorna 0045) | superato da 0409 |
| [0326](0326-l-arredo-dei-complessi-senza-lo-scenografo.md) | L'arredo dei complessi senza lo Scenografo: le regole del kernel per funzione, il ritaglio che arriva alle stanze, un colore per aspetto | accettato |
| [0327](0327-i-props-dei-complessi-a-posteriori.md) | I props dei complessi a posteriori: il voxel del tassello mai, al posto un modello della libreria per posto e altezza o niente (aggiorna 0302) | accettato |
| [0328](0328-l-acqua-che-scorre.md) | L'acqua che scorre: l'acqua del mondo come automa `flow` legato dai piani, le sorgenti del disegno, le cascate chiuse, il sonno, il passo stabile, le correnti (estende 0254, 0094) | accettato |
| [0329](0329-l-acqua-a-schermo-sulla-gpu.md) | L'acqua a schermo sulla GPU: il campo d'onde a otto celle per lato di casella in due texture, mosso dalle correnti, dagli scafi e da chi nuota, letto dal materiale dell'acqua (estende 0328) | accettato |
| [0330](0330-le-versioni-per-fase.md) | Le versioni per fase: closed beta 1.0.0, open beta 2.0.0, rilascio 3.0.0; l'era sale con la pubblicazione, il contratto dentro l'era (completa 0136) | accettato |
| [0331](0331-la-pipeline-sopravvive-alla-rete-che-cade.md) | La pipeline sopravvive alla rete che cade: riconoscimento errori di rete/SSL/HTML/5xx, ripresa con la conversazione, sonda leggera e intervalli fino a 30 min senza limite (estende 0072, 0079, 0285) | accettato |
| [0332](0332-lo-spazio-nel-concilio.md) | Lo spazio nel Concilio e le primitive fisiche fuori dai temi: ambientazione Spazio nel vuoto con pianeti e respiro, nomi dei pianeti, `natureSummary`, schemi e prompt del Fisico e del Cartografo | accettato |
| [0333](0333-affondare-e-relitti.md) | Affondare e relitti: lo scafo che i colpi consumano (`hull`, `world.vehicle_damage`, `destroy`), robustezza e affondare dati del Fisico, il relitto con la stiva, il danno fra viandanti solo con `pvp` (estende 0227, 0232) | accettato |
| [0334](0334-gli-edifici-ne-casetta-ne-grande.md) | Gli edifici né casetta né Grande (5 × 5, 6 × 6): il validatore li rifiuta negli ambienti nuovi, il censimento misura le strutture sul lotto (completa 0219, 0289) | accettato |
| [0335](0335-il-complesso-a-passi-e-le-posizioni-nel-battito.md) | Il complesso a passi nel processo del mondo (`Steps`, un turno per passo, il tempo fermo non è suo) e le posizioni dei viandanti nel battito, ridate al mondo che riparte (completa 0110, 0297) | accettato |
| [0336](0336-l-endpoint-compatibile-dei-modelli-aperti.md) | L'endpoint compatibile dei modelli aperti: un vLLM o un Ollama di chi ospita, solo da `QUINE_MODELLI_URL` dell'ambiente, al posto di OpenRouter per i compiti che il banco dice retti, al prezzo dell'ambiente (estende 0193, 0197, 0203) | accettato |
| [0337](0337-i-mobili-oltre-le-255-lettere.md) | I mobili di un edificio dalle 255 lettere prese: il colore più vicino della griglia (`nearestLetter`) dove non ci sono azioni sulle lettere, e l'arredo a passi, uno per cammino (`furnishWithRulesSteps`) (completa 0326, 0335) | accettato |
| [0338](0338-il-mondo-fermo-restituisce-il-tempo.md) | Il mondo fermo restituisce il tempo (il cammino dei secondi non simulati e l'ora, `stalled`), la vestizione di un seme a passi, e il server dice i fermi e perché il Concilio tace (completa 0107, 0110, 0335) | accettato |
| [0339](0339-il-narratore-scrive-mestieri-e-imprese.md) | Il Narratore scrive mestieri e imprese: `job.program` col direttore dei mestieri e gli altri nomi, `venture.plan` dalle trame, dal Referente e dall'effetto `venture`, sulla manopola delle vite (completa 0140, 0147) | accettato |
| [0340](0340-le-forme-in-un-processo-accanto-al-mondo.md) | Le forme in un processo accanto al mondo, che scrive solo nella cartella delle forme dell'universo e il mondo la legge; i passi di prima di una correzione non si rigiocano (`heard`, `ack`); il credito dei fermi si somma; le vie di `world.path` a passi entro le prove del tick (completa 0108, 0110, 0335, 0338, 0140) | accettato |
| [0341](0341-i-bivi-degli-individui.md) | I bivi degli individui: il seme pesato dai tratti, `npc.decide` dell'Attore o del Narratore vicino a un viandante, `npc.choose` di Jev; tratti e opinioni nei dati dell'individuo e nella scheda (completa 0140, 0157, 0339) | accettato |
| [0342](0342-l-ia-scrive-la-libreria-il-kernel-compone-il-mondo.md) | L'IA scrive la libreria, il kernel compone il mondo: Genesi e arricchimento scrivono contenuti coi loro tag, pesi, riserve e promesse; ogni luogo lo compone il kernel col seme, uguale online e offline; dove la coerenza manca il dettaglio non si genera (la direzione e lo studio della catena; estende 0222, 0245, 0247, 0302) | accettato come direzione |
| [0343](0343-le-vite-lunghe.md) | Le vite lunghe: la cronaca per righe, il calendario del kernel (un evento al giorno al più), vicini e colleghi derivati, `npc.reflect` e `npc.life` sulla manopola delle vite (completa 0192, 0341) | accettato |
| [0344](0344-il-kernel-compone-il-luogo-dove-il-cartografo-non-pianifica.md) | Il kernel compone il luogo dove il Cartografo non pianifica: `composePlace` puro dalla libreria col seme del luogo, i pesi di ripiego, il nome della regione o dell'ambiente, nessuna persona; offline nessuna bozza, finisce «Terra senza nome» (primo passo di 0342) | accettato |
| [0345](0345-le-distribuzioni-dei-pesi-le-terre-comuni-e-le-contrade.md) | Le distribuzioni dei pesi: ruolo e bioma su assi chiusi, il peso della voce, `world.distributions` e `region.distribution`, il sorteggio a due livelli, le terre comuni a contrade dal seme; `genesis.distributions` | accettato |
| [0346](0346-la-riserva-dei-nomi.md) | La riserva dei nomi: `world/names.json` scritta alla Genesi (`genesis.names`), il kernel assegna i nomi di luogo, complesso, insegna, acqua e isola, il livello sotto e il nome che arriva dopo; finiscono i nomi coniati | accettato |
| [0347](0347-i-ruoli-delle-strutture-e-gli-interni-per-ruolo.md) | I ruoli delle strutture e gli interni per ruolo: `role`, `unique` e `dressed` sulla voce, `world/interiors.json` scritto alla Genesi (`genesis.interiors`), l'ordine del tipo, del ruolo, del kernel, la scelta fissata alla prima vestizione, la struttura intera nel sorteggio | accettato |
| [0348](0348-la-riserva-degli-individui-il-repertorio-le-parole-gia-dette.md) | La riserva degli individui: nuclei col repertorio in `world/people.json → reserve` scritti alla Genesi (`genesis.people`), il compositore li posa una volta e solo se sono di questo mondo; senza il Concilio nessuna individuazione e «Parla» dal repertorio; le parole già dette coi ricordi; escono i saluti del kernel | accettato |
| [0349](0349-cio-che-si-spegne-senza-il-concilio.md) | Ciò che si spegne senza il Concilio: un predicato solo (`Council.absent`, `councilAbsent`), nessuna risposta dei modelli locali in un mondo che gioca nemmeno per la parte razionata (`CouncilAbsent`), il menu senza «Altro…», fabbricazioni libere e combinazioni nuove, «Esamina» e «Leggi» da ciò che è scritto (`world/looks.json`), la riga dell'HUD | accettato |
| [0350](0350-l-arricchimento-il-direttore-della-libreria.md) | L'arricchimento: il direttore della libreria conta le mancanze (pure), chiede al Concilio una cosa alla volta (promesse, poi il più vicino), entro «Contenuti nuovi all'ora» per la manopola dei luoghi; regioni, pesi, nomi, nuclei, interni e strutture per ruolo; i ritmi di prima passano a lui; carte della regione e della famiglia | accettato |
| [0351](0351-le-promesse-chi-nomina-dichiara-la-terra-libera-lo-scheletro-il-non-visto.md) | Le promesse: chi nomina dichiara (`names` nei testi che affermano fatti, il rinvio del nome non dichiarato, i luoghi notevoli, sei nuove all'ora), `world/promises.json`, la terra libera con la regione riservata, l'arricchimento le scrive per prime, lo scheletro con la porta sbarrata, i segni del visto e il non visto, le promesse della bibbia | accettato |
| [0352](0352-una-via-sola-anche-online.md) | Una via sola anche online: ogni luogo lo compone il kernel, `chunk.plan` esce dal censimento; raggio, quota al minuto, ritmo e budget non trattengono più i luoghi; il quartiere e le cose nuove li chiede l'arricchimento; la manopola dei luoghi è solo il suo ritmo; un luogo composto non è una carta; che cosa resta di ADR-0222, 0245 e 0247 | accettato |
| [0353](0353-il-ripiego-sul-bioma-e-a-contrade.md) | Il ripiego sul bioma e a contrade: senza terre comuni gli ambienti liberi alla pari sul loro bioma, nelle contrade; un ambiente che non dice il suo bioma sta su quello che il suo programma fa (`madeBiome`) | accettato |
| [0354](0354-il-giro-della-libreria-sugli-universi-di-prima.md) | Il giro della libreria sugli universi di prima: `--rigenera libreria`, la pulizia degli estranei sul disco, le voci delle strutture col ruolo e il nome comune, il repertorio degli individui di prima, un nucleo per ogni tipo che non è nessuno, poi il direttore senza tetto | accettato |
| [0355](0355-i-difetti-del-giro-della-libreria.md) | I difetti del giro della libreria: regioni e promesse solo su terra che si cammina, la gente della riserva nelle regioni senza nuclei e sulla stazione, niente ambienti del seme nei mondi nati, la Genesi che vede il mondo che nasce, il bioma fatto dal terreno, il nome promesso già detto | accettato |
| [0356](0356-un-tetto-per-conto-della-sessione-delle-5-ore.md) | Un tetto per conto della sessione delle 5 ore: `limiti.conto.claude: 1` conta insieme `claude`, `fable`, `sonnet` e `haiku` in `fitsOn` e nelle proposte della modalità manuale; priorità 0 lo scavalca come la finestra; orchestratore e generatore restano fuori (ADR-0285); mostrato in `stato` e sul web | accettato |
| [0357](0357-il-timone-va-dove-dicono-i-tasti.md) | Il timone va dove dicono i tasti: la direzione del mondo dei tasti è la rotta, la prua le gira incontro e lo scafo va avanti (indietro se è dietro) per terra, acqua e vuoto, da soli e in molti; chi tiene il timone ha sempre `HELM_POWER` di spinta | accettato |
| [0358](0358-un-pelo-solo-per-l-acqua-ferma.md) | Un pelo solo per l'acqua ferma del rilievo vero: ogni massa d'acqua del rilievo (unita entro un gradino) alla superficie più bassa delle sue caselle, la stessa in ogni luogo (`Relief.still`), appuntata dal campo, dalla rete e dal client sottile; le cascate solo dove il rilievo ha un dirupo | accettato |
| [0359](0359-nessun-mobile-davanti-a-una-porta.md) | Nessun mobile in una porta né sulla casella davanti, da entrambi i lati: il piano dell'interno tiene ogni porta di ogni piano (`keepDoors`), non solo quella d'ingresso | accettato |
| [0360](0360-nomi-delle-cose-nel-lessico-del-mondo.md) | I nomi delle cose nel lessico del mondo nei mondi non terrestri: `world/lexicon.json`, `worldOrigin`, validatore `earthNameIssues` e decisione chiusa `items.earthNames`, modelli locali coerenti, `--rigenera oggetti` (`library.renameItems`) | accettato |
| [0361](0361-il-globo-non-chiede-il-rilievo-mentre-si-disegna.md) | Il globo di un pianeta non chiede il rilievo mentre si disegna: i livelli tengono il rilievo delle celle, campionato una casella alla volta nelle pause (`PlanetLod.rises`, `Relief.sample`), e il rilievo attorno all'approdo si fa prima del salto (`warmLanding`) | accettato |
| [0362](0362-le-stanze-dei-complessi-arredate-tutte.md) | Le stanze dei complessi arredate tutte: i corridoi dei piani senza stanze hanno una funzione (`furnishingRooms`), il numero cresce con la stanza (`USE_ROUND`), i piani del registro, il ripiego per funzione dopo lo Scenografo, dodici edifici | accettato |
| [0363](0363-i-vicoli-dei-complessi-lasciano-passare.md) | I vicoli dei complessi lasciano passare: un modello in un vano di strada o di vicolo lascia una casella (`PROP_WAY`), il collaudo a piedi coi vani aperti e col corpo di un abitante (`openOut`), i colori del sottosuolo contati prima dei passi, una cucitura indecisa è terra | accettato |
| [0364](0364-i-mezzi-della-sua-ambientazione.md) | I mezzi della sua ambientazione, parcheggiati dove la gente vive: ogni tema dice i suoi (`SETTING_RIDES`), la Genesi e l'arricchimento li chiedono (genere `rides`), il compositore ne mette uno in ogni abitato e due o tre nei centri e sulle strade larghe (`ridesWanted`, `PLACE_RIDES`), lungo la strada senza tagliare la via (`parkingGround`), coi parcheggiati sotto `MAX_PARKED` | accettato |
| [0365](0365-i-piani-di-un-universo.md) | I piani di un universo: le quote dei piani nelle premesse (`storeyShares`), il kernel abbassa gli edifici più alti contando le case basse della massa, i piani di una tipologia e delle strutture dello Scultore; la locanda di `aurora` torna al borgo | accettato |
| [0366](0366-il-fantasma-di-cio-che-non-e-ancora-fatto.md) | Il fantasma di ciò che non è ancora fatto: un edificio (`structure`, `building`) che aspetta il suo modello è un blocco ciano semitrasparente delle sue misure, un programma del kernel (`ghost-<x>-<y>-<z>`), mai il generico del seme; blocca, non si apre, il modello vero lo sostituisce | accettato |
| [0367](0367-lo-stile-del-mondo-su-ogni-edificio.md) | Lo stile del mondo su ogni edificio: la richiesta di un edificio dice i materiali e le finestre dell'età e se può portare un accento raro (un concetto su quattro, `accentAllowed`), l'Artista giudica lo stile (`inStyle`, al più 5 fuori stile), la guida della Genesi ha «Accenti rari» ed «Edifici» | accettato |
| [0368](0368-la-cantina-sotto-tutta-la-casa.md) | La cantina sotto tutta la casa, arredata: il kernel scava la cantina di un edificio sotto il pavimento coperto del pian terreno dentro i muri (`widenCellar`), fa crescere quella di un complesso sotto tutto il suo edificio (`spreadCellars`) e la arreda col suo edificio; più pezzi in una cantina grande (`CELLAR_ROUND`), la regola della cantina del kernel dove lo Scenografo non ne ha (`cellarSeedRule`, il magazzino nel vuoto) | accettato |
| [0369](0369-la-casa-comune-di-un-lotto-piccolo-si-entra.md) | La casa comune di un lotto piccolo si entra: il pavimento dove si entra nei controlli dello Scultore (`enteredFloor`), la classe `building` arredata dal suo ruolo (la casa comune `dwelling`), i mobili non sono gradini, le cose senza casa non si posano; le capsule di `astra` | accettato |
| [0370](0370-il-foglio-idrografico.md) | Il foglio idrografico: l'acqua del mondo decisa a bacini prima dei luoghi (`hydro.ts`, `hydrosample.ts`): 48 × 48 luoghi inondati dal mare, i livelli sempre quelli di un'inondazione (ciò che deve stare più in basso si scava), laghi a un'acqua sola, laghi di pianura e salati, fronti uguali dai due lati, i fogli dopo il primo coi fronti dei vicini, `world/hydro/` letto senza fidarsi, premesse per ambientazione; nessun universo cambia ancora | accettato |
| [0371](0371-il-fantasma-dura-meno.md) | Il fantasma dura meno, e una cosa non entra nella casa accanto: la copia gratuita di un'altra taglia e delle carte anche mentre lo Scultore scolpisce e offline; l'impronta visibile delle strutture (`overhangCells`), dalla classe e dal piano, evitata dalle cose fuori dai lotti | accettato |
| [0372](0372-la-casa-generica-della-sua-ambientazione.md) | La casa generica della sua ambientazione: ciò che non aspetta niente (un lotto senza struttura in un mondo senza casa comune sua, un modulo senza modello) veste `structure-<ambientazione>` o `building-<ambientazione>`, dodici case del seme che si entrano (`tools/generici/`), scelte da `Forms.resolve` col tema o col `setting`; il medievale e aurora tengono il seme | accettato |
| [0373](0373-la-genesi-dell-idrografia-e-i-nomi.md) | La Genesi dell'idrografia e i nomi: premesse fisse in `universe.json → hydro` (`keepHydro`, `HYDRO_DRY` tarato), generi `river`/`lake` nella riserva e arricchimento `names:waters`, primo foglio `0_0_0.json` e `atlas.waters`, nodi `river`/`lake` (`bagna`, `GRAPH_BUILD = 7`), parole del Narratore («il fiume», «la sorgente») | accettato |
| [0374](0374-la-soglia-abitabile-nel-kernel.md) | La soglia abitabile nel kernel: scala del mondo (1 casella ≈ 1 m), `HABITABLE = { floor: 9, side: 3 }`, `habitableFloor` sulla camminata di `walkIn`, `habitableErrors` applicata subito alle Grandi anche non abitazioni, colonne pavimento/largo/miniature in `edifici-piccoli.ts` | accettato |
| [0375](0375-il-generatore-lancia-le-riparazioni.md) | Il generatore lancia le riparazioni: `argomenti` a elenco, `REGEN_MODES` con `terreno`, `libreria` e `oggetti`, `--giro` nella chiave e nel progresso, `script` di riparazione a elenco (`edifici-piccoli`), `righeStile` idempotente, tag `prima-della-riparazione-<data>` e cancello di ADR-0143 | accettato |
| [0376](0376-il-corso-nel-luogo.md) | Il corso nel luogo: `nature.hydro` dalla Genesi, il corso di ogni luogo puro fra i suoi fronti (`course.ts`: la linea coi meandri, il salto sulle caselle del dirupo, i laghi con la riva nelle loro celle), i fogli a mondo acceso (`hydroworld.ts`), la bozza col corso posato come le isole e `world.hydro_at`, il pelo nei livelli nelle due nature (`Relief.still`, `HydroHills`, argine e valle), le caselle ferme per i programmi, il segno `hydro` nei piani | accettato |
| [0377](0377-la-media-dal-metro.md) | La Media dal metro: il monolocale di 4 × 4 × 4 caselle a 16 (`fromMetre`), i lotti fino a 6 dei piani dal metro (`metric`) e la casa comune Media con un id suo, i controlli a ogni taglia sotto la Grande (`mediumErrors`, un piano e il tetto), niente edifici più stretti di 4 negli ambienti nuovi (`narrowLot`), contratto 0.14 e migrazione che tiene le Medie di prima a 20 | accettato |
| [0378](0378-la-soglia-abitabile-nel-validatore-e-senza-scultore.md) | La soglia abitabile nel validatore e nelle vie senza Scultore: `Validator.validateFile`/`addModel`/editor e carte (`handmadeProgramErrors`, `admitCard`) rifiutano ogni nuova `structure` sotto `HABITABLE`; `ModelInfo.floor` scritto solo dal kernel; `structuresHeld`, `model.reuse` e `ModelDirector.free` saltano le voci sotto soglia (i luoghi salvati le tengono); `building` senza porta né arredo (`furnishedClass` solo `structure`), kernel 0.14.1 | accettato |
| [0379](0379-la-regola-10-coi-fiumi.md) | La regola 10 coi fiumi: nei piani col segno `hydro` una cascata oltre il salto non si risale a nuoto e si scende solo nell'acqua profonda (`fallStops`, il letto a `DEEP_WATER`, dove chi porta troppo non entra); ciò che solo una cascata univa resta dietro di lei, tenuto, senza rampe né sentieri né scale; il guado dove un sentiero incontra un ruscello e la passerella dove un'acqua divide un luogo abitato, terreni del kernel (`crossings.ts`) | accettato |
| [0380](0380-gli-edifici-troppo-piccoli-dei-complessi.md) | Gli edifici troppo piccoli dei complessi: a terra 2 × 2 vani coperti per chi ci vive (`SMALL_BUILDINGS`), `smallBuildings` in `runMassing` (fusi col vicino e muro aperto dopo l'onda, `openWalls`; annessi di un vano ripostigli entro `annexCap`; il resto terrazza), la prova delle masse li rifiuta, villetta e stazione del seme, `COMPLEX_VERSION` 11 | accettato |
| [0381](0381-l-idrografia-oltre-il-visto.md) | L'idrografia oltre il visto: un universo nato prima (la Genesi nel registro, il visto elencato) riceve i fiumi senza scriverlo nella natura (`lateHydro`, `hydroWorld`); il primo foglio coi luoghi visti come muri scritti con lui (`HydroSheet.seen`), le acque vecchie che ne escono come ingressi (`Inflow.from`, `at`) fino al mare; i luoghi visti com'erano, anche nel rilievo vero (`TrueRelief.seen`); il segno allo specchio (`ChunkView.hydro`), kernel 0.14.3 | accettato |
| [0382](0382-le-case-del-seme-alla-soglia-abitabile.md) | Le case del seme alla soglia abitabile: la Casetta è il monolocale della Media dal metro (64 voxel a 16, `vpt` nella voce), la Casa a graticcio e la Fattoria si entrano con più di 9 caselle² larghe 3 a ogni seme; arrivano con `upgradeFromSeed`, il kernel non cambia | accettato |
| [0383](0383-la-corrente-e-le-barche-dei-fiumi.md) | La corrente e le barche dei fiumi: senza automa la corrente è un dato del corso (`PlaceCourse.current`, `riverCurrent`: a valle, dalla larghezza e dalla pendenza, entro `CURRENT`), che porta chi nuota e gli scafi; con un `flow` le sorgenti al pelo dell'idrografia, le cascate chiuse anche nelle colline, le rapide aperte; gli scafi bassi solo dove il letto è a `DEEP_WATER` (`shallowRiverAt`); le correnti dei fiumi nel campo d'onde, kernel 0.14.5 | accettato |
| [0384](0384-gli-ambienti-delle-fasce.md) | Gli ambienti delle fasce: in un mondo coi pianeti un ambiente dice la fascia dei suoi luoghi (`band`: 0 l'orbita, 1… un pianeta; assente, ogni fascia), e il kernel lo offre solo lì: ai luoghi, alle regioni, alle terre comuni (che sono dell'orbita: pesi, nomi, nuclei); la Genesi la chiede; il dato di `astra` corretto, kernel 0.14.6 | accettato |
| [0385](0385-la-rigenerazione-dell-idrografia.md) | La rigenerazione dell'idrografia: `--rigenera idrografia` rifà col kernel di oggi i fogli su cui nessun luogo col segno è posato e che nessun foglio tenuto alimenta, fa quelli che mancano sotto la terra pianificata (il visto di nuovo muro), un commit senza modelli (`Kernel.regenerateHydro`); gli universi nuovi di ogni natura misurati: nessun pezzo di fiume senza sbocco, kernel 0.14.6 | accettato |
| [0386](0386-la-planimetria-nel-kernel-a-programmi.md) | La planimetria nel kernel, a programmi: il foglio che gli strati della catena delle scale condividono (`sheet.ts`), il piano diviso in unità e l'unità in stanze da programmi del modulo (`units`, `plans`, `typologies[].plan`, in `plans/`), il pool detto per nome, i minimi e l'ingresso solo garantiti dal kernel, il ripiego a scalini fino alla regola di T680, la massa riparata (`mendWays`), `checkPlan` e `provePlan`; i tipi del seme; niente si tesse ancora, kernel 0.14.7 | accettato |
| [0387](0387-un-tetto-alla-ripetizione-nel-compositore.md) | Un tetto alla ripetizione nel compositore: ogni uso di una struttura entro 3 luoghi ne dimezza il peso, senza divieti (gli usi dai piani scritti attorno); la casa comune per i ruoli che non hanno voci per il lotto; le cose larghe «dentro» solo in una struttura che le regge; i ruoli con una voce sola arricchiti per primi, le voci dal generatore, kernel 0.14.9 | accettato |
| [0388](0388-i-varchi-dei-complessi-larghi-quanto-una-persona.md) | I varchi dei complessi larghi quanto una persona: porte, fondi dei corridoi, porta della tromba e cancelli dei tasselli del seme a 14 voxel (una persona del mondo passa); il vano sopra le rampe di una bocca del sottosuolo è della scala, non un vano aperto del collaudo; gli universi prendono i tasselli dal seme col kernel, kernel 0.14.10 | accettato |
| [0389](0389-i-mobili-che-mancano-alla-libreria.md) | I mobili che mancano alla libreria: le cose di ogni funzione (`FURNITURE_KINDS`), il genere `furniture` del direttore che forgia il mobile e scolpisce il suo modello (`--rigenera libreria --generi furniture --giro mobili`), le regole del kernel col tavolo e la sedia e quelle dello Scenografo completate con ciò che una funzione deve avere (`completeUseRules`), kernel 0.14.11 | accettato |
| [0390](0390-le-reti-del-mondo-sui-confini.md) | Le reti del mondo sui confini: il tipo di rete come modulo `net.<nome>` letto entro `NET_LIMITS`, le sezioni doppie, il grafo puro (`worldnet.ts`: un nodo per contrada, tratte intere o assenti, linee, i tracciati `wards`, `line`, `grid` e a programma sul foglio del distretto), il profilo fra punti fermi e le opere, i rifiuti, le curve di raggio almeno 6 che tagliano l'angolo del luogo, la sede su un luogo (`placeSeat`), l'appoggio `border`/`field` col contratto dei fronti dell'idrografia, `proveNet`; nessun universo cambia, kernel 0.14.12 | accettato |
| [0391](0391-il-set-veste-la-planimetria.md) | Il set veste la planimetria: le stanze a pareti e i nuclei con le porte della planimetria composti dal kernel dai tasselli del set (`planfabric.ts`), le maschere dalla planimetria, niente celle di corridoio, il collaudo su ogni piano, le porte ai capi, le scale esterne che portano a una porta, `ComplexInfo.plan`, `COMPLEX_VERSION` 13, i tipi di unità e i programmi ai client e agli universi di prima, il rientro sicuro (`safereturn.ts`); dalla prova nel browser i bassi del pian terreno, un quarto di ogni vano libero dai mobili (`BAY_KEEP`), le cantine dell'edificio giusto, più tempo all'arredo di un complesso (`COMPLEX_WATCH`) | accettato |
| [0392](0392-le-aperture-dal-pool-della-libreria.md) | Le aperture dal pool della libreria: la classe `opening` coi tag su assi chiusi (`ModelInfo.opening`: tipo, luce, come si apre, di che cosa è fatta, ambientazione), le sei del seme per ambientazione (`tools/bricks/aperture.ts`), il sorteggio per edificio e tipologia a hash pesato, l'anta provata chiusa e aperta nel vano misurato sui voxel e disegnata aperta (`openings.ts`), la muratura delle porte e le finestre per funzione sul foglio delle facciate, il genere `openings` del direttore della libreria, `COMPLEX_VERSION` 14, kernel 0.14.14 | accettato |
| [0393](0393-le-porte-vere.md) | Le porte vere: l'anta fuori dalla griglia della forma nei suoi due stati (`FormResult.doors`, `doors.ts`), lo stato sull'istanza come scarti dalla regola (`FormComp.doors`: chiuse casa e stanze, aperti di giorno portoni e botteghe, una porta dell'ora girata per la sua metà del giorno), la collisione delle ante e la via delle persone a porte aperte (`freeAsWay`), le persone che aprono e richiudono dietro di sé anche nelle case dello Scultore (`DoorKeeper`), `E` e il menu, il portinaio all'alba e al tramonto, l'arco dell'anta libero dai mobili, l'azione `_door` col suo ritmo (`LIMITS.doorRate`, V-059), `COMPLEX_VERSION` 15, kernel 0.14.15 | accettato |
| [0394](0394-l-arredo-per-unita-le-zone-e-le-famiglie.md) | L'arredo per unità, le zone e le famiglie nelle abitazioni: le funzioni della planimetria nel record (androne, box, camerini, distributori; mai a una regola di «ogni stanza»), le regole per unità e per zona, le zone dei tipi di unità (`planZones`), la guardia dalle porte della planimetria, la cantina stanza della sua unità, il ripiego delle celle tolto, i mobili del bagno, del salone e dei camerini, il genere «una funzione usata senza mobili», le famiglie in una casa della planimetria, il mezzo nel box, `COMPLEX_VERSION` 16, kernel 0.14.16 | accettato |
| [0395](0395-l-architetto-scrive-la-planimetria-l-attico-e-i-balconi.md) | L'Architetto scrive la planimetria di una tipologia (`typology.plan`: i programmi dei piani, un tipo di unità suo col piano che lo tiene, provati con `provePlan`), l'attico come premessa delle masse (`premises.attic`, `setBackAttics`), i balconi praticabili (`balconies.ts`) | accettato |
| [0396](0396-la-sede-nei-luoghi-il-distretto-e-i-fronti.md) | La sede delle reti nei luoghi nuovi: la firma `nets` nel piano (i testi dei lati e dei nodi: un luogo si posa dalla sua firma, chi compone accanto ne prende il lato), le caselle della sede scritte prima del programma dell'ambiente, la quota appuntata dal profilo (`pins`), i ponti bassi, i luoghi di prima delle reti (`world/nets.json`), il suolo letto nelle pause; il distretto (`district.ts`: la densità `grid` di un ambiente o di un quartiere, il ruolo di ogni luogo, i blocchi fra le linee della griglia rada, mai a cavallo di una sede), il bordo dei complessi che diventa marciapiede, i fronti dei lotti, la fascia fra le bozze di prova; kernel 0.14.18 | accettato |
| [0397](0397-i-fiumi-e-le-reti-la-riva-i-suoi-posti-la-presa-dei-canali.md) | I fiumi e le reti: la riva come sede di una rete del campo (`route: bank`, `along`, `bankPart`, la firma `banks` nel piano), i posti della riva (il mulino, il lavatoio, il pontile: `bankSpots`), la presa dei canali al pelo della prima acqua che incontrano (`isWaterNet`, `dry`), i ponti sui fronti misurati; kernel 0.14.19 | accettato |
| [0398](0398-la-genesi-delle-reti-i-tipi-a-mondo-acceso-e-le-primitive-lua.md) | La Genesi delle reti, i tipi a mondo acceso e le primitive delle reti per Lua: le premesse per ambientazione (`world.nets`, `netPremises`), `genesis.nets`, il genere `nets` della libreria (`library.net`), l'incarico del Referente (`net.design`), `--rigenera reti`, `world.border`/`net_at`/`net_near`/`net_route`/`net_spots`/`net_ask`/`net_ride`; kernel 0.14.20 | accettato |
| [0399](0399-i-posti-la-segnaletica-e-la-sosta-sui-marciapiedi.md) | I posti delle sedi: l'arredo sul bordo del marciapiede di due caselle verso la carreggiata (mai quello verso il muro), le tre garanzie del kernel (mai in carreggiata né davanti a una porta, un corpo e mezzo libero, l'origine `#k`), i cartelli coi nomi delle vie e delle linee dalla riserva (`road`, `line`) letti senza chiamate, la sosta coi mezzi, il campo `spot` del manifest, `ChunkPlan.spots`, i passi carrai dei box dei complessi; kernel 0.14.21 | accettato |
| [0400](0400-le-opere-delle-reti-viadotti-gallerie-ponti-alti-fianchi.md) | Le opere delle reti: il viadotto (l'impalcato che si cammina e sotto cui si passa, le pile), la galleria con lo scavo coperto (i portali, il terreno sopra intatto), il ponte alto sopra un'acqua che una barca naviga (`high`), i fianchi come muri di sostegno, dove sta un corpo (`workFloor`), `ChunkView.works`, la quarta via della scala (`over`); kernel 0.14.22 | accettato |
| [0401](0401-i-canali-la-darsena-i-ponti-alti-nei-nodi-le-banchine.md) | I canali: fin dove arriva un canale dalla presa (`canalReach`, troncato nell'angolo prima del terreno che sale oltre lo scavo), la darsena ai capi (`BASIN_HALF`), il ponte alto della via che lo incrocia in un nodo (`Pin.high`), le banchine un livello sopra l'acqua (`QUAY_RISE`), le bitte (`bollard`); kernel 0.14.23 | accettato |
| [0402](0402-gli-impianti-centro-commerciale-e-ippodromo.md) | Gli impianti: la voce `precinct` (impronta in luoghi, programma sul foglio dei suoi luoghi, parti, sede interna, premesse, servizio), la sede per il mezzo dei luoghi come i corsi del campo delle reti, i lotti coi ruoli, il legame come una promessa (la regione che lo dice o la terra libera, `world/precincts.json`), tutti i luoghi insieme col segno `ChunkPlan.precinct`, i cavalli all'ora del mondo; il centro commerciale di neapolis e l'ippodromo di aurora nel seme; kernel 0.14.24 | accettato |
| [0403](0403-le-reti-sulla-terra-gia-vista-la-scala-i-cantieri-il-rientro-sicuro.md) | Le reti sulla terra già vista: il rilievo del suolo libero dei luoghi di prima (`world/nets.json → land`, mai ciò che un viandante ha cambiato), la scala nel grafo (posare, stringere, girare, capolinea; mai demolire), la sede posata sul suolo com'è (`laid`), la revisione del piano (`ChunkPlan.works`) e il cantiere a fasi (transenne coi varchi, fondo, sede, arredo; una tratta in un commit), la fase che aspetta chi sta sulla fascia, il rientro sicuro sulla rete del luogo rivisto | accettato |
| [0404](0404-il-sottosuolo-lungo-i-confini-fogne-metropolitana-stazioni-allacci.md) | Il sottosuolo lungo i confini: le gallerie come scavi coperti del kernel dalla firma del piano (`gallery`, `netunder.ts`), la profondità misurata da ciò che sta sopra, le stazioni sotto i nodi con la bocca e il passaggio dalla fogna, i tombini come posti, l'allaccio dei complessi con le cuciture alimentate dalla linea | accettato |
| [0405](0405-le-reti-aeree-campate-sostegni-sul-ciglio-e-la-prova-della-primitiva.md) | Le reti aeree: le campate, i sostegni sul ciglio, e la prova della primitiva coi tubi pneumatici | accettato |
| [0406](0406-gli-ipogei-miniere-e-dungeon-a-blocchi-su-piu-piani.md) | Gli ipogei: miniere e dungeon come sottosuolo a blocchi su più piani (scavi coperti del kernel a strati), la bocca su un lotto o nel fianco di un colle, scale e pozzi, lo scheletro del kernel e il programma del piano, le sale come tipi di unità coi loro posti, il legame e la firma | accettato |
| [0407](0407-opus-5-6-nella-pipeline-e-accanto-a-opus-5-5-nel-gioco.md) | Opus 5.6 nella pipeline (`claude`) e accanto a Opus 5.5 nel gioco, che resta il predefinito | accettato |
| [0408](0408-la-configurazione-viva-e-il-riavvio-della-pipeline.md) | La configurazione viva della pipeline (`config.json` riletto a ogni giro), lo sforzo dell'orchestratore e `riavvia --dopo [Txx]` | accettato |
| [0409](0409-fine-della-prova-del-grafo-del-codice.md) | Fine della prova del grafo del codice: 44 con e 46 senza, graphify tolto dalla pipeline e dai documenti vivi, studio archiviato (supera 0325) | accettato |
| [0410](0410-il-binario-a-curve-ampie-e-il-mezzo-su-rotaia.md) | Il binario a curve ampie e il mezzo su rotaia: il percorso a una dimensione, le curve dei nodi a tre e quattro bracci, gli scambi, il mezzo `rail` da soli e in molti | accettato |
| [0411](0411-il-treno-di-piu-carrozze-e-il-servizio-a-orario.md) | Il treno di più carrozze e il servizio a orario: la coda lungo il binario (`carrier.trail`), la corsa come funzione dell'ora del mondo, i mezzi fermi o propri che si guidano e le corse che non si rubano | accettato |
| [0412](0412-le-stazioni-e-le-banchine-sui-binari.md) | Le stazioni e le banchine sui binari: la banchina alla quota del pianale, l'edificio dietro di lei e mai altrove, la pensilina, il tabellone delle corse, la stazione promessa che aspetta la sua fermata | accettato |
| [0413](0413-le-vie-del-campo-i-tracciati-fuori-griglia.md) | Le vie del campo: fuori città le strade maestre e le ferrovie lasciano i confini su rettilinei in otto direzioni e archi ampi, a pezzi che ogni luogo firma e incide; i binari liberi; chi sta su un pianale non è fermato dal pianale | accettato |
| [0414](0414-il-confine-di-ogni-task-nella-pipeline.md) | Il confine di ogni task nella pipeline (`kernel`, `seme`, `test/docs/lab`, `altro` dal diff del branch, riga `CONFINE:` nell'esito, `consumi.jsonl`, `dossier`, barra in `web.mjs` e segnalazione non bloccante in `integra`) | accettato |
| [0415](0415-prima-nel-seme-e-nell-universo-poi-nel-kernel.md) | Prima nel seme e nell'universo, poi nel kernel: nel kernel solo autorità, invarianti, budget, derivazione e primitive generali; nel seme i dati prima di Lua; un campo dichiarato e non un nome; la riga `Confine:` di ogni task; il Contratto in quattro facce | accettato; aperto ciò che dipende da D/T768 |
| [0416](0416-chi-viaggia-in-piedi-resta-al-suo-posto-sul-pianale.md) | Chi viaggia in piedi resta al suo posto sul pianale: il server dice al viandante dove lo ha sul pianale e lì si confronta; chi sta su un pianale è di quello, qualunque altro gli venga addosso; una carrozza di una corsa prende il ramo del deviatoio | accettato |
| [0417](0417-il-contratto-vivente.md) | Il Contratto vivente: un registro solo (`contract.ts`, `CENSUS` con `shape` e `writes`), il validatore, il riferimento dell'Ingegnere e il documento generati, un compito scrive solo nei suoi percorsi (8f più stretta, alla scrittura), il test delle dieci regole col collaudo e il cricchetto sulle parole, «Manifest» e «API Lua» fuori dal nucleo (tetto a 54 KB), le otto risposte ai punti aperti di ADR-0415 | accettato |
| [0418](0418-ripresa-al-reset-del-limite-in-sottofondo.md) | Ripresa al reset di un task su Claude fermo sul limite mentre aspetta un comando in sottofondo: lettura della coda `.jsonl` (`model: "<synthetic>"`), reset dal `timestamp`, segnalazione in diario/`stato`, rilancio `--resume` senza coda e liberazione dei turni | accettato |
| [0419](0419-le-mancanze-di-primitive-nel-registro-del-concilio.md) | Le mancanze di primitive nel registro del Concilio: quinto esito `gap` e campo `needs: { kind, name }` in `world/shortfalls.json`, scritti dal validatore, dall'Ingegnere (`missing`, al più 3), dal Narratore su `action.judge` e dai tetti del kernel; `npm run mancanze` raggruppa per nome su tutti gli universi | accettato |
| [0420](0420-la-libreria-di-un-mondo-coi-binari-ha-cio-che-vi-corre.md) | La libreria di un mondo coi binari ha ciò che vi corre: una linea servita senza un mezzo suo è una mancanza, il tipo di rete dice che cosa vi corre (`net.service.ride`) e quale modulo è, la classe `railcar` e i suoi controlli, dalla banchina al pianale si scavalca | accettato |
| [0421](0421-gli-eventi-in-ascolto-e-la-tabella-piana.md) | Gli eventi in ascolto da Lua e la tabella piana: `events` nel manifest e `M.on_event`, gli eventi del kernel a elenco chiuso e quelli dei moduli come `lua:<nome>`, la consegna al tick dopo e in ordine come il viandante che li ha causati, `world.say` che gli arriva fuori da un'azione, i tetti in `LUA_LIMITS`, la copia al posto della vista misurata, il seme della chiamata nello stesso attraversamento | accettato |
| [0422](0422-i-registri-del-mondo-letti-da-lua.md) | I registri del mondo letti da Lua: `world.places`, `people`, `person`, `ventures` per elenchi di campi (`LUA_REGISTRY_FIELDS`) e mai da ciò che è caricato, una riga di cronaca controllata (`world.chronicle`), `world.draw` e `hash_str`, le manopole in lettura (`world.knob`), 8 letture a tick per modulo | accettato |
| [0423](0423-il-seme-che-non-segue-piu.md) | Il seme che non segue più: `seedDrift` dalle impronte di `seed.json`, «Riprendi dal seme» del master nella Direzione e nella console, il guasto `seed:<modulo>` di un modulo di base, nessun modulo di base con un `origin` | accettato |
| [0424](0424-il-livello-dell-ingegnere-in-lobby.md) | Il livello dell'Ingegnere in lobby: `ai.engineerTier` `standard`, `strong`, `max` per `forge.code`, `forge.fix` e `mechanic.design`, il modello a elenco per via, il tetto a richiesta (0,25 e 0,60 $) oltre il quale continua il modello del Concilio | accettato |
| [0425](0425-la-gente-del-mondo-nei-dati.md) | La gente del mondo nei dati (`world.society`): parole per lingua, legami, tratti, pool di nomi, costanti delle vite lunghe, fasi e ruoli delle imprese, bivi e routine nel modulo di base `world.society` (`societyErrors`, ripiego sul seme impacchettato); giornata vera in `forks`, `away`, `ventures`, cache di `readPeople`, nessun testo come dato in `life.ts`, `WORLD_WORDS` da 111 a 96 | accettato |
| [0426](0426-chiedere-al-concilio-da-lua.md) | Chiedere al Concilio da Lua: `council.ask` dà un biglietto e la risposta è l'evento `council:answer` al solo modulo che ha chiesto; tre generi a elenco chiuso (`lua.choose`, `lua.say`, `lua.write`); riferimenti che il kernel cerca nel mondo e testo libero trattato come di un viandante, che parte solo dove niente si conserva; chi paga deciso dal kernel alla domanda, la manopola `scripts` a 0 se non detta, i tetti per modulo, pagante e mondo, un salto solo | accettato |
| [0427](0427-l-ora-la-luce-e-l-atmosfera-per-regione-da-lua.md) | L'ora, la luce e l'atmosfera per regione da Lua: `world.day`, `world.daylight`, `world.ambient_set` (`tint`, `fog`, `sky`, `precip`, `ground`) per la regione di un punto e per un tempo, in `state.json → ambient`, il campo `ambient` ai client, mai nella corona, ogni cambio in almeno due secondi, il colore del suolo senza toccare una casella | accettato |
| [0428](0428-le-cose-che-restano-e-le-azioni-di-forma-da-lua.md) | Le cose che restano e le azioni di forma da Lua: `world.place` scrive nel piano del luogo (modulo, punto, chi l'ha messa, il viandante), `world.origin` è la chiave, `form_do` dietro l'`Host`, nessun corpo murato da una forma che cambia (anche dal menu), 256 entità vive per modulo | accettato |
| [0429](0429-il-calendario-e-le-regole-del-giorno-come-politica.md) | Il calendario delle vite e le regole delle imprese come politica del seme: gli eventi `life:day` e `ventures:day` coi candidati del giorno, `world.day_choose(offer, choice)`, i tetti in `LUA_LIMITS.calendar`, il modulo di base `world.calendar` (anche con `council.ask("choose", …)`), il ripiego sulla scelta del kernel e il motore invariato nel kernel | accettato |
| [0430](0430-i-pannelli-ricchi.md) | I pannelli ricchi: gli elementi `label`, `list`, `input`, `grid`, più pannelli per modulo e anche di una cosa, `ui.open` e `ui.close` per chi agisce o ha causato l'evento e per nessun altro, una porta sola (`usePanel`) che controlla pannello ed elemento, al client solo il pannello aperto (`update.panel`, `update.opened`), i ritmi, il testo come testo e mai nella cronaca, `panels` da `forge.code` | accettato |
| [0431](0431-abiti-e-via-del-seme-dei-bivi-in-lua.md) | Gli abiti e la via del seme dei bivi in Lua: `world.day_choose` allargata a `world.choose(offer, choice)` (`LUA_LIMITS.offers`), gli eventi `people:dress` e `people:fork`, `description` in `items.def`, i moduli di base `world.outfits` e `world.forks`, `forkKind` unico in `npc/jobs.ts`, via dei modelli con pavimento Lua e ripiego sul kernel | accettato |
| [0432](0432-il-servizio-degli-impianti-nel-seme.md) | Il servizio degli impianti nel seme (il pilota): `world.net_route`/`net_at`/`net_near` sulle sedi interne degli impianti, `world.net_ride` con `{speed, laps, lane}`, modulo di base `world.precinct-service` guidato da eventi senza `update(dt)`, rimozione di `serviceTick` e del componente `service` dal kernel | accettato |
| [0433](0433-i-tasti-la-mira-e-la-linea-di-vista.md) | I tasti, la mira e la linea di vista: le azioni `use` (F) e `alt` (B), `input.pressed` che non perde una pressione breve, `input.aim` come vettore dal corpo e solo mentre un modulo che la legge è in mano, aperto o al timone (il campo `aim`, scritto dal kernel), `world.los` e `world.cast` nei voxel, coi tetti in caselle, `F` senza bersaglio che arriva al server | accettato |
| [0434](0434-chi-cammina-da-se-non-ferma-nessuno.md) | Chi cammina da sé non ferma nessuno: il corpo di una persona o di un animale lo decide il kernel in un punto (`src/kernel/body.ts`), qualunque cosa dica il manifest, largo al più quanto il viandante; la via che passa dalle porte fuori dal mezzo delle caselle e scopre una meta chiusa; chi non ha un programma cammina lungo la via; le porte che si aprono a chi c'è davanti; un capo scelto si indossa anche a tasche piene | accettato |
| [0435](0435-cio-che-il-kernel-da-a-lua-e-una-tabella.md) | Ciò che il kernel dà a Lua è una tabella: copie vere per tutto ciò che una funzione restituisce, viste solo per i componenti e il tappeto (e `type` dice `"table"`), le liste vuote che restano liste, i numeri come `"[17]"`, l'ordine di `pairs` senza l'orologio, la lettura di un campo da 11 µs a uno, la scena dei casi del banco | accettato |
| [0436](0436-davanti-a-ogni-porta-si-passa.md) | Davanti a ogni porta si passa: fascia di rispetto sulle porte reali (`DoorZone` in `moving.ts`, niente ripiego solido in `placeInside`, `clearOutdoorDoor`, `spotFailure` `'door'`), gradino entro `STEP` davanti alla porta (`doorFronts` in `network.ts`), luoghi nuovi con porta a piedi o lotto vuoto (`ensureFootDoors`), luoghi già visti invariati salvo passerella (`doorFootbridges`) o casa disabitata (`lotOnFoot`/`tileOnFoot`), tappe intermedie oltre 60 caselle (`routeStep`) | accettato |
| [0437](0437-contesto-trappole-e-tetto-risposta-dell-ingegnere.md) | L'Ingegnere sa che cosa c'è nel mondo: elenco di oggetti e moduli posabili nel prompt variabile entro 4 800 caratteri (testa in cache invariata, zero testo del viandante), le tre trappole aperte in `engineerReference()`, il tetto `maxOutputTokens` per compito in `CENSUS` imposto sui varchi di tutte e cinque le vie (V-076) e tarato sui consumi veri, il riconoscimento di `TruncatedAnswer` con singolo ritentativo e mancanza `gap`, il riconto dei costi e la misura su Sonnet 5.5 | accettato |
| [0438](0438-due-task-claude-finestra-guardia-ripresa-browser.md) | Due task di Claude insieme senza svuotare la finestra: conto fino al reset (`limiti.avanzoFinestra.claude: 20`, ritmo del conto da `storiaSessione` e 75° percentile da `consumi.jsonl`), guardia finestra (`limiti.guardiaFinestra.claude: 15`, sospende l'ultimo lanciato non p0 oltre 20 min dal reset liberando i turni), ripresa sui tetti di `limiti` senza slot dinamico, `limiti.browser: 2` con `turno browser` a uno alla volta | accettato |
| [0439](0439-i-suoni-e-gli-effetti-da-lua.md) | I suoni e gli effetti da Lua: `world.sound`, `world.flash` | accettato |
| [0440](0440-un-mondo-nuovo-coi-modelli-veri.md) | Un mondo nuovo coi modelli veri: un complesso ha i ruoli delle sue unità e quindi la sua gente, un ambiente solo sul suo bioma non copre tutta la terra, le sale scavate non sono un lotto, nessuna rete dentro un impianto, le pause delle reti a tempo (T743) | accettato |
| [0441](0441-i-timbri-nei-dati-del-seme.md) | I timbri nei dati del seme (`world.stamps`): le dieci forme in tre generazioni (30 voci) senza `origin`, le generazioni di prima (`at20`, `at16`) dal seme impacchettato (K4), la regola degli ambienti, il validatore (`stampsErrors`), `new_stamps` dal Cartografo e la riga del Contratto | accettato |
| [0442](0442-dalla-porta-si-scende-in-cantina.md) | Dalla porta si scende in cantina: dopo il programma e prima dei controlli il kernel apre la via alla cantina (`houseCellar`: il piede della scala, un vano nel muro che divide, la scala posata dove si arriva), e controlli, validatore e mondo guardano la stessa casa | accettato |
| [0443](0443-i-cataloghi-nei-dati-del-seme.md) | I cataloghi nei dati del seme (`world.settings`): temi, mezzi, mobili e stanze, liste di parole per lingua al posto delle espressioni, i temi sempre dal seme impacchettato, il resto dell'universo | accettato |
| [0444](0444-un-quartiere-ha-la-gente-delle-sue-case.md) | Un quartiere ha la gente delle sue case: più famiglie dove ci sono più case, qualcuno vicino alla partenza, chi manca arriva solo dove nessuno ha guardato | accettato |
| [0445](0445-la-generazione-differita-finisce-il-mondo-in-un-giro.md) | La generazione differita finisce il mondo in un giro: i tetti di una sessione sono di chi gioca, prima ciò che si vede dalla partenza, `author` è chi ha risposto, un mondo vissuto non chiede la Genesi | accettato |
| [0446](0446-il-sotterraneo-e-la-tana-sono-programmi-del-seme.md) | Il sotterraneo e la tana sono programmi del seme (`StampDef.program` in `world.stamps`): disegnati sulla terra che il luogo ha invece che in una scatola, provati dal kernel (regola 10), con un segno nei piani nuovi (`stampPrograms`) e le due procedure di prima solo per i luoghi già scritti; `setting` negli ambienti del seme, `dungeon` non più senza epoca | accettato |
| [0447](0447-il-pacchetto-di-moduli-e-l-ingegnere-a-turni.md) | Il pacchetto di più moduli e l'Ingegnere a turni: una meccanica entra con le sue cose, i suoi strumenti e i suoi oggetti in un commit solo o per niente, e si ritira insieme; il banco su un luogo pianificato e a passi, la prova del kernel; il ciclo coi cinque strumenti solo a `max` su Opus e a `standard` su Haiku | accettato |
| [0448](0448-un-mondo-nasce-intero-gli-esempi-che-i-moduli-di-base-nominano.md) | Un mondo nasce intero: gli esempi che i moduli di base nominano restano alla Genesi e tornano all'apertura; le reti che un'ambientazione ha sempre | accettato |
| [0449](0449-cio-che-uno-fa-e-cio-che-si-legge.md) | Ciò che uno fa è ciò che si legge (`Npc.doing`, una funzione sola per l'etichetta, le battute e i due compiti dei modelli); chi non ha letto dorme lungo un muro, lontano dalle porte, mai in due; un animale ha un modulo della sua specie, se no una scorta del seme; chi viene dalla lobby di molti entra subito | accettato |
| [0451](0451-le-pose-e-i-posti.md) | Le pose e i posti: cinque pose dello scheletro (in piedi, seduto, a cavalcioni, alla guida, sdraiato), i posti di una cosa detti dal modello con una lettera o ricavati dalla forma, uno per corpo e solo dove si arriva a piedi; in un mezzo col pianale si sta dentro, mai sul tetto; `world.posture` e `world.seats` nel Contratto | accettato |
| [0450](0450-gli-arredi-all-aperto-sono-di-ogni-universo.md) | Gli arredi all'aperto sono di ogni universo (`world/props.json`, l'Artista alla Genesi e una volta col generatore), alla loro misura anche in due vani, e sono cose con la loro luce | accettato |
| [0452](0452-il-castello-e-la-grande-opera-di-una-terra.md) | Il castello è la grande opera di una terra: massa, mura e mastio del set medievale dal forte dell'autore; al motore scala a chiocciola, porta, ali, camminatoio, merli, feritoie; un quartiere col suo ruolo, chiesto da un campo e mai dal nome, uno per regione; un mondo già nato lo riceve senza cambiare i suoi complessi | accettato |
| [0453](0453-un-mezzo-di-terra-e-un-mezzo.md) | Un mezzo di terra è un mezzo: la classe `landcraft` e otto generi alla loro misura, il muso in avanti e il posto di guida controllati, un generico per genere; su ruote, con chi guida fra lampioni e svolte; si parcheggia lasciando passare, o non nasce | accettato |
| [0454](0454-il-concilio-scrive-impianti-e-ipogei.md) | Il Concilio scrive impianti e ipogei: le premesse di ogni ambientazione nel seme, le terre e le promesse li chiedono per nome, il Cartografo li scrive e il kernel li prova; ciò che si promette per nome prende l'opera grande; la corsa è di ogni pista che la dice (`world.precincts`) | accettato |
| [0455](0455-il-tempo-che-fa-e-un-modulo-del-seme.md) | Il tempo che fa è un modulo del seme (`sys.weather`) sulle primitive dell'atmosfera e dei suoni; chi abita lo sa e si ripara | accettato |
| [0456](0456-l-arredo-di-strada-di-ogni-mondo-e-i-cartelli.md) | L'arredo di strada è di ogni mondo, il segnale funziona, i cartelli dicono dove si va | accettato |
| [0457](0457-le-librerie-lib.md) | Le librerie `lib.*`: sei funzioni pure nel preludio, il tipo di modulo `library` senza Host, `uses` ed `exports`, una copia per ogni modulo che la usa | accettato |
| [0458](0458-cio-che-si-legge-nel-gioco-e-un-testo-suo.md) | Ciò che si legge nel gioco è un testo suo: aspetto, storia, descrizione e ciò che si vede (`glance`), ognuno col suo lettore | accettato |

Modello: copia un ADR esistente, numero successivo; nella riga qui solo il titolo e lo stato in poche parole (es. `accettato`, `sostituito da NNNN`).
