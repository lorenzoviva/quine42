# Il sottosuolo dei complessi nel browser (T714)

La prova a schermo che lo step 44 lasciava aperta (T612, T613, T614, T635): le cripte e le cantine di `aurora`, le fogne e la metropolitana
dello steampunk (`orichalcum`), la metropolitana e il passante di `neapolis`. Kernel 0.14.11 (la `dist` del branch), Claude in Chrome sulla
preview, il 17/12/2026.

## Come

- Copie della run 4 (`.claude/worktrees/beta-run-4/universes/<u>`, da soli) clonate in `universes/` del worktree, tag `prima-di-T714`;
  `?skip&offline&universo=<u>`.
- Gli aiuti della console sono in [`console.js`](console.js): una ricerca in ampiezza con la collisione del kernel (`bodyFree`, `floorAt`,
  gli stessi di `stepWanderer`) su un ottavo di casella; `survey` conta i posti dove un corpo sta sotto il suolo (uno e due strati giù) e
  quanti la camminata dalla strada ne raggiunge; `falls` cerca un passo libero che faccia scendere più di una casella; `walk` ripercorre un
  cammino col passo del kernel (`stepWanderer`, 1/16 di casella) e dice di quanto se ne è mai scostato.
- Su un quarto di casella la ricerca non passa: il pianerottolo delle scale a due rampe di `aurora` è profondo mezza casella e il corpo
  (0,44) ci sta solo su certe righe. Con un ottavo sì, e la camminata del kernel lo conferma (sotto).

## Le misure

| universo | complesso | sottosuolo | posti sotto il suolo raggiunti dalla strada | cadute oltre il gradino |
|---|---|---|---|---|
| `aurora` | blocco (0, −36) | 4 cripte | 5075 su 5075 | 0 su 63 338 posti |
| `aurora` | lotto (27, −27) | cantine | 1187 su 1187 | 0 su 20 053 |
| `aurora` | blocco «borgo dei cavatori» (0, 54) | 3 cripte | 3804 su 3816 (*) | 0 su 65 234 |
| `orichalcum` | blocco (0, −36) | fogne su due assi, 6 cuciture, metropolitana, 4 tombini | 8831 su 8831 (due strati) | 0 su 84 337 |
| `orichalcum` | lotto dei viali (63, −9) | fogna, 2 cuciture | 2448 su 2448 | — |
| `neapolis` | lotto (63, −9) + passante + palazzo (81, −9) | fogne, cantine | 10 187 su 10 187 | 0 su 54 315 |
| `neapolis` | blocco (0, 54) | cantine, fogne, stazione e linea | 17 738 su 17 738 (due strati) | 0 su 90 791 |

(*) le 12 che mancano sono una nicchia sotto la rampa alta della scala della cripta in (−8,5, 41,5), larga un ottavo di casella: si vede dal
cammino accanto, non è una stanza chiusa.

- **Si scende e si risale** (la cripta del blocco di `aurora` in (−2, −44)): col passo del kernel dal pian terreno per la porta, giù per la
  prima rampa (32 → 16 voxel), il pianerottolo, la seconda rampa fino al pavimento (0), e indietro fino alla strada; dalle quattro cripte del
  blocco la ricerca trova la via fino alla strada (190-290 passi), e `walk` ripercorre senza scarti quella della cripta in (4,5, −30,5).
- **La dorsale delle fogne** (`orichalcum`, blocco in (0, −36)): est-ovest da (−14,75, −36) a (14,25, −36) e nord-sud da (−0,6, −50,75) a
  (−0,5, −21,5), sempre sotto il suolo (−1,7/−1,8 caselle), ripercorse col passo del kernel senza scarti; il tombino in (−8, −36,5) offre
  la salita con la scala a pioli dalla fogna alla strada (`climbOffer`: da −0,94 a 0,88, 7,25 livelli).
- **La cucitura sotto l'anello**: a `neapolis` il mondo mette il passante `underpass-neapolis-sewer-2` (`sewer:70,-10`) fra il lotto in
  (63, −9) (la cucitura alimentata, `~us5m-f4`) e il palazzo in (81, −9): un cammino tutto sotto il suolo di 281 passi va dalla fogna del
  lotto, lungo il passante (y −8,4, x 70 → 74) e la cucitura del palazzo, fino alla fogna del palazzo, e il passo del kernel lo ripercorre
  senza scarti; sull'anello il coperchio regge chi cammina in superficie. A `orichalcum` la visita ha fatto pianificare il luogo (4, −1), e
  col lotto dei viali in (81, −9) (`~usfm-f8`) il mondo ha messo il passante steampunk: 302 passi sotto il suolo, 31 nel passante, senza scarti.
- **Il taglio della camera**: sotto il suolo il disco si accende (`underground()`: profondità 1,69-3,75, taglio a 1,15 sopra i piedi), i
  tappi hanno il colore degli strati e i fianchi a bande; girando la camera (`.`) il disco la segue.
- **Le luci**: di giorno il sole attenuato basta a leggere cripte, fogne e gallerie; di notte la cripta di `aurora` resta leggibile solo
  per i contorni, e nessun complesso ha una luce sotto il suolo (nessun componente `light` fra gli arredi).

## Le foto (`browser/`)

- `aurora-cripta-giorno.jpg`, `aurora-cripta-notte.jpg`: la cripta del blocco in (−4,5, −44), la scala a due rampe a destra, la
  rastrelliera delle botti;
- `aurora-cantina-lotto.jpg`: la cantina del lotto in (23,5, −27,5);
- `orichalcum-fogna-tombino.jpg`: la dorsale est-ovest, la scala a pioli del tombino dietro il viandante;
- `orichalcum-metropolitana.jpg`: la galleria della metropolitana coi binari, due strati sotto;
- `orichalcum-passante.jpg`: il passante steampunk fra i due lotti dei viali, la scala di servizio a sinistra;
- `neapolis-passante.jpg`: il passante sotto l'anello; `neapolis-passante-sul-bordo.jpg`: lo stesso con il viandante sul bordo verso la
  camera (sotto);
- `neapolis-metropolitana.jpg`, `neapolis-metropolitana-camera-girata.jpg`: la banchina della stazione del blocco, e con la camera girata.

## Ciò che non è piccolo (proposte)

1. **Il viandante coperto nelle gallerie strette**: il taglio sta a 1,15 caselle sopra i piedi e i tappi sono a caselle; chi cammina a meno
   di mezza casella dal muro di una galleria verso la camera (il passante di `neapolis` sul bordo sud, `neapolis-passante-sul-bordo.jpg`)
   resta coperto fino al collo dal tappo della terra accanto. Proposta: sotto il suolo, dal lato della camera, il taglio più basso (ai
   piedi più un gradino) o i tappi per sotto-celle anche fuori dal buco; `src/render/terrain.ts` (`buildCut`), `src/kernel/underground.ts`.
2. **Le luci del sottosuolo**: nessuna luce nelle cripte, nelle fogne né nelle gallerie, di notte solo i contorni. Proposta: lumi nei set
   del sottosuolo (lanterne nelle cripte di `aurora`, lampade a gas nelle fogne steampunk, luci della stazione), come props col componente
   `light` posati dal kernel; `universe/modules/bricks.*`, `src/kernel/complexprops.ts`.
3. **Le cripte spoglie**: nella cripta del blocco di `aurora` in (−4,5, −44), 6 × 6 caselle, un solo pezzo (la rastrelliera delle botti);
   gli altri mobili dell'edificio sono ai piani di sopra. Da misurare su tutte le cantine dei complessi (`lab/scripts/cantine-universi.ts`)
   prima di decidere se l'arredo dei complessi debba dare più pezzi alle cantine grandi.

Una nota, non una proposta: posato dalla console dentro un muro (un corpo già bloccato), `stepWanderer` lo lascia uscire attraverso il muro
e `floorAt` lo mette in cima (134 voxel, sul tetto); nel gioco succede solo se una forma cresce attorno al viandante.
