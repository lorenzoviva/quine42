// The structure the Sculptor answers with offline (T354, ADR-0183): a country house written by hand as the Sculptor writes one from the
// prompt without a skeleton — the composition of the concept on a plan at a fifth of the scale (a cell is a quarter of a tile), the
// `map` back to the box so that one program serves every size, the columns that rise by steps, the parts one lives in included
// from the seed (`part-stair`, `part-door`), and a cellar under the body when the request asks for one (`part-cellar`, T417: without room under
// the soil it digs nothing). It passes the kernel's checks at Large, Huge and Gargantuan (`tests/sculptor-structures.test.ts`)
// and the bench of the sizes measures it beside the fort of the bench (`lab/scripts/banco-taglie.ts`). Here, not in the prompt: a program
// in the prompt is copied (T337).

export const MOCK_STRUCTURE_PROGRAM = `<!--
Country house (villetta): a dwelling that takes most of the area, a body of two storeys under a hip roof, the ground storey in two rooms (the
hall in front with the door, a room behind with the stair, an inner wall with a door between them), the storey above in one; a porch along
the front on posts, a garden with a hedge where the ground goes on; where more ground is left a one-storey wing on one side with its own
roof, trees, a well. The seeds change the depth of the hall, the side and the place of the wing, the posts, the trees. With a cellar asked
for, the middle of the body has one, under its floor.
Plan letters (a cell is 5 voxels): H the centre, h the floor of the body, w its walls, i the inner wall, s the zone of the stair, d the door,
m the way to it, a the floor of the wing, v its walls, p the porch, q the road on the porch, r the road, g the garden, b a post, x the hedge,
t a tree, Q the well.
Not S nor #90-#97: they belong to the parts.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwisdmavpqrgbxtQ" symmetry="()">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>
    <!-- A. The body, a dwelling's (75 × 65-70 voxels inside: at least 10 tiles² where a body stands on each storey): a line through the centre, 6 behind, 6 in front and one more by chance (one cell decides: the front end of the line); then 7 to each side of every cell of the line; the inner wall along the row of the centre, from side to side; the walls, the corners filled. -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="8"/>
    <all in="[Hi]h" out="*i" symmetry="(x)"/>
    <all in="[hi]E" out="*w" symmetry="(xy)"/>
    <all in="wE/*w" out="*w/**" symmetry="(xy)"/>
    <!-- The door: from the centre straight to the front wall, three cells wide; the way back to floor. -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <prl symmetry="(xy)"><rule in="m" out="h"/><rule in="H" out="i"/></prl>
    <!-- The zone of the stair, in the room behind: along the back wall, two cells from the left wall (the landing: a body walks onto the first step in line), four cells along x and two wide (20 × 10 voxels: the stair takes 16). -->
    <one in="wwwwwww/whhhhhh/whhhhhh" out="*******/***ssss/***ssss" symmetry="()" steps="1"/>
    <!-- The wing, where four cells of ground go on past a side wall (not at Large): a one-storey body against it, 3 cells out and 5 deep, from a cell of that side chosen at random. -->
    <one in="EEEEw/EEEEw/EEEEw/EEEEw/EEEEw" out="*****/*****/***a*/*****/*****" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="2"/>
    <all in="E/a" out="a/*" symmetry="()" steps="2"/>
    <all in="a/E" out="*/a" symmetry="()" steps="2"/>
    <all in="aE" out="*v" symmetry="(xy)"/>
    <all in="vE/*v" out="*v/**" symmetry="(xy)"/>
    <!-- The porch: two cells in front of the front wall; the road from the door through it and straight to the edge; posts at its corners and three more. -->
    <all in="[wdp]/E" out="*/p" symmetry="()" steps="2"/>
    <all in="[dq]/p" out="*/q" symmetry="()"/>
    <all in="[qr]/E" out="*/r" symmetry="()"/>
    <all in="Ep/Ep" out="**/*b" symmetry="(x)"/>
    <one in="w/p/p" out="*/*/b" symmetry="()" steps="3"/>
    <!-- The garden: two cells around what is built; the hedge where the ground goes on past it (the road is its gate). -->
    <all in="[wvpb]E" out="*g" steps="1" symmetry="(xy)"/>
    <all in="gE" out="*g" steps="1" symmetry="(xy)"/>
    <all in="gE" out="*x" symmetry="(xy)"/>
    <!-- Beyond the hedge: a well where 11 × 11 of lawn are free, trees where 5 × 5 are. -->
    <one in="EEEEEEEEEEE/EEEEEEEEEEE/EEEEEEEEEEE/EEEEEEEEEEE/EEEEEEEEEEE/EEEEEEEEEEE/EEEEEEEEEEE/EEEEEEEEEEE/EEEEEEEEEEE/EEEEEEEEEEE/EEEEEEEEEEE" out="***********/***********/***********/***********/***********/*****Q*****/***********/***********/***********/***********/***********" steps="1" symmetry="(xy)"/>
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**t**/*****/*****" symmetry="(xy)"/>
    <!-- B. To the voxels: every cell five by five. -->
    <map scale="5 5 1" values="BEhwisavpqrgbGYQAfWUFRLOoNkT#90#91#92#93KJyCPDV#20#21" symmetry="()">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="d" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="p" out="ppppp/ppppp/ppppp/ppppp/ppppp"/>
      <rule in="q" out="qqqqq/qqqqq/qqqqq/qqqqq/qqqqq"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="g" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="b" out="ppppp/pbbbp/pbbbp/pbbbp/ppppp"/>
      <rule in="x" out="GGGGG/GGGGG/GGGGG/GGGGG/GGGGG"/>
      <rule in="t" out="BBBBB/BYYYB/BYYYB/BYYYB/BBBBB"/>
      <rule in="Q" out="BQQQB/QQAQQ/QAAAQ/QQAQQ/BQQQB"/>
      <!-- C. The detail at full scale. -->
      <union symbol="+" values="WU"/>
      <union symbol="=" values="Ff"/>
      <!-- 0. The cellar's place, if the box goes under the soil: under the body's floor (the stair's zone and the inner wall too: one cellar under both rooms), ten voxels back from its front wall (one walks from the door past its stair). -->
      <all in="[hsi] B" out="* D" symmetry="(xy)"/>
      <prl in="D/B" out="B/*" symmetry="()" steps="10"/>
      <!-- 1. The walls rise and leave plaster, a band for the windows, plaster: the body two storeys of 32, the wing one; the roof letter on top. -->
      <all steps="6" symmetry="(xy)"><rule in="B w" out="w W"/><rule in="B v" out="v W"/></all>
      <all steps="14" symmetry="(xy)"><rule in="B w" out="w U"/><rule in="B v" out="v U"/></all>
      <all steps="12" symmetry="(xy)"><rule in="B w" out="w W"/><rule in="B v" out="v W"/></all>
      <prl in="v" out="R" symmetry="(xy)"/>
      <all in="B w" out="w W" steps="6" symmetry="(xy)"/>
      <all in="B w" out="w U" steps="14" symmetry="(xy)"/>
      <all in="B w" out="w W" steps="12" symmetry="(xy)"/>
      <prl in="w" out="R" symmetry="(xy)"/>
      <!-- The inner wall: a storey of plaster, under the slab. -->
      <all in="B i" out="i W" steps="32" symmetry="(xy)"/>
      <!-- The floors rise too: the planks at the bottom, the strip of the stair in the air above its zone, the slab at 32, the ceiling at 64 (the wing's at 32). -->
      <all steps="1" symmetry="(xy)"><rule in="B h" out="h f"/><rule in="B s" out="s f"/><rule in="B a" out="a f"/></all>
      <all in="B s" out="s T" steps="1" symmetry="(xy)"/>
      <all in="B h" out="h B" steps="31" symmetry="(xy)"/>
      <all in="B s" out="s B" steps="30" symmetry="(xy)"/>
      <all in="B a" out="a B" steps="31" symmetry="(xy)"/>
      <prl in="a" out="R" symmetry="(xy)"/>
      <all steps="1" symmetry="(xy)"><rule in="B h" out="h F"/><rule in="B s" out="s F"/><rule in="B i" out="i F"/></all>
      <all steps="31" symmetry="(xy)"><rule in="B h" out="h B"/><rule in="B s" out="s B"/><rule in="B i" out="i B"/></all>
      <prl symmetry="(xy)"><rule in="h" out="R"/><rule in="s" out="R"/><rule in="i" out="R"/></prl>
      <!-- 1b. The cellar: part-cellar digs it under D and opens the floor over its stair. -->
      <import file="part-cellar"/>
      <!-- 2. The doors: in the inner wall, 11 wide where there is floor on both sides; where the road meets the foot of the front wall, the seed O through the wall; between the wing and the body, a seed through the shared wall, 11 wide. part-door raises them. -->
      <one in="fffffffffff/WWWWWWWWWWW/WWWWWWWWWWW/WWWWWWWWWWW/WWWWWWWWWWW/WWWWWWWWWWW/fffffffffff" out="***********/OOOOOOOOOOO/OOOOOOOOOOO/OOOOOOOOOOO/OOOOOOOOOOO/OOOOOOOOOOO/***********" symmetry="()" steps="1"/>
      <all in="W/q" out="O/*" symmetry="()" steps="1"/>
      <all in="W/O" out="O/*" symmetry="()" steps="4"/>
      <one in="fWWWWWf" out="*OOOOO*" symmetry="(x)" steps="1"/>
      <all in="O/W" out="*/O" symmetry="()" steps="5"/>
      <all in="W/O" out="O/*" symmetry="()" steps="5"/>
      <import file="part-door"/>
      <!-- 3. The stair: part-stair climbs the strip and opens the slab. -->
      <import file="part-stair"/>
      <!-- 4. Windows in the band: 6 wide and 8 tall, through the wall; the rest of the band is plaster. -->
      <one steps="14" symmetry="(xy)"><rule in="BU/BU/BU/BU/BU/BU BU/BU/BU/BU/BU/BU BU/BU/BU/BU/BU/BU BU/BU/BU/BU/BU/BU BU/BU/BU/BU/BU/BU BU/BU/BU/BU/BU/BU BU/BU/BU/BU/BU/BU BU/BU/BU/BU/BU/BU" out="*L/*L/*L/*L/*L/*L *L/*L/*L/*L/*L/*L *L/*L/*L/*L/*L/*L *L/*L/*L/*L/*L/*L *L/*L/*L/*L/*L/*L *L/*L/*L/*L/*L/*L *L/*L/*L/*L/*L/*L *L/*L/*L/*L/*L/*L"/></one>
      <all in="LUUUUB" out="*LLLL*" symmetry="(xy)"/>
      <prl in="U" out="W" symmetry="(xy)"/>
      <!-- 5. The roofs: the eaves one voxel out, then one layer more over every cell that has two of roof on every side (a slope of one in two); a chimney. -->
      <all in="RB" out="*R" steps="1" symmetry="(xy)"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="10" symmetry="()"/>
      <one in="B B R" out="* K *" steps="1" symmetry="()"/>
      <all in="B K" out="K *" steps="10" symmetry="(xy)"/>
      <!-- 6. The porch: posts 34 tall, a roof of boards over the porch at 34 (a marker rises from its floor). -->
      <all in="B [pq]" out="y *" steps="1" symmetry="(xy)"/>
      <all in="B y" out="y B" steps="33" symmetry="(xy)"/>
      <prl in="y" out="J" symmetry="(xy)"/>
      <all in="B b" out="b *" steps="33" symmetry="(xy)"/>
      <!-- 7. The hedge, the trees (a trunk and a round crown), the rim of the well. -->
      <all in="B G" out="G *" steps="7" symmetry="(xy)"/>
      <all in="B Y" out="Y *" steps="11" symmetry="(xy)"/>
      <all in="B Y" out="C *" steps="1" symmetry="(xy)"/>
      <all in="CB" out="*C" steps="2" symmetry="(xyz)"/>
      <all in="B Q" out="Q *" steps="4" symmetry="(xy)"/>
      <!-- 8. Cleaning: the roads are gravel; the ground stays, hidden, with its areas. -->
      <prl symmetry="(xy)"><rule in="r" out="P"/><rule in="q" out="P"/></prl>
    </map>
  </map>
  <color symbol="f" value="8e6a44" name="assito" area="house"/><color symbol="W" value="e8dcc0" name="intonaco"/><color symbol="F" value="7a5634" name="solaio"/>
  <color symbol="R" value="a5482e" name="coppi"/><color symbol="L" value="86b8c8" alpha="0.5" name="vetro"/><color symbol="K" value="8e8578" name="comignolo"/>
  <color symbol="O" value="7a4a26" name="porta"/><color symbol="o" value="5e3a1e" name="asse scura"/><color symbol="N" value="6b4a2e" name="telaio"/><color symbol="k" value="9a7048" name="scala"/>
  <color symbol="D" value="6f655a" name="pavimento della cantina"/><color symbol="V" value="8a8172" name="muro della cantina"/>
  <color symbol="p" value="a89c86" name="pietra del portico" area="porch"/><color symbol="b" value="7a5634" name="pali"/><color symbol="J" value="8a6a3a" name="tetto del portico"/>
  <color symbol="P" value="c2ad84" name="ghiaia"/><color symbol="G" value="3f6f2f" name="siepe"/><color symbol="Y" value="6b4a2e" name="tronco"/><color symbol="C" value="4e7f34" name="chioma"/>
  <color symbol="Q" value="8a8274" name="pozzo"/><color symbol="A" value="3a78c8" name="acqua"/>
  <color symbol="g" hidden="True" name="giardino" area="garden"/><color symbol="E" hidden="True" name="prato"/>
  <color symbol="H" hidden="True"/><color symbol="h" hidden="True"/><color symbol="w" hidden="True"/><color symbol="i" hidden="True"/><color symbol="s" hidden="True"/><color symbol="d" hidden="True"/><color symbol="m" hidden="True"/><color symbol="a" hidden="True"/><color symbol="v" hidden="True"/><color symbol="q" hidden="True"/><color symbol="r" hidden="True"/><color symbol="x" hidden="True"/><color symbol="t" hidden="True"/><color symbol="U" hidden="True"/><color symbol="y" hidden="True"/><color symbol="T" hidden="True"/><color symbol="#90" hidden="True"/><color symbol="#91" hidden="True"/><color symbol="#92" hidden="True"/><color symbol="#93" hidden="True"/><color symbol="#20" hidden="True"/><color symbol="#21" hidden="True"/>
  <action name="open" label="Apri la porta"><all><rule in="O" out="#20"/><rule in="o" out="#21"/></all></action>
  <action name="close" label="Chiudi la porta"><all><rule in="#20" out="O"/><rule in="#21" out="o"/></all></action>
</sequence>
`;

/**
 * The house of a small lot the Sculptor answers with offline since T718 (ADR-0377): the Medium structure from the metre, the one-room house of
 * 4 × 4 × 4 tiles at 16 voxels a tile (64 a side), which passes the checks of a Medium (`mediumErrors`). A body of 58 × 54 voxels on a stone
 * floor three voxels deep, walls of two, one storey 30 voxels clear (1.875 tiles) under a ceiling, the door at the front 12 × 30 with its leaf,
 * windows in a row, a pitched roof past the walls with nothing under it to climb to: inside 3.4 × 3.1 tiles, more than 10 tiles² of floor
 * reached from the door. The seeds give the walls a lighter or darker plaster.
 */
export const MOCK_SMALL_HOUSE_PROGRAM = `<!-- The one-room house of a small lot (T718): 4 × 4 × 4 tiles at 16 a tile, one storey and its roof, the door at the front (large y). -->
<sequence values="BWwDRrGLO" size="64 64 64">
  <color symbol="W" value="d8c9a3" name="intonaco"/>
  <color symbol="w" value="c4b48c" name="intonaco in ombra"/>
  <color symbol="D" value="7d766c" name="pavimento e zoccolo di pietra"/>
  <color symbol="R" value="9a4632" name="coppi"/>
  <color symbol="r" value="6e2e20" name="colmo e gronda"/>
  <color symbol="G" value="5a7f92" name="vetro"/>
  <color symbol="L" value="5a3218" name="porta"/>
  <color symbol="O" hidden="True" name="porta aperta"/>
  <box at="31.5 31.5 0" size="58 54 35" color="W"/>
  <box at="31.5 31.5 3" size="54 50 30" color="B"/>
  <box at="31.5 31.5 0" size="58 54 3" color="D"/>
  <prl in="W" out="w" p="0.5" steps="1"/>
  <all in="w" out="W"/>
  <box at="31.5 31.5 35" size="62 58 2" color="r"/>
  <box at="31.5 31.5 37" size="56 52 3" color="R"/>
  <box at="31.5 31.5 40" size="46 42 3" color="R"/>
  <box at="31.5 31.5 43" size="36 32 3" color="R"/>
  <box at="31.5 31.5 46" size="26 22 3" color="R"/>
  <box at="31.5 31.5 49" size="16 12 2" color="r"/>
  <box at="31.5 5.5 17" size="34 2 7" color="G"/>
  <box at="13.5 57.5 17" size="10 2 7" color="G"/>
  <box at="49.5 57.5 17" size="10 2 7" color="G"/>
  <box at="31.5 57.5 3" size="12 2 30" color="L"/>
  <action name="open" label="Apri la porta"><all in="L" out="O"/></action>
  <action name="close" label="Chiudi la porta"><all in="O" out="L"/></action>
</sequence>
`;

/**
 * The house of a small lot of before (T572, T685, ADR-0369), the Sculptor's offline answer for a dwelling of the class `building` (a thing of the
 * Forge called a cottage, until TM3 gives that class no door): it takes its box (`SMALL_DWELLING`), so the library's cottage (a cottage in a
 * garden, 32 × 16 voxels at the first seed) does not pass its checks. A body of 45 × 39 voxels on a stone course, walls taller than a body, a row
 * of windows, the door at the front with its leaf, a pitched roof past the walls; one enters it: the door goes through the wall, wider than a
 * body, over a floor of the model (the stone course, from the ground), and under the roof more than 2 tiles² of floor where a body stands.
 */
export const MOCK_COTTAGE_PROGRAM = `<!-- A house of a small lot: the body takes the box (45 × 39 voxels), the door at the front (large y) through the wall, a pitched roof. -->
<sequence values="BWwDRrGLO" size="50 50 50">
  <color symbol="W" value="d8c9a3" name="intonaco"/>
  <color symbol="w" value="c4b48c" name="intonaco in ombra"/>
  <color symbol="D" value="7d766c" name="zoccolo di pietra"/>
  <color symbol="R" value="9a4632" name="coppi"/>
  <color symbol="r" value="6e2e20" name="colmo e gronda"/>
  <color symbol="G" value="5a7f92" name="vetro"/>
  <color symbol="L" value="5a3218" name="porta"/>
  <color symbol="O" hidden="True" name="porta aperta"/>
  <box at="25 24 0" size="45 39 30" color="W"/>
  <box at="25 24 1" size="41 35 28" color="B"/>
  <box at="25 24 0" size="45 39 3" color="D"/>
  <box at="25 24 1" size="41 35 2" color="B"/>
  <prl in="W" out="w" p="0.5" steps="1"/>
  <all in="w" out="W"/>
  <box at="25 24 30" size="49 43 2" color="r"/>
  <box at="25 24 32" size="43 37 3" color="R"/>
  <box at="25 24 35" size="35 29 3" color="R"/>
  <box at="25 24 38" size="27 21 3" color="R"/>
  <box at="25 24 41" size="19 13 2" color="r"/>
  <box at="25 42.5 17" size="31 2 5" color="G"/>
  <box at="25 5.5 17" size="31 2 5" color="G"/>
  <box at="25 42.5 3" size="13 2 22" color="L"/>
  <action name="open" label="Apri la porta"><all in="L" out="O"/></action>
  <action name="close" label="Chiudi la porta"><all in="O" out="L"/></action>
</sequence>
`;
