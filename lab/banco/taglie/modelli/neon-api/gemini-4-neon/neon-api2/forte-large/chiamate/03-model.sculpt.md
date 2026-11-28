# model.sculpt · gemini-4-neon · 48 s

## Richiesta

Sculpt: forte
What it looks like: forte: a building one enters, with the door at the front
Class: structure · box 100 × 100 × 80 voxels · at least 40 tall
Body: a tile is 16 voxels, a step 3, a person 24 tall; the area is 6.25 × 6.25 tiles.
Parts that never shrink, at every size: a door at least 11 × 30, a room at least 28 a side under a ceiling at least 30 up, a lean-to at least 30 clear and 20 deep (1.75 tiles a room). Build what fits at their measure: if the whole building does not fit, build less of it, not a smaller one (a small fort is one tower with a wide base, a small farm a house with a lean-to and the hay behind).
The same program also serves the size huge (box 150 × 150 × 120, 9.375 × 9.375 tiles, a tile is 16 voxels, a step 3, a person 24 tall): there it must contain more, another kind of part or a quarter more parts (an annex, a fence, fields, a wall, towers), not the same building bigger. It runs with 4 seeds: each one is another building of the same kind.
It is a fortification: merlons (part-battlements) and arrow slits (part-slits) belong to it.

Parts of the seed the program includes with <import file="…"/> (each says what it reads and writes; never use S nor #90-#97):
- <import file="part-battlements"/>: Battlements (part-battlements): a part included with <import file="part-battlements"/> after your walls have risen. On the edge of every flat top of your walls (the union "+": <union symbol="+" values="…"/> in your program wins over this one) it puts merlons of 5 and gaps of 3, 6 high and one thick, regular from every corner (a corner is always a merlon; where two runs meet in the middle of a side the odd cells go to the merlons). Its letters: M the merlons (give M your colour), #90 and #91 its own markers.
- <import file="part-cellar"/>: The cellar (part-cellar): a part one lives in under the ground, included with <import file="part-cellar"/> after your floors have risen and before part-stair, when the request asks for a cellar: the box then has that many voxels under the soil. You mark with D the first layer under the soil, under the floor of the rooms the cellar goes under, before anything else is written there: <all in="h B" out="* D"/> under a plan letter h on the soil, before it rises. D must hold 44 × 14 at least (44 along x) and room beside the stair, and stay 10 voxels back from your front wall: the floor opens over the upper treads (20 × 10 for a cellar of one tile), and one walks between them and the door. It digs the cellar down to the bottom of the box: D is its floor, V its walls, two thick along its edge; from a landing of 5, its stair climbs along its front wall (the side of large y) toward large x by treads of 5 and risers of 3 until your floor, with 5 of floor past its top (a deeper cellar needs a longer room: a tread more for every 3 voxels). Without room under the soil it does nothing. Its letters: D (yours, then the floor of the cellar), V the walls, k the steps (give D, V and k your colours), #90-#93 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one).
- <import file="part-door"/>: The door (part-door): a part one lives in, included with <import file="part-door"/> after your walls have risen. You write the seed of the door with O: at least 11 wide, at the foot of a wall and through its whole thickness, on the layer of the floor, with wall above it. The door rises 30 through the wall (as tall as a person), gets its lintel and its jambs (N) and its dark planks (o). Its letters: O the door and o the planks (yours: give them your colours), N the frame; the union "+" is the letters of your walls (<union symbol="+" values="…"/> in your program wins over this one). The actions that open and close it are yours (<action name="open"> on O and o).
- <import file="part-slits"/>: Arrow slits (part-slits): a part included with <import file="part-slits"/> after part-battlements. Under the middle of every merlon of 5 (M) it opens a slit through the wall (the union "%": the letters of the walls that get slits, <union symbol="%" values="…"/> in your program wins over this one): one wide, 6 high, two cells under the top; regular because the merlons are. Its letter: U the slit (give U your colour); #91, #92 and #94 its own markers.
- <import file="part-stair"/>: The stair (part-stair): a part one lives in, included with <import file="part-stair"/> after your walls, floors and slabs have risen. You mark the strip of the stair with T, with a rule of yours written with symmetry="()": at least 16 long (x) and 10 wide (y), in the air just above a floor (a storey is 32: the stair is twice as high as it is long). The stair takes the first 16 cells from the small-x end of the strip and gives the rest back to the air, climbs toward large x two voxels up for one forward (a body climbs it at every size), opens the slab above those 16 cells (through a slab of any thickness) and is solid under the steps. A body climbs it only in line: leave at least 10 voxels of free floor before the small-x end (it walks onto the first step from there, not from the side) and floor past the 16th cell, where the stair comes out onto the floor above. Its letters: T the strip (yours), k the steps (give k the colour you want), #90, #91 and #92 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one). The door is yours.
- <import file="part-window"/>: Rows of windows (part-window), included after the walls have risen, outside <pieces> and before part-slits: mark with U a band of your walls through their whole thickness, as tall as a window with its sill and lintel (8 to 16), with your wall above and under it. On every straight stretch of a face with air in front and past its ends (a corner, a door) it centres a window 8 wide (9 on an odd stretch), then outward piers of 6 and windows of 8 while 3 of wall stay at the end (on a stretch that runs to the edge of the box, from its free end; none on the faces of an inner corner, a room): the frame N, the sill jutting out by one, the glass G, the wall open behind it. What is left of the band stays U: turn it back to your wall after (<prl in="U" out="W"/>). Give N and G your colours.

The program you wrote:
<!--
  Forte (fort):
  - Mastio centrale (i interno, s scala, K mura, d porta) con dimensioni variabili per seme, due piani abitabili e terrazza merlata
  - Cortile (c cortile, n selciato) che circonda il mastio e si espande nelle taglie maggiori
  - Mura di cinta (W) con camminamento, torri angolari e laterali (t), corpo di guardia sul fronte (G) con strada (r)
  - Nelle taglie maggiori (Huge/Gargantuan): pozzo nel cortile (Q) e fossato esterno (m)
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEisKdcntWGrQmp">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Mastio: larghezza 7..9 celle, profondità 6..7 celle -->
    <all in="[Hi]E" out="*i" symmetry="(x)" steps="3"/>
    <prl in="iE" out="*i" p="0.5" steps="1" symmetry="(x)"/>
    <all in="E/[Hi]" out="i/*" symmetry="()" steps="3"/>
    <all in="[Hi]/E" out="*/i" symmetry="()" steps="2"/>
    <all in="[Hi]E" out="*K"/>
    <all in="KE/*K" out="*K/**"/>

    <!-- Cortile attorno al mastio, poi espanso dove c'è spazio (Huge/Gargantuan) -->
    <all in="KE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*ccc***" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Mura di cinta, torri angolari 2x2 e torri laterali casuali -->
    <all in="cE" out="*W" steps="1"/>
    <all in="WE/*W" out="*W/**"/>
    <all in="EE/EW" out="tt/tt"/>
    <one in="EEE/EWW/EWW" out="***/t**/t**" steps="2"/>

    <!-- Accesso: porta del mastio (d), selciato (n), corpo di guardia (G), strada (r) -->
    <all in="H/i" out="*/p" symmetry="()" steps="1"/>
    <all in="p/i" out="*/p" symmetry="()"/>
    <all in="p/K" out="*/d" symmetry="()" steps="1"/>
    <all in="[dn]/c" out="*/n" symmetry="()"/>
    <all in="[nG]/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="dK" out="*d" symmetry="(x)" steps="1"/>
    <all in="nc" out="*n" symmetry="(x)" steps="1"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl><rule in="p" out="i"/><rule in="H" out="i"/></prl>

    <!-- Scala nel mastio lungo il muro posteriore -->
    <one in="KKKKKKK/Kiiiiii/Kiiiiii" out="*******/***ssss/***ssss" symmetry="()" steps="1"/>

    <!-- Pozzo nel cortile (dove entra un 5x5 di cortile) -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Fossato esterno (solo dove resta terreno oltre le mura) -->
    <all in="cWEEEE" out="**mm**" steps="1"/>
    <all in="mE/*m" out="*m/**"/>

    <map scale="5 5 1" values="BEKWtgfFcnrwOoNGMUkT#20#21#90#91#92#94abdhqsvxyz">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="i" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="K" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="W" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="t" out="xxxxx/xxxxx/xxxxx/xxxxx/xxxxx"/>
      <rule in="G" out="yyyyy/yyyyy/yyyyy/yyyyy/yyyyy"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="m" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="Q" out="qqqqq/qwwwq/qwwwq/qwwwq/qqqqq"/>

      <!-- B. Altezze: colonne dal basso verso l'alto -->
      <!-- Pozzo (6 voxel) -->
      <all in="B q" out="q W" steps="6"/>
      <prl in="q" out="W"/>

      <!-- Mura di cinta W (28 voxel) -->
      <all in="B b" out="b W" steps="28"/>
      <prl in="b" out="W"/>

      <!-- Corpo di guardia g (38 voxel) con seme porta O a z=0 -->
      <all in="B y" out="y O" steps="1"/>
      <all in="B y" out="y g" steps="37"/>
      <prl in="y" out="g"/>

      <!-- Torri t (44 voxel) -->
      <all in="B x" out="x t" steps="44"/>
      <prl in="x" out="t"/>

      <!-- Mura del mastio K (64 voxel) con due fasce finestre U -->
      <all in="B a" out="a K" steps="10"/>
      <all in="B a" out="a U" steps="12"/>
      <all in="B a" out="a K" steps="20"/>
      <all in="B a" out="a U" steps="12"/>
      <all in="B a" out="a K" steps="10"/>
      <prl in="a" out="K"/>

      <!-- Porta del mastio d: seme O a z=0, poi muro K (64 voxel) -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d K" steps="41"/>
      <all in="B d" out="d U" steps="12"/>
      <all in="B d" out="d K" steps="10"/>
      <prl in="d" out="K"/>

      <!-- Interno del mastio: due piani (z=0 pavimento f, z=32 solaio F, z=64 terrazza F) -->
      <all steps="1">
        <rule in="B h" out="h f"/>
        <rule in="B s" out="s f"/>
      </all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B h" out="h B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1">
        <rule in="B h" out="h F"/>
        <rule in="B s" out="s F"/>
      </all>
      <all steps="31">
        <rule in="B h" out="h B"/>
        <rule in="B s" out="s B"/>
      </all>
      <prl>
        <rule in="h" out="F"/>
        <rule in="s" out="F"/>
      </prl>

      <!-- C. Scala reale: porte, scala, finestre, merli, feritoie -->
      <union symbol="+" values="KWgt"/>
      <union symbol="=" values="fF"/>
      <union symbol="%" values="KWgt"/>

      <import file="part-door"/>
      <import file="part-stair"/>
      <import file="part-window"/>
      <prl in="U" out="K"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>

      <!-- Camino sul tetto del mastio -->
      <one in="B B F" out="* v *" steps="1" symmetry="()"/>
      <all in="B v" out="v N" steps="7"/>
      <prl in="v" out="N"/>
    </map>
  </map>

  <color symbol="E" value="7b9a52" hidden="True" name="terreno"/>
  <color symbol="K" value="a69f92" name="mura del mastio"/>
  <color symbol="W" value="8a857c" name="mura di cinta"/>
  <color symbol="t" value="757068" area="tower" name="torre"/>
  <color symbol="g" value="807a70" name="corpo di guardia"/>
  <color symbol="f" value="b89368" area="keep" name="pavimento del mastio"/>
  <color symbol="F" value="9c968b" area="keep" name="solaio del mastio"/>
  <color symbol="c" value="8f9e6b" area="courtyard" name="cortile"/>
  <color symbol="n" value="b5ad9c" area="courtyard" name="selciato"/>
  <color symbol="r" value="c4b087" name="strada"/>
  <color symbol="w" value="467da6" name="acqua"/>
  <color symbol="O" value="6e4726" name="porta"/>
  <color symbol="o" value="4d3018" name="assi della porta"/>
  <color symbol="N" value="5c5750" name="cornice in pietra"/>
  <color symbol="G" value="9ec5d6" name="vetro"/>
  <color symbol="M" value="9e988c" name="merli"/>
  <color symbol="U" value="383532" name="feritoia"/>
  <color symbol="k" value="9e7348" name="gradini"/>
  <color symbol="#20" value="6e4726" hidden="True" name="porta aperta"/>
  <color symbol="#21" value="4d3018" hidden="True" name="assi aperte"/>

  <action name="open" label="Apri la porta">
    <all>
      <rule in="O" out="#20"/>
      <rule in="o" out="#21"/>
    </all>
  </action>
  <action name="close" label="Chiudi la porta">
    <all>
      <rule in="#20" out="O"/>
      <rule in="#21" out="o"/>
    </all>
  </action>
</sequence>
It does not pass: taglia Grande, seme 1: stanza: la più grande in cui si sta in piedi ha il lato di 19 voxel (1,19 caselle), una stanza ne vuole almeno 28 (1,75) a ogni taglia: se l'area è piccola fai meno parti, non più piccole — the largest square of covered floor where a body stands (the body counted), under a ceiling at least a storey up
What the game made of it, in text:
### Seed 1 at large: grid 100×100×80, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, K mura del mastio, c cortile, n selciato, t torre, W mura di cinta, G vetro, r strada, g corpo di guardia, f pavimento del mastio, F solaio del mastio, O porta, o assi della porta, N cornice in pietra, M merli, U feritoia, k gradini
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEttMMMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEttMMMEE
EEEtttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEtttttEE
EEEtttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEttttEEE
EEEttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttMEE
EEEttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttMEE
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEWWWcccccMMKKMMKKMMKKKKMMKKMMKKMMMcccccWWEEEEE
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKccccccWWEEEEE
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKccccccWWEEEEE
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE
EEEEEWWWccccNKKFFFFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEWWWccccNKKFFFFFFFFFFFFFFFFFFFFKKNcccccWWEEEEE
EEEEEWWWccccNKKFFFFFFFFFFFFFFFFFFFFKKNcccccWWEEEEE
EEEEEWWWccccNKKFFFFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKccccccWWEEEEE
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKccccccWWEEEEE
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE
EEEEEWWWccccccccNNNNcccNNNNnnnNNNNNNcccccccWWEEEEE
EEEEEWWWcccccccccccccccnnnnnnncccccccccccccWWEEEEE
EEEEEWWWcccccccccccccccnnnnnnncccccccccccccWWEEEEE
EEEEEWWWcccccccccccccccnnnnnnncccccccccccccWWEEEEE
EEEEEWWWcccccccccccccccnnnnnnncccccccccccccWWEEEEE
EEEMMttMWWWWWWWWWWWWWWNMgMggMMNWWWWWWWWWWWWttMMMEE
EEEtttttWWWWWWWWWWWWWWNgggggggNWWWWWWWWWWWWtttttEE
EEEtttttWWWWWWWWWWWWWWNMrMgrMMEWWWWWWWWWWWWttttEEE
EEEttttMEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEttttMEE
EEEttttMEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEttttMEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00mmkmmm0000000000000000000000000000000000mmkmmm00
00kkkkkk0000000000000000000000000000000000mkkkkk00
00mkkkkmccccccccccccccccccccccccccccccccccmkkkkm00
00mkkkkmcccccccccccccccccccccccccccccccccckkkkkm00
00mmkmmmccccccccccccccccccccccccccccccccccmmmkmm00
00000ccc0000000000000000000000000000000000ccc00000
00000ccc0000000000000000000000000000000000ccc00000
00000ccc0000000000000000000000000000000000ccc00000
00000ccc0000000000000000000000000000000000ccc00000
00000ccc00000000jjjj000jjjj000jjjj00000000ccc00000
00000ccc0000vvvsvvvsvvvsvvsvvvsvvvsvvv0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000ssssssssssssssssssssssssss0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000ssssssssssssssssssssssssss0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000ssssssssssssssssssssssssss0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000ssssssssssssssssssssssssss0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000vssssssssssssssssssssssssv0000ccc00000
00000ccc0000vvvsvvvsvvvsvvsvvvsvvvsvvv0000ccc00000
00000ccc00000004jjjj000jjjj000jjjj44000000ccc00000
00000ccc0000000000000000000000000000000000ccc00000
00000ccc0000000000000000000000000000000000ccc00000
00000ccc0000000000000000000000000000000000ccc00000
00000ccc0000000000000000000000000000000000ccc00000
00mmmkmmcccccccccccccckkkkhkkkccccccccccccmmkmmm00
00mkkkkkcccccccccccccckhhhhhhkcccccccccccckkkkkk00
00mkkkkmcccccccccccccckkkkhkkkccccccccccccmkkkkm00
00kkkkkm0000000000000000000000000000000000mkkkkm00
00mmkmmm0000000000000000000000000000000000mmkmmm00
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
```
Front (looking from the front; the sky at the top):
```
.............MM..MM..MM....MM..MM..MM.............
............MMM.MMM.MMM.MM.MMM.MMM.MMM............
............MMM.MMM.MMM.MM.MMM.MMM.MMM............
............KKKKKKKKKKKKKKKKKKKKKKKKKK............
............KKKKKKKKKKKKKKKKKKKKKKKKKK............
............KKKKKKKKKKKKKKKKUKKKUKKKUK............
............KKKKKKKKKKKKKKKKUKKKUKKKUK............
............KKKKKKKKKKKKKKKKKKKKKKKKKK............
............KKKKKKKKKKKKKKKKKKKKKKKKKK............
............KKKKNGGNKKKNGGNKKKNGGNKKKK............
...MMMM.....KKKKNGGGKKKNGGGKKKNGGGKKKK.....MMMM...
..MMMMMM....KKKKNGGGKKKNGGGKKKNGGGKKKK....MMMMMM..
..MMMMMM....KKKKNGGGKKKNGGGKKKNGGGKKKK....MMMMMM..
..tttttt....KKKKNGGGKKKMGMGKMMNGGGKKKK....tttttt..
..tttttt....KKKKNNNNKKKMMMNKMMNNNNKKKK....tttttt..
..ttttUt....KKKKKKKKKKKMKMKKMMKKKKKKKK....ttttUt..
..ttttUt....KKKKKKKKKKKgggggggKKKKKKKK....ttttUt..
..tttttt....KKKKKKKKKKKgggggggKKKKKKKK....tttttt..
..tttttt....KKKKKKKKKKKgggggggKKKKKKKK....tttttt..
..tttttt....KKKKKKKKKKKgggggggKKKKKKKK....tttttt..
..tttttt....KKKKKKKKKKKNNNNNNNKKKKKKKK....tttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWtttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
```
Right side (looking from the right):
```
...............MM..MM..M..M..MM..MM...............
...............MMM.MMM.MMMM.MMM.MMM...............
...............MMM.MMM.MMMM.MMM.MMM...............
...............KKKKKKKKKKKKKKKKKKKK...............
...............KKKKKKKKKKKKKKKKKKKK...............
...............KUKKKUKKKKKKKKKKKKKK...............
...............KUKKKUKKKKKKKKKKKKKK...............
...............KKKKKKKKKKKKKKKKKKKK...............
...............KKKKKKKKKKKKKKKKKKKK...............
...............KKKKKKKKNGGNKKKKKKKK...............
.....MMMMM.....KKKKKKKKNGGGKKKKKKKK.....MMMMM.....
.....MMMMM.....KKKKKKKKNGGGKKKKKKKK.....MMMMM.....
.....MMMMM.....KKKKKKKKNGGGKKKKKKKK.....MMMMM.....
.....ttttt.....KKKKKKKKNGGGKKKKKKKK.....ttttt.....
.....ttttt.....KKKKKKKKNNNNKKKKKKKK.....ttttt.....
.....tUttt.....KKKKKKKKKKKKKKKKKKKK.....ttttt.....
.....tUttt.....KKKKKKKKKKKKKKKKKKKK.....ttttt.....
.....ttttt.....KKKKKKKKKKKKKKKKKKKK.....ttttt.....
.....ttttt.....KKKKKKKKKKKKKKKKKKKK.....ttttt.....
.....ttttt.....KKKKKKKKKKKKKKKKKKKK.....ttttt.....
.....ttttt.....KKKKKKKKKKKKKKKKKKKK.....ttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
```
Cut at z=11 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
..................................................
..................................................
..tttttt..................................tttttt..
..tttttt..................................tttttt..
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttt..
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt..
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW....KKKKNGGGKKKNGGGKKKNGGGKKKK....WWW.....
.....WWW....KKKKK..KKKKK..KKKKK..KKKKK....WWW.....
.....WWW....KKKK....KKKkkkkKKK....KKKK....WWW.....
.....WWW....KKK.......kkkkkk.......KKK....WWW.....
.....WWW....KKK.......kkkkkk.......KKK....WWW.....
.....WWW....KKK.......kkkkkk.......KKK....WWW.....
.....WWW....KKK.......kkkkkk.......KKK....WWW.....
.....WWW....KKK........kkkkk.......KKK....WWW.....
.....WWW....NKK....................KKN....WWW.....
.....WWW....G........................G....WWW.....
.....WWW....G........................G....WWW.....
.....WWW....GKK....................KKG....WWW.....
.....WWW....KKK....................KKK....WWW.....
.....WWW....KKK....................KKK....WWW.....
.....WWW....KKK....................KKK....WWW.....
.....WWW....KKK....................KKK....WWW.....
.....WWW....KKK....................KKK....WWW.....
.....WWW....KKKK...KKKKoooooooKK...KKK....WWW.....
.....WWW....KKKK...KKKKoooooooKK...KKK....WWW.....
.....WWW....KKKKGGGKKKKoooooooKKGGGKKK....WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWttttt..
..ttttttWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWtttttt..
..tttttt..................................tttttt..
..tttttt..................................tttttt..
..................................................
..................................................
..................................................
..................................................
..................................................
```
Cut at z=43 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
..................................................
..................................................
..tttttt..................................tttttt..
..tttttt..................................tttttt..
..tttttt..................................tttttt..
..tttttt..................................tttttt..
..tttttt..................................tttttt..
..................................................
..................................................
..................................................
..................................................
..................................................
............KKKKNGGGKKKNGGGKKKNGGGKKKK............
............KKKKK..KKKKK..KKKKK..KKKKK............
............KKKK....KKK....KKK....KKKK............
............KKK....................KKK............
............KKK....................KKK............
............KKK....................KKK............
............KKK....................KKK............
............KKK....................KKK............
............NKK....................KKN............
............G........................G............
............G........................G............
............GKK....................KKG............
............KKK....................KKK............
............KKK....................KKK............
............KKK....................KKK............
............KKK....................KKK............
............KKK....................KKK............
............KKKK....KKK....KKK....KKKK............
............KKKKK..KKKKK..KKKKK..KKKKK............
............KKKKKGGKKKKKGGKKKKKGGKKKKK............
..................................................
..................................................
..................................................
..................................................
..................................................
..tttttt..............MM.M..MM............tttttt..
..tttttt..............M......M............tttttt..
..tttttt...............M.M..MM............tttttt..
..tttttt..................................tttttt..
..tttttt..................................tttttt..
..................................................
..................................................
..................................................
..................................................
..................................................
```
Cut at z=75 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
```
### Seed 2: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEMMttMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEMMttMEE   00mmmkmm0000000000000000000000000000000000mmmkmm00
EEEttttMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEtttttEE   00mkkkkm0000000000000000000000000000000000kkkkkk00
EEEttttMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEttttEEE   00mkkkkmccccccccccccccccccccccccccccccccccmkkkkm00
EEEtttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttMEE   00kkkkkkccccccccccccccccccccccccccccccccccmkkkkm00
EEEttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttMEE   00mmmkmmccccccccccccccccccccccccccccccccccmmmkmm00
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE   00000ccc0000000000000000000000000000000000ccc00000
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE   00000ccc0000000000000000000000000000000000ccc00000
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE   00000ccc0000000000000000000000000000000000ccc00000
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE   00000ccc0000000000000000000000000000000000ccc00000
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE   00000ccc00000000jjjj000jjjj000jjjj00000000ccc00000
EEEEEWWWcccccMMKKMMKKMMKKKKMMKKMMKKMMMcccccWWEEEEE   00000ccc0000vvvsvvvsvvvsvvsvvvsvvvsvvv0000ccc00000
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKccccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   00000ccc0000ssssssssssssssssssssssssss0000ccc00000
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKccccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   00000ccc0000ssssssssssssssssssssssssss0000ccc00000
EEEEEWWWccccNKKFFFFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWccccNKKFFFFFFFFFFFFFFFFFFFFKKNcccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWccccNKKFFFFFFFFFFFFFFFFFFFFKKNcccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWccccNKKFFFFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   00000ccc0000ssssssssssssssssssssssssss0000ccc00000
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKccccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   00000ccc0000vssssssswssssssssssssssssv0000ccc00000
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   00000ccc0000ssssssssssssssssssssssssss0000ccc00000
EEEEEWWWcccccKKFFFFFFFFFFFFFFFFFFFFKKccccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   00000ccc0000vssssssssssssssssssssssssv0000ccc00000
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   00000ccc0000vvvsvvvsvvvsvvsvvvsvvvsvvv0000ccc00000
EEEEEWWWccccccccNNNNcccNNNNnnnNNNNNNcccccccWWEEEEE   00000ccc00000004jjjj000jjjj000jjjj44000000ccc00000
EEEEEWWWcccccccccccccccnnnnnnncccccccccccccWWEEEEE   00000ccc0000000000000000000000000000000000ccc00000
EEEEEWWWcccccccccccccccnnnnnnncccccccccccccWWEEEEE   00000ccc0000000000000000000000000000000000ccc00000
EEEEEWWWcccccccccccccccnnnnnnncccccccccccccWWEEEEE   00000ccc0000000000000000000000000000000000ccc00000
EEEEEWWWcccccccccccccccnnnnnnncccccccccccccWWEEEEE   00000ccc0000000000000000000000000000000000ccc00000
EEEttMMMWWWWWWWWWWWWWWNMMggMgMNWWWWWWWWWWWWMMttMEE   00mmkmmmcccccccccccccckkkhkkkkccccccccccccmmmkmm00
EEEttttMWWWWWWWWWWWWWWNgggggggNWWWWWWWWWWWWttttMEE   00kkkkkmcccccccccccccckhhhhhhkccccccccccccmkkkkm00
EEEttttMWWWWWWWWWWWWWWNMrMgrMMEWWWWWWWWWWWWttttEEE   00mkkkkmcccccccccccccckkkkhkkkccccccccccccmkkkkm00
EEEtttttEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEtttttEE   00mkkkkk0000000000000000000000000000000000kkkkkk00
EEEttttMEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEttttMEE   00mmkmmm0000000000000000000000000000000000mmmkmm00
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
### Seed 3: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEMttMMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEttMMMEE   00000mkmmm00000000000000000000000000000000mmkmmm00
EEEEEtttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEttttMEE   00000kkkkm00000000000000000000000000000000kkkkkm00
EEEEEtttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEttttEEE   00000mkkkmccccccccccccccccccccccccccccccccmkkkkm00
EEEEEMttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEE   00000mkkkkccccccccccccccccccccccccccccccccmkkkkk00
EEEEEMtttMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttMEE   00000mkmmmccccccccccccccccccccccccccccccccmmmkmm00
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE   0000000ccc0000000jjjj000jjjjj00jjjjj000000ccc00000
EEEEEEEEWWcccccMMKKMMKKMMKKMMKKMMKKMMMcccccWWEEEEE   0000000ccc00000vvvsvvvsvvvsvvvsvvvsvvv0000ccc00000
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKKKKKKKKKKKKKKKKKKKKccccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc00000sssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKccccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc00000sssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc0000jvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKNcccccWWEEEEE   0000000ccc0000jvssssssssssssssssswsssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKNcccccWWEEEEE   0000000ccc0000jvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc0000jvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc00000sssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKccccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc00000sssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKccccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   0000000ccc00000vvvsvvvsvvvsvvvsvvvsvvv0000ccc00000
EEEEEEEEWWcccccccNNNNccnNNNNnnccNNNNcccccccWWEEEEE   0000000ccc0000004jjjj000jjjjj00jjjjj000000ccc00000
EEEEEEEEWWcccccccccccccnnnnnnncccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEEEEWWcccccccccccccnnnnnnncccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEEEEWWcccccccccccccnnnnnnncccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEEEEWWcccccccccccccnnnnnnncccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEMMttMWWWWWWWWWWWWNMgMggMMNWWWWWWWWWWWWMMttMEE   00000mmmkmcccccccccccckkkkhkkkccccccccccccmmmkmm00
EEEEEtttttWWWWWWWWWWWWNgggggggNWWWWWWWWWWWWtttttEE   00000kkkkmcccccccccccckhhhhhhkcccccccccccckkkkkk00
EEEEEtttttWWWWWWWWWWWWNMrMgrMMEWWWWWWWWWWWWttttEEE   00000mkkkmcccccccccccckkkkhkkkccccccccccccmkkkkm00
EEEEEMttttEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEttttMEE   00000mkkkk00000000000000000000000000000000mkkkkm00
EEEEEMtttMEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEttttMEE   00000mkmmm00000000000000000000000000000000mmmkmm00
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
How much the plans of the seeds differ: 0.14 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 100×100×80, 164 nodi, 629 passi, finito in 509 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Honey, E=terreno (marcatore), i=indigo, s=slate, K=mura del mastio, d=dead, dark, c=cortile, n=selciato, t=torre, W=mura di cinta, G=vetro, r=strada, p=purple, g=corpo di guardia, f=pavimento del mastio, F=solaio del mastio, O=porta, o=assi della porta, N=cornice in pietra, M=merli, U=feritoia, k=gradini, T=Teal (marcatore), #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), #94=porta di prova, a=alive, gray, b=black, h=honey, v=olive, x=x, y=yellow, #93=terreno di prova (marcatore), #95=solaio di prova, #96=pavimento di prova, #97=? (marcatore).
Alla fine: K 43039, W 35235, t 17340, o 4260, E 3875, k 2720, F 2240, U 2118, c 2050, M 1416, N 1291, f 1200, G 910, g 486, O 240, r 225, n 150.
  #3 map scala 1/5 1/5 1: ×1, 400 celle x0-19 y0-19 z0-79, passi 1
#4-31 all×22, prl×2, one×1: 273 celle x1-18 y2-19 z0, passi 2-34
   #36 map scala 5 5 1: ×1, 10000 celle x0-99 y0-99 z0-79, passi 35
   #39 all . b → b W passi=28: ×28, 68600 celle x10-89 y15-84 z0-28, passi 36-63, b→W 34300, .→b 34300
#40-43 prl×2, all×2: 7000 celle x10-89 y15-84 z0-38, passi 64-103
   #44 all . x → x t passi=44: ×44, 35200 celle x5-94 y10-89 z0-44, passi 104-147, x→t 17600, .→x 17600
#45-46 prl×1, all×1: 14900 celle x5-94 y10-89 z0-44, passi 148-158
   #47 all . a → a U passi=12: ×12, 17400 celle x25-74 y30-69 z10-22, passi 159-170, a→U 8700, .→a 8700
   #48 all . a → a K passi=20: ×20, 29000 celle x25-74 y30-69 z22-42, passi 171-190, a→K 14500, .→a 14500
   #49 all . a → a U passi=12: ×12, 17400 celle x25-74 y30-69 z42-54, passi 191-202, a→U 8700, .→a 8700
#50-58 all×7, prl×2: 27700 celle x25-74 y30-69 z0-64, passi 203-280
   #59 all . h → h . passi=31: ×31, 62000 celle x30-69 y35-64 z1-32, passi 281-311, h→. 31000, .→h 31000
#60-61 all×2: 14400 celle x30-69 y35-64 z2-33, passi 312-342
   #62 all . h → h . (+1) passi=31: ×31, 74400 celle x30-69 y35-64 z33-64, passi 343-373, h→. 31000, .→h 31000, s→. 6200, .→s 6200
     r1 . h → h . ×31000; r2 . s → s . ×6200
#63-94 prl×2, all×9: 15770 celle x30-69 y35-84 z0-64, passi 374-454
#95-112 prl×3, all×5: 15106 celle x24-75 y29-70 z1-53, passi 455-505
#113-136 prl×11, all×10: 19289 celle x24-75 y29-70 z10-53, passi 506-580
#137-164 prl×4, all×8, one×1: 19050 celle x5-94 y10-89 z10-70, passi 581-627
Senza effetto (non hanno mai cambiato una cella):
#14 all cEEEEEE → *ccc*** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#15 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#19 one EEE/EWW/EWW → ***/t**/t** passi=2: le celle cercate c'erano, ma mai disposte come nel pattern
#32 one ccccc/ccccc/ccccc/ccccc/ccccc → *****/*****/**Q**/*****/***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#33 all cWEEEE → **mm** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#34 all mE/*m → *m/**: in quel momento nella griglia non c'erano celle "m"
#37 all . q → q W passi=6: in quel momento nella griglia non c'erano celle "q"
#38 prl q → W: in quel momento nella griglia non c'erano celle "q"
#64 all S#93 → *S passi=20: in quel momento nella griglia non c'erano celle "S", ""
#65 all S/#93 → */S passi=1: in quel momento nella griglia non c'erano celle "S", ""
#66 all . S → S * passi=39: in quel momento nella griglia non c'erano celle "S"
#67 one #93#93#93#93#93#93#93#93#93#93#93#93#93/SSSSSSS… → *************/*OOOOOOOOOOO*/*OOOOOOOOOOO* passi=1: in quel momento nella griglia non c'erano celle "", "S"
… e altri 44
Fix it and answer with the whole program.

## Risposta

<!--
  Forte (fort):
  - Mastio centrale (i interno, s scala, K mura, d porta) con stanza ampia (almeno 30x30 voxel liberi davanti alla scala), due piani abitabili e terrazza merlata
  - Cortile (c cortile, n selciato) attorno al mastio, che si espande nelle taglie maggiori (Huge/Gargantuan)
  - Mura di cinta (W) con torri angolari e torri laterali casuali (t), corpo di guardia sul fronte (G) con strada (r)
  - Nelle taglie maggiori (Huge/Gargantuan): pozzo nel cortile (Q) e fossato esterno (m)
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEisKdcntWGrQmp">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Mastio: profondità 8..9 celle (40..45 voxel), larghezza 7 celle (35 voxel) -->
    <all in="E/[Hi]" out="i/*" symmetry="()" steps="4"/>
    <all in="[Hi]/E" out="*/i" symmetry="()" steps="3"/>
    <prl in="E/i" out="i/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hi]E" out="*i" symmetry="(x)" steps="3"/>
    <all in="[Hi]E" out="*K"/>
    <all in="KE/*K" out="*K/**"/>

    <!-- Cortile attorno al mastio, poi espanso dove c'è spazio (Huge/Gargantuan) -->
    <all in="KE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Mura di cinta, torri angolari 2x2 e torri laterali casuali -->
    <all in="cE" out="*W" steps="1"/>
    <all in="WE/*W" out="*W/**"/>
    <all in="EE/EW" out="tt/tt"/>
    <one in="EE/EW/EW/EE" out="**/tt/tt/**" steps="2"/>

    <!-- Accesso: porta del mastio (d), selciato (n), corpo di guardia (G), strada (r) -->
    <all in="H/i" out="*/p" symmetry="()" steps="1"/>
    <all in="p/i" out="*/p" symmetry="()"/>
    <all in="p/K" out="*/d" symmetry="()" steps="1"/>
    <all in="[dn]/c" out="*/n" symmetry="()"/>
    <all in="[nG]/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="dK" out="*d" symmetry="(x)" steps="1"/>
    <all in="nc" out="*n" symmetry="(x)" steps="1"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl><rule in="p" out="i"/><rule in="H" out="i"/></prl>

    <!-- Scala nel mastio lungo il muro posteriore -->
    <one in="KKKKKKK/Kiiiiii/Kiiiiii" out="*******/***ssss/***ssss" symmetry="()" steps="1"/>

    <!-- Pozzo nel cortile (dove entra un 5x5 di cortile) -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Fossato esterno (solo dove resta terreno oltre le mura) -->
    <all in="cWEEE" out="**mm*" steps="1"/>
    <all in="mE/*m" out="*m/**"/>

    <map scale="5 5 1" values="BEKWtgfFcnrwOoNGMUkT#20#21#90#91#92#94abdhqsvxyz">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="i" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="K" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="W" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="t" out="xxxxx/xxxxx/xxxxx/xxxxx/xxxxx"/>
      <rule in="G" out="yyyyy/yyyyy/yyyyy/yyyyy/yyyyy"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="m" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="Q" out="qqqqq/qwwwq/qwwwq/qwwwq/qqqqq"/>

      <!-- B. Altezze: colonne dal basso verso l'alto -->
      <!-- Pozzo (6 voxel) -->
      <all in="B q" out="q W" steps="6"/>
      <prl in="q" out="W"/>

      <!-- Mura di cinta W (28 voxel) -->
      <all in="B b" out="b W" steps="28"/>
      <prl in="b" out="W"/>

      <!-- Corpo di guardia g (38 voxel) con seme porta O a z=0 -->
      <all in="B y" out="y O" steps="1"/>
      <all in="B y" out="y g" steps="37"/>
      <prl in="y" out="g"/>

      <!-- Torri t (44 voxel) -->
      <all in="B x" out="x t" steps="44"/>
      <prl in="x" out="t"/>

      <!-- Mura del mastio K (64 voxel) con due fasce finestre U -->
      <all in="B a" out="a K" steps="10"/>
      <all in="B a" out="a U" steps="12"/>
      <all in="B a" out="a K" steps="20"/>
      <all in="B a" out="a U" steps="12"/>
      <all in="B a" out="a K" steps="10"/>
      <prl in="a" out="K"/>

      <!-- Porta del mastio d: seme O a z=0, poi muro K (64 voxel) -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d K" steps="41"/>
      <all in="B d" out="d U" steps="12"/>
      <all in="B d" out="d K" steps="10"/>
      <prl in="d" out="K"/>

      <!-- Interno del mastio: due piani (z=0 pavimento f, z=32 solaio F, z=64 terrazza F) -->
      <all steps="1">
        <rule in="B h" out="h f"/>
        <rule in="B s" out="s f"/>
      </all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B h" out="h B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1">
        <rule in="B h" out="h F"/>
        <rule in="B s" out="s F"/>
      </all>
      <all steps="31">
        <rule in="B h" out="h B"/>
        <rule in="B s" out="s B"/>
      </all>
      <prl>
        <rule in="h" out="F"/>
        <rule in="s" out="F"/>
      </prl>

      <!-- C. Scala reale: porte, scala, finestre, merli, feritoie -->
      <union symbol="+" values="KWgt"/>
      <union symbol="=" values="fF"/>
      <union symbol="%" values="KWgt"/>

      <import file="part-door"/>
      <import file="part-stair"/>
      <import file="part-window"/>
      <prl in="U" out="K"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>

      <!-- Camino sul tetto del mastio -->
      <one in="B B F" out="* v *" steps="1" symmetry="()"/>
      <all in="B v" out="v N" steps="7"/>
      <prl in="v" out="N"/>
    </map>
  </map>

  <color symbol="E" value="7b9a52" hidden="True" name="terreno"/>
  <color symbol="K" value="a69f92" name="mura del mastio"/>
  <color symbol="W" value="8a857c" name="mura di cinta"/>
  <color symbol="t" value="757068" area="tower" name="torre"/>
  <color symbol="g" value="807a70" name="corpo di guardia"/>
  <color symbol="f" value="b89368" area="keep" name="pavimento del mastio"/>
  <color symbol="F" value="9c968b" area="keep" name="solaio del mastio"/>
  <color symbol="c" value="8f9e6b" area="courtyard" name="cortile"/>
  <color symbol="n" value="b5ad9c" area="courtyard" name="selciato"/>
  <color symbol="r" value="c4b087" name="strada"/>
  <color symbol="w" value="467da6" name="acqua"/>
  <color symbol="O" value="6e4726" name="porta"/>
  <color symbol="o" value="4d3018" name="assi della porta"/>
  <color symbol="N" value="5c5750" name="cornice in pietra"/>
  <color symbol="G" value="9ec5d6" name="vetro"/>
  <color symbol="M" value="9e988c" name="merli"/>
  <color symbol="U" value="383532" name="feritoia"/>
  <color symbol="k" value="9e7348" name="gradini"/>
  <color symbol="#20" value="6e4726" hidden="True" name="porta aperta"/>
  <color symbol="#21" value="4d3018" hidden="True" name="assi aperte"/>

  <action name="open" label="Apri la porta">
    <all>
      <rule in="O" out="#20"/>
      <rule in="o" out="#21"/>
    </all>
  </action>
  <action name="close" label="Chiudi la porta">
    <all>
      <rule in="#20" out="O"/>
      <rule in="#21" out="o"/>
    </all>
  </action>
</sequence>
