# model.sculpt · gemini-4-neon · 51 s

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
  Forte (fortificazione medievale)
  Parti e lettere del piano (1 cella = 5 voxel):
  - i: interno del mastio (keep), s: zona scala del mastio, K: mura del mastio, d: porta del mastio
  - c: cortile interno, n: lastricato dal portone al mastio, Q: pozzo del cortile
  - a: tettoia/scuderie nel cortile
  - W: cinta muraria con camminamento, t: torri d'angolo 3x3, G: corpo di guardia (gatehouse)
  - u: fossato esterno, r: strada verso il bordo frontale
  Variabilità tra i seed: larghezza del mastio (7-9 celle), posizione della tettoia e del pozzo.
  Adattamento alla taglia: a Large mastio a due piani, cortile compatto, cinta con torri e corpo di guardia; a Huge/Gargantuan il cortile si espande e accoglie tettoia, pozzo e fossato esterno.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEiKsdcQnWtaGurm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Mastio (keep) attorno al centro H: prima la riga in x (7-9 celle, senza sfrangiature), poi profondità in y -->
    <all in="[Hi]E" out="*i" symmetry="(x)" steps="3"/>
    <prl in="iE" out="*i" p="0.5" steps="1" symmetry="(x)"/>
    <all in="E/[Hi]" out="i/*" symmetry="()" steps="3"/>
    <all in="[Hi]/E" out="*/i" symmetry="()" steps="2"/>
    <all in="iE" out="*K"/>
    <all in="KE/*K" out="*K/**"/>

    <!-- Cortile attorno al mastio: 2 celle a Large, si espande a Huge/Gargantuan -->
    <all in="KE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEE" out="*ccc****" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Cinta muraria attorno al cortile -->
    <all in="cE" out="*W"/>
    <all in="WE/*W" out="*W/**"/>

    <!-- Torri 3x3 sugli spigoli esterni della cinta -->
    <all in="EE/EW" out="**/*t"/>
    <all steps="1">
      <rule in="t[EW]" out="*t"/>
      <rule in="t*/*[EW]" out="**/*t"/>
    </all>

    <!-- Via d'accesso dal centro al bordo frontale: porta del mastio, lastricato, corpo di guardia, strada -->
    <all in="H/i" out="*/m" symmetry="()" steps="1"/>
    <all in="m/i" out="*/m" symmetry="()"/>
    <all in="m/K" out="*/d" symmetry="()" steps="1"/>
    <all in="[dn]/c" out="*/n" symmetry="()"/>
    <all in="[nG]/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="dK" out="*d" symmetry="(x)" steps="1"/>
    <all in="nc" out="*n" symmetry="(x)" steps="1"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl><rule in="m" out="i"/><rule in="H" out="i"/></prl>

    <!-- Zona scala nel mastio: lungo la parete di fondo, 2 celle di pianerottolo, 4 di scala, almeno 1 di sbarco -->
    <one in="KKKKKKKK/Kiiiiiii/Kiiiiiii" out="********/***ssss*/***ssss*" symmetry="()" steps="1"/>

    <!-- Tettoia/scuderie nel cortile -->
    <one in="Wcccc/Wcccc/Wcccc/Wcccc/Wcccc/Wcccc/Wcccc" out="*****/*****/*aaa*/*aaa*/*aaa*/*aaa*/*****" symmetry="(xy)" steps="1"/>

    <!-- Pozzo nel cortile (dove c'è spazio aperto 5x5) -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Fossato esterno (solo dove resta terreno oltre la cinta) -->
    <all in="cWEEEEE" out="**uu***" steps="1"/>
    <all in="[Wt]E/*u" out="**/*u"/>
    <all in="uE/*u" out="*u/**"/>

    <!-- Scala piena: 1 cella = 5x5 voxel -->
    <map scale="5 5 1" values="BEisKdcQnWtagurfFRpbJyOoNTkMUG #20 #21 #90 #91 #92 #94">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="K" out="KKKKK/KKKKK/KKKKK/KKKKK/KKKKK"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="Q" out="WWWWW/WuuuW/WuuuW/WuuuW/WWWWW"/>
      <rule in="a" out="ppppp/pbbbp/pbbbp/pbbbp/ppppp"/>
      <rule in="W" out="WWWWW/WWWWW/WWWWW/WWWWW/WWWWW"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="G" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="u" out="uuuuu/uuuuu/uuuuu/uuuuu/uuuuu"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>

      <union symbol="+" values="KWt"/>
      <union symbol="%" values="KWt"/>
      <union symbol="=" values="fF"/>

      <!-- B. Altezze: salita delle colonne -->
      <!-- Mura del mastio (K): 2 piani (z=0..64) con fasce finestre U -->
      <all in="B K" out="K *" steps="10"/>
      <all in="B K" out="K U" steps="12"/>
      <all in="B K" out="K *" steps="20"/>
      <all in="B K" out="K U" steps="12"/>
      <all in="B K" out="K *" steps="10"/>

      <!-- Porta del mastio (d): seme O a terra, muro K sopra fino a z=64 -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d K" steps="63"/>
      <prl in="d" out="K"/>

      <!-- Interno del mastio (i) e scala (s): 2 piani con solaio F a z=32 e tetto R a z=64 -->
      <all steps="1"><rule in="B i" out="i f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B i" out="i B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B i" out="i F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B i" out="i B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="i" out="R"/><rule in="s" out="R"/></prl>

      <!-- Cinta muraria (W): camminamento a z=24 -->
      <all in="B W" out="W *" steps="24"/>

      <!-- Corpo di guardia (g): seme O a terra, muro W sopra fino a z=38 -->
      <all in="B g" out="g O" steps="1"/>
      <all in="B g" out="g W" steps="37"/>
      <prl in="g" out="W"/>

      <!-- Torri d'angolo (t): fino a z=40 -->
      <all in="B t" out="t *" steps="40"/>

      <!-- Tettoia (a): pali b fino a z=32, tetto J a z=33 -->
      <all in="B p" out="y *" steps="1"/>
      <all in="B y" out="y B" steps="32"/>
      <prl in="y" out="J"/>
      <all in="B b" out="b *" steps="32"/>
      <all in="B b" out="J *" steps="1"/>

      <!-- C. Scala piena: porte, scale, finestre, merli e feritoie -->
      <import file="part-door"/>
      <import file="part-stair"/>
      <import file="part-window"/>
      <prl in="U" out="K"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>

      <!-- Rifinitura tettoia: grondaie -->
      <all in="JB" out="*J" steps="1"/>
    </map>
  </map>

  <color symbol="E" value="7c8c58" name="Terreno" hidden="True"/>
  <color symbol="i" value="c8b08a" name="Interno del mastio" area="keep"/>
  <color symbol="s" value="a88858" name="Scala del mastio" area="keep"/>
  <color symbol="K" value="78746c" name="Mura del mastio" area="keep"/>
  <color symbol="d" value="6e4628" name="Porta del mastio" area="keep"/>
  <color symbol="c" value="b8aa8c" name="Cortile" area="courtyard"/>
  <color symbol="n" value="9e9684" name="Lastricato" area="courtyard"/>
  <color symbol="Q" value="4a7c9b" name="Pozzo" area="courtyard"/>
  <color symbol="a" value="9e6844" name="Tettoia" area="courtyard"/>
  <color symbol="W" value="646058" name="Cinta muraria"/>
  <color symbol="t" value="524e48" name="Torre" area="tower"/>
  <color symbol="G" value="7ca4b8" name="Vetro"/>
  <color symbol="g" value="646058" name="Corpo di guardia"/>
  <color symbol="u" value="3c6e8c" name="Acqua"/>
  <color symbol="r" value="a89878" name="Strada" area="road"/>
  <color symbol="m" value="c8b08a" name="Marcatore" hidden="True"/>
  <color symbol="f" value="a88858" name="Pavimento di legno" area="keep"/>
  <color symbol="F" value="8c6e44" name="Solaio di legno" area="keep"/>
  <color symbol="R" value="5c5850" name="Tetto del mastio"/>
  <color symbol="p" value="9e8c70" name="Pavimento della tettoia" area="courtyard"/>
  <color symbol="b" value="5e4228" name="Trave di legno"/>
  <color symbol="J" value="9e4c36" name="Tegole"/>
  <color symbol="y" value="9e4c36" name="Marcatore tetto" hidden="True"/>
  <color symbol="O" value="6e4628" name="Porta di legno"/>
  <color symbol="o" value="4e301a" name="Assi della porta"/>
  <color symbol="N" value="44403a" name="Cornice di pietra"/>
  <color symbol="T" value="a88858" name="Zona scala" hidden="True"/>
  <color symbol="k" value="846840" name="Gradini di legno"/>
  <color symbol="M" value="6c6860" name="Merli"/>
  <color symbol="U" value="383632" name="Feritoia"/>
  <color symbol="#20" value="6e4628" name="Porta aperta" hidden="True"/>
  <color symbol="#21" value="4e301a" name="Assi aperte" hidden="True"/>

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
Letters: E Terreno, K Mura del mastio, c Cortile, n Lastricato, W Cinta muraria, t Torre, G Vetro, r Strada, f Pavimento di legno, F Solaio di legno, R Tetto del mastio, O Porta di legno, o Assi della porta, N Cornice di pietra, k Gradini di legno, M Merli, U Feritoia
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEMtMttMMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEMMttMtMMEE
EEEtttttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEtttttttMEE
EEEtttttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEtttttttEEE
EEEtttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMtttttttEE
EEEttttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMttttttMEE
EEEtttttcccccccccccccccccccccccccccccccccccttttEEE
EEEttttMcccccccccccccccccccccccccccccccccccttttMEE
EEEEtMMccccccccccccccccccccccccccccccccccccWtMMEEE
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEWWWcccccMMKKMMKKMMKKKKMMKKMMKKMMMcccccWWEEEEE
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKccccccWWEEEEE
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKKcccccWWEEEEE
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKccccccWWEEEEE
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKKcccccWWEEEEE
EEEEEWWWccccNKKRRRRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE
EEEEEWWWccccNKKRRRRRRRRRRRRRRRRRRRRKKNcccccWWEEEEE
EEEEEWWWccccNKKRRRRRRRRRRRRRRRRRRRRKKNcccccWWEEEEE
EEEEEWWWccccNKKRRRRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKKcccccWWEEEEE
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKccccccWWEEEEE
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKKcccccWWEEEEE
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKccccccWWEEEEE
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE
EEEEEWWWccccccccNNNccccnnnnnnnccNNNNcccccccWWEEEEE
EEEEEWWWcccccccccccccccnnnnnnncccccccccccccWWEEEEE
EEEEEWWccccccccccccccccnnnnnnncccccccccccccWWEEEEE
EEEttttMcccccccccccccccnnnnnnncccccccccccccttttMEE
EEEtttttcccccccccccccccnnnnnnncccccccccccccttttEEE
EEEttttttMWWWWWWWWWWWWNMMWWMWMNWWWWWWWWWMttttttMEE
EEEtttttttWWWWWWWWWWWWNWWWWWWWNWWWWWWWWWttttttttEE
EEEtttttttWWWWWWWWWWWWNMrMWrMMEWWWWWWWWWtttttttEEE
EEEtttttttEEEEEEEEEEEEErrrrrrrEEEEEEEEEEMttttttMEE
EEEttttttMEEEEEEEEEEEEErrrrrrrEEEEEEEEEEMttttttMEE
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
00kkkkikkk000000000000000000000000000000kkkikkkk00
00kiiiiiii000000000000000000000000000000iiiiiiik00
00kiiiiiikbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbkiiiiiik00
00kiiiiiikbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbkiiiiiii00
00iiiiiikkbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbkkiiiiik00
00kiiiii0000000000000000000000000000000000iiiiik00
00kiiiik0000000000000000000000000000000000kiiiik00
00kkikkk0000000000000000000000000000000000kkikkk00
00000bbb0000000000000000000000000000000000bbb00000
00000bbb00000000jjjj000jjjj000jjjj00000000bbb00000
00000bbb0000vvvsvvvsvvvsvvsvvvsvvvsvvv0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000ssssssssssssssssssssssssss0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000ssssssssssssssssssssssssss0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000ssssssssssssssssssssssssss0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000ssssssssssssssssssssssssss0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000vssssssssssssssssssssssssv0000bbb00000
00000bbb0000vvvsvvvsvvvsvvsvvvsvvvsvvv0000bbb00000
00000bbb0000000jjjjj00000000000jjjjj000000bbb00000
00000bbb0000000000000000000000000000000000bbb00000
00kkkikk0000000000000000000000000000000000kkikkk00
00kiiiik0000000000000000000000000000000000kiiiik00
00kiiiii0000000000000000000000000000000000iiiiik00
00kiiiiikkbbbbbbbbbbbbkkkhkkkkbbbbbbbbbbkkiiiiik00
00iiiiiiikbbbbbbbbbbbbkhhhhhhkbbbbbbbbbbiiiiiiii00
00kiiiiiikbbbbbbbbbbbbkkkkhkkkbbbbbbbbbbkiiiiiik00
00kiiiiiii000000000000000000000000000000kiiiiiik00
00kkkikkkk000000000000000000000000000000kkkikkkk00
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
............KKKKGGGNKKKKKKKKKKKKGGGNKK............
............KKKKGGGNKKKKKKKKKKKKGGGGKK............
............KKKKGGGNKKKKKKKKKKKKGGGGKK............
...MMMMMMM..KKKKGGGNKKKKKKKKKKKKGGGGKK..MMM.MMM...
..MMMMMMMM..KKKKGGGNKKKMMMKMMMKKGGGGKK..MMMMMMMM..
..MMMMMMMM..KKKKNNNNKKKMMMKMMMKKNNNNKK..MMMMMMMM..
..tttttttt..KKKKKKKKKKKMMMKMMMKKKKKKKK..tttttttt..
..tttttttt..KKKKKKKKKKKWWWWWWWKKKKKKKK..tttttttt..
..tttttttt..KKKKKKKKKKKWWWWWWWKKKKKKKK..tUttttUt..
..tttttttt..KKKKKKKKKKKWWWWWWWKKKKKKKK..tUttttUt..
..tttttttt..KKKKKKKKKKKWWWWWWWKKKKKKKK..tttttttt..
..tttttttt..KKKKKKKKKKKNNNNNNNKKKKKKKK..tttttttt..
..tttttttt..KKKKKKKKKKNoooooooNKKKKKKK..tttttttt..
..tttttttt..KKKKKKKKKKNoooooooNKKKKKKK..tttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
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
...............KKKKKKKKNGGGKKKKKKKK...............
...............KKKKKKKKNGGGKKKKKKKK...............
.....MMMMMMM...KKKKKKKKNGGGKKKKKKKK...M.MMMMM.....
.....MMMMMMMM..KKKKKKKKNGGGKKKKKKKK..MMMMMMMM.....
.....MMMMMMMM..KKKKKKKKNNNNKKKKKKKK..MMMMMMMM.....
.....tttttttt..KKKKKKKKKKKKKKKKKKKK..tttttttt.....
.....tttttttt..KKKKKKKKKKKKKKKKKKKK..tttttttt.....
.....tUtttttt..KKKKKKKKKKKKKKKKKKKK..tttttttt.....
.....tUtttttt..KKKKKKKKKKKKKKKKKKKK..tttttttt.....
.....tttttttt..KKKKKKKKKKKKKKKKKKKK..tttttttt.....
.....tttttttt..KKKKKKKKKKKKKKKKKKKK..tttttttt.....
.....tttttttt..KKKKKKKKKKKKKKKKKKKK..tttttttt.....
.....tttttttt..KKKKKKKKKKKKKKKKKKKK..tttttttt.....
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWtttttttt.....
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWttttttt.....
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWttttttt.....
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWttttttt.....
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWttttttt.....
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWttttttt.....
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWttttttt.....
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWttttttt.....
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWttttttt.....
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWttttttt.....
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWttttttt.....
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWttttttt.....
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
```
Cut at z=11 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
..................................................
..................................................
..tttttttt..............................tttttttt..
..tttttttt..............................tttttttt..
..ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
..tttttt..................................tttttt..
..tttttt..................................tttttt..
...ttttt..................................ttttt...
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
...ttWWW..................................WWWtt...
..tttttt..................................tttttt..
..tttttt..................................tttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..ttttttttWWWWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
..tttttttt..............................tttttttt..
..tttttttt..............................tttttttt..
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
..MM.M..MM..............................MM..M.MM..
...............................................M..
..M...............................................
.........M..............................M.........
.........M..............................M......M..
..M...............................................
..M....M..................................M....M..
.....MM......................................MM...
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
............KKKK...KKKKKKKKKKKKK...KKK............
............KKKK...KKKKKKKKKKKKK...KKK............
............KKKKGGGKKKKKKKKKKKKKGGGKKK............
..................................................
..................................................
...MM........................................MM...
..M....M..................................M....M..
..................................................
..M......M............MMM..M.M..........M......M..
.........M............M......M....................
.......................M.M..MM....................
..M.....................................M......M..
..MMM..M.M..............................MM..M.MM..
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
EEEMMttMtMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEMtMttMMMEE   00kkkikkkk000000000000000000000000000000kkkkikkk00
EEEtttttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEMttttttMEE   00kiiiiiii000000000000000000000000000000kiiiiiik00
EEEtttttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEtttttttEEE   00kiiiiiikbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbkiiiiiik00
EEEtttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttttttEE   00iiiiiiikbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbiiiiiiii00
EEEttttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMttttttMEE   00kiiiiikkbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbkkiiiiik00
EEEtttttcccccccccccccccccccccccccccccccccccttttEEE   00kiiiii0000000000000000000000000000000000iiiiik00
EEEttttMcccccccccccccccccccccccccccccccccccttttMEE   00kiiiik0000000000000000000000000000000000kiiiik00
EEEEtMMccccccccccccccccccccccccccccccccccccMMtEEEE   00kkikkk0000000000000000000000000000000000kkkikk00
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE   00000bbb0000000000000000000000000000000000bbb00000
EEEEEWWWcccccccccccccccccccccccccccccccccccWWEEEEE   00000bbb00000000jjjj000jjjj000jjjj00000000bbb00000
EEEEEWWWcccccMMKKMMKKMMKKKKMMKKMMKKMMMcccccWWEEEEE   00000bbb0000vvvsvvvsvvvsvvsvvvsvvvsvvv0000bbb00000
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKccccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKKcccccWWEEEEE   00000bbb0000ssssssssssssssssssssssssss0000bbb00000
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKccccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKKcccccWWEEEEE   00000bbb0000ssssssssssssssssssssssssss0000bbb00000
EEEEEWWWccccNKKRRRRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWccccNKKRRRRRRRRRRRRRRRRRRRRKKNcccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWccccNKKRRRRRRRRRRRRRRRRRRRRKKNcccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWccccNKKRRRRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKKcccccWWEEEEE   00000bbb0000ssssssssssssssssssssssssss0000bbb00000
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKccccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKKcccccWWEEEEE   00000bbb0000ssssssssssssssssssssssssss0000bbb00000
EEEEEWWWcccccKKRRRRRRRRRRRRRRRRRRRRKKccccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   00000bbb0000vssssssssssssssssssssssssv0000bbb00000
EEEEEWWWcccccKKKKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   00000bbb0000vvvsvvvsvvvsvvsvvvsvvvsvvv0000bbb00000
EEEEEWWWccccccccNNNccccnnnnnnnccNNNNcccccccWWEEEEE   00000bbb0000000jjjjj00000000000jjjjj000000bbb00000
EEEEEWWWcccccccccccccccnnnnnnncccccccccccccWWEEEEE   00000bbb0000000000000000000000000000000000bbb00000
EEEEEWWccccccccccccccccnnnnnnncccccccccccccWWEEEEE   00kkikkk0000000000000000000000000000000000kkikkk00
EEEttttMcccccccccccccccnnnnnnncccccccccccccttttMEE   00kiiiik0000000000000000000000000000000000kiiiik00
EEEtttttcccccccccccccccnnnnnnncccccccccccccttttMEE   00kiiiii0000000000000000000000000000000000iiiiik00
EEEttttttMWWWWWWWWWWWWNMMWWMWMNWWWWWWWWWMtttttttEE   00iiiiiikkbbbbbbbbbbbbkkkhkkkkbbbbbbbbbbkkiiiiii00
EEEtttttttWWWWWWWWWWWWNWWWWWWWNWWWWWWWWWMttttttEEE   00kiiiiiikbbbbbbbbbbbbkhhhhhhkbbbbbbbbbbkiiiiiik00
EEEtttttttWWWWWWWWWWWWNMMWrMrMEWWWWWWWWWtttttttMEE   00kiiiiiikbbbbbbbbbbbbkkkhkkkkbbbbbbbbbbkiiiiiik00
EEEtttttttEEEEEEEEEEEEErrrrrrrEEEEEEEEEEtttttttEEE   00kiiiiiii000000000000000000000000000000iiiiiiik00
EEEttttttMEEEEEEEEEEEEErrrrrrrEEEEEEEEEEMttttttMEE   00kkkkikkk000000000000000000000000000000kkkikkkk00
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
EEEEEMMttMtMMEEEEEEEEEEEEEEEEEEEEEEEEEEEMtMttMMMEE   00000kkkikkkk000000000000000000000000000kkkkikkk00
EEEEEtttttttMEEEEEEEEEEEEEEEEEEEEEEEEEEEMttttttMEE   00000kiiiiiik000000000000000000000000000kiiiiiik00
EEEEEMttttttMEEEEEEEEEEEEEEEEEEEEEEEEEEEtttttttEEE   00000kiiiiiikbbbbbbbbbbbbbbbbbbbbbbbbbbbkiiiiiik00
EEEEEttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWttttttttEE   00000kiiiiiiibbbbbbbbbbbbbbbbbbbbbbbbbbbiiiiiiii00
EEEEEtttttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWMttttttMEE   00000iiiiiikkbbbbbbbbbbbbbbbbbbbbbbbbbbbkkiiiiik00
EEEEEMttttcccccccccccccccccccccccccccccccccttttEEE   00000kiiii00000000000000000000000000000000iiiiik00
EEEEEMttttcccccccccccccccccccccccccccccccccttttMEE   00000kiiik00000000000000000000000000000000kiiiik00
EEEEEMMMtMcccccccccccccccccccccccccccccccccWtMMEEE   00000kkkik00000000000000000000000000000000kkikkk00
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE   0000000bbb00000000000000000000000000000000bbb00000
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE   0000000bbb0000000jjjj000jjjjj00jjjjj000000bbb00000
EEEEEEEEWWcccccMMKKMMKKMMKKMMKKMMKKMMMcccccWWEEEEE   0000000bbb00000vvvsvvvsvvvsvvvsvvvsvvv0000bbb00000
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   0000000bbb00000vsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccKKKKKKKKKKKKKKKKKKKKKKccccccWWEEEEE   0000000bbb00000vsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccKKKRRRRRRRRRRRRRRRRRKKKcccccWWEEEEE   0000000bbb00000sssssssssssssssssssssss0000bbb00000
EEEEEEEEWWcccccMKKRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE   0000000bbb00000vsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccMKKRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE   0000000bbb00000vsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccKKKRRRRRRRRRRRRRRRRRKKccccccWWEEEEE   0000000bbb00000vsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccKKKRRRRRRRRRRRRRRRRRKKKcccccWWEEEEE   0000000bbb00000sssssssssssssssssssssss0000bbb00000
EEEEEEEEWWcccccMKKRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE   0000000bbb0000jvsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccKKKRRRRRRRRRRRRRRRRRKKNcccccWWEEEEE   0000000bbb0000jvsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccKKKRRRRRRRRRRRRRRRRRKKNcccccWWEEEEE   0000000bbb0000jvsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccMKKRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE   0000000bbb0000jvsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccKKKRRRRRRRRRRRRRRRRRKKKcccccWWEEEEE   0000000bbb00000sssssssssssssssssssssss0000bbb00000
EEEEEEEEWWcccccKKKRRRRRRRRRRRRRRRRRKKccccccWWEEEEE   0000000bbb00000vsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccMKKRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE   0000000bbb00000vsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccMKKRRRRRRRRRRRRRRRRRKKMcccccWWEEEEE   0000000bbb00000vsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccKKKRRRRRRRRRRRRRRRRRKKKcccccWWEEEEE   0000000bbb00000sssssssssssssssssssssss0000bbb00000
EEEEEEEEWWcccccKKKRRRRRRRRRRRRRRRRRKKccccccWWEEEEE   0000000bbb00000vsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   0000000bbb00000vsssssssssssssssssssssv0000bbb00000
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   0000000bbb00000vvvsvvvsvvvsvvvsvvvsvvv0000bbb00000
EEEEEEEEWWcccccccNNNNccnnnnnnnccNNNNcccccccWWEEEEE   0000000bbb000000jjjjj0000000000jjjjj000000bbb00000
EEEEEEEEWWcccccccccccccnnnnnnncccccccccccccWWEEEEE   0000000bbb00000000000000000000000000000000bbb00000
EEEEEEEEWWcccccccccccccnnnnnnncccccccccccccWWEEEEE   00000kkkik00000000000000000000000000000000kkikkk00
EEEEEMttttcccccccccccccnnnnnnncccccccccccccttttMEE   00000kiiik00000000000000000000000000000000kiiiik00
EEEEEMttttcccccccccccccnnnnnnncccccccccccccttttEEE   00000kiiii00000000000000000000000000000000iiiiik00
EEEEEttttttMMWWWWWWWWWNMWMWWMMNWWWWWWWWWMttttttMEE   00000iiiiiikkbbbbbbbbbkkkkhkkkbbbbbbbbbbkkiiiiik00
EEEEEttttttttWWWWWWWWWNWWWWWWWNWWWWWWWWWMtttttttEE   00000kiiiiiiibbbbbbbbbkhhhhhhkbbbbbbbbbbkiiiiiii00
EEEEEMtttttttWWWWWWWWWNMrMWrMMEWWWWWWWWWtttttttEEE   00000kiiiiiikbbbbbbbbbkkkkhkkkbbbbbbbbbbkiiiiiik00
EEEEEtttttttMEEEEEEEEEErrrrrrrEEEEEEEEEEtttttttMEE   00000kiiiiiik000000000000000000000000000iiiiiiik00
EEEEEMttttttMEEEEEEEEEErrrrrrrEEEEEEEEEEMttttttMEE   00000kkkikkkk000000000000000000000000000kkkikkkk00
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
How much the plans of the seeds differ: 0.14 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 100×100×80, 164 nodi, 610 passi, finito in 316 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Honey, E=Terreno (marcatore), i=Interno del mastio, K=Mura del mastio, s=Scala del mastio, d=Porta del mastio, c=Cortile, n=Lastricato, W=Cinta muraria, t=Torre, G=Vetro, r=Strada, m=Marcatore (marcatore), g=Corpo di guardia, f=Pavimento di legno, F=Solaio di legno, R=Tetto del mastio, O=Porta di legno, o=Assi della porta, N=Cornice di pietra, T=Zona scala (marcatore), k=Gradini di legno, M=Merli, U=Feritoia, #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), #94=porta di prova, #93=terreno di prova (marcatore), #95=solaio di prova, #96=pavimento di prova, #97=? (marcatore).
Alla fine: K 43303, t 31726, W 25837, o 4260, E 3675, k 2720, U 2556, c 2050, M 1728, N 1202, f 1200, R 1200, F 1040, G 860, O 240, r 225, n 150.
  #3 map scala 1/5 1/5 1: ×1, 400 celle x0-19 y0-19 z0-79, passi 1
#4-33 all×23, prl×2, one×1: 289 celle x1-18 y2-19 z0, passi 2-35
   #40 map scala 5 5 1: ×1, 10000 celle x0-99 y0-99 z0-79, passi 36
   #41 all . K → K * passi=10: ×10, 7250 celle x25-74 y30-69 z1-10, passi 37-46, .→K 7250
   #42 all . K → K U passi=12: ×12, 17400 celle x25-74 y30-69 z10-22, passi 47-58, K→U 8700, .→K 8700
   #43 all . K → K * passi=20: ×20, 14500 celle x25-74 y30-69 z23-42, passi 59-78, .→K 14500
   #44 all . K → K U passi=12: ×12, 17400 celle x25-74 y30-69 z42-54, passi 79-90, K→U 8700, .→K 8700
#45-46 all×2: 7400 celle x25-74 y30-69 z0-64, passi 91-101
#47-50 all×3, prl×1: 12325 celle x30-69 y35-69 z0-64, passi 102-167
   #51 all . i → i . passi=31: ×31, 62000 celle x30-69 y35-64 z1-32, passi 168-198, i→. 31000, .→i 31000
#52-53 all×2: 14400 celle x30-69 y35-64 z2-33, passi 199-229
   #54 all . i → i . (+1) passi=31: ×31, 74400 celle x30-69 y35-64 z33-64, passi 230-260, i→. 31000, .→i 31000, s→. 6200, .→s 6200
     r1 . i → i . ×31000; r2 . s → s . ×6200
   #55 prl i → R (+1): ×1, 1200 celle x30-69 y35-64 z64, passi 261, i→R 1000, s→R 200
     r1 i → R ×1000; r2 s → R ×200
   #56 all . W → W * passi=24: ×24, 24600 celle x10-89 y15-84 z1-24, passi 262-285, .→W 24600
#57-59 all×2, prl×1: 5775 celle x45-59 y80-84 z0-38, passi 286-324
   #60 all . t → t * passi=40: ×40, 32000 celle x5-94 y10-89 z1-40, passi 325-364, .→t 32000
#71-96 all×9, prl×1: 14530 celle x40-60 y35-84 z0-32, passi 365-444
#97-114 prl×3, all×5: 14746 celle x24-75 y29-70 z1-53, passi 445-495
#115-138 prl×11, all×10: 18298 celle x24-75 y29-70 z10-53, passi 496-570
#139-163 prl×3, all×7: 19020 celle x5-94 y10-89 z10-70, passi 571-608
Senza effetto (non hanno mai cambiato una cella):
#14 all cEEEEEE → *cccc** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#15 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#16 all cEEEEEEE → *ccc**** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#17 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#34 one Wcccc/Wcccc/Wcccc/Wcccc/Wcccc/Wcccc/Wcccc → *****/*****/*aaa*/*aaa*/*aaa*/*aaa*/***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#35 one ccccc/ccccc/ccccc/ccccc/ccccc → *****/*****/**Q**/*****/***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#36 all cWEEEEE → **uu*** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#37 all [Wt]E/*u → **/*u: in quel momento nella griglia non c'erano celle "u"
#38 all uE/*u → *u/**: in quel momento nella griglia non c'erano celle "u"
#61 all . p → y * passi=1: in quel momento nella griglia non c'erano celle "p"
#62 all . y → y . passi=32: in quel momento nella griglia non c'erano celle "y"
#63 prl y → J: in quel momento nella griglia non c'erano celle "y"
… e altri 51
Fix it and answer with the whole program.

## Risposta

<!--
  Forte (fortificazione medievale)
  Parti e lettere del piano (1 cella = 5 voxel):
  - i: interno del mastio (keep), s: zona scala del mastio, K: mura del mastio, d: porta del mastio
  - c: cortile interno, n: lastricato dal portone al mastio, Q: pozzo del cortile
  - a: tettoia/scuderie nel cortile
  - W: cinta muraria con camminamento, t: torri d'angolo 3x3, G: corpo di guardia (gatehouse)
  - u: fossato esterno, r: strada verso il bordo frontale
  Variabilità tra i seed: larghezza (7-9 celle) e profondità (8-9 celle) del mastio, posizione della scala, della tettoia e del pozzo.
  Adattamento alla taglia: a Large mastio a due piani con sala ampia (>=30 voxel liberi), cortile compatto, cinta con torri e corpo di guardia; a Huge/Gargantuan il cortile si espande e accoglie tettoia, pozzo e fossato esterno.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEiKsdcQnWtaGurm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Mastio (keep) attorno al centro H: croce variabile (7-9 x 8-9 celle) poi riempita a rettangolo -->
    <all in="E/[Hi]" out="i/*" symmetry="()" steps="4"/>
    <all in="[Hi]/E" out="*/i" symmetry="()" steps="3"/>
    <prl in="E/i" out="i/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hi]E" out="*i" symmetry="(x)" steps="3"/>
    <prl in="iE" out="*i" p="0.5" steps="1" symmetry="(x)"/>
    <all in="iE/*i" out="*i/**"/>
    <all in="iE" out="*K"/>
    <all in="KE/*K" out="*K/**"/>

    <!-- Cortile attorno al mastio: 2 celle a Large, si espande a Huge/Gargantuan -->
    <all in="KE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEE" out="*ccc****" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Cinta muraria attorno al cortile -->
    <all in="cE" out="*W"/>
    <all in="WE/*W" out="*W/**"/>

    <!-- Torri 3x3 sugli spigoli esterni della cinta -->
    <all in="EE/EW" out="**/*t"/>
    <all steps="1">
      <rule in="t[EW]" out="*t"/>
      <rule in="t*/*[EW]" out="**/*t"/>
    </all>

    <!-- Via d'accesso dal centro al bordo frontale: porta del mastio, lastricato, corpo di guardia, strada -->
    <all in="H/i" out="*/m" symmetry="()" steps="1"/>
    <all in="m/i" out="*/m" symmetry="()"/>
    <all in="m/K" out="*/d" symmetry="()" steps="1"/>
    <all in="[dn]/c" out="*/n" symmetry="()"/>
    <all in="[nG]/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="dK" out="*d" symmetry="(x)" steps="1"/>
    <all in="nc" out="*n" symmetry="(x)" steps="1"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl><rule in="m" out="i"/><rule in="H" out="i"/></prl>

    <!-- Zona scala nel mastio: lungo la parete di fondo, 2 celle di pianerottolo, 4 di scala, almeno 1 di sbarco -->
    <one in="KKKKKKKK/Kiiiiiii/Kiiiiiii" out="********/***ssss*/***ssss*" symmetry="()" steps="1"/>

    <!-- Tettoia/scuderie nel cortile -->
    <one in="Wcccc/Wcccc/Wcccc/Wcccc/Wcccc/Wcccc/Wcccc" out="*****/*****/*aaa*/*aaa*/*aaa*/*aaa*/*****" symmetry="(xy)" steps="1"/>

    <!-- Pozzo nel cortile (dove c'è spazio aperto 5x5) -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Fossato esterno (solo dove resta terreno oltre la cinta) -->
    <all in="cWEEEEE" out="**uu***" steps="1"/>
    <all in="[Wt]E/*u" out="**/*u"/>
    <all in="uE/*u" out="*u/**"/>

    <!-- Scala piena: 1 cella = 5x5 voxel -->
    <map scale="5 5 1" values="BEisKdcQnWtagurfFRpbJyOoNTkMUG #20 #21 #90 #91 #92 #94">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="K" out="KKKKK/KKKKK/KKKKK/KKKKK/KKKKK"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="Q" out="WWWWW/WuuuW/WuuuW/WuuuW/WWWWW"/>
      <rule in="a" out="ppppp/pbbbp/pbbbp/pbbbp/ppppp"/>
      <rule in="W" out="WWWWW/WWWWW/WWWWW/WWWWW/WWWWW"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="G" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="u" out="uuuuu/uuuuu/uuuuu/uuuuu/uuuuu"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>

      <union symbol="+" values="KWt"/>
      <union symbol="%" values="KWt"/>
      <union symbol="=" values="fF"/>

      <!-- B. Altezze: salita delle colonne -->
      <!-- Mura del mastio (K): 2 piani (z=0..64) con fasce finestre U -->
      <all in="B K" out="K *" steps="10"/>
      <all in="B K" out="K U" steps="12"/>
      <all in="B K" out="K *" steps="20"/>
      <all in="B K" out="K U" steps="12"/>
      <all in="B K" out="K *" steps="10"/>

      <!-- Porta del mastio (d): seme O a terra, muro K sopra fino a z=64 -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d K" steps="63"/>
      <prl in="d" out="K"/>

      <!-- Interno del mastio (i) e scala (s): 2 piani con solaio F a z=32 e tetto R a z=64 -->
      <all steps="1"><rule in="B i" out="i f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B i" out="i B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B i" out="i F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B i" out="i B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="i" out="R"/><rule in="s" out="R"/></prl>

      <!-- Cinta muraria (W): camminamento a z=24 -->
      <all in="B W" out="W *" steps="24"/>

      <!-- Corpo di guardia (g): seme O a terra, muro W sopra fino a z=38 -->
      <all in="B g" out="g O" steps="1"/>
      <all in="B g" out="g W" steps="37"/>
      <prl in="g" out="W"/>

      <!-- Torri d'angolo (t): fino a z=40 -->
      <all in="B t" out="t *" steps="40"/>

      <!-- Tettoia (a): pali b fino a z=32, tetto J a z=33 -->
      <all in="B p" out="y *" steps="1"/>
      <all in="B y" out="y B" steps="32"/>
      <prl in="y" out="J"/>
      <all in="B b" out="b *" steps="32"/>
      <all in="B b" out="J *" steps="1"/>

      <!-- C. Scala piena: porte, scale, finestre, merli e feritoie -->
      <import file="part-door"/>
      <import file="part-stair"/>
      <import file="part-window"/>
      <prl in="U" out="K"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>

      <!-- Rifinitura tettoia: grondaie -->
      <all in="JB" out="*J" steps="1"/>
    </map>
  </map>

  <color symbol="E" value="7c8c58" name="Terreno" hidden="True"/>
  <color symbol="i" value="c8b08a" name="Interno del mastio" area="keep"/>
  <color symbol="s" value="a88858" name="Scala del mastio" area="keep"/>
  <color symbol="K" value="78746c" name="Mura del mastio" area="keep"/>
  <color symbol="d" value="6e4628" name="Porta del mastio" area="keep"/>
  <color symbol="c" value="b8aa8c" name="Cortile" area="courtyard"/>
  <color symbol="n" value="9e9684" name="Lastricato" area="courtyard"/>
  <color symbol="Q" value="4a7c9b" name="Pozzo" area="courtyard"/>
  <color symbol="a" value="9e6844" name="Tettoia" area="courtyard"/>
  <color symbol="W" value="646058" name="Cinta muraria"/>
  <color symbol="t" value="524e48" name="Torre" area="tower"/>
  <color symbol="G" value="7ca4b8" name="Vetro"/>
  <color symbol="g" value="646058" name="Corpo di guardia"/>
  <color symbol="u" value="3c6e8c" name="Acqua"/>
  <color symbol="r" value="a89878" name="Strada" area="road"/>
  <color symbol="m" value="c8b08a" name="Marcatore" hidden="True"/>
  <color symbol="f" value="a88858" name="Pavimento di legno" area="keep"/>
  <color symbol="F" value="8c6e44" name="Solaio di legno" area="keep"/>
  <color symbol="R" value="5c5850" name="Tetto del mastio"/>
  <color symbol="p" value="9e8c70" name="Pavimento della tettoia" area="courtyard"/>
  <color symbol="b" value="5e4228" name="Trave di legno"/>
  <color symbol="J" value="9e4c36" name="Tegole"/>
  <color symbol="y" value="9e4c36" name="Marcatore tetto" hidden="True"/>
  <color symbol="O" value="6e4628" name="Porta di legno"/>
  <color symbol="o" value="4e301a" name="Assi della porta"/>
  <color symbol="N" value="44403a" name="Cornice di pietra"/>
  <color symbol="T" value="a88858" name="Zona scala" hidden="True"/>
  <color symbol="k" value="846840" name="Gradini di legno"/>
  <color symbol="M" value="6c6860" name="Merli"/>
  <color symbol="U" value="383632" name="Feritoia"/>
  <color symbol="#20" value="6e4628" name="Porta aperta" hidden="True"/>
  <color symbol="#21" value="4e301a" name="Assi aperte" hidden="True"/>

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
