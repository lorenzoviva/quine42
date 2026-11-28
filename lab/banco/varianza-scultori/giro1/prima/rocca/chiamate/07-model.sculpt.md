# model.sculpt · correzione · claude-opus-5-5 · 51 s · 60919 token d'ingresso (9527 in cache), 5752 d'uscita, 0 di ragionamento · $0.37 · 1 immagini

## Richiesta

Sculpt: rocca di confine
What it looks like: rocca di confine: a building one enters, with the door at the front, with a cellar under it
Class: structure · box 100 × 100 × 80 voxels · at least 40 tall
Body: a tile is 16 voxels, a step 3, a person 24 tall; the area is 6.25 × 6.25 tiles.
Parts that never shrink, at every size: a door at least 11 × 30, a room at least 28 a side under a ceiling at least 30 up, a lean-to at least 30 clear and 20 deep (1.75 tiles a room). Build what fits at their measure: if the whole building does not fit, build less of it, not a smaller one (a small fort is one tower with a wide base, a small farm a house with a lean-to and the hay behind).
The same program also serves the size huge (box 150 × 150 × 120, 9.375 × 9.375 tiles, a tile is 16 voxels, a step 3, a person 24 tall): there it must contain more, another kind of part or a quarter more parts (an annex, a fence, fields, a wall, towers), not the same building bigger. It runs with 4 seeds: each one is another building of the same kind.
It is a fortification: merlons (part-battlements) and arrow slits (part-slits) belong to it.
It has a cellar under it: the box goes 20 voxels (1.25 tiles) under the soil, which the kernel writes at z=20; z=0 to 19 are under the ground. Dig it with part-cellar: mark D under the floor of a room on the soil, away from the door and from the foot of the stair, then include part-cellar after the floors rise and before part-stair, and give D, V and k your colours. The cellar must hold: a body goes down to it on foot from the door, and every floor down there is reached; if it does not, the building comes in without it.

Parts of the seed the program includes with <import file="…"/> (each says what it reads and writes; never use S nor #90-#97):
- <import file="part-battlements"/>: Battlements (part-battlements): a part included with <import file="part-battlements"/> after your walls have risen. On the edge of every flat top of your walls (the union "+": <union symbol="+" values="…"/> in your program wins over this one) it puts merlons of 5 and gaps of 3, 6 high and one thick, regular from every corner (a corner is always a merlon; where two runs meet in the middle of a side the odd cells go to the merlons). Its letters: M the merlons (give M your colour), #90 and #91 its own markers.
- <import file="part-cellar"/>: The cellar (part-cellar): a part one lives in under the ground, included with <import file="part-cellar"/> after your floors have risen and before part-stair, when the request asks for a cellar: the box then has that many voxels under the soil. You mark with D the first layer under the soil, under the floor of the rooms the cellar goes under, before anything else is written there: <all in="h B" out="* D"/> under a plan letter h on the soil, before it rises. D must hold 44 × 14 at least (44 along x) and room beside the stair, and stay 10 voxels back from your front wall: the floor opens over the upper treads (20 × 10 for a cellar of one tile), and one walks between them and the door. It digs the cellar down to the bottom of the box: D is its floor, V its walls, two thick along its edge; from a landing of 5, its stair climbs along its front wall (the side of large y) toward large x by treads of 5 and risers of 3 until your floor, with 5 of floor past its top (a deeper cellar needs a longer room: a tread more for every 3 voxels). Without room under the soil it does nothing. Its letters: D (yours, then the floor of the cellar), V the walls, k the steps (give D, V and k your colours), #90-#93 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one).
- <import file="part-door"/>: The door (part-door): a part one lives in, included with <import file="part-door"/> after your walls have risen. You write the seed of the door with O: at least 11 wide, at the foot of a wall and through its whole thickness, on the layer of the floor, with wall above it. The door rises 30 through the wall (as tall as a person), gets its lintel and its jambs (N) and its dark planks (o). Its letters: O the door and o the planks (yours: give them your colours), N the frame; the union "+" is the letters of your walls (<union symbol="+" values="…"/> in your program wins over this one). The actions that open and close it are yours (<action name="open"> on O and o).
- <import file="part-slits"/>: Arrow slits (part-slits): a part included with <import file="part-slits"/> after part-battlements. Under the middle of every merlon of 5 (M) it opens a slit through the wall (the union "%": the letters of the walls that get slits, <union symbol="%" values="…"/> in your program wins over this one): one wide, 6 high, two cells under the top; regular because the merlons are. Its letter: U the slit (give U your colour); #91, #92 and #94 its own markers.
- <import file="part-stair"/>: The stair (part-stair): a part one lives in, included with <import file="part-stair"/> after your walls, floors and slabs have risen. You mark the strip of the stair with T, with a rule of yours written with symmetry="()": at least 16 long (x) and 10 wide (y), in the air just above a floor (a storey is 32: the stair is twice as high as it is long). The stair takes the first 16 cells from the small-x end of the strip and gives the rest back to the air, climbs toward large x two voxels up for one forward (a body climbs it at every size), opens the slab above those 16 cells (through a slab of any thickness) and is solid under the steps. A body climbs it only in line: leave at least 10 voxels of free floor before the small-x end (it walks onto the first step from there, not from the side) and floor past the 16th cell, where the stair comes out onto the floor above. Its letters: T the strip (yours), k the steps (give k the colour you want), #90, #91 and #92 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one). The door is yours.
- <import file="part-window"/>: Rows of windows (part-window), included after the walls have risen, outside <pieces> and before part-slits: mark with U a band of your walls through their whole thickness, as tall as a window with its sill and lintel (8 to 16), with your wall above and under it. On every straight stretch of a face with air in front and past its ends (a corner, a door) it centres a window 8 wide (9 on an odd stretch), then outward piers of 6 and windows of 8 while 3 of wall stay at the end (on a stretch that runs to the edge of the box, from its free end; none on the faces of an inner corner, a room): the frame N, the sill jutting out by one, the glass G, the wall open behind it. What is left of the band stays U: turn it back to your wall after (<prl in="U" out="W"/>). Give N and G your colours.

Your program:
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwvcWtdnGrmxbQes" symmetry="()">
    <rule in="E" out="E"/><rule in="H" out="H"/>
    <sequence symmetry="(xy)">
      <all in="E/[Hh]" out="h/*" symmetry="()" steps="4"/>
      <all in="[Hh]/E" out="*/h" symmetry="()" steps="4"/>
      <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
      <all in="[Hh]E" out="*h" symmetry="(x)" steps="4"/>
      <all in="hE" out="*w"/>
      <all in="wE/*w" out="*w/**"/>
      <one in="Ew/Ew/Ew/Ew/Ew" out="**/v*/v*/v*/**" symmetry="(x)" steps="1"/>
      <all in="[wv]E" out="*c" steps="1"/><all in="cE/*c" out="*c/**"/>
      <all in="cEEEEEEEE" out="*ccc*****" steps="1"/><all in="cE/*c" out="*c/**"/>
      <all in="cE" out="*W" steps="1"/><all in="WE/*W" out="*W/**"/>
      <all in="EE/EW" out="tt/tt"/>
      <all in="WEEEEE" out="*x****" steps="1"/>
      <all in="hHh/hhh" out="***/mmm" symmetry="()" steps="1"/>
      <all in="m/h" out="*/m" symmetry="()"/>
      <all in="mmm/www" out="***/ddd" symmetry="()"/>
      <all in="ddd/ccc" out="***/nnn" symmetry="()"/>
      <all in="nnn/ccc" out="***/nnn" symmetry="()"/>
      <all in="nnn/WWW" out="***/GGG" symmetry="()"/>
      <all in="GGG/[Ex][Ex][Ex]" out="***/rrr" symmetry="()"/>
      <all in="rrr/[Ex][Ex][Ex]" out="***/rrr" symmetry="()"/>
      <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>
      <all in="w/h/h/h/h/h/h" out="*/*/*/*/e/e/e" symmetry="()"/>
      <one in="wwwwwww/whhhhhh/whhhhhh" out="*******/***ssss/***ssss" symmetry="()" steps="1"/>
      <one in="WWWWWWW/ccccccc/ccccccc/ccccccc" out="*******/bbbbbbb/bbbbbbb/*******" steps="1"/>
      <one in="ccccc/ccccc/ccccc" out="*****/**Q**/*****" steps="1"/>
    </sequence>
    <map scale="5 5 1" values="BEhweswdvcnWtgrxbQfFRKALZXYPOoNTkMUGDV#90#91#92#93#94#20#21" symmetry="()">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="e" out="eeeee/eeeee/eeeee/eeeee/eeeee"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="W" out="WWWWW/WWWWW/WWWWW/WWWWW/WWWWW"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="G" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="x" out="xxxxx/xxxxx/xxxxx/xxxxx/xxxxx"/>
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="Q" out="ccccc/cQQQc/cQQQc/cQQQc/ccccc"/>
      <all in="e B" out="* D"/>
      <all in="B w" out="w K" steps="8"/><all in="B w" out="w U" steps="12"/>
      <all in="B w" out="w K" steps="20"/><all in="B w" out="w U" steps="12"/>
      <all in="B w" out="w K" steps="13"/><prl in="w" out="K"/>
      <all in="B d" out="d O" steps="1"/><all in="B d" out="d K" steps="64"/><prl in="d" out="K"/>
      <all steps="1"><rule in="B h" out="h f"/><rule in="B e" out="e f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all steps="31"><rule in="B h" out="h B"/><rule in="B e" out="e B"/></all>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B e" out="e F"/><rule in="B s" out="s F"/></all>
      <all steps="32"><rule in="B h" out="h B"/><rule in="B e" out="e B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="h" out="R"/><rule in="e" out="R"/><rule in="s" out="R"/></prl>
      <all in="B W" out="W *" steps="31"/><prl in="W" out="A"/>
      <all in="B t" out="t *" steps="43"/><prl in="t" out="L"/>
      <all in="B v" out="v *" steps="51"/><prl in="v" out="X"/>
      <all in="B g" out="g n" steps="1"/><all in="B g" out="g B" steps="30"/>
      <all in="B g" out="g Z" steps="16"/><prl in="g" out="Z"/>
      <all in="B b" out="b *" steps="15"/><all in="B b" out="Y *" steps="1"/>
      <all in="B Q" out="Q *" steps="3"/><prl in="Q" out="P"/>
      <import file="part-window"/>
      <prl in="U" out="K"/>
      <import file="part-door"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>
      <import file="part-cellar"/>
      <import file="part-stair"/>
    </map>
  </map>
  <union symbol="+" values="KALZX"/>
  <union symbol="=" values="fF"/>
  <union symbol="%" values="ALZX"/>
  <color symbol="E" hidden="True" name="terra"/>
  <color symbol="h" value="8a6f4e" name="pavimento del mastio"/>
  <color symbol="e" value="8a6f4e" name="pavimento sopra la cantina"/>
  <color symbol="s" value="8a6f4e" name="zona della scala"/>
  <color symbol="w" value="9a958c" name="muro del mastio"/>
  <color symbol="v" value="a8a196" name="torretta"/>
  <color symbol="d" value="5a3a22" name="porta del mastio"/>
  <color symbol="m" value="8a6f4e" name="segno"/>
  <color symbol="t" value="6f6b65" name="torre"/>
  <color symbol="g" value="5f5a54" name="torre di porta"/>
  <color symbol="c" value="b9a77a" name="cortile" area="courtyard"/>
  <color symbol="n" value="c9c0aa" name="selciato"/>
  <color symbol="r" value="a39070" name="strada"/>
  <color symbol="x" value="5b88a8" name="fossato"/>
  <color symbol="W" value="85817a" name="cinta"/>
  <color symbol="f" value="8a6f4e" name="assito" area="keep"/>
  <color symbol="F" value="7a7268" name="solaio"/>
  <color symbol="R" value="6e6a63" name="terrazza"/>
  <color symbol="K" value="9a958c" name="pietra del mastio"/>
  <color symbol="A" value="85817a" name="pietra della cinta"/>
  <color symbol="L" value="6f6b65" name="pietra delle torri"/>
  <color symbol="Z" value="5f5a54" name="pietra della porta"/>
  <color symbol="X" value="a8a196" name="pietra della torretta"/>
  <color symbol="b" value="c8b38a" name="muro della caserma" area="barracks"/>
  <color symbol="Y" value="a0412d" name="tegole"/>
  <color symbol="Q" value="8c8c8c" name="pozzo"/>
  <color symbol="P" value="8c8c8c" name="pietra del pozzo"/>
  <color symbol="O" value="5a3a22" name="porta"/>
  <color symbol="o" value="3b2414" name="assi della porta"/>
  <color symbol="N" value="4a3a2a" name="cornice"/>
  <color symbol="T" value="7b5a3a" name="scala"/>
  <color symbol="k" value="7b5a3a" name="gradini"/>
  <color symbol="M" value="7f7b74" name="merli"/>
  <color symbol="U" value="1e1a16" name="feritoia"/>
  <color symbol="G" value="9fc4d8" name="vetro"/>
  <color symbol="D" value="4d4036" name="pavimento della cantina"/>
  <color symbol="V" value="5c5650" name="muro della cantina"/>
  <color symbol="#20" hidden="True" name="porta aperta"/>
  <color symbol="#21" hidden="True" name="assi aperte"/>
  <action name="open" label="Apri la porta"><all><rule in="O" out="#20"/><rule in="o" out="#21"/></all></action>
  <action name="close" label="Chiudi la porta"><all><rule in="#20" out="O"/><rule in="#21" out="o"/></all></action>
</sequence>
The attached image shows it from four sides. The Artist gave it 6/10.
Problems: Tutto il castello è di un solo bruno-grigio: mura, torri, mastio e merli si confondono, il contorno è l'unica cosa che separa le parti; La porta sul fronte è un buco nero senza battente né arco: si legge come una breccia più che come un ingresso; Le torri d'angolo sono sottili e sfrangiate, con merli irregolari che sembrano polvere di voxel e non segni puliti; Le feritoie sulle torri sono troppo piccole e quasi invisibili da lontano; Il mastio centrale è una scatola alta e piatta senza tetto né accento: manca un punto saturo che dia vita alla rocca; Sul fianco destro e sinistro sporgono tavole chiare isolate che non appartengono a nessuna parte
Advice: Stacca le parti di chiaro e scuro: mura basse in grigio pietra chiaro, torri un tono più scuro, merli in una fascia ancora più chiara; Dai alla porta un battente di legno scuro con assi segnate e un arco di pietra chiara attorno; il gradino davanti va bene, rendilo pietra; Ingrossa le torri d'angolo, falle tozze e rotonde o quadrate piene, con merli regolari e alternati; Allunga le feritoie in fessure verticali nette, tre o quattro voxel, in un colore scuro dedicato; Corona il mastio con un tetto spiovente rosso mattone o uno stendardo: un solo accento saturo; Togli le tavole sparse sui fianchi o trasformale in una scala o una tettoia leggibile; Rapporto tra mastio e cinta circa 8 a 5 in altezza: abbassa un poco la cinta per far emergere il mastio
What the game made of it, in text:
### Seed 1: grid 100×100×80, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terra, c cortile, n selciato, G vetro, r strada, f assito, F solaio, R terrazza, K pietra del mastio, A pietra della cinta, L pietra delle torri, Z pietra della porta, X pietra della torretta, O porta, o assi della porta, N cornice, k gradini, M merli, U feritoia
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEMMLLMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLMMMEE
EEELLLLLEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLLLLEE
EEELLLLLEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLLLEEE
EEELLLLMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLMEE
EEELLLLMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLMEE
EEEEEAAAcccccccccccccccccccccccccccccccccccAAEEEEE
EEEEEAAAcccccccccccccccccccccccccccccccccccAAEEEEE
EEEEEAAAcccccccccNNNNcccNNNNKccMNNNMcccccccAAEEEEE
EEEEEAAAcccccKKKKKKKKKKKKKKKKKKKKKKKKKKKcccAAEEEEE
EEEEEAAAccccNKKKKKKKKKKKKKKKKKKKKKKKKKKKcccAAEEEEE
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccccMKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAccXXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAccXXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAccXXXKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAccccMKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRKKKcccAAEEEEE
EEEEEAAAccccMKKKKKKKKKKKKKKKKKKKKKKKKKKKcccAAEEEEE
EEEEEAAAcccccKKKKKKKKKKKKKKKKKKKKKKKKKKMcccAAEEEEE
EEEEEAAAccccccccNNNccccnnnnnnncccNNNNccccccAAEEEEE
EEEEEAAAcccccccccccccccnnnnnnncccccccccccccAAEEEEE
EEEEEAAAcccccccccccccccnnnnnnnccccccccccccAAAEEEEE
EEELLLLMAAAAAAAAAAAAAAAZZZZZZZAAAAAAAAAAAAALLLLMEE
EEELLLLMAAAAAAAAAAAAAAAZZZZZZMAAAAAAAAAAAAALLLLMEE
EEELLLLLEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEELLLLLEE
EEELLLLEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEELLLLEEE
EEEELMMEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEMMLEEEE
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
00mmmjmm0000000000000000000000000000000000mmjmmm00
00mjjjjj0000000000000000000000000000000000mjjjjj00
00mjjjjmeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeemjjjjm00
00jjjjjmeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeejjjjjm00
00mmmjmmeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeemmmjmm00
00000eee0000000000000000000000000000000000eee00000
00000eee0000000000000000000000000000000000eee00000
00000eee0000wwwtwwwtwwwtwwwwtwwwtwwwtwww00eee00000
00000eee0000wttttttttttttttttttttttttttw00eee00000
00000eee0000wttttttttttttttttttttttttttw00eee00000
00000eee0000tttttttttttttttttttttttttttt00eee00000
00000eee0000wttttttttttttttttttttttttttw00eee00000
00000eee0000wttttttttttttttttttttttttttwi0eee00000
00000eee0000wttttttttttttttttttttttttttwi0eee00000
00000eee0000tttttttttttttttttttttttttttti0eee00000
00000eee0000wttttttttttttttttttttttttttwi0eee00000
00000eee0000wttttttttttttttttttttttttttw00eee00000
00000eee00ppwttttttttttttttttttttttttttw00eee00000
00000eee00pntttttttttttttttttttttttttttt00eee00000
00000eee00pnwttttttttttttttttttttttttttwi0eee00000
00000eee00nnwttttttttttttttttttttttttttwi0eee00000
00000eee00pnwttttttttttttttttttttttttttwi0eee00000
00000eee00pnwttttttttttttttttttttttttttwi0eee00000
00000eee00pntttttttttttttttttttttttttttti0eee00000
00000eee00ppwttttttttttttttttttttttttttw00eee00000
00000eee0000wttttttttttttttttttttttttttw00eee00000
00000eee0000wttttttttttttttttttttttttttwi0eee00000
00000eee0000tttttttttttttttttttttttttttti0eee00000
00000eee0000wttttttttttttttttttttttttttwi0eee00000
00000eee0000wttttttttttttttttttttttttttwi0eee00000
00000eee0000wttttttttttttttttttttttttttwi0eee00000
00000eee0000tttttttttttttttttttttttttttt00eee00000
00000eee0000wttttttttttttttttttttttttttw00eee00000
00000eee0000wttttttttttttttttttttttttttw00eee00000
00000eee0000wwwtwwwtwwwtwwwwtwwwtwwwtwww00eee00000
00000eee0000000iiiii0000000000000iiii00000eee00000
00000eee0000000000000000000000000000000000eee00000
00mmjmmmeeeeeeeeeeeeeeooolooooeeeeeeeeeeeemmjmmm00
00mjjjjmeeeeeeeeeeeeeeolllllloeeeeeeeeeeeemjjjjm00
00jjjjjmeeeeeeeeeeeeeeooolooooeeeeeeeeeeeejjjjjm00
00mjjjjj0000000000000000000000000000000000mjjjjj00
00mjjjjm0000000000000000000000000000000000mjjjjm00
00mmjmmm0000000000000000000000000000000000mmmjmm00
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
```
Front (looking from the front; the sky at the top):
```
............MMM.MMM.MMM.MMMM.MMM.MMM.MMM..........
............MMM.MMM.MMM.MMMM.MMM.MMM.MMM..........
............MMM.MMM.MMM.MMMM.MMM.MMM.MMM..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
..........MMKKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
..........MMKKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
..........MMKKKKKKKKKKKMMKKMKMKKKKKKKKKK..........
..........XXXKKKGGGNKKKMMKKMKMKKKNGGNKKK..........
..MMMMMM..XXXKKKGGGNKKKMMKKMKMKKKNGGGKKK..MMMMMM..
..MMMMMM..XXXKKKGGGNKKKZZZZZZZKKKNGGGKKK..MMMMMM..
..MMMMMM..XXXKKKGGGNKKKZZZZZZZKKKNGGGKKK..MMMMMM..
..LLLLLL..XXXKKKGGGNKKKZZZZZZZKKKNGGGKKK..LLLLLL..
..LLLLUL..XXKKKKNNNNKKKZZZZZZZKKKNNNNKKK..LLLLUL..
..LLLLUL..XXXKKKKKKKKKKZZZZZZZKKKKKKKKKK..LLLLUL..
..LLLLUL..XXXKKKKKKKKKKZZZZZZZKKKKKKKKKK..LLLLUL..
..LLLLLL..XXXKKKKKKKKKKZZZZZZZKKKKKKKKKK..LLLLLL..
..LLLLLL..XXXKKKKKKKKKKZZZZZZZKKKKKKKKKK..LLLLLL..
..LLLLLLAAAAAAAAAAAAAAANNNNNNNAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
```
Right side (looking from the right):
```
............MMM.MMM.MMM.MMMM.MMM.MMM.MMM..........
............MMM.MMM.MMM.MMMM.MMM.MMM.MMM..........
............MMM.MMM.MMM.MMMM.MMM.MMM.MMM..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..MMM.....
............KKKKKNGGNKKKNGGGNKKKGGGNKKKK..MMM.....
.....MMMMM..KKKKKNGGGKKKNGGGNKKKGGGNKKKK..MMMMMM..
.....MMMMM..KKKKKNGGGKKKNGGGNKKKGGGNKKKK..MMMMMM..
.....MMMMM..KKKKKNGGGKKKNGGGNKKKGGGNKKKK..MMMMMM..
.....LLLLL..KKKKKNGGGKKKNGGGNKKKGGGNKKKK..LLLLLL..
.....LULLL..KKKKKNNNNKKKNNNNNKKKNNNNKKKK..LLLLUL..
.....LULLL..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..LLLLUL..
.....LULLL..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..LLLLUL..
.....LLLLL..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..LLLLLL..
.....LLLLL..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..LLLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
```
Cut at z=11 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
..................................................
..................................................
..LLLLLL..................................LLLLLL..
..LLLLLL..................................LLLLLL..
..LLLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLLL..
..LLLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....AAA..................................AAA.....
.....AAA..................................AAA.....
.....AAA.....KKKKNGGGKKKNGGGNKKKGGGNKKKK..AAA.....
.....AAA....KKKKKK..KKKKK...KKKK...KKKKK..AAA.....
.....AAA....NKKKKK..KKKKK...KKKK...KKKKK..AAA.....
.....AAA....G.........kkkkkk.........KKK..AAA.....
.....AAA....G.........kkkkkk.........KKK..AAA.....
.....AAA....GKK.......kkkkkk..........KK..AAA.....
.....AAA....KKK.......kkkkkk...........G..AAA.....
.....AAA....KKK.......kkkkkk...........G..AAA.....
.....AAA....KKK.......................KG..AAA.....
.....AAA....KKK......................KKK..AAA.....
.....AAA..XXKKK......................KKK..AAA.....
.....AAA..XXXKK......................KKK..AAA.....
.....AAA..XXXKK.......................KK..AAA.....
.....AAA..XXXKK........................G..AAA.....
.....AAA..XXXKK........................G..AAA.....
.....AAA..XXXKK........................G..AAA.....
.....AAA..XXXKK......................KKK..AAA.....
.....AAA..XXXKK......................KKK..AAA.....
.....AAA....KKK......................KKK..AAA.....
.....AAA....KKK......................KKK..AAA.....
.....AAA....KKK........................G..AAA.....
.....AAA....KKK........................G..AAA.....
.....AAA....KKK........................G..AAA.....
.....AAA....G........................KKK..AAA.....
.....AAA....G........................KKK..AAA.....
.....AAA....G......KKKNoooooooNKK....KKK..AAA.....
.....AAA....NKKK...KKKNoooooooNKKK..KKKK..AAA.....
.....AAA....KKKKGGGKKKNoooooooNKKKGGKKKK..AAA.....
.....AAA..................................AAA.....
.....AAA..................................AAA.....
...LLAAAAAAAAAAAAAAAAA........AAAAAAAAAAAAAAALL...
..LLLLLLAAAAAAAAAAAAAAA.......AAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAA.......AAAAAAAAAAAAALLLLL..
..LLLLLL..................................LLLLLL..
..LLLLLL..................................LLLLLL..
...LLLL....................................LLLL...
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
..LLLLLL..................................LLLLLL..
..LLLLLL..................................LLLLLL..
..LLLLLL..................................LLLLLL..
..LLLLLL..................................LLLLLL..
..LLLLLL..................................LLLLLL..
..................................................
..................................................
.............KKKKNGGGKKKNGGGNKKKGGGNKKKK..........
............KKKKKK..KKKKK...KKKK...KKKKK..........
............NKKKKK..KKKKK...KKKK...KKKKK..........
............G........................KKK..........
............G........................KKK..........
............GKK.......................KK..........
............KKK........................G..........
............KKK........................G..........
............KKK.......................KG..........
............KKK......................KKK..........
..........XXKKK......................KKK..........
..........XXXKK......................KKK..........
..........XXXKK.......................KK..........
..........XXXKK........................G..........
..........XXXKK........................G..........
..........XXXKK........................G..........
..........XXXKK......................KKK..........
..........XXXKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
............KKK........................G..........
............KKK........................G..........
............KKK........................G..........
............G........................KKK..........
............G........................KKK..........
............G......KKKKKKKKKKKKKK....KKK..........
............NKKK...KKKKKKKKKKKKKKK..KKKK..........
............KKKKGGGKKKKKKKKKKKKKKKGGKKKK..........
..................................................
..................................................
...LLLL................ZZZZZZZ.............LLLL...
..LLLLLL..............ZUZZZZZZ............LLLLLL..
..LLLLLL..............ZZZZZZZZ............LLLLLL..
..LLLLLL..................................LLLLLL..
..LLLLLL..................................LLLLLL..
...LLLL....................................LLLL...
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
EEELLMMMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEMMLLMEE   00mmjmmm0000000000000000000000000000000000mmmjmm00
EEELLLLLEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLLLMEE   00mjjjjj0000000000000000000000000000000000mjjjjm00
EEELLLLLEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLLLEEE   00mjjjjmeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeemjjjjm00
EEELLLLMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLLEE   00jjjjjmeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeejjjjjj00
EEELLLLMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLMEE   00mmjmmmeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeemmjmmm00
EEEEEAAAcccccccccccccccccccccccccccccccccccAAEEEEE   00000eee0000000000000000000000000000000000eee00000
EEEEEAAAcccccccccccccccccccccccccccccccccccAAEEEEE   00000eee0000000000000000000000000000000000eee00000
EEEEEAAAcccccccccNNNNcccNNNNKccMNNNMcccccccAAEEEEE   00000eee0000wwwtwwwtwwwtwwwwtwwwtwwwtwww00eee00000
EEEEEAAAcccccKKKKKKKKKKKKKKKKKKKKKKKKKKKcccAAEEEEE   00000eee0000wttttttttttttttttttttttttttw00eee00000
EEEEEAAAcccccKKKKKKKKKKKKKKKKKKKKKKKKKKKcccAAEEEEE   00000eee0000wttttttttttttttttttttttttttw00eee00000
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   00000eee0000tttttttttttttttttttttttttttt00eee00000
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   00000eee0000wttttttttttttttttttttttttttw00eee00000
EEEEEAAAccccMKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   00000eee00ppwttttttttttttttttttttttttttwi0eee00000
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   00000eee00pnwttttttttttttttttttttttttttwi0eee00000
EEEEEAAAccXXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   00000eee00pntttttttttttttttttttttttttttti0eee00000
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   00000eee00pnwttttttttttttttttttttttttttwi0eee00000
EEEEEAAAccXXXKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   00000eee00nnwttttttttttttttttttttttttttw00eee00000
EEEEEAAAccXXXKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   00000eee00pnwttttttttttttttttttttttttttw00eee00000
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   00000eee00pntttttttttttttttttttttttttttt00eee00000
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   00000eee00ppwttttttttttttttttttttttttttwi0eee00000
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   00000eee0000wttttttttttttttttttttttttttwi0eee00000
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   00000eee0000wttttttttttttttttttttttttttwi0eee00000
EEEEEAAAccccMKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   00000eee0000wttttttttttttttttttttttttttwi0eee00000
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   00000eee0000tttttttttttttttttttttttttttti0eee00000
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   00000eee0000wttttttttttttttttttttttttttw00eee00000
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   00000eee0000wttttttttttttttttttttttttttw00eee00000
EEEEEAAAccccMKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   00000eee0000wttttttttttttttttttttttttttwi0eee00000
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   00000eee0000tttttttttttttttttttttttttttti0eee00000
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   00000eee0000wttttttttttttttttttttttttttwi0eee00000
EEEEEAAAccccMKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   00000eee0000wttttttttttttttttttttttttttwi0eee00000
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   00000eee0000wttttttttttttttttttttttttttwi0eee00000
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   00000eee0000tttttttttttttttttttttttttttt00eee00000
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRKKKcccAAEEEEE   00000eee0000wttttttttttttttttttttttttttw00eee00000
EEEEEAAAccccMKKKKKKKKKKKKKKKKKKKKKKKKKKKcccAAEEEEE   00000eee0000wttttttttttttttttttttttttttw00eee00000
EEEEEAAAcccccKKKKKKKKKKKKKKKKKKKKKKKKKKMcccAAEEEEE   00000eee0000wwwtwwwtwwwtwwwwtwwwtwwwtwww00eee00000
EEEEEAAAccccccccNNNccccnnnnnnncccNNNNccccccAAEEEEE   00000eee0000000iiiii0000000000000iiii00000eee00000
EEEEEAAAcccccccccccccccnnnnnnncccccccccccccAAEEEEE   00000eee0000000000000000000000000000000000eee00000
EEEEEAAAcccccccccccccccnnnnnnnccccccccccccAAAEEEEE   00mmmjmmeeeeeeeeeeeeeeooooloooeeeeeeeeeeeemmjmmm00
EEELLLLAAAAAAAAAAAAAAAAZZZZZZZAAAAAAAAAAAAALLLLMEE   00mjjjjmeeeeeeeeeeeeeeolllllloeeeeeeeeeeeemjjjjm00
EEELLLLLAAAAAAAAAAAAAAAZZZZZZMAAAAAAAAAAAAALLLLMEE   00jjjjjjeeeeeeeeeeeeeeooooloooeeeeeeeeeeeemjjjjm00
EEELLLLMEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEELLLLLEE   00mjjjjm0000000000000000000000000000000000jjjjjj00
EEELLLLMEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEELLLLEEE   00mjjjjm0000000000000000000000000000000000mjjjjm00
EEEMMLEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEMMLEEEE   00mmmjmm0000000000000000000000000000000000mmmjmm00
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
EEEEEMLLMMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEMMLLM   00000mjmmm00000000000000000000000000000000000mmmjm
EEEEELLLLLEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLLLL   00000jjjjj00000000000000000000000000000000000jjjjj
EEEEELLLLLEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLLLL   00000mjjjmeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeemjjjj
EEEEEMLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMLLLL   00000mjjjmeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeemjjjj
EEEEEMLLLMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMLLLL   00000mjmmmeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeemmmjm
EEEEEEEEAAcccccccccccccccccccccccccccccccccccAAAEE   0000000eee00000000000000000000000000000000000eee00
EEEEEEEEAAcccccccccccccccccccccccccccccccccccAAAEE   0000000eee00000000000000000000000000000000000eee00
EEEEEEEEAAcccccccNNNNcccNNNNKccMNNNMcccccccccAAAEE   0000000eee00wwwtwwwtwwwtwwwwtwwwtwwwtwww00000eee00
EEEEEEEEAAcccKKKKKKKKKKKKKKKKKKKKKKKKKKKcccccAAAEE   0000000eee00wttttttttttttttttttttttttttw00000eee00
EEEEEEEEAAcccKKKKKKKKKKKKKKKKKKKKKKKKKKKNccccAAAEE   0000000eee00wttttttttttttttttttttttttttwi0000eee00
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   0000000eee00tttttttttttttttttttttttttttti0000eee00
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   0000000eee00wttttttttttttttttttttttttttwi0000eee00
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   0000000eee00wttttttttttttttttttttttttttwi0000eee00
EEEEEEEEAAccMKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   0000000eee00wttttttttttttttttttttttttttw00000eee00
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   0000000eee00tttttttttttttttttttttttttttt00000eee00
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   0000000eee00wttttttttttttttttttttttttttw00000eee00
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   0000000eee00wttttttttttttttttttttttttttwi0000eee00
EEEEEEEEAAccMKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   0000000eee00wttttttttttttttttttttttttttwi0000eee00
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   0000000eee00tttttttttttttttttttttttttttti0000eee00
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   0000000eee00wttttttttttttttttttttttttttwi0000eee00
EEEEEEEEAAccMKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   0000000eee00wttttttttttttttttttttttttttw00000eee00
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   0000000eee00wttttttttttttttttttttttttttw00000eee00
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   0000000eee00ttttttttttttttttttttttttttttnpp00eee00
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKXXMccAAAEE   0000000eee00wttttttttttttttttttttttttttwnnp00eee00
EEEEEEEEAAccMKKRRRRRRRRRRRRRRRRRRRRRRRKKXXcccAAAEE   0000000eee00wttttttttttttttttttttttttttwnnp00eee00
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKXXMccAAAEE   0000000eee00wttttttttttttttttttttttttttwnnp00eee00
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKXXXccAAAEE   0000000eee00ttttttttttttttttttttttttttttnnn00eee00
EEEEEEEEAAccMKKRRRRRRRRRRRRRRRRRRRRRRRKKXXcccAAAEE   0000000eee00wttttttttttttttttttttttttttwnnp00eee00
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKXXMccAAAEE   0000000eee00wttttttttttttttttttttttttttwnnp00eee00
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKXXMccAAAEE   0000000eee00wttttttttttttttttttttttttttwnpp00eee00
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   0000000eee00tttttttttttttttttttttttttttt00000eee00
EEEEEEEEAAccMKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   0000000eee00wttttttttttttttttttttttttttw00000eee00
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   0000000eee00wttttttttttttttttttttttttttw00000eee00
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   0000000eee00wttttttttttttttttttttttttttw00000eee00
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   0000000eee00tttttttttttttttttttttttttttt00000eee00
EEEEEEEEAAcccKKKKKKKKKKKKKKKKKKKKKKKKKKKcccccAAAEE   0000000eee00wttttttttttttttttttttttttttw00000eee00
EEEEEEEEAAcccKKKKKKKKKKKKKKKKKKKKKKKKKKKcccccAAAEE   0000000eee00wttttttttttttttttttttttttttw00000eee00
EEEEEEEEAAcccMMKNMMKcMMKnMnMKnMMKNMMKcMMcccccAAAEE   0000000eee00wwwtwwwtwwwtwwwwtwwwtwwwtwww00000eee00
EEEEEEEEAAcccccccccccccnnnnnnncccccccccccccccAAAEE   0000000eee00000000000000000000000000000000000eee00
EEEEEEEEAAcccccccccccccnnnnnnncccccccccccccccAAAEE   0000000eee00000000000000000000000000000000000eee00
EEEEEMMLLMAAAAAAAAAAAAAMMZZMZMAAAAAAAAAAAAAAAMMLLM   00000mmmjmeeeeeeeeeeeeooolooooeeeeeeeeeeeeeeemmmjm
EEEEEMLLLLAAAAAAAAAAAAAZZZZZZZAAAAAAAAAAAAAAAMLLLL   00000mjjjmeeeeeeeeeeeeolllllloeeeeeeeeeeeeeeemjjjj
EEEEELLLLLAAAAAAAAAAAAAMrMZrMMAAAAAAAAAAAAAAALLLLL   00000mjjjmeeeeeeeeeeeeooooloooeeeeeeeeeeeeeeemjjjj
EEEEELLLLLEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEELLLLL   00000jjjjj00000000000000000000000000000000000jjjjj
EEEEEMLLLLEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEMLLLL   00000mjjjm00000000000000000000000000000000000mjjjj
```
How much the plans of the seeds differ: 0.31 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 100×100×80, 196 nodi, 682 passi, finito in 392 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Honey, E=terra (marcatore), h=pavimento del mastio, w=muro del mastio, v=torretta, c=cortile, W=cinta, t=torre, d=porta del mastio, n=selciato, G=vetro, r=strada, m=segno, e=pavimento sopra la cantina, s=zona della scala, g=torre di porta, f=assito, F=solaio, R=terrazza, K=pietra del mastio, A=pietra della cinta, L=pietra delle torri, Z=pietra della porta, X=pietra della torretta, O=porta, o=assi della porta, N=cornice, T=scala, k=gradini, M=merli, U=feritoia, #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), #93=? (marcatore), #94=? (marcatore), #95=? (marcatore), #96=? (marcatore), #97=? (marcatore).
Alla fine: K 56367, A 40800, L 16832, X 3870, E 3550, k 2720, o 2130, f 2025, R 2025, F 1865, M 1674, c 1375, N 1267, G 1240, Z 1161, U 912, n 150, r 150, O 120.
  #3 map scala 1/5 1/5 1: ×1, 400 celle x0-19 y0-19 z0-79, passi 1
#5-30 all×18, one×2, prl×1: 330 celle x1-18 y2-19 z0, passi 2-37
   #34 map scala 5 5 1: ×1, 10000 celle x0-99 y0-99 z0-79, passi 38
#36-37 all×2: 37000 celle x25-79 y25-79 z0-20, passi 39-58
   #38 all . w → w K passi=20: ×20, 37000 celle x25-79 y25-79 z20-40, passi 59-78, w→K 18500, .→w 18500
   #39 all . w → w U passi=12: ×12, 22200 celle x25-79 y25-79 z40-52, passi 79-90, w→U 11100, .→w 11100
#40-46 all×5, prl×2: 39250 celle x25-79 y25-79 z0-65, passi 91-172
   #47 all . h → h . (+1) passi=31: ×31, 113150 celle x30-74 y30-74 z1-32, passi 173-203, h→. 35650, .→h 35650, e→. 20925, .→e 20925
     r1 . h → h . ×35650; r2 . e → e . ×20925
#48-49 all×2: 16050 celle x30-74 y30-74 z2-33, passi 204-234
   #50 all . h → h . (+2) passi=32: ×32, 129600 celle x30-74 y30-74 z33-65, passi 235-266, h→. 36800, .→h 36800, e→. 21600, .→e 21600, +2
     r1 . h → h . ×36800; r2 . e → e . ×21600; r3 . s → s . ×6400
   #51 prl h → R (+2): ×1, 2025 celle x30-74 y30-74 z65, passi 267, h→R 1150, e→R 675, s→R 200
     r1 h → R ×1150; r2 e → R ×675; r3 s → R ×200
   #52 all . W → W * passi=31: ×31, 39525 celle x10-89 y15-89 z1-31, passi 268-298, .→W 39525
   #53 prl W → A: ×1, 40800 celle x10-89 y15-89 z0-31, passi 299, W→A 40800
#54-55 all×1, prl×1: 34800 celle x5-94 y10-94 z0-43, passi 300-343
#56-77 all×5, prl×3: 30996 celle x20-80 y24-89 z0-51, passi 344-445
#78-101 prl×11, all×11: 32376 celle x24-80 y24-80 z8-51, passi 446-525
#107-196 all×20, prl×6: 23209 celle x5-94 y10-94 z0-71, passi 526-679
Senza effetto (non hanno mai cambiato una cella):
#7 prl h/E → */h passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#14 all cEEEEEEEE → *ccc***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#15 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#19 all WEEEEE → *x**** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#24 all nnn/ccc → ***/nnn: le celle cercate c'erano, ma mai disposte come nel pattern
#31 one WWWWWWW/ccccccc/ccccccc/ccccccc → *******/bbbbbbb/bbbbbbb/******* passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#32 one ccccc/ccccc/ccccc → *****/**Q**/***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#35 all e . → * D: le celle cercate c'erano, ma mai disposte come nel pattern
#62 all . b → b * passi=15: in quel momento nella griglia non c'erano celle "b"
#63 all . b → Y * passi=1: in quel momento nella griglia non c'erano celle "b"
#64 all . Q → Q * passi=3: in quel momento nella griglia non c'erano celle "Q"
#65 prl Q → P: in quel momento nella griglia non c'erano celle "Q"
… e altri 80
Improve it: answer with the whole program.

The program you wrote:
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwvcWtdnGrmxbQes" symmetry="()">
    <rule in="E" out="E"/><rule in="H" out="H"/>
    <sequence symmetry="(xy)">
      <all in="E/[Hh]" out="h/*" symmetry="()" steps="4"/>
      <all in="[Hh]/E" out="*/h" symmetry="()" steps="4"/>
      <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
      <all in="[Hh]E" out="*h" symmetry="(x)" steps="4"/>
      <all in="hE" out="*w"/>
      <all in="wE/*w" out="*w/**"/>
      <one in="Ew/Ew/Ew/Ew/Ew" out="**/v*/v*/v*/**" symmetry="(x)" steps="1"/>
      <all in="[wv]E" out="*c" steps="1"/><all in="cE/*c" out="*c/**"/>
      <all in="cEEEEEEEE" out="*ccc*****" steps="1"/><all in="cE/*c" out="*c/**"/>
      <all in="cE" out="*W" steps="1"/><all in="WE/*W" out="*W/**"/>
      <all in="EE/EW" out="tt/tt"/>
      <all in="WEEEEE" out="*x****" steps="1"/>
      <all in="hHh/hhh" out="***/mmm" symmetry="()" steps="1"/>
      <all in="m/h" out="*/m" symmetry="()"/>
      <all in="mmm/www" out="***/ddd" symmetry="()"/>
      <all in="ddd/ccc" out="***/nnn" symmetry="()"/>
      <all in="nnn/ccc" out="***/nnn" symmetry="()"/>
      <all in="nnn/WWW" out="***/GGG" symmetry="()"/>
      <all in="GGG/[Ex][Ex][Ex]" out="***/rrr" symmetry="()"/>
      <all in="rrr/[Ex][Ex][Ex]" out="***/rrr" symmetry="()"/>
      <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>
      <all in="w/h/h/h/h/h/h" out="*/*/*/*/e/e/e" symmetry="()"/>
      <one in="wwwwwww/whhhhhh/whhhhhh" out="*******/***ssss/***ssss" symmetry="()" steps="1"/>
      <one in="WWWWWWW/ccccccc/ccccccc/ccccccc" out="*******/bbbbbbb/bbbbbbb/*******" steps="1"/>
      <one in="ccccc/ccccc/ccccc" out="*****/**Q**/*****" steps="1"/>
    </sequence>
    <map scale="5 5 1" values="BEhweswdvcnWtgrxbQfFRKALZXYPOoNTkMUGDVq#90#91#92#93#94#20#21" symmetry="()">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="e" out="eeeee/eeeee/eeeee/eeeee/eeeee"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="W" out="WWWWW/WWWWW/WWWWW/WWWWW/WWWWW"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="G" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="x" out="xxxxx/xxxxx/xxxxx/xxxxx/xxxxx"/>
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="Q" out="ccccc/cQQQc/cQQQc/cQQQc/ccccc"/>
      <all><rule in="e B" out="* D"/><rule in="e E" out="* D"/></all>
      <all in="B w" out="w K" steps="8"/><all in="B w" out="w U" steps="12"/>
      <all in="B w" out="w K" steps="20"/><all in="B w" out="w U" steps="12"/>
      <all in="B w" out="w K" steps="13"/><prl in="w" out="K"/>
      <all in="B d" out="d O" steps="1"/><all in="B d" out="d K" steps="64"/><prl in="d" out="K"/>
      <all steps="1"><rule in="B h" out="h f"/><rule in="B e" out="e f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all steps="31"><rule in="B h" out="h B"/><rule in="B e" out="e B"/></all>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B e" out="e F"/><rule in="B s" out="s F"/></all>
      <all steps="32"><rule in="B h" out="h B"/><rule in="B e" out="e B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="h" out="R"/><rule in="e" out="R"/><rule in="s" out="R"/></prl>
      <all in="B W" out="W *" steps="31"/><prl in="W" out="A"/>
      <all in="B t" out="t *" steps="43"/><prl in="t" out="L"/>
      <all in="B v" out="v *" steps="51"/><prl in="v" out="X"/>
      <all in="B g" out="g n" steps="1"/><all in="B g" out="g B" steps="30"/>
      <all in="B g" out="g Z" steps="16"/><prl in="g" out="Z"/>
      <all in="B b" out="b *" steps="15"/><all in="B b" out="Y *" steps="1"/>
      <all in="B Q" out="Q *" steps="3"/><prl in="Q" out="P"/>
      <one in="B B R" out="* q *" steps="1" symmetry="()"/><all in="B q" out="q *" steps="14"/>
      <import file="part-window"/>
      <prl in="U" out="K"/>
      <import file="part-door"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>
      <import file="part-cellar"/>
      <import file="part-stair"/>
    </map>
  </map>
  <union symbol="+" values="KALZX"/>
  <union symbol="=" values="fF"/>
  <union symbol="%" values="ALZX"/>
  <color symbol="E" hidden="True" name="terra"/>
  <color symbol="h" value="8a6f4e" name="pavimento del mastio"/>
  <color symbol="e" value="8a6f4e" name="pavimento sopra la cantina"/>
  <color symbol="s" value="8a6f4e" name="zona della scala"/>
  <color symbol="w" value="9c8f7e" name="muro del mastio"/>
  <color symbol="v" value="7a8590" name="torretta"/>
  <color symbol="d" value="6b4226" name="porta del mastio"/>
  <color symbol="m" value="8a6f4e" name="segno"/>
  <color symbol="t" value="6a645c" name="torre"/>
  <color symbol="g" value="4f4a45" name="torre di porta"/>
  <color symbol="c" value="b9a77a" name="cortile" area="courtyard"/>
  <color symbol="n" value="d2c9b2" name="selciato"/>
  <color symbol="r" value="a39070" name="strada"/>
  <color symbol="x" value="5b88a8" name="fossato"/>
  <color symbol="W" value="c4bfb4" name="cinta"/>
  <color symbol="f" value="8a6f4e" name="assito" area="keep"/>
  <color symbol="F" value="7a7268" name="solaio"/>
  <color symbol="R" value="5e5850" name="terrazza"/>
  <color symbol="K" value="a8957a" name="pietra del mastio"/>
  <color symbol="A" value="c4bfb4" name="pietra della cinta"/>
  <color symbol="L" value="6a645c" name="pietra delle torri"/>
  <color symbol="Z" value="4f4a45" name="pietra della porta"/>
  <color symbol="X" value="7a8590" name="pietra della torretta"/>
  <color symbol="b" value="c8b38a" name="muro della caserma" area="barracks"/>
  <color symbol="Y" value="a0412d" name="tegole"/>
  <color symbol="q" value="b8322a" name="asta dello stendardo"/>
  <color symbol="Q" value="8c8c8c" name="pozzo"/>
  <color symbol="P" value="8c8c8c" name="pietra del pozzo"/>
  <color symbol="O" value="6b4226" name="porta"/>
  <color symbol="o" value="3b2414" name="assi della porta"/>
  <color symbol="N" value="e8dcc0" name="arco di pietra"/>
  <color symbol="T" value="7b5a3a" name="scala"/>
  <color symbol="k" value="b0a690" name="gradini"/>
  <color symbol="M" value="e2e0d6" name="merli"/>
  <color symbol="U" value="141010" name="feritoia"/>
  <color symbol="G" value="9fc4d8" name="vetro"/>
  <color symbol="D" value="4d4036" name="pavimento della cantina"/>
  <color symbol="V" value="5c5650" name="muro della cantina"/>
  <color symbol="#20" hidden="True" name="porta aperta"/>
  <color symbol="#21" hidden="True" name="assi aperte"/>
  <action name="open" label="Apri la porta"><all><rule in="O" out="#20"/><rule in="o" out="#21"/></all></action>
  <action name="close" label="Chiudi la porta"><all><rule in="#20" out="O"/><rule in="#21" out="o"/></all></action>
</sequence>
It does not pass: taglia Grande, seme 1: cantina: dalla porta non si scende in cantina — the cellar under the ground: something there, every floor down there reached from the ground floor, a body going down to it on foot from the door
What the game made of it, in text:
### Seed 1 at large: grid 100×100×100, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terra, c cortile, n selciato, G vetro, r strada, f assito, F solaio, R terrazza, K pietra del mastio, A pietra della cinta, L pietra delle torri, Z pietra della porta, X pietra della torretta, O porta, o assi della porta, N arco di pietra, k gradini, M merli, U feritoia, D pavimento della cantina, V muro della cantina, q asta dello stendardo
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEELLMMMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLMMMEE
EEELLLLMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLLLMEE
EEELLLLMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLLLEEE
EEELLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLLEE
EEELLLLMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLMEE
EEEEEAAAcccccccccccccccccccccccccccccccccccAAEEEEE
EEEEEAAAcccccccccccccccccccccccccccccccccccAAEEEEE
EEEEEAAAcccccccccNNNNcccNNNNKccMNNNMcccccccAAEEEEE
EEEEEAAAcccccKKKKKKKKKKKKKKKKKKKKKKKKKKKcccAAEEEEE
EEEEEAAAccccNKKKKKKKKKKKKKKKKKKKKKKKKKKKcccAAEEEEE
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccccMKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAccXXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAccXXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAccXXXKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAccccMKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRKKKcccAAEEEEE
EEEEEAAAccccMKKKKKKKKKKKKKKKKKKKKKKKKKKKcccAAEEEEE
EEEEEAAAcccccKKKKKKKKKKKKKKKKKKKKKKKKKKMcccAAEEEEE
EEEEEAAAccccccccNNNccccnnnnnnncccNNNNccccccAAEEEEE
EEEEEAAAcccccccccccccccnnnnnnncccccccccccccAAEEEEE
EEEEEAAAcccccccccccccccnnnnnnnccccccccccccAAAEEEEE
EEELLLLAAAAAAAAAAAAAAAAZZZZZZZAAAAAAAAAAAAALLLLEEE
EEELLLLLAAAAAAAAAAAAAAAZZZZZZMAAAAAAAAAAAAALLLLLEE
EEELLLLMEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEELLLLMEE
EEELLLLMEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEELLLLMEE
EEEMMLEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEELMMEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
77777777777777777777777777777777777777777777777777
77777777777777777777777777777777777777777777777777
77777777777777777777777777777777777777777777777777
77777777777777777777777777777777777777777777777777
77777777777777777777777777777777777777777777777777
77oomooo7777777777777777777777777777777777oomooo77
77ommmmo7777777777777777777777777777777777ommmmo77
77ommmmoiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiommmmo77
77mmmmmmiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiimmmmmm77
77ooomooiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiioomooo77
77777iii7777777777777777777777777777777777iii77777
77777iii7777777777777777777777777777777777iii77777
77777iii7777wwwuwwwuwwwuwwwwuwwwuwwwuwww77iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
77777iii7777uuuuuuuuuuuuuuuuuuuuuuuuuuuu77iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
77777iii7777uuuuuuuuuuuuuuuuuuuuuuuuuuuul7iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
77777iii77rrwuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
77777iii77rpuuuuuuuuuuuuuuuuuuuuuuuuuuuu77iii77777
77777iii77rpwuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
77777iii77ppwuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
77777iii77rpwuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
77777iii77rpwuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
77777iii77rpuuuuuuuuuuuuuuuuuuuuuuuuuuuul7iii77777
77777iii77rrwuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
77777iii7777uuuuuuuuuuuuuuuuuuuuuuuuuuuul7iii77777
77777iii7777wuuuuuuuuuuuuzuuuuuuuuuuuuuwl7iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
77777iii7777uuuuuuuuuuuuuuuuuuuuuuuuuuuu77iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
77777iii7777wwwuwwwuwwwuwwwwuwwwuwwwuwww77iii77777
77777iii7777777lllll7777777777777llll77777iii77777
77777iii7777777777777777777777777777777777iii77777
77oomoooiiiiiiiiiiiiiiqqqqoqqqiiiiiiiiiiiiooomoo77
77ommmmoiiiiiiiiiiiiiiqooooooqiiiiiiiiiiiiommmmo77
77ommmmmiiiiiiiiiiiiiiqqqqoqqqiiiiiiiiiiiimmmmmm77
77mmmmmo7777777777777777777777777777777777ommmmo77
77ommmmo7777777777777777777777777777777777ommmmo77
77ooomoo7777777777777777777777777777777777oomooo77
77777777777777777777777777777777777777777777777777
77777777777777777777777777777777777777777777777777
```
Front (looking from the front; the sky at the top):
```
.........................q........................
.........................q........................
.........................q........................
.........................q........................
............MMM.MMM.MMM.MMMM.MMM.MMM.MMM..........
............MMM.MMM.MMM.MMMM.MMM.MMM.MMM..........
............MMM.MMM.MMM.MMMM.MMM.MMM.MMM..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
..........MMKKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
..........MMKKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
..........MMKKKKKKKKKKKMKMKKMMKKKKKKKKKK..........
..........XXXKKKGGGNKKKMKMKKMMKKKNGGNKKK..........
..MMMMMM..XXXKKKGGGNKKKMKMKKMMKKKNGGGKKK..MMMMMM..
..MMMMMM..XXXKKKGGGNKKKZZZZZZZKKKNGGGKKK..MMMMMM..
..MMMMMM..XXXKKKGGGNKKKZZZZZZZKKKNGGGKKK..MMMMMM..
..LLLLLL..XXXKKKGGGNKKKZZZZZZZKKKNGGGKKK..LLLLLL..
..LLLLUL..XXKKKKNNNNKKKZZZZZZZKKKNNNNKKK..LLLLUL..
..LLLLUL..XXXKKKKKKKKKKZZZZZZZKKKKKKKKKK..LLLLUL..
..LLLLUL..XXXKKKKKKKKKKZZZZZZZKKKKKKKKKK..LLLLUL..
..LLLLLL..XXXKKKKKKKKKKZZZZZZZKKKKKKKKKK..LLLLLL..
..LLLLLL..XXXKKKKKKKKKKZZZZZZZKKKKKKKKKK..LLLLLL..
..LLLLLLAAAAAAAAAAAAAAANNNNNNNAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAoooooooAAAAAAAAAAAAALLLLL..
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
...............VVVVVVVVVVVVVVVVVVVVVVV............
...............VVVVVVVVVVVVVVVVVVVVVVV............
...............VVVVVVVVVVVVVVVVVVVVVVV............
...............VVVVVVVVVVVVVVVVVVVVVVV............
...............VVVVVVVVVVVVVVVVVVVVVVV............
...............VVVVVVVVVVVVVVVVVVVVVVV............
...............VVVVVVVVVVVVVVVVVVVVVVV............
...............VVVVVVVVVVVVVVVVVVVVVVV............
...............VVVVVVVVVVVVVVVVVVVVVVV............
...............DDDDDDDDDDDDDDDDDDDDDDD............
```
Right side (looking from the right):
```
.................................q................
.................................q................
.................................q................
.................................q................
............MMM.MMM.MMM.MMMM.MMM.qMM.MMM..........
............MMM.MMM.MMM.MMMM.MMM.qMM.MMM..........
............MMM.MMM.MMM.MMMM.MMM.qMM.MMM..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..MMM.....
............KKKKKNGGNKKKNGGGNKKKGGGNKKKK..MMM.....
.....MMM.M..KKKKKNGGGKKKNGGGNKKKGGGNKKKK..MMMMMM..
.....MMM.M..KKKKKNGGGKKKNGGGNKKKGGGNKKKK..MMZMMM..
.....MMM.M..KKKKKNGGGKKKNGGGNKKKGGGNKKKK..MMZMMM..
.....LLLLL..KKKKKNGGGKKKNGGGNKKKGGGNKKKK..LLLLLL..
.....LULLL..KKKKKNNNNKKKNNNNNKKKNNNNKKKK..LLLLUL..
.....LULLL..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..LLLLUL..
.....LULLL..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..LLLLUL..
.....LLLLL..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..LLLLLL..
.....LLLLL..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..LLLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....LLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
......................VVVVVVVV....................
......................VVVVVVVV....................
......................VVVVVVVV....................
......................VVVVVVVV....................
......................VVVVVVVV....................
......................VVVVVVVV....................
......................VVVVVVVV....................
......................VVVVVVVV....................
......................VVVVVVVV....................
......................DDDDDDDD....................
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
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
...............VVVVVVVVVVVVVVVVVVVVVV.............
...............VVVVVVVVVVVVVVVVVVVVVVV............
...............V..........kkkkkkkk..VV............
...............V..........kkkkkkkk..VV............
...............V..........kkkkkkkk..VV............
...............V..........kkkkkkkk..VV............
...............V..........kkkkkkkk..VV............
...............VVVVVVVVVVVVVVVVVVVVVVV............
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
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
Cut at z=43 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
..................................................
..................................................
..LLLLLL..................................LLLLLL..
..LLLLLL..................................LLLLLL..
..LLLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLLL..
..LLLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL..
.....AAA..................................AAA.....
.....AAA..................................AAA.....
.....AAA.....KKKKKKKKKKKKKKKKKKKKKKKKKKK..AAA.....
.....AAA....KKKKKKKKKKKKKKKKKKKKKKKKKKKK..AAA.....
.....AAA....KKKKKKKKKKKKKKKKKKKKKKKKKKKK..AAA.....
.....AAA....KKK..........kkk.........KKK..AAA.....
.....AAA....KKK..........kkk.........KKK..AAA.....
.....AAA....KKK..........kkk.........KKK..AAA.....
.....AAA....KKK..........kkk.........KKK..AAA.....
.....AAA....KKK..........kkk.........KKK..AAA.....
.....AAA....KKK......................KKK..AAA.....
.....AAA....KKK......................KKK..AAA.....
.....AAA..XXKKK......................KKK..AAA.....
.....AAA..XXXKK......................KKK..AAA.....
.....AAA..XXXKK......................KKK..AAA.....
.....AAA..XXXKK......................KKK..AAA.....
.....AAA..XXXKK......................KKK..AAA.....
.....AAA..XXXKK......................KKK..AAA.....
.....AAA..XXXKK......................KKK..AAA.....
.....AAA..XXXKK......................KKK..AAA.....
.....AAA....KKK......................KKK..AAA.....
.....AAA....KKK......................KKK..AAA.....
.....AAA....KKK......................KKK..AAA.....
.....AAA....KKK......................KKK..AAA.....
.....AAA....KKK......................KKK..AAA.....
.....AAA....KKK......................KKK..AAA.....
.....AAA....KKK......................KKK..AAA.....
.....AAA....KKKKKKKKKKNoooooooNKKKKKKKKK..AAA.....
.....AAA....KKKKKKKKKKNoooooooNKKKKKKKKK..AAA.....
.....AAA....KKKKKKKKKKNoooooooNKKKKKKKKK..AAA.....
.....AAA..................................AAA.....
.....AAA..................................AAA.....
...LLAAAAAAAAAAAAAAAAA........AAAAAAAAAAAAAAALL...
..LLLLLLAAAAAAAAAAAAAAA.......AAAAAAAAAAAAALLLLL..
..LLLLLLAAAAAAAAAAAAAAA.......AAAAAAAAAAAAALLLLL..
..LLLLLL..................................LLLLLL..
..LLLLLL..................................LLLLLL..
...LLLL....................................LLLL...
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
.............KKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
..........M.KKK......................KKK..........
..........M.KKK......................KKK..........
..........M.KKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
..........M.KKK......................KKK..........
............KKK......................KKK..........
..........M.KKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
............KKK......................KKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
............KKKKKKKKKKKKKKKKKKKKKKKKKKKK..........
..................................................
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
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEELLMMMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLMMMEE   77oomooo7777777777777777777777777777777777oomooo77
EEELLLLLEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLLLMEE   77mmmmmm7777777777777777777777777777777777ommmmo77
EEELLLLLEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLLLEEE   77ommmmoiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiommmmo77
EEELLLLMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLLEE   77ommmmoiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiimmmmmm77
EEELLLLMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLMEE   77oomoooiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiooomoo77
EEEEEAAAcccccccccccccccccccccccccccccccccccAAEEEEE   77777iii7777777777777777777777777777777777iii77777
EEEEEAAAcccccccccccccccccccccccccccccccccccAAEEEEE   77777iii7777777777777777777777777777777777iii77777
EEEEEAAAcccccccccNNNNcccNNNNKccMNNNMcccccccAAEEEEE   77777iii7777wwwuwwwuwwwuwwwwuwwwuwwwuwww77iii77777
EEEEEAAAcccccKKKKKKKKKKKKKKKKKKKKKKKKKKKcccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
EEEEEAAAcccccKKKKKKKKKKKKKKKKKKKKKKKKKKKcccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   77777iii7777uuuuuuuuuuuuuuuuuuuuuuuuuuuu77iii77777
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
EEEEEAAAccccMKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   77777iii77rrwuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   77777iii77rpwuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
EEEEEAAAccXXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   77777iii77rpuuuuuuuuuuuuuuuuuuuuuuuuuuuul7iii77777
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   77777iii77rpwuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
EEEEEAAAccXXXKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   77777iii77ppwuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
EEEEEAAAccXXXKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   77777iii77rpwuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   77777iii77rpuuuuuuuuuuuuuuuuuuuuuuuuuuuu77iii77777
EEEEEAAAccMXXKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   77777iii77rrwuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   77777iii7777wuuuuuzuuuuuuuuuuuuuuuuuuuuwl7iii77777
EEEEEAAAccccMKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   77777iii7777uuuuuuuuuuuuuuuuuuuuuuuuuuuul7iii77777
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
EEEEEAAAccccMKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   77777iii7777uuuuuuuuuuuuuuuuuuuuuuuuuuuul7iii77777
EEEEEAAAcccccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
EEEEEAAAccccMKKRRRRRRRRRRRRRRRRRRRRRRRKKNccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7iii77777
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccAAEEEEE   77777iii7777uuuuuuuuuuuuuuuuuuuuuuuuuuuu77iii77777
EEEEEAAAccccNKKRRRRRRRRRRRRRRRRRRRRRRKKKcccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
EEEEEAAAccccMKKKKKKKKKKKKKKKKKKKKKKKKKKKcccAAEEEEE   77777iii7777wuuuuuuuuuuuuuuuuuuuuuuuuuuw77iii77777
EEEEEAAAcccccKKKKKKKKKKKKKKKKKKKKKKKKKKMcccAAEEEEE   77777iii7777wwwuwwwuwwwuwwwwuwwwuwwwuwww77iii77777
EEEEEAAAccccccccNNNccccnnnnnnncccNNNNccccccAAEEEEE   77777iii7777777lllll7777777777777llll77777iii77777
EEEEEAAAcccccccccccccccnnnnnnncccccccccccccAAEEEEE   77777iii7777777777777777777777777777777777iii77777
EEEEEAAAcccccccccccccccnnnnnnnccccccccccccAAAEEEEE   77ooomooiiiiiiiiiiiiiiqqqqoqqqiiiiiiiiiiiiooomoo77
EEELLLLAAAAAAAAAAAAAAAAZZZZZZZAAAAAAAAAAAAALLLLEEE   77ommmmoiiiiiiiiiiiiiiqooooooqiiiiiiiiiiiiommmmo77
EEELLLLLAAAAAAAAAAAAAAAZZZZZZMAAAAAAAAAAAAALLLLLEE   77ommmmmiiiiiiiiiiiiiiqqqqoqqqiiiiiiiiiiiiommmmm77
EEELLLLMEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEELLLLMEE   77mmmmmo7777777777777777777777777777777777mmmmmo77
EEELLLLMEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEELLLLMEE   77ommmmo7777777777777777777777777777777777ommmmo77
EEEMMLEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEELMMEEE   77ooomoo7777777777777777777777777777777777oomooo77
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
```
### Seed 3: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEEEEMMLLMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEMMLLM   77777ooomo77777777777777777777777777777777777ooomo
EEEEEMLLLLEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEMLLLL   77777ommmo77777777777777777777777777777777777ommmm
EEEEELLLLLEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEELLLLL   77777ommmoiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiommmm
EEEEELLLLLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALLLLL   77777mmmmmiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiimmmmm
EEEEEMLLLMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMLLLL   77777ooomoiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiooomo
EEEEEEEEAAcccccccccccccccccccccccccccccccccccAAAEE   7777777iii77777777777777777777777777777777777iii77
EEEEEEEEAAcccccccccccccccccccccccccccccccccccAAAEE   7777777iii77777777777777777777777777777777777iii77
EEEEEEEEAAcccccccNNNNcccNNNNKccMNNNMcccccccccAAAEE   7777777iii77wwwuwwwuwwwuwwwwuwwwuwwwuwww77777iii77
EEEEEEEEAAcccKKKKKKKKKKKKKKKKKKKKKKKKKKKcccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77777iii77
EEEEEEEEAAcccKKKKKKKKKKKKKKKKKKKKKKKKKKKNccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7777iii77
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   7777777iii77uuuuuuuuuuuuuuuuuuuuuzuuuuuul7777iii77
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7777iii77
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7777iii77
EEEEEEEEAAccMKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77777iii77
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   7777777iii77uuuuuuuuuuuuuuuuuuuuuuuuuuuu77777iii77
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77777iii77
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7777iii77
EEEEEEEEAAccMKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7777iii77
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   7777777iii77uuuuuuuuuuuuuuuuuuuuuuuuuuuul7777iii77
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKNccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7777iii77
EEEEEEEEAAccMKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77777iii77
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77777iii77
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   7777777iii77uuuuuuuuuuuuuuuuuuuuuuuuuuuuprr77iii77
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKXXMccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuwppr77iii77
EEEEEEEEAAccMKKRRRRRRRRRRRRRRRRRRRRRRRKKXXMccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuwppr77iii77
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKXXXccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuwppp77iii77
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKXXcccAAAEE   7777777iii77uuuuuuuuuuuuuuuuuuuuuuuuuuuuppr77iii77
EEEEEEEEAAccMKKRRRRRRRRRRRRRRRRRRRRRRRKKXXMccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuwppr77iii77
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKXXcccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuwppr77iii77
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKXXMccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuwprr77iii77
EEEEEEEEAAccNKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   7777777iii77uuuuuuuuuuuuuuuuuuuuuuuuuuuu77777iii77
EEEEEEEEAAccMKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77777iii77
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77777iii77
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77777iii77
EEEEEEEEAAcccKKRRRRRRRRRRRRRRRRRRRRRRRKKcccccAAAEE   7777777iii77uuuuuuuuuuuuuuuuuuuuuuuuuuuu77777iii77
EEEEEEEEAAcccKKKKKKKKKKKKKKKKKKKKKKKKKKKcccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77777iii77
EEEEEEEEAAcccKKKKKKKKKKKKKKKKKKKKKKKKKKKcccccAAAEE   7777777iii77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77777iii77
EEEEEEEEAAcccMMKNMMKcMMKnMnMKnMMKNMMKcMMcccccAAAEE   7777777iii77wwwuwwwuwwwuwwwwuwwwuwwwuwww77777iii77
EEEEEEEEAAcccccccccccccnnnnnnncccccccccccccccAAAEE   7777777iii77777777777777777777777777777777777iii77
EEEEEEEEAAcccccccccccccnnnnnnncccccccccccccccAAAEE   7777777iii77777777777777777777777777777777777iii77
EEEEEMLLMMAAAAAAAAAAAAAMMZZMZMAAAAAAAAAAAAAAAMMLLM   77777omoooiiiiiiiiiiiiqqqoqqqqiiiiiiiiiiiiiiiooomo
EEEEEMLLLLAAAAAAAAAAAAAZZZZZZZAAAAAAAAAAAAAAAMLLLL   77777ommmoiiiiiiiiiiiiqooooooqiiiiiiiiiiiiiiiommmm
EEEEELLLLLAAAAAAAAAAAAAMrMZrMMAAAAAAAAAAAAAAALLLLL   77777ommmoiiiiiiiiiiiiqqqqoqqqiiiiiiiiiiiiiiiommmm
EEEEELLLLLEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEELLLLL   77777mmmmm77777777777777777777777777777777777mmmmm
EEEEEMLLLLEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEMLLLL   77777ommmo77777777777777777777777777777777777ommmm
```
How much the plans of the seeds differ: 0.31 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 100×100×100, 198 nodi, 759 passi, finito in 430 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Honey, E=terra (marcatore), h=pavimento del mastio, w=muro del mastio, v=torretta, c=cortile, W=cinta, t=torre, d=porta del mastio, n=selciato, G=vetro, r=strada, m=segno, e=pavimento sopra la cantina, s=zona della scala, g=torre di porta, f=assito, F=solaio, R=terrazza, K=pietra del mastio, A=pietra della cinta, L=pietra delle torri, Z=pietra della porta, X=pietra della torretta, O=porta, o=assi della porta, N=arco di pietra, T=scala, k=gradini, M=merli, U=feritoia, D=pavimento della cantina, V=muro della cantina, q=asta dello stendardo, #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), #93=? (marcatore), #94=? (marcatore), #95=? (marcatore), #96=? (marcatore), #97=? (marcatore).
Alla fine: K 56367, A 40800, L 16934, k 5870, V 4256, X 3870, E 3550, o 2130, R 2025, F 1865, f 1825, M 1674, c 1375, N 1267, G 1240, Z 1161, U 810, D 675, n 150, r 150, O 120, q 14.
  #3 map scala 1/5 1/5 1: ×1, 400 celle x0-19 y0-19 z0-99, passi 1
#5-30 all×18, one×2, prl×1: 330 celle x1-18 y2-19 z20, passi 2-37
   #34 map scala 5 5 1: ×1, 10000 celle x0-99 y0-99 z0-99, passi 38
#35-37 all×3: 37675 celle x25-79 y25-79 z19-40, passi 39-59
   #38 all . w → w K passi=20: ×20, 37000 celle x25-79 y25-79 z40-60, passi 60-79, w→K 18500, .→w 18500
   #39 all . w → w U passi=12: ×12, 22200 celle x25-79 y25-79 z60-72, passi 80-91, w→U 11100, .→w 11100
#40-46 all×5, prl×2: 39250 celle x25-79 y25-79 z20-85, passi 92-173
   #47 all . h → h . (+1) passi=31: ×31, 113150 celle x30-74 y30-74 z21-52, passi 174-204, h→. 35650, .→h 35650, e→. 20925, .→e 20925
     r1 . h → h . ×35650; r2 . e → e . ×20925
#48-49 all×2: 16050 celle x30-74 y30-74 z22-53, passi 205-235
   #50 all . h → h . (+2) passi=32: ×32, 129600 celle x30-74 y30-74 z53-85, passi 236-267, h→. 36800, .→h 36800, e→. 21600, .→e 21600, +2
     r1 . h → h . ×36800; r2 . e → e . ×21600; r3 . s → s . ×6400
#51-52 prl×1, all×1: 41550 celle x10-89 y15-89 z21-85, passi 268-299
   #53 prl W → A: ×1, 40800 celle x10-89 y15-89 z20-51, passi 300, W→A 40800
#54-55 all×1, prl×1: 34800 celle x5-94 y10-94 z20-63, passi 301-344
#56-79 all×6, prl×3, one×1: 31010 celle x20-80 y24-89 z20-99, passi 345-460
#80-103 prl×11, all×11: 32376 celle x24-80 y24-80 z28-71, passi 461-540
#109-153 all×12, prl×2: 22602 celle x5-94 y10-94 z0-91, passi 541-615
#154-168 prl×7, one×1, all×6: 25681 celle x30-74 y45-59 z1-20, passi 616-657
#169-198 prl×5, all×9: 16549 celle x32-72 y30-57 z1-52, passi 658-756
Senza effetto (non hanno mai cambiato una cella):
#7 prl h/E → */h passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#14 all cEEEEEEEE → *ccc***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#15 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#19 all WEEEEE → *x**** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#24 all nnn/ccc → ***/nnn: le celle cercate c'erano, ma mai disposte come nel pattern
#31 one WWWWWWW/ccccccc/ccccccc/ccccccc → *******/bbbbbbb/bbbbbbb/******* passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#32 one ccccc/ccccc/ccccc → *****/**Q**/***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#62 all . b → b * passi=15: in quel momento nella griglia non c'erano celle "b"
#63 all . b → Y * passi=1: in quel momento nella griglia non c'erano celle "b"
#64 all . Q → Q * passi=3: in quel momento nella griglia non c'erano celle "Q"
#65 prl Q → P: in quel momento nella griglia non c'erano celle "Q"
#68 all S#92 → *S passi=22: in quel momento nella griglia non c'erano celle "S", ""
… e altri 63
Fix it and answer with the whole program.

## Risposta

```xml
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwvcWtdnGrmxbQes" symmetry="()">
    <rule in="E" out="E"/><rule in="H" out="H"/>
    <sequence symmetry="(xy)">
      <all in="E/[Hh]" out="h/*" symmetry="()" steps="4"/>
      <all in="[Hh]/E" out="*/h" symmetry="()" steps="4"/>
      <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
      <all in="[Hh]E" out="*h" symmetry="(x)" steps="5"/>
      <all in="hE" out="*w"/>
      <all in="wE/*w" out="*w/**"/>
      <one in="Ew/Ew/Ew/Ew/Ew" out="**/v*/v*/v*/**" symmetry="(x)" steps="1"/>
      <all in="[wv]E" out="*c" steps="1"/><all in="cE/*c" out="*c/**"/>
      <all in="cEEEEEEEE" out="*ccc*****" steps="1"/><all in="cE/*c" out="*c/**"/>
      <all in="cE" out="*W" steps="1"/><all in="WE/*W" out="*W/**"/>
      <all in="EE/EW" out="tt/tt"/>
      <all in="WEEEEE" out="*x****" steps="1"/>
      <all in="hHh/hhh" out="***/mmm" symmetry="()" steps="1"/>
      <all in="m/h" out="*/m" symmetry="()"/>
      <all in="mmm/www" out="***/ddd" symmetry="()"/>
      <all in="ddd/ccc" out="***/nnn" symmetry="()"/>
      <all in="nnn/ccc" out="***/nnn" symmetry="()"/>
      <all in="nnn/WWW" out="***/GGG" symmetry="()"/>
      <all in="GGG/[Ex][Ex][Ex]" out="***/rrr" symmetry="()"/>
      <all in="rrr/[Ex][Ex][Ex]" out="***/rrr" symmetry="()"/>
      <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>
      <all in="w/h/h/h/h/h/h" out="*/*/*/*/e/e/e" symmetry="()"/>
      <all in="we" out="*h" symmetry="(x)"/>
      <one in="wwwwwww/whhhhhh/whhhhhh" out="*******/***ssss/***ssss" symmetry="()" steps="1"/>
      <one in="WWWWWWW/ccccccc/ccccccc/ccccccc" out="*******/bbbbbbb/bbbbbbb/*******" steps="1"/>
      <one in="ccccc/ccccc/ccccc" out="*****/**Q**/*****" steps="1"/>
    </sequence>
    <map scale="5 5 1" values="BEhweswdvcnWtgrxbQfFRKALZXYPOoNTkMUGDVq#90#91#92#93#94#20#21" symmetry="()">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="e" out="eeeee/eeeee/eeeee/eeeee/eeeee"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="W" out="WWWWW/WWWWW/WWWWW/WWWWW/WWWWW"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="G" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="x" out="xxxxx/xxxxx/xxxxx/xxxxx/xxxxx"/>
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="Q" out="ccccc/cQQQc/cQQQc/cQQQc/ccccc"/>
      <all><rule in="e B" out="* D"/><rule in="e E" out="* D"/></all>
      <all in="B w" out="w K" steps="8"/><all in="B w" out="w U" steps="12"/>
      <all in="B w" out="w K" steps="20"/><all in="B w" out="w U" steps="12"/>
      <all in="B w" out="w K" steps="13"/><prl in="w" out="K"/>
      <all in="B d" out="d O" steps="1"/><all in="B d" out="d K" steps="64"/><prl in="d" out="K"/>
      <all steps="1"><rule in="B h" out="h f"/><rule in="B e" out="e f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all steps="31"><rule in="B h" out="h B"/><rule in="B e" out="e B"/></all>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B e" out="e F"/><rule in="B s" out="s F"/></all>
      <all steps="32"><rule in="B h" out="h B"/><rule in="B e" out="e B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="h" out="R"/><rule in="e" out="R"/><rule in="s" out="R"/></prl>
      <all in="B W" out="W *" steps="31"/><prl in="W" out="A"/>
      <all in="B t" out="t *" steps="43"/><prl in="t" out="L"/>
      <all in="B v" out="v *" steps="51"/><prl in="v" out="X"/>
      <all in="B g" out="g n" steps="1"/><all in="B g" out="g B" steps="30"/>
      <all in="B g" out="g Z" steps="16"/><prl in="g" out="Z"/>
      <all in="B b" out="b *" steps="15"/><all in="B b" out="Y *" steps="1"/>
      <all in="B Q" out="Q *" steps="3"/><prl in="Q" out="P"/>
      <one in="B B R" out="* q *" steps="1" symmetry="()"/><all in="B q" out="q *" steps="14"/>
      <import file="part-window"/>
      <prl in="U" out="K"/>
      <import file="part-door"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>
      <import file="part-cellar"/>
      <import file="part-stair"/>
    </map>
  </map>
  <union symbol="+" values="KALZX"/>
  <union symbol="=" values="fF"/>
  <union symbol="%" values="ALZX"/>
  <color symbol="E" hidden="True" name="terra"/>
  <color symbol="h" value="8a6f4e" name="pavimento del mastio"/>
  <color symbol="e" value="8a6f4e" name="pavimento sopra la cantina"/>
  <color symbol="s" value="8a6f4e" name="zona della scala"/>
  <color symbol="w" value="9c8f7e" name="muro del mastio"/>
  <color symbol="v" value="7a8590" name="torretta"/>
  <color symbol="d" value="6b4226" name="porta del mastio"/>
  <color symbol="m" value="8a6f4e" name="segno"/>
  <color symbol="t" value="6a645c" name="torre"/>
  <color symbol="g" value="4f4a45" name="torre di porta"/>
  <color symbol="c" value="b9a77a" name="cortile" area="courtyard"/>
  <color symbol="n" value="d2c9b2" name="selciato"/>
  <color symbol="r" value="a39070" name="strada"/>
  <color symbol="x" value="5b88a8" name="fossato"/>
  <color symbol="W" value="c4bfb4" name="cinta"/>
  <color symbol="f" value="8a6f4e" name="assito" area="keep"/>
  <color symbol="F" value="7a7268" name="solaio"/>
  <color symbol="R" value="5e5850" name="terrazza"/>
  <color symbol="K" value="a8957a" name="pietra del mastio"/>
  <color symbol="A" value="c4bfb4" name="pietra della cinta"/>
  <color symbol="L" value="6a645c" name="pietra delle torri"/>
  <color symbol="Z" value="4f4a45" name="pietra della porta"/>
  <color symbol="X" value="7a8590" name="pietra della torretta"/>
  <color symbol="b" value="c8b38a" name="muro della caserma" area="barracks"/>
  <color symbol="Y" value="a0412d" name="tegole"/>
  <color symbol="q" value="b8322a" name="asta dello stendardo"/>
  <color symbol="Q" value="8c8c8c" name="pozzo"/>
  <color symbol="P" value="8c8c8c" name="pietra del pozzo"/>
  <color symbol="O" value="6b4226" name="porta"/>
  <color symbol="o" value="3b2414" name="assi della porta"/>
  <color symbol="N" value="e8dcc0" name="arco di pietra"/>
  <color symbol="T" value="7b5a3a" name="scala"/>
  <color symbol="k" value="b0a690" name="gradini"/>
  <color symbol="M" value="e2e0d6" name="merli"/>
  <color symbol="U" value="141010" name="feritoia"/>
  <color symbol="G" value="9fc4d8" name="vetro"/>
  <color symbol="D" value="4d4036" name="pavimento della cantina"/>
  <color symbol="V" value="5c5650" name="muro della cantina"/>
  <color symbol="#20" hidden="True" name="porta aperta"/>
  <color symbol="#21" hidden="True" name="assi aperte"/>
  <action name="open" label="Apri la porta"><all><rule in="O" out="#20"/><rule in="o" out="#21"/></all></action>
  <action name="close" label="Chiudi la porta"><all><rule in="#20" out="O"/><rule in="#21" out="o"/></all></action>
</sequence>
```
