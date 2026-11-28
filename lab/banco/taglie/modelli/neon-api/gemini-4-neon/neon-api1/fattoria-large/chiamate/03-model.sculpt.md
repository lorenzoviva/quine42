# model.sculpt · gemini-4-neon · 53 s

## Richiesta

Sculpt: fattoria
What it looks like: fattoria: a building one enters, with the door at the front
Class: structure · box 100 × 100 × 80 voxels · at least 40 tall
Body: a tile is 16 voxels, a step 3, a person 24 tall; the area is 6.25 × 6.25 tiles.
Parts that never shrink, at every size: a door at least 11 × 30, a room at least 28 a side under a ceiling at least 30 up, a lean-to at least 30 clear and 20 deep (1.75 tiles a room). Build what fits at their measure: if the whole building does not fit, build less of it, not a smaller one (a small fort is one tower with a wide base, a small farm a house with a lean-to and the hay behind).
The same program also serves the size huge (box 150 × 150 × 120, 9.375 × 9.375 tiles, a tile is 16 voxels, a step 3, a person 24 tall): there it must contain more, another kind of part or a quarter more parts (an annex, a fence, fields, a wall, towers), not the same building bigger. It runs with 4 seeds: each one is another building of the same kind.
It is a dwelling (see «What fits»): the house takes most of the area, not a cottage in a garden. At least 10 tiles² of covered floor where a body stands (its centre, half a body off every wall) on the ground floor and on another storey, the ground floor in 2 rooms or more of at least 1.5 tiles² each (the hall and a room) divided by an inner wall with a door: about 75 × 65 voxels inside the outer walls at every size, two storeys.
It is not a fortification: no merlons, no arrow slits, nothing of a fort; its flat tops end in a cornice, a solid parapet, a railing, a skylight or a dome, as its world builds them.

Parts of the seed the program includes with <import file="…"/> (each says what it reads and writes; never use S nor #90-#97):
- <import file="part-cellar"/>: The cellar (part-cellar): a part one lives in under the ground, included with <import file="part-cellar"/> after your floors have risen and before part-stair, when the request asks for a cellar: the box then has that many voxels under the soil. You mark with D the first layer under the soil, under the floor of the rooms the cellar goes under, before anything else is written there: <all in="h B" out="* D"/> under a plan letter h on the soil, before it rises. D must hold 44 × 14 at least (44 along x) and room beside the stair, and stay 10 voxels back from your front wall: the floor opens over the upper treads (20 × 10 for a cellar of one tile), and one walks between them and the door. It digs the cellar down to the bottom of the box: D is its floor, V its walls, two thick along its edge; from a landing of 5, its stair climbs along its front wall (the side of large y) toward large x by treads of 5 and risers of 3 until your floor, with 5 of floor past its top (a deeper cellar needs a longer room: a tread more for every 3 voxels). Without room under the soil it does nothing. Its letters: D (yours, then the floor of the cellar), V the walls, k the steps (give D, V and k your colours), #90-#93 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one).
- <import file="part-door"/>: The door (part-door): a part one lives in, included with <import file="part-door"/> after your walls have risen. You write the seed of the door with O: at least 11 wide, at the foot of a wall and through its whole thickness, on the layer of the floor, with wall above it. The door rises 30 through the wall (as tall as a person), gets its lintel and its jambs (N) and its dark planks (o). Its letters: O the door and o the planks (yours: give them your colours), N the frame; the union "+" is the letters of your walls (<union symbol="+" values="…"/> in your program wins over this one). The actions that open and close it are yours (<action name="open"> on O and o).
- <import file="part-stair"/>: The stair (part-stair): a part one lives in, included with <import file="part-stair"/> after your walls, floors and slabs have risen. You mark the strip of the stair with T, with a rule of yours written with symmetry="()": at least 16 long (x) and 10 wide (y), in the air just above a floor (a storey is 32: the stair is twice as high as it is long). The stair takes the first 16 cells from the small-x end of the strip and gives the rest back to the air, climbs toward large x two voxels up for one forward (a body climbs it at every size), opens the slab above those 16 cells (through a slab of any thickness) and is solid under the steps. A body climbs it only in line: leave at least 10 voxels of free floor before the small-x end (it walks onto the first step from there, not from the side) and floor past the 16th cell, where the stair comes out onto the floor above. Its letters: T the strip (yours), k the steps (give k the colour you want), #90, #91 and #92 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one). The door is yours.
- <import file="part-window"/>: Rows of windows (part-window), included after the walls have risen, outside <pieces> and before part-slits: mark with U a band of your walls through their whole thickness, as tall as a window with its sill and lintel (8 to 16), with your wall above and under it. On every straight stretch of a face with air in front and past its ends (a corner, a door) it centres a window 8 wide (9 on an odd stretch), then outward piers of 6 and windows of 8 while 3 of wall stay at the end (on a stretch that runs to the edge of the box, from its free end; none on the faces of an inner corner, a room): the frame N, the sill jutting out by one, the glass G, the wall open behind it. What is left of the band stays U: turn it back to your wall after (<prl in="U" out="W"/>). Give N and G your colours.

The program you wrote:
<!--
Fattoria (casa colonica a due piani con portico, fienile laterale, aia, pozzo, orto e alberi):
- Corpo principale (h pavimento, w muro esterno, j muro interno divisorio, i porta interna, s zona scala): due piani, circa 70-75x60-65 voxel interni, diviso in due stanze (sala anteriore e stanza posteriore) con porta interna; scala lungo il muro divisorio.
- Ingresso anteriore: porta d (3 celle), portico p con pilastri b, strada r fino al bordo anteriore.
- Variazioni tra i semi: profondità e larghezza del corpo, posizione del muro interno, posizione della porta interna e della scala, lato del fienile (destra o sinistra), posizione di pozzo, orto e alberi.
- A Large (20x20): casa principale a due piani con due stanze, scala, portico, aia con steccato e strada.
- A Huge (30x30): si aggiungono il fienile laterale (a pavimento, v muri), il pozzo (Q), l'orto (l) e gli alberi (t).
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwjisdpbravcxlQtm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale attorno a H: 13-15 celle largo, 12-13 celle profondo -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <prl in="E/h" out="h/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="5"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="6"/>
    <one in="hE" out="*h" symmetry="(x)" steps="1"/>
    <all in="hE/*h" out="*h/**"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Muro interno orizzontale che divide la sala anteriore dalla stanza posteriore -->
    <one in="h/H" out="j/*" symmetry="()" steps="1"/>
    <all in="jh" out="*j" symmetry="(x)"/>

    <!-- Porta anteriore centrata su H, portico con pilastri e strada fino al bordo -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="d/E" out="*/p" symmetry="()" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE" out="*p" symmetry="(x)" steps="2"/>
    <all in="Ep/EE" out="*b/**" symmetry="(x)" steps="1"/>
    <all in="d/p/p/E" out="*/*/*/r" symmetry="()" steps="1"/>
    <all in="r/E" out="*/r" symmetry="()"/>
    <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>

    <!-- Zona scala lungo il muro interno nella sala anteriore (4x2 celle, con 2 celle di pianerottolo prima e dopo) -->
    <one in="jjjjjjjj/hhhhhhhh/hhhhhhhh" out="********/**ssss**/**ssss**" symmetry="()" steps="1"/>

    <!-- Porta interna nel muro divisorio, lontano dalla scala -->
    <one in="hhh/jjj/hhh" out="***/iii/***" symmetry="()" steps="1"/>

    <!-- Fienile laterale (solo dove c'è spazio oltre il muro, a Huge) -->
    <one in="wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE" out="*******/*******/aa*****/*******/*******" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="2"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Aia e steccato -->
    <all in="pEEEEE" out="*ccc**" symmetry="(x)" steps="1"/>
    <all in="c/E" out="*/c" symmetry="()" steps="2"/>
    <all in="E/c" out="c/*" symmetry="()" steps="2"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*x"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Pozzo nell'aia, orto e alberi dove c'è terreno libero (a Huge) -->
    <one in="ccc/ccc/ccc" out="***/*Q*/***" steps="1"/>
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**l**/*****/*****" steps="1"/>
    <all in="lE" out="*l" steps="2"/>
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**t**/*****/*****" steps="3"/>

    <map scale="5 5 1" values="BEhwjisdpbravcxlQtWUNGOofFTkRPJVAIXKLy#20#21#90#91#92">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="j" out="jjjjj/jjjjj/jjjjj/jjjjj/jjjjj"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="p" out="ppppp/ppppp/ppppp/ppppp/ppppp"/>
      <rule in="b" out="ppppp/pbbbp/pbbbp/pbbbp/ppppp"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="x" out="ccccc/cxxxc/cxxxc/cxxxc/ccccc"/>
      <rule in="l" out="lllll/lllll/lllll/lllll/lllll"/>
      <rule in="Q" out="ccccc/cQQQc/cQQQc/cQQQc/ccccc"/>
      <rule in="t" out="EEEEE/EtttE/EtttE/EtttE/EEEEE"/>

      <union symbol="+" values="WV"/>
      <union symbol="=" values="fFA"/>

      <!-- B. Altezze: muri esterni della casa (2 piani = 64 voxel) -->
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="18"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <prl in="w" out="R"/>

      <!-- Muro della porta anteriore (seme O a z=0, muro pieno al piano terra, finestra al piano superiore) -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d W" steps="37"/>
      <all in="B d" out="d U" steps="14"/>
      <all in="B d" out="d W" steps="12"/>
      <prl in="d" out="R"/>

      <!-- Muro interno e porta interna (1 piano = 32 voxel, poi solaio F) -->
      <all in="B j" out="j W" steps="32"/>
      <prl in="j" out="F"/>
      <all in="B i" out="i O" steps="1"/>
      <all in="B i" out="i W" steps="31"/>
      <prl in="i" out="F"/>

      <!-- Pavimenti, zona scala e solaio della casa -->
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
        <rule in="h" out="R"/>
        <rule in="s" out="R"/>
      </prl>

      <!-- Portico e pilastri (33 voxel liberi sotto il tetto J a z=34) -->
      <all in="B p" out="y P" steps="1"/>
      <all in="B y" out="y B" steps="33"/>
      <prl in="y" out="J"/>
      <all in="B b" out="b X" steps="34"/>
      <prl in="b" out="J"/>

      <!-- Fienile (1 piano = 36 voxel, tetto I) -->
      <all in="B v" out="v V" steps="36"/>
      <prl in="v" out="I"/>
      <all in="B a" out="a A" steps="1"/>
      <all in="B a" out="a B" steps="35"/>
      <prl in="a" out="I"/>

      <!-- Steccato, pozzo e alberi -->
      <all in="B x" out="x X" steps="8"/>
      <prl in="x" out="X"/>
      <all in="B Q" out="Q K" steps="8"/>
      <prl in="Q" out="K"/>
      <all in="B t" out="t X" steps="16"/>
      <prl in="t" out="L"/>
      <all in="L B" out="* L" steps="4"/>
      <all in="LB" out="*L" steps="4"/>

      <!-- C. Parti incluse: porte, scala, finestre -->
      <import file="part-door"/>
      <import file="part-stair"/>
      <import file="part-window"/>
      <prl in="U" out="W"/>

      <!-- Tetti spioventi (casa, fienile, portico) e camino -->
      <all in="RB" out="*R" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="12" symmetry="()"/>
      <all in="IB" out="*I" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **I**/**I**/IIIII/**I**/**I**" out="*****/*****/**I**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
      <all in="JB" out="*J" steps="1"/>
      <one in="B B R" out="* K *" steps="1" symmetry="()"/>
      <all in="B K" out="K *" steps="10"/>
    </map>
  </map>

  <color symbol="E" value="6E8B4F" hidden="True" name="Terreno"/>
  <color symbol="H" value="FFFFFF" hidden="True" name="Centro"/>
  <color symbol="h" value="C9A875" name="Pavimento casa"/>
  <color symbol="w" value="D8CEBE" name="Muro casa"/>
  <color symbol="j" value="B5A792" name="Muro interno"/>
  <color symbol="i" value="6B4226" name="Porta interna"/>
  <color symbol="s" value="8B5E3C" name="Scala"/>
  <color symbol="d" value="6B4226" name="Porta"/>
  <color symbol="p" value="B8A990" name="Portico"/>
  <color symbol="b" value="5C3A21" name="Pilastro portico"/>
  <color symbol="r" value="9E9280" name="Strada"/>
  <color symbol="a" value="C4A46C" name="Pavimento fienile"/>
  <color symbol="v" value="7A5230" name="Muro fienile"/>
  <color symbol="c" value="D4C5A1" name="Aia" area="yard"/>
  <color symbol="x" value="6E4B2E" name="Steccato"/>
  <color symbol="l" value="7A5C3E" name="Orto" area="field"/>
  <color symbol="Q" value="7D848A" name="Pozzo"/>
  <color symbol="t" value="3B6E38" name="Albero"/>
  <color symbol="m" value="FF00FF" hidden="True" name="Segno"/>

  <color symbol="W" value="DFD5C5" name="Intonaco"/>
  <color symbol="U" value="DFD5C5" name="Fascia finestre"/>
  <color symbol="N" value="5A3E28" name="Infisso"/>
  <color symbol="G" value="88B2C8" name="Vetro"/>
  <color symbol="O" value="7B4B2A" name="Porta"/>
  <color symbol="o" value="4F2E18" name="Assi porta"/>
  <color symbol="#20" value="7B4B2A" hidden="True" name="Porta aperta"/>
  <color symbol="#21" value="4F2E18" hidden="True" name="Assi porta aperta"/>
  <color symbol="f" value="B89362" name="Pavimento legno" area="house"/>
  <color symbol="F" value="A68254" name="Solaio legno"/>
  <color symbol="T" value="8B5E3C" name="Zona scala"/>
  <color symbol="k" value="7A5230" name="Gradini"/>
  <color symbol="R" value="A94E35" name="Tetto tegole"/>
  <color symbol="P" value="BEB3A0" name="Pietra portico" area="porch"/>
  <color symbol="J" value="8C583A" name="Tettoia legno"/>
  <color symbol="V" value="7A5230" name="Legno fienile"/>
  <color symbol="A" value="C8A86B" name="Paglia fienile" area="barn"/>
  <color symbol="I" value="94442E" name="Tetto fienile"/>
  <color symbol="X" value="634328" name="Legno scuro"/>
  <color symbol="K" value="848A8E" name="Pietra"/>
  <color symbol="L" value="467A3D" name="Chioma"/>
  <color symbol="y" value="FF00FF" hidden="True" name="Segno portico"/>
  <color symbol="#90" value="FF00FF" hidden="True" name="Segno scala"/>
  <color symbol="#91" value="FF00FF" hidden="True" name="Segno scala"/>
  <color symbol="#92" value="FF00FF" hidden="True" name="Segno scala"/>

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
It does not pass: taglia Grande, seme 1: casa: pavimento coperto 9,8 · 10,6 caselle² per piano, un'abitazione ne vuole almeno 10 al piano terra e a un altro piano: dai alla casa più del lotto (un corpo più largo e più profondo), non un giardino più grande — a dwelling: the covered floor of each storey where the centre of a body stands (half a body off every wall), cut into rooms where a passage is narrower than 0.4 tiles (a door in a wall cuts), in tiles² (a tile is 16 × 16 voxels)
What the game made of it, in text:
### Seed 1 at large: grid 100×100×80, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, r Strada, c Aia, W Intonaco, N Infisso, G Vetro, O Porta, o Assi porta, f Pavimento legno, F Solaio legno, k Gradini, R Tetto tegole, P Pietra portico, J Tettoia legno, X Legno scuro, K Pietra
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFRRRREEEE
EEEEERRRFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEEE
EEEEEEEEXXcccccccJJJJJJJJJJJJJJJJJJJcccccccXXEEEEE
EEEEEEEEXccccccccJJJJJJJJJJJJJJJJJJJcccccccXcEEEEE
EEEEEEEEcccccccccJJJJJJJJJJJJJJJJJJJcccccccccEEEEE
EEEEEEEEXXcccKKccJJJJJJJJJJJJJJJJJJJcccccccXXEEEEE
EEEEEEEEcccccccccJJJJJJJJJJJJJJJJJJccccccccccEEEEE
EEEEEEEEXXccccccccXXEEErrrrrrrEEEXXccccccccXXEEEEE
EEEEEEEEXcccccccccXcEEErrrrrrrEEEXcccccccccXcEEEEE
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
0000ssssssssssssssssssssssssssssssssssssssssss0000
0000stttttttttttttttttttttttttttttttttttttttts0000
0000stttttttttttttttttttttttttttttttttttttttts0000
0000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
0000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
0000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
0000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
0000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
0000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
0000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
0000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
0000sttuttttttttttttttttttttttttttttttttttutts0000
0000stttttttttttttttttttttttttttttttttttttttts0000
0000stttsssssssxssssssssssssssssssssssssssttts0000
0000sttseeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeestts0000
0000stttssssssssssssssssssssssssssssssssssttts0000
0000stttttttttttttttttttttttttttttttttttttttts0000
0000sttuttttttttttttttttttttttttttttttttttutts0000
0000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
0000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
0000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
0000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
0000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
0000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
0000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
0000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
0000stttttttttttttttttttttttttttttttttttttttts0000
0000stttttttttttttttttttttttttttttttttttttttts0000
0000ssssssssssssssssssssssssssssssssssssssssss0000
00000000440000000fffffffffffffffffff00000004400000
00000000440000000fffffffffffffffffff00000004400000
00000000440008800fffffffffffffffffff00000004400000
00000000440008800fffffffffffffffffff00000004400000
00000000000000000fffffffffffffffffff00000000000000
00000000440000000044000000000000044000000004400000
00000000440000000044000000000000044000000004400000
```
Front (looking from the front; the sky at the top):
```
...............K..................................
.............RRRRRRRRRRRRRRRRRRRRRRRR.............
...........RRRRRRRRRRRRRRRRRRRRRRRRRRRR...........
.........RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.........
.......RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.......
.....RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.....
.....WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.....WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.....WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.....WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.....WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.....WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.....WWWWNGGNWWWNGGNWWWNGGNWWWNGGNWWWNGGNWWWW.....
.....WWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWW.....
.....WWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWW.....
.....WWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWW.....
.....WWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWW.....
.....WWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWW.....
.....WWWWNNNNWWWNNNNWWWNNNNWWWNNNNWWWNNNNWWWW.....
.....WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.....WWWWWWWWWWWWJJJJJJJJJJJJJJJJJJWWWWWWWWWW.....
.....WWWWWWWWWWWWWXXWWWWWWWWWWWWWXXWWWWWWWWWW.....
.....WWWWWWWWWWWWWXXWWWNNNNNNNWWWXXWWWWWWWWWW.....
.....WWWWWWWWWWWWWXXWWNoooooooNWWXXWWWWWWWWWW.....
.....WWWWWWWWWWWWWXXWWNoooooooNWWXXWWWWWWWWWW.....
.....WWWWWWWWWWWWWXXWWNoooooooNWWXXWWWWWWWWWW.....
.....WWWWWWWWWWWWWXXWWNoooooooNWWXXWWWWWWWWWW.....
.....WWWWWWWWWWWWWXXWWNoooooooNWWXXWWWWWWWWWW.....
.....WWWWWWWGKNNWWXXWWWoooooooWWWXXWGGGNWWWWW.....
.....WWWWWWWGKKGWWXXWWWoooooooWWWXXWGGGNWWWWW.....
.....WWWWWWWGKKGWWXXWWWoooooooWWWXXWGGGNWWWWW.....
.....WWWWWWWGKKGWWXXWWWoooooooWWWXXWGGGNWWWWW.....
.....WWWWWWWGKKGWWXXWWWoooooooWWWXXWGGGNWWWWW.....
.....WWWXWWWGKKGWWXXWWWoooooooWWWXXWGGGNWWWXW.....
.....WWWXXWWNKKNWWXXWWWoooooooWWWXXWNNNNWWWXX.....
.....WWWXXWWWKKWWWXXWWNoooooooNWWXXWWWWWWWWXX.....
.....WWWXXWWWKKWWWXXWWNoooooooNWWXXWWWWWWWWXX.....
EEEEEEEWccccccccccccEEErrrrrrrEEWccccccccccccEEEEE
```
Right side (looking from the right):
```
......................K...........................
......................K..........RR...............
.............RRRR.....K........RRRRRR.............
...........RRRRRRRR...K......RRRRRRRRRR...........
.........RRRRRRRRRRRRRR..RRRRRRRRRRRRRRRR.........
.......RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.......
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
.......WWNGGNWWWNGGNWWWNGGNWWWNGGNWWWNGGNWW.......
.......WWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWW.......
.......WWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWW.......
.......WWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWW.......
.......WWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWW.......
.......WWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWW.......
.......WWNNNNWWWNNNNWWWNNNNWWWNNNNWWWNNNNWW.......
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWJJJJJ..
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW..XX...
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW..XX...
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW..XX...
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW..XX...
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW..XX...
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW..XX...
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW..XX...
.......WWNGGNWWWNGGNWWWNGGNWWWNGGNWWWNGGNWW..XX...
.......WWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWW..XX...
.......WWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWW..XX...
.......WWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWW..XX...
.......WWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWW..XX...
.......WWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWX.XX.X.
.......WWNNNNWWWNNNNWWWNNNNWWWNNNNWWWNNNNWWXXXX.XX
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWXXXX.XX
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWXXXX.XX
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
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
.....WWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWW.....
.....WWWWW..WWWWW..WWWWW..WWWWW..WWWWW..WWWWW.....
.....NWWWW..WWWWW..WWWWW..WWWWW..WWWWW..WWWWW.....
.....G......................................G.....
.....G......................................G.....
.....GW....................................WG.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....NW....................................WW.....
.....G......................................G.....
.....G......................................G.....
.....GW....................................WG.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWWWWWWWWWWWWWWWWWWWWWWWWOooooooOWWWWWWW.....
.....NWWWWWWWWWWWWWWWWWWWWWWWWooooooooWWWWWWW.....
.....G.WWWWWWWWWWWWWWWWWWWWWWWoooooooNWWWWW.G.....
.....G................kkkkkk................G.....
.....GW...............kkkkkk...............WG.....
.....WWW..............kkkkkk..............WWW.....
.....WWW..............kkkkkk..............WWW.....
.....WWW..............kkkkkk..............WWW.....
.....NW....................................WW.....
.....G......................................G.....
.....G......................................G.....
.....GW....................................WG.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....NW....................................WW.....
.....G......................................G.....
.....G......................................G.....
.....GWWWWWW...WWWWWWWWoooooooWWWWWW...WWWWWG.....
.....WWWWWWW...WWWWWWWWoooooooWWWWWW...WWWWWW.....
.....WWWWWWWGGGGWWWWWWWoooooooWWWWWWGGGNWWWWW.....
..................................................
..................................................
.............K....X..............X................
.............KK...XX.............XX...............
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
.....WWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWW.....
.....WWWWW..WWWWW..WWWWW..WWWWW..WWWWW..WWWWW.....
.....NWWWW..WWWWW..WWWWW..WWWWW..WWWWW..WWWWW.....
.....G......................................G.....
.....G......................................G.....
.....GW....................................WG.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....NW....................................WW.....
.....G......................................G.....
.....G......................................G.....
.....GW....................................WG.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....NW....................................WW.....
.....G......................................G.....
.....G......................................G.....
.....GW....................................WG.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....NW....................................WW.....
.....G......................................G.....
.....G......................................G.....
.....GW....................................WG.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....WWW..................................WWW.....
.....NW....................................WW.....
.....G......................................G.....
.....G......................................G.....
.....GWWWW..WWWWW..WWWWW..WWWWW..WWWWW..WWWWG.....
.....WWWWW..WWWWW..WWWWW..WWWWW..WWWWW..WWWWW.....
.....WWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWNGGGWWWW.....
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
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sssssssssssssssssssssssssssssssssssssssss00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttttttttttttttttttttttttttttttttttttttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttttttttttttttttttttttttttttttttttttttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttutttttttttttttttttttttttttttttttttutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttttttttttttttttttttttttttttttttttttttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000stttsssssssssssssssssssssssssssssssssttts00
EEEEEEERRRRFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFRRREE   0000000sttseeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeestts00
EEEEEEERRRRFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFRRRREE   0000000stttsssssssssssssssssssssssssssssssssttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttttttttttttttttttttttttttttttttttttttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttutttttttttttttttttttttttttttttttttutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvzvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttttttttttttttttttttttttttttttttttttttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttttttttttttttttttttttttttttttttttttttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sssssssssssssssssssssssssssssssssssssssss00
EEEEEEEEXXcccccccJJJJJJJJJJJJJJJJJJJcccccccXXEEEEE   00000000440000000fffffffffffffffffff00000004400000
EEEEEEEEXccccccccJJJJJJJJJJJJJJJJJJJcccccccXcEEEEE   00000000440000000fffffffffffffffffff00000004400000
EEEEEEEEcccccccccJJJJJJJJJJJJJJJJJJJcccccccccEEEEE   00000000440008800fffffffffffffffffff00000004400000
EEEEEEEEXXcccKKccJJJJJJJJJJJJJJJJJJJcccccccXXEEEEE   00000000440008800fffffffffffffffffff00000004400000
EEEEEEEEcccccccccJJJJJJJJJJJJJJJJJJccccccccccEEEEE   00000000000000000fffffffffffffffffff00000000000000
EEEEEEEEXXccccccccXXEEErrrrrrrEEEXXccccccccXXEEEEE   00000000440000000044000000000000044000000004400000
EEEEEEEEXcccccccccXcEEErrrrrrrEEEXcccccccccXcEEEEE   00000000440000000044000000000000044000000004400000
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
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sssssssssssssssssssssssssssssssssssssssss00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttttttttttttttttttttttttttttttttttttttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttttttttttttttttttttttttttttttttttttttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000styuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttutttttttttttttttttttttttttttttttttutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttttttttttttttttttttttttttttttttttttttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000stttsssssssssssssssssssssssssssssssssttts00
EEEEEEERRRRFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFRRREE   0000000sttseeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeestts00
EEEEEEERRRRFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFRRRREE   0000000stttsssssssssssssssssssssssssssssssssttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttttttttttttttttttttttttttttttttttttttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttutttttttttttttttttttttttttttttttttutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttttttttttttttttttttttttttttttttttttttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sttttttttttttttttttttttttttttttttttttttts00
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000000sssssssssssssssssssssssssssssssssssssssss00
EEEEEEEEXXcccccccJJJJJJJJJJJJJJJJJJJcccccccXXEEEEE   00000000440000000fffffffffffffffffff00000004400000
EEEEEEEEXccccccccJJJJJJJJJJJJJJJJJJJcccccccXcEEEEE   00000000440000000fffffffffffffffffff00000004400000
EEEEEEEEcccccccccJJJJJJJJJJJJJJJJJJJcccccccccEEEEE   00000000440000000fffffffffffffffffff00880004400000
EEEEEEEEXXcccccccJJJJJJJJJJJJJJJJJJJccKKcccXXEEEEE   00000000440000000fffffffffffffffffff00880004400000
EEEEEEEEcccccccccJJJJJJJJJJJJJJJJJJccccccccccEEEEE   00000000000000000fffffffffffffffffff00000000000000
EEEEEEEEXXccccccccXXEEErrrrrrrEEEXXccccccccXXEEEEE   00000000440000000044000000000000044000000004400000
EEEEEEEEXcccccccccXcEEErrrrrrrEEEXcccccccccXcEEEEE   00000000440000000044000000000000044000000004400000
```
How much the plans of the seeds differ: 0.11 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 100×100×80, 166 nodi, 702 passi, finito in 484 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Centro (marcatore), E=Terreno (marcatore), h=Pavimento casa, w=Muro casa, j=Muro interno, i=Porta interna, s=Scala, d=Porta, p=Portico, b=Pilastro portico, r=Strada, c=Aia, x=Steccato, Q=Pozzo, m=Segno (marcatore), W=Intonaco, U=Fascia finestre, N=Infisso, G=Vetro, O=Porta, o=Assi porta, f=Pavimento legno, F=Solaio legno, T=Zona scala, k=Gradini, R=Tetto tegole, P=Pietra portico, J=Tettoia legno, X=Legno scuro, K=Pietra, y=Segno portico (marcatore), #90=Segno scala (marcatore), #91=Segno scala (marcatore), #92=Segno scala (marcatore), #93=terreno di prova (marcatore), #94=porta di prova, #95=solaio di prova, #96=pavimento di prova, #97=? (marcatore).
Alla fine: W 80636, R 24080, o 4260, F 4040, f 3850, E 3325, k 2720, G 2676, N 2389, X 1260, c 569, J 405, P 332, O 240, K 182, r 75.
  #3 map scala 1/5 1/5 1: ×1, 400 celle x0-19 y0-19 z0-79, passi 1
#4-39 all×19, one×5, prl×1: 308 celle x2-17 y3-19 z0, passi 2-57
   #44 map scala 5 5 1: ×1, 10000 celle x0-99 y0-99 z0-79, passi 58
   #45 all . w → w W passi=6: ×6, 15900 celle x10-89 y15-84 z0-6, passi 59-64, w→W 7950, .→w 7950
   #46 all . w → w U passi=14: ×14, 37100 celle x10-89 y15-84 z6-20, passi 65-78, w→U 18550, .→w 18550
   #47 all . w → w W passi=18: ×18, 47700 celle x10-89 y15-84 z20-38, passi 79-96, w→W 23850, .→w 23850
   #48 all . w → w U passi=14: ×14, 37100 celle x10-89 y15-84 z38-52, passi 97-110, w→U 18550, .→w 18550
   #49 all . w → w W passi=12: ×12, 31800 celle x10-89 y15-84 z52-64, passi 111-122, w→W 15900, .→w 15900
#50-62 prl×4, all×9: 41850 celle x10-89 y15-84 z0-64, passi 123-256
   #63 all . h → h . passi=31: ×31, 226300 celle x15-84 y20-79 z1-32, passi 257-287, h→. 113150, .→h 113150
#64-65 all×2: 19700 celle x15-84 y20-79 z2-33, passi 288-318
   #66 all . h → h . (+1) passi=31: ×31, 238700 celle x15-84 y20-79 z33-64, passi 319-349, h→. 113150, .→h 113150, s→. 6200, .→s 6200
     r1 . h → h . ×113150; r2 . s → s . ×6200
#67-69 prl×1, all×2: 26426 celle x15-84 y20-94 z0-64, passi 350-384
#70-134 prl×8, all×17: 40509 celle x9-90 y14-98 z0-51, passi 385-569
#135-150 prl×9, all×4: 23482 celle x9-90 y14-85 z6-51, passi 570-669
#151-158 prl×2, all×6: 26247 celle x9-90 y14-85 z6-51, passi 670-677
   #159 prl U → W: ×1, 23096 celle x10-89 y15-84 z6-51, passi 678, U→W 23096
#160-166 all×4, one×1: 18986 celle x9-90 y14-95 z9-75, passi 679-700
Senza effetto (non hanno mai cambiato una cella):
#5 prl E/h → h/* passi=1
#23 all r/E → */r: le celle cercate c'erano, ma mai disposte come nel pattern
#27 one wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE → *******/*******/aa*****/*******/******* passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#28 all aE → *a passi=2: in quel momento nella griglia non c'erano celle "a"
#29 all E/a → a/* passi=3: in quel momento nella griglia non c'erano celle "a"
#30 all a/E → */a passi=3: in quel momento nella griglia non c'erano celle "a"
#31 all aE → *v: in quel momento nella griglia non c'erano celle "a"
#32 all vE/*v → *v/**: in quel momento nella griglia non c'erano celle "v"
#35 all E/c → c/* passi=2: le celle cercate c'erano, ma mai disposte come nel pattern
#36 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#38 all xE/*x → *x/**: le celle cercate c'erano, ma mai disposte come nel pattern
#40 one EEEEE/EEEEE/EEEEE/EEEEE/EEEEE → *****/*****/**l**/*****/***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
… e altri 46
Fix it and answer with the whole program.

## Risposta

<!--
Fattoria (casa colonica a due piani con portico, fienile laterale, aia, pozzo, orto e alberi):
- Corpo principale (h pavimento, w muro esterno, j muro interno divisorio, i porta interna, s zona scala): due piani, 75x65-70 voxel interni, diviso in due stanze (sala anteriore e stanza posteriore) con porta interna; scala lungo il muro divisorio.
- Ingresso anteriore: porta d (3 celle), portico p con pilastri b, strada r fino al bordo anteriore.
- Variazioni tra i semi: profondità del corpo, posizione della porta interna e della scala, lato del fienile (destra o sinistra), posizione di pozzo, orto e alberi.
- A Large (20x20): casa principale a due piani con due stanze, scala, portico, aia con steccato e strada.
- A Huge (30x30): si aggiungono il fienile laterale (a pavimento, v muri), il pozzo (Q), l'orto (l) e gli alberi (t).
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwjisdpbravcxlQtm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale attorno a H: 15 celle largo, 13-14 celle profondo -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="7"/>
    <prl in="E/h" out="h/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="5"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="7"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Muro interno orizzontale che divide la sala anteriore dalla stanza posteriore -->
    <one in="h/H" out="j/*" symmetry="()" steps="1"/>
    <all in="jh" out="*j" symmetry="(x)"/>

    <!-- Porta anteriore centrata su H, portico con pilastri e strada fino al bordo -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="d/E" out="*/p" symmetry="()" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE" out="*p" symmetry="(x)" steps="2"/>
    <all in="Ep/EE" out="*b/**" symmetry="(x)" steps="1"/>
    <all in="d/p/p/E" out="*/*/*/r" symmetry="()" steps="1"/>
    <all in="r/E" out="*/r" symmetry="()"/>
    <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>

    <!-- Zona scala lungo il muro interno nella sala anteriore (4x2 celle, con 2 celle di pianerottolo prima e dopo) -->
    <one in="jjjjjjjj/hhhhhhhh/hhhhhhhh" out="********/**ssss**/**ssss**" symmetry="()" steps="1"/>

    <!-- Porta interna nel muro divisorio, lontano dalla scala -->
    <one in="hhh/jjj/hhh" out="***/iii/***" symmetry="()" steps="1"/>

    <!-- Fienile laterale (solo dove c'è spazio oltre il muro, a Huge) -->
    <one in="wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE" out="*******/*******/aa*****/*******/*******" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="2"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Aia e steccato -->
    <all in="pEEEEE" out="*ccc**" symmetry="(x)" steps="1"/>
    <all in="c/E" out="*/c" symmetry="()" steps="2"/>
    <all in="E/c" out="c/*" symmetry="()" steps="2"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*x"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Pozzo nell'aia, orto e alberi dove c'è terreno libero (a Huge) -->
    <one in="ccc/ccc/ccc" out="***/*Q*/***" steps="1"/>
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**l**/*****/*****" steps="1"/>
    <all in="lE" out="*l" steps="2"/>
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**t**/*****/*****" steps="3"/>

    <map scale="5 5 1" values="BEhwjisdpbravcxlQtWUNGOofFTkRPJVAIXKLy#20#21#90#91#92">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="j" out="jjjjj/jjjjj/jjjjj/jjjjj/jjjjj"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="p" out="ppppp/ppppp/ppppp/ppppp/ppppp"/>
      <rule in="b" out="ppppp/pbbbp/pbbbp/pbbbp/ppppp"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="x" out="ccccc/cxxxc/cxxxc/cxxxc/ccccc"/>
      <rule in="l" out="lllll/lllll/lllll/lllll/lllll"/>
      <rule in="Q" out="ccccc/cQQQc/cQQQc/cQQQc/ccccc"/>
      <rule in="t" out="EEEEE/EtttE/EtttE/EtttE/EEEEE"/>

      <union symbol="+" values="WV"/>
      <union symbol="=" values="fFA"/>

      <!-- B. Altezze: muri esterni della casa (2 piani = 64 voxel) -->
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="18"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <prl in="w" out="R"/>

      <!-- Muro della porta anteriore (seme O a z=0, muro pieno al piano terra, finestra al piano superiore) -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d W" steps="37"/>
      <all in="B d" out="d U" steps="14"/>
      <all in="B d" out="d W" steps="12"/>
      <prl in="d" out="R"/>

      <!-- Muro interno e porta interna (1 piano = 32 voxel, poi solaio F, poi aria fino al tetto R) -->
      <all in="B j" out="j W" steps="32"/>
      <all in="B j" out="j F" steps="1"/>
      <all in="B j" out="j B" steps="31"/>
      <prl in="j" out="R"/>
      <all in="B i" out="i O" steps="1"/>
      <all in="B i" out="i W" steps="31"/>
      <all in="B i" out="i F" steps="1"/>
      <all in="B i" out="i B" steps="31"/>
      <prl in="i" out="R"/>

      <!-- Pavimenti, zona scala e solaio della casa -->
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
        <rule in="h" out="R"/>
        <rule in="s" out="R"/>
      </prl>

      <!-- Portico e pilastri (33 voxel liberi sotto il tetto J a z=34) -->
      <all in="B p" out="y P" steps="1"/>
      <all in="B y" out="y B" steps="33"/>
      <prl in="y" out="J"/>
      <all in="B b" out="b X" steps="34"/>
      <prl in="b" out="J"/>

      <!-- Fienile (1 piano = 36 voxel, tetto I) -->
      <all in="B v" out="v V" steps="36"/>
      <prl in="v" out="I"/>
      <all in="B a" out="a A" steps="1"/>
      <all in="B a" out="a B" steps="35"/>
      <prl in="a" out="I"/>

      <!-- Steccato, pozzo e alberi -->
      <all in="B x" out="x X" steps="8"/>
      <prl in="x" out="X"/>
      <all in="B Q" out="Q K" steps="8"/>
      <prl in="Q" out="K"/>
      <all in="B t" out="t X" steps="16"/>
      <prl in="t" out="L"/>
      <all in="L B" out="* L" steps="4"/>
      <all in="LB" out="*L" steps="4"/>

      <!-- C. Parti incluse: porte, scala, finestre -->
      <import file="part-door"/>
      <import file="part-stair"/>
      <import file="part-window"/>
      <prl in="U" out="W"/>

      <!-- Tetti spioventi (casa, fienile, portico) e camino -->
      <all in="RB" out="*R" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="12" symmetry="()"/>
      <all in="IB" out="*I" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **I**/**I**/IIIII/**I**/**I**" out="*****/*****/**I**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
      <all in="JB" out="*J" steps="1"/>
      <one in="B B R" out="* K *" steps="1" symmetry="()"/>
      <all in="B K" out="K *" steps="10"/>
    </map>
  </map>

  <color symbol="E" value="6E8B4F" hidden="True" name="Terreno"/>
  <color symbol="H" value="FFFFFF" hidden="True" name="Centro"/>
  <color symbol="h" value="C9A875" name="Pavimento casa"/>
  <color symbol="w" value="D8CEBE" name="Muro casa"/>
  <color symbol="j" value="B5A792" name="Muro interno"/>
  <color symbol="i" value="6B4226" name="Porta interna"/>
  <color symbol="s" value="8B5E3C" name="Scala"/>
  <color symbol="d" value="6B4226" name="Porta"/>
  <color symbol="p" value="B8A990" name="Portico"/>
  <color symbol="b" value="5C3A21" name="Pilastro portico"/>
  <color symbol="r" value="9E9280" name="Strada"/>
  <color symbol="a" value="C4A46C" name="Pavimento fienile"/>
  <color symbol="v" value="7A5230" name="Muro fienile"/>
  <color symbol="c" value="D4C5A1" name="Aia" area="yard"/>
  <color symbol="x" value="6E4B2E" name="Steccato"/>
  <color symbol="l" value="7A5C3E" name="Orto" area="field"/>
  <color symbol="Q" value="7D848A" name="Pozzo"/>
  <color symbol="t" value="3B6E38" name="Albero"/>
  <color symbol="m" value="FF00FF" hidden="True" name="Segno"/>

  <color symbol="W" value="DFD5C5" name="Intonaco"/>
  <color symbol="U" value="DFD5C5" name="Fascia finestre"/>
  <color symbol="N" value="5A3E28" name="Infisso"/>
  <color symbol="G" value="88B2C8" name="Vetro"/>
  <color symbol="O" value="7B4B2A" name="Porta"/>
  <color symbol="o" value="4F2E18" name="Assi porta"/>
  <color symbol="#20" value="7B4B2A" hidden="True" name="Porta aperta"/>
  <color symbol="#21" value="4F2E18" hidden="True" name="Assi porta aperta"/>
  <color symbol="f" value="B89362" name="Pavimento legno" area="house"/>
  <color symbol="F" value="A68254" name="Solaio legno"/>
  <color symbol="T" value="8B5E3C" name="Zona scala"/>
  <color symbol="k" value="7A5230" name="Gradini"/>
  <color symbol="R" value="A94E35" name="Tetto tegole"/>
  <color symbol="P" value="BEB3A0" name="Pietra portico" area="porch"/>
  <color symbol="J" value="8C583A" name="Tettoia legno"/>
  <color symbol="V" value="7A5230" name="Legno fienile"/>
  <color symbol="A" value="C8A86B" name="Paglia fienile" area="barn"/>
  <color symbol="I" value="94442E" name="Tetto fienile"/>
  <color symbol="X" value="634328" name="Legno scuro"/>
  <color symbol="K" value="848A8E" name="Pietra"/>
  <color symbol="L" value="467A3D" name="Chioma"/>
  <color symbol="y" value="FF00FF" hidden="True" name="Segno portico"/>
  <color symbol="#90" value="FF00FF" hidden="True" name="Segno scala"/>
  <color symbol="#91" value="FF00FF" hidden="True" name="Segno scala"/>
  <color symbol="#92" value="FF00FF" hidden="True" name="Segno scala"/>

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
