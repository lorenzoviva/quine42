# model.sculpt · gemini-4-neon · 64 s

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

## Your program so far
<!--
  Concetto: Forte medievale (fortificazione con maschio, cortile, mura di cinta, torri angolari, corpo di guardia, pozzo, caserma, fossato e alberi).
  Lettere della pianta (griglia 1/5):
    k: pavimento del maschio (interno, almeno 2 piani con scala)
    K: mura del maschio
    s: zona scala nel maschio (4x2 celle lungo il muro posteriore, con pianerottolo)
    d: porta del maschio verso il cortile
    c: cortile interno (cresce attorno al maschio, con bracci rettangolari a Gargantuan)
    n: lastricato del cortile dalla porta del maschio al corpo di guardia
    W: mura di cinta con camminamento
    t: torri angolari sugli spigoli esterni delle mura
    G: corpo di guardia (portale d'ingresso sul fronte)
    r: strada esterna fino al bordo
    a, v: caserma nel cortile (pavimento e mura, dove c'è spazio)
    Q: pozzo nel cortile
    m: fossato esterno (dove c'è spazio oltre le mura)
    y: alberi fuori dal forte
    u, p: marcatori temporanei puliti a fine pianta
  Variazione tra i semi: profondità e larghezza del maschio, bracci del cortile, posizione di pozzo, caserma e alberi.
  Adattamento alla taglia:
    - Large (20x20): maschio, piccolo cortile, mura di cinta, torri angolari, portale e strada.
    - Huge (30x30): cortile più ampio, mura doppie, pozzo e primi alberi.
    - Gargantuan (100x100): cortile a unione di rettangoli con bracci casuali, caserma, fossato con ponte e boschetto attorno.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEkKsdcnWtGravQmyup">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- 1. Maschio attorno al centro H: 2-3 dietro, 3-4 davanti, 4 per lato -->
    <all in="E/[Hk]" out="k/*" symmetry="()" steps="2"/>
    <prl in="E/k" out="k/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hk]/E" out="*/k" symmetry="()" steps="3"/>
    <prl in="k/E" out="*/k" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hk]E" out="*k" symmetry="(x)" steps="4"/>
    <all in="kE" out="*K" steps="1"/>
    <all in="KE/*K" out="*K/**"/>

    <!-- Zona scala nel maschio: 2 celle di pianerottolo, 4 di scala, 2 di uscita -->
    <one in="KKKKKKKKK/Kkkkkkkkk/Kkkkkkkkk" out="*********/***ssss**/***ssss**" symmetry="()" steps="1"/>

    <!-- 2. Cortile attorno al maschio -->
    <all in="KE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Espansione del cortile davanti e ai lati dove c'è spazio (Huge e Gargantuan) -->
    <all in="c/E/E/E/E/E/E" out="*/c/c/c/*/*/*" symmetry="()" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*ccc***" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Bracci rettangolari del cortile a Gargantuan (unione di rettangoli) -->
    <one in="cEEEEEEEEEEEE" out="*uuuuuuuu****" steps="3"/>
    <all in="uE" out="*u" steps="3"/>
    <all in="uE/*u" out="*u/**"/>
    <prl in="u" out="c"/>

    <!-- 3. Mura di cinta attorno al cortile (1 cella a Large, 2 celle dove c'è spazio) -->
    <all in="cE" out="*W" steps="1"/>
    <all in="WE/*W" out="*W/**"/>
    <all in="WEEEE" out="*W***" steps="1"/>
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

    <!-- 6. Caserma nel cortile dove c'è un'area libera 8x6 (Gargantuan) -->
    <one in="cccccccc/cccccccc/cccccccc/cccccccc/cccccccc/cccccccc" out="********/vvvvvvvv/vaaaaaav/vaaaaaav/vaaaaaav/vvvvvvvv" steps="1"/>

    <!-- 7. Pozzo nel cortile dove c'è un'area libera 5x5 (Huge e Gargantuan) -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- 8. Fossato oltre le mura dove c'è spazio (Gargantuan) -->
    <all in="WEEEEEE" out="*mm****" steps="1"/>
    <all in="[Wt]E/*m" out="**/*m"/>
    <all in="mE/*m" out="*m/**"/>

    <!-- 9. Alberi sparsi nel terreno esterno -->
    <one in="EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE" out="*******/*******/*******/***y***/*******/*******/*******" steps="8"/>
  </map>

  <color symbol="E" value="8A9A5B" name="Terreno"/>
  <color symbol="H" value="FF00FF" name="Origine"/>
  <color symbol="k" value="C2A878" name="Maschio"/>
  <color symbol="K" value="7A7A7A" name="Mura del maschio"/>
  <color symbol="s" value="8B5A2B" name="Scala del maschio"/>
  <color symbol="d" value="6B4226" name="Porta del maschio"/>
  <color symbol="c" value="A9A286" name="Cortile"/>
  <color symbol="n" value="B8B09C" name="Lastricato"/>
  <color symbol="W" value="6E6E6E" name="Mura di cinta"/>
  <color symbol="t" value="585858" name="Torre angolare"/>
  <color symbol="G" value="5E4B3C" name="Corpo di guardia"/>
  <color symbol="r" value="9C8E74" name="Strada"/>
  <color symbol="a" value="BFA27A" name="Caserma"/>
  <color symbol="v" value="786E65" name="Mura della caserma"/>
  <color symbol="Q" value="4F81BD" name="Pozzo"/>
  <color symbol="m" value="3B6E8C" name="Fossato"/>
  <color symbol="y" value="4E7A3E" name="Albero"/>
  <color symbol="u" value="CCCCCC" name="Marcatore"/>
  <color symbol="p" value="CCCCCC" name="Marcatore percorso"/>
</sequence>

## What the game made of it
It does not run: gargantuan, seed 1: the plan does not finish in 8 seconds: <all> "[Wt]E/*m" → "**/*m" fa 100% dei passi e la griglia non cambia più: la regola "[Wt]E/*m" → "**/*m" della <all> non cambia niente: nella semantica di MarkovJunior la <all> la trova a ogni giro e non finisce (toglila, o dai steps al nodo)
### huge, seed 1: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, k Maschio, K Mura del maschio, s Scala del maschio, d Porta del maschio, c Cortile, n Lastricato, W Mura di cinta, t Torre angolare, G Corpo di guardia, r Strada, Q Pozzo
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEtttEEEEEEEEEEEEEEEEEEEEtttEE
EEtttWWWWWWWWWWWWWWWWWWWWtttEE
EEtttWWWWWWWWWWWWWWWWWWWWtttEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccQcccccccccccccccWEEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccKKKKKKKKKKKcccccWEEE
EEEWWcccccKkksssskkkKcccccWEEE
EEEWWcccccKkksssskkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWcccccKKKKdddKKKKcccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEtttWWWWWWWWWGGGWWWWWWWWtttEE
EEtttWWWWWWWWWGGGWWWWWWWWtttEE
EEtttEEEEEEEEErrrEEEEEEEEtttEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
```
### huge, seed 2: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, k Maschio, K Mura del maschio, s Scala del maschio, d Porta del maschio, c Cortile, n Lastricato, W Mura di cinta, t Torre angolare, G Corpo di guardia, r Strada, Q Pozzo
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEtttEEEEEEEEEEEEEEEEEEEEtttEE
EEtttWWWWWWWWWWWWWWWWWWWWtttEE
EEtttWWWWWWWWWWWWWWWWWWWWtttEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccKKKKKKKKKKKcccccWEEE
EEEWWcccccKkksssskkkKcccccWEEE
EEEWWcccccKkksssskkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWccQccKkkkkkkkkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWcccccKKKKdddKKKKcccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEtttWWWWWWWWWGGGWWWWWWWWtttEE
EEtttWWWWWWWWWGGGWWWWWWWWtttEE
EEtttEEEEEEEEErrrEEEEEEEEtttEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
```
### huge, seed 3: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, k Maschio, K Mura del maschio, s Scala del maschio, d Porta del maschio, c Cortile, n Lastricato, W Mura di cinta, t Torre angolare, G Corpo di guardia, r Strada, Q Pozzo
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEtttEEEEEEEEEEEEEEEEEEEEtttEE
EEtttWWWWWWWWWWWWWWWWWWWWtttEE
EEtttWWWWWWWWWWWWWWWWWWWWtttEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccccccccccccccccccWEEE
EEEWWcccccKKKKKKKKKKKcccccWEEE
EEEWWcccccKkksssskkkKcccccWEEE
EEEWWcccccKkksssskkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWcccccKkkkkkkkkkKcccccWEEE
EEEWWcccccKKKKdddKKKKcccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEEWWcccccccccnnnccccccQccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEEWWcccccccccnnncccccccccWEEE
EEtttWWWWWWWWWGGGWWWWWWWWtttEE
EEtttWWWWWWWWWGGGWWWWWWWWtttEE
EEtttEEEEEEEEErrrEEEEEEEEtttEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
```
### gargantuan, seed 1: grid 100×100×160, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, k Maschio, K Mura del maschio, s Scala del maschio, d Porta del maschio, c Cortile, n Lastricato, W Mura di cinta, t Torre angolare, G Corpo di guardia, r Strada, a Caserma, v Mura della caserma, Q Pozzo, m Fossato
Plan (the letter of every cell):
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
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEttmmmmmmmmmmmmmmmmmmmmmttEEEEEEEEEEEE
EEEEEEEEEEEEEtWWWWWWWWWWWWWWWWWWWWWWtmEEEEEEEEEEEE
EEEEEEEEEEEEEmWccccccWWWWWWWWWWWWWWWWmEEEEEEEEEEEE
EEEEEEEEEEEEEmWccccccccccccccccWWWWWWmEEEEEEEEEEEE
EEEEEEEEEEEEEmWccccccccccccccccWWWWWWmEEEEEEEEEEEE
EEEEEEEEEEEEEmWWWWWWcccKKKKKcccWWWWWWmEEEEEEEEEEEE
EEEEEEEEEEEEEmWccccccccksskkccccccccWmEEEEEEEEEEEE
EEEEEEEEEEEEEmWcccccccckkkkkccaaavccWmEEEEEEEEEEEE
EEEEEEEEEEEEEmWcccccccckkkkkccaaavccWmEEEEEEEEEEEE
EEEEEEEEEEEEEmWWWWWWcccKKdKKccccccccWmEEEEEEEEEEEE
EEEEEEEEEEEEEmWWWWWWcccccncccccWWWWWWmEEEEEEEEEEEE
EEEEEEEEEEEEEmWWWWWWcccccncccccWWWWWWmEEEEEEEEEEEE
EEEEEEEEEEEEEmWWWWWWcccccncccccWWWWWWmEEEEEEEEEEEE
EEEEEEEEEEEEEtWWWWWWcccccnccccWWWWWWWmEEEEEEEEEEEE
EEEEEEEEEEEEEttWWWWWWWWWWGWWWWWWWWWWttEEEEEEEEEEEE
EEEEEEEEEEEEEEEmmmmmmmmmrrmmmmmmmmmmEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEErEEEEEEEEEEEEEEEEEEEEEEEE
```
How much the plans of the seeds differ: 0.09 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).

## Block 2 of 2: the whole program. First correct the composition if the plans say so (the concept, the variety between the seeds, the box, the road to the edge, what the larger size holds). Then add the second map with a block for every plan letter, the heights (the columns, the strip of the stair, the slabs) and the full scale (the doors, the parts included, windows, roofs, cleaning, the colours, the actions). Answer with the whole program.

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

    <!-- 1. Maschio attorno al centro H: dimensioni variabili tra i semi -->
    <all in="E/[Hk]" out="k/*" symmetry="()" steps="2"/>
    <prl in="E/k" out="k/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hk]/E" out="*/k" symmetry="()" steps="2"/>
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
    <map scale="5 5 1" values="BEhsKdcnwtgravqmyfFWZAVRpLCGTkOoNMU#20#21#90#91#92#94">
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
