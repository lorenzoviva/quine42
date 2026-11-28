# model.sculpt · gemini-4-neon · 44 s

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
  Concetto: Forte medievale (fortificazione con maschio a due piani con scala e finestre, cortile a unione di rettangoli, mura di cinta merlate con feritoie, torri angolari, corpo di guardia con portale apribile, pozzo, caserma con tetto spiovente, fossato e alberi).
  Lettere della pianta (griglia 1/5):
    k: pavimento del maschio
    K: mura del maschio
    s: zona scala nel maschio
    d: porta del maschio verso il cortile
    c: cortile interno
    n: lastricato del cortile
    W: mura di cinta
    t: torri angolari
    G: corpo di guardia
    r: strada esterna
    a, v: caserma nel cortile
    Q: pozzo nel cortile
    m: fossato esterno
    y: alberi fuori dal forte
    u, p: marcatori temporanei
  Variazione tra i semi: dimensioni del maschio, bracci del cortile, posizione di pozzo, caserma e alberi.
  Adattamento alla taglia:
    - Huge (30x30): maschio, cortile con bracci, mura merlate, torri angolari, corpo di guardia, pozzo e alberi.
    - Gargantuan (100x100): cortile esteso con più bracci, caserma, fossato e boschetto.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEkKsdcnWtGravQmyup">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- 1. Maschio attorno al centro H: almeno 8x9 celle interne (40x45 voxel, stanza >= 30 davanti alla scala) -->
    <all in="E/[Hk]" out="k/*" symmetry="()" steps="4"/>
    <prl in="E/k" out="k/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hk]/E" out="*/k" symmetry="()" steps="3"/>
    <prl in="k/E" out="*/k" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hk]E" out="*k" symmetry="(x)" steps="4"/>
    <prl in="kE" out="*k" p="0.5" steps="1" symmetry="(x)"/>
    <all in="kE" out="*K" steps="1"/>
    <all in="KE/*K" out="*K/**"/>

    <!-- Zona scala nel maschio: 2 celle pianerottolo, 4 scala, 2 uscita -->
    <one in="KKKKKKKKK/Kkkkkkkkk/Kkkkkkkkk" out="*********/***ssss**/***ssss**" symmetry="()" steps="1"/>

    <!-- 2. Cortile attorno al maschio -->
    <all in="KE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Espansione del cortile dove c'è spazio -->
    <all in="c/E/E/E/E/E/E" out="*/c/c/c/*/*/*" symmetry="()" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*ccc***" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Bracci rettangolari del cortile (variazione tra semi e unione di rettangoli) -->
    <one in="cEEEEEE" out="*uuu***" steps="2"/>
    <all in="uE" out="*u" steps="2"/>
    <all in="uE/*u" out="*u/**"/>
    <prl in="u" out="c"/>

    <one in="cEEEEEEEEEEEE" out="*uuuuuuuu****" steps="3"/>
    <all in="uE" out="*u" steps="3"/>
    <all in="uE/*u" out="*u/**"/>
    <prl in="u" out="c"/>

    <!-- 3. Mura di cinta attorno al cortile -->
    <all in="cE" out="*W" steps="1"/>
    <all in="WE/*W" out="*W/**"/>
    <all in="WEEE" out="*W**" steps="1"/>
    <all in="WE/*W" out="*W/**"/>

    <!-- 4. Torri angolari 3x3 sugli spigoli esterni delle mura -->
    <all in="EE/EW" out="**/*t"/>
    <all steps="1">
      <rule in="t[EW]" out="*t"/>
      <rule in="t*/*[EW]" out="**/*t"/>
    </all>

    <!-- 5. Asse d'ingresso dal centro H dritto verso il fronte fino al bordo -->
    <all in="H/k" out="*/p" symmetry="()" steps="1"/>
    <all in="p/k" out="*/p" symmetry="()"/>
    <all in="p/K" out="*/d" symmetry="()" steps="1"/>
    <all in="[dn]/c" out="*/n" symmetry="()"/>
    <all in="[nG]/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="dK" out="*d" symmetry="(x)" steps="1"/>
    <all in="nc" out="*n" symmetry="(x)" steps="1"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl>
      <rule in="p" out="k"/>
      <rule in="H" out="k"/>
    </prl>

    <!-- 6. Caserma nel cortile dove c'è spazio (Gargantuan) -->
    <one in="cccccccc/cccccccc/cccccccc/cccccccc/cccccccc/cccccccc" out="********/vvvvvvvv/vaaaaaav/vaaaaaav/vaaaaaav/vvvvvvvv" steps="1"/>

    <!-- 7. Pozzo nel cortile dove c'è un'area libera 5x5 -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- 8. Fossato oltre le mura dove c'è spazio (Gargantuan) -->
    <all in="WEEEEEE" out="*mm****" steps="1"/>
    <all in="[Wt]E/*m" out="*m/**"/>
    <all in="mE/*m" out="*m/**"/>

    <!-- 9. Alberi sparsi nel terreno esterno -->
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**y**/*****/*****" steps="8"/>

    <!-- LIVELLO B e C: scala piena -->
    <map scale="5 5 1" values="BEhsKdcnwtgravqmyfFWZAVRpLCGTkOoNMUS#20#21#90#91#92#94">
      <union symbol="+" values="WKZAV"/>
      <union symbol="=" values="fF"/>
      <union symbol="%" values="WKZA"/>

      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="k" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="K" out="KKKKK/KKKKK/KKKKK/KKKKK/KKKKK"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="W" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="G" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="Q" out="qqqqq/qmmmq/qmmmq/qmmmq/qqqqq"/>
      <rule in="m" out="mmmmm/mmmmm/mmmmm/mmmmm/mmmmm"/>
      <rule in="y" out="EEEEE/EEEEE/EEyEE/EEEEE/EEEEE"/>

      <!-- B. Altezze: crescita per colonne -->

      <!-- Maschio: mura con fasce finestre U su due piani (totale 64) -->
      <all in="B K" out="K K" steps="10"/>
      <all in="B K" out="K U" steps="12"/>
      <all in="B K" out="K K" steps="20"/>
      <all in="B K" out="K U" steps="12"/>
      <all in="B K" out="K K" steps="10"/>

      <!-- Porta del maschio: pavimento z=0, seme O a z=1, muro K sopra fino a 64 -->
      <all in="B d" out="d f" steps="1"/>
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d K" steps="62"/>
      <prl in="d" out="K"/>

      <!-- Pavimenti, scala e solai del maschio (2 piani coperti, terrazzo a 64) -->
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

      <!-- Mura di cinta (altezza 24) -->
      <all in="B w" out="w W" steps="24"/>
      <prl in="w" out="W"/>

      <!-- Torri angolari (altezza 42) -->
      <all in="B t" out="t Z" steps="42"/>
      <prl in="t" out="Z"/>

      <!-- Corpo di guardia (altezza 38, con seme porta O a z=1) -->
      <all in="B g" out="g n" steps="1"/>
      <all in="B g" out="g O" steps="1"/>
      <all in="B g" out="g A" steps="36"/>
      <prl in="g" out="A"/>

      <!-- Caserma (1 piano, altezza 32 con tetto spiovente R) -->
      <all in="B v" out="v V" steps="32"/>
      <prl in="v" out="R"/>
      <all in="B a" out="a f" steps="1"/>
      <all in="B a" out="a B" steps="31"/>
      <prl in="a" out="R"/>

      <!-- Pozzo (bordo in pietra alto 4) -->
      <all in="B q" out="q C" steps="4"/>
      <prl in="q" out="C"/>

      <!-- Alberi: tronco alto 14 e chioma tondeggiante -->
      <all in="B y" out="y p" steps="14"/>
      <prl in="y" out="L"/>
      <all in="LB" out="*L" steps="5"/>
      <all in="B L" out="L *" steps="4"/>

      <!-- C. Scala piena: porte, scale, finestre, merli, feritoie e tetti -->
      <pieces piece="125" margin="24">
        <import file="part-door"/>
        <import file="part-stair"/>
      </pieces>

      <import file="part-window"/>
      <prl in="U" out="K"/>

      <import file="part-battlements"/>
      <import file="part-slits"/>

      <!-- Tetto a padiglione sulla caserma -->
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
    </map>
  </map>

  <color symbol="E" value="8A9A5B" hidden="True" name="Terreno"/>
  <color symbol="c" value="A9A286" area="courtyard" name="Cortile"/>
  <color symbol="n" value="B8B09C" area="courtyard" name="Lastricato"/>
  <color symbol="r" value="9C8E74" name="Strada"/>
  <color symbol="m" value="3B6E8C" name="Fossato"/>
  <color symbol="f" value="C2A878" area="keep" name="Tavolato"/>
  <color symbol="F" value="A89878" area="keep" name="Solaio"/>
  <color symbol="K" value="8C867C" name="Pietra del maschio"/>
  <color symbol="W" value="7A7670" name="Pietra delle mura"/>
  <color symbol="Z" value="686460" name="Pietra delle torri"/>
  <color symbol="A" value="73685E" name="Pietra del corpo di guardia"/>
  <color symbol="V" value="D4C8B4" name="Intonaco della caserma"/>
  <color symbol="M" value="6E6A64" name="Merli"/>
  <color symbol="U" value="3A3836" name="Feritoia"/>
  <color symbol="O" value="6B4226" name="Porta"/>
  <color symbol="o" value="4E2F1A" name="Assi della porta"/>
  <color symbol="N" value="5A5248" name="Cornice in pietra"/>
  <color symbol="G" value="7CA5B8" name="Vetro"/>
  <color symbol="k" value="8B6F4E" name="Gradini"/>
  <color symbol="R" value="A64B3A" name="Tegole"/>
  <color symbol="C" value="88847E" name="Pietra del pozzo"/>
  <color symbol="p" value="5C4033" name="Legno"/>
  <color symbol="L" value="4E7A3E" name="Chioma"/>
  <color symbol="#20" value="6B4226" hidden="True" name="Porta aperta"/>
  <color symbol="#21" value="4E2F1A" hidden="True" name="Assi aperte"/>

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
It does not pass: taglia Enorme, seme 3: piani: 1 (serve ≥ 2) — the covered storeys a body reaches on foot from the front of the box, through the door the action open takes away, climbing stairs in line
What the game made of it, in text:
### Seed 3 at huge: grid 150×150×120, one character = 3×3 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, K Pietra del maschio, c Cortile, n Lastricato, W Pietra delle mura, G Vetro, r Strada, m Fossato, f Tavolato, F Solaio, Z Pietra delle torri, A Pietra del corpo di guardia, C Pietra del pozzo, O Porta, o Assi della porta, N Cornice in pietra, M Merli, U Feritoia
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEZZZEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEZZZEEE
EEZZZZZEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEZZZZZEE
EEZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZEE
EEZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZEE
EEZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZEE
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE
EEEWWWWccccccccKKKKKKKKKKKKKKKKKKKKKKccccccccWWEEE
EEEWWWWccccccccKKKKFFFFFFFFFFFFFFKKKKccccccccWWEEE
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFKKKKccccccccWWEEE
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFKKKKccccccccWWEEE
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFKKKKccccccccWWEEE
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFKKKKccccccccWWEEE
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFFKKccccccccWWEEE
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFFKKccccccccWWEEE
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFFFKKccccccccWWEEE
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFFFKKccccccccWWEEE
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFFFKKccccccccWWEEE
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFFKKKccccccccWWEEE
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFKKKKccccccccWWEEE
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFFKKccccccccWWEEE
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFFKKccccccccWWEEE
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFFKKccccccccWWEEE
EEEWWWWccccccccKKKKKKKKKKKKKKKKKKKKKKccccccccWWEEE
EEEWWWWccccccccMKKKKKKKKKKKKKKKKKKKKMccccccccWWEEE
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE
EEEWWWWccccccccccccccccnnnnncccccccCcccccccccWWEEE
EEEWWWWccccccccccccccccnnnnncccccccCCccccccccWWEEE
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE
EEEZZZWWWWWWWWWWWWWWWWWMAAAncWWWWWWWWWWWWWWcZZZEEE
EEZZZZZWWWWWWWWWWWWWWWWAAAAAMWWWWWWWWWWWWWWZZZZZEE
EEZZZZZWWWWWWWWWWWWWWWWNAAAAAWWWWWWWWWWWWWWZZZZZEE
EEZZZZZWWWWWWWWWWWWWWWWMAAAAMWWWWWWWWWWWWWWZZZZZEE
EEZZZZZEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEZZZZEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
0eeeeee000000000000000000000000000000000000eeeeee0
0ecccce000000000000000000000000000000000000ecccce0
0eccccc777777777777777777777777777777777777ecccce0
0ecccce777777777777777777777777777777777777ecccce0
0ecccce777777777777777777777777777777777777ecccce0
0eeecee777777777777777777777777777777777777eeeeee0
00077770000000000000000000000000000000000000077000
00077770000000000000000000000000000000000000077000
00077770000000000000000000000000000000000000077000
00077770000000000000000000000000000000000000077000
00077770000000000000000000000000000000000000077000
00077770000000000000000000000000000000000000077000
00077770000000000000000000000000000000000000077000
000777700000000llllllljljljllllllljll0000000077000
000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
00077770000000cjjjjjjjjjjjjjjjjjjjjjj0000000077000
00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
00077770000000cjjjjjjjjjjjjjjjjjjjjjj0000000077000
000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
000777700000000llllllljljljllllllljll0000000077000
00077770000000000cccc0000000000ccc0000000000077000
00077770000000000000000000000000000000000000077000
00077770000000000000000000000000000000000000077000
00077770000000000000000000000000000110000000077000
00077770000000000000000000000000000110000000077000
00077770000000000000000000000000000000000000077000
00077770000000000000000000000000000000000000077000
00077770000000000000000000000000000000000000077000
0eeeeee7777777777777777dddddd77777777777777eeeeee0
0ecccce7777777777777777bbbbbd77777777777777ecccce0
0eccccc7777777777777777dbbbbb77777777777777eccccc0
0ecccce7777777777777777ddbddd77777777777777ecccce0
0ecccce000000000000000000000000000000000000ecccce0
0eeecee000000000000000000000000000000000000eeeeee0
00000000000000000000000000000000000000000000000000
```
Front (looking from the front; the sky at the top):
```
...............M..M..M.M.M.M..M..M.M..............
...............MM.M.MM.M.M.MM.M.MM.MM.............
...............KKKKKKKKKKKKKKKKKKKKKK.............
...............KKKKKKKKKKKKKKKKKKKKKK.............
...............KKKKKKKKKKKKKKKKKKKKKK.............
...............KKKKKKKKKKKKKKKKKKKKKK.............
...............KKKGGNKKKKKKKKKKNGNKKK.............
...............KKKGGGKKKKKKKKKKGGGKKK.............
..MMMMM........KKKGGGKKKKKKKKKKGGGKKK......MMM.M..
..MMMMM........KKKGGNKKMMMMMKKKNGNKKK......MMMZM..
..ZZZZZ........KKKKKKKKMMMMMKKKKKKKKK......ZZZZZ..
..ZZZZZ........KKKKKKKKAAAAAKKKKKKKKK......ZZZZZ..
..ZZZZZ........KKKKKKKKAAAAAKKKKKKKKK......ZZZZZ..
..ZZZZZ........KKKKKKKKNooooKKKKKKKKK......ZZZZZ..
..ZZZZZ........KKKKKKKKNooooOKKKKKKKK......ZZZZZ..
..ZZZZZ........KKKKKKKKNooooOKKKKKKKK......ZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWWZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWWZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWWZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWWZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWWZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWWZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWWZZZZZ..
.EZZZZZWWWWWWWWWWWWWWWWrooooEWWWWWWWWWWWWWWZZZZZE.
```
Right side (looking from the right):
```
.................M..M.M...M.M..M..M...............
.................M.MM.MM.MM.MM.M.MM...............
.................KKKKKKKKKKKKKKKKKK...............
.................KKKKKKKKKKKKKKKKKK...............
.................KKKKKKKKKKKKKKKKKK...............
.................KKKKKKKKKKKKKKKKKK...............
.................KKKGGKKNGGKKNGNKKK...............
.................KKKGGKKKGGKKKGGKKK...............
...MMMMM.........KKKGGKKKGGKKKGGKKK........MMMMM..
...MMMMM.........KKKGGKKNGGKKNGNKKK........MMMMM..
...ZZZZZ.........KKKKKKKKKKKKKKKKKK........ZZZZZ..
...ZZZZZ.........KKKKKKKKKKKKKKKKKK........ZZZZZ..
...ZZZZZ.........KKKKKKKKKKKKKKKKKK........ZZZZZ..
...ZZZZZ.........KKKKKKKKKKKKKKKKKK........ZZZZZ..
...ZZZZZ.........KKKKKKKKKKKKKKKKKK........ZZZZZ..
...ZZZZZZ.......WKKKKKKKKKKKKKKKKKK........ZZZZZ..
...ZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZ..
...ZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZ..
...ZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZ..
...ZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZ..
...ZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZ..
...ZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZ..
...ZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZ..
...ZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZE.
```
Cut at z=11 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
..ZZZZ......................................ZZZZ..
..ZZZZZ....................................ZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZ..
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW........KKKKK..KKK..KKK..KKKKK........WW...
...WWWW........KKKK..............KKKK........WW...
...WWWW........KKK...............KKKK........WW...
...WWWW..........................K...........WW...
...WWWW..........................K...........WW...
...WWWW........KKK...............KKKK........WW...
...WWWW........KK..................KK........WW...
...WWWW........K...................KK........WW...
...WWWW..........K...........................WW...
...WWWW......................................WW...
...WWWW........K...................KK........WW...
...WWWW........K..................KKK........WW...
...WWWW........KKK...............KKKK........WW...
...WWWW......................................WW...
...WWWW........G.............................WW...
...WWWW........KK..................KK........WW...
...WWWW........KKK...KKoooooKKK...KKK........WW...
...WWWW........KKK..KKKoooooKKKK.KKKK........WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
...WWWW......................................WW...
..ZZZZZWWWWWWWWWWWWWWWWoooooNWWWWWWWWWWWWWWZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWooooooWWWWWWWWWWWWWWZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWooooooWWWWWWWWWWWWWWZZZZZ..
..ZZZZZWWWWWWWWWWWWWWWWoooooNWWWWWWWWWWWWWWZZZZZ..
..ZZZZZ....................................ZZZZZ..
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
...............KKKKK..KKK..KKK..KKKKK.............
...............KKKK..............KKKK.............
...............KKK...............KKKK.............
.................................K................
.................................K................
...............KKK...............KKKK.............
...............KK..................KK.............
...............K...................KK.............
.................K................................
..................................................
...............K...................KK.............
...............K..................KKK.............
...............KKK...............KKKK.............
..................................................
...............G..................................
...............KK..................KK.............
...............KKK...KKKKKKKKKK...KKK.............
...............KKK..KKKKKKKKKKKK.KKKK.............
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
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
### Seed 1: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   0eeeeee000000000000000000000000000000000000eeeeee0
EEZZZZZEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEZZZZEE   0ecccce000000000000000000000000000000000000ecccce0
EEZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZEE   0ecccce777777777777777777777777777777777777ecccce0
EEZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZEE   0ccccce777777777777777777777777777777777777ecccce0
EEZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZEE   0ecccce777777777777777777777777777777777777ecccce0
EEZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMZZZZEE   0eeeeee777777777777777777777777777777777777eeceee0
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWcccccccccccCCcccccccccccccccccccccccccWWEEE   00077770000000000011000000000000000000000000077000
EEEWWWWccccccccccccCcccccccccccccccccccccccccWWEEE   00077770000000000011000000000000000000000000077000
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE   0007777000000000000cccc0cccc0ccc000000000000077000
EEEWWWWccccccccMKKKKKKKKKKKKKKKKKKKKMccccccccWWEEE   000777700000000llllllljljljllllllljll0000000077000
EEEWWWWccccccccKKKKKKKKKKKKKKKKKKKKKKccccccccWWEEE   000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFFFKKccccccccWWEEE   000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFFFKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFFFKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFFFKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFFFKKccccccccWWEEE   000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFKKKKccccccccWWEEE   00077770000000cjjjjjjjjjjjjjjjjjjjjjj0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFKKKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFKKKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFKKKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFKKKccccccccWWEEE   000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFFFKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFFKKccccccccWWEEE   00077770000000cjjjjjjjjjjjjjjjjjjjjjj0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFFKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFFFKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKKFFFFFFFFFFFFFFFFKKccccccccWWEEE   000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKKKKKKKKKKKKKKKKKKKKccccccccWWEEE   000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWcccccccccccMNcccnnnnncccNNMcccccccccccWWEEE   000777700000000llllllljljljllllllljll0000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   0eeecee7777777777777777ddbddd77777777777777eeceee0
EEZZZZZWWWWWWWWWWWWWWWWNAAAAMWWWWWWWWWWWWWWWZZZZEE   0ecccce7777777777777777dbbbbd77777777777777ecccce0
EEZZZZZWWWWWWWWWWWWWWWWAAAAANWWWWWWWWWWWWWWZZZZZEE   0ecccce7777777777777777dbbbbd77777777777777ecccce0
EEZZZZZWWWWWWWWWWWWWWWWAAAAANWWWWWWWWWWWWWWZZZZZEE   0eccccc7777777777777777dddddd77777777777777ecccce0
EEZZZZZEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEZZZZZEE   0ecccce000000000000000000000000000000000000ecccce0
EEZZZZEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEZZZZEE   0eeeeee000000000000000000000000000000000000eeceee0
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
### Seed 2: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   0eeeeee000000000000000000000000000000000000eeeeee0
EEZZZZZEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEZZZZEE   0ecccce000000000000000000000000000000000000ecccce0
EEZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZEE   0ecccce777777777777777777777777777777777777ecccce0
EEZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZEE   0ecccce777777777777777777777777777777777777eccccc0
EEZZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWZZZZZEE   0ecccce777777777777777777777777777777777777ecccce0
EEZZZZWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMZZZZEE   0eeeeee777777777777777777777777777777777777eeeeee0
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWcccccccccccccccccccccCCcccccccccccccccWWEEE   00077770000000000000000000001100000000000000077000
EEEWWWWccccccccccccccccccccccCcccccccccccccccWWEEE   00077770000000000000000000001100000000000000077000
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccccccccccccccccccccccccWWEEE   0007777000000000000cccc0cccc0ccc000000000000077000
EEEWWWWccccccccMKKKKKKKKKKKKKKKKKKKKMccccccccWWEEE   000777700000000llllllljllllllllllljll0000000077000
EEEWWWWccccccccKKKKKKKKKKKKKKKKKKKKKKccccccccWWEEE   000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFFKKccccccccWWEEE   000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFFKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFFKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFFKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFFFKKccccccccWWEEE   000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFKKKKccccccccWWEEE   00077770000000cjjjjjjjjjjjjjjjjjjjjjj0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFKKKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFKKKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFKKKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKFFFFFFFFFFFFFFFFKKKKccccccccWWEEE   000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFKKKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFKKKKccccccccWWEEE   00077770000000cjjjjjjjjjjjjjjjjjjjjjj0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFKKKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKFFFFFFFFFFFFFFFKKKKccccccccWWEEE   00077770000000cljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKKFFFFFFFFFFFFFFKKKKccccccccWWEEE   000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWccccccccKKKKKKKKKKKKKKKKKKKKKKccccccccWWEEE   000777700000000ljjjjjjjjjjjjjjjjjjjjl0000000077000
EEEWWWWcccccccccccMNcccnnnnncccNNMcccccccccccWWEEE   000777700000000llllllljllllllllllljll0000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   00077770000000000000000000000000000000000000077000
EEEWWWWccccccccccccccccnnnnncccccccccccccccccWWEEE   0eeeeee7777777777777777dddddd77777777777777eeceee0
EEZZZZZWWWWWWWWWWWWWWWWAAAAAMWWWWWWWWWWWWWWZZZZZEE   0ecccce7777777777777777dbbbbd77777777777777ecccce0
EEZZZZZWWWWWWWWWWWWWWWWAAAAANWWWWWWWWWWWWWWWZZZZEE   0ecccce7777777777777777dbbbbd77777777777777ecccce0
EEZZZZZWWWWWWWWWWWWWWWWMAAAANWWWWWWWWWWWWWWZZZZZEE   0ecccce7777777777777777dddddd77777777777777ccccce0
EEZZZZZEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEZZZZEE   0ecccce000000000000000000000000000000000000ecccce0
EEZZZZEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEZZZZEE   0eeecee000000000000000000000000000000000000eeceee0
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
How much the plans of the seeds differ: 0.21 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 361420003: griglia 150×150×120, 188 nodi, 568 passi, finito in 1179 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Honey, E=Terreno (marcatore), k=Gradini, K=Pietra del maschio, d=dead, dark, c=Cortile, n=Lastricato, W=Pietra delle mura, t=teal, G=Vetro, r=Strada, Q=aQua, p=Legno, h=honey, w=white, g=green, q=aqua, f=Tavolato, F=Solaio, Z=Pietra delle torri, A=Pietra del corpo di guardia, C=Pietra del pozzo, O=Porta, o=Assi della porta, N=Cornice in pietra, M=Merli, U=Feritoia, #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), #94=porta di prova, #93=terreno di prova (marcatore), #95=solaio di prova, #96=pavimento di prova, #97=? (marcatore).
Alla fine: W 90145, K 72139, Z 37596, c 8100, o 6510, E 5600, F 4500, U 3102, f 2325, M 2052, N 1977, G 1560, A 1050, n 525, O 240, r 150, C 80, m 9.
  #3 map scala 1/5 1/5 1: ×1, 900 celle x0-29 y0-29 z0-119, passi 1
#4-47 all×28, prl×3, one×1: 725 celle x1-28 y2-29 z0, passi 2-56
   #53 map scala 5 5 1: ×1, 22500 celle x0-149 y0-149 z0-119, passi 57
   #54 all . K → K K passi=10: ×10, 12500 celle x45-109 y50-104 z1-10, passi 58-67, .→K 12500
   #55 all . K → K U passi=12: ×12, 30000 celle x45-109 y50-104 z10-22, passi 68-79, K→U 15000, .→K 15000
   #56 all . K → K K passi=20: ×20, 25000 celle x45-109 y50-104 z23-42, passi 80-99, .→K 25000
   #57 all . K → K U passi=12: ×12, 30000 celle x45-109 y50-104 z42-54, passi 100-111, K→U 15000, .→K 15000
#58-63 all×5, prl×1: 26675 celle x45-109 y50-104 z0-64, passi 112-187
   #65 all . h → h . passi=31: ×31, 139500 celle x50-104 y55-99 z1-32, passi 188-218, h→. 69750, .→h 69750
   #67 all . h → h F (+1) passi=1: ×1, 4500 celle x50-104 y55-99 z32-33, passi 219, h→F 2250, .→h 2250
     r1 . h → h F ×2250; r2 . s → s F ×0
   #68 all . h → h . (+1) passi=31: ×31, 139500 celle x50-104 y55-99 z33-64, passi 220-250, h→. 69750, .→h 69750
     r1 . h → h . ×69750; r2 . s → s . ×0
   #69 prl h → F (+1): ×1, 2250 celle x50-104 y55-99 z64, passi 251, h→F 2250
     r1 h → F ×2250; r2 s → F ×0
   #70 all . w → w W passi=24: ×24, 174000 celle x10-139 y15-139 z0-24, passi 252-275, w→W 87000, .→w 87000
   #71 prl w → W: ×1, 3625 celle x10-139 y15-139 z24, passi 276, w→W 3625
   #72 all . t → t Z passi=42: ×42, 75600 celle x5-144 y10-144 z0-42, passi 277-318, t→Z 37800, .→t 37800
#73-138 prl×3, all×5, pieces×1: 30493 celle x5-144 y10-144 z0-53, passi 319-365
#139-162 prl×11, all×10: 32192 celle x44-110 y49-105 z10-53, passi 366-452
#163-187 prl×3, all×7: 29442 celle x5-144 y10-144 z10-70, passi 453-498
Senza effetto (non hanno mai cambiato una cella):
#5 prl E/k → k/* passi=1
#12 one KKKKKKKKK/Kkkkkkkkk/Kkkkkkkkk → *********/***ssss**/***ssss** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#18 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#21 one cEEEEEE → *uuu*** passi=2: le celle cercate c'erano, ma mai disposte come nel pattern
#22 all uE → *u passi=2: in quel momento nella griglia non c'erano celle "u"
#23 all uE/*u → *u/**: in quel momento nella griglia non c'erano celle "u"
#24 prl u → c: in quel momento nella griglia non c'erano celle "u"
#25 one cEEEEEEEEEEEE → *uuuuuuuu**** passi=3: le celle cercate c'erano, ma mai disposte come nel pattern
#26 all uE → *u passi=3: in quel momento nella griglia non c'erano celle "u"
#27 all uE/*u → *u/**: in quel momento nella griglia non c'erano celle "u"
#28 prl u → c: in quel momento nella griglia non c'erano celle "u"
#46 one cccccccc/cccccccc/cccccccc/cccccccc/cccccccc/cc… → ********/vvvvvvvv/vaaaaaav/vaaaaaav/vaaaaaav/vv… passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
… e altri 43
Fix it and answer with the whole program.

## Risposta

<!--
  Concetto: Forte medievale (fortificazione con maschio a due piani con scala e finestre, cortile a unione di rettangoli, mura di cinta merlate con feritoie, torri angolari, corpo di guardia con portale apribile, pozzo, caserma con tetto spiovente, fossato e alberi).
  Lettere della pianta (griglia 1/5):
    k: pavimento del maschio
    K: mura del maschio
    s: zona scala nel maschio
    d: porta del maschio verso il cortile
    c: cortile interno
    n: lastricato del cortile
    W: mura di cinta
    t: torri angolari
    G: corpo di guardia
    r: strada esterna
    a, v: caserma nel cortile
    Q: pozzo nel cortile
    m: fossato esterno
    y: alberi fuori dal forte
    u, p: marcatori temporanei
  Variazione tra i semi: dimensioni del maschio, bracci del cortile, posizione di pozzo, caserma e alberi.
  Adattamento alla taglia:
    - Huge (30x30): maschio, cortile con bracci, mura merlate, torri angolari, corpo di guardia, pozzo e alberi.
    - Gargantuan (100x100): cortile esteso con più bracci, caserma, fossato e boschetto.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEkKsdcnWtGravQmyup">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- 1. Maschio attorno al centro H: linea orizzontale con estremi casuali (senza sfrangiare), poi estensione verticale -->
    <all in="[Hk]E" out="*k" symmetry="(x)" steps="4"/>
    <prl in="kE" out="*k" p="0.5" steps="1" symmetry="(x)"/>
    <all in="E/[Hk]" out="k/*" symmetry="()" steps="4"/>
    <all in="[Hk]/E" out="*/k" symmetry="()" steps="3"/>
    <all in="kE" out="*K" steps="1"/>
    <all in="KE/*K" out="*K/**"/>

    <!-- Zona scala nel maschio: 2 celle pianerottolo, 4 scala, 2 uscita -->
    <one in="KKKKKKKKK/Kkkkkkkkk/Kkkkkkkkk" out="*********/***ssss**/***ssss**" symmetry="()" steps="1"/>

    <!-- 2. Cortile attorno al maschio -->
    <all in="KE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Espansione del cortile dove c'è spazio -->
    <all in="c/E/E/E/E/E/E" out="*/c/c/c/*/*/*" symmetry="()" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*ccc***" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Bracci rettangolari del cortile (variazione tra semi e unione di rettangoli) -->
    <one in="cEEEEEE" out="*uuu***" steps="2"/>
    <all in="uE" out="*u" steps="2"/>
    <all in="uE/*u" out="*u/**"/>
    <prl in="u" out="c"/>

    <one in="cEEEEEEEEEEEE" out="*uuuuuuuu****" steps="3"/>
    <all in="uE" out="*u" steps="3"/>
    <all in="uE/*u" out="*u/**"/>
    <prl in="u" out="c"/>

    <!-- 3. Mura di cinta attorno al cortile -->
    <all in="cE" out="*W" steps="1"/>
    <all in="WE/*W" out="*W/**"/>
    <all in="WEEE" out="*W**" steps="1"/>
    <all in="WE/*W" out="*W/**"/>

    <!-- 4. Torri angolari 3x3 sugli spigoli esterni delle mura -->
    <all in="EE/EW" out="**/*t"/>
    <all steps="1">
      <rule in="t[EW]" out="*t"/>
      <rule in="t*/*[EW]" out="**/*t"/>
    </all>

    <!-- 5. Asse d'ingresso dal centro H dritto verso il fronte fino al bordo -->
    <all in="H/k" out="*/p" symmetry="()" steps="1"/>
    <all in="p/k" out="*/p" symmetry="()"/>
    <all in="p/K" out="*/d" symmetry="()" steps="1"/>
    <all in="[dn]/c" out="*/n" symmetry="()"/>
    <all in="[nG]/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="dK" out="*d" symmetry="(x)" steps="1"/>
    <all in="nc" out="*n" symmetry="(x)" steps="1"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl>
      <rule in="p" out="k"/>
      <rule in="H" out="k"/>
    </prl>

    <!-- 6. Caserma nel cortile dove c'è spazio (Gargantuan) -->
    <one in="cccccccc/cccccccc/cccccccc/cccccccc/cccccccc/cccccccc" out="********/vvvvvvvv/vaaaaaav/vaaaaaav/vaaaaaav/vvvvvvvv" steps="1"/>

    <!-- 7. Pozzo nel cortile dove c'è un'area libera 5x5 -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- 8. Fossato oltre le mura dove c'è spazio (Gargantuan) -->
    <all in="WEEEEEE" out="*mm****" steps="1"/>
    <all in="[Wt]E/*m" out="*m/**"/>
    <all in="mE/*m" out="*m/**"/>

    <!-- 9. Alberi sparsi nel terreno esterno -->
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**y**/*****/*****" steps="8"/>

    <!-- LIVELLO B e C: scala piena -->
    <map scale="5 5 1" values="BEhsKdcnwtgravqmyfFWZAVRpLCGTkOoNMUS#20#21#90#91#92#94">
      <union symbol="+" values="WKZAV"/>
      <union symbol="=" values="fF"/>
      <union symbol="%" values="WKZA"/>

      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="k" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="K" out="KKKKK/KKKKK/KKKKK/KKKKK/KKKKK"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="W" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="G" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="Q" out="qqqqq/qmmmq/qmmmq/qmmmq/qqqqq"/>
      <rule in="m" out="mmmmm/mmmmm/mmmmm/mmmmm/mmmmm"/>
      <rule in="y" out="EEEEE/EEEEE/EEyEE/EEEEE/EEEEE"/>

      <!-- B. Altezze: crescita per colonne -->

      <!-- Maschio: mura con fasce finestre U su due piani (totale 64) -->
      <all in="B K" out="K K" steps="10"/>
      <all in="B K" out="K U" steps="12"/>
      <all in="B K" out="K K" steps="20"/>
      <all in="B K" out="K U" steps="12"/>
      <all in="B K" out="K K" steps="10"/>

      <!-- Porta del maschio: pavimento z=0, seme O a z=1, muro K sopra fino a 64 -->
      <all in="B d" out="d f" steps="1"/>
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d K" steps="62"/>
      <prl in="d" out="K"/>

      <!-- Pavimenti, scala e solai del maschio (2 piani coperti, terrazzo a 64) -->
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

      <!-- Mura di cinta (altezza 24) -->
      <all in="B w" out="w W" steps="24"/>
      <prl in="w" out="W"/>

      <!-- Torri angolari (altezza 42) -->
      <all in="B t" out="t Z" steps="42"/>
      <prl in="t" out="Z"/>

      <!-- Corpo di guardia (altezza 38, con seme porta O a z=1) -->
      <all in="B g" out="g n" steps="1"/>
      <all in="B g" out="g O" steps="1"/>
      <all in="B g" out="g A" steps="36"/>
      <prl in="g" out="A"/>

      <!-- Caserma (1 piano, altezza 32 con tetto spiovente R) -->
      <all in="B v" out="v V" steps="32"/>
      <prl in="v" out="R"/>
      <all in="B a" out="a f" steps="1"/>
      <all in="B a" out="a B" steps="31"/>
      <prl in="a" out="R"/>

      <!-- Pozzo (bordo in pietra alto 4) -->
      <all in="B q" out="q C" steps="4"/>
      <prl in="q" out="C"/>

      <!-- Alberi: tronco alto 14 e chioma tondeggiante -->
      <all in="B y" out="y p" steps="14"/>
      <prl in="y" out="L"/>
      <all in="LB" out="*L" steps="5"/>
      <all in="B L" out="L *" steps="4"/>

      <!-- C. Scala piena: porte, scale, finestre, merli, feritoie e tetti -->
      <pieces piece="125" margin="24">
        <import file="part-door"/>
        <import file="part-stair"/>
      </pieces>

      <import file="part-window"/>
      <prl in="U" out="K"/>

      <import file="part-battlements"/>
      <import file="part-slits"/>

      <!-- Tetto a padiglione sulla caserma -->
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
    </map>
  </map>

  <color symbol="E" value="8A9A5B" hidden="True" name="Terreno"/>
  <color symbol="c" value="A9A286" area="courtyard" name="Cortile"/>
  <color symbol="n" value="B8B09C" area="courtyard" name="Lastricato"/>
  <color symbol="r" value="9C8E74" name="Strada"/>
  <color symbol="m" value="3B6E8C" name="Fossato"/>
  <color symbol="f" value="C2A878" area="keep" name="Tavolato"/>
  <color symbol="F" value="A89878" area="keep" name="Solaio"/>
  <color symbol="K" value="8C867C" name="Pietra del maschio"/>
  <color symbol="W" value="7A7670" name="Pietra delle mura"/>
  <color symbol="Z" value="686460" name="Pietra delle torri"/>
  <color symbol="A" value="73685E" name="Pietra del corpo di guardia"/>
  <color symbol="V" value="D4C8B4" name="Intonaco della caserma"/>
  <color symbol="M" value="6E6A64" name="Merli"/>
  <color symbol="U" value="3A3836" name="Feritoia"/>
  <color symbol="O" value="6B4226" name="Porta"/>
  <color symbol="o" value="4E2F1A" name="Assi della porta"/>
  <color symbol="N" value="5A5248" name="Cornice in pietra"/>
  <color symbol="G" value="7CA5B8" name="Vetro"/>
  <color symbol="k" value="8B6F4E" name="Gradini"/>
  <color symbol="R" value="A64B3A" name="Tegole"/>
  <color symbol="C" value="88847E" name="Pietra del pozzo"/>
  <color symbol="p" value="5C4033" name="Legno"/>
  <color symbol="L" value="4E7A3E" name="Chioma"/>
  <color symbol="#20" value="6B4226" hidden="True" name="Porta aperta"/>
  <color symbol="#21" value="4E2F1A" hidden="True" name="Assi aperte"/>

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
