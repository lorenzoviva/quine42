# model.sculpt · gemini-4-neon · 36 s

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
It does not pass: varietà: alla taglia Enorme 17 tipi di parti e 135 parti, alla Grande 17 e 131: in un'area più grande entra di più (annessi, recinti, campi, mura, torri: un tipo nuovo, o almeno 164 parti), non lo stesso edificio più grande — what the larger size contains against the smaller: the kinds of parts (letters with a piece of 8 voxels or more) and the pieces
What the game made of it, in text:
### Seed 1 at huge: grid 100×100×80, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, K mura del mastio, c cortile, n selciato, t torre, W mura di cinta, G vetro, r strada, g corpo di guardia, f pavimento del mastio, F solaio del mastio, w acqua, O porta, o assi della porta, N cornice in pietra, M merli, U feritoia, k gradini
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEMttttEEEEE
EEEEEEEEtttttEEEEEEEEEEEEEEEEEEEEEEEEEEEMttttEEEEE
EEEEEEEEttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEEEEE
EEEEEEEEttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEEEEE
EEEEEEEwwtMMWWWWWWWWWWWWWWWWWWWWWWWWWWWWMMMtMEEEEE
EEEEEwwwwwWWWcccccccccccccccccccccccccccWWWwwwwwEE
EEEEEwwwwwWWWcccccccccccccccccccccccccccWWWwwwwwEE
EEEEEwwwwwWWWccMMKKMMKKMMKKMMKKMMKKMMMccWWWwwwwwEE
EEEEEwwwwwWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWwwwwwEE
EEEEEwwwwwWWWccKKKKKKKKKKKKKKKKKKKKKKcccWWWwwwwwEE
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWwwwwwEE
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKcccWWWwwwwwEE
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWwwwwwEE
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWwwwwwEE
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWwwwwwEE
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKcccWWWwwwwwEE
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE
EEEEEwwwwwWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWwwwwwEE
EEEEEwwwwwWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWwwwwwEE
EEEEEwwwwwWWWccMMNKMMcKMMNKMMnKMMNKMMcccWWWwwwwwEE
EEEEEwwwwwWWWccccccccccnnnnnnnccccccccccWWWwwwwwEE
EEEEEwwwwwWWWccccccccccnnnnnnnccccccccccWWWwwwwwEE
EEEEEEEEttMMMWWWWWWWWWNMMggMgMNWWWWWWWWWMMttMEEEEE
EEEEEEEEtttttWWWWWWWWWNgggggggNWWWWWWWWWMttttEEEEE
EEEEEEEEtttttWWWWWWWWWNMrMgrMMwWWWWWWWWWtttttEEEEE
EEEEEEEEttttMwwwwwwwwwwrrrrrrrwwwwwwwwwwtttttEEEEE
EEEEEEEEttttMwwwwwwwwwwrrrrrrrwwwwwwwwwwMtttMEEEEE
EEEEEEEEEEEEEwwwwwwwwwwrrrrrrrwwwwwwwwwwEEEEEEEEEE
EEEEEEEEEEEEEwwwwwwwwwwrrrrrrrwwwwwwwwwwEEEEEEEEEE
EEEEEEEEEEEEEwwwwwwwwwrrrrrrrrwwwwwwwwwwEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
0000000mmmkmm000000000000000000000000000mmmkm00000
0000000mkkkkm000000000000000000000000000mkkkm00000
0000000mkkkkk000000000000000000000000000mkkkk00000
0000000kkkkkmccccccccccccccccccccccccccckkkkm00000
0000000mkkkkmcccccccccccccccccccccccccccmkkkm00000
0000000mmkmmmcccccccccccccccccccccccccccmmmkm00000
0000000000ccc000000000000000000000000000ccc0000000
0000000000ccc0000jjjj000jjjjj00jjjjj0000ccc0000000
0000000000ccc00vvvsvvvsvvvsvvvsvvvsvvv00ccc0000000
0000000000ccc00vsssssssssssssssssssssv00ccc0000000
0000000000ccc00vsssssssssssssssssssssv00ccc0000000
0000000000ccc00sssssssssssssssssssssss00ccc0000000
0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
0000000000ccc0jsssssssssssssssssssssss00ccc0000000
0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
0000000000ccc00vsssssssssssssssssssssv00ccc0000000
0000000000ccc00vsswssssssssssssssssssv00ccc0000000
0000000000ccc0jsssssssssssssssssssssss00ccc0000000
0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
0000000000ccc00sssssssssssssssssssssss00ccc0000000
0000000000ccc00vsssssssssssssssssssssv00ccc0000000
0000000000ccc00vsssssssssssssssssssssv00ccc0000000
0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
0000000000ccc0jsssssssssssssssssssssss00ccc0000000
0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
0000000000ccc00vsssssssssssssssssssssv00ccc0000000
0000000000ccc00sssssssssssssssssssssss00ccc0000000
0000000000ccc00vsssssssssssssssssssssv00ccc0000000
0000000000ccc00vsssssssssssssssssssssv00ccc0000000
0000000000ccc00vvvsvvvsvvvsvvvsvvvsvvv00ccc0000000
0000000000ccc000000000000000000000000000ccc0000000
0000000000ccc000000000000000000000000000ccc0000000
0000000mmkmmmccccccccckkkhkkkkccccccccccmmmkm00000
0000000mkkkkkccccccccckhhhhhhkccccccccccmkkkk00000
0000000mkkkkmccccccccckkkkhkkkccccccccccmkkkm00000
0000000kkkkkm000000000000000000000000000kkkkm00000
0000000mmmkmm000000000000000000000000000mmmkm00000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
```
Front (looking from the front; the sky at the top):
```
...............MM.NMM..MM..MM..MM..MM.............
...............MMMNMMM.MMM.MMM.MMM.MMM............
...............MMMNMMM.MMM.MMM.MMM.MMM............
...............KKKKKKKKKKKKKKKKKKKKKKK............
...............KKKKKKKKKKKKKKKKKKKKKKK............
...............KUKKKUKKKUKKKUKKKUKKKUK............
...............KUKKKUKKKUKKKUKKKUKKKUK............
...............KKKKKKKKKKKKKKKKKKKKKKK............
...............KKKKKKKKKKKKKKKKKKKKKKK............
...............KKNGGNKKKNGGGNKKKGGGNKK............
........MMMM...KKNGGGKKKNGGGNKKKGGGNKK..MM..M.....
.......MMMMMM..KKNGGGKKKNGGGNKKKGGGNKK..MMM.M.....
.......MMMMMM..KKNGGGKKKNGGGNKKKGGGNKK..MMM.M.....
.......tttttt..KKNGGGKKMMMGMMMKKGGGNKK..ttttt.....
.......tttttt..KKNNNNKKMMMMMMMKKNNNNKK..ttttt.....
.......ttttUt..KKKKKKKKMMMKMMMKKKKKKKK..tUttt.....
.......ttttUt..KKKKKKKKgggggggKKKKKKKK..tUttt.....
.......tttttt..KKKKKKKKgggggggKKKKKKKK..ttttt.....
.......tttttt..KKKKKKKKgggggggKKKKKKKK..ttttt.....
.......tttttt..KKKKKKKKgggggggKKKKKKKK..ttttt.....
.......tttttt..KKKKKKKKNNNNNNNKKKKKKKK..ttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
```
Right side (looking from the right):
```
..........MM..MM..MMN.M.M..MM..MM..MM.............
..........MMM.MMM.MMM.MMMM.MMM.MMM.MMM............
..........MMM.MMM.MMM.MMMM.MMM.MMM.MMM............
..........KKKKKKKKKKKKKKKKKKKKKKKKKKKK............
..........KKKKKKKKKKKKKKKKKKKKKKKKKKKK............
..........KUKKKUKKKUKKKKKKKKUKKKUKKKUK............
..........KUKKKUKKKUKKKKKKKKUKKKUKKKUK............
..........KKKKKKKKKKKKKKKKKKKKKKKKKKKK............
..........KKKKKKKKKKKKKKKKKKKKKKKKKKKK............
..........KKKKKGGGNKKKGGGNKKKNGGNKKKKK............
...MMMM...KKKKKGGGNKKKGGGGKKKNGGGKKKKK..MMMMM.....
..MMMMMM..KKKKKGGGNKKKGGGGKKKNGGGKKKKK..MMMMM.....
..MMMMMM..KKKKKGGGNKKKGGGGKKKNGGGKKKKK..MMMMM.....
..tttttt..KKKKKGGGNKKKGGGGKKKNGGGKKKKK..ttttt.....
..tttttt..KKKKKNNNNKKKNNNNKKKNNNNKKKKK..ttttt.....
..ttttUt..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..tUttt.....
..ttttUt..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..tUttt.....
..tttttt..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..ttttt.....
..tttttt..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..ttttt.....
..tttttt..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..ttttt.....
..tttttt..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..ttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
```
Cut at z=11 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
........tttt............................ttttt.....
.......tttttt...........................ttttt.....
.......tttttt...........................ttttt.....
.......ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
........ttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW..KKNGGGKKKNGGGKKKKGGGKKK..WWW.......
..........WWW..KKK..KKKKK...KKKK...KKK..WWW.......
..........WWW..KKK...KKK.kkkKKKK...KKK..WWW.......
..........WWW..KKK.......kkkkkk....KKK..WWW.......
..........WWW..KKK.......kkkkkk....KKK..WWW.......
..........WWW..G.........kkkkkk......G..WWW.......
..........WWW..G.........kkkkkk......G..WWW.......
..........WWW..G.........kkkkk.......G..WWW.......
..........WWW..KKK.................KKN..WWW.......
..........WWW..KKK.................KKK..WWW.......
..........WWW..KKK.................KKK..WWW.......
..........WWW..KKK.................KKK..WWW.......
..........WWW..G.....................G..WWW.......
..........WWW..G.....................G..WWW.......
..........WWW..G.....................G..WWW.......
..........WWW..GK..................KKG..WWW.......
..........WWW..KKK.................KKK..WWW.......
..........WWW..KKK.................KKK..WWW.......
..........WWW..KKK.................KKK..WWW.......
..........WWW..NK..................KKN..WWW.......
..........WWW..G.....................G..WWW.......
..........WWW..G.....................G..WWW.......
..........WWW..GK..................KKG..WWW.......
..........WWW..KKK.................KKK..WWW.......
..........WWW..KK..................KKK..WWW.......
..........WWW..KK...KKKoooooooKK...KKK..WWW.......
..........WWW..KK...KKKoooooooKK...KKK..WWW.......
..........WWW..KKGGGGKKoooooooKKGGGGK...WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......ttttttWWWWWWWWWNoooooooNWWWWWWWWWttttt.....
.......tttttt...........................ttttt.....
.......tttttt...........................ttttt.....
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
........tttt............................ttttt.....
.......tttttt...........................ttttt.....
.......tttttt...........................ttttt.....
.......tttttt...........................ttttt.....
.......tttttt...........................ttttt.....
........tttt............................ttttt.....
..................................................
..................................................
...............KKNGGGKKKNGGGKKKKGGGKKK............
...............KKK..KKKKK...KKKK...KKK............
...............KKK...KKK....KKKK...KKK............
...............KKK.................KKK............
...............KKK.................KKK............
...............G.....................G............
...............G.....................G............
...............G.....................G............
...............KKK.................KKN............
...............KKK.................KKK............
...............KKK.................KKK............
...............KKK.................KKK............
...............G.....................G............
...............G.....................G............
...............G.....................G............
...............GK..................KKG............
...............KKK.................KKK............
...............KKK.................KKK............
...............KKK.................KKK............
...............NK..................KKN............
...............G.....................G............
...............G.....................G............
...............GK..................KKG............
...............KKK.................KKK............
...............KKK.................KKK............
...............KKK..KKKKK...KKKK...KKK............
...............KKK..KKKKK...KKKK...KKK............
...............KKNGGGKKKNGGGNKKKGGGNK.............
..................................................
..................................................
.......tttttt.........MMM..M.M..........ttttt.....
.......tttttt.........M......M..........ttttt.....
.......tttttt..........M.M..MM..........ttttt.....
.......tttttt...........................ttttt.....
.......tttttt...........................ttttt.....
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
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   0000000mmkmmm000000000000000000000000000mkmmm00000
EEEEEEEEttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEMttttEEEEE   0000000mkkkkm000000000000000000000000000mkkkm00000
EEEEEEEEtttttEEEEEEEEEEEEEEEEEEEEEEEEEEEMttttEEEEE   0000000kkkkkk000000000000000000000000000mkkkk00000
EEEEEEEEttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEEEEE   0000000mkkkkmccccccccccccccccccccccccccckkkkm00000
EEEEEEEEttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEEEEE   0000000mkkkkmcccccccccccccccccccccccccccmkkkm00000
EEEEEEEwMMtWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMttMMEEEEE   0000000mmmkmmcccccccccccccccccccccccccccmkmmm00000
EEEEEwwwwwWWWcccccccccccccccccccccccccccWWWwwwwwEE   0000000000ccc000000000000000000000000000ccc0000000
EEEEEwwwwwWWWcccccccccccccccccccccccccccWWWwwwwwEE   0000000000ccc0000jjjj000jjjjj00jjjjj0000ccc0000000
EEEEEwwwwwWWWccMMKKMMKKMMKKMMKKMMKKMMMccWWWwwwwwEE   0000000000ccc00vvvsvvvsvvvsvvvsvvvsvvv00ccc0000000
EEEEEwwwwwWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKKKKKKKKKKKKKKKKKKKKcccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE   0000000000ccc00sssssssssssssssssssssss00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE   0000000000ccc0jsssssssssssssssssssssss00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKcccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE   0000000000ccc0jsssssssssssssssssssssss00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE   0000000000ccc00sssssssssssssssssssssss00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE   0000000000ccc0jsssssssssssssssssssssss00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKcccWWWwwwwwEE   0000000000ccc00vssssssssssssssswsssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE   0000000000ccc00sssssssssssssssssssssss00ccc0000000
EEEEEwwwwwWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMMNKMMcKMMNKMMnKMMNKMMcccWWWwwwwwEE   0000000000ccc00vvvsvvvsvvvsvvvsvvvsvvv00ccc0000000
EEEEEwwwwwWWWccccccccccnnnnnnnccccccccccWWWwwwwwEE   0000000000ccc000000000000000000000000000ccc0000000
EEEEEwwwwwWWWccccccccccnnnnnnnccccccccccWWWwwwwwEE   0000000000ccc000000000000000000000000000ccc0000000
EEEEEEEEMMttMWWWWWWWWWNMgMggMMNWWWWWWWWWMMttMEEEEE   0000000mmmkmmccccccccckkkkhkkkccccccccccmmmkm00000
EEEEEEEEtttttWWWWWWWWWNgggggggNWWWWWWWWWMttttEEEEE   0000000mkkkkkccccccccckhhhhhhkccccccccccmkkkm00000
EEEEEEEEtttttWWWWWWWWWNMMgrMrMwWWWWWWWWWtttttEEEEE   0000000mkkkkmccccccccckkkhkkkkccccccccccmkkkm00000
EEEEEEEEttttMwwwwwwwwwwrrrrrrrwwwwwwwwwwtttttEEEEE   0000000kkkkkm000000000000000000000000000kkkkk00000
EEEEEEEEttttMwwwwwwwwwwrrrrrrrwwwwwwwwwwMtttMEEEEE   0000000mmkmmm000000000000000000000000000mkmmm00000
EEEEEEEEEEEEEwwwwwwwwwwrrrrrrrwwwwwwwwwwEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEwwwwwwwwwwrrrrrrrwwwwwwwwwwEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEwwwwwwwwwrrrrrrrrwwwwwwwwwwEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
### Seed 3: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEwwwwwwwwwwwwwwwwwwwwwwwwwwwEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEwwwwwwwwwwwwwwwwwwwwwwwwwwwEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEttMMMwwwwwwwwwwwwwwwwwwwwwwwwwwwMttMMEEEEE   0000000mmkmmm000000000000000000000000000mkmmm00000
EEEEEEEEttttMwwwwwwwwwwwwwwwwwwwwwwwwwwwtttttEEEEE   0000000kkkkkm000000000000000000000000000kkkkk00000
EEEEEEEEttttMwwwwwwwwwwwwwwwwwwwwwwwwwwwtttttEEEEE   0000000mkkkkmcccccccccccccccccccccccccccmkkkm00000
EEEEEEEEtttttWWWWWWWWWWWWWWWWWWWWWWWWWWWMttttEEEEE   0000000mkkkkkcccccccccccccccccccccccccccmkkkm00000
EEEEEEEEttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWMtttMEEEEE   0000000mmmkmmcccccccccccccccccccccccccccmkmmm00000
EEEEEwwwwwWWWcccccccccccccccccccccccccccWWWwwwwwEE   0000000000ccc000000000000000000000000000ccc0000000
EEEEEwwwwwWWWcccccccccccccccccccccccccccWWWwwwwwEE   0000000000ccc000000000000000000000000000ccc0000000
EEEEEwwwwwWWWccccNNNNcccNNNNMccMNNNMccccWWWwwwwwEE   0000000000ccc00vvvsvvvsvvvsvvvsvvvsvvv00ccc0000000
EEEEEwwwwwWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE   0000000000ccc00sssssssssssssssssssssss00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE   0000000000ccc0jsssssssssssssssssssssss00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKcccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE   0000000000ccc0jsssssssssssssssssssssss00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE   0000000000ccc0jsssssssssssssssssssssss00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKcccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE   0000000000ccc0jsssssssssssssssssssssss00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWwwwwwEE   0000000000ccc0jvsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWwwwwwEE   0000000000ccc00sssssssssssssssssssssss00ccc0000000
EEEEEwwwwwWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWwwwwwEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEwwwwwWWWccMMNKMMcKMMNKMMnKMMNKMMcccWWWwwwwwEE   0000000000ccc00vvvsvvvsvvvsvvvsvvvsvvv00ccc0000000
EEEEEwwwwwWWWccccccccccnnnnnnnccccccccccWWWwwwwwEE   0000000000ccc000000000000000000000000000ccc0000000
EEEEEwwwwwWWWccccccccccnnnnnnnccccccccccWWWwwwwwEE   0000000000ccc000000000000000000000000000ccc0000000
EEEEEEEEMMttMWWWWWWWWWNMgMggMMNWWWWWWWWWMMttMEEEEE   0000000mmmkmmccccccccckkkkhkkkccccccccccmmmkm00000
EEEEEEEEttttMWWWWWWWWWNgggggggNWWWWWWWWWtttttEEEEE   0000000mkkkkmccccccccckhhhhhhkcccccccccckkkkk00000
EEEEEEEEttttMWWWWWWWWWNMMgrMrMwWWWWWWWWWtttttEEEEE   0000000mkkkkmccccccccckkkhkkkkccccccccccmkkkm00000
EEEEEEEEtttttwwwwwwwwwwrrrrrrrwwwwwwwwwwMttttEEEEE   0000000kkkkkk000000000000000000000000000mkkkm00000
EEEEEEEEttttMwwwwwwwwwwrrrrrrrwwwwwwwwwwMtttMEEEEE   0000000mmkmmm000000000000000000000000000mkmmm00000
EEEEEEEEEEEEEwwwwwwwwwwrrrrrrrwwwwwwwwwwEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEwwwwwwwwwwrrrrrrrwwwwwwwwwwEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEwwwwwwwwwrrrrrrrrwwwwwwwwwwEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
How much the plans of the seeds differ: 0.15 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 150×150×120, 162 nodi, 659 passi, finito in 659 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Honey, E=terreno (marcatore), i=indigo, s=slate, K=mura del mastio, d=dead, dark, c=cortile, n=selciato, t=torre, W=mura di cinta, G=vetro, r=strada, Q=aQua, m=magenta, p=purple, g=corpo di guardia, f=pavimento del mastio, F=solaio del mastio, O=porta, o=assi della porta, N=cornice in pietra, M=merli, U=feritoia, k=gradini, T=Teal (marcatore), #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), #94=porta di prova, a=alive, gray, b=black, h=honey, q=aqua, v=olive, x=x, y=yellow, #93=terreno di prova (marcatore), #95=solaio di prova, #96=pavimento di prova, #97=? (marcatore).
Alla fine: W 55647, K 46199, t 17388, c 7100, E 5975, o 4260, w 3859, F 2990, k 2720, U 2286, N 1667, M 1608, f 1575, G 1470, g 486, n 375, r 300, O 240.
  #3 map scala 1/5 1/5 1: ×1, 900 celle x0-29 y0-29 z0-119, passi 1
#4-31 all×23, prl×2, one×2: 701 celle x3-27 y1-29 z0, passi 2-49
   #34 map scala 5 5 1: ×1, 22500 celle x0-149 y0-149 z0-119, passi 50
#35-36 all×1, prl×1: 208 celle x110-114 y90-94 z0-6, passi 51-57
   #37 all . b → b W passi=28: ×28, 107800 celle x25-129 y15-129 z0-28, passi 58-85, b→W 53900, .→b 53900
#38-41 prl×2, all×2: 7700 celle x25-129 y15-129 z0-38, passi 86-125
   #42 all . x → x t passi=44: ×44, 35200 celle x20-134 y10-134 z0-44, passi 126-169, x→t 17600, .→x 17600
#43-44 prl×1, all×1: 16900 celle x20-134 y10-134 z0-44, passi 170-180
   #45 all . a → a U passi=12: ×12, 19800 celle x55-99 y45-99 z10-22, passi 181-192, a→U 9900, .→a 9900
   #46 all . a → a K passi=20: ×20, 33000 celle x55-99 y45-99 z22-42, passi 193-212, a→K 16500, .→a 16500
   #47 all . a → a U passi=12: ×12, 19800 celle x55-99 y45-99 z42-54, passi 213-224, a→U 9900, .→a 9900
#48-56 all×7, prl×2: 30550 celle x55-99 y45-99 z0-64, passi 225-302
   #57 all . h → h . passi=31: ×31, 85250 celle x60-94 y50-94 z1-32, passi 303-333, h→. 42625, .→h 42625
#58-59 all×2: 15150 celle x60-94 y50-94 z2-33, passi 334-364
   #60 all . h → h . (+1) passi=31: ×31, 97650 celle x60-94 y50-94 z33-64, passi 365-395, h→. 42625, .→h 42625, s→. 6200, .→s 6200
     r1 . h → h . ×42625; r2 . s → s . ×6200
#61-92 prl×2, all×9: 16145 celle x60-94 y50-129 z0-64, passi 396-476
#93-110 prl×3, all×5: 16066 celle x54-100 y44-100 z1-53, passi 477-527
#111-134 prl×11, all×10: 27257 celle x54-100 y44-100 z10-53, passi 528-607
#135-162 prl×4, all×8, one×1: 19738 celle x20-134 y10-134 z7-70, passi 608-657
Senza effetto (non hanno mai cambiato una cella):
#17 one EE/EW/EW/EE → **/tt/tt/** passi=2: le celle cercate c'erano, ma mai disposte come nel pattern
#32 all mE/*m → *m/**: le celle cercate c'erano, ma mai disposte come nel pattern
#62 all S#93 → *S passi=20: in quel momento nella griglia non c'erano celle "S", ""
#63 all S/#93 → */S passi=1: in quel momento nella griglia non c'erano celle "S", ""
#64 all . S → S * passi=39: in quel momento nella griglia non c'erano celle "S"
#65 one #93#93#93#93#93#93#93#93#93#93#93#93#93/SSSSSSS… → *************/*OOOOOOOOOOO*/*OOOOOOOOOOO* passi=1: in quel momento nella griglia non c'erano celle "", "S"
#66 prl #93 → . passi=1: in quel momento nella griglia non c'erano celle ""
#71 all S#93 → *S passi=27: in quel momento nella griglia non c'erano celle "S", ""
#72 all S/#93 → */S passi=17: in quel momento nella griglia non c'erano celle "S", ""
#73 prl SSSSS/SSSSS/SSSSS/SSSSS/SSSSS → *****/*****/**#96**/*****/***** passi=1: in quel momento nella griglia non c'erano celle "S"
#74 all . S → S * passi=63: in quel momento nella griglia non c'erano celle "S"
#75 all . #96 → I * passi=1: in quel momento nella griglia non c'erano celle ""
… e altri 38
Fix it and answer with the whole program.

## Risposta

<!--
  Forte (fort):
  - Mastio centrale (i interno, s scala, K mura, d porta) con stanza ampia (almeno 30x30 voxel liberi davanti alla scala), due piani abitabili e terrazza merlata
  - Cortile (c cortile, n selciato) attorno al mastio, che si espande nelle taglie maggiori (Huge/Gargantuan)
  - Mura di cinta (W) con torri angolari e torri laterali casuali (t), corpo di guardia sul fronte (G) con strada (r)
  - Nelle taglie maggiori (Huge/Gargantuan): pozzo in pietra nel cortile (Q -> P) e fossato esterno (m)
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
    <one in="cWEE/cWEE/cWEE/cWEE" out="****/**tt/**tt/****" steps="2"/>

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

    <!-- Pozzo nel cortile (dove entra un 5x5 di cortile: solo Huge/Gargantuan) -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Fossato esterno (solo dove resta terreno oltre le mura) -->
    <all in="cWEEE" out="**mm*" steps="1"/>
    <all in="mE/*m" out="*m/**"/>

    <map scale="5 5 1" values="BEKWtgfFcnrwOoNGMUkTP#20#21#90#91#92#94abdhqsvxyz">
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
      <!-- Pozzo (6 voxel, materiale dedicato P) -->
      <all in="B q" out="q P" steps="6"/>
      <prl in="q" out="P"/>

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
  <color symbol="P" value="7d766a" area="courtyard" name="pozzo"/>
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
