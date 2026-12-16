# ADR-0385 — La rigenerazione dell'idrografia: si rifà ciò su cui nessun luogo è posato, il resto resta, e gli universi nuovi misurati

Data: 2026-12-16 · Stato: accettato (task T708 del backlog, I8 dello studio [`idrografia.md`](../design/idrografia.md), § 7.2 via D e § 8) ·
Completa: [ADR-0370](0370-il-foglio-idrografico.md) (il foglio), [ADR-0376](0376-il-corso-nel-luogo.md) (il corso nel luogo, il segno
`hydro`), [ADR-0381](0381-l-idrografia-oltre-il-visto.md) (il visto come un muro), [ADR-0373](0373-la-genesi-dell-idrografia-e-i-nomi.md)
(i nomi delle acque), [ADR-0216](0216-la-rigenerazione-dei-modelli.md) (la rigenerazione, il tag di prima), [ADR-0143](0143-la-generazione-differita.md)
(la generazione differita, mai con un mondo acceso), [ADR-0136](0136-la-versione-del-kernel.md) (si sale di `Z`)

## Contesto

L'autore ha scelto per il visto la via B (D1 di T698): ogni universo riceve l'idrografia oltre ciò che ha visto alla prima apertura col
kernel nuovo (ADR-0381). La via D, «come B, ma a richiesta», restava come comando: `npm run genera -- <universo> --rigenera idrografia`.
Con B già automatica, il comando serve a due cose: fare i fogli di un universo **prima** che qualcuno lo apra (la prima apertura non si ferma
2-16 s a campionare), e **rifare** i fogli scritti da un kernel di prima quando il foglio cambia (un fiume instradato meglio), senza mai
toccare ciò che si è visto (criterio 16). I fogli si scrivono una volta e non si rifanno da soli: un foglio su cui un luogo col segno è stato
posato fa parte del visto. Lo studio chiedeva anche di misurare gli universi nuovi coi numeri dei §§ 2.2 e 4.5: nessun anello, nessuno
spezzone, i fiumi al mare.

## Decisione

1. **Che cosa si rifà** (`Kernel.regenerateHydro`): un foglio scritto si rifà col kernel di oggi se nessun luogo col segno `hydro` sta su di
   lui o su un luogo accanto (le rive di un luogo leggono i fogli dei luoghi attorno, come `hydroReady`) e se nessun foglio tenuto ne prende
   i fiumi (un foglio fatto dopo ha i fronti di quel lato fissati dai suoi: rifatto, quel foglio non vi manderebbe più l'acqua, e il fiume
   del vicino comincerebbe dal nulla). La chiusura si ripete finché non cambia. Un luogo di prima (senza segno) non tiene il suo foglio: in
   un universo nato prima il visto torna muro (`prepareLateHydro` di nuovo, coi fogli tolti mancanti, e `seenOn`), e i suoi luoghi si
   posano com'erano.
2. **Che cosa si fa**: i fogli tolti, e quelli sotto la terra pianificata (ogni luogo con un piano e i suoi quattro angoli) dove non ce n'è
   uno, in ordine dalla partenza di ogni fascia in fuori: ciascuno prende i fronti dei fogli già scritti accanto, come a mondo acceso.
   Ogni foglio fatto è nominato come sempre (T747); un fiume rifatto con lo stesso indice riprende il nome che aveva (`givenHydro`: un nome
   dato non torna nella riserva). L'atlante tiene le acque dei fogli rifatti uguali com'erano; quelle dei fogli rifatti diversi sono di
   nuovo nominate.
3. **Niente si scrive nel kernel**: il metodo restituisce i file cambiati (`world/hydro/`, l'atlante, la riserva dei nomi; `null` un file
   tolto) e cosa ha fatto (`HydroRegeneration`: rifatti diversi, rifatti uguali, tenuti, fatti dove non c'erano). Niente dove il mondo non
   posa i suoi luoghi (uno specchio, il banco), si legge soltanto, aspetta la Genesi o non ha un generatore.
4. **Il comando** (`regenerateHydrography` in `tools/generazione/genera.ts`): un modo di `--rigenera` senza modelli, coda, settimana né
   progresso (`REGEN_MODES` ha `idrografia`; accetta solo `--universi`). Lo stesso store e la stessa serratura delle altre rigenerazioni (mai
   con un mondo acceso), un universo di un altro contratto non si apre, il tag `prima-della-rigenerazione-idrografia` (una volta), un kernel
   coi modelli locali sui file dell'universo, coi piani letti e mai scritti (un luogo che il kernel posa per fare un foglio non si salva) e
   le mappe elencate (il visto); un commit del kernel (`idrografia rigenerata: …`), nessuno se niente cambia. Non è nel generatore della
   pipeline: non spende, dura secondi.
5. **Le misure**: `lab/scripts/idrografia-nuovi.ts` fa sul disco, a costo zero, un universo nuovo per natura (la generazione differita coi
   modelli locali come coda: Genesi di un'ambientazione e luoghi a spirale); `lab/scripts/idrografia.ts --oggi` li misura come i sei di
   prima, e nei luoghi col segno legge l'acqua dall'idrografia (`hydroInfoAt`: R il fiume, P il lago, D il letto asciutto), conta guadi e
   passerelle come terra che si cammina sopra un fiume che continua, dice di ogni pezzo di fiume dove va (il mare, un lago, dove si secca,
   il limite del visto; «senza sbocco» lo spezzone o l'anello) e riassume i fogli scritti (i numeri del § 4.5: fiumi, dove finiscono anche
   per gli affluenti, livelli che salgono, laghi, cascate, delta, letti asciutti).
6. **La versione**: `Z` sale (0.14.7: T713 era entrato nel base con la stessa 0.14.6, T751). Niente cambia in un universo che non lancia il comando; nessun formato cambia.

## Conseguenze

- I numeri da battere, su un universo nuovo di ogni natura (seme 1337, 121 luoghi, `lab/idrografia/misure/nuovi.txt`): nei luoghi visti
  nessun pezzo di fiume senza sbocco e nessuno mangiato da un programma (erano 1-4 anelli e fino a 17 fini mangiate per universo nel
  § 2.2); nei fogli nessun livello che sale e ogni fiume arriva al mare, a un lago, a un fiume, al lato del foglio o dove si secca. Le cifre
  sono nella tabella del § 8.4 dello studio.
- Un universo di prima che non è ancora stato aperto col kernel nuovo riceve il suo primo foglio dal comando (una copia di `aurora`
  della run 4: 2 s, 119 luoghi visti come muri, 16 acque vecchie che continuano): alla prima apertura il mondo non si ferma.
- Un foglio su cui la partita ha già posato un luogo resta com'è per sempre, anche se il kernel impara a fare meglio: lo cambierebbe
  solo un cantiere (la via C dello studio, scartata).
- Il fiume di un foglio tenuto che continua da un foglio rifatto tiene nel suo ingresso l'indice del fiume di prima (`Inflow.river`): solo
  il nome di monte (T747) può non seguirlo.

## Alternative scartate

- **Rifare ogni foglio**: cambierebbe i luoghi già posati sul foglio (il criterio 16), cioè proprio ciò che D1 B promette di non toccare.
- **Rifare anche i fogli da cui uno tenuto prende i fiumi**, sistemando poi il vicino: il vicino è tenuto perché qualcuno vi è posato, e
  i suoi fiumi che entrano diventerebbero spezzoni.
- **Il comando nel generatore della pipeline**, come le altre rigenerazioni: non chiama modelli e dura secondi; un `npm run genera` a mano
  basta.
