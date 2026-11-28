# model.sculpt · gemini-4-neon · 51 s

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
- c: cortile interno (unione di rettangoli cresciuta dal centro, con bracci variabili per seme)
- W: mura di cinta (spesse 2 celle, con camminamento e merli in cima)
- t: torri d'angolo (3x3 sugli spigoli esterni delle mura, merlate)
- G: corpo di guardia (porta principale sul fronte, piu' alto delle mura)
- r: strada esterna dritta fino al bordo
- n: selciato interno dal corpo di guardia al mastio
- K, i, s, d: mastio a due piani (mura K con finestre e merli, interno i, scala s, porta d), posto il piu' lontano possibile dalla porta
- b, v, y: caserme addossate alle mura con tetto a falde (dove il cortile e' ampio)
- q: pozzo nel cortile
- a: fossato attorno alle mura (dove c'e' spazio oltre la cinta, a Gargantuan)
- f: alberi esterni (a Gargantuan)
I semi cambiano la forma del cortile, la posizione del mastio, del pozzo, delle caserme e degli alberi.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEcuWtGrnKisdbvyqafz">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Cortile base attorno al centro H (15x13 celle) -->
    <all in="E/[Hc]" out="c/*" symmetry="()" steps="6"/>
    <all in="[Hc]/E" out="*/c" symmetry="()" steps="6"/>
    <all in="[Hc]E" out="*c" symmetry="(x)" steps="7"/>

    <!-- Variazione per seme: bracci del cortile dove c'e' terreno libero -->
    <one in="cEEEEEE" out="z******" steps="2"/>
    <all in="zEEEEEE" out="*z*****" steps="2"/>
    <all in="zE" out="*z" steps="1"/>
    <prl in="z" out="c"/>
    <all in="cE/*c" out="*c/**" steps="2"/>

    <!-- A Gargantuan (molto terreno libero): bracci ampi del cortile -->
    <one in="cEEEEEEEEEEEEEEEE" out="z****************" steps="3"/>
    <markov><sequence>
      <prl p="0.08" in="z" out="c"/>
      <all in="zEEEEEEEEEE" out="*z*********" steps="1"/>
    </sequence></markov>
    <all in="zE" out="*z" steps="3"/>
    <prl in="z" out="c"/>
    <all in="cE/*c" out="*c/**" steps="6"/>

    <!-- Mura di cinta W (2 celle di spessore attorno al cortile, angoli pieni) -->
    <all in="cE" out="*W" steps="1"/>
    <all in="WE/*W" out="*W/**"/>
    <all in="WE" out="*W" steps="1"/>
    <all in="WE/*W" out="*W/**"/>

    <!-- Torri t (3x3) su ogni spigolo esterno delle mura -->
    <all in="EE/EW" out="**/*t" steps="1"/>
    <all steps="1">
      <rule in="t[EW]" out="*t"/>
      <rule in="t*/*[EW]" out="**/*t"/>
    </all>

    <!-- Corpo di guardia G e strada r dritti verso il fronte (y grande) -->
    <all in="H/c" out="*/z" symmetry="()" steps="1"/>
    <all in="z/c" out="*/z" symmetry="()"/>
    <all in="[zG]/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl><rule in="z" out="c"/><rule in="H" out="c"/></prl>

    <!-- Mastio (K, i, s, d): posto il piu' lontano possibile dal corpo di guardia, con spazio per scala -->
    <prl in="c" out="u"/>
    <all in="Wu" out="*c" steps="5"/>
    <one in="u" out="i" steps="1"><field for="i" from="G" on="cuG"/></one>
    <prl in="u" out="c"/>
    <all in="ci" out="i*" symmetry="()" steps="3"/>
    <all in="ic" out="*i" symmetry="()" steps="4"/>
    <all in="c/i" out="i/*" symmetry="()" steps="2"/>
    <all in="i/c" out="*/i" symmetry="()" steps="3"/>
    <all in="ic" out="*K" steps="1"/>
    <all in="Kc/*K" out="*K/**"/>
    <one in="KKKKKKKKKK/KiiiiiiiiK/KiiiiiiiiK" out="**********/K**ssss**K/K**ssss**K" symmetry="()" steps="1"/>
    <one in="iii/KKK/ccc" out="***/ddd/***" symmetry="()" steps="1"/>

    <!-- Selciato interno n dalla porta del mastio al corpo di guardia -->
    <path from="d" to="G" on="c" color="n" inertia="True" steps="1"/>
    <all in="nc" out="*n" symmetry="(x)" steps="1"/>

    <!-- Caserme (b, v, y) addossate alle mura dove il cortile e' ampio -->
    <one in="Wcccccc/Wcccccc/Wcccccc/Wcccccc/Wcccccc/Wcccccc/Wcccccc" out="Wvvvvvv/Wvbbbbv/Wvbbbbv/Wvbbbbv/Wvbbbbv/Wvbbbbv/Wvvvvvv" steps="2"/>
    <one in="bbb/vvv/ccc" out="***/yyy/***" steps="2"/>

    <!-- Pozzo q nel cortile -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**q**/*****/*****" steps="1"/>

    <!-- Fossato a attorno alle mura dove c'e' terreno libero (Gargantuan) -->
    <all in="cWWEEEEEE" out="***aaa***" steps="1"/>
    <all in="[Wt]E/*a" out="*a/**" steps="12"/>
    <all in="aE/*a" out="*a/**" steps="6"/>

    <!-- Alberi f esterni (Gargantuan) -->
    <one in="EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE" out="*******/*******/*******/***f***/*******/*******/*******" steps="12"/>

    <!-- Scala completa (5x5 voxel per cella di pianta) -->
    <map scale="5 5 1" values="BEcrnaWtgKvpFRqLfAdyhiswbzOoNTkMUG#20#21#90#91#92#94">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="W" out="WWWWW/WWWWW/WWWWW/WWWWW/WWWWW"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="G" out="AAAAA/AAAAA/AAAAA/AAAAA/AAAAA"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="y" out="yyyyy/yyyyy/yyyyy/yyyyy/yyyyy"/>
      <rule in="K" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="v" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="q" out="qqqqq/qaaaq/qaaaq/qaaaq/qqqqq"/>
      <rule in="f" out="EEEEE/EEEEE/EEzEE/EEEEE/EEEEE"/>

      <union symbol="+" values="WtgKv"/>
      <union symbol="%" values="WtgK"/>
      <union symbol="=" values="pF"/>

      <!-- B. Altezze: colonne per passi -->
      <!-- Mura di cinta W (24) e torri t (40) -->
      <all in="B W" out="W *" steps="23"/>
      <all in="B t" out="t *" steps="39"/>

      <!-- Corpo di guardia G (porta O alla base, muro g fino a 36) -->
      <all in="B A" out="A O" steps="1"/>
      <all in="B A" out="A g" steps="35"/>
      <prl in="A" out="g"/>

      <!-- Porta del mastio d (porta O alla base, muro K fino a 64) -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d K" steps="63"/>
      <prl in="d" out="K"/>

      <!-- Porta della caserma y (porta O alla base, muro v fino a 32, tetto R) -->
      <all in="B y" out="y O" steps="1"/>
      <all in="B y" out="y v" steps="31"/>
      <prl in="y" out="R"/>

      <!-- Mura del mastio K (2 piani, 64, con due fasce finestre U) -->
      <all in="B h" out="h K" steps="8"/>
      <all in="B h" out="h U" steps="12"/>
      <all in="B h" out="h K" steps="20"/>
      <all in="B h" out="h U" steps="12"/>
      <all in="B h" out="h K" steps="12"/>
      <prl in="h" out="K"/>

      <!-- Interno del mastio i e zona scala s (2 piani: pavimento p, striscia T, solaio F, copertura F) -->
      <all steps="1"><rule in="B i" out="i p"/><rule in="B s" out="s p"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B i" out="i B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B i" out="i F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B i" out="i B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="i" out="F"/><rule in="s" out="F"/></prl>

      <!-- Caserme v e b (1 piano, 32, con tetto R) -->
      <all in="B w" out="w v" steps="32"/>
      <prl in="w" out="R"/>
      <all in="B b" out="b p" steps="1"/>
      <all in="B b" out="b B" steps="31"/>
      <prl in="b" out="R"/>

      <!-- Pozzo q e alberi f -->
      <all in="B q" out="q *" steps="5"/>
      <all in="B z" out="z L" steps="14"/>
      <prl in="z" out="f"/>
      <all in="fB" out="*f" steps="5"/>
      <all in="B f" out="f *" steps="5"/>

      <!-- C. Scala completa: porte, scale, finestre, merli, feritoie, tetti -->
      <pieces piece="125" margin="24">
        <import file="part-door"/>
        <import file="part-stair"/>
      </pieces>

      <import file="part-window"/>
      <prl in="U" out="K"/>

      <import file="part-battlements"/>
      <import file="part-slits"/>

      <!-- Tetti a falde sulle caserme -->
      <all in="RB" out="*R" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
    </map>
  </map>

  <color symbol="E" value="#6b8e4e" hidden="True" name="terreno"/>
  <color symbol="H" value="#ffffff" hidden="True" name="centro"/>
  <color symbol="c" value="#b8a98a" area="courtyard" name="cortile"/>
  <color symbol="r" value="#a89878" name="strada"/>
  <color symbol="n" value="#9c8d70" name="selciato"/>
  <color symbol="a" value="#3d6e85" area="moat" name="fossato"/>
  <color symbol="W" value="#7d7870" name="mura di cinta"/>
  <color symbol="t" value="#635f58" area="tower" name="torre"/>
  <color symbol="g" value="#59544d" area="gatehouse" name="corpo di guardia"/>
  <color symbol="K" value="#6b665e" area="keep" name="mura del mastio"/>
  <color symbol="v" value="#787268" area="barracks" name="mura della caserma"/>
  <color symbol="p" value="#a68358" name="pavimento in legno"/>
  <color symbol="F" value="#8f704a" name="solaio"/>
  <color symbol="R" value="#9e4736" name="tetto in tegole"/>
  <color symbol="q" value="#5e5a54" name="pozzo"/>
  <color symbol="L" value="#5c4028" name="tronco"/>
  <color symbol="f" value="#3b6b35" name="chioma"/>
  <color symbol="O" value="#6e4726" name="porta"/>
  <color symbol="o" value="#4a2e16" name="assi della porta"/>
  <color symbol="N" value="#4d4942" name="cornice in pietra"/>
  <color symbol="k" value="#7d5c38" name="gradini"/>
  <color symbol="M" value="#878278" name="merli"/>
  <color symbol="U" value="#262421" name="feritoia"/>
  <color symbol="G" value="#87b8cc" name="vetro"/>
  <color symbol="#20" value="#6e4726" hidden="True" name="porta aperta"/>
  <color symbol="#21" value="#4a2e16" hidden="True" name="assi aperte"/>

  <action name="open" label="Apri le porte">
    <all>
      <rule in="O" out="#20"/>
      <rule in="o" out="#21"/>
    </all>
  </action>
  <action name="close" label="Chiudi le porte">
    <all>
      <rule in="#20" out="O"/>
      <rule in="#21" out="o"/>
    </all>
  </action>
</sequence>
It does not pass: taglia Enorme, seme 1: piani: 1 (serve ≥ 2); stanza: la più grande in cui si sta in piedi ha il lato di 24 voxel (1,50 caselle), una stanza ne vuole almeno 28 (1,75) a ogni taglia: se l'area è piccola fai meno parti, non più piccole — the covered storeys a body reaches on foot from the front of the box, through the door the action open takes away, climbing stairs in line
What the game made of it, in text:
### Seed 1 at huge: grid 150×150×120, one character = 3×3 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, c cortile, W mura di cinta, t torre, G vetro, r strada, n selciato, K mura del mastio, v mura della caserma, q pozzo, a fossato, g corpo di guardia, p pavimento in legno, F solaio, R tetto in tegole, O porta, o assi della porta, N cornice in pietra, M merli, U feritoia
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaEEEEEEE
EEEEEEEEEEaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaEEEEEEE
EEEEEEEEEEaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaEEEEEEE
EEEMttttaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaMttttEEEEEEE
EEEtttttaaaaaaaaaaaaaaaaaaaaaaaaaaaaaatttttEEEEEEE
EEEtttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEEEEEEE
EEEtttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEEEEEEE
EEEMttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMttttEEEEEEE
EEEEEWWWFFFFFFFFFFKMccccccccccccccccccWWWWEEEEEEEE
EEEEEWWWFFFFFFFFFFKKccccccccccccccccccWWWWEEEEEEEE
EEEEEWWWFFFFFFFFFFKKccccccccccccccccccWWWWEEEEEEEE
EEEEEWWWFFFFFFFFFFKKccccccccccccccccccWWWWEEEEEEEE
EEEEEWWWFFFFFFFFFFKKccccccccccccccccccWWWWEEEEEEEE
EEEEEWWWFFFFFFFFFFKKccccccccccccccccccWWWWEEEEEEEE
EEEEEWWWFFFFFFFFFFKKccccccccRRRRRRRRRRWWWWEEEEEEEE
EEEEEWWWFFFFFFFFFFKKccccccccRRRRRRRRRRRWWWEEEEEEEE
EEEEEWWWKKKKKKKKKKKKccccccccRRRRRRRRRRRWWWEEEEEEEE
EEEEEWWWMKKKKKKKKKKMccccccccRRRRRRRRRRRWWWEEEEEEEE
EEEEEWWWccccnnnnncccccccccccRRRRRRRRRRRWWWEEEEEEEE
EEEEEWWWccccnnnnncccccccccccRRRRRRRRRRRWWWEEEEEEEE
EEEEEWWWccccnnnnncccccccccccRRRRRRRRRRRWWWEEEEEEEE
EEEEEWWWccccnnnnncccccccqcccRRRRRRRRRRRWWWEEEEEEEE
EEEEEWWWccccnnnnnccccccqqcccRRRRRRRRRRRWWWEEEEEEEE
EEEEEWWWccccnnnnncccccccccccRRRRRRRRRRRWWWEEEEEEEE
EEEEEWWWccccnnnnncccccccccccRRRRRRRRRRRWWWEEEEEEEE
EEEEEWWWccccnnnnncccccccccccRRRRRRRRRRRWWWEEEEEEEE
EEEEEWWWccccnnnnncccccccccccRRRRRRRRRRWWWWEEEEEEEE
EEEEEWWWccccnnnnncccccccccccccccccccccWWWWEEEEEEEE
EEEEEWWWccccnnnnnnnnnnnnnnncccccccccccWWWWEEEEEEEE
EEEEEWWWccccnnnnnnnnnnnnnnncccccccccccWWWWEEEEEEEE
EEEtttttWWWWWWWWWWWWWWWNggggMWWWWWWWWWWttttEEEEEEE
EEEEttttWWWWWWWWWWWWWWWgggggNWWWWWWWWWtttttEEEEEEE
EEEtttttWWWWWWWWWWWWWWWgggggNWWWWWWWWWtttttEEEEEEE
EEEEttttaaaaaaaaaaaaaaarrrrraaaaaaaaaatttttEEEEEEE
EEEMttttaaaaaaaaaaaaaaarrrrraaaaaaaaaaattttEEEEEEE
EEEaaaaaaaaaaaaaaaaaaaErrrrraaaaaaaaaaaaaaaEEEEEEE
EEEaaaaaaaaaaaaaaaaaEEErrrrraaaaaaaaaaaaaaaEEEEEEE
EEEaaaaaaaaaaaaaaaaaEEErrrrraaaaaaaaaaaaaaaEEEEEEE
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
000dddddd00000000000000000000000000000ddbddd000000
000dbbbbd77777777777777777777777777777dbbbbd000000
000dbbbbd77777777777777777777777777777dbbbbd000000
000dbbbbd77777777777777777777777777777dbbbbd000000
000dddddd77777777777777777777777777777dddddd000000
00000777jjjjjjjjjjjl000000000000000000777700000000
00000777jjjjjjjjjjjl200000000000000000777700000000
00000777jjjjjjjjjjjl200000000000000000777700000000
00000777jjjjjjjjjjjlc00000000000000000777700000000
00000777jjjjjjjjjjjlc00000000000000000777700000000
00000777jjjjjjjjjjjlc00000000000000000777700000000
00000777jjjjjjjjjjjlc00000009999999999977700000000
00000777jjjjjjjjjjjl20000000aaaaaaaaaa977700000000
00000777jjjjjjjjjjjl20000000aaaaaaaaaa977700000000
00000777lljlllllllll00000000aabbbbbbaa977700000000
0000077770000000ccc000000000aabbbbbbaa977700000000
0000077770000000000000000000aabbbbbbaa977700000000
0000077770000000000000000000aabbbbbbaa977700000000
0000077770000000000000011000aabbbbbbaa977700000000
0000077770000000000000011000aabbbbbbaa977700000000
0000077770000000000000000000aabbbbbbaa977700000000
0000077770000000000000000000aaaaaaaaaa977700000000
0000077770000000000000000000aaaaaaaaaa977700000000
00000777700000000000000000009999999999977700000000
00000777700000000000000000000000000000777700000000
00000777700000000000000000000000000000777700000000
000ddbddd77777777777777ccbccc777777777dddddd000000
000dbbbbd77777777777777cbbbbc777777777dbbbbd000000
000dbbbbd77777777777777cbbbbc777777777dbbbbd000000
000bbbbbd77777777777777cccccc777777777dbbbbd000000
000dbbbbd00000000000000000000000000000dbbbbd000000
000dddddd00000000000000000000000000000dddddd000000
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
.........M.M....M..M..............................
........MM.MM.M.M.MM..............................
........KKKKKKKKKKKK..............................
........KKKKKKKKKKKK..............................
........KKKKKKKKKKKK..............................
........KKKKKKKKKKKK..............................
........KKKKKKKKKKKK..............................
........KKKKKKKKGGGK..............................
........KKKKKKKKGGGK..............................
...MMMMMKKKKKKKKGGGK..................MMMMM.......
...MMMMMKKKKKKKKNKNK...MMMMM..........MMMMM.......
...tttttKKKKKKKKKKKK...MMMMM...RRRR...ttttt.......
...tttttKKKKKKKKKKKK...ggggg.RRRRRRRR.ttttt.......
...tttttKKKKKKKKKKKK...gggggvvNNNNNvvvttttt.......
...tttttKKoooooKKKKK...Ooooovvooooovvvttttt.......
...tttttKKoooooKKKKK...Ooooovvooooovvvttttt.......
...tttttWWWWWWWWWWWWWWWNooooOWWWWWWWWWttttt.......
...tttttWWWWWWWWWWWWWWWNooooOWWWWWWWWWttttt.......
...tttttWWWWWWWWWWWWWWWNooooOWWWWWWWWWttttt.......
...tttttWWWWWWWWWWWWWWWNooooOWWWWWWWWWttttt.......
...tttttWWWWWWWWWWWWWWWNooooOWWWWWWWWWttttt.......
...tttttWWWWWWWWWWWWWWWNooooOWWWWWWWWWttttt.......
...tttttWWWWWWWWWWWWWWWNooooOWWWWWWWWWttttt.......
...tttttWWWWWWWWWWWWWWWrooooEWWWWWWWWWtttttE......
```
Right side (looking from the right):
```
...............M..M..M..M.........................
...............MM.M.MM.MM.........................
...............KKKKKKKKKK.........................
...............KKKKKKKKKK.........................
...............KKKKKKKKKK.........................
...............KKKKKKKKKK.........................
...............KKKKKKKKKK.........................
...............KKKKGGKKKK.........................
...............KKKKGGKKKK.........................
..........MMMMMKKKKGGKKKK............MMMMM........
..........MMMMMKKKKKKKKKK............MMMMM........
..........tttttKKKKKKKKKKRRRRR.......ttttt........
..........tttttKKKKKKKKRRRRRRRRR.....ttttt........
..........tttttKKKKKKKvvvvvvvvvvv....ttttt........
..........tttttKKKKKKKvvvvvvvvvvv....ttttt........
..........tttttKKKKKKKvvvvvvvvvvv....ttttt........
..........tttttWWWWWWWWWWWWWWWWWWWWWWttttt........
..........tttttWWWWWWWWWWWWWWWWWWWWWWttttt........
..........tttttWWWWWWWWWWWWWWWWWWWWWWttttt........
..........tttttWWWWWWWWWWWWWWWWWWWWWWttttt........
..........tttttWWWWWWWWWWWWWWWWWWWWWWttttt........
..........tttttWWWWWWWWWWWWWWWWWWWWWWttttt........
..........tttttWWWWWWWWWWWWWWWWWWWWWWttttt........
..........tttttWWWWWWWWWWWWWWWWWWWWWWttttt........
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
...ttttt..............................ttttt.......
...tttttt.............................ttttt.......
...tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.......
...tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.......
...tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.......
.....WWW..........KK..................WWWW........
.....WWW..........KK..................WWWW........
.....WWW..............................WWWW........
.....WWW..............................WWWW........
.....WWW..........KK..................WWWW........
.....WWW..........KK..................WWWW........
.....WWW...........K..................WWWW........
.....WWW....................vvvvvvvvvvWWWW........
.....WWWKKoooooK...G........vv......vvWWWW........
.....WWWKKoooooKK.KK........vv.......vWWWW........
.....WWW....................oo.......vWWWW........
.....WWW....................oo.......vWWWW........
.....WWW....................oo.......vWWWW........
.....WWW....................oo.......vWWWW........
.....WWW....................oo.......vWWWW........
.....WWW....................vv.......vWWWW........
.....WWW....................vv......vvWWWW........
.....WWW....................vvooooovvvWWWW........
.....WWW..............................WWWW........
.....WWW..............................WWWW........
.....WWW..............................WWWW........
.....WWWW.............................WWWW........
...tttttWWWWWWWWWWWWWWWooooooWWWWWWWWWttttt.......
...tttttWWWWWWWWWWWWWWWooooooWWWWWWWWWttttt.......
...tttttWWWWWWWWWWWWWWWoooooNWWWWWWWWWttttt.......
...ttttt..............................ttttt.......
....tttt...............................tttt.......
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
..................KK..............................
..................KK..............................
..................KK..............................
..................KK..............................
..................................................
..................................................
..................KK..............................
..................KK..............................
.........KKKKKKK...K..............................
........KKKKKKKKK.KK..............................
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
EEEEEEEEEEEEaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaEEEEEEE   00000000000000000000000000000000000000000000000000
EEEMttttaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaMttttEEEEEEE   000ddbddd00000000000000000000000000000ddbddd000000
EEEtttttaaaaaaaaaaaaaaaaaaaaaaaaaaaaaatttttEEEEEEE   000dbbbbd77777777777777777777777777777dbbbbd000000
EEEtttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEEEEEEE   000dbbbbd77777777777777777777777777777dbbbbd000000
EEEtttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEEEEEEE   000dbbbbd77777777777777777777777777777dbbbbd000000
EEEMttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMttttEEEEEEE   000dddddd77777777777777777777777777777dddddd000000
EEEEEWWWFFFFFFFFFFKMccccccccccccccccccWWWWEEEEEEEE   00000777jjjjjjjjjjjl000000000000000000777700000000
EEEEEWWWFFFFFFFFFFKKccccccccRRRRRRRRRRWWWWEEEEEEEE   00000777jjjjjjjjjjjl200000009999999999977700000000
EEEEEWWWFFFFFFFFFFKKccccccccRRRRRRRRRRRWWWEEEEEEEE   00000777jjjjjjjjjjjl20000000aaaaaaaaaa977700000000
EEEEEWWWFFFFFFFFFFKKccccccccRRRRRRRRRRRWWWEEEEEEEE   00000777jjjjjjjjjjjlc0000000aaaaaaaaaa977700000000
EEEEEWWWFFFFFFFFFFKKccccccccRRRRRRRRRRRWWWEEEEEEEE   00000777jjjjjjjjjjjlc0000000aabbbbbbaa977700000000
EEEEEWWWFFFFFFFFFFKKccccccccRRRRRRRRRRRWWWEEEEEEEE   00000777jjjjjjjjjjjlc0000000aabbbbbbaa977700000000
EEEEEWWWFFFFFFFFFFKKccccccccRRRRRRRRRRRWWWEEEEEEEE   00000777jjjjjjjjjjjlc0000000aabbbbbbaa977700000000
EEEEEWWWFFFFFFFFFFKKccccccccRRRRRRRRRRRWWWEEEEEEEE   00000777jjjjjjjjjjjl20000000aabbbbbbaa977700000000
EEEEEWWWKKKKKKKKKKKKccccccccRRRRRRRRRRRWWWEEEEEEEE   00000777jjjjjjjjjjjl20000000aabbbbbbaa977700000000
EEEEEWWWMKKKKKKKKKKMccccccccRRRRRRRRRRRWWWEEEEEEEE   00000777lljlllllllll00000000aabbbbbbaa977700000000
EEEEEWWWcccccnnnnnccccccccccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000000000aabbbbbbaa977700000000
EEEEEWWWcccccnnnnnccccccccccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000000000aaaaaaaaaa977700000000
EEEEEWWWcccccnnnnnccccccccccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000000000aaaaaaaaaa977700000000
EEEEEWWWcccccnnnnnccccccccccRRRRRRRRRRWWWWEEEEEEEE   00000777700000000000000000009999999999977700000000
EEEEEWWWcccccnnnnnccccccccccccccccccccWWWWEEEEEEEE   00000777700000000000000000000000000000777700000000
EEEEEWWWcccccnnnnnccccccccccccccccccccWWWWEEEEEEEE   00000777700000000000000000000000000000777700000000
EEEEEWWWcccccnnnnnccccccccccccccccccccWWWWEEEEEEEE   00000777700000000000000000000000000000777700000000
EEEEEWWWcccccnnnnnccccccccccccccccccccWWWWEEEEEEEE   00000777700000000000000000000000000000777700000000
EEEEEWWWcccccnnnnnccccccccccccccccccccWWWWEEEEEEEE   00000777700000000000000000000000000000777700000000
EEEEEWWWcccccnnnnnccccccccccccccccccccWWWWEEEEEEEE   00000777700000000000000000000000000000777700000000
EEEEEWWWcccccnnnnncccccccqqcccccccccccWWWWEEEEEEEE   00000777700000000000000001100000000000777700000000
EEEEEWWWcccccnnnnncccccccqccccccccccccWWWWEEEEEEEE   00000777700000000000000001100000000088777700000000
EEEEEWWWcccccnnnnncccccccccccccccccccWWWWWEEEEEEEE   00000777700000000000000000000000000087777700000000
EEEEEWWWcccccnnnnncccccccccccccccccMWWWWWWEEEEEEEE   00000777700000000000000000000000000877777700000000
EEEEEWWWcccccnnnnncccccccccccccccccWWWWWWWEEEEEEEE   00000777700000000000000000000000000877777700000000
EEEEEWWWcccccnnnnncccccccccccccccMWWWWWWWWEEEEEEEE   00000777700000000000000000000000088777777700000000
EEEEEWWWWccccnnnnnnccccccccccccccWWWWWWWWWEEEEEEEE   00000777780000000000000000000008877777777700000000
EEEEEWWWWWcccnnnnnnnnnnnnnncccccWWWWWWWWWWEEEEEEEE   00000777780000000000000000000008777777777700000000
EEEEtttWWWWWWWWWWWWWWWWnngMgcWWWWWWWWWWWtMtEEEEEEE   000dddddd77777777777777ccbccc777777777ddbddd000000
EEEtttttWWWWWWWWWWWWWWWNgggggWWWWWWWWWtttttEEEEEEE   000dbbbbd77777777777777cbbbbb777777777dbbbbd000000
EEEtttttWWWWWWWWWWWWWWWgggggMWWWWWWWWWtttttEEEEEEE   000dbbbbd77777777777777bbbbbc777777777dbbbbb000000
EEEtttttWWWWWWWWWWWWWWWMggggMWWWWWWWWWtttttEEEEEEE   000dbbbbd77777777777777cccccc777777777dbbbbd000000
EEEEttttEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEttttEEEEEEE   000dbbbbd00000000000000000000000000000dbbbbd000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   000dddddd00000000000000000000000000000ddbddd000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
### Seed 3: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEMttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEMttttEEEEEEE   000ddbddd00000000000000000000000000000dddddd000000
EEEtttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEtttttEEEEEEE   000dbbbbd77777777777777777777777777777dbbbbd000000
EEEtttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEEEEEEE   000dbbbbd77777777777777777777777777777dbbbbd000000
EEEtttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEEEEEEE   000dbbbbd77777777777777777777777777777dbbbbd000000
EEEMttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMttttEEEEEEE   000ddbddd77777777777999999999999777777dddddd000000
EEEEEWWWFFFFFFFFFFKMRRRRRRRRRRRRcccWWWWWWWEEEEEEEE   00000777jjjjjjjjjjjlaaaaaaaaaaaa000877777700000000
EEEEEWWWFFFFFFFFFFKKRRRRRRRRRRRRcccMWWWWWWEEEEEEEE   00000777jjjjjjjjjjjlaaaaaaaaaaaa000877777700000000
EEEEEWWWFFFFFFFFFFKKRRRRRRRRRRRRcccccWWWWWEEEEEEEE   00000777jjjjjjjjjjjlaabbbbbbbbaa000087777700000000
EEEEEWWWFFFFFFFFFFKKRRRRRRRRRRRRccccccWWWWEEEEEEEE   00000777jjjjjjjjjjjlcabbbbbbbbaa000088777700000000
EEEEEWWWFFFFFFFFFFKKRRRRRRRRRRRRccccccWWWWEEEEEEEE   00000777jjjjjjjjjjjlcabbbbbbbbaa000000777700000000
EEEEEWWWFFFFFFFFFFKKRRRRRRRRRRRRccccccWWWWEEEEEEEE   00000777jjjjjjjjjjjlcabbbbbbbbaa000000777700000000
EEEEEWWWFFFFFFFFFFKKRRRRRRRRRRRRccccccWWWWEEEEEEEE   00000777jjjjjjjjjjjlcabbbbbbbbaa000000777700000000
EEEEEWWWFFFFFFFFFFKKRRRRRRRRRRRRccccccWWWWEEEEEEEE   00000777jjjjjjjjjjjlaabbbbbbbbaa000000777700000000
EEEEEWWWKKKKKKKKKKKKRRRRRRRRRRRRccccccWWWWEEEEEEEE   00000777jjjjjjjjjjjlaaaaaaaaaaaa000000777700000000
EEEEEWWWMKKKKKKKKKKMRRRRRRRRRRRRccccccWWWWEEEEEEEE   00000777lljlllllllllaaaaaaaaaaaa000000777700000000
EEEEEWWWccnnnnncccccccccccccccccccccccWWWWEEEEEEEE   000007777000000ccc00999999999999000000777700000000
EEEEEWWWccnnnnncccccccccccccccccccccccWWWWEEEEEEEE   00000777700000000000000000000000000000777700000000
EEEEEWWWccnnnnncccccccccccccccccccccccWWWWEEEEEEEE   00000777700000000000000000000000000000777700000000
EEEEEWWWccnnnnncccccccccccccccccccccccWWWWEEEEEEEE   00000777700000000000000000000000000000777700000000
EEEEEWWWccnnnnncccccccccccccccccccccccWWWWEEEEEEEE   00000777700000000000000000009999999999977700000000
EEEEEWWWccnnnnncccccccccccccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000000000aaaaaaaaaa977700000000
EEEEEWWWccnnnnncccccccccccccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000000000aaaaaaaaaa977700000000
EEEEEWWWccnnnnncccccccccccccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000000000aabbbbbbaa977700000000
EEEEEWWWccnnnnncccccccccccccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000000000aabbbbbbaa977700000000
EEEEEWWWccnnnnncccccccccccccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000000000aabbbbbbaa977700000000
EEEEEWWWccnnnnnccccccccqqcccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000011000aabbbbbbaa977700000000
EEEEEWWWccnnnnncccccccccqcccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000011000aabbbbbbaa977700000000
EEEEEWWWccnnnnncccccccccccccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000000000aabbbbbbaa977700000000
EEEEEWWWccnnnnncccccccccccccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000000000aabbbbbbaa977700000000
EEEEEWWWccnnnnncccccccccccccRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000000000aabbbbbbaa977700000000
EEEEEWWWccnnnnnnnnnnnnnnnnncRRRRRRRRRRRWWWEEEEEEEE   0000077770000000000000000000aaaaaaaaaa977700000000
EEEEEWWWccnnnnnnnnnnnnnnnnncRRRRRRRRRRRWWWEEEEEEEE   000ddbddd77777777777777ccccccaaaaaaaaaddbddd000000
EEEEttttWWWWWWWWWWWWWWWNggggMWWWWWWWWWtttttEEEEEEE   000dbbbbd77777777777777cbbbbc777777777dbbbbd000000
EEEtttttWWWWWWWWWWWWWWWgggggNWWWWWWWWWWttttEEEEEEE   000dbbbbd77777777777777cbbbbc777777777dbbbbd000000
EEEtttttWWWWWWWWWWWWWWWgggggNWWWWWWWWWtttttEEEEEEE   000dbbbbd77777777777777cccccc777777777bbbbbb000000
EEEtttttaaaaaaaaaaaaaaarrrrrEEEEEEEEEEEttttEEEEEEE   000dbbbbd00000000000000000000000000000dbbbbd000000
EEEMttttaaaaaaaaaaaaaaarrrrrEEEEEEEEEEEttttEEEEEEE   000dddddd00000000000000000000000000000dddddd000000
EEEaaaaaaaaaaaaaaaaaEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEaaaaaaaaaaaaaaaaEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEaaaaaaaaaaaaaaaEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
How much the plans of the seeds differ: 0.51 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 150×150×120, 190 nodi, 732 passi, finito in 555 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=centro (marcatore), E=terreno (marcatore), c=cortile, u=blue, W=mura di cinta, t=torre, G=vetro, r=strada, n=selciato, K=mura del mastio, i=indigo, d=dead, dark, b=black, v=mura della caserma, y=yellow, q=pozzo, a=fossato, z=z, g=corpo di guardia, p=pavimento in legno, F=solaio, R=tetto in tegole, A=Alive, grAy, h=honey, w=white, O=porta, o=assi della porta, N=cornice in pietra, M=merli, U=feritoia, #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), #94=porta di prova, #93=terreno di prova (marcatore), #95=solaio di prova, #96=pavimento di prova, #97=? (marcatore).
Alla fine: W 70320, t 34896, K 14697, v 12350, o 10770, E 9425, R 3980, c 3050, a 2784, N 1861, U 1608, F 1500, M 1434, p 1250, g 900, n 675, O 480, r 450, G 320, q 96.
  #3 map scala 1/5 1/5 1: ×1, 900 celle x0-29 y0-29 z0-119, passi 1
#4-52 all×30, one×6, prl×4, path×1: 1165 celle x2-25 y4-29 z0, passi 2-90
   #55 map scala 5 5 1: ×1, 22500 celle x0-149 y0-149 z0-119, passi 91
   #56 all . W → W * passi=23: ×23, 67850 celle x15-124 y35-119 z1-23, passi 92-114, .→W 67850
   #57 all . t → t * passi=39: ×39, 35100 celle x10-129 y30-124 z1-39, passi 115-153, .→t 35100
#58-59 all×2: 10800 celle x70-84 y110-119 z0-36, passi 154-189
#60-65 prl×2, all×4: 19425 celle x30-104 y70-119 z0-64, passi 190-287
#66-69 prl×1, all×3: 18150 celle x25-104 y45-99 z0-40, passi 288-328
#70-73 all×3, prl×1: 12525 celle x25-59 y45-74 z0-64, passi 329-354
   #75 all . i → i . passi=31: ×31, 46500 celle x25-54 y45-69 z1-32, passi 355-385, i→. 23250, .→i 23250
   #77 all . i → i F (+1) passi=1: ×1, 1500 celle x25-54 y45-69 z32-33, passi 386, i→F 750, .→i 750
     r1 . i → i F ×750; r2 . s → s F ×0
   #78 all . i → i . (+1) passi=31: ×31, 46500 celle x25-54 y45-69 z33-64, passi 387-417, i→. 23250, .→i 23250
     r1 . i → i . ×23250; r2 . s → s . ×0
   #79 prl i → F (+1): ×1, 750 celle x25-54 y45-69 z64, passi 418, i→F 750
     r1 i → F ×750; r2 s → F ×0
   #80 all . w → w v passi=32: ×32, 25600 celle x85-114 y65-99 z0-32, passi 419-450, w→v 12800, .→w 12800
#81-82 prl×1, all×1: 1400 celle x85-114 y65-99 z0-32, passi 451-452
   #83 all . b → b . passi=31: ×31, 31000 celle x90-109 y70-94 z1-32, passi 453-483, b→. 15500, .→b 15500
#84-90 prl×1, all×1, pieces×1: 13449 celle x29-109 y70-119 z0-32, passi 484-490
#139-173 all×16, prl×13: 14190 celle x10-129 y30-124 z8-65, passi 491-584
#174-190 all×5, prl×1: 6408 celle x10-129 y30-124 z9-70, passi 585-630
Senza effetto (non hanno mai cambiato una cella):
#12 one cEEEEEEEEEEEEEEEE → z**************** passi=3: le celle cercate c'erano, ma mai disposte come nel pattern
#15 prl z → c: in quel momento nella griglia non c'erano celle "z"
#16 all zEEEEEEEEEE → *z********* passi=1: in quel momento nella griglia non c'erano celle "z"
#17 all zE → *z passi=3: in quel momento nella griglia non c'erano celle "z"
#18 prl z → c: in quel momento nella griglia non c'erano celle "z"
#43 one KKKKKKKKKK/KiiiiiiiiK/KiiiiiiiiK → **********/K**ssss**K/K**ssss**K passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#53 one EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE… → *******/*******/*******/***f***/*******/*******… passi=12: le celle cercate c'erano, ma mai disposte come nel pattern
#74 all . s → s T passi=1: in quel momento nella griglia non c'erano celle "s"
#76 all . s → s . passi=30: in quel momento nella griglia non c'erano celle "s"
#86 all . z → z L passi=14: in quel momento nella griglia non c'erano celle "z"
#87 prl z → f: in quel momento nella griglia non c'erano celle "z"
#88 all f. → *f passi=5: in quel momento nella griglia non c'erano celle "f"
… e altri 27
Fix it and answer with the whole program.

## Risposta

<!--
Forte medievale:
- c: cortile interno (unione di rettangoli cresciuta dal centro, con bracci variabili per seme)
- W: mura di cinta (spesse 2 celle, con camminamento e merli in cima)
- t: torri d'angolo (3x3 sugli spigoli esterni delle mura, merlate)
- G: corpo di guardia (porta principale sul fronte, piu' alto delle mura)
- r: strada esterna dritta fino al bordo
- n: selciato interno dal corpo di guardia al mastio
- K, i, s, d: mastio a due piani (mura K con finestre e merli, interno i 8x6 celle, scala s, porta d), posto il piu' lontano possibile dalla porta
- b, v, y: caserme addossate alle mura con tetto a falde (dove il cortile e' ampio)
- q: pozzo nel cortile
- a: fossato attorno alle mura (dove c'e' spazio oltre la cinta, a Gargantuan)
- f: alberi esterni (a Gargantuan)
I semi cambiano la forma del cortile, la posizione del mastio, del pozzo, delle caserme e degli alberi.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEcuWtGrnKisdbvyqafz">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Cortile base attorno al centro H (15x13 celle) -->
    <all in="E/[Hc]" out="c/*" symmetry="()" steps="6"/>
    <all in="[Hc]/E" out="*/c" symmetry="()" steps="6"/>
    <all in="[Hc]E" out="*c" symmetry="(x)" steps="7"/>

    <!-- Variazione per seme: bracci del cortile dove c'e' terreno libero -->
    <one in="cEEEEEE" out="z******" steps="2"/>
    <all in="zEEEEEE" out="*z*****" steps="2"/>
    <all in="zE" out="*z" steps="1"/>
    <prl in="z" out="c"/>
    <all in="cE/*c" out="*c/**" steps="2"/>

    <!-- A Gargantuan (molto terreno libero): bracci ampi del cortile -->
    <one in="cEEEEEEEEEEEEEEEE" out="z****************" steps="3"/>
    <markov><sequence>
      <prl p="0.08" in="z" out="c"/>
      <all in="zEEEEEEEEEE" out="*z*********" steps="1"/>
    </sequence></markov>
    <all in="zE" out="*z" steps="3"/>
    <prl in="z" out="c"/>
    <all in="cE/*c" out="*c/**" steps="6"/>

    <!-- Mura di cinta W (2 celle di spessore attorno al cortile, angoli pieni) -->
    <all in="cE" out="*W" steps="1"/>
    <all in="WE/*W" out="*W/**"/>
    <all in="WE" out="*W" steps="1"/>
    <all in="WE/*W" out="*W/**"/>

    <!-- Torri t (3x3) su ogni spigolo esterno delle mura -->
    <all in="EE/EW" out="**/*t" steps="1"/>
    <all steps="1">
      <rule in="t[EW]" out="*t"/>
      <rule in="t*/*[EW]" out="**/*t"/>
    </all>

    <!-- Corpo di guardia G e strada r dritti verso il fronte (y grande) -->
    <all in="H/c" out="*/z" symmetry="()" steps="1"/>
    <all in="z/c" out="*/z" symmetry="()"/>
    <all in="[zG]/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl><rule in="z" out="c"/><rule in="H" out="c"/></prl>

    <!-- Mastio (K, i, s, d): posto il piu' lontano possibile dal corpo di guardia, interno 8x6 celle (40x30 voxel) -->
    <prl in="c" out="u"/>
    <all in="Wu" out="*c" steps="1"/>
    <all in="cu" out="*c" steps="4"/>
    <one in="u" out="i" steps="1"><field for="i" from="G" on="cuG"/></one>
    <prl in="u" out="c"/>
    <all in="ci" out="i*" symmetry="()" steps="3"/>
    <all in="ic" out="*i" symmetry="()" steps="4"/>
    <all in="c/i" out="i/*" symmetry="()" steps="2"/>
    <all in="i/c" out="*/i" symmetry="()" steps="3"/>
    <all in="ic" out="*K" steps="1"/>
    <all in="Kc/*K" out="*K/**"/>
    <one in="KKKKKKKKKK/KiiiiiiiiK/KiiiiiiiiK" out="**********/K**ssss**K/K**ssss**K" symmetry="()" steps="1"/>
    <one in="iii/KKK/ccc" out="***/ddd/***" symmetry="()" steps="1"/>

    <!-- Selciato interno n dalla porta del mastio al corpo di guardia -->
    <path from="d" to="G" on="c" color="n" inertia="True" steps="1"/>
    <all in="nc" out="*n" symmetry="(x)" steps="1"/>

    <!-- Caserme (b, v, y) addossate alle mura dove il cortile e' ampio -->
    <one in="Wcccccc/Wcccccc/Wcccccc/Wcccccc/Wcccccc/Wcccccc/Wcccccc" out="Wvvvvvv/Wvbbbbv/Wvbbbbv/Wvbbbbv/Wvbbbbv/Wvbbbbv/Wvvvvvv" steps="2"/>
    <one in="bbb/vvv/ccc" out="***/yyy/***" steps="2"/>

    <!-- Pozzo q nel cortile -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**q**/*****/*****" steps="1"/>

    <!-- Fossato a attorno alle mura dove c'e' terreno libero (Gargantuan) -->
    <all in="cWWEEEEEE" out="***aaa***" steps="1"/>
    <all in="[Wt]E/*a" out="*a/**" steps="12"/>
    <all in="aE/*a" out="*a/**" steps="6"/>

    <!-- Alberi f esterni (Gargantuan) -->
    <one in="EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE" out="*******/*******/*******/***f***/*******/*******/*******" steps="12"/>

    <!-- Scala completa (5x5 voxel per cella di pianta) -->
    <map scale="5 5 1" values="BEcrnaWtgKvpFRqLfAdyhiswbzOoNTkMUG#20#21#90#91#92#94">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="W" out="WWWWW/WWWWW/WWWWW/WWWWW/WWWWW"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="G" out="AAAAA/AAAAA/AAAAA/AAAAA/AAAAA"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="y" out="yyyyy/yyyyy/yyyyy/yyyyy/yyyyy"/>
      <rule in="K" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="v" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="q" out="qqqqq/qaaaq/qaaaq/qaaaq/qqqqq"/>
      <rule in="f" out="EEEEE/EEEEE/EEzEE/EEEEE/EEEEE"/>

      <union symbol="+" values="WtgKv"/>
      <union symbol="%" values="WtgK"/>
      <union symbol="=" values="pF"/>

      <!-- B. Altezze: colonne per passi -->
      <!-- Mura di cinta W (24) e torri t (40) -->
      <all in="B W" out="W *" steps="23"/>
      <all in="B t" out="t *" steps="39"/>

      <!-- Corpo di guardia G (porta O alla base, muro g fino a 36) -->
      <all in="B A" out="A O" steps="1"/>
      <all in="B A" out="A g" steps="35"/>
      <prl in="A" out="g"/>

      <!-- Porta del mastio d (porta O alla base, muro K fino a 64) -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d K" steps="63"/>
      <prl in="d" out="K"/>

      <!-- Porta della caserma y (porta O alla base, muro v fino a 32, tetto R) -->
      <all in="B y" out="y O" steps="1"/>
      <all in="B y" out="y v" steps="31"/>
      <prl in="y" out="R"/>

      <!-- Mura del mastio K (2 piani, 64, con due fasce finestre U) -->
      <all in="B h" out="h K" steps="8"/>
      <all in="B h" out="h U" steps="12"/>
      <all in="B h" out="h K" steps="20"/>
      <all in="B h" out="h U" steps="12"/>
      <all in="B h" out="h K" steps="12"/>
      <prl in="h" out="K"/>

      <!-- Interno del mastio i e zona scala s (2 piani: pavimento p, striscia T, solaio F, copertura F) -->
      <all steps="1"><rule in="B i" out="i p"/><rule in="B s" out="s p"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B i" out="i B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B i" out="i F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B i" out="i B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="i" out="F"/><rule in="s" out="F"/></prl>

      <!-- Caserme v e b (1 piano, 32, con tetto R) -->
      <all in="B w" out="w v" steps="32"/>
      <prl in="w" out="R"/>
      <all in="B b" out="b p" steps="1"/>
      <all in="B b" out="b B" steps="31"/>
      <prl in="b" out="R"/>

      <!-- Pozzo q e alberi f -->
      <all in="B q" out="q *" steps="5"/>
      <all in="B z" out="z L" steps="14"/>
      <prl in="z" out="f"/>
      <all in="fB" out="*f" steps="5"/>
      <all in="B f" out="f *" steps="5"/>

      <!-- C. Scala completa: porte, scale, finestre, merli, feritoie, tetti -->
      <pieces piece="125" margin="24">
        <import file="part-door"/>
        <import file="part-stair"/>
      </pieces>

      <import file="part-window"/>
      <prl in="U" out="K"/>

      <import file="part-battlements"/>
      <import file="part-slits"/>

      <!-- Tetti a falde sulle caserme -->
      <all in="RB" out="*R" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
    </map>
  </map>

  <color symbol="E" value="#6b8e4e" hidden="True" name="terreno"/>
  <color symbol="H" value="#ffffff" hidden="True" name="centro"/>
  <color symbol="c" value="#b8a98a" area="courtyard" name="cortile"/>
  <color symbol="r" value="#a89878" name="strada"/>
  <color symbol="n" value="#9c8d70" name="selciato"/>
  <color symbol="a" value="#3d6e85" area="moat" name="fossato"/>
  <color symbol="W" value="#7d7870" name="mura di cinta"/>
  <color symbol="t" value="#635f58" area="tower" name="torre"/>
  <color symbol="g" value="#59544d" area="gatehouse" name="corpo di guardia"/>
  <color symbol="K" value="#6b665e" area="keep" name="mura del mastio"/>
  <color symbol="v" value="#787268" area="barracks" name="mura della caserma"/>
  <color symbol="p" value="#a68358" name="pavimento in legno"/>
  <color symbol="F" value="#8f704a" name="solaio"/>
  <color symbol="R" value="#9e4736" name="tetto in tegole"/>
  <color symbol="q" value="#5e5a54" name="pozzo"/>
  <color symbol="L" value="#5c4028" name="tronco"/>
  <color symbol="f" value="#3b6b35" name="chioma"/>
  <color symbol="O" value="#6e4726" name="porta"/>
  <color symbol="o" value="#4a2e16" name="assi della porta"/>
  <color symbol="N" value="#4d4942" name="cornice in pietra"/>
  <color symbol="k" value="#7d5c38" name="gradini"/>
  <color symbol="M" value="#878278" name="merli"/>
  <color symbol="U" value="#262421" name="feritoia"/>
  <color symbol="G" value="#87b8cc" name="vetro"/>
  <color symbol="#20" value="#6e4726" hidden="True" name="porta aperta"/>
  <color symbol="#21" value="#4a2e16" hidden="True" name="assi aperte"/>

  <action name="open" label="Apri le porte">
    <all>
      <rule in="O" out="#20"/>
      <rule in="o" out="#21"/>
    </all>
  </action>
  <action name="close" label="Chiudi le porte">
    <all>
      <rule in="#20" out="O"/>
      <rule in="#21" out="o"/>
    </all>
  </action>
</sequence>
