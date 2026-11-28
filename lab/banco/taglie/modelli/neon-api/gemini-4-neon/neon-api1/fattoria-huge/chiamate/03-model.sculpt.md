# model.sculpt · gemini-4-neon · 52 s

## Richiesta

Sculpt: fattoria
What it looks like: fattoria: a building one enters, with the door at the front
Class: structure · size huge (9.375 × 9.375 × 7.5 tiles, 16 voxels per tile) · box 150 × 150 × 120 voxels · at least 40 tall
Body: a tile is 16 voxels, a step 3, a person 24 tall; the area is 9.375 × 9.375 tiles.
Parts that never shrink, at every size: a door at least 11 × 30, a room at least 28 a side under a ceiling at least 30 up, a lean-to at least 30 clear and 20 deep (1.75 tiles a room). Build what fits at their measure: if the whole building does not fit, build less of it, not a smaller one (a small fort is one tower with a wide base, a small farm a house with a lean-to and the hay behind).
The same program also serves the size gargantuan (box 500 × 500 × 160, 31.25 × 31.25 tiles, a tile is 16 voxels, a step 3, a person 24 tall): there it must contain more, another kind of part or a quarter more parts (an annex, a fence, fields, a wall, towers), not the same building bigger. It runs with 4 seeds: each one is another building of the same kind.
It is a dwelling (see «What fits»): the house takes most of the area, not a cottage in a garden. At least 10 tiles² of covered floor where a body stands (its centre, half a body off every wall) on the ground floor and on another storey, the ground floor in 2 rooms or more of at least 1.5 tiles² each (the hall and a room) divided by an inner wall with a door: about 75 × 65 voxels inside the outer walls at every size, two storeys.
It is not a fortification: no merlons, no arrow slits, nothing of a fort; its flat tops end in a cornice, a solid parapet, a railing, a skylight or a dome, as its world builds them.

Parts of the seed the program includes with <import file="…"/> (each says what it reads and writes; never use S nor #90-#97):
- <import file="part-cellar"/>: The cellar (part-cellar): a part one lives in under the ground, included with <import file="part-cellar"/> after your floors have risen and before part-stair, when the request asks for a cellar: the box then has that many voxels under the soil. You mark with D the first layer under the soil, under the floor of the rooms the cellar goes under, before anything else is written there: <all in="h B" out="* D"/> under a plan letter h on the soil, before it rises. D must hold 44 × 14 at least (44 along x) and room beside the stair, and stay 10 voxels back from your front wall: the floor opens over the upper treads (20 × 10 for a cellar of one tile), and one walks between them and the door. It digs the cellar down to the bottom of the box: D is its floor, V its walls, two thick along its edge; from a landing of 5, its stair climbs along its front wall (the side of large y) toward large x by treads of 5 and risers of 3 until your floor, with 5 of floor past its top (a deeper cellar needs a longer room: a tread more for every 3 voxels). Without room under the soil it does nothing. Its letters: D (yours, then the floor of the cellar), V the walls, k the steps (give D, V and k your colours), #90-#93 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one).
- <import file="part-door"/>: The door (part-door): a part one lives in, included with <import file="part-door"/> after your walls have risen. You write the seed of the door with O: at least 11 wide, at the foot of a wall and through its whole thickness, on the layer of the floor, with wall above it. The door rises 30 through the wall (as tall as a person), gets its lintel and its jambs (N) and its dark planks (o). Its letters: O the door and o the planks (yours: give them your colours), N the frame; the union "+" is the letters of your walls (<union symbol="+" values="…"/> in your program wins over this one). The actions that open and close it are yours (<action name="open"> on O and o).
- <import file="part-stair"/>: The stair (part-stair): a part one lives in, included with <import file="part-stair"/> after your walls, floors and slabs have risen. You mark the strip of the stair with T, with a rule of yours written with symmetry="()": at least 16 long (x) and 10 wide (y), in the air just above a floor (a storey is 32: the stair is twice as high as it is long). The stair takes the first 16 cells from the small-x end of the strip and gives the rest back to the air, climbs toward large x two voxels up for one forward (a body climbs it at every size), opens the slab above those 16 cells (through a slab of any thickness) and is solid under the steps. A body climbs it only in line: leave at least 10 voxels of free floor before the small-x end (it walks onto the first step from there, not from the side) and floor past the 16th cell, where the stair comes out onto the floor above. Its letters: T the strip (yours), k the steps (give k the colour you want), #90, #91 and #92 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one). The door is yours.
- <import file="part-window"/>: Rows of windows (part-window), included after the walls have risen, outside <pieces> and before part-slits: mark with U a band of your walls through their whole thickness, as tall as a window with its sill and lintel (8 to 16), with your wall above and under it. On every straight stretch of a face with air in front and past its ends (a corner, a door) it centres a window 8 wide (9 on an odd stretch), then outward piers of 6 and windows of 8 while 3 of wall stay at the end (on a stretch that runs to the edge of the box, from its free end; none on the faces of an inner corner, a room): the frame N, the sill jutting out by one, the glass G, the wall open behind it. What is left of the band stays U: turn it back to your wall after (<prl in="U" out="W"/>). Give N and G your colours.

The program you wrote:
<!--
  Fattoria (farmhouse complex):
  - Casa colonica (main dwelling): h (interior floor), w (outer wall), j (inner dividing wall), i (inner door), s (stair zone), d (front door).
    Centered on H, ~15x13 cells inside (75x65 voxels), two storeys, divided by j into front hall and back room with inner door i.
  - Portico e strada: p (porch floor), P (porch posts), r (road from door to front edge).
  - Stalla / fienile (barn wing): a (barn floor), v (barn wall), attached to a random side (left or right) of the house.
  - Aia e annessi (farmyard & annexes): c (yard), Q (well, where 5x5 of yard fits), b/u (granary shed floor/wall, where 9x9 fits).
  - Campi, recinto e alberi (fields, fence, trees): x (fence around yard), g (pasture), l (plowed field furrows), t (trees).
  - Seeds vary: house depth/width, which side and where the barn wing attaches, barn size, well/granary/tree positions, field pattern.
  - Sizes: Huge (30x30 plan) holds the farmhouse, porch, barn wing, compact yard, well and fence; Gargantuan (100x100 plan) expands the yard, adds granary annex, plowed fields, pasture and trees.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwsjidpPravcQbulgxtm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Main farmhouse body around H: 6 behind, 6 in front (+1 by chance), 7 to each side (+1 by chance) -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="7"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Inner dividing wall j across H (east-west), separating front hall and back room -->
    <all in="[Hj]h" out="*j" symmetry="(x)"/>

    <!-- Front door d (3 cells wide) straight from H to the front wall; inner door i (3 cells wide) at H -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <prl><rule in="m" out="h"/><rule in="H" out="i"/></prl>
    <all in="ij" out="*i" symmetry="(x)" steps="1"/>

    <!-- Stair zone s in the front hall, against inner wall j, 2 cells from left wall (landing), 4 long (x), 2 wide (y) -->
    <one in="wjjjjjj/whhhhhh/whhhhhh" out="*******/***ssss/***ssss" symmetry="()" steps="1"/>

    <!-- Front porch p (3 cells deep, 5 wide) with corner posts P -->
    <all in="d/E" out="*/p" symmetry="()" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE" out="*p" symmetry="(x)" steps="1"/>
    <all in="w/pE" out="*/p*" symmetry="(x)" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE/EE" out="P*/**" symmetry="(x)" steps="1"/>

    <!-- Barn wing a/v attached to a random side (left or right) of the farmhouse -->
    <one in="Ew/Ew/Ew/Ew/Ew/Ew/Ew" out="**/**/**/a*/**/**/**" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="3"/>
    <prl in="aE" out="*a" p="0.5" steps="1" symmetry="(x)"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Farmyard c around the porch, farmhouse and barn; expands further where open ground allows -->
    <all in="[pP]/E" out="*/c" symmetry="()" steps="2"/>
    <all in="[wvpP]E" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEE" out="*ccc****" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEEE" out="*cccc****" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Well Q in the farmyard where 5x5 of yard fits -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Granary / shed annex b/u in the expanded yard where 9x9 of yard fits -->
    <one in="ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc"
         out="*********/**uuuuu**/**ubbbu**/**ubbbu**/**ubbbu**/**ubbbu**/**ubbbu**/**uuuuu**/*********" steps="1"/>

    <!-- Fence x around the farmyard where ground continues past it -->
    <all in="cE" out="*x" steps="1"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Road r straight from the porch to the front edge, 3 cells wide -->
    <all in="p/c" out="*/r" symmetry="()" steps="1"/>
    <all in="r/[cxE]" out="*/r" symmetry="()"/>
    <all in="r[cxE]" out="*r" symmetry="(x)" steps="1"/>

    <!-- Pasture g beyond the fence where there is plenty of ground -->
    <all in="xEEEE" out="*ggg*" steps="1"/>
    <all in="gEEE" out="*gg*" steps="3"/>
    <all in="gE/*g" out="*g/**"/>

    <!-- Trees t in open pasture (5x5 of g) before plowing -->
    <one in="ggggg/ggggg/ggggg/ggggg/ggggg" out="*****/*****/**t**/*****/*****" steps="12"/>

    <!-- Plowed fields l via convchain on remaining pasture g -->
    <convchain on="g" black="l" white="g" n="3" steps="12">
      <sample>llllggg/llllggg/llllggg/gggllll/gggllll/gggllll/ggggggg</sample>
    </convchain>

    <!-- Full scale: 5x5 voxels per plan cell -->
    <map scale="5 5 1" values="BEhwsjidpPravcQbulgxtWAfFRJyKMqXLYTk#90#91#92OoNUG#20#21">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="j" out="jjjjj/jjjjj/jjjjj/jjjjj/jjjjj"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="p" out="ppppp/ppppp/ppppp/ppppp/ppppp"/>
      <rule in="P" out="ppppp/pPPPp/pPPPp/pPPPp/ppppp"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="Q" out="MMMMM/MqqqM/MqqqM/MqqqM/MMMMM"/>
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="u" out="uuuuu/uuuuu/uuuuu/uuuuu/uuuuu"/>
      <rule in="l" out="lllll/lllll/lllll/lllll/lllll"/>
      <rule in="g" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="x" out="ccccc/cXXXc/cXXXc/cXXXc/ccccc"/>
      <rule in="t" out="ggggg/gLLLg/gLLLg/gLLLg/ggggg"/>

      <union symbol="+" values="WA"/>
      <union symbol="=" values="fFab"/>

      <!-- B. Heights: columns rise by steps -->
      <!-- House outer wall w: two storeys (64 tall) with window bands U -->
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="18"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <prl in="w" out="R"/>

      <!-- Front door d: O seed at z=0, W above, second storey window band U, roof R -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d W" steps="37"/>
      <all in="B d" out="d U" steps="14"/>
      <all in="B d" out="d W" steps="12"/>
      <prl in="d" out="R"/>

      <!-- Inner wall j and inner door i: ground storey wall (z=0..31), slab F at z=32, open loft above, roof R at z=64 -->
      <all in="B j" out="j W" steps="32"/>
      <all in="B i" out="i O" steps="1"/>
      <all in="B i" out="i W" steps="31"/>
      <all steps="1"><rule in="B j" out="j F"/><rule in="B i" out="i F"/></all>
      <all steps="31"><rule in="B j" out="j B"/><rule in="B i" out="i B"/></all>
      <prl><rule in="j" out="R"/><rule in="i" out="R"/></prl>

      <!-- House floor h and stair zone s: z=0 floor f, z=1 stair strip T, z=32 slab F, z=64 roof R -->
      <all steps="1"><rule in="B h" out="h f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B h" out="h B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B h" out="h B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="h" out="R"/><rule in="s" out="R"/></prl>

      <!-- Porch posts P (rise 33) and porch roof marker y from p (rises to z=34 -> J) -->
      <all in="B P" out="P X" steps="33"/>
      <prl in="P" out="J"/>
      <all in="B p" out="y *" steps="1"/>
      <all in="B y" out="y B" steps="33"/>
      <prl in="y" out="J"/>

      <!-- Barn wing v (wall, 40 tall with window band) and a (floor, roof J at 40) -->
      <all in="B v" out="v A" steps="6"/>
      <all in="B v" out="v U" steps="14"/>
      <all in="B v" out="v A" steps="20"/>
      <prl in="v" out="J"/>
      <all in="B a" out="y *" steps="1"/>
      <all in="B y" out="y B" steps="39"/>
      <prl in="y" out="J"/>

      <!-- Granary u (wall, 36 tall) and b (floor, roof J at 36) -->
      <all in="B u" out="u A" steps="36"/>
      <prl in="u" out="J"/>
      <all in="B b" out="y *" steps="1"/>
      <all in="B y" out="y B" steps="35"/>
      <prl in="y" out="J"/>

      <!-- Well Q (rim M rises 6, water q stays at 0) -->
      <all in="B M" out="M *" steps="6"/>

      <!-- Fence X (rises 9) -->
      <all in="B X" out="X *" steps="9"/>

      <!-- Trees L (trunk rises 14, then foliage Y crown) -->
      <all in="B L" out="L *" steps="14"/>
      <all in="B L" out="Y *" steps="1"/>
      <all in="YB" out="*Y" steps="3"/>
      <all in="B Y" out="Y *" steps="5"/>

      <!-- C. Full scale: windows outside pieces -->
      <import file="part-window"/>
      <prl in="U" out="W"/>

      <!-- Doors, stairs, roofs inside pieces -->
      <pieces piece="125" margin="24">
        <import file="part-door"/>
        <import file="part-stair"/>

        <!-- Eaves and hip roofs for house (R) and barn/granary/porch (J) -->
        <all in="RB" out="*R" steps="1"/>
        <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**"
             out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="14" symmetry="()"/>

        <all in="JB" out="*J" steps="1"/>
        <all in="*****/*****/**B**/*****/***** **J**/**J**/JJJJJ/**J**/**J**"
             out="*****/*****/**J**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
      </pieces>

      <!-- Chimney on the main roof -->
      <one in="B B R" out="* K *" steps="1" symmetry="()"/>
      <all in="B K" out="K *" steps="12"/>
    </map>
  </map>

  <color symbol="E" value="6E8B4E" name="Terreno" hidden="True"/>
  <color symbol="H" value="FF00FF" name="Origine" hidden="True"/>
  <color symbol="f" value="C49A6C" name="Pavimento casa" area="house"/>
  <color symbol="F" value="B38B59" name="Solaio"/>
  <color symbol="W" value="E6D7B9" name="Muro intonacato"/>
  <color symbol="A" value="9E9589" name="Muro in pietra"/>
  <color symbol="R" value="B84A39" name="Tetto in tegole"/>
  <color symbol="J" value="6E5849" name="Tetto in legno"/>
  <color symbol="K" value="7A4B3A" name="Camino"/>
  <color symbol="O" value="6E4726" name="Porta"/>
  <color symbol="o" value="4F3118" name="Assi della porta"/>
  <color symbol="N" value="593A1E" name="Infisso"/>
  <color symbol="G" value="8CC2D9" name="Vetro"/>
  <color symbol="k" value="8C6239" name="Scala"/>
  <color symbol="p" value="B8A68E" name="Portico"/>
  <color symbol="r" value="A89F91" name="Strada"/>
  <color symbol="a" value="9E7B4F" name="Stalla" area="barn"/>
  <color symbol="b" value="A67C52" name="Granaio" area="granary"/>
  <color symbol="c" value="C7B78B" name="Aia" area="yard"/>
  <color symbol="M" value="8A857E" name="Pietra del pozzo"/>
  <color symbol="q" value="4A89A8" name="Acqua"/>
  <color symbol="X" value="6B4E31" name="Legno"/>
  <color symbol="l" value="7A5C3E" name="Campo arato" area="field"/>
  <color symbol="g" value="6B8E4E" name="Prato" area="pasture"/>
  <color symbol="L" value="5C4028" name="Tronco"/>
  <color symbol="Y" value="3B6E38" name="Chioma"/>
  <color symbol="h" value="C49A6C" name="Casa" hidden="True"/>
  <color symbol="w" value="E6D7B9" name="Muro" hidden="True"/>
  <color symbol="j" value="E6D7B9" name="Tramezzo" hidden="True"/>
  <color symbol="i" value="6E4726" name="Porta interna" hidden="True"/>
  <color symbol="s" value="8C6239" name="Zona scala" hidden="True"/>
  <color symbol="d" value="6E4726" name="Ingresso" hidden="True"/>
  <color symbol="P" value="6B4E31" name="Pilastro" hidden="True"/>
  <color symbol="v" value="9E9589" name="Muro stalla" hidden="True"/>
  <color symbol="u" value="9E9589" name="Muro granaio" hidden="True"/>
  <color symbol="Q" value="8A857E" name="Pozzo" hidden="True"/>
  <color symbol="x" value="6B4E31" name="Recinto" hidden="True"/>
  <color symbol="t" value="3B6E38" name="Albero" hidden="True"/>
  <color symbol="m" value="FF8800" name="Marcatore" hidden="True"/>
  <color symbol="y" value="FF8800" name="Marcatore tetto" hidden="True"/>
  <color symbol="T" value="8C6239" name="Fascia scala" hidden="True"/>
  <color symbol="U" value="E6D7B9" name="Fascia finestre" hidden="True"/>
  <color symbol="#20" value="6E4726" name="Porta aperta" hidden="True"/>
  <color symbol="#21" value="4F3118" name="Assi aperte" hidden="True"/>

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
It does not pass: taglia Enorme, seme 1: stanze: una stanza a terra di 1,8 caselle² non si raggiunge a piedi dalla porta: apri una porta (part-door) nella parete che la separa dalle altre
What the game made of it, in text:
### Seed 1 at huge: grid 150×150×120, one character = 3×3 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, p Portico, r Strada, a Stalla, c Aia, l Campo arato, g Prato, W Muro intonacato, A Muro in pietra, f Pavimento casa, F Solaio, R Tetto in tegole, J Tetto in legno, K Camino, M Pietra del pozzo, q Acqua, X Legno, k Scala, O Porta, o Assi della porta, N Infisso, G Vetro
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
ccEccccEccccEccccEccccEccccEccccEccccEccccElllllEE
ccXccccXccccXccccXccccXccccXccccXccccXccccXlllllEE
ccccccccccccccccccccccccccccccccccccccccccXllgggEE
cccccccccccccccccccccccccccccccccccccccccccllgggEE
ccccccccccccccccccccccccccccccccccccccccccXllgggEE
cccccccccccccccccccccccccccccccccccccccccccllgggEE
ccccccccccccccccccccccccccccccccccccccccccXllgggEE
ccccccccccccccccccccccccccccccccccccccccccXlllllEE
ccccccccccccccccccccccccccccccccccccccccccclllllEE
ccccccccccccccccccccccccccccccccccccccccccXlllllEE
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggllEE
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggglEE
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggglEE
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXlllllEE
ccJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccclllllEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXlllllEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccclllllEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXlllllEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXlllllEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccclllllEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggglEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggglEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggglEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE
cJJJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggglEE
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE
ccccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggglEE
cccccccccccccccccccccJJJJJJJJJccccccccccccXgggglEE
cccccccqcccccccccccccJJJJJJJJJccccccccccccXgggglEE
cccccccqcccccccccccccJJJJJJJJJcccccccccccccgggglEE
cccccccccccccccccccccJJJJJJJJJccccccccccccXgggglEE
ccccccccccccccccccccccJJJJJJJJcccccccccccccgggglEE
ccccccccccccccccccccccrrrrrrrrccccccccccccXgggglEE
ccXccccXccccXccccXccccrrrrrrrrccXccccXccccXlllllEE
ccXccccXccccXccccXccccrrrrrrrrccXccccXccccXlllllEE
EEEEEEEEEEEEEEEEEEEEEErrrrrrrrEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEErrrrrrrrEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEErrrrrrrrEEEEEEEEEEEEEEEEEEEE
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
22222222222222222222222222222222222222222220000000
22222222222222222222222222222222222222222220000000
00000000000000000000000000000000000000000020000000
00000000000000000000000000000000000000000020000000
00000000000000000000000000000000000000000020000000
00000000000000000000000000000000000000000020000000
00000000000000000000000000000000000000000020000000
00000000000000000000000000000000000000000020000000
00000000000000000000000000000000000000000020000000
00000000000000000000000000000000000000000020000000
00000000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj020000000
00000000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj020000000
00000000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj020000000
00000000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj020000000
00000000000jjkkllllllllllllllllllllllkkjj020000000
00000000000jjkkllllllllllllllllllllllkkjj020000000
00000000000jjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
00000000000jjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
0ccccccccccjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
0ccccccccccjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
0ccdddddddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
0ccdddddddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
0ccdddddddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
0ccdddedddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
0ccdddedddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
0ccdddedddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
0ccdddedddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
0ccdddedddcjjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
0ccdddedddcjjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
0ccdddedddcjjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
0ccdddddddcjjkkllllllllllllllllllllllkkjj020000000
0ccdddddddcjjkkllllllllllllllllllolllkkjj020000000
0ccccccccccjjkkkkkkkkkkkkkkkkkkkkkkkkkkjj020000000
0ccccccccccjjkkkkkkkkkkkkkkkkkkkkkkkkkkjj020000000
00000000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj020000000
00000000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj020000000
000000000000000000000abbbbbbbaa0000000000020000000
000000222000000000000abbbbbbbaa0000000000020000000
000000222000000000000abbbbbbbaa0000000000020000000
000000000000000000000abbbbbbbaa0000000000020000000
000000000000000000000aaaaaaaaaa0000000000020000000
00000000000000000000000000000000000000000020000000
22222222222222222222220000000022222222222220000000
22222222222222222222220000000022222222222220000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
```
Front (looking from the front; the sky at the top):
```
...................RRRRRRRRRRRRR..................
.................RRRRRRRRRRRRRRRRR................
...............RRRRRRRRRRRRRRRRRRRRR..............
.............RRRRRRRRRRRRRRRRRRRRRRRRR............
............RRRRRRRRRRRRRRRRRRRRRRRRRRRR..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWGGGWWGGWWWGGWWWGGWWGGGWWW..........
.....JJJ....WWWGGGWWGGWWWGGWWWGGWWGGGWWW..........
...JJJJJJJ..WWWGGGWWGGWWWGGWWWGGWWGGGWWW..........
..JJJJJJJJJWWWWGGGWWGGWWWGGWWWGGWWGGGWWW..........
..AAAAAAAAAAWWWWWWWWWWWJJJJJWWWWWWWWWWWW..........
..AAAAAAAAAAWWWWWWWWWWJJJJJJJJWWWWWWWWWW..........
..AAAAAAAAAAWWWWWWWWWWXWWWWWWXWWWWWWWWWW..........
..AAAAAAAAAAWWWWWWWWWWXNooooOXWWWWWWWWWW..........
..AAAAAAAAAAWWWWWWWWWWXNooooOXWWWWWWWWWW..........
..AAAAAAAAAAWWWWWWWWWWXNooooOXWWWWWWWWWW..........
..WWWWWWWWWWWWWWNGNWWWXNooooOXWWWGGWWWWW..........
..WWWWWWWWWWWWWWGGGWWWXNooooOXWWWGGGWWWW..........
..WWWWWWWWWWWWWWGGGWWWXNooooOXWWWGGGWWWW..........
..WWWWWWWWWWWWWWGGGWWWXNooooOXWWWGGGWWWW..........
XXXWXXWXWXXWXWXXGXGXXWXNooooOXXWXGXXWXWXX.X.......
XXXAXXXXMXXXXWXXWXWXXWXNooooOXXWXWXXWXWXX.X.......
XEXAXXEXEXXEXWXXWXWXXWXroooorXXWXWXXWXWXXEX.......
```
Right side (looking from the right):
```
.....................RRRRRRRRRR...................
...................RRRRRRRRRRRRRR.................
.................RRRRRRRRRRRRRRRRRR...............
...............RRRRRRRRRRRRRRRRRRRRRR.............
.............RRRRRRRRRRRRRRRRRRRRRRRRR............
.............WWWWWWWWWWWWWWWWWWWWWWWWW............
.............WWWWWWWWWWWWWWWWWWWWWWWWW............
.............WWWWWWWWWWWWWWWWWWWWWWWWW............
.............WWWWWWWWWWWWWWWWWWWWWWWWW............
.............WWGGGWWGGWWWGGWWWGGWWGGGW............
.............WWGGGWWGGWWWGGWWWGGWWGGGW............
.............WWGGGWWGGWWWGGWWWGGWWGGGW............
.............WWGGGWWGGWWWGGWWWGGWWGGGW............
.............WWWWWWWWWWWWWWWWWWWWWWWWW..JJ........
.............WWWWWWWWWWWWWWWWWWWWWWWWWWJJJJ.......
.............WWWWWWWWWWWWWWWWWWWWWWWWW....X.......
.............WWWWWWWWWWWWWWWWWWWWWWWWW....X.......
.............WWWWWWWWWWWWWWWWWWWWWWWWW....X.......
.............WWWWWWWWWWWWWWWWWWWWWWWWW....X.......
.............WWNGWWWGGWWWGGWWWGNWWNGWW....X.......
.............WWGGGWWGGWWWGGWWWGGWWGGGW....X.......
.............WWGGGWWGGWWWGGWWWGGWWGGGW....X.......
.............WWGGXWWGGWWGGGWWGGGWWGGNW....X.......
....XX.X.XX.XWXXGXWXXGXWXXGXWXXNXWXXXXWXX.X.XX....
....XX.X.XX.XWXXWXWXXWXWXXWXWXXWXWXXWXWXXXX.XX....
...EXXEXEXXEXEXXWXWXXWXWXXWXWXXWXWXXWXEXXEXEXXE...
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
..................................................
............WWW..WWW..WWW..WWW..WW..WWWW..........
............WWW..WWW..WWW..WWW..WW..WWWW..........
............W..........................W..........
............W.....................................
............W..........................W..........
............W.........................WW..........
............W.........................WW..........
............W.....................................
...........WW.....................................
..WWWWWWWWWWW.........................WW..........
...........WW.........................WW..........
............W..........................W..........
..W.........WWWWWWWWWWWoooooNWWWWWWWWW............
..W.........WWWWWWWWWWWoooooNWWWWWWWWW............
..W.........W.....kkkk................WW..........
............W.....kkkk................WW..........
............W.....kkkk.................W..........
..W.........W.....................................
..W.........W..........................G..........
..W.........W.........................WW..........
............W.........................WW..........
............W..........................W..........
..WWWWWWWWWWW.....................................
..WWWWWWWWWWWW........................WW..........
............WWWW...WWWWooooooWWWW..WWWWW..........
..................................................
..................................................
..................................................
..................................................
......................X......X....................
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
............WWW..WWW..WWW..WWW..WW..WWWW..........
............WWW..WWW..WWW..WWW..WW..WWWW..........
.......................................W..........
..................................................
............W..........................W..........
............W.........................WW..........
............W.........................WW..........
............W.....................................
............W.....................................
............W.........................WW..........
....JJJJJ.............................WW..........
...JJJJJJJ.............................W..........
...JJJJJJJ..W.....................................
...JJJJJJJ..W.....................................
...JJJJJJJ..W.........................WW..........
...JJJJJJJ............................WW..........
...JJJJJJJ.............................W..........
...JJJJJJJ..W.....................................
...JJJJJJJ..W..........................G..........
...JJJJJJJ..W.........................WW..........
...JJJJJJJ............................WW..........
...JJJJJJJ.............................W..........
............W.....................................
............WW........................WW..........
............WWW..WWW..WWW..WWW..WW..WWWW..........
..................................................
..................................................
..................................................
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
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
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
EEEccccEccccEccccEccccEccccEccccEccccEccccEccccEcc   00222222222222222222222222222222222222222222222222
EEXccccXccccXccccXccccXccccXccccXccccXccccXccccXcc   00222222222222222222222222222222222222222222222222
EEXccccccccccccccccccccccccccccccccccccccccccccccc   00200000000000000000000000000000000000000000000000
EEcccccccccccccccccccccccccccccccccccccccccccccccc   00200000000000000000000000000000000000000000000000
EEXccccccccccccccccccccccccccccccccccccccccccccccc   00200000000000000000000000000000000000000000000000
EEcccccccccccccccccccccccccccccccccccccMcccccccccc   00200000000000000000000000000000000000220000000000
EEXcccccccccccccccccccccccccccccccccccMMcccccccccc   00200000000000000000000000000000000000220000000000
EEXccccccccccccccccccccccccccccccccccccccccccccccc   00200000000000000000000000000000000000000000000000
EEcccccccccccccccccccccccccccccccccccccccccccccccc   00200000000000000000000000000000000000000000000000
EEXccccccccccccccccccccccccccccccccccccccccccccccc   00200000000000000000000000000000000000000000000000
EEcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj000000000
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj000000000
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj000000000
EEcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj000000000
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjkkllllllllllllllllllllllkkjj000000000
EEcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjkkllllllllllllllllllllllkkjj000000000
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjj000000000
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjj000000000
EEcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJcc   00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcccccccc0
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcccccccc0
EEcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
EEcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
EEcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjjcdddddcc0
EEcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjjcdddddcc0
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjjcdddddcc0
EEcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkklllllllllllllllllpllllkkjjcdddddcc0
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllllllllllllllllllllllkkjjcdddddcc0
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjjcccccccc0
EEcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjjcccccccc0
EEXccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj000000000
EEccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj000000000
EEXccccccccccccccccccJJJJJJJJJcccccccccccccccccccc   002000000000000000000abbbbbbbaa0000000000000000000
EEXccccccccccccccccccJJJJJJJJJcccccccccccccccccccc   002000000000000000000abbbbbbbaa0000000000000000000
EEcccccccccccccccccccJJJJJJJJJcccccccccccccccccccc   002000000000000000000abbbbbbbaa0000000000000000000
EEXccccccccccccccccccJJJJJJJJJcccccccccccccccccccc   002000000000000000000abbbbbbbaa0000000000000000000
EEccccccccccccccccccccJJJJJJJJcccccccccccccccccccc   002000000000000000000aaaaaaaaaa0000000000000000000
EEXcccccccccccccccccccrrrrrrrrcccccccccccccccccccc   00200000000000000000000000000000000000000000000000
EEXccccXccccXccccXccccrrrrrrrrccXccccXccccXccccXcc   00222222222222222222220000000022222222222222222222
EEXccccXccccXccccXccccrrrrrrrrccXccccXccccXccccXcc   00222222222222222222220000000022222222222222222222
EEEEEEEEEEEEEEEEEEEEEErrrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEErrrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEErrrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
### Seed 3: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
ccEccccEccccEccccEccccEccccEccccEccccEccccEgggglEE   22222222222222222222222222222222222222222220000000
ccXccccXccccXccccXccccXccccXccccXccccXccccXgggglEE   22222222222222222222222222222222222222222220000000
ccccccccccccccccccccccccccccccccccccccccccXgggglEE   22000000000000000000000000000000000000000020000000
cccccccccccccccccccccccccccccccccccccccccccgggglEE   22000000000000000000000000000000000000000020000000
XcccccccccccccccccccccccccccccccccccccccccXgggglEE   22000000000000000000000000000000000000000020000000
ccccccccccccccccccccccccccccccccccccccccccclllllEE   22000000000000000000000000000000000000000020000000
ccccccccccccccccccccccccccccccccccccccccccXlllllEE   22000000000000000000000000000000000000000020000000
ccccccccccccccccccccccccccccccccccccccccccXllllgEE   22000000000000000000000000000000000000000020000000
cccccccccccccccccccccccccccccccccccccccccccllllgEE   22000000000000000000000000000000000000000020000000
XcccccccccccccccccccccccccccccccccccccccccXllllgEE   22000000000000000000000000000000000000000020000000
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggggEE   22000000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj020000000
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggggEE   22000000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj020000000
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggggEE   22000000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj020000000
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggggEE   22000220000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj020000000
XccccqqccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggggEE   22000220000jjkkllllllllllllllllllllllkkjj020000000
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggggEE   22000220000jjkklllllllllllllllpllllllkkjj020000000
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggggEE   22000000000jjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXlllllEE   22000000000jjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccclllllEE   22000000000jjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
XccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXlllllEE   22000000000jjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccclllllEE   22000000000jjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
cccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXlllllEE   220ccccccccjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
cccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXlllllEE   220ccccccccjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
cccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccclllllEE   220ccdddddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
XccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXlllllEE   220ccdddddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
cccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccclllllEE   220ccdddddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
cccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXlllllEE   220ccdddddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
cccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXlllllEE   220ccdddddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
cccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccclllllEE   220ccdddddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
XccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXlllllEE   220ccdddddcjjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
cccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggllEE   220ccdddddcjjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
cccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE   220ccdddddcjjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
cccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE   220ccdddddcjjkkllllllllllllllllllllllkkjj020000000
cccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggglEE   220ccdddddcjjkkllllllllllllllllllllllkkjj020000000
XccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE   220ccdddddcjjkkkkkkkkkkkkkkkkkkkkkkkkkkjj020000000
cccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccgggglEE   220ccdddddcjjkkkkkkkkkkkkkkkkkkkkkkkkkkjj020000000
cccJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRccXgggglEE   220ccccccccjjjjjjjjjjjjjjjjjjjjjjjjjjjjjj020000000
cccccccccccccccccccccJJJJJJJJJccccccccccccXgggglEE   220ccccccccjjjjjjjjjjjjjjjjjjjjjjjjjjjjj0020000000
cccccccccccccccccccccJJJJJJJJJcccccccccccccgggglEE   220000000000000000000abbbbbbbaa0000000000020000000
XccccccccccccccccccccJJJJJJJJJccccccccccccXgggglEE   220000000000000000000abbbbbbbaa0000000000020000000
cccccccccccccccccccccJJJJJJJJJccccccccccccclllllEE   220000000000000000000abbbbbbbaa0000000000020000000
cccccccccccccccccccccJJJJJJJJJccccccccccccXlllllEE   220000000000000000000aaaaaaaaaa0000000000020000000
ccccccccccccccccccccccrrrrrrrrccccccccccccXlllllEE   220000000000000000000aaaaaaaaa00000000000020000000
ccccccccccccccccccccccrrrrrrrrccccccccccccclllllEE   22000000000000000000000000000000000000000020000000
XcXcXXcXcXXcXcXXcXcXXXrrrrrrrrXcXcXXcXcXXcXlllllEE   22222222222222222222220000000022222222222220000000
EEEEEEEEEEEEEEEEEEEEEErrrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEErrrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
How much the plans of the seeds differ: 0.31 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 150×150×120, 181 nodi, 926 passi, finito in 961 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Origine (marcatore), E=Terreno (marcatore), h=Casa (marcatore), w=Muro (marcatore), s=Zona scala (marcatore), j=Tramezzo (marcatore), i=Porta interna (marcatore), d=Ingresso (marcatore), p=Portico, P=Pilastro (marcatore), r=Strada, a=Stalla, v=Muro stalla (marcatore), c=Aia, Q=Pozzo (marcatore), l=Campo arato, g=Prato, x=Recinto (marcatore), m=Marcatore (marcatore), W=Muro intonacato, A=Muro in pietra, f=Pavimento casa, F=Solaio, R=Tetto in tegole, J=Tetto in legno, y=Marcatore tetto (marcatore), K=Camino, M=Pietra del pozzo, X=Legno, T=Fascia scala (marcatore), k=Scala, #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), O=Porta, o=Assi della porta, N=Infisso, U=Fascia finestre (marcatore), G=Vetro, #93=? (marcatore), #94=? (marcatore), #95=? (marcatore), #96=? (marcatore), #97=? (marcatore).
Alla fine: W 95521, R 47841, A 12350, c 7886, X 6984, J 6118, F 4715, f 4500, o 4260, E 3400, k 2720, G 2499, N 2391, l 1050, g 900, a 875, r 500, p 357, O 240, M 112, K 13, q 9.
  #3 map scala 1/5 1/5 1: ×1, 900 celle x0-29 y0-29 z0-119, passi 1
#4-51 all×32, prl×2, one×3, convchain×1: 896 celle x0-28 y2-29 z0, passi 2-97
   #53 map scala 5 5 1: ×1, 22500 celle x0-149 y0-149 z0-119, passi 98
#54-55 all×2: 57000 celle x35-119 y40-114 z0-20, passi 99-118
   #56 all . w → w W passi=18: ×18, 51300 celle x35-119 y40-114 z20-38, passi 119-136, w→W 25650, .→w 25650
   #57 all . w → w U passi=14: ×14, 39900 celle x35-119 y40-114 z38-52, passi 137-150, w→U 19950, .→w 19950
   #58 all . w → w W passi=12: ×12, 34200 celle x35-119 y40-114 z52-64, passi 151-162, w→W 17100, .→w 17100
#59-68 prl×2, all×8: 35850 celle x35-119 y40-114 z0-64, passi 163-293
#69-72 all×3, prl×1: 33025 celle x40-114 y45-109 z0-64, passi 294-327
   #73 all . h → h . passi=31: ×31, 266600 celle x40-114 y45-109 z1-32, passi 328-358, h→. 133300, .→h 133300
#74-75 all×2: 21000 celle x40-114 y45-109 z2-33, passi 359-389
   #76 all . h → h . (+1) passi=31: ×31, 279000 celle x40-114 y45-109 z33-64, passi 390-420, h→. 133300, .→h 133300, s→. 6200, .→s 6200
     r1 . h → h . ×133300; r2 . s → s . ×6200
#77-81 prl×2, all×3: 29625 celle x40-114 y45-129 z0-64, passi 421-489
#82-87 prl×2, all×4: 39707 celle x5-89 y65-129 z0-40, passi 490-532
   #88 all . y → y . passi=39: ×39, 68250 celle x10-34 y70-104 z1-40, passi 533-571, y→. 34125, .→y 34125
#89-112 prl×2, all×3: 42359 celle x1-128 y11-138 z1-51, passi 572-589
#113-136 prl×11, all×11: 67528 celle x4-120 y39-115 z6-51, passi 590-704
#137-181 pieces×1, one×1, all×1: 54024 celle x4-120 y39-130 z0-83, passi 705-718
Senza effetto (non hanno mai cambiato una cella):
#6 prl h/E → */h passi=1
#35 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#36 all cEEEEEEE → *ccc**** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#37 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#38 all cEEEEEEEE → *cccc**** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#39 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#41 one ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccc… → *********/**uuuuu**/**ubbbu**/**ubbbu**/**ubbbu… passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#48 all gEEE → *gg* passi=3: le celle cercate c'erano, ma mai disposte come nel pattern
#49 all gE/*g → *g/**: le celle cercate c'erano, ma mai disposte come nel pattern
#50 one ggggg/ggggg/ggggg/ggggg/ggggg → *****/*****/**t**/*****/***** passi=12: le celle cercate c'erano, ma mai disposte come nel pattern
#90 all . u → u A passi=36: in quel momento nella griglia non c'erano celle "u"
#91 prl u → J: in quel momento nella griglia non c'erano celle "u"
… e altri 18
Fix it and answer with the whole program.

## Risposta

<!--
  Fattoria (farmhouse complex):
  - Casa colonica (main dwelling): h (interior floor), w (outer wall), j (inner dividing wall), i (inner door), s (stair zone), d (front door / barn connecting door).
    Centered on H, ~15x13 cells inside (75x65 voxels), two storeys, divided by j into front hall and back room with inner door i.
  - Portico e strada: p (porch floor), P (porch posts), r (road from door to front edge).
  - Stalla / fienile (barn wing): a (barn floor), v (barn wall), attached to a random side (left or right) of the house, connected by a door d.
  - Aia e annessi (farmyard & annexes): c (yard), Q (well, where 5x5 of yard fits), b/u/e (granary shed floor/wall/door, where 9x9 fits).
  - Campi, recinto e alberi (fields, fence, trees): x (fence around yard), g (pasture), l (plowed field furrows), t (trees).
  - Seeds vary: house depth/width, which side and where the barn wing attaches, barn size, well/granary/tree positions, field pattern.
  - Sizes: Huge (30x30 plan) holds the farmhouse, porch, barn wing, compact yard, well and fence; Gargantuan (100x100 plan) expands the yard, adds granary annex, plowed fields, pasture and trees.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwsjidpPravcQbuelgxtm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Main farmhouse body around H: 6 behind, 6 in front (+1 by chance), 7 to each side -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="7"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Inner dividing wall j across H (east-west), separating front hall and back room -->
    <all in="[Hj]h" out="*j" symmetry="(x)"/>

    <!-- Front door d (3 cells wide) straight from H to the front wall; inner door i (3 cells wide) at H -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <prl><rule in="m" out="h"/><rule in="H" out="i"/></prl>
    <all in="ij" out="*i" symmetry="(x)" steps="1"/>

    <!-- Stair zone s in the front hall, against inner wall j, 2 cells from left wall (landing), 4 long (x), 2 wide (y) -->
    <one in="wjjjjjj/whhhhhh/whhhhhh" out="*******/***ssss/***ssss" symmetry="()" steps="1"/>

    <!-- Front porch p (3 cells deep, 5 wide) with corner posts P -->
    <all in="d/E" out="*/p" symmetry="()" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE" out="*p" symmetry="(x)" steps="1"/>
    <all in="w/pE" out="*/p*" symmetry="(x)" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE/EE" out="P*/**" symmetry="(x)" steps="1"/>

    <!-- Barn wing a/v attached to a random side (left or right) of the farmhouse, with connecting door d -->
    <one in="Ew/Ew/Ew/Ew/Ew/Ew/Ew" out="**/**/**/a*/**/**/**" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="3"/>
    <prl in="aE" out="*a" p="0.5" steps="1" symmetry="(x)"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>
    <one in="hwa/hwa/hwa" out="*d*/*d*/*d*" symmetry="(x)" steps="1"/>

    <!-- Farmyard c around the porch, farmhouse and barn; expands further where open ground allows -->
    <all in="[pP]/E" out="*/c" symmetry="()" steps="2"/>
    <all in="[wvpP]E" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEE" out="*ccc****" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEEE" out="*cccc****" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Well Q in the farmyard where 5x5 of yard fits -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Granary / shed annex b/u with front door e in the expanded yard where 9x9 of yard fits -->
    <one in="ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc"
         out="*********/**uuuuu**/**ubbbu**/**ubbbu**/**ubbbu**/**ubbbu**/**ubbbu**/**ueeeu**/*********" symmetry="()" steps="1"/>

    <!-- Fence x around the farmyard where ground continues past it -->
    <all in="cE" out="*x" steps="1"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Road r straight from the porch to the front edge, 3 cells wide -->
    <all in="p/c" out="*/r" symmetry="()" steps="1"/>
    <all in="r/[cxE]" out="*/r" symmetry="()"/>
    <all in="r[cxE]" out="*r" symmetry="(x)" steps="1"/>

    <!-- Pasture g beyond the fence where there is plenty of ground -->
    <all in="xEEEE" out="*ggg*" steps="1"/>
    <all in="gEEE" out="*gg*" steps="3"/>
    <all in="gE/*g" out="*g/**"/>

    <!-- Trees t in open pasture (5x5 of g) before plowing -->
    <one in="ggggg/ggggg/ggggg/ggggg/ggggg" out="*****/*****/**t**/*****/*****" steps="12"/>

    <!-- Plowed fields l via convchain on remaining pasture g -->
    <convchain on="g" black="l" white="g" n="3" steps="12">
      <sample>llllggg/llllggg/llllggg/gggllll/gggllll/gggllll/ggggggg</sample>
    </convchain>

    <!-- Full scale: 5x5 voxels per plan cell -->
    <map scale="5 5 1" values="BEhwsjidpPravcQbuelgxtWAfFRJyKMqXLYTk#90#91#92OoNUG#20#21">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="j" out="jjjjj/jjjjj/jjjjj/jjjjj/jjjjj"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="p" out="ppppp/ppppp/ppppp/ppppp/ppppp"/>
      <rule in="P" out="ppppp/pPPPp/pPPPp/pPPPp/ppppp"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="Q" out="MMMMM/MqqqM/MqqqM/MqqqM/MMMMM"/>
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="u" out="uuuuu/uuuuu/uuuuu/uuuuu/uuuuu"/>
      <rule in="e" out="eeeee/eeeee/eeeee/eeeee/eeeee"/>
      <rule in="l" out="lllll/lllll/lllll/lllll/lllll"/>
      <rule in="g" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="x" out="ccccc/cXXXc/cXXXc/cXXXc/ccccc"/>
      <rule in="t" out="ggggg/gLLLg/gLLLg/gLLLg/ggggg"/>

      <union symbol="+" values="WA"/>
      <union symbol="=" values="fFab"/>

      <!-- B. Heights: columns rise by steps -->
      <!-- House outer wall w: two storeys (64 tall) with window bands U -->
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="18"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <prl in="w" out="R"/>

      <!-- Front door and barn connecting door d: O seed at z=0, W above, second storey window band U, roof R -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d W" steps="37"/>
      <all in="B d" out="d U" steps="14"/>
      <all in="B d" out="d W" steps="12"/>
      <prl in="d" out="R"/>

      <!-- Inner wall j and inner door i: ground storey wall (z=0..31), slab F at z=32, open loft above, roof R at z=64 -->
      <all in="B j" out="j W" steps="32"/>
      <all in="B i" out="i O" steps="1"/>
      <all in="B i" out="i W" steps="31"/>
      <all steps="1"><rule in="B j" out="j F"/><rule in="B i" out="i F"/></all>
      <all steps="31"><rule in="B j" out="j B"/><rule in="B i" out="i B"/></all>
      <prl><rule in="j" out="R"/><rule in="i" out="R"/></prl>

      <!-- House floor h and stair zone s: z=0 floor f, z=1 stair strip T, z=32 slab F, z=64 roof R -->
      <all steps="1"><rule in="B h" out="h f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B h" out="h B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B h" out="h B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="h" out="R"/><rule in="s" out="R"/></prl>

      <!-- Porch posts P (rise 33) and porch roof marker y from p (rises to z=34 -> J) -->
      <all in="B P" out="P X" steps="33"/>
      <prl in="P" out="J"/>
      <all in="B p" out="y *" steps="1"/>
      <all in="B y" out="y B" steps="33"/>
      <prl in="y" out="J"/>

      <!-- Barn wing v (stone wall, 40 tall) and a (floor, roof J at 40) -->
      <all in="B v" out="v A" steps="40"/>
      <prl in="v" out="J"/>
      <all in="B a" out="y *" steps="1"/>
      <all in="B y" out="y B" steps="39"/>
      <prl in="y" out="J"/>

      <!-- Granary u (stone wall, 36 tall), door e (O seed at z=0, A above) and b (floor, roof J at 36) -->
      <all in="B u" out="u A" steps="36"/>
      <prl in="u" out="J"/>
      <all in="B e" out="e O" steps="1"/>
      <all in="B e" out="e A" steps="35"/>
      <prl in="e" out="J"/>
      <all in="B b" out="y *" steps="1"/>
      <all in="B y" out="y B" steps="35"/>
      <prl in="y" out="J"/>

      <!-- Well Q (rim M rises 6, water q stays at 0) -->
      <all in="B M" out="M *" steps="6"/>

      <!-- Fence X (rises 9) -->
      <all in="B X" out="X *" steps="9"/>

      <!-- Trees L (trunk rises 14, then foliage Y crown) -->
      <all in="B L" out="L *" steps="14"/>
      <all in="B L" out="Y *" steps="1"/>
      <all in="YB" out="*Y" steps="3"/>
      <all in="B Y" out="Y *" steps="5"/>

      <!-- C. Full scale: windows outside pieces -->
      <import file="part-window"/>
      <prl in="U" out="W"/>

      <!-- Doors, stairs, roofs inside pieces -->
      <pieces piece="125" margin="24">
        <import file="part-door"/>
        <import file="part-stair"/>

        <!-- Eaves and hip roofs for house (R) and barn/granary/porch (J) -->
        <all in="RB" out="*R" steps="1"/>
        <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**"
             out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="14" symmetry="()"/>

        <all in="JB" out="*J" steps="1"/>
        <all in="*****/*****/**B**/*****/***** **J**/**J**/JJJJJ/**J**/**J**"
             out="*****/*****/**J**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
      </pieces>

      <!-- Chimney on the main roof -->
      <one in="B B R" out="* K *" steps="1" symmetry="()"/>
      <all in="B K" out="K *" steps="12"/>
    </map>
  </map>

  <color symbol="E" value="6E8B4E" name="Terreno" hidden="True"/>
  <color symbol="H" value="FF00FF" name="Origine" hidden="True"/>
  <color symbol="f" value="C49A6C" name="Pavimento casa" area="house"/>
  <color symbol="F" value="B38B59" name="Solaio"/>
  <color symbol="W" value="E6D7B9" name="Muro intonacato"/>
  <color symbol="A" value="9E9589" name="Muro in pietra"/>
  <color symbol="R" value="B84A39" name="Tetto in tegole"/>
  <color symbol="J" value="6E5849" name="Tetto in legno"/>
  <color symbol="K" value="7A4B3A" name="Camino"/>
  <color symbol="O" value="6E4726" name="Porta"/>
  <color symbol="o" value="4F3118" name="Assi della porta"/>
  <color symbol="N" value="593A1E" name="Infisso"/>
  <color symbol="G" value="8CC2D9" name="Vetro"/>
  <color symbol="k" value="8C6239" name="Scala"/>
  <color symbol="p" value="B8A68E" name="Portico"/>
  <color symbol="r" value="A89F91" name="Strada"/>
  <color symbol="a" value="9E7B4F" name="Stalla" area="barn"/>
  <color symbol="b" value="A67C52" name="Granaio" area="granary"/>
  <color symbol="c" value="C7B78B" name="Aia" area="yard"/>
  <color symbol="M" value="8A857E" name="Pietra del pozzo"/>
  <color symbol="q" value="4A89A8" name="Acqua"/>
  <color symbol="X" value="6B4E31" name="Legno"/>
  <color symbol="l" value="7A5C3E" name="Campo arato" area="field"/>
  <color symbol="g" value="6B8E4E" name="Prato" area="pasture"/>
  <color symbol="L" value="5C4028" name="Tronco"/>
  <color symbol="Y" value="3B6E38" name="Chioma"/>
  <color symbol="h" value="C49A6C" name="Casa" hidden="True"/>
  <color symbol="w" value="E6D7B9" name="Muro" hidden="True"/>
  <color symbol="j" value="E6D7B9" name="Tramezzo" hidden="True"/>
  <color symbol="i" value="6E4726" name="Porta interna" hidden="True"/>
  <color symbol="s" value="8C6239" name="Zona scala" hidden="True"/>
  <color symbol="d" value="6E4726" name="Ingresso" hidden="True"/>
  <color symbol="e" value="6E4726" name="Porta granaio" hidden="True"/>
  <color symbol="P" value="6B4E31" name="Pilastro" hidden="True"/>
  <color symbol="v" value="9E9589" name="Muro stalla" hidden="True"/>
  <color symbol="u" value="9E9589" name="Muro granaio" hidden="True"/>
  <color symbol="Q" value="8A857E" name="Pozzo" hidden="True"/>
  <color symbol="x" value="6B4E31" name="Recinto" hidden="True"/>
  <color symbol="t" value="3B6E38" name="Albero" hidden="True"/>
  <color symbol="m" value="FF8800" name="Marcatore" hidden="True"/>
  <color symbol="y" value="FF8800" name="Marcatore tetto" hidden="True"/>
  <color symbol="T" value="8C6239" name="Fascia scala" hidden="True"/>
  <color symbol="U" value="E6D7B9" name="Fascia finestre" hidden="True"/>
  <color symbol="#20" value="6E4726" name="Porta aperta" hidden="True"/>
  <color symbol="#21" value="4F3118" name="Assi aperte" hidden="True"/>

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
