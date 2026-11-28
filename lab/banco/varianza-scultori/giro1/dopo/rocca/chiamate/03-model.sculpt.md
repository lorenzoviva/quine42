# model.sculpt · correzione · claude-opus-5-5 · 110 s · 39398 token d'ingresso (11886 in cache), 6729 d'uscita, 0 di ragionamento · $0.27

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

The program you wrote:
<!--
  Rocca di confine.
  Parts: the keep (mastio) h, two storeys and a terrace, inside its walls w, around H; the stair zone s along its back wall;
  the cellar band l under the keep's middle, two cells back from the front wall.
  The yard c around the keep; the curtain wall W, two cells thick, around the yard; towers t on its outer corners.
  The way out runs from H to the front (large y): the keep door d, the paving n, the gatehouse G through the ring, the road r.
  Seeds change: the keep's depth behind and in front, where the stair sits, where the barracks and the well go.
  Large: the keep in a thin yard, the ring, the corner towers, the gatehouse.
  Huge: a wide yard with barracks b against the ring and a well Q.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwcWtmdnGrsQbl">
    <rule in="E" out="E"/><rule in="H" out="H"/>

    <all in="E/[Hh]" out="h/*" symmetry="()" steps="2"/>
    <prl in="E/h" out="h/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="3"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="4"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <one in="wwwwwww/whhhhhh/whhhhhh" out="*******/***ssss/***ssss" symmetry="()" steps="1"/>

    <all in="wE" out="*c" steps="1"/><all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/><all in="cE/*c" out="*c/**"/>

    <all in="cE" out="*W"/><all in="WE/*W" out="*W/**"/>
    <all in="WE" out="*W" steps="1"/><all in="WE/*W" out="*W/**"/>

    <all in="EE/EW" out="**/*t"/>
    <all steps="2"><rule in="t[EW]" out="*t"/><rule in="t*/*[EW]" out="**/*t"/></all>

    <all in="H/h" out="*/m" symmetry="()" steps="1"/><all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="[dn]/c" out="*/n" symmetry="()"/>
    <all in="[nG]/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="nc" out="*n" symmetry="(x)" steps="1"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>

    <all in="h/h/h/h/[wd]" out="l/l/*/*/*" symmetry="()"/>

    <one in="WWWWWW/cccccc/cccccc/cccccc" out="******/bbbbbb/bbbbbb/******" steps="1"/>
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <map scale="5 5 1" values="BEhlswPxAtbcnrqafFWUCYgLROoNGTkMDVj#90#91#92#93#94">
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="l" out="lllll/lllll/lllll/lllll/lllll"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="d" out="PPPPP/PPPPP/PPPPP/PPPPP/PPPPP"/>
      <rule in="W" out="xxxxx/xxxxx/xxxxx/xxxxx/xxxxx"/>
      <rule in="G" out="AAAAA/AAAAA/AAAAA/AAAAA/AAAAA"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="Q" out="qqqqq/qaaaq/qaaaq/qaaaq/qqqqq"/>
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>

      <all in="l B" out="* D"/>
      <prl in="l" out="h"/>

      <all steps="1"><rule in="B h" out="h f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B h" out="h B" steps="31"/><all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B h" out="h B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="h" out="F"/><rule in="s" out="F"/></prl>

      <all in="B P" out="w O" steps="1"/>
      <all in="B A" out="j O" steps="1"/>
      <all in="B w" out="w W" steps="6"/><all in="B w" out="w U" steps="12"/><all in="B w" out="w W" steps="14"/>
      <all in="B w" out="w W" steps="6"/><all in="B w" out="w U" steps="12"/><all in="B w" out="w W" steps="15"/>
      <prl in="w" out="W"/>
      <all in="B x" out="x C" steps="23"/><prl in="x" out="C"/>
      <all in="B j" out="j g" steps="34"/><prl in="j" out="g"/>
      <all in="B t" out="t Y" steps="39"/><prl in="t" out="Y"/>
      <all in="B b" out="b L" steps="19"/><prl in="b" out="R"/>
      <all in="B q" out="q *" steps="4"/>

      <all in="RB" out="*R" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="10" symmetry="()"/>

      <union symbol="+" values="WCYg"/>
      <union symbol="%" values="WCYg"/>
      <union symbol="=" values="fF"/>
      <import file="part-door"/>
      <import file="part-window"/>
      <prl in="U" out="W"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>
      <import file="part-cellar"/>
      <import file="part-stair"/>
    </map>
  </map>

  <color symbol="h" value="b89a6e" name="sala del mastio"/>
  <color symbol="l" value="b89a6e" name="sala sopra la cantina"/>
  <color symbol="w" value="8a8478" name="muro del mastio"/>
  <color symbol="s" value="a07a4a" name="scala"/>
  <color symbol="c" value="9fae6a" hidden="True" area="courtyard" name="cortile"/>
  <color symbol="m" value="c0a070" name="asse"/>
  <color symbol="d" value="6b3f22" name="porta del mastio"/>
  <color symbol="Q" value="4a78a0" name="pozzo"/>
  <color symbol="b" value="9a5a3a" name="caserma"/>
  <color symbol="t" value="5e5a52" name="torre"/>
  <color symbol="P" value="6b3f22" name="soglia"/>
  <color symbol="A" value="6b3f22" name="soglia del portale"/>
  <color symbol="x" value="6f6a60" name="cinta"/>
  <color symbol="j" value="7a7468" name="corpo di guardia"/>
  <color symbol="n" value="b0a890" area="courtyard" name="lastricato"/>
  <color symbol="r" value="c2b08a" name="strada"/>
  <color symbol="q" value="8c8c84" name="vera del pozzo"/>
  <color symbol="a" value="3f6f9a" name="acqua"/>
  <color symbol="f" value="9b7448" area="keep" name="pavimento"/>
  <color symbol="F" value="7d5a36" name="solaio"/>
  <color symbol="W" value="a39d8f" name="pietra del mastio"/>
  <color symbol="U" value="2a2622" name="feritoia"/>
  <color symbol="C" value="7c776c" name="pietra della cinta"/>
  <color symbol="Y" value="66625a" name="pietra della torre"/>
  <color symbol="g" value="8e8576" name="pietra del corpo di guardia"/>
  <color symbol="L" value="c9b48a" name="muro della caserma"/>
  <color symbol="R" value="a8452e" name="tetto"/>
  <color symbol="O" value="7a4a28" name="porta"/>
  <color symbol="o" value="4a2c18" name="assi della porta"/>
  <color symbol="N" value="3a3430" name="cornice"/>
  <color symbol="G" value="9cc4d8" name="vetro"/>
  <color symbol="T" value="a07a4a" name="scala"/>
  <color symbol="k" value="8a6a44" name="gradini"/>
  <color symbol="M" value="b5ae9e" name="merli"/>
  <color symbol="D" value="6e6252" name="pavimento della cantina"/>
  <color symbol="V" value="54504a" name="muro della cantina"/>
  <color symbol="#20" hidden="True" name="porta aperta"/>
  <color symbol="#21" hidden="True" name="assi aperte"/>

  <action name="open" label="Apri la porta"><all><rule in="O" out="#20"/><rule in="o" out="#21"/></all></action>
  <action name="close" label="Chiudi la porta"><all><rule in="#20" out="O"/><rule in="#21" out="o"/></all></action>
</sequence>
It does not pass: taglia Grande, seme 1: piani: 0 (serve ≥ 2); porta: 15 × 7 voxel (0,94 × 0,44 caselle), una porta è almeno 11 × 30 a ogni taglia; stanza: la più grande in cui si sta in piedi ha il lato di 23 voxel (1,44 caselle), una stanza ne vuole almeno 28 (1,75) a ogni taglia: se l'area è piccola fai meno parti, non più piccole; stanze: una stanza a terra di 3,0 caselle² non si raggiunge a piedi dalla porta: apri una porta (part-door) nella parete che la separa dalle altre; cantina: un pavimento sotto il suolo non si raggiunge dal piano terra — the covered storeys a body reaches on foot from the front of the box, through the door the action open takes away, climbing stairs in line
What the game made of it, in text:
### Seed 1 at large: grid 100×100×100, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Emerald, c cortile, W pietra del mastio, n lastricato, G vetro, r strada, f pavimento, F solaio, U feritoia, C pietra della cinta, Y pietra della torre, g pietra del corpo di guardia, O porta, o assi della porta, N cornice, k gradini, M merli, D pavimento della cantina, V muro della cantina
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYYYMEEEEEEEEEEEEEEEEEEEEEEEEEEEMYYYYYYYYY
YYYYYYYYYYYYMEEEEEEEEEEEEEEEEEEEEEEEEEEEMYYYYYYYYY
YYYYYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEYYYYYYYYYY
YYYYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEYYYYYYYYYY
YYYYYYYYYYYYMEEEEEEEEEEEEEEEEEEEEEEEEEEEMYYYYYYYYY
YYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYMCCCCCCCCCCCCCCCCCCCCCCCCCCCMYYYYYYYYY
YYYYYYYYYYYYMCCCCCCCCCCCCCCCCCCCCCCCCCCCMYYYYYYYYY
YYYYYYYYYYYMcCCCCCCCCCCCCCCCCCCCCCCCCCCCMcYYYYYYYY
YYYYYYYYYYcccccccccccccccccccccccccccccccccYYYYYYY
YYYYYYYYYMcccccccccccccccccccccccccccccccccYYYYYYY
EEEEECCCCCcccMMWWMMWWMMWWMWMWWMMWWMMWWMMcccCCCCCEE
EEEEECCCCCcccWWWWWWWWWWWWWWWWWWWWWWWWWWWcccCCCCCEE
EEEEECCCCCccNWWWWWWWWWWWWWWWWWWWWWWWWWWWNccCCCCCEE
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE
EEEEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE
EEEEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE
EEEEECCCCCccMWWWWWWWWWWMMWWMWMWWWWWWWWWWcccCCCCCEE
EEEEECCCCCcccWWWWWWWWWWWWWWWWWWWWWWWWWWWcccCCCCCEE
EEEEECCCCCcccMMWNMMWcMWMNMWNMMcMWNMMWcMMcccCCCCMEE
YYYYYYYYYYcccccccccccccnnnnnnncccccccccccccYYYYYYY
YYYYYYYYYYcccccccccccccnnnnnnncccccccccccccYYYYYYY
YYYYYYYYYYYMMCCCCCCCCCNMgMggMMNCCCCCCCCCMYYYYYYYYY
YYYYYYYYYYYYMCCCCCCCCCNgggggggNCCCCCCCCCMYYYYYYYYY
YYYYYYYYYYYYCCCCCCCCCCNgggggggNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNgggggggNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYMCCCCCCCCCNggggggMNCCCCCCCCCMYYYYYYYYY
YYYYYYYYYYYYMEEEEEEEEEEEErrrEEEEEEEEEEEEMYYYYYYYYY
YYYYYYYYYYYYEEEEEEEEEEEEErrrEEEEEEEEEEEEYYYYYYYYYY
YYYYYYYYYYYYYEEEEEEEEEEEErrrEEEEEEEEEEEEYYYYYYYYYY
YYYYYYYYYYYYMEEEEEEEEEEEErrrEEEEEEEEEEEEMYYYYYYYYY
YYYYYYYYYYYYEEEEEEEEEEEEErrrEEEEEEEEEEEEYYYYYYYYYY
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
77777777777777777777777777777777777777777777777777
77777777777777777777777777777777777777777777777777
nlnnnlnnnlnnn777777777777777777777777777nnnlnnnlnn
lllllllllllln777777777777777777777777777nlllllllll
lllllllllllln777777777777777777777777777nlllllllll
lllllllllllll777777777777777777777777777llllllllll
lllllllllllln777777777777777777777777777nlllllllll
llllllllllllnfffffffffffffffffffffffffffnlllllllll
llllllllllllnfffffffffffffffffffffffffffnlllllllll
lllllllllllllfffffffffffffffffffffffffffllllllllll
llllllllllllnfffffffffffffffffffffffffffnlllllllll
llllllllllllnfffffffffffffffffffffffffffnlllllllll
lllllllllllnnfffffffffffffffffffffffffffnnllllllll
llllllllln77777777777777777777777777777777nlllllll
nnlnnnlnnn7777777llll777lllll77lllll777777nnnlnnll
77777fffff77wwwuwwwuwwwuwwwwuwwwuwwwuwww77ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuul7ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuu77ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuul7ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuu77ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuul7ffffff77
77777fffff77wuuuuuuuuuxxxvxxxxuuuuuuuuuwl7ffffff77
77777fffff77wuuuuuuuuuxvvvvvvxuuuuuuuuuw77ffffff77
nnlnnnlnnn77wwwuwwwuwwxxxxvxxxwwuwwwuwww77nnnlnnll
llllllllln77777777777777777777777777777777nlllllll
llllllllll77777777777777777777777777777777llllllll
lllllllllllnnfffffffffmmmmjmmmffffffffffnnllllllll
llllllllllllnfffffffffmjjjjjjjffffffffffnlllllllll
llllllllllllnfffffffffmjjjjjjmffffffffffnlllllllll
lllllllllllllfffffffffjjjjjjjmffffffffffllllllllll
llllllllllllnfffffffffmmmmjmmmffffffffffnlllllllll
lllllllllllln777777777777777777777777777nlllllllll
lllllllllllln777777777777777777777777777nlllllllll
lllllllllllll777777777777777777777777777llllllllll
lllllllllllln777777777777777777777777777nlllllllll
lllllllllllln777777777777777777777777777nlllllllll
```
Front (looking from the front; the sky at the top):
```
.......................MMM.MMM....................
............MMM.MMM.MMMMMMMMMMMM.MMM.MMM..........
............MMM.MMM.MMMMMMMMMMMM.MMM.MMM..........
............MMM.MMM.MMMWWWWWWWMM.MMM.MMM..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWNNNNWWWWWWWWWWWW..........
............WWWWGGGNWWWWNGGGNWWWWNGGNWWW..........
............WWWWGGGNWWWWNGGGNWWWWNGGGWWW..........
MMMMMMMMMMMMMWWWGGGNWWWWNGGGNWWWWNGGGWWWMMMMMMMMMM
MMMMMMMMMMMMMWWWGGGNWWWWNGGGNWWWWNGGGWWWMMMMMMMMMM
MMMMMMMMMMMMMWWWGGGNWWWMNMGGMMWWWNGGGWWWMMMMMMMMMM
YYYYYYYYYYYYYWWWNNNNWWWMMMWMMMWWWNNNNWWWYYYYYYYYYY
YYYYYYYYYYYYYWWWWWWWWWWMWMWWMMWWWWWWWWWWYYYYYYYYYY
YYYYYYYYYYYYYWWWWWWWWWWgggggggWWWWWWWWWWYYYYYYYYYY
YYYYYYYYYYYYYWWWWWWWWWWgggggggWWWWWWWWWWYYYYYYYYYY
YYYYYYYYYYYYYWWWWWWWWWWNNNNNNNWWWWWWWWWWYYYYYYYYYY
YYYYYYYYYYYYYWWWWWWWWWWoooooooWWWWWWWWWWYYYYYYYYYY
YYYYYYYYYYYYYWWWWWWWWWWoooooooWWWWWWWWWWYYYYYYYYYY
YYYYYYYYYYYYYWWWWWWWWWWoooooooWWWWWWWWWWYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYEEEEEEEEEEEErroEEEEEEEEEEEEYYYYYYYYYY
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
...................................MM.............
...............MMM.MMM.MMM.MMM.MMM.MMM............
...............MMM.MMM.MMM.MMM.MMM.MMM............
...............MMM.MMM.MMM.MMM.MMM.MMM............
...............WWWWWWWWWWWWWWWWWWWWWWW............
...............WUWWWUWWWUWWWUWWWUWWWUW............
...............WUWWWUWWWUWWWUWWWUWWWUW............
...............WUWWWUWWWUWWWUWWWUWWWUW............
...............WWWWWWWWWWWWWWWWWWWWWWW............
...............WWWWWWWWWWWWWWWWWWWWWWW............
...............WWWWWWWWWWWWWWWWWWWWWWW............
...............WWWWWWWWWWWWWWWWWWWWWWW............
...............WWNGGNWWWNGGGNWWWGGGNWW............
...............WWNGGGWWWNGGGNWWWGGGNWW............
..MMM.MMM.MMMMMWWNGGGWWWNGGGNWWWGGGNWWM.MMM.MMM.MM
..MMM.MMM.MMMMMWWNGGGWWWNGGGNWWWGGGNWWM.MMM.MMM.MM
..MMM.MMM.MMMMMWWNGGGWWWNGGGNWWWGGGNWWM.MMMMMMM.MM
..YYYYYYYYYYYYYWWNNNNWWWNNNNNWWWNNNNWWYYYYYYYYYYYY
..YYYYYYYYYUYYYWWWWWWWWWWWWWWWWWWWWWWWYYYUYYYUYYYY
..YYYYYYYYYUYYYWWWWWWWWWWWWWWWWWWWWWWWYYYUYYYUYYYY
..YYYYYYYYYUYYYWWWWWWWWWWWWWWWWWWWWWWWYYYUYYYUYYYY
..YYYYYYYYYYYYYWWWWWWWWWWWWWWWWWWWWWWWYYYYYYYYYYYY
..YYYYYYYYYYYYYWWWWWWWWWWWWWWWWWWWWWWWYYYYYYYYYYYY
..YYYYYYYYYYYYYWWWWWWWWWWWWWWWWWWWWWWWYYYYYYYYYYYY
..YYYYYYYYYYYYYWWWWWWWWWWWWWWWWWWWWWWWYYYYYYYYYYYY
..YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYYYY
..YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYYYY
..YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYYYY
..YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYYYY
..YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYYYY
..YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYYYY
..YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYYYY
..YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYYYY
..YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYYYY
..YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYYYY
..YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYYYY
EEYYYYYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEYYYYYYYYYYYYY
.........................VVVVV....................
.........................VVVVV....................
.........................VVVVV....................
.........................VVVVV....................
.........................VVVVV....................
.........................VVVVV....................
.........................VVVVV....................
.........................VVVVV....................
.........................VVVVV....................
.........................DDDDD....................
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
..................................................
..................................................
..................................................
...............VVVVVVVVVVVVVVVVVVVVVVV............
...............V....................VV............
...............V....................VV............
...............V....................VV............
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
YYYYYYYYYYYY............................YYYYYYYYYY
YYYYYYYYYYYYY...........................YYYYYYYYYY
YYYYYYYYYYYYY...........................YYYYYYYYYY
YYYYYYYYYYYYY...........................YYYYYYYYYY
YYYYYYYYYYYYY...........................YYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYY
YYYYYYYYYY................................YYYYYYYY
YYYYYYYYYY................................YYYYYYYY
.....CCCCC..WWWWWWWWWWWWWWWWWWWWWWWWWWWW..CCCCCC..
.....CCCCC..WWWWWWWWWWWWWWWWWWWWWWWWWWWW..CCCCCC..
.....CCCCC..WWWWWWWWWWWWWWWWWWWWWWWWWWWW..CCCCCC..
.....CCCCC..WWW..........kkk.........WWW..CCCCCC..
.....CCCCC..WWW..........kkk.........WWW..CCCCCC..
.....CCCCC..WWW..........kkk.........WWW..CCCCCC..
.....CCCCC..WWW..........kkk.........WWW..CCCCCC..
.....CCCCC..WWW...........kk.........WWW..CCCCCC..
.....CCCCC..WWW......................WWW..CCCCCC..
.....CCCCC..WWW......................WWW..CCCCCC..
.....CCCCC..WWW......................WWW..CCCCCC..
.....CCCCC..WWW......................WWW..CCCCCC..
.....CCCCC..WWW......................WWW..CCCCCC..
.....CCCCC..WWW......................WWW..CCCCCC..
.....CCCCC..WWW......................WWW..CCCCCC..
.....CCCCC..WWW......................WWW..CCCCCC..
.....CCCCC..WWW......................WWW..CCCCCC..
.....CCCCC..WWW......................WWW..CCCCCC..
.....CCCCC..WWW......................WWW..CCCCCC..
.....CCCCC..WWW......................WWW..CCCCCC..
.....CCCCC..WWWWWWWWWWWWWWWWWWWWWWWWWWWW..CCCCCC..
.....CCCCC..WWWWWWWWWWWWWWWWWWWWWWWWWWWW..CCCCCC..
YYYYYCCCCC...WWWWWWWWWWWWWWWWWWWWWWWWWWW..CCCCCYYY
YYYYYYYYYY................................YYYYYYYY
YYYYYYYYYY................................YYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYYCCCCCCCCCNoooooooNCCCCCCCCCYYYYYYYYYY
YYYYYYYYYYYYY...........................YYYYYYYYYY
YYYYYYYYYYYYY...........................YYYYYYYYYY
YYYYYYYYYYYYY...........................YYYYYYYYYY
YYYYYYYYYYYYY...........................YYYYYYYYYY
YYYYYYYYYYYYY...........................YYYYYYYYYY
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
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWW......................WWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
.............WWWWWWWWWWWWWWWWWWWWWWWWWWW..........
..................................................
..................................................
..................................................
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
EEEEECCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCEE   77777fffffffffffffffffffffffffffffffffffffffffff77
EEEEECCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCEE   77777fffffffffffffffffffffffffffffffffffffffffff77
EEEEECCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCEE   77777fffffffffffffffffffffffffffffffffffffffffff77
EEEEECCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCEE   77777fffffffffffffffffffffffffffffffffffffffffff77
EEEEECCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCEE   77777fffffffffffffffffffffffffffffffffffffffffff77
EEEEECCCCCcccccRRRRRRRRRRRRRRRRccccccccccccCCCCCEE   77777fffff7777eeeeeeeeeeeeeeeee77777777777ffffff77
EEEEECCCCCcccccRRRRRRRRRRRRRRRRccccccccccccCCCCCEE   77777fffff7777eeeeeeeeeeeeeeeee77777777777ffffff77
EEEEECCCCCcccccRRRRRRRRRRRRRRRRccccccccccccCCCCCEE   77777fffff7777eeeeeeeeeeeeeeeee77777777777ffffff77
EEEEECCCCCcccccRRRRRRRRRRRRRRRRccccccccccccCCCCCEE   77777fffff7777eeeeeeeeeeeeeeeee77777777777ffffff77
EEEEECCCCCcccccRRRRRRRRRRRRRRRRccccccccccccCCCCCEE   77777fffff7777eeeeeeeeeeeeeeeee77777777777ffffff77
EEEEECCCCCcccccRRRRRRRRRRRRRRRcccccqqqcccccCCCCCEE   77777fffff77777eeeeeeeeeeeeeee777778887777ffffff77
EEEEECCCCCcccccccccccccccccccccccccqaqcccccCCCCCEE   77777fffff77777777777777777777777778787777ffffff77
EEEEECCCCCcccccccccccccccccccccccccqqccccccCCCCCEE   77777fffff77777777777777777777777778887777ffffff77
EEEEECCCCCcccccccccccccccccccccccccccccccccCCCCCEE   77777fffff77777777777777777777777777777777ffffff77
EEEEECCCCCcccccccccccccccccccccccccccccccccCCCCCEE   77777fffff77777777777777777777777777777777ffffff77
EEEEECCCCCcccccccccccccccccccccccccccccccccCCCCCEE   77777fffff77777777777777777777777777777777ffffff77
EEEEECCCCCcccccccccccccccccccccccccccccccccCCCCCEE   77777fffff77777777777777777777777777777777ffffff77
EEEEECCCCCcccccccNNNNcccNNNNWccMNNNMcccccccCCCCCEE   77777fffff77wwwuwwwuwwwuwwwwuwwwuwwwuwww77ffffff77
EEEEECCCCCcccWWWWWWWWWWWWWWWWWWWWWWWWWWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
EEEEECCCCCcccWWWWWWWWWWWWWWWWWWWWWWWWWWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuu77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuu77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuul7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuu77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuu77ffffff77
EEEEECCCCCcccWWWWWWWWWWMMWWMWMWWWWWWWWWWcccCCCCCEE   77777fffff77wuuuuuuuuuxxxvxxxxuuuuuuuuuw77ffffff77
EEEEECCCCCcccWWWWWWWWWWWWWWWWWWWWWWWWWWWcccCCCCCEE   77777fffff77wuuuuuuuuuxvvvvvvxuuuuuuuuuw77ffffff77
EEEEECCCCCcccMMWNMMWcMWMMWNMWMcMWNMMWcMMcccCCCCMEE   nnlnnnlnnn77wwwuwwwuwwxxxvxxxxwwuwwwuwww77nnnlnnll
YYYYYYYYYYcccccccccccccnnnnnnncccccccccccccYYYYYYY   llllllllln77777777777777777777777777777777nlllllll
YYYYYYYYYYcccccccccccccnnnnnnncccccccccccccYYYYYYY   llllllllll77777777777777777777777777777777llllllll
YYYYYYYYYYYMMCCCCCCCCCNMgMggMMNCCCCCCCCCMYYYYYYYYY   lllllllllllnnfffffffffmmmmjmmmffffffffffnnllllllll
YYYYYYYYYYYYMCCCCCCCCCNgggggggNCCCCCCCCCMYYYYYYYYY   llllllllllllnfffffffffjjjjjjjmffffffffffnlllllllll
YYYYYYYYYYYYCCCCCCCCCCNgggggggNCCCCCCCCCYYYYYYYYYY   llllllllllllnfffffffffmjjjjjjmffffffffffnlllllllll
YYYYYYYYYYYYYCCCCCCCCCNgggggggNCCCCCCCCCYYYYYYYYYY   lllllllllllllfffffffffmjjjjjjjffffffffffllllllllll
YYYYYYYYYYYYMCCCCCCCCCNggggggMNCCCCCCCCCMYYYYYYYYY   llllllllllllnfffffffffmmmjmmmmffffffffffnlllllllll
YYYYYYYYYYYYMEEEEEEEEEEEErrrEEEEEEEEEEEEMYYYYYYYYY   lllllllllllln777777777777777777777777777nlllllllll
YYYYYYYYYYYYEEEEEEEEEEEEErrrEEEEEEEEEEEEYYYYYYYYYY   lllllllllllln777777777777777777777777777nlllllllll
YYYYYYYYYYYYYEEEEEEEEEEEErrrEEEEEEEEEEEEYYYYYYYYYY   lllllllllllll777777777777777777777777777llllllllll
YYYYYYYYYYYYMEEEEEEEEEEEErrrEEEEEEEEEEEEMYYYYYYYYY   lllllllllllln777777777777777777777777777nlllllllll
YYYYYYYYYYYYEEEEEEEEEEEEErrrEEEEEEEEEEEEYYYYYYYYYY   lllllllllllln777777777777777777777777777nlllllllll
```
### Seed 3: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   77777777777777777777777777777777777777777777777777
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   nlnnnlnnnlnnn777777777777777777777777777nnnlnnnlnn
YYYYYYYYYYYYMEEEEEEEEEEEEEEEEEEEEEEEEEEEMYYYYYYYYY   lllllllllllln777777777777777777777777777nlllllllll
YYYYYYYYYYYYMEEEEEEEEEEEEEEEEEEEEEEEEEEEMYYYYYYYYY   lllllllllllln777777777777777777777777777nlllllllll
YYYYYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEYYYYYYYYYY   lllllllllllll777777777777777777777777777llllllllll
YYYYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEYYYYYYYYYY   lllllllllllln777777777777777777777777777nlllllllll
YYYYYYYYYYYYMEEEEEEEEEEEEEEEEEEEEEEEEEEEMYYYYYYYYY   llllllllllllnfffffffffffffffffffffffffffnlllllllll
YYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYY   llllllllllllnfffffffffffffffffffffffffffnlllllllll
YYYYYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCYYYYYYYYYY   lllllllllllllfffffffffffffffffffffffffffllllllllll
YYYYYYYYYYYYMCCCCCCCCCCCCCCCCCCCCCCCCCCCMYYYYYYYYY   llllllllllllnfffffffffffffffffffffffffffnlllllllll
YYYYYYYYYYYYMCCCCCCCCCCCCCCCCCCCCCCCCCCCMYYYYYYYYY   llllllllllllnfffffffffffffffffffffffffffnlllllllll
YYYYYYYYYYYMcCCCCCCCCCCCCCCCCCCCCCCCCCCCMcYYYYYYYY   lllllllllllnnfffffffffffffffffffffffffffnnllllllll
YYYYYYYYYYcccccccccccccccccccccccccccccccccYYYYYYY   llllllllln77777777777777777777777777777777nlllllll
YYYYYYYYYMcccccccccccccccccccccccccccccccccYYYYYYY   nnlnnnlnnn7777777llll777lllll77lllll777777nnnlnnll
EEEEECCCCCcccMMWWMMWWMMWWMWMWWMMWWMMWWMMcccCCCCCEE   77777fffff77wwwuwwwuwwwuwwwwuwwwuwwwuwww77ffffff77
EEEEECCCCCcccWWWWWWWWWWWWWWWWWWWWWWWWWWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
EEEEECCCCCccNWWWWWWWWWWWWWWWWWWWWWWWWWWWNccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuul7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuu77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuul7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuw77ffffff77
EEEEECCCCCcccWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuu77ffffff77
EEEEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuwl7ffffff77
EEEEECCCCCccNWWFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCCEE   77777fffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuul7ffffff77
EEEEECCCCCccMWWWWWWWWWWMWMWWMMWWWWWWWWWWcccCCCCCEE   77777fffff77wuuuuuuuuuxxxxvxxxuuuuuuuuuwl7ffffff77
EEEEECCCCCcccWWWWWWWWWWWWWWWWWWWWWWWWWWWcccCCCCCEE   77777fffff77wuuuuuuuuuxvvvvvvxuuuuuuuuuw77ffffff77
EEEEECCCCCcccMMWNMMWcMWMNMWNMMcMWNMMWcMMcccCCCCMEE   nnlnnnlnnn77wwwuwwwuwwxxxxvxxxwwuwwwuwww77nnnlnnll
YYYYYYYYYYcccccccccccccnnnnnnncccccccccccccYYYYYYY   llllllllln77777777777777777777777777777777nlllllll
YYYYYYYYYYcccccccccccccnnnnnnncccccccccccccYYYYYYY   llllllllll77777777777777777777777777777777llllllll
YYYYYYYYYYYMMCCCCCCCCCNMMggMgMNCCCCCCCCCMYYYYYYYYY   lllllllllllnnfffffffffmmmjmmmmffffffffffnnllllllll
YYYYYYYYYYYYMCCCCCCCCCNgggggggNCCCCCCCCCMYYYYYYYYY   llllllllllllnfffffffffjjjjjjjjffffffffffnlllllllll
YYYYYYYYYYYYCCCCCCCCCCNgggggggNCCCCCCCCCYYYYYYYYYY   llllllllllllnfffffffffmjjjjjjmffffffffffnlllllllll
YYYYYYYYYYYYYCCCCCCCCCNgggggggNCCCCCCCCCYYYYYYYYYY   lllllllllllllfffffffffmjjjjjjmffffffffffllllllllll
YYYYYYYYYYYYMCCCCCCCCCNggggggMNCCCCCCCCCMYYYYYYYYY   llllllllllllnfffffffffmmmmjmmmffffffffffnlllllllll
YYYYYYYYYYYYMEEEEEEEEEEEErrrEEEEEEEEEEEEMYYYYYYYYY   lllllllllllln777777777777777777777777777nlllllllll
YYYYYYYYYYYYEEEEEEEEEEEEErrrEEEEEEEEEEEEYYYYYYYYYY   lllllllllllln777777777777777777777777777nlllllllll
YYYYYYYYYYYYYEEEEEEEEEEEErrrEEEEEEEEEEEEYYYYYYYYYY   lllllllllllll777777777777777777777777777llllllllll
YYYYYYYYYYYYMEEEEEEEEEEEErrrEEEEEEEEEEEEMYYYYYYYYY   lllllllllllln777777777777777777777777777nlllllllll
YYYYYYYYYYYYEEEEEEEEEEEEErrrEEEEEEEEEEEEYYYYYYYYYY   lllllllllllln777777777777777777777777777nlllllllll
```
How much the plans of the seeds differ: 0.25 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 100×100×100, 196 nodi, 580 passi, finito in 453 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Honey, E=Emerald, h=sala del mastio, w=muro del mastio, c=cortile (marcatore), W=pietra del mastio, t=torre, m=asse, d=porta del mastio, n=lastricato, G=vetro, r=strada, s=scala, l=sala sopra la cantina, P=soglia, x=cinta, A=soglia del portale, f=pavimento, F=solaio, U=feritoia, C=pietra della cinta, Y=pietra della torre, g=pietra del corpo di guardia, O=porta, o=assi della porta, N=cornice, T=scala, k=gradini, M=merli, D=pavimento della cantina, V=muro della cantina, j=corpo di guardia, #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), #93=terreno di prova (marcatore), #94=? (marcatore), #95=? (marcatore), #96=? (marcatore), #97=? (marcatore).
Alla fine: Y 83462, W 48774, C 43920, o 4877, U 4098, V 3876, F 2990, k 2720, E 2225, M 1902, N 1864, G 1660, f 1575, c 1025, g 750, D 450, O 148, n 75, r 50.
  #3 map scala 1/5 1/5 1: ×1, 400 celle x0-19 y0-19 z0-99, passi 1
#4-32 all×23, prl×2, one×1: 387 celle x0-19 y1-19 z20, passi 2-37
   #36 map scala 5 5 1: ×1, 10000 celle x0-99 y0-99 z0-99, passi 38
#37-40 all×3, prl×1: 4450 celle x30-74 y35-69 z19-22, passi 39-42
   #41 all . h → h . passi=31: ×31, 85250 celle x30-74 y35-69 z21-52, passi 43-73, h→. 42625, .→h 42625
#42-43 all×2: 15150 celle x30-74 y35-69 z22-53, passi 74-104
   #44 all . h → h . (+1) passi=31: ×31, 97650 celle x30-74 y35-69 z53-84, passi 105-135, h→. 42625, .→h 42625, s→. 6200, .→s 6200
     r1 . h → h . ×42625; r2 . s → s . ×6200
#45-49 prl×1, all×4: 34425 celle x25-79 y30-89 z20-84, passi 136-156
   #50 all . w → w W passi=14: ×14, 25200 celle x25-79 y30-74 z38-53, passi 157-170, w→W 12600, .→w 12600
#51-52 all×2: 32400 celle x25-79 y30-74 z52-71, passi 171-188
#53-54 all×1, prl×1: 27900 celle x25-79 y30-74 z70-86, passi 189-204
   #55 all . x → x C passi=23: ×23, 85100 celle x10-94 y15-89 z20-43, passi 205-227, x→C 42550, .→x 42550
#56-58 prl×2, all×1: 12200 celle x10-94 y15-89 z21-55, passi 228-263
   #59 all . t → t Y passi=39: ×39, 167700 celle x0-99 y5-99 z20-59, passi 264-302, t→Y 83850, .→t 83850
#60-85 prl×1, all×5: 21061 celle x0-99 y5-99 z20-70, passi 303-336
#86-109 prl×11, all×8: 28658 celle x24-80 y29-75 z26-70, passi 337-415
#110-152 prl×4, all×8: 38921 celle x0-99 y5-99 z0-92, passi 416-477
#153-196 prl×7, all×9: 21880 celle x30-74 y35-59 z1-52, passi 478-578
Senza effetto (non hanno mai cambiato una cella):
#7 prl h/E → */h passi=1
#14 all cEEEEEE → *cccc** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#15 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#33 one WWWWWW/cccccc/cccccc/cccccc → ******/bbbbbb/bbbbbb/****** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#34 one ccccc/ccccc/ccccc/ccccc/ccccc → *****/*****/**Q**/*****/***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#61 all . b → b L passi=19: in quel momento nella griglia non c'erano celle "b"
#62 prl b → R: in quel momento nella griglia non c'erano celle "b"
#63 all . q → q * passi=4: in quel momento nella griglia non c'erano celle "q"
#64 all R. → *R passi=1: in quel momento nella griglia non c'erano celle "R"
#65 all *****/*****/**.**/*****/***** **R**/**R**/RRRRR… → *****/*****/**R**/*****/***** *****/*****/*****… passi=10: in quel momento nella griglia non c'erano celle "R"
#66 all S#93 → *S passi=20: in quel momento nella griglia non c'erano celle "S", ""
#67 all S/#93 → */S passi=1: in quel momento nella griglia non c'erano celle "S", ""
… e altri 76
Fix it and answer with the whole program.

## Risposta

```xml
<!--
  Rocca di confine.
  Parts: the keep (mastio) h, two storeys and a terrace, inside its walls w, around H; the stair zone s along its back wall;
  the cellar band l under the keep's middle, two cells back from the front wall.
  The yard c around the keep; the curtain wall W, two cells thick, around the yard; towers t on its outer corners.
  The way out runs from H to the front (large y): the keep door d, the paving n, the gatehouse G through the ring, the road r.
  Seeds change: the keep's depth behind and in front, where the stair sits, where the barracks and the well go.
  Large: the keep in a thin yard, the ring, the corner towers, the gatehouse.
  Huge: a wide yard with barracks b against the ring and a well Q.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwcWtmdnGrsQbl">
    <rule in="E" out="E"/><rule in="H" out="H"/>

    <all in="E/[Hh]" out="h/*" symmetry="()" steps="2"/>
    <prl in="E/h" out="h/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="3"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="4"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <one in="wwwwwww/whhhhhh/whhhhhh" out="*******/***ssss/***ssss" symmetry="()" steps="1"/>

    <all in="wE" out="*c" steps="1"/><all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/><all in="cE/*c" out="*c/**"/>

    <all in="cE" out="*W"/><all in="WE/*W" out="*W/**"/>
    <all in="WE" out="*W" steps="1"/><all in="WE/*W" out="*W/**"/>

    <all in="EE/EW" out="**/*t"/>
    <all steps="2"><rule in="t[EW]" out="*t"/><rule in="t*/*[EW]" out="**/*t"/></all>

    <all in="H/h" out="*/m" symmetry="()" steps="1"/><all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="[dn]/c" out="*/n" symmetry="()"/>
    <all in="[nG]/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="nc" out="*n" symmetry="(x)" steps="1"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>

    <all in="h/h/h/h/[wd]" out="l/l/*/*/*" symmetry="()"/>

    <one in="WWWWWW/cccccc/cccccc/cccccc" out="******/bbbbbb/bbbbbb/******" steps="1"/>
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <map scale="5 5 1" values="BEhlswPxAtbcnrqafFWUCYgLROoNGTkMDVj#90#91#92#93#94">
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="l" out="lllll/lllll/lllll/lllll/lllll"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="d" out="PPPPP/PPPPP/PPPPP/PPPPP/PPPPP"/>
      <rule in="W" out="xxxxx/xxxxx/xxxxx/xxxxx/xxxxx"/>
      <rule in="G" out="AAAAA/AAAAA/AAAAA/AAAAA/AAAAA"/>
      <rule in="t" out="ttttt/ttttt/ttttt/ttttt/ttttt"/>
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="Q" out="qqqqq/qaaaq/qaaaq/qaaaq/qqqqq"/>
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>

      <all in="l B" out="* D"/>
      <prl in="l" out="h"/>

      <all steps="1"><rule in="B h" out="h f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B h" out="h B" steps="31"/><all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B h" out="h B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="h" out="F"/><rule in="s" out="F"/></prl>

      <all in="B P" out="w O" steps="1"/>
      <all in="B A" out="j O" steps="1"/>
      <all in="B w" out="w W" steps="6"/><all in="B w" out="w U" steps="12"/><all in="B w" out="w W" steps="14"/>
      <all in="B w" out="w W" steps="6"/><all in="B w" out="w U" steps="12"/><all in="B w" out="w W" steps="15"/>
      <prl in="w" out="W"/>
      <all in="B x" out="x C" steps="23"/><prl in="x" out="C"/>
      <all in="B j" out="j g" steps="34"/><prl in="j" out="g"/>
      <all in="B t" out="t Y" steps="39"/><prl in="t" out="Y"/>
      <all in="B b" out="b L" steps="19"/><prl in="b" out="R"/>
      <all in="B q" out="q *" steps="4"/>

      <all in="RB" out="*R" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="10" symmetry="()"/>

      <union symbol="+" values="WCYgU"/>
      <union symbol="%" values="WCYg"/>
      <union symbol="=" values="fF"/>
      <import file="part-door"/>
      <import file="part-window"/>
      <prl in="U" out="W"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>
      <import file="part-cellar"/>
      <import file="part-stair"/>
    </map>
  </map>

  <color symbol="h" value="b89a6e" name="sala del mastio"/>
  <color symbol="l" value="b89a6e" name="sala sopra la cantina"/>
  <color symbol="w" value="8a8478" name="muro del mastio"/>
  <color symbol="s" value="a07a4a" name="scala"/>
  <color symbol="c" value="9fae6a" hidden="True" area="courtyard" name="cortile"/>
  <color symbol="m" value="c0a070" name="asse"/>
  <color symbol="d" value="6b3f22" name="porta del mastio"/>
  <color symbol="Q" value="4a78a0" name="pozzo"/>
  <color symbol="b" value="9a5a3a" name="caserma"/>
  <color symbol="t" value="5e5a52" name="torre"/>
  <color symbol="P" value="6b3f22" name="soglia"/>
  <color symbol="A" value="6b3f22" name="soglia del portale"/>
  <color symbol="x" value="6f6a60" name="cinta"/>
  <color symbol="j" value="7a7468" name="corpo di guardia"/>
  <color symbol="n" value="b0a890" area="courtyard" name="lastricato"/>
  <color symbol="r" value="c2b08a" name="strada"/>
  <color symbol="q" value="8c8c84" name="vera del pozzo"/>
  <color symbol="a" value="3f6f9a" name="acqua"/>
  <color symbol="f" value="9b7448" area="keep" name="pavimento"/>
  <color symbol="F" value="7d5a36" name="solaio"/>
  <color symbol="W" value="a39d8f" name="pietra del mastio"/>
  <color symbol="U" value="2a2622" name="feritoia"/>
  <color symbol="C" value="7c776c" name="pietra della cinta"/>
  <color symbol="Y" value="66625a" name="pietra della torre"/>
  <color symbol="g" value="8e8576" name="pietra del corpo di guardia"/>
  <color symbol="L" value="c9b48a" name="muro della caserma"/>
  <color symbol="R" value="a8452e" name="tetto"/>
  <color symbol="O" value="7a4a28" name="porta"/>
  <color symbol="o" value="4a2c18" name="assi della porta"/>
  <color symbol="N" value="3a3430" name="cornice"/>
  <color symbol="G" value="9cc4d8" name="vetro"/>
  <color symbol="T" value="a07a4a" name="scala"/>
  <color symbol="k" value="8a6a44" name="gradini"/>
  <color symbol="M" value="b5ae9e" name="merli"/>
  <color symbol="D" value="6e6252" name="pavimento della cantina"/>
  <color symbol="V" value="54504a" name="muro della cantina"/>
  <color symbol="#20" hidden="True" name="porta aperta"/>
  <color symbol="#21" hidden="True" name="assi aperte"/>

  <action name="open" label="Apri la porta"><all><rule in="O" out="#20"/><rule in="o" out="#21"/></all></action>
  <action name="close" label="Chiudi la porta"><all><rule in="#20" out="O"/><rule in="#21" out="o"/></all></action>
</sequence>
```
