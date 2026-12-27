// The programs of the underground of the seed's complexes (T612, U2 of docs/design/sottosuolo-a-blocchi.md; ADR-0314): MarkovJunior on the grid
// the kernel prepares under a complex (src/kernel/complexunder.ts, `preparedUnder`: z 0 the metro's layer, z 1 the layer right under the
// street, z 2 the projection of the complex; the letters of `UNDER_INPUT`), written once here and by `seme.ts` into the module of the set
// (`massings[].under`, massings/under-<name>.xml). The plan of the trial of T598 (lab/strutture-modulari/sottosuolo/massa.ts) as a program,
// in the order of what cannot move (the study's § 5, point 1: the mouths first, for every network, then the networks, the cellars last):
//
//   1. the service stair of the sewers, on the lane beside a seam where a sewer leaves the block, its door on it (a mouth);
//   2. the metro (on a block a line of the world crosses, T613: the kernel's candidates along its axis, h along x, v along y; T635: only on
//      the row the world fixed for the line, j the bays beside it where the platform may go): the station of three bays under a row that is
//      not the lane, the platform beside it, the stair from the platform's end up to a mouth (two more), on bays the sewers do not want; then
//      the line along its row to both ends of the block;
//   3. the sewers, grown from the seam of their stair through the candidates the kernel gave (under the streets, where the world's backbones
//      reach the block): what no stair reaches is not dug (the author's D2 B to T598: every block on its own), unless a seam the next block
//      feeds brings it (T613, D2 A: the rule by network); then the manholes on the straight runs under the street;
//   4. the cellars: under three cores in four the foot of the stair, turned as its core (the kernel's masks), its door on the first cellar,
//      grown under the same building (the colours of the kernel: never two buildings touching with one), two bays at most from it.
//
// A seam the next block feeds (T635: u of the sewers, n of the metro) is read as the candidate it stands on until the mouths are chosen, so a
// block fed chooses the same stairs it would alone (the same matches, the same seed): what the next block feeds only adds to what it reaches.
//
// The other settings (T614, U4; D4 A to T598): aurora's cellars and crypts (the crypts are the set's, a look of the cellars), no sewer nor
// metro; the steampunk's sewers and steam galleries (the metro's letters), no cellars. The same programs, the networks a setting has.
//
// The kernel never imports this file: it reads the module.

/** Letters a program writes in the layers under the ground besides the kernel's (`UNDER_INPUT`): the cellars of the six colours. */
const CELLARS = 'ADHJOR';
const COLOURS = 'abcdef';
/**
 * Every letter of the programs: the kernel's (the earth, the sewers' candidates, the colours, the projection; the world's networks of T613: the
 * metro's candidates along x and along y, the seams the next block feeds, the platform's bays beside the line's row), the roles of the
 * underground, the cellars by colour.
 */
const VALUES = `Ew${COLOURS}LlTtYyBNFhvunjWsZIPpXkKGMQqC${CELLARS}`;

/** The networks a program digs (T614): neapolis all three, aurora the cellars only, the steampunk the sewers and the steam galleries. */
export interface UnderNets {
  cellars: boolean;
  sewer: boolean;
  metro: boolean;
}
const ALL: UnderNets = { cellars: true, sewer: true, metro: true };

/** The values of a program that digs only cellars (T614): the kernel's letters but the world's networks', so it never receives them. */
const CELLAR_VALUES = `Ew${COLOURS}LlTtYyBNFQqC${CELLARS}`;

/** The end of a program without cellars (T614): the colours of the buildings back to the earth. */
const noCellars = () => `  <!-- no cellars: the colours of the buildings back to the earth -->
  <prl>
${[...COLOURS].map((c) => `      <rule in="${c}" out="E"/>`).join('\n')}
  </prl>`;

/** The program of the underground that digs only the cellars (T614, aurora's): under three cores in four, grown under their building. */
function cellarsOnlyXml(): string {
  return `<sequence values="${CELLAR_VALUES}" symmetry="(xy)">
  <!-- no sewer under the streets: what the kernel offered of them stays earth -->
  <prl in="w" out="E"/>
${cellars(0.75)}
</sequence>`;
}

/** The program of the underground of a castle (T837): the dungeon under every stair that goes down, the keep's always, whatever the chance is elsewhere. */
export function underCastleXml(): string {
  return `<sequence values="${CELLAR_VALUES}" symmetry="(xy)">
  <!-- no sewer under a castle: what the kernel offered of them stays earth -->
  <prl in="w" out="E"/>
${cellars(1)}
</sequence>`;
}

/** The rules of the cellars: the foot under a core whose landing's door gives on its building, then the cellar grown under it, then the colours gone. */
function cellars(chance: number): string {
  const foot = [...COLOURS].map((c, i) => `      <rule in="FNB ${c}${c}${c}" out="*** Qq${CELLARS[i]}" p="${chance}"/>`).join('\n');
  const grow = [...COLOURS].map((c, i) => `      <rule in="${CELLARS[i]}${c}" out="${CELLARS[i]}${CELLARS[i]}" p="0.5"/>`).join('\n');
  const done = [...CELLARS].map((c) => `      <rule in="${c}" out="C"/>`).join('\n') + '\n' + [...COLOURS].map((c) => `      <rule in="${c}" out="E"/>`).join('\n');
  return `  <!-- 4. the cellars: the foot of the stair under a core that goes down (its flights F, its landing N), its door on the building (B) -->
  <prl>
${foot}
  </prl>
  <!-- grown under the same building only (its colour), two bays at most from the door -->
  <prl steps="2">
${grow}
  </prl>
  <prl>
${done}
  </prl>`;
}

/** The program of the underground of a block (15 × 15 bays, the cross of streets): the sewers, the metro, the cellars (those `nets` says). */
export function underBlockXml(nets: UnderNets = ALL): string {
  if (!nets.sewer && !nets.metro) return cellarsOnlyXml();
  return `<sequence values="${VALUES}" symmetry="(xy)">
  <union symbol="~" values="lty"/>
  <union symbol="%" values="Tt"/>
  <union symbol="^" values="TtYyBNF"/>
  <union symbol="!" values="EabcdefsZkK"/>
  <!-- a seam the next block feeds stands for its candidate until the mouths are chosen (T635): fed or not, the same stairs -->
  <union symbol=";" values="wu"/>
  <union symbol="+" values="hn"/>
  <union symbol="=" values="hjn"/>
  <union symbol="$" values="vn"/>
  <union symbol="?" values="vjn"/>
  <!-- 1. the mouths first: the service stair of the sewers, on the lane beside a seam (w), its landing's door on it -->
  <one in="*ll ;EE" out="*** WsZ" steps="1"/>
  <!-- the seams the next block feeds (T613, the rule by network): its sewer comes in there, as from a stair of the block -->
  <prl in="u" out="W"/>
  <!-- 2. the metro, where a line of the world crosses the block (its candidates h along x, v along y; T635: the row the world fixed, j beside
       it): the station under a row that is not the lane, the platform beside it, the stair at the platform's end up to two mouths -->
  <!-- the platform on either side of the line (T635: on a grid of layers the mirrors are along x only, the other side is written out) -->
  <one symmetry="(x)(y)" steps="1">
    <rule in="^^^^^/***~~ *****/***EE +++**/=====" out="*****/***** *****/***kK III**/PPPpX"/>
    <rule in="***~~/^^^^^ ***EE/***** =====/+++**" out="*****/***** ***kK/***** PPPpX/III**"/>
  </one>
  <one symmetry="(x)(y)" steps="1">
    <rule in="^*/^*/^*/^~/^~ **/**/**/*E/*E $?/$?/$?/*?/*?" out="**/**/**/**/** **/**/**/*k/*K IP/IP/IP/*p/*X"/>
    <rule in="*^/*^/*^/~^/~^ **/**/**/E*/E* ?$/?$/?$/?*/?*" out="**/**/**/**/** **/**/**/k*/K* PI/PI/PI/p*/X*"/>
  </one>
  <!-- the seam the next block feeds (T613): its line comes in there, as from the station -->
  <prl in="n" out="G"/>
  <prl in="j" out="E"/>
  <!-- the line, from the station (or the seam fed) along its row to both ends of the block (the seams of the metro) -->
  <all symmetry="(x)">
    <rule in="Ih" out="IG"/>
    <rule in="Gh" out="GG"/>
  </all>
  <all symmetry="(y)">
    <rule in="I/v" out="I/G"/>
    <rule in="G/v" out="G/G"/>
  </all>
  <prl in="h" out="E"/>
  <prl in="v" out="E"/>
  <!-- 3. the sewers, from the seam of their stair (or the seam fed) through the candidates; what no stair reaches stays earth -->
  <all in="Ww" out="WW"/>
  <prl in="w" out="E"/>
  <!-- the manholes on the straight runs under a street, three bays apart at least -->
  <one in="*****/**%**/***** **!**/WWWWW/**!**" out="*****/*****/***** *****/**M**/*****" steps="4"/>
${nets.cellars ? cellars(0.75) : noCellars()}
</sequence>`;
}

/**
 * The program of the underground of the lot of one place (7 × 7 bays, no street): the sewer under the lane (of its first side, or from seam to
 * seam where the world's backbones cross it, T613), the cellars.
 */
export function underLotXml(nets: UnderNets = ALL): string {
  if (!nets.sewer) return cellarsOnlyXml();
  return `<sequence values="${VALUES}" symmetry="(xy)">
  <union symbol="@" values="TtLl"/>
  <!-- a seam the next block feeds stands for its candidate until the mouth is chosen (T635): fed or not, the same stair -->
  <union symbol=";" values="wu"/>
  <!-- 1. the mouths first: the service stair of the sewer, on the lane beside its end, its landing's door on it -->
  <one in="*ll ;EE" out="*** WsZ" steps="1"/>
  <!-- the seams the next block feeds (T613, the rule by network): its sewer comes in there, as from a stair of the lot -->
  <prl in="u" out="W"/>
  <!-- 3. the sewer, from the seam of its stair (or the seam fed) along the lane; what no stair reaches stays earth -->
  <all in="Ww" out="WW"/>
  <prl in="w" out="E"/>
  <!-- the manholes on the straight run, three bays apart at least -->
  <one in="**@** WWWWW" out="***** **M**" steps="2"/>
${nets.cellars ? cellars(0.75) : noCellars()}
</sequence>`;
}

/** The program of the underground of a massing of the seed, by the file it is written in and the networks of its setting. */
export const UNDER_PROGRAMS: Readonly<Record<string, (nets?: UnderNets) => string>> = { 'under-block': underBlockXml, 'under-lot': underLotXml, 'under-castle': underCastleXml };
