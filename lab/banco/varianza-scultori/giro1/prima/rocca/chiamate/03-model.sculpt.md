# model.sculpt · correzione · claude-opus-5-5 · 44 s · 18449 token d'ingresso (0 in cache), 5246 d'uscita, 0 di ragionamento · $0.20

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
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwvcWtdnGrmxbQes" symmetry="()">
    <rule in="E" out="E"/><rule in="H" out="H"/>
    <sequence symmetry="(xy)">
      <all in="E/[Hh]" out="h/*" symmetry="()" steps="3"/>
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
      <all in="w/h/h/h/h/h" out="*/*/*/e/e/e" symmetry="()"/>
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
      <sequence symmetry="(xy)">
        <all in="e B" out="* D"/>
        <all in="B w" out="w K" steps="8"/><all in="B w" out="w U" steps="12"/>
        <all in="B w" out="w K" steps="20"/><all in="B w" out="w U" steps="12"/>
        <all in="B w" out="w K" steps="7"/><prl in="w" out="K"/>
        <all in="B d" out="d O" steps="1"/><all in="B d" out="d K" steps="58"/><prl in="d" out="K"/>
        <all steps="1"><rule in="B h" out="h f"/><rule in="B e" out="e f"/><rule in="B s" out="s f"/></all>
        <all in="B s" out="s T" steps="1"/>
        <all steps="31"><rule in="B h" out="h B"/><rule in="B e" out="e B"/></all>
        <all in="B s" out="s B" steps="30"/>
        <all steps="1"><rule in="B h" out="h F"/><rule in="B e" out="e F"/><rule in="B s" out="s F"/></all>
        <all steps="26"><rule in="B h" out="h B"/><rule in="B e" out="e B"/><rule in="B s" out="s B"/></all>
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
      </sequence>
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
It does not pass: taglia Grande, seme 1: il programma non finisce in 8 secondi: <sequence> che comincia con <all> "B e" → "D *" dentro <map> si rifà senza fine e la griglia torna com’era (i passi: <prl> "#90" → "#91" 33%, <prl> "#91" → "B" 33%, <all> "B+ BB" → "** *#90" 33%): nella semantica di MarkovJunior un ramo dentro un altro si rifà finché, dal suo inizio, un giro intero non trova niente (aprilo, o comincialo con un segno che solo una moneta rimette: <one in="M" out="N" steps="1"/> … <prl in="N" out="M" p="0.5"/> <all in="N" out="E"/>) — the time at the largest size: every growth needs steps
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 100×100×80, 197 nodi, 6076 passi, NON finito (tempo esaurito) in 8002 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Honey, E=terra (marcatore), h=pavimento del mastio, w=muro del mastio, v=torretta, c=cortile, W=cinta, t=torre, d=porta del mastio, n=selciato, G=vetro, r=strada, m=segno, e=pavimento sopra la cantina, s=zona della scala, g=torre di porta, f=assito, F=solaio, R=terrazza, K=pietra del mastio, A=pietra della cinta, L=pietra delle torri, Z=pietra della porta, X=pietra della torretta, O=porta, o=assi della porta, N=cornice, T=scala, k=gradini, M=merli, U=feritoia, #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), #93=? (marcatore), #94=? (marcatore), #95=? (marcatore), #96=? (marcatore), #97=? (marcatore).
Alla fine: K 51163, A 40800, L 16988, M 10724, X 3870, E 3625, k 2720, o 2130, f 2025, R 2025, F 1865, c 1375, N 1267, G 1240, Z 1161, n 150, O 120, r 75.
  #3 map scala 1/5 1/5 1: ×1, 400 celle x0-19 y0-19 z0-79, passi 1
#5-30 all×17, prl×2, one×2: 333 celle x1-18 y3-19 z0, passi 2-39
   #34 map scala 5 5 1: ×1, 10000 celle x0-99 y0-99 z0-79, passi 40
#37-47 all×9, prl×2: 123450 celle x25-79 y30-84 z0-59, passi 41-162
#48-51 all×4: 234500 celle x30-74 y35-79 z1-59, passi 163-250
#52-197 prl×23, all×39: 224241 celle x4-95 y14-99 z0-79, passi 251-720
#116-122 all×2, prl×2: 321637 celle x5-94 y15-97 z9-79, passi 721-1236
#116-122 all×1, prl×2: 161024 celle x10-89 y20-94 z9-41, passi 1237-1492
#116-122 all×1, prl×2: 161024 celle x10-89 y20-94 z9-41, passi 1493-1748
#116-122 all×1, prl×2: 161024 celle x10-89 y20-94 z9-41, passi 1749-2004
#116-122 all×1, prl×2: 161024 celle x10-89 y20-94 z9-41, passi 2005-2260
#116-122 all×1, prl×2: 161024 celle x10-89 y20-94 z9-41, passi 2261-2516
#116-122 all×1, prl×2: 161024 celle x10-89 y20-94 z9-41, passi 2517-2772
#116-122 all×1, prl×2: 161024 celle x10-89 y20-94 z9-41, passi 2773-3028
#116-122 all×1, prl×2: 161024 celle x10-89 y20-94 z9-41, passi 3029-3284
#116-122 all×1, prl×2: 161024 celle x10-89 y20-94 z9-41, passi 3285-3540
#116-122 all×1, prl×2: 161024 celle x10-89 y20-94 z9-41, passi 3541-3796
#116-122 all×1, prl×2: 161024 celle x10-89 y20-94 z9-41, passi 3797-4052
#116-122 all×1, prl×2: 161024 celle x10-89 y20-94 z9-41, passi 4053-4308
#116-122 all×1, prl×2: 266067 celle x10-89 y20-94 z9-41, passi 4309-4731
Senza effetto (non hanno mai cambiato una cella):
#14 all cEEEEEEEE → *ccc***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#15 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#19 all WEEEEE → *x**** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#24 all nnn/ccc → ***/nnn: le celle cercate c'erano, ma mai disposte come nel pattern
#27 all rrr/[Ex][Ex][Ex] → ***/rrr: le celle cercate c'erano, ma mai disposte come nel pattern
#31 one WWWWWWW/ccccccc/ccccccc/ccccccc → *******/bbbbbbb/bbbbbbb/******* passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#32 one ccccc/ccccc/ccccc → *****/**Q**/***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#36 all e . → * D: le celle cercate c'erano, ma mai disposte come nel pattern
#63 all . b → b * passi=15: in quel momento nella griglia non c'erano celle "b"
#64 all . b → Y * passi=1: in quel momento nella griglia non c'erano celle "b"
#65 all . Q → Q * passi=3: in quel momento nella griglia non c'erano celle "Q"
#66 prl Q → P: in quel momento nella griglia non c'erano celle "Q"
… e altri 79
Fix it and answer with the whole program.

## Risposta

```xml
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwvcWtdnGrmxbQes" symmetry="()">
    <rule in="E" out="E"/><rule in="H" out="H"/>
    <sequence symmetry="(xy)">
      <all in="E/[Hh]" out="h/*" symmetry="()" steps="3"/>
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
      <all in="w/h/h/h/h/h" out="*/*/*/e/e/e" symmetry="()"/>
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
      <all in="B w" out="w K" steps="7"/><prl in="w" out="K"/>
      <all in="B d" out="d O" steps="1"/><all in="B d" out="d K" steps="58"/><prl in="d" out="K"/>
      <all steps="1"><rule in="B h" out="h f"/><rule in="B e" out="e f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all steps="31"><rule in="B h" out="h B"/><rule in="B e" out="e B"/></all>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B e" out="e F"/><rule in="B s" out="s F"/></all>
      <all steps="26"><rule in="B h" out="h B"/><rule in="B e" out="e B"/><rule in="B s" out="s B"/></all>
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
```
