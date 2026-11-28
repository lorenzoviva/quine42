# model.sculpt · gemini-4-neon · 50 s

## Richiesta

Sculpt: forte
What it looks like: forte: a building one enters, with the door at the front
Class: structure · size huge (9.375 × 9.375 × 7.5 tiles, 16 voxels per tile) · box 150 × 150 × 120 voxels · at least 40 tall
Body: a tile is 16 voxels, a step 3, a person 24 tall; the area is 9.375 × 9.375 tiles.
Parts that never shrink, at every size: a door at least 11 × 30, a room at least 28 a side under a ceiling at least 30 up, a lean-to at least 30 clear and 20 deep (1.75 tiles a room). Build what fits at their measure: if the whole building does not fit, build less of it, not a smaller one (a small fort is one tower with a wide base, a small farm a house with a lean-to and the hay behind).
The same program also serves the size gargantuan (box 500 × 500 × 160, 31.25 × 31.25 tiles, a tile is 16 voxels, a step 3, a person 24 tall): there it must contain more, another kind of part or a quarter more parts (an annex, a fence, fields, a wall, towers), not the same building bigger. It runs with 4 seeds: each one is another building of the same kind.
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
Forte medievale:
- Cortile (c) al centro, rettangolare a Huge, con bracci rettangolari (unione di rettangoli) a Gargantuan.
- Mura di cinta (W) spesse due celle attorno al cortile, con torri angolari (t) 5x5 su ogni angolo esterno convesso.
- Corpo di guardia (G) sul lato frontale delle mura, piu alto delle mura, con porta e strada (r) fino al bordo.
- Mastio (K pavimento, w mura, d porta, s scala) a due piani coperti con finestre e merli, il piu lontano possibile dalla porta, collegato al corpo di guardia dal lastricato (n).
- Caserma (b pavimento, v mura) con tetto spiovente, pozzo (Q) e fossato esterno (a) dove lo spazio lo consente.
- I semi variano le dimensioni del cortile, i bracci, la posizione del mastio, della caserma e del pozzo.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEcWtGrnKwdsbvQamuz">
    <rule in="E" out="E"/><rule in="H" out="H"/>

    <!-- 1. Cortile di base attorno al centro H (senza sfilacciare i bordi) -->
    <all in="E/[Hc]" out="c/*" symmetry="()" steps="5"/>
    <all in="[Hc]/E" out="*/c" symmetry="()" steps="5"/>
    <all in="[Hc]E" out="*c" symmetry="(x)" steps="6"/>
    <one in="H" out="z" steps="1"/>
    <prl in="z" out="m" p="0.5" steps="1"/>
    <all in="m[cE]" out="mm" symmetry="(x)" steps="1"/>
    <all in="E/c" out="c/*" symmetry="()" steps="1"/>
    <prl in="[zm]" out="c"/>

    <!-- 2. Bracci rettangolari del cortile dove c'e ampio terreno libero (Gargantuan) -->
    <one in="cEEEEEEEEEEEEEE" out="*u*************" steps="2"/>
    <all in="uE" out="*u" steps="10"/>
    <all in="E/u" out="u/*" symmetry="()" steps="5"/>
    <all in="u/E" out="*/u" symmetry="()" steps="5"/>
    <prl in="u" out="c"/>

    <!-- 3. Mura di cinta (due celle di spessore, angoli pieni) -->
    <all in="cE" out="*W" steps="1"/><all in="WE/*W" out="*W/**"/>
    <all in="WE" out="*W" steps="1"/><all in="WE/*W" out="*W/**"/>

    <!-- 4. Torri 5x5 su ogni angolo convesso esterno delle mura -->
    <all in="EE/EW" out="**/*t" steps="1"/>
    <all steps="2"><rule in="t[EW]" out="*t"/><rule in="t*/*[EW]" out="**/*t"/></all>

    <!-- 5. Corpo di guardia G sul fronte e strada r fino al bordo -->
    <all in="c/c" out="*/m" symmetry="()" steps="1"/>
    <prl in="m" out="c"/>
    <one in="c/W" out="*/G" symmetry="()" steps="1"><field for="G" to="H" on="cWH"/></one>
    <all in="G/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>

    <!-- 6. Mastio K rettangolare il piu lontano possibile dalla strada r, con mura w e scala s -->
    <one in="ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc" out="*********/*********/*********/*********/****K****/*********/*********/*********/*********" steps="1"><field for="K" from="r" on="cGr"/></one>
    <all in="Kc" out="*K" symmetry="(x)" steps="3"/>
    <all in="K/c" out="*/K" symmetry="()" steps="3"/>
    <all in="c/K" out="K/*" symmetry="()" steps="3"/>
    <all in="Kc" out="*w" steps="1"/><all in="wc/*w" out="*w/**"/>
    <one in="wwwwwwwww/wKKKKKKKw/wKKKKKKKw" out="*********/***ssss**/****sss**" symmetry="()" steps="1"/>
    <all in="Ks/ss" out="ss/**" symmetry="()" steps="1"/>

    <!-- 7. Porta del mastio d e lastricato n verso il corpo di guardia G -->
    <one in="www/ccc" out="ddd/***" symmetry="()" steps="1"><field for="d" to="G" on="cwG"/></one>
    <path from="d" to="G" on="c" color="n" inertia="True" steps="1"/>

    <!-- 8. Caserma (b, v) e pozzo (Q) nel cortile dove c'e spazio -->
    <one in="ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc" out="*********/*********/*********/***bbb***/***bbb***/***bbb***/*********/*********/*********" steps="1"/>
    <all in="bc" out="*v" steps="1"/><all in="vc/*v" out="*v/**"/>
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- 9. Fossato esterno (a) dove il terreno prosegue oltre le mura -->
    <all in="cWWEEEEEE" out="***aaa***" steps="1"/>
    <all in="aE/*a" out="*a/**" steps="6"/>

    <prl in="H" out="c"/>

    <!-- LIVELLO B e C: scala piena -->
    <map scale="5 5 1" values="BEcWtgrnKwdsbvQafFRMOoNkUT#20#21#90#91#92#94">
      <union symbol="+" values="Wtw"/>
      <union symbol="=" values="fF"/>
      <union symbol="%" values="Wt"/>

      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="W" out="WWWWW/WWWWW/WWWWW/WWWWW/WWWWW"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="G" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="K" out="KKKKK/KKKKK/KKKKK/KKKKK/KKKKK"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="Q" out="WWWWW/WaaaW/WaaaW/WaaaW/WWWWW"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>

      <!-- B. Altezze: colonne per passi -->
      <!-- Mura di cinta W: alte 24 -->
      <all in="B W" out="W *" steps="23"/>
      <!-- Torri angolari t: alte 40 -->
      <all in="B t" out="t *" steps="39"/>
      <!-- Corpo di guardia g: porta O a z=0, muro W fino a 36 -->
      <all in="B g" out="g O" steps="1"/>
      <all in="B g" out="g W" steps="35"/>
      <prl in="g" out="W"/>

      <!-- Mastio: mura w alte 64 con due fasce finestre U, porta d con O a z=0 -->
      <all in="B w" out="w *" steps="6"/>
      <all in="B w" out="w U" steps="12"/>
      <all in="B w" out="w *" steps="20"/>
      <all in="B w" out="w U" steps="12"/>
      <all in="B w" out="w *" steps="14"/>
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d w" steps="63"/>
      <prl in="d" out="w"/>

      <!-- Mastio: interni K e scala s (due piani coperti: z=0, z=32, tetto z=64) -->
      <all steps="1"><rule in="B K" out="K f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B K" out="K B" steps="1"/>
      <all steps="30"><rule in="B K" out="K B"/><rule in="B s" out="s B"/></all>
      <all steps="1"><rule in="B K" out="K F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B K" out="K B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="K" out="F"/><rule in="s" out="F"/></prl>

      <!-- Caserma: mura v alte 32, pavimento b a z=0, tetto R a z=32 -->
      <all in="B v" out="v *" steps="31"/>
      <prl in="v" out="R"/>
      <all in="B b" out="b f" steps="1"/>
      <all in="B b" out="b B" steps="31"/>
      <prl in="b" out="R"/>

      <!-- C. Scala piena: finestre, merli, porte, scale, feritoie, tetti -->
      <import file="part-window"/>
      <prl in="U" out="w"/>

      <import file="part-battlements"/>

      <pieces piece="125" margin="24">
        <import file="part-door"/>
        <import file="part-stair"/>
        <import file="part-slits"/>
      </pieces>

      <!-- Tetto a padiglione sulla caserma -->
      <all in="RB" out="*R" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
    </map>
  </map>

  <color symbol="E" value="6E8B4F" hidden="True" name="terreno"/>
  <color symbol="H" value="FFFFFF" hidden="True" name="centro"/>
  <color symbol="c" value="C2B280" area="courtyard" name="cortile"/>
  <color symbol="W" value="7D7D7D" name="mura"/>
  <color symbol="t" value="636363" area="tower" name="torre"/>
  <color symbol="G" value="87CEEB" name="vetro"/>
  <color symbol="g" value="7D7D7D" name="corpo di guardia"/>
  <color symbol="r" value="B5A482" name="strada"/>
  <color symbol="n" value="A8A295" name="lastricato"/>
  <color symbol="K" value="C2B290" area="keep" name="mastio"/>
  <color symbol="w" value="968E7E" name="muro del mastio"/>
  <color symbol="d" value="6E4726" name="porta del mastio"/>
  <color symbol="s" value="A07855" name="scala del mastio"/>
  <color symbol="b" value="9C744F" area="barracks" name="caserma"/>
  <color symbol="v" value="D4C5A9" name="muro della caserma"/>
  <color symbol="Q" value="7D7D7D" name="pozzo"/>
  <color symbol="a" value="4A89AA" name="acqua"/>
  <color symbol="f" value="8C6239" area="keep" name="pavimento"/>
  <color symbol="F" value="706B63" name="solaio"/>
  <color symbol="R" value="A64B3C" name="tetto"/>
  <color symbol="M" value="8A8A8A" name="merli"/>
  <color symbol="O" value="6E4726" name="porta"/>
  <color symbol="o" value="4A2E16" name="assi della porta"/>
  <color symbol="N" value="5C4033" name="cornice"/>
  <color symbol="k" value="A07855" name="gradini"/>
  <color symbol="U" value="2B2B2B" name="feritoia"/>
  <color symbol="T" value="A07855" hidden="True" name="traccia scala"/>
  <color symbol="m" value="FF00FF" hidden="True" name="marcatore"/>
  <color symbol="u" value="00FFFF" hidden="True" name="braccio"/>
  <color symbol="z" value="FFFF00" hidden="True" name="segno"/>
  <color symbol="#20" value="6E4726" hidden="True" name="porta aperta"/>
  <color symbol="#21" value="4A2E16" hidden="True" name="assi aperte"/>
  <color symbol="#90" value="FF00FF" hidden="True" name="m90"/>
  <color symbol="#91" value="FF00FF" hidden="True" name="m91"/>
  <color symbol="#92" value="FF00FF" hidden="True" name="m92"/>
  <color symbol="#94" value="FF00FF" hidden="True" name="m94"/>

  <action name="open" label="Apri la porta">
    <all><rule in="O" out="#20"/><rule in="o" out="#21"/></all>
  </action>
  <action name="close" label="Chiudi la porta">
    <all><rule in="#20" out="O"/><rule in="#21" out="o"/></all>
  </action>
</sequence>
It does not pass: taglia Enorme, seme 1: piani: 0 (serve ≥ 2) — the covered storeys a body reaches on foot from the front of the box, through the door the action open takes away, climbing stairs in line
What the game made of it, in text:
### Seed 1 at huge: grid 150×150×120, one character = 3×3 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, c cortile, W mura, t torre, a acqua, f pavimento, R tetto, M merli, U feritoia
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEaaaaaaaaaaaaaaaaaaEEEEEEEEEEEEEEE
EEEEEEEEEEtEtEtEMaaaaaaaaaaaaaaaaaaMttttttEEEEEEEE
EEEEEEEEEttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE
EEEEEEEEtttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE
EEEEEEEEEttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWWWttttttttEEEEEEE
EEEEEEEEEttttttttWWWWWWWWWWWWWWWWWWttttttttEEEEEEE
EEEEEEEEttttttttMWWWWWWWWWWWWWWWWWWMtttttttEEEEEEE
EEEEEEEEEttttttccccccccccccccccccccccttttttEEEEEEE
EEEEEEEEMtttttMccccccccccccccccccccccttttttEEEEEEE
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWcccccccccccccccccaccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWcccRRRRRRRRRcccccaccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE
EEEEEEEEaatMttMccccccccccccccccccccccWttttaEEEEEEE
EEEEEEEEEttttttccccccccccccccccccccccttttttEEEEEEE
EEEEEEEEttttttttMWWWWWWWWWWWWWWWWWWMtttttttEEEEEEE
EEEEEEEEEttttttttWWWWWWWWWWWWWWWWWWttttttttEEEEEEE
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWWWttttttttEEEEEEE
EEEEEEEEEttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE
EEEEEEEEtttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE
EEEEEEEEEttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE
EEEEEEEEEtttttttMaaaaaaaaaaaaaaaaaaMtttttttEEEEEEE
EEEEEEEEEEEEEEEEEaaaaaaaaaaaaaaaaaaEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000ddbdbdbdd000000000000000000ddddddddd000000
00000000dbbbbbbbd000000000000000000dbbbbbbbd000000
00000000bbbbbbbbb000000000000000000bbbbbbbbb000000
00000000dbbbbbbbd777777777777777777dbbbbbbbd000000
00000000bbbbbbbbd777777777777777777dbbbbbbbb000000
00000000dbbbbbbbd777777777777777777dbbbbbbbd000000
00000000bbbbbbbdd777777777777777777dbbbbbbbb000000
00000000dbbbbbd000000000000000000000dbbbbbbd000000
00000000ddbdddd000000000000000000000dddddddd000000
00000000000777700000000000000000000077770000000000
00000000000777700000000000000000000077770000000000
00000000000777700000000000000000000077770000000000
00000000000777700000000000000008880077770000000000
00000000000777700099999999900008880077770000000000
0000000000077770009aaaaaaa900000000077770000000000
0000000000077770009aaaaaaa900000000077770000000000
0000000000077770009aabbbaa900000000077770000000000
0000000000077770009aabbbaa900000000077770000000000
0000000000077770009aabbbaa900000000077770000000000
0000000000077770009aaaaaaa900000000077770000000000
0000000000077770009aaaaaaa900000000077770000000000
00000000000777700099999999900000000077770000000000
00000000000777700099999999900000000077770000000000
00000000000777700000000000000000000077770000000000
00000000000777700000000000000000000077770000000000
00000000ddbdddd000000000000000000000dddddddd000000
00000000dbbbbbd000000000000000000000dbbbbbbd000000
00000000bbbbbbbdd777777777777777777dbbbbbbbb000000
00000000dbbbbbbbd777777777777777777dbbbbbbbd000000
00000000bbbbbbbbd777777777777777777dbbbbbbbb000000
00000000dbbbbbbbd777777777777777777dbbbbbbbd000000
00000000bbbbbbbbb000000000000000000bbbbbbbbb000000
00000000dbbbbbbbd000000000000000000dbbbbbbbd000000
00000000ddbdbdbdd000000000000000000ddddddddd000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
```
Front (looking from the front; the sky at the top):
```
........MM.M.MMMM..................MMMMMM.M.......
........MM.MtMMMM..................MMMMMMtM.......
........ttttttttt.....R............tttttttt.......
........ttttttttt...RRRRR..........tttttttt.......
........ttttttttt.RRRRRRRRR........tttttttt.......
........ttttttttt.RRRRRRRRR.....M..tttttttt.......
........ttttttttt.RRRRRRRRR.....M..tttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWttttttttE......
```
Right side (looking from the right):
```
........MM.M.MMMM................MMMM.M.MM........
........MM.MtMMMM................MMMMtM.MM........
........ttttttttt........R.......ttttttttt........
........ttttttttt......RRRRR.....ttttttttt........
........ttttttttt.....RRRRRRRR...ttttttttt........
........ttttttttt...MMRRRRRRRR...ttttttttt........
........ttttttttt...MMRRRRRRRR...ttttttttt........
........tttttttttWWWWWWWWWWWWWWWWttttttttt........
........tttttttttWWWWWWWWWWWWWWWWttttttttt........
........tttttttttWWWWWWWWWWWWWWWWttttttttt........
........tttttttttWWWWWWWWWWWWWWWWttttttttt........
........tttttttttWWWWWWWWWWWWWWWWttttttttt........
........tttttttttWWWWWWWWWWWWWWWWttttttttt........
........tttttttttWWWWWWWWWWWWWWWWttttttttt........
........tttttttttWWWWWWWWWWWWWWWWttttttttt........
```
Cut at z=11 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
.........ttttttt...................tttttttt.......
........ttttttttt..................tttttttt.......
........ttttttttt..................tttttttt.......
........ttttttttt..................tttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........ttttttt......................tttttt.......
.........tttttt......................tttttt.......
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW...RRRRRRRRR..........WWW..........
............WWW...RRRRRRRRR..........WWW..........
............WWW...RRRRRRRRR..........WWW..........
............WWW...RR.....RR..........WWW..........
............WWW...RR.....RR..........WWW..........
............WWW...RR.....RR..........WWW..........
............WWW...RR.....RR..........WWW..........
............WWW...RRRRRRRRR..........WWW..........
............WWW...RRRRRRRRR..........WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
.........tttttt......................tttttt.......
........ttttttt......................tttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........tttttttttWWWWWWWWWWWWWWWWWWtttttttt.......
........ttttttttt..................tttttttt.......
........ttttttttt..................tttttttt.......
........ttttttttt..................tttttttt.......
.........ttttttt...................tttttttt.......
..................................................
..................................................
..................................................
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
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
...................................M..............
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
...................................M..............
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
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEaaaaaaaaaaaaaaaaaaEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEtEtEtEMaaaaaaaaaaaaaaaaaaMttttttEEEEEEEE   00000000ddbdbdbdd000000000000000000ddddddddd000000
EEEEEEEEEttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE   00000000dbbbbbbbd000000000000000000dbbbbbbbd000000
EEEEEEEEtttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE   00000000bbbbbbbbb000000000000000000bbbbbbbbb000000
EEEEEEEEEttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE   00000000dbbbbbbbd777777777777777777dbbbbbbbd000000
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWWWttttttttEEEEEEE   00000000bbbbbbbbd777777777777777777dbbbbbbbb000000
EEEEEEEEEttttttttWWWWWWWWWWWWWWWWWWttttttttEEEEEEE   00000000dbbbbbbbd777777777777777777dbbbbbbbd000000
EEEEEEEEttttttttMWWWWWWWWWWWWWWWWWWMtttttttEEEEEEE   00000000bbbbbbbdd777777777777777777dbbbbbbbb000000
EEEEEEEEEttttttccccccccccccccccccccccttttttEEEEEEE   00000000dbbbbbd000000000000000000000dbbbbbbd000000
EEEEEEEEMtttttMccccccccccccccccccccccttttttEEEEEEE   00000000ddbdddd000000000000000000000dddddddd000000
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE   00000000000777700000000000000000000077770000000000
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE   00000000000777700000088800000000000077770000000000
EEEEEEEaaaaaWWWcccccccaccccccccccccccWWWaaaaaEEEEE   00000000000777700000088800000000000077770000000000
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE   00000000000777700000000000000000000077770000000000
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE   00000000000777700000000000000000000077770000000000
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE   00000000000777700000000000000000000077770000000000
EEEEEEEaaaaaWWWccccccccRRRRRRRRRcccccWWWaaaaaEEEEE   00000000000777700000000999999999000077770000000000
EEEEEEEaaaaaWWWccccccccRRRRRRRRRcccccWWWaaaaaEEEEE   000000000007777000000009aaaaaaa9000077770000000000
EEEEEEEaaaaaWWWccccccccRRRRRRRRRcccccWWWaaaaaEEEEE   000000000007777000000009aaaaaaa9000077770000000000
EEEEEEEaaaaaWWWccccccccRRRRRRRRRcccccWWWaaaaaEEEEE   000000000007777000000009aabbbaa9000077770000000000
EEEEEEEaaaaaWWWccccccccRRRRRRRRRcccccWWWaaaaaEEEEE   000000000007777000000009aabbbaa9000077770000000000
EEEEEEEaaaaaWWWccccccccRRRRRRRRRcccccWWWaaaaaEEEEE   000000000007777000000009aabbbaa9000077770000000000
EEEEEEEaaaaaWWWccccccccRRRRRRRRRcccccWWWaaaaaEEEEE   000000000007777000000009aaaaaaa9000077770000000000
EEEEEEEaaaaaWWWccccccccRRRRRRRRRcccccWWWaaaaaEEEEE   000000000007777000000009aaaaaaa9000077770000000000
EEEEEEEaaaaaWWWccccccccRRRRRRRRRcccccWWWaaaaaEEEEE   00000000000777700000000999999999000077770000000000
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE   00000000000777700000000000000000000077770000000000
EEEEEEEEaatMttMccccccccccccccccccccccWttttaEEEEEEE   00000000ddbdddd000000000000000000000dddddddd000000
EEEEEEEEEttttttccccccccccccccccccccccttttttEEEEEEE   00000000dbbbbbd000000000000000000000dbbbbbbd000000
EEEEEEEEttttttttMWWWWWWWWWWWWWWWWWWMtttttttEEEEEEE   00000000bbbbbbbdd777777777777777777dbbbbbbbb000000
EEEEEEEEEttttttttWWWWWWWWWWWWWWWWWWttttttttEEEEEEE   00000000dbbbbbbbd777777777777777777dbbbbbbbd000000
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWWWttttttttEEEEEEE   00000000bbbbbbbbd777777777777777777dbbbbbbbb000000
EEEEEEEEEttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE   00000000dbbbbbbbd777777777777777777dbbbbbbbd000000
EEEEEEEEtttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE   00000000bbbbbbbbb000000000000000000bbbbbbbbb000000
EEEEEEEEEttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE   00000000dbbbbbbbd000000000000000000dbbbbbbbd000000
EEEEEEEEEtttttttMaaaaaaaaaaaaaaaaaaMtttttttEEEEEEE   00000000ddbdbdbdd000000000000000000ddddddddd000000
EEEEEEEEEEEEEEEEEaaaaaaaaaaaaaaaaaaEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
### Seed 3: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEaaaaaaaaaaaaaaaaaaEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEtEtEtEMaaaaaaaaaaaaaaaaaaMttttttEEEEEEEE   00000000ddbdbdbdd000000000000000000ddddddddd000000
EEEEEEEEEttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE   00000000dbbbbbbbd000000000000000000dbbbbbbbd000000
EEEEEEEEtttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE   00000000bbbbbbbbb000000000000000000bbbbbbbbb000000
EEEEEEEEEttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE   00000000dbbbbbbbd777777777777777777dbbbbbbbd000000
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWWWttttttttEEEEEEE   00000000bbbbbbbbd777777777777777777dbbbbbbbb000000
EEEEEEEEEttttttttWWWWWWWWWWWWWWWWWWttttttttEEEEEEE   00000000dbbbbbbbd777777777777777777dbbbbbbbd000000
EEEEEEEEttttttttMWWWWWWWWWWWWWWWWWWMtttttttEEEEEEE   00000000bbbbbbbdd777777777777777777dbbbbbbbb000000
EEEEEEEEEttttttccccccccccccccccccccccttttttEEEEEEE   00000000dbbbbbd000000000000000000000dbbbbbbd000000
EEEEEEEEMtttttMccccccccccccccccccccccttttttEEEEEEE   00000000ddbdddd000000000000000000000dddddddd000000
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE   00000000000777700000000000000000000077770000000000
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE   00000000000777700000000000000000000077770000000000
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE   00000000000777700000000000000000000077770000000000
EEEEEEEaaaaaWWWcccccccccccccccccaccccWWWaaaaaEEEEE   00000000000777700000000000000008880077770000000000
EEEEEEEaaaaaWWWcccRRRRRRRRRcccccaccccWWWaaaaaEEEEE   00000000000777700099999999900008880077770000000000
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE   0000000000077770009aaaaaaa900000000077770000000000
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE   0000000000077770009aaaaaaa900000000077770000000000
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE   0000000000077770009aabbbaa900000000077770000000000
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE   0000000000077770009aabbbaa900000000077770000000000
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE   0000000000077770009aabbbaa900000000077770000000000
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE   0000000000077770009aaaaaaa900000000077770000000000
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE   0000000000077770009aaaaaaa900000000077770000000000
EEEEEEEaaaaaWWWcccRRRRRRRRRccccccccccWWWaaaaaEEEEE   00000000000777700099999999900000000077770000000000
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE   00000000000777700099999999900000000077770000000000
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE   00000000000777700000000000000000000077770000000000
EEEEEEEaaaaaWWWccccccccccccccccccccccWWWaaaaaEEEEE   00000000000777700000000000000000000077770000000000
EEEEEEEEaatMttMccccccccccccccccccccccWttttaEEEEEEE   00000000ddbdddd000000000000000000000dddddddd000000
EEEEEEEEEttttttccccccccccccccccccccccttttttEEEEEEE   00000000dbbbbbd000000000000000000000dbbbbbbd000000
EEEEEEEEttttttttMWWWWWWWWWWWWWWWWWWMtttttttEEEEEEE   00000000bbbbbbbdd777777777777777777dbbbbbbbb000000
EEEEEEEEEttttttttWWWWWWWWWWWWWWWWWWttttttttEEEEEEE   00000000dbbbbbbbd777777777777777777dbbbbbbbd000000
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWWWttttttttEEEEEEE   00000000bbbbbbbbd777777777777777777dbbbbbbbb000000
EEEEEEEEEttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE   00000000dbbbbbbbd777777777777777777dbbbbbbbd000000
EEEEEEEEtttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE   00000000bbbbbbbbb000000000000000000bbbbbbbbb000000
EEEEEEEEEttttttttaaaaaaaaaaaaaaaaaattttttttEEEEEEE   00000000dbbbbbbbd000000000000000000dbbbbbbbd000000
EEEEEEEEEtttttttMaaaaaaaaaaaaaaaaaaMtttttttEEEEEEE   00000000ddbdbdbdd000000000000000000ddddddddd000000
EEEEEEEEEEEEEEEEEaaaaaaaaaaaaaaaaaaEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
How much the plans of the seeds differ: 0.06 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 150×150×120, 174 nodi, 283 passi, finito in 610 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=centro (marcatore), E=terreno (marcatore), c=cortile, W=mura, t=torre, b=caserma, v=muro della caserma, Q=pozzo, a=acqua, m=marcatore (marcatore), z=segno (marcatore), f=pavimento, R=tetto, M=merli, U=feritoia, #90=m90 (marcatore), #91=m91 (marcatore).
Alla fine: t 92832, W 50760, R 18930, E 10950, c 3250, U 3192, a 3159, M 1560, f 225.
  #3 map scala 1/5 1/5 1: ×1, 900 celle x0-29 y0-29 z0-119, passi 1
#4-6 all×3: 142 celle x9-21 y10-20 z0, passi 2-17
#7-22 one×1, all×7, prl×1: 227 celle x5-25 y5-24 z0, passi 18-27
  #23 all c/c → */m passi=1: ×1, 143 celle x9-21 y10-20 z0, passi 28, c→m 143
  #24 prl m → c: ×1, 143 celle x9-21 y10-20 z0, passi 29, m→c 143
#40-44 one×2, all×3: 152 celle x4-26 y4-25 z0, passi 30-34
   #48 map scala 5 5 1: ×1, 22500 celle x0-149 y0-149 z0-119, passi 35
   #49 all . W → W * passi=23: ×23, 48668 celle x35-119 y35-114 z1-23, passi 36-58, .→W 48668
   #50 all . t → t * passi=39: ×39, 93600 celle x25-129 y25-124 z1-39, passi 59-97, .→t 93600
   #69 all . v → v * passi=31: ×31, 12400 celle x55-79 y65-89 z1-31, passi 98-128, .→v 12400
   #70 prl v → R: ×1, 12800 celle x55-79 y65-89 z0-31, passi 129, v→R 12800
   #71 all . b → b f passi=1: ×1, 450 celle x60-74 y70-84 z0-1, passi 130, b→f 225, .→b 225
   #72 all . b → b . passi=31: ×31, 13950 celle x60-74 y70-84 z1-32, passi 131-161, b→. 6975, .→b 6975
   #73 prl b → R: ×1, 225 celle x60-74 y70-84 z32, passi 162, b→R 225
   #114 all .. .+ → *#90 **: ×1, 816 celle x25-129 y25-124 z24-40, passi 163, .→#90 816
   #115 all #90#90/#90. → M*/**: ×1, 24 celle x25-129 y25-124 z24-40, passi 164, #90→M 24
   #116 all M#90#90#90#90#90#90#90#90 → *MMMM#91#91#91M: ×1, 256 celle x25-129 y25-124 z40, passi 165, #90→M 160, #90→#91 96
   #117 all M#90 → *M passi=2: ×2, 76 celle x25-129 y25-124 z24-40, passi 166-167, #90→M 76
   #118 prl #90 → #91 passi=1: ×1, 460 celle x25-129 y25-124 z24-40, passi 168, #90→#91 460
   #119 all . M → M * passi=5: ×5, 1300 celle x25-129 y25-124 z25-45, passi 169-173, .→M 1300
   #120 prl #91 → . passi=1: ×1, 556 celle x25-129 y25-124 z24-40, passi 174, #91→. 556
   #121 pieces 125×125, margine 24 (i suoi nodi girano un pezzo alla volta: qui non si contano): ×1, 3192 celle x25-129 y25-124 z16-37, passi 175, t→U 3168, W→U 24, 4 pezzi di 125×125 (margine 24) in 0.1 s, il più lento 0.0 s
   #173 all R. → *R passi=1: ×1, 4896 celle x54-80 y64-90 z1-32, passi 176, .→R 4896
   #174 all *****/*****/**.**/*****/***** **R**/**R**/RRRRR… → *****/*****/**R**/*****/***** *****/*****/*****… passi=8: ×6, 1009 celle x56-78 y66-88 z32-37, passi 177-182, .→R 1009
Senza effetto (non hanno mai cambiato una cella):
#8 prl z → m passi=1
#9 all m[cE] → mm passi=1: in quel momento nella griglia non c'erano celle "m"
#12 one cEEEEEEEEEEEEEE → *u************* passi=2: le celle cercate c'erano, ma mai disposte come nel pattern
#13 all uE → *u passi=10: in quel momento nella griglia non c'erano celle "u"
#14 all E/u → u/* passi=5: in quel momento nella griglia non c'erano celle "u"
#15 all u/E → */u passi=5: in quel momento nella griglia non c'erano celle "u"
#16 prl u → c: in quel momento nella griglia non c'erano celle "u"
#25 one c/W → */G passi=1 [campo G verso H su cWH]: nessun campo aveva da dove partire (G verso H su cWH)
#26 all G/W → */G: in quel momento nella griglia non c'erano celle "G"
#27 all [Gr]/E → */r: in quel momento nella griglia non c'erano celle "Gr"
#28 all GW → *G passi=1: in quel momento nella griglia non c'erano celle "G"
#29 all rE → *r passi=1: in quel momento nella griglia non c'erano celle "r"
… e altri 69
Fix it and answer with the whole program.

## Risposta

<!--
Forte medievale:
- Cortile (c) al centro con dimensioni variabili tra i semi, piu bracci rettangolari dove c'e ampio terreno libero (Gargantuan).
- Mura di cinta (W) spesse due celle attorno al cortile, con torri angolari (t) 5x5 su ogni angolo esterno convesso.
- Corpo di guardia (G) sul lato frontale delle mura, piu alto delle mura, con porta e strada (r) dritta fino al bordo.
- Mastio (K pavimento, w mura, d porta, s scala) a due piani coperti con finestre e merli, il piu lontano possibile dalla strada, collegato al corpo di guardia dal lastricato (n).
- Caserma (b pavimento, v mura) con tetto spiovente, pozzo (Q) e fossato esterno (a) dove lo spazio lo consente.
- I semi variano le dimensioni e la forma del cortile, i bracci, la posizione del mastio, della caserma e del pozzo.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEcWtGrnKwdsbvQamuz">
    <rule in="E" out="E"/><rule in="H" out="H"/>

    <!-- 1. Cortile di base attorno al centro H (varia per seme su ogni lato) -->
    <all in="E/[Hc]" out="c/*" symmetry="()" steps="4"/>
    <all in="[Hc]/E" out="*/c" symmetry="()" steps="4"/>
    <all in="[Hc]E" out="*c" symmetry="(x)" steps="5"/>

    <!-- Estensioni casuali del cortile per variare la forma tra i semi -->
    <one in="E/c" out="z/*" symmetry="()" steps="1"/>
    <prl in="z" out="m" p="0.6" steps="1"/>
    <all in="mE" out="mm" symmetry="(x)"/>
    <all in="m/c" out="c/*" symmetry="()"/>
    <prl in="[zm]" out="E"/>

    <one in="c/E" out="*/z" symmetry="()" steps="1"/>
    <prl in="z" out="m" p="0.6" steps="1"/>
    <all in="mE" out="mm" symmetry="(x)"/>
    <all in="c/m" out="*/c" symmetry="()"/>
    <prl in="[zm]" out="E"/>

    <one in="cE" out="*z" symmetry="()" steps="1"/>
    <prl in="z" out="m" p="0.6" steps="1"/>
    <all in="m/E" out="m/m" symmetry="()"/>
    <all in="E/m" out="m/m" symmetry="()"/>
    <all in="cm" out="*c" symmetry="()"/>
    <prl in="[zm]" out="E"/>

    <one in="Ec" out="z*" symmetry="()" steps="1"/>
    <prl in="z" out="m" p="0.6" steps="1"/>
    <all in="m/E" out="m/m" symmetry="()"/>
    <all in="E/m" out="m/m" symmetry="()"/>
    <all in="mc" out="c*" symmetry="()"/>
    <prl in="[zm]" out="E"/>

    <!-- 2. Bracci rettangolari del cortile dove c'e ampio terreno libero (Gargantuan) -->
    <one in="cEEEEEEEEEEEEEE" out="*u*************" steps="2"/>
    <all in="uE" out="*u" steps="10"/>
    <all in="E/u" out="u/*" symmetry="()" steps="5"/>
    <all in="u/E" out="*/u" symmetry="()" steps="5"/>
    <prl in="u" out="c"/>

    <!-- 3. Mura di cinta (due celle di spessore, angoli pieni) -->
    <all in="cE" out="*W" steps="1"/><all in="WE/*W" out="*W/**"/>
    <all in="WE" out="*W" steps="1"/><all in="WE/*W" out="*W/**"/>

    <!-- 4. Torri 5x5 su ogni angolo convesso esterno delle mura -->
    <all in="EE/EW" out="**/*t" steps="1"/>
    <all steps="2"><rule in="t[EW]" out="*t"/><rule in="t*/*[EW]" out="**/*t"/></all>

    <!-- 5. Corpo di guardia G sul fronte e strada r fino al bordo (da H dritto in avanti) -->
    <all in="H/c" out="*/m" symmetry="()" steps="1"/>
    <all in="m/c" out="*/m" symmetry="()"/>
    <all in="m/W" out="*/G" symmetry="()" steps="1"/>
    <all in="G/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl in="[Hm]" out="c"/>

    <!-- 6. Mastio K rettangolare il piu lontano possibile dalla strada r, con mura w e scala s -->
    <one in="ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc" out="*********/*********/*********/*********/****K****/*********/*********/*********/*********" steps="1"><field for="K" from="r" on="cGr"/></one>
    <all in="Kc" out="*K" symmetry="(x)" steps="3"/>
    <all in="K/c" out="*/K" symmetry="()" steps="3"/>
    <all in="c/K" out="K/*" symmetry="()" steps="3"/>
    <all in="Kc" out="*w" steps="1"/><all in="wc/*w" out="*w/**"/>
    <one in="wwwwwwwww/wKKKKKKKw/wKKKKKKKw" out="*********/***ssss**/***ssss**" symmetry="()" steps="1"/>

    <!-- 7. Porta del mastio d e lastricato n verso il corpo di guardia G -->
    <one in="www/ccc" out="ddd/***" symmetry="()" steps="1"><field for="d" to="G" on="cwG"/></one>
    <path from="d" to="G" on="c" color="n" inertia="True" steps="1"/>

    <!-- 8. Caserma (b, v) e pozzo (Q) nel cortile dove c'e spazio -->
    <one in="ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc" out="*********/*********/*********/***bbb***/***bbb***/***bbb***/*********/*********/*********" steps="1"/>
    <all in="bc" out="*v" steps="1"/><all in="vc/*v" out="*v/**"/>
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- 9. Fossato esterno (a) dove il terreno prosegue oltre le mura -->
    <all in="cWWEEEEEE" out="***aaa***" steps="1"/>
    <all in="aE/*a" out="*a/**" steps="6"/>

    <!-- LIVELLO B e C: scala piena -->
    <map scale="5 5 1" values="BEcWtgrnKwdsbvVQafFRMOoNkUTG#20#21#90#91#92#94">
      <union symbol="+" values="Wtw"/>
      <union symbol="=" values="fF"/>
      <union symbol="%" values="Wt"/>

      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="W" out="WWWWW/WWWWW/WWWWW/WWWWW/WWWWW"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="G" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="K" out="KKKKK/KKKKK/KKKKK/KKKKK/KKKKK"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="Q" out="WWWWW/WaaaW/WaaaW/WaaaW/WWWWW"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>

      <!-- B. Altezze: colonne per passi -->
      <!-- Mura di cinta W: alte 24 -->
      <all in="B W" out="W *" steps="23"/>
      <!-- Torri angolari t: alte 40 -->
      <all in="B t" out="t *" steps="39"/>
      <!-- Corpo di guardia g: porta O a z=0, muro W fino a 36 -->
      <all in="B g" out="g O" steps="1"/>
      <all in="B g" out="g W" steps="35"/>
      <prl in="g" out="W"/>

      <!-- Mastio: mura w alte 64 con due fasce finestre U, porta d con O a z=0 -->
      <all in="B w" out="w *" steps="6"/>
      <all in="B w" out="w U" steps="12"/>
      <all in="B w" out="w *" steps="20"/>
      <all in="B w" out="w U" steps="12"/>
      <all in="B w" out="w *" steps="14"/>
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d w" steps="63"/>
      <prl in="d" out="w"/>

      <!-- Mastio: interni K e scala s (due piani coperti: z=0, z=32, tetto z=64) -->
      <all steps="1"><rule in="B K" out="K f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B K" out="K B" steps="1"/>
      <all steps="30"><rule in="B K" out="K B"/><rule in="B s" out="s B"/></all>
      <all steps="1"><rule in="B K" out="K F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B K" out="K B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="K" out="F"/><rule in="s" out="F"/></prl>

      <!-- Caserma: mura V alte 32, pavimento b a z=0, tetto R a z=32 -->
      <all in="B v" out="v V" steps="31"/>
      <prl in="v" out="R"/>
      <all in="B b" out="b f" steps="1"/>
      <all in="B b" out="b B" steps="31"/>
      <prl in="b" out="R"/>

      <!-- C. Scala piena: finestre, merli, porte, scale, feritoie, tetti -->
      <import file="part-window"/>
      <prl in="U" out="w"/>

      <import file="part-battlements"/>

      <pieces piece="125" margin="24">
        <import file="part-door"/>
        <import file="part-stair"/>
        <import file="part-slits"/>
      </pieces>

      <!-- Tetto a padiglione sulla caserma -->
      <all in="RB" out="*R" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
    </map>
  </map>

  <color symbol="E" value="6E8B4F" hidden="True" name="terreno"/>
  <color symbol="H" value="FFFFFF" hidden="True" name="centro"/>
  <color symbol="c" value="C2B280" area="courtyard" name="cortile"/>
  <color symbol="W" value="7D7D7D" name="mura"/>
  <color symbol="t" value="636363" area="tower" name="torre"/>
  <color symbol="G" value="87CEEB" name="vetro"/>
  <color symbol="g" value="7D7D7D" name="corpo di guardia"/>
  <color symbol="r" value="B5A482" name="strada"/>
  <color symbol="n" value="A8A295" name="lastricato"/>
  <color symbol="K" value="C2B290" area="keep" name="mastio"/>
  <color symbol="w" value="968E7E" name="muro del mastio"/>
  <color symbol="d" value="6E4726" name="porta del mastio"/>
  <color symbol="s" value="A07855" name="scala del mastio"/>
  <color symbol="b" value="9C744F" area="barracks" name="caserma"/>
  <color symbol="v" value="D4C5A9" name="cima caserma"/>
  <color symbol="V" value="D4C5A9" name="muro della caserma"/>
  <color symbol="Q" value="7D7D7D" name="pozzo"/>
  <color symbol="a" value="4A89AA" name="acqua"/>
  <color symbol="f" value="8C6239" area="keep" name="pavimento"/>
  <color symbol="F" value="706B63" name="solaio"/>
  <color symbol="R" value="A64B3C" name="tetto"/>
  <color symbol="M" value="8A8A8A" name="merli"/>
  <color symbol="O" value="6E4726" name="porta"/>
  <color symbol="o" value="4A2E16" name="assi della porta"/>
  <color symbol="N" value="5C4033" name="cornice"/>
  <color symbol="k" value="A07855" name="gradini"/>
  <color symbol="U" value="2B2B2B" name="feritoia"/>
  <color symbol="T" value="A07855" hidden="True" name="traccia scala"/>
  <color symbol="m" value="FF00FF" hidden="True" name="marcatore"/>
  <color symbol="u" value="00FFFF" hidden="True" name="braccio"/>
  <color symbol="z" value="FFFF00" hidden="True" name="segno"/>
  <color symbol="#20" value="6E4726" hidden="True" name="porta aperta"/>
  <color symbol="#21" value="4A2E16" hidden="True" name="assi aperte"/>
  <color symbol="#90" value="FF00FF" hidden="True" name="m90"/>
  <color symbol="#91" value="FF00FF" hidden="True" name="m91"/>
  <color symbol="#92" value="FF00FF" hidden="True" name="m92"/>
  <color symbol="#94" value="FF00FF" hidden="True" name="m94"/>

  <action name="open" label="Apri la porta">
    <all><rule in="O" out="#20"/><rule in="o" out="#21"/></all>
  </action>
  <action name="close" label="Chiudi la porta">
    <all><rule in="#20" out="O"/><rule in="#21" out="o"/></all>
  </action>
</sequence>
