# model.sculpt · gemini-4-neon · 43 s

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
It does not pass: taglia Enorme, seme 1: stanza: la più grande in cui si sta in piedi ha il lato di 24 voxel (1,50 caselle), una stanza ne vuole almeno 28 (1,75) a ogni taglia: se l'area è piccola fai meno parti, non più piccole — the largest square of covered floor where a body stands (the body counted), under a ceiling at least a storey up
What the game made of it, in text:
### Seed 1 at huge: grid 150×150×120, one character = 3×3 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, c cortile, W mura, t torre, G vetro, r strada, n lastricato, w muro del mastio, a acqua, f pavimento, F solaio, M merli, O porta, o assi della porta, N cornice, k gradini, U feritoia
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEaaaEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEaaaEEEEEEEEEEEEEEEEE
EEEEEEEEEttttttttEEEEEEEEEEEEEaaaattttttttEEEEEEEE
EEEEEEEEtttttttttEEEEEEEEEEEEEaaatttttttttEEEEEEEE
EEEEEEEEtttttttttEEEEEEEEEEEEEaaatttttttttEEEEEEEE
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWtttttttttEEEEEEEE
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWtttttttttEEEEEEEE
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWWttttttttEEEEEEEE
EEEEEEEEtttttttMwwWwwMwNwwMwwMccccctttttttEEEEEEEE
EEEEEEEEMttttttwwwwwwwwwwwwwwwcccccMtttttMEEEEEEEE
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEEEWWWwwwwwwwwwwwwwwwcccccWWWaaaaaEEEEEEE
EEEEEEEEEEtMttMcccccNMcccnnccccccccMttMtaaEEEEEEEE
EEEEEEEEEttttttccccccccccnncccccccctttttttEEEEEEEE
EEEEEEEEttttttttMWWWWWWMWWWWMWWWWMttttttttEEEEEEEE
EEEEEEEEEttttttttWWWWWWWWWWWWWWWWtttttttttEEEEEEEE
EEEEEEEEtttttttttWWWWWWNWWWWWWWWWtttttttttEEEEEEEE
EEEEEEEEEttttttttaaaaaarrrrraaaaaMttttttttEEEEEEEE
EEEEEEEEtttttttttaaaaaarrrrraaaaatttttttttEEEEEEEE
EEEEEEEEEttttttttaaaaaarrrrraaaaaattttttttEEEEEEEE
EEEEEEEEEtttttttMaaaaaarrrrraaaaaMtttttttEEEEEEEEE
EEEEEEEEEEEEEEEEEaaaaaarrrrraaaaaEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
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
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000ddbdbdbdd0000000000000000ddbdbdbdd00000000
00000000dbbbbbbbd0000000000000000dbbbbbbbd00000000
00000000dbbbbbbbd0000000000000000dbbbbbbbd00000000
00000000dbbbbbbbd0000000000000000dbbbbbbbd00000000
00000000dbbbbbbbd7777777777777777dbbbbbbbd00000000
00000000dbbbbbbbb7777777777777777dbbbbbbbd00000000
00000000dbbbbbbbd7777777777777777dbbbbbbbd00000000
00000000dbbbbbbllllllljlllllll777ddbbbbbbd00000000
00000000ddbddddljjjjjjjjjjjjjlb0000ddddbdd00000000
000000000007777jjjjjjjjjjjjjjjb0000777700000000000
000000000007777ljjjjjjjjjjjjjlb0000777700000000000
000000000007777ljjjjjjjjjjjjjlb0000777700000000000
000000000007777ljjjjjjjjjjjjjl00000777700000000000
000000000007777ljjjjjjjjjjjjjlb0000777700000000000
000000000007777ljjjjjjjjjjjjjlb0000777700000000000
000000000007777ljjjjjjjjjjjjjlb0000777700000000000
000000000007777ljjjjjjjjjjjjjlb0000777700000000000
000000000007777jjjjjjjjjjjjjjj00000777700000000000
000000000007777ljjjjjjjjjjjjjlb0000777700000000000
000000000007777ljjjjjjjjjjjjjlb0000777700000000000
000000000007777ljjjjjjjjjjjjjlb0000777700000000000
000000000007777ljjjjjjjjjjjjjl20000777700000000000
00000000ddbddddllllllljlllllll00000ddddbdd00000000
00000000dbbbbbd00000000000000000000dbbbbbd00000000
00000000bbbbbbbdd777777ccbccc7777ddbbbbbbb00000000
00000000dbbbbbbbd777777cbbbbc7777dbbbbbbbd00000000
00000000bbbbbbbbd777777cbbbbc7777dbbbbbbbb00000000
00000000dbbbbbbbd777777cccccc7777dbbbbbbbd00000000
00000000bbbbbbbbb0000000000000000bbbbbbbbb00000000
00000000dbbbbbbbd0000000000000000dbbbbbbbd00000000
00000000ddbdbdbdd0000000000000000ddbdbdbdd00000000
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
...............M..M..M.M..M..M....................
...............MM.M.MM.MM.M.MM....................
...............wwwwwwwwwwwwwww....................
...............wwwwwwwwwwwwwww....................
...............wwwwwwwwwwwwwww....................
...............wwwwwwwwwwwwwww....................
...............wwwwwwwwwwwwwww....................
...............wwwwwGGwwwwwwww....................
...............wwwwwGGwwwwwwww....................
........MM.MMMMMMwwwGGwwwwwwww...MMMM.M.MM........
........MM.MMMMMMwwwGGwMMMMMww...MMMMtM.MM........
........tttttttttwwwwwwMMMMMww...ttttttttt........
........tttttttttwwwwwwWWWWWww...ttttttttt........
........tttttttttwwwwwwWWWWWww...ttttttttt........
........tttttttttwwwwwwNooooOw...ttttttttt........
........tttttttttwwwwwwNooooOw...ttttttttt........
........tttttttttWWWWWWNooooOWWWWttttttttt........
........tttttttttWWWWWWNooooOWWWWttttttttt........
........tttttttttWWWWWWNooooOWWWWttttttttt........
........tttttttttWWWWWWNooooOWWWWttttttttt........
........tttttttttWWWWWWNooooOWWWWttttttttt........
........tttttttttWWWWWWNooooOWWWWttttttttt........
........tttttttttWWWWWWNooooOWWWWttttttttt........
........tttttttttWWWWWWrooooEWWWWttttttttt........
```
Right side (looking from the right):
```
...................M.M..M..M.M..M.................
..................MM.MM.M.MM.MM.M.................
..................wwwwwwwwwwwwwww.................
..................wwwwwwwwwwwwwww.................
..................wwwwwwwwwwwwwww.................
..................wwwwwwwwwwwwwww.................
..................wwwwwwwwwwwwwww.................
..................wwGGwwwGGwwwGNw.................
..................wwGGwwwGGwwwGGww................
............M.MMMMMMGGwwwGGwwwGGwMMMMMM.MM........
............MtMMMMMMGGwwwGGwwwGGwMMMMMM.MM........
............ttttttttwwwwwwwwwwwwwttttttttt........
............ttttttttwwwwwwwwwwwwwttttttttt........
............ttttttttwwwwwwwwwwwwwttttttttt........
............ttttttttwwwwwwwwwwwwwttttttttt........
............ttttttttwwwwwwwwwwwwwttttttttt........
............ttttttttWWWWWWWWWWWWWttttttttt........
............ttttttttWWWWWWWWWWWWWttttttttt........
............ttttttttWWWWWWWWWWWWWttttttttt........
............ttttttttWWWWWWWWWWWWWttttttttt........
............ttttttttWWWWWWWWWWWWWttttttttt........
............ttttttttWWWWWWWWWWWWWttttttttt........
............ttttttttWWWWWWWWWWWWWttttttttt........
...........EttttttttWWWWWWWWWWWWWttttttttt........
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
..................................................
..................................................
..................................................
..................................................
........ttttttttt................ttttttttt........
........ttttttttt................ttttttttt........
........ttttttttt................ttttttttt........
........tttttttttWWWWWWWWWWWWWWWWttttttttt........
........tttttttttWWWWWWWWWWWWWWWWttttttttt........
........tttttttttWWWWWWWWWWWWWWWWttttttttt........
........tttttttwwwwwwwwwwwwwww.....ttttttt........
........tttttttwwwwwwwwwwwwwww.....ttttttt........
............WWWww.....kkk....w.....WWW............
............WWWww.....kkk..........WWW............
............WWWww.....kkk....G.....WWW............
............WWWww...........ww.....WWW............
............WWWww...........ww.....WWW............
............WWWww............w.....WWW............
............WWWww..................WWW............
............WWWww............w.....WWW............
............WWWww...........ww.....WWW............
............WWWww...........ww.....WWW............
............WWWww..................WWW............
............WWWww..................WWW............
............WWWwwwww..woooooow.....WWW............
.........tttttt....................tttttt.........
........ttttttt....................ttttttt........
........tttttttttWWWWWWoooooNWWWWttttttttt........
........tttttttttWWWWWWooooooWWWWttttttttt........
........tttttttttWWWWWWooooooWWWWttttttttt........
........ttttttttt................ttttttttt........
........ttttttttt................ttttttttt........
........ttttttttt................ttttttttt........
.........ttttttt..................ttttttt.........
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
..................................................
..................................................
..................................................
..................................................
...............wwwwwww..www..w....................
...............wwwwwww..www..w.....M..............
...............ww.................................
...............ww.................................
...............ww...........ww....................
...............ww...........ww....................
...............ww............w....................
...............ww.................................
...............ww.................................
...............ww...........ww....................
...............ww...........ww....................
...............ww............w....................
...............ww.................................
...............ww............G....................
...............wwwww..wwwwwwww....................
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
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEaaaaEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEaaaaEEEEEEEEEEEEEEEEEEEEEEEEEEEE   0000000000ddddddddd0000000000000000ddddddddd000000
EEEEEEEEEEttttttttaaaaEEEEEEEEEEEEEttttttttEEEEEEE   0000000000dbbbbbbbd0000000000000000dbbbbbbbd000000
EEEEEEEEEEttttttttaaaaEEEEEEEEEEEEEttttttttEEEEEEE   0000000000dbbbbbbbd0000000000000000dbbbbbbbd000000
EEEEEEEEEEttttttttaaaaEEEEEEEEEEEEEttttttttEEEEEEE   0000000000dbbbbbbbd0000000000000000dbbbbbbbd000000
EEEEEEEEEEttttttttWWWWWWWWWWWWWWWWWttttttttEEEEEEE   0000000000dbbbbbbbd7777777777777777dbbbbbbbd000000
EEEEEEEEEEttttttttWWWWWWWWWWWWWWWWWttttttttEEEEEEE   0000000000dbbbbbbbd7777777777777777bbbbbbbbd000000
EEEEEEEEEEttttttttWWWWWWWWWWWWWWWWWttttttttEEEEEEE   0000000000dbbbbbbbd7777777777777777dbbbbbbbd000000
EEEEEEEEEEtttttttcccccMwwMwMwwWwwWwttttttttEEEEEEE   0000000000dbbbbbbdd77llllljllllllljllbbbbbbd000000
EEEEEEEEEEMtttttMcccccwwwwwwwwwwwwwwwttttttEEEEEEE   0000000000ddddbdd0000ljjjjjjjjjjjjjjldbddddd000000
EEEEEEEEaaaaaWWWWcccccwFFFFFFFFFFFFwwWWWEEEEEEEEEE   000000000000077770000jjjjjjjjjjjjjjjj7770000000000
EEEEEEEEaaaaaWWWWcccccwFFFFFFFFFFFFwwWWWEEEEEEEEEE   000000000000077770000ljjjjjjjjjjjjjjl7770000000000
EEEEEEEEaaaaaWWWWcccccwFFFFFFFFFFFFwwWWWEEEEEEEEEE   000000000000077770000ljjjjjjjjjjjjjjl7770000000000
EEEEEEEEaaaaaWWWWcccccwFFFFFFFFFFFFwwWWWEEEEEEEEEE   000000000000077770000ljjjjjjjjjjjjjjl7770000000000
EEEEEEEEaaaaaWWWWcccccwFFFFFFFFFFFFwwWWWEEEEEEEEEE   000000000000077770000ljjjjjjjjjjjjjjl7770000000000
EEEEEEEEaaaaaWWWWcccccwFFFFFFFFFFFFwwWWWEEEEEEEEEE   000000000000077770000ljjjjjjjjjjjjjjl7770000000000
EEEEEEEEaaaaaWWWWcccccwFFFFFFFFFFFFwwWWWEEEEEEEEEE   000000000000077770000ljjjjjjjjjjjjjjl7770000000000
EEEEEEEEaaaaaWWWWcccccwFFFFFFFFFFFFwwWWWEEEEEEEEEE   000000000000077770000ljjjjjjjjjjjjjjl7770000000000
EEEEEEEEaaaaaWWWWcccccwFFFFFFFFFFFFwwWWWEEEEEEEEEE   000000000000077770000jjjjjjjjjjjjjjjj7770000000000
EEEEEEEEaaaaaWWWWcccccwFFFFFFFFFFFFwwWWWEEEEEEEEEE   000000000000077770000ljjjjjjjjjjjjjjl7770000000000
EEEEEEEEaaaaaWWWWcccccwFFFFFFFFFFFFwwWWWEEEEEEEEEE   000000000000077770000ljjjjjjjjjjjjjjl7770000000000
EEEEEEEEEaaaaWWWWcccccwwFFFFFFFFFFFwwWWWEEEEEEEEEE   0000000000ddddbdd0000ljjjjjjjjjjjjjjldbddddd000000
EEEEEEEEEEtttttttcccccwwwwwwwwwwwwwwwttttttEEEEEEE   0000000000dbbbbbd0000ljjjjjjjjjjjjjjlbbbbbbd000000
EEEEEEEEEEttttttttWWWWWNNWWWNNWWWWWttttttttEEEEEEE   0000000000dbbbbbbdd77llllljllllllljllbbbbbbd000000
EEEEEEEEEEttttttttWWWWWWWWWWWWWWWWWttttttttEEEEEEE   0000000000dbbbbbbbd7777bbbbbb777777dbbbbbbbd000000
EEEEEEEEEEttttttttWWWWWNWWWWMWWWWWWttttttttEEEEEEE   0000000000dbbbbbbbb7777cbbbbc777777dbbbbbbbd000000
EEEEEEEEEEttttttttWWWWWMWWWWMWWWWWWttttttttEEEEEEE   0000000000dbbbbbbbd7777ccbccc777777dbbbbbbbd000000
EEEEEEEEEEttttttttaaaaErrrrrEEEEEEEttttttttEEEEEEE   0000000000dbbbbbbbd0000000000000000dbbbbbbbd000000
EEEEEEEEEEttttttttaaaaErrrrrEEEEEEEttttttttEEEEEEE   0000000000dbbbbbbbd0000000000000000dbbbbbbbd000000
EEEEEEEEEEMtttttttaaaaErrrrrEEEEEEEMtttttttEEEEEEE   0000000000ddddddddd0000000000000000ddddddddd000000
EEEEEEEEEEEEEEEEEEaaaaErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEaaEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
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
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEaaaEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEaaaEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEMtttttttMEEEEEEEEEEEEEaaaMtttttttMEEEEEEEE   00000000ddbdbdbdd0000000000000000ddbdbdbdd00000000
EEEEEEEEtttttttttEEEEEEEEEEEEEaaatttttttttEEEEEEEE   00000000dbbbbbbbd0000000000000000dbbbbbbbd00000000
EEEEEEEEtttttttttEEEEEEEEEEEEEaaatttttttttEEEEEEEE   00000000dbbbbbbbd0000000000000000dbbbbbbbd00000000
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWMttttttttEEEEEEEE   00000000dbbbbbbbd7777777777777777dbbbbbbbd00000000
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWtttttttttEEEEEEEE   00000000dbbbbbbbd7777777777777777bbbbbbbbd00000000
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWWttttttttEEEEEEEE   00000000dbbbbbbbd7777777777777777dbbbbbbbd00000000
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWMttttttttEEEEEEEE   00000000dbbbbbbllllllljlllllll777ddbbbbbbd00000000
EEEEEEEEEttttttwwwwwwwwwwwwwwwccccctttttttEEEEEEEE   00000000dbbbbbbljjjjjjjjjjjjjl00000dbbbbbd00000000
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE   00000000ddbddddljjjjjjjjjjjjjlb0000ddddbdd00000000
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE   000000000007777ljjjjjjjjjjjjjlb0000777700000000000
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE   000000000007777ljjjjjjjjjjjjjlb0000777700000000000
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE   000000000007777jjjjjjjjjjjjjjj20000777700000000000
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE   000000000007777ljjjjjjjjjjjjjlb0000777700000000000
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE   000000000007777ljjjjjjjjjjjjjlb0000777700000000000
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE   000000000007777ljjjjjjjjjjjjjlb0000777700000000000
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE   000000000007777ljjjjjjjjjjjjjlb0000777700000000000
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE   000000000007777ljjjjjjjjjjjjjl00000777700000000000
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE   000000000007777ljjjjjjjjjjjjjlb0000777700000000000
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE   000000000007777ljjjjjjjjjjjjjlb0000777700000000000
EEEEEEEEEEEEWWWwwFFFFFFFFFFFwwcccccWWWaaaaaEEEEEEE   000000000007777jjjjjjjjjjjjjjjb0000777700000000000
EEEEEEEEEEEEWWWwwwwwwwwwwwwwwwcccccWWWaaaaaEEEEEEE   000000000007777ljjjjjjjjjjjjjlb0000777700000000000
EEEEEEEEEEEEWWWMwwwwwwwwwwwwwMcccccWWWaaaaaEEEEEEE   00000000ddbddddllllllljlllllll00000ddddbdd00000000
EEEEEEEEEttttttccccccccccccnccccccctttttttEEEEEEEE   00000000dbbbbbd00000000000000000000dbbbbbd00000000
EEEEEEEEttttttttcWWWWWWcWWWncWWWWcttttttttEEEEEEEE   00000000dbbbbbbdd777777cccccc7777ddbbbbbbd00000000
EEEEEEEEtttttttttWWWWWWWWWWWWWWWWWttttttttEEEEEEEE   00000000dbbbbbbbd777777bbbbbb7777dbbbbbbbd00000000
EEEEEEEEtttttttttWWWWWWNWWWWMWWWWtttttttttEEEEEEEE   00000000dbbbbbbbb777777cbbbbc7777bbbbbbbbd00000000
EEEEEEEEtttttttttWWWWWWMWWWWMWWWWMttttttttEEEEEEEE   00000000dbbbbbbbd777777ccbccc7777dbbbbbbbd00000000
EEEEEEEEtttttttttaaaaaarrrrraaaaatttttttttEEEEEEEE   00000000dbbbbbbbd0000000000000000dbbbbbbbd00000000
EEEEEEEEtttttttttaaaaaarrrrraaaaatttttttttEEEEEEEE   00000000dbbbbbbbd0000000000000000dbbbbbbbd00000000
EEEEEEEEMtttttttMaaaaaarrrrraaaaaMtttttttMEEEEEEEE   00000000ddbdbdbdd0000000000000000ddbdbdbdd00000000
EEEEEEEEEEEEEEEEEaaaaaarrrrraaaaaEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEaaaaaarrrrraaaaaEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
How much the plans of the seeds differ: 0.51 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 150×150×120, 190 nodi, 801 passi, finito in 793 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=centro (marcatore), E=terreno (marcatore), c=cortile, W=mura, t=torre, G=vetro, r=strada, n=lastricato, K=mastio, w=muro del mastio, d=porta del mastio, s=scala del mastio, a=acqua, m=marcatore (marcatore), z=segno (marcatore), g=corpo di guardia, f=pavimento, F=solaio, M=merli, O=porta, o=assi della porta, N=cornice, k=gradini, U=feritoia, T=traccia scala (marcatore), #90=m90 (marcatore), #91=m91 (marcatore), #92=m92 (marcatore), #94=m94 (marcatore), #93=? (marcatore), #95=? (marcatore), #96=? (marcatore), #97=? (marcatore).
Alla fine: t 92832, w 45973, W 40020, E 13500, o 6510, U 3168, k 2720, M 2316, F 2290, N 1438, a 1275, f 1225, c 950, G 610, r 525, O 240, n 25.
  #3 map scala 1/5 1/5 1: ×1, 900 celle x0-29 y0-29 z0-119, passi 1
#4-61 all×27, one×7, prl×7, path×1: 606 celle x0-29 y0-29 z0, passi 2-116
   #64 map scala 5 5 1: ×1, 22500 celle x0-149 y0-149 z0-119, passi 117
   #65 all . W → W * passi=23: ×23, 37950 celle x35-114 y45-114 z1-23, passi 118-140, .→W 37950
   #66 all . t → t * passi=39: ×39, 93600 celle x25-124 y35-124 z1-39, passi 141-179, .→t 93600
#67-70 all×3, prl×1: 15300 celle x45-89 y55-114 z0-36, passi 180-222
   #71 all . w → w U passi=12: ×12, 17400 celle x45-89 y55-99 z6-18, passi 223-234, w→U 8700, .→w 8700
   #72 all . w → w * passi=20: ×20, 14500 celle x45-89 y55-99 z19-38, passi 235-254, .→w 14500
   #73 all . w → w U passi=12: ×12, 17400 celle x45-89 y55-99 z38-50, passi 255-266, w→U 8700, .→w 8700
   #74 all . w → w * passi=14: ×14, 10150 celle x45-89 y55-99 z51-64, passi 267-280, .→w 10150
#75-80 all×5, prl×1: 14575 celle x50-84 y60-99 z0-64, passi 281-348
   #81 all . K → K . (+1) passi=30: ×30, 73500 celle x50-84 y60-94 z2-32, passi 349-378, K→. 30750, .→K 30750, s→. 6000, .→s 6000
     r1 . K → K . ×30750; r2 . s → s . ×6000
   #82 all . K → K F (+1) passi=1: ×1, 2450 celle x50-84 y60-94 z32-33, passi 379, K→F 1025, .→K 1025, s→F 200, .→s 200
     r1 . K → K F ×1025; r2 . s → s F ×200
   #83 all . K → K . (+1) passi=31: ×31, 75950 celle x50-84 y60-94 z33-64, passi 380-410, K→. 31775, .→K 31775, s→. 6200, .→s 6200
     r1 . K → K . ×31775; r2 . s → s . ×6200
#84-100 prl×1, all×1: 7013 celle x44-90 y54-100 z6-64, passi 411-412
#101-124 prl×11, all×10: 13934 celle x44-90 y54-100 z6-49, passi 413-521
   #125 prl U → w: ×1, 13988 celle x45-89 y55-99 z6-49, passi 522, U→w 13988
#130-136 all×5, prl×2: 4253 celle x25-124 y35-124 z7-70, passi 523-536
   #137 pieces 125×125, margine 24 (i suoi nodi girano un pezzo alla volta: qui non si contano): ×1, 13815 celle x25-124 y35-124 z0-37, passi 537, W→o 4234, t→U 3168, .→k 2550, w→o 2059, +9, 4 pezzi di 125×125 (margine 24) in 0.1 s, il più lento 0.1 s
Senza effetto (non hanno mai cambiato una cella):
#8 prl z → m passi=1
#9 all mE → mm: in quel momento nella griglia non c'erano celle "m"
#10 all m/c → c/*: in quel momento nella griglia non c'erano celle "m"
#18 prl z → m passi=1
#19 all m/E → m/m: in quel momento nella griglia non c'erano celle "m"
#20 all E/m → m/m: in quel momento nella griglia non c'erano celle "m"
#21 all cm → *c: in quel momento nella griglia non c'erano celle "m"
#29 one cEEEEEEEEEEEEEE → *u************* passi=2: le celle cercate c'erano, ma mai disposte come nel pattern
#30 all uE → *u passi=10: in quel momento nella griglia non c'erano celle "u"
#31 all E/u → u/* passi=5: in quel momento nella griglia non c'erano celle "u"
#32 all u/E → */u passi=5: in quel momento nella griglia non c'erano celle "u"
#33 prl u → c: in quel momento nella griglia non c'erano celle "u"
… e altri 28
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
    <all in="E/[Hc]" out="c/*" symmetry="()" steps="5"/>
    <all in="[Hc]/E" out="*/c" symmetry="()" steps="5"/>
    <all in="[Hc]E" out="*c" symmetry="(x)" steps="6"/>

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

    <!-- 6. Mastio K rettangolare (7x8 celle interne = 35x40 voxel) il piu lontano possibile dalla strada r -->
    <one in="cccccccccc/cccccccccc/cccccccccc/cccccccccc/cccccccccc/cccccccccc/cccccccccc/cccccccccc/cccccccccc/cccccccccc" out="**********/**********/**********/**********/****K*****/**********/**********/**********/**********/**********" steps="1"><field for="K" from="r" on="cGr"/></one>
    <all in="Kc" out="*K" symmetry="(x)" steps="3"/>
    <all in="K/c" out="*/K" symmetry="()" steps="4"/>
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
