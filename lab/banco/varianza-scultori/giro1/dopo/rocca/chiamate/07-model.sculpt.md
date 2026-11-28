# model.sculpt · correzione · claude-opus-5-5 · 49 s · 65535 token d'ingresso (11886 in cache), 5843 d'uscita, 0 di ragionamento · $0.39 · 1 immagini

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
<!--
  Rocca di confine.
  Parts: the keep (mastio) h, two storeys and a terrace with merlons, inside its walls w, around H;
  the stair zone s along its back wall; the cellar band l under the keep, toward large x, two cells back from the front wall.
  The yard c around the keep; the curtain wall W, two cells thick, around it; towers t on its outer corners.
  The way out runs from H to the front: the keep door d, the paving n, the gatehouse G, the road r.
  Seeds change: the keep's depth behind and in front, where the stair sits, where the barracks and the well go.
  Large: the keep in a thin yard, the ring, the gatehouse. Huge: a wide yard with barracks b and a well Q.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwcWtmdnGrsQbl">
    <rule in="E" out="E"/><rule in="H" out="H"/>

    <all in="E/[Hh]" out="h/*" symmetry="()" steps="3"/>
    <prl in="E/h" out="h/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="4"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="5"/>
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

    <all in="h/h/h/h/h/[wd]" out="l/l/l/*/*/*" symmetry="()"/>
    <all in="wl" out="*h" symmetry="()" steps="2"/>
    <all in="hl" out="*h" symmetry="()" steps="1"/>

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
The attached image shows it from four sides. The Artist gave it 6/10.
Problems: Il mastio centrale ha un tetto piatto marrone enorme che, visto dall'alto in 3/4, domina la figura e sembra un tavolo di legno più che una rocca: la piattaforma merlata non si legge come pietra; Le torri d'angolo e le ali laterali sono scure e fuse con le loro ombre grigio-blu: da destra e da sinistra la massa diventa una macchia indistinta, non si contano le torri; Base verde saturo sotto l'edificio (un bordo di prato acceso) che stona con l'ambiente smorzato e sembra un basamento estraneo; La porta si vede solo sul fronte ed è stretta e bassa rispetto alla facciata; la cornice merlata sopra la porta è piccola e confusa; Muri principali e ali hanno toni troppo vicini (grigio-bruno su grigio-bruno): parti vicine non abbastanza staccate di chiaro e scuro; Feritoie poche e minute, quasi puntini sotto i merli; le finestre azzurre grandi sono più da casa che da fortezza di confine
Advice: Copri la cima del mastio con un pavimento di lastre di pietra chiaro o un tetto a padiglione basso in rosso mattone, così il tetto diventa l'unico accento saturo e si stacca dai muri; Schiarisci le torri d'angolo di un tono rispetto alle ali di raccordo e date loro merli ben visibili, perché ogni torre si legga come un cilindro o un parallelepipedo a sé; Togli la fascia verde acceso alla base, o portala al verde caldo smorzato del prato; Allarga la porta e incorniciala con un arco di pietra più chiara, legno scuro dentro; mettile sopra una piccola caditoia leggibile; Sostituisci le finestre azzurre dei piani bassi con feritoie verticali strette e scure, lasciando finestre solo all'ultimo piano; Usa circa 8 a 5 tra altezza del mastio e larghezza della cinta bassa, così il mastio svetta più netto sulle ali
What the game made of it, in text:
### Seed 1: grid 100×100×80, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Emerald, c cortile, W pietra del mastio, n lastricato, G vetro, r strada, f pavimento, F solaio, U feritoia, C pietra della cinta, Y pietra della torre, g pietra del corpo di guardia, O porta, o assi della porta, N cornice, k gradini, M merli
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYcMCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYccccccccccccccccccccccccccccccccccccccCCCCC
YYYYYYYMcccccccccccccccccccccccccccccccccccccCCCCC
EEECCCCCccMMWWMMWWMMWWMMWWMWWMWWMMWWMMWWMMMccCCCCC
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC
EEECCCCCccWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWcccCCCCC
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCC
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCC
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCC
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC
EEECCCCCccMWWWWWWWWWWWMWWWWWWMWWWWWWWWWWWWMccCCCCC
YYMYYMMMccccccNNNNcccccnNNNNnnccccNNNNcccccccCCCCC
YYYYYYYccccccccccccccccnnnnnnncccccccccccccccCCCCC
YYYYYYYYcccccccccccccccnnnnnnncccccccccccccccCCCCC
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCEMMgrMEMECCCCCCCCCCCCCCCCCCC
YYYYYYYYYYEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEE
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
kkhkkkhkkk0000000000000000000000000000000000000000
hhhhhhhhhk0000000000000000000000000000000000000000
hhhhhhhhhk0000000000000000000000000000000000000000
hhhhhhhhhh0000000000000000000000000000000000000000
hhhhhhhhhk0000000000000000000000000000000000000000
hhhhhhhhhkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
hhhhhhhhhkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
hhhhhhhhhhaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
hhhhhhhhhkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
hhhhhhhhhkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
hhhhhhhhkkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
hhhhhhhk0000000000000000000000000000000000000aaaaa
hhkkhkkk000000000hhhh000hhhhh00hhhhh000000000aaaaa
00aaaaaa00wwwtwwwtwwwtwwwtwwtwwtwwwtwwwtwww00aaaaa
00aaaaaa00wtttttttttttttttttttttttttttttttw00aaaaa
00aaaaaa00wtttttttttttttttttttttttttttttttw00aaaaa
00aaaaaa0htttsssssssssssssssssssssssssssttt00aaaaa
00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa0htttsssssssssssssssssssssssssssttt00aaaaa
00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa0htttsssssssssssssssssssssssssssttt00aaaaa
00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa0htttsssssssssssssssssssssssssssttt00aaaaa
00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa0htttsssssssssssssssssssssssssssttt00aaaaa
00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
00aaaaaa0htttsssssssssssssssssssssssssssttt00aaaaa
00aaaaaa00wtttttttttttwwwtwwwwttttttttttttw00aaaaa
00aaaaaa00wtttttttttttwttttttwttttttttttttw00aaaaa
00aaaaaa00wwwtwwwtwwwtwwwwtwwwwtwwwtwwwtwww00aaaaa
hhkkhkkk000000hhhhh00000hhhhh00000hhhhh000000aaaaa
hhhhhhhk0000000000000000000000000000000000000aaaaa
hhhhhhhhkkaaaaaaaaaaaaiiigiiiiaaaaaaaaaaaaaaaaaaaa
hhhhhhhhhkaaaaaaaaaaaaiggggggiaaaaaaaaaaaaaaaaaaaa
hhhhhhhhhkaaaaaaaaaaaaggggggggaaaaaaaaaaaaaaaaaaaa
hhhhhhhhhhaaaaaaaaaaaaiggggggiaaaaaaaaaaaaaaaaaaaa
hhhhhhhhhkaaaaaaaaaaaaiggggggiaaaaaaaaaaaaaaaaaaaa
hhhhhhhhhkaaaaaaaaaaaaiiigiiiiaaaaaaaaaaaaaaaaaaaa
hhhhhhhhhh0000000000000000000000000000000000000000
hhhhhhhhhh0000000000000000000000000000000000000000
```
Front (looking from the front; the sky at the top):
```
.......................MMM.MMM....................
..........MMM.MMM.MMM.MMMMMMMMM.MMM.MMM.MMM.......
..........MMM.MMM.MMM.MMMMMMMMM.MMM.MMM.MMM.......
..........MMM.MMM.MMM.MWWWWWWWM.MMM.MMM.MMM.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WUWWWUWWWUWWWWWWWWWWWWWUWWWUWWWUW.......
..........WUWWWUWWWUWWWWWWWWWWWWWUWWWUWWWUW.......
..........WUWWWUWWWUWWWWWWWWWWWWWUWWWUWWWUW.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WWWWWWWWWWWWWWNNNNWWWWWWWWWWWWWWW.......
..........WWWWNGGGNWWWWWNGGGNWWWWWNGGGNWWWW.......
..........WWWWNGGGNWWWWWNGGGNWWWWWNGGGNWWWW.......
MMMMMMMMMMWWWWNGGGNWWWWWNGGGNWWWWWNGGGNWWWW.......
MMMMMMMMMMWWWWNGGGNWWWWWNGGGNWWWWWNGGGNWWWW.......
MMMMMMMMMMWWWWNGGGNWWWWMMGGMNMWWWWNGGGNWWWW.......
YYYYYYYYYYWWWWNNNNNWWWWMMWMMMMWWWWNNNNNWWWW.......
YYYYYYUYYYWWWWWWWWWWWWWMMWWMWMWWWWWWWWWWWWW.......
YYYYYYUYYYWWWWWWWWWWWWWgggggggWWWWWWWWWWWWW.......
YYYYYYUYYYWWWWWWWWWWWWWgggggggWWWWWWWWWWWWW.......
YYYYYYYYYYWWWWWWWWWWWWWNNNNNNNWWWWWWWWWWWWW.......
YYYYYYYYYYWWWWWWWWWWWWNoooooooNWWWWWWWWWWWW.......
YYYYYYYYYYWWWWWWWWWWWWNoooooooNWWWWWWWWWWWW.......
YYYYYYYYYYWWWWWWWWWWWWNoooooooNWWWWWWWWWWWW.......
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYEEEEEEEEEEEEEEErroEEEEEEEEEEEEEEEEEEEEEE
```
Right side (looking from the right):
```
......................................MM..........
...............MMM.MMM.MMM.M.MMM.MMM.MMM..........
...............MMM.MMM.MMM.M.MMM.MMM.MMM..........
...............MMM.MMM.MMM.M.MMM.MMM.MMM..........
...............WWWWWWWWWWWWWWWWWWWWWWWWW..........
...............WUWWWUWWWUWWWWWWWWWWWWWWW..........
...............WUWWWUWWWUWWWWWWWWWWWWWWW..........
...............WUWWWUWWWUWWWWWWWWWWWWWWW..........
...............WWWWWWWWWWWWWWWWWWWWWWWWW..........
...............WWWWWWWWWWWWWWWWWWWWWWWWW..........
...............WWWWWWWWWWWWWWWWWWWWWWWWW..........
...............WWWWWWWWWWWWWWWWWWWWWWWWW..........
...............WWWWGGGNWWWGGGNWWWGGGNWWW..........
...............WWWWGGGNWWWGGGNWWWGGGNWWW..........
..MMM.MMM.MMMMMWWWWGGGNWWWGGGNWWWGGGNWWWMMMMM.MM..
..MMM.MMM.MMMMMWWWWGGGNWWWGGGNWWWGGGNWWWMMMMM.MM..
..MMM.MMM.MMMMMWWWWGGGNWWWGGGNWWWGGGNWWWMMMMMMMM..
..YYYYYYYYYYYYYWWWWNNNNWWWNNNNWWWNNNNWWWNYYMYMMMYY
..YYYYYYYYYUYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYMYMMMYY
..YYYYYYYYYUYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYgggggYY
..YYYYYYYYYUYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYgggggYY
..YYYYYYYYYYYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYNNNNYYY
..YYYYYYYYYYYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYooooOYY
..YYYYYYYYYYYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYooooOYY
..YYYYYYYYYYYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYooooOYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
EEEEEEECCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCEE
```
Cut at z=11 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
YYYYYYYYYY........................................
YYYYYYYYYY........................................
YYYYYYYYYY........................................
YYYYYYYYYY........................................
YYYYYYYYYY........................................
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYY.....................................CCCCC
YYYYYYYY.....................................CCCCC
..CCCCCC..WWWWWWWNGGGWWWNGGGWWWWGGGWWWWWWWW..CCCCC
..CCCCCC..WWWWWWWW..WWWWW...WWWW...WWWWWWWW..CCCCC
..CCCCCC..WWWWWWW...kWWWk...WWWW...WWWWWWWW..CCCCC
..CCCCCC..WWW.......kkkkkk..............WWW..CCCCC
..CCCCCC..G.........kkkkkk................G..CCCCC
..CCCCCC..G.........kkkkkk................G..CCCCC
..CCCCCC..G.........kkkkkk................G..CCCCC
..CCCCCC..WWW.......kkkkk...............WWN..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..G...............................G..CCCCC
..CCCCCC..G...............................G..CCCCC
..CCCCCC..G...............................G..CCCCC
..CCCCCC..WWW...........................WWN..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..G...............................G..CCCCC
..CCCCCC..G...............................G..CCCCC
..CCCCCC..G...............................G..CCCCC
..CCCCCC..WWW...........................WWN..CCCCC
..CCCCCC..WWWW....WWWWNoooooooNWWWW...WWWWW..CCCCC
..CCCCCC..WWWWW..WWWWWNoooooooNWWWW...WWWWW..CCCCC
..CCCCCC..WWWWWGGWWWWWNoooooooNWWWWGGGWWWWW..CCCCC
YYYYYYYY.....................................CCCCC
YYYYYYYY.....................................CCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYY........................................
YYYYYYYYYY........................................
```
Cut at z=43 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
.M..MM..MM........................................
.........M........................................
.........M........................................
..................................................
..................................................
.........M........................................
..................................................
..................................................
.........M........................................
.........M........................................
.........M........................................
..................................................
..M..MMM..........................................
..........WWWWWWWNGGGWWWNGGGWWWWGGGWWWWWWWW.......
..........WWWWWWWW..WWWWW...WWWW...WWWWWWWW.......
..........WWWWWWW....WWW....WWWW...WWWWWWWW.......
..........WWW...........................WWW.......
..........G...............................G.......
..........G...............................G.......
..........G...............................G.......
..........WWW...........................WWN.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........G...............................G.......
..........G...............................G.......
..........G...............................G.......
..........WWW...........................WWN.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........G...............................G.......
..........G...............................G.......
..........G...............................G.......
..........WWW...........................WWN.......
..........WWWW....WWWWWWNGGGNWWWWW....WWWWW.......
..........WWWWW...WWWWWWW...WWWWWWW...WWWWW.......
..........WWWWWGGGWWWWWWWGGGWWWWWWWGGGWWWWW.......
..M..MMM..........................................
..................................................
.........M........................................
.........M........................................
.........M........................................
..................................................
..................................................
.........M........................................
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
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   hhhhhhhhhk0000000000000000000000000000000000000000
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   hhhhhhhhhk0000000000000000000000000000000000000000
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   hhhhhhhhhh0000000000000000000000000000000000000000
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   hhhhhhhhhk0000000000000000000000000000000000000000
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   hhhhhhhhhk0000000000000000000000000000000000000000
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   hhhhhhhhhkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   hhhhhhhhhhaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   hhhhhhhhhkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   hhhhhhhhhkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYMCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   hhhhhhhhkkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
YYYYYYYYcccccccccccccccccccccccccccccccccccccCCCCC   hhhhhhhh0000000000000000000000000000000000000aaaaa
YYYYYYYMcccccccccccccccccccccccccccccccccccccCCCCC   hhhhhhhk0000000000000000000000000000000000000aaaaa
YYMCYMMccccccccccNNNNcccNNNNMccWNNNWcccccccccCCCCC   hhkkhkkk00wwwtwwwtwwwtwwtwwtwwwtwwwtwwwtwww00aaaaa
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC   00aaaaaa00wtttttttttttttttttttttttttttttttw00aaaaa
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC   00aaaaaa00wtttttttttttttttttttttttttttttttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa00tttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCC   00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa0htttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa00tttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa0htttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCC   00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa0htttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa00tttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCC   00aaaaaa00wtttttttttttwwwwtwwwttttttttttttw00aaaaa
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC   00aaaaaa00wtttttttttttwttttttwttttttttttttw00aaaaa
EEECCCCCccMWWWWWWWWWWWMWWWWWWMWWWWWWWWWWWWMccCCCCC   00aaaaaa00wwwtwwwtwwwtwwwtwwwwwtwwwtwwwtwww00aaaaa
YYMYYMMMccccccNNNNcccccnNNNNnnccccNNNNcccccccCCCCC   hhkkhkkk000000hhhhh00000hhhhh00000hhhhh000000aaaaa
YYYYYYYccccccccccccccccnnnnnnncccccccccccccccCCCCC   hhhhhhhk0000000000000000000000000000000000000aaaaa
YYYYYYYYcccccccccccccccnnnnnnncccccccccccccccCCCCC   hhhhhhhhkkaaaaaaaaaaaaiiiigiiiaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   hhhhhhhhhkaaaaaaaaaaaaiggggggiaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   hhhhhhhhhkaaaaaaaaaaaaggggggggaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   hhhhhhhhhhaaaaaaaaaaaaiggggggiaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   hhhhhhhhhkaaaaaaaaaaaaiggggggiaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYYCCCCCCCCCCCCEMMgrMEMECCCCCCCCCCCCCCCCCCC   hhhhhhhhhkaaaaaaaaaaaaiiigiiiiaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYYEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEE   hhhhhhhhhh0000000000000000000000000000000000000000
YYYYYYYYYYEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEE   hhhhhhhhhh0000000000000000000000000000000000000000
```
### Seed 3: plan and heights side by side
```
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   hhhhhhhhhk0000000000000000000000000000000000000000
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   hhhhhhhhhk0000000000000000000000000000000000000000
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   hhhhhhhhhh0000000000000000000000000000000000000000
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   hhhhhhhhhk0000000000000000000000000000000000000000
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   hhhhhhhhhk0000000000000000000000000000000000000000
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   hhhhhhhhhkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   hhhhhhhhhhaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   hhhhhhhhhkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   hhhhhhhhhkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
YYYYYYYYYMCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   hhhhhhhhkkaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
YYYYYYYYcccccccccccccccccccccccccccccccccccccCCCCC   hhhhhhhh0000000000000000000000000000000000000aaaaa
YYYYYYYMcccccccccccccccccccccccccccccccccccccCCCCC   hhhhhhhk0000000000000000000000000000000000000aaaaa
YYMCYMMccccccccccNNNNcccNNNNMccWNNNWcccccccccCCCCC   hhkkhkkk00wwwtwwwtwwwtwwtwwtwwwtwwwtwwwtwww00aaaaa
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC   00aaaaaa00wtttttttttttttttttttttttttttttttw00aaaaa
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC   00aaaaaa00wtttttttttttttttttttttttttttttttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa00tttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCC   00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa0htttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa00tttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCC   00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa0htttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCC   00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa00tttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWNccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa0htttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa0hwttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccMWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWMccCCCCC   00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWcccCCCCC   00aaaaaa00wttsssssssssssssssssssssssssssttw00aaaaa
EEECCCCCccWWWFFFFFFFFFFFFFFFFFFFFFFFFFFFWWWccCCCCC   00aaaaaa00tttsssssssssssssssssssssssssssttt00aaaaa
EEECCCCCccMWWWWWWWWWWWWMWMWWMMWWWWWWWWWWWWMccCCCCC   00aaaaaa00wtttttttttttwwwwtwwwttttttttttttw00aaaaa
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC   00aaaaaa00wtttttttttttwttttttwttttttttttttw00aaaaa
EEECCCCCccMMcWMMNWMMcWMMNMWNMMcWMMNWMMMWMMcccCCCCC   00aaaaaa00wwwtwwwtwwwtwwwwtwwwwtwwwtwwwtwww00aaaaa
EEECCCCCcccccccccccccccnnnnnnncccccccccccccccCCCCC   00aaaaaa0000000000000000000000000000000000000aaaaa
EEECCCCCcccccccccccccccnnnnnnncccccccccccccccCCCCC   00aaaaaa0000000000000000000000000000000000000aaaaa
EEECCCCCCCCCCCCCCCCCCCNMMggMgMNCCCCCCCCCCCCCCCCCCC   00aaaaaaaaaaaaaaaaaaaaiiigiiiiaaaaaaaaaaaaaaaaaaaa
EEECCCCCCCCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   00aaaaaaaaaaaaaaaaaaaaiggggggiaaaaaaaaaaaaaaaaaaaa
EEECCCCCCCCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   00aaaaaaaaaaaaaaaaaaaaiggggggiaaaaaaaaaaaaaaaaaaaa
EEECCCCCCCCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   00aaaaaaaaaaaaaaaaaaaaggggggggaaaaaaaaaaaaaaaaaaaa
EEECCCCCCCCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   00aaaaaaaaaaaaaaaaaaaaiggggggiaaaaaaaaaaaaaaaaaaaa
```
How much the plans of the seeds differ: 0.29 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 100×100×80, 198 nodi, 576 passi, finito in 430 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Honey, E=Emerald, h=sala del mastio, w=muro del mastio, c=cortile (marcatore), W=pietra del mastio, t=torre, m=asse, d=porta del mastio, n=lastricato, G=vetro, r=strada, s=scala, l=sala sopra la cantina, P=soglia, x=cinta, A=soglia del portale, f=pavimento, F=solaio, U=feritoia, C=pietra della cinta, Y=pietra della torre, g=pietra del corpo di guardia, O=porta, o=assi della porta, N=cornice, T=scala, k=gradini, M=merli, j=corpo di guardia, #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), #93=terreno di prova (marcatore), #94=? (marcatore), #95=? (marcatore), #96=? (marcatore), #97=? (marcatore).
Alla fine: C 60720, W 56937, Y 33142, o 6510, F 4240, k 2720, U 2645, f 2200, N 2079, E 1925, M 1506, G 1500, c 1175, g 750, O 240, n 75, r 25.
  #3 map scala 1/5 1/5 1: ×1, 400 celle x0-19 y0-19 z0-79, passi 1
#4-34 all×25, one×1, prl×1: 406 celle x0-19 y1-19 z0, passi 2-41
   #38 map scala 5 5 1: ×1, 10000 celle x0-99 y0-99 z0-79, passi 42
#40-42 prl×1, all×2: 5475 celle x25-79 y35-74 z0-2, passi 43-45
   #43 all . h → h . passi=31: ×31, 124000 celle x25-79 y35-74 z1-32, passi 46-76, h→. 62000, .→h 62000
#44-45 all×2: 16400 celle x25-79 y35-74 z2-33, passi 77-107
   #46 all . h → h . (+1) passi=31: ×31, 136400 celle x25-79 y35-74 z33-64, passi 108-138, h→. 62000, .→h 62000, s→. 6200, .→s 6200
     r1 . h → h . ×62000; r2 . s → s . ×6200
#47-50 prl×1, all×3: 15250 celle x20-84 y30-94 z0-64, passi 139-147
   #51 all . w → w U passi=12: ×12, 25200 celle x20-84 y30-79 z6-19, passi 148-159, w→U 12600, .→w 12600
   #52 all . w → w W passi=14: ×14, 29400 celle x20-84 y30-79 z18-33, passi 160-173, w→W 14700, .→w 14700
   #53 all . w → w W passi=6: ×6, 12600 celle x20-84 y30-79 z32-39, passi 174-179, w→W 6300, .→w 6300
   #54 all . w → w U passi=12: ×12, 25200 celle x20-84 y30-79 z38-51, passi 180-191, w→U 12600, .→w 12600
#55-56 all×1, prl×1: 32550 celle x20-84 y30-79 z50-66, passi 192-207
   #57 all . x → x C passi=23: ×23, 117300 celle x5-99 y15-94 z0-23, passi 208-230, x→C 58650, .→x 58650
#58-60 prl×2, all×1: 12900 celle x5-99 y15-94 z1-35, passi 231-266
   #61 all . t → t Y passi=39: ×39, 66300 celle x0-19 y5-99 z0-39, passi 267-305, t→Y 33150, .→t 33150
#62-76 prl×1, all×4: 14890 celle x0-60 y5-99 z0-39, passi 306-338
#87-103 all×5, prl×9: 24266 celle x19-85 y29-80 z6-50, passi 339-423
#104-112 prl×3, all×4: 30028 celle x19-85 y29-80 z6-50, passi 424-430
#117-198 all×16, prl×6: 20369 celle x0-99 y5-99 z1-72, passi 431-574
Senza effetto (non hanno mai cambiato una cella):
#5 prl E/h → h/* passi=1
#7 prl h/E → */h passi=1
#14 all cEEEEEE → *cccc** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#15 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#35 one WWWWWW/cccccc/cccccc/cccccc → ******/bbbbbb/bbbbbb/****** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#36 one ccccc/ccccc/ccccc/ccccc/ccccc → *****/*****/**Q**/*****/***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#39 all l . → * D: le celle cercate c'erano, ma mai disposte come nel pattern
#63 all . b → b L passi=19: in quel momento nella griglia non c'erano celle "b"
#64 prl b → R: in quel momento nella griglia non c'erano celle "b"
#65 all . q → q * passi=4: in quel momento nella griglia non c'erano celle "q"
#66 all R. → *R passi=1: in quel momento nella griglia non c'erano celle "R"
#67 all *****/*****/**.**/*****/***** **R**/**R**/RRRRR… → *****/*****/**R**/*****/***** *****/*****/*****… passi=10: in quel momento nella griglia non c'erano celle "R"
… e altri 83
Improve it: answer with the whole program.

The program you wrote:
<!--
  Rocca di confine.
  Parts: the keep (mastio) h, two storeys and a stone terrace with merlons, inside its walls w, around H;
  the stair zone s along its back wall; the cellar band l under the keep, two cells back from the front wall.
  The yard c around the keep; the curtain wall W, two cells thick, around it; towers t on its outer corners.
  The way out runs from H to the front: the keep door d, the paving n, the gatehouse G, the road r.
  Seeds change: the keep's depth behind and in front, where the stair sits, where the barracks and the well go.
  Large: the keep in a thin yard, the ring, the gatehouse. Huge: a wide yard with barracks b and a well Q.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwcWtmdnGrsQbl">
    <rule in="E" out="E"/><rule in="H" out="H"/>

    <all in="E/[Hh]" out="h/*" symmetry="()" steps="3"/>
    <prl in="E/h" out="h/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="4"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="5"/>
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

    <all in="h/h/h/h/h/[wd]" out="l/l/l/*/*/*" symmetry="()"/>
    <all in="wl" out="*h" symmetry="()" steps="2"/>
    <all in="hl" out="*h" symmetry="()" steps="1"/>

    <one in="WWWWWW/cccccc/cccccc/cccccc" out="******/bbbbbb/bbbbbb/******" steps="1"/>
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <map scale="5 5 1" values="BEhlswPxAtbcnrqafFWUCYgLROoNGTkMDVjZ#90#91#92#93#94">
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
      <prl><rule in="h" out="Z"/><rule in="s" out="Z"/></prl>

      <all in="B P" out="w O" steps="1"/>
      <all in="B A" out="j O" steps="1"/>
      <all in="B w" out="w W" steps="32"/>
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
      <union symbol="=" values="fFZ"/>
      <import file="part-door"/>
      <import file="part-window"/>
      <prl in="U" out="W"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>
      <import file="part-cellar"/>
      <import file="part-stair"/>
    </map>
  </map>

  <color symbol="E" hidden="True"/>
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
  <color symbol="Z" value="d8d0bc" name="terrazza di lastre"/>
  <color symbol="W" value="b3a68c" name="pietra del mastio"/>
  <color symbol="U" value="1e1a18" name="feritoia"/>
  <color symbol="C" value="6c675d" name="pietra della cinta"/>
  <color symbol="Y" value="9e978a" name="pietra della torre"/>
  <color symbol="g" value="c4b89c" name="pietra del corpo di guardia"/>
  <color symbol="L" value="c9b48a" name="muro della caserma"/>
  <color symbol="R" value="a8452e" name="tetto"/>
  <color symbol="O" value="6a3c1e" name="porta"/>
  <color symbol="o" value="3e2414" name="assi della porta"/>
  <color symbol="N" value="e2dccb" name="cornice"/>
  <color symbol="G" value="5d7f92" name="vetro"/>
  <color symbol="T" value="a07a4a" name="scala"/>
  <color symbol="k" value="8a6a44" name="gradini"/>
  <color symbol="M" value="cfc8b6" name="merli"/>
  <color symbol="D" value="6e6252" name="pavimento della cantina"/>
  <color symbol="V" value="54504a" name="muro della cantina"/>
  <color symbol="#20" hidden="True" name="porta aperta"/>
  <color symbol="#21" hidden="True" name="assi aperte"/>

  <action name="open" label="Apri la porta"><all><rule in="O" out="#20"/><rule in="o" out="#21"/></all></action>
  <action name="close" label="Chiudi la porta"><all><rule in="#20" out="O"/><rule in="#21" out="o"/></all></action>
</sequence>
It does not pass: taglia Grande, seme 1: cantina: dalla porta non si scende in cantina — the cellar under the ground: something there, every floor down there reached from the ground floor, a body going down to it on foot from the door
What the game made of it, in text:
### Seed 1 at large: grid 100×100×100, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E marker, c cortile, W pietra del mastio, n lastricato, G vetro, r strada, f pavimento, F solaio, U feritoia, C pietra della cinta, Y pietra della torre, g pietra del corpo di guardia, O porta, o assi della porta, N cornice, k gradini, M merli, D pavimento della cantina, V muro della cantina, Z terrazza di lastre
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYcMCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYccccccccccccccccccccccccccccccccccccccCCCCC
YYYYYYYMcccccccccccccccccccccccccccccccccccccCCCCC
EEECCCCCccMMWWMMWWMMWWMMWWMWWMWWMMWWMMWWMMMccCCCCC
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC
EEECCCCCccWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWcccCCCCC
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWNccCCCCC
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWNccCCCCC
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWcccCCCCC
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC
EEECCCCCccMWWWWWWWWWWWMWWWWWWMWWWWWWWWWWWWMccCCCCC
YYMYYMMMccccccNNNNcccccnNNNNnnccccNNNNcccccccCCCCC
YYYYYYYccccccccccccccccnnnnnnncccccccccccccccCCCCC
YYYYYYYYcccccccccccccccnnnnnnncccccccccccccccCCCCC
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCEMEMggMMECCCCCCCCCCCCCCCCCCC
YYYYYYYYYYEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEE
YYYYYYYYYYEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEE
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
77777777777777777777777777777777777777777777777777
77777777777777777777777777777777777777777777777777
nnlnnnlnnn7777777777777777777777777777777777777777
llllllllln7777777777777777777777777777777777777777
llllllllln7777777777777777777777777777777777777777
llllllllll7777777777777777777777777777777777777777
llllllllln7777777777777777777777777777777777777777
lllllllllnffffffffffffffffffffffffffffffffffffffff
lllllllllnffffffffffffffffffffffffffffffffffffffff
llllllllllffffffffffffffffffffffffffffffffffffffff
lllllllllnffffffffffffffffffffffffffffffffffffffff
lllllllllnffffffffffffffffffffffffffffffffffffffff
llllllllnnffffffffffffffffffffffffffffffffffffffff
llllllln7777777777777777777777777777777777777fffff
llnnlnnn777777777llll777lllll77lllll777777777fffff
77ffffff77wwwuwwwuwwwuwwwuwwuwwuwwwuwwwuwww77fffff
77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff7luuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff7luuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff7luuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff7luuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff7luuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
77ffffff7luuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
77ffffff77wuuuuuuuuuuuxxxvxxxxuuuuuuuuuuuuw77fffff
77ffffff77wuuuuuuuuuuuxvvvvvvxuuuuuuuuuuuuw77fffff
77ffffff77wwwuwwwuwwwuxxxxvxxxwuwwwuwwwuwww77fffff
llnnlnnn777777lllll77777lllll77777lllll777777fffff
llllllln7777777777777777777777777777777777777fffff
llllllllnnffffffffffffmmmmjmmmffffffffffffffffffff
lllllllllnffffffffffffmjjjjjjmffffffffffffffffffff
lllllllllnffffffffffffjjjjjjjmffffffffffffffffffff
llllllllllffffffffffffmjjjjjjjffffffffffffffffffff
lllllllllnffffffffffffmjjjjjjmffffffffffffffffffff
lllllllllnffffffffffffmmmmjmmmffffffffffffffffffff
llllllllll7777777777777777777777777777777777777777
llllllllll7777777777777777777777777777777777777777
```
Front (looking from the front; the sky at the top):
```
.......................MMM.MMM....................
..........MMM.MMM.MMM.MMMMMMMMM.MMM.MMM.MMM.......
..........MMM.MMM.MMM.MMMMMMMMM.MMM.MMM.MMM.......
..........MMM.MMM.MMM.MWWWWWWWM.MMM.MMM.MMM.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WUWWWUWWWUWWWWWWWWWWWWWUWWWUWWWUW.......
..........WUWWWUWWWUWWWWWWWWWWWWWUWWWUWWWUW.......
..........WUWWWUWWWUWWWWWWWWWWWWWUWWWUWWWUW.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WWWWWWWWWWWWWWNNNNWWWWWWWWWWWWWWW.......
..........WWWWNGGGNWWWWWNGGGNWWWWWNGGGNWWWW.......
..........WWWWNGGGNWWWWWNGGGNWWWWWNGGGNWWWW.......
MMMMMMMMMMWWWWNGGGNWWWWWNGGGNWWWWWNGGGNWWWW.......
MMMMMMMMMMWWWWNGGGNWWWWWNGGGNWWWWWNGGGNWWWW.......
MMMMMMMMMMWWWWNGGGNWWWWMNMGGMMWWWWNGGGNWWWW.......
YYYYYYYYYYWWWWNNNNNWWWWMMMWMMMWWWWNNNNNWWWW.......
YYYYYYUYYYWWWWWWWWWWWWWMWMWWMMWWWWWWWWWWWWW.......
YYYYYYUYYYWWWWWWWWWWWWWgggggggWWWWWWWWWWWWW.......
YYYYYYUYYYWWWWWWWWWWWWWgggggggWWWWWWWWWWWWW.......
YYYYYYYYYYWWWWWWWWWWWWWNNNNNNNWWWWWWWWWWWWW.......
YYYYYYYYYYWWWWWWWWWWWWNoooooooNWWWWWWWWWWWW.......
YYYYYYYYYYWWWWWWWWWWWWNoooooooNWWWWWWWWWWWW.......
YYYYYYYYYYWWWWWWWWWWWWNoooooooNWWWWWWWWWWWW.......
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYEEEEEEEEEEEEEEErroEEEEEEEEEEEEEEEEEEEEEE
.................VVVVVVVVVVVVVVVVVVVVVVV..........
.................VVVVVVVVVVVVVVVVVVVVVVV..........
.................VVVVVVVVVVVVVVVVVVVVVVV..........
.................VVVVVVVVVVVVVVVVVVVVVVV..........
.................VVVVVVVVVVVVVVVVVVVVVVV..........
.................VVVVVVVVVVVVVVVVVVVVVVV..........
.................VVVVVVVVVVVVVVVVVVVVVVV..........
.................VVVVVVVVVVVVVVVVVVVVVVV..........
.................VVVVVVVVVVVVVVVVVVVVVVV..........
.................DDDDDDDDDDDDDDDDDDDDDDD..........
```
Right side (looking from the right):
```
......................................MM..........
...............MMM.MMM.MMM.M.MMM.MMM.MMM..........
...............MMM.MMM.MMM.M.MMM.MMM.MMM..........
...............MMM.MMM.MMM.M.MMM.MMM.MMM..........
...............WWWWWWWWWWWWWWWWWWWWWWWWW..........
...............WUWWWUWWWUWWWWWWWWWWWWWWW..........
...............WUWWWUWWWUWWWWWWWWWWWWWWW..........
...............WUWWWUWWWUWWWWWWWWWWWWWWW..........
...............WWWWWWWWWWWWWWWWWWWWWWWWW..........
...............WWWWWWWWWWWWWWWWWWWWWWWWW..........
...............WWWWWWWWWWWWWWWWWWWWWWWWW..........
...............WWWWWWWWWWWWWWWWWWWWWWWWW..........
...............WWWWGGGNWWWGGGNWWWGGGNWWW..........
...............WWWWGGGNWWWGGGNWWWGGGNWWW..........
..MMM.MMM.MMMMMWWWWGGGNWWWGGGNWWWGGGNWWWMMMMM.MM..
..MMM.MMM.MMMMMWWWWGGGNWWWGGGNWWWGGGNWWWMMMMM.MM..
..MMM.MMM.MMMMMWWWWGGGNWWWGGGNWWWGGGNWWWMMMMMMMM..
..YYYYYYYYYYYYYWWWWNNNNWWWNNNNWWWNNNNWWWNYYMMMMMYY
..YYYYYYYYYUYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYMMMMMYY
..YYYYYYYYYUYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYgggggYY
..YYYYYYYYYUYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYgggggYY
..YYYYYYYYYYYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYNNNNYYY
..YYYYYYYYYYYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYooooOYY
..YYYYYYYYYYYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYooooOYY
..YYYYYYYYYYYYYWWWWWWWWWWWWWWWWWWWWWWWWWYYYooooOYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
..YYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCYY
EEEEEEECCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCEE
.........................VVVVVVVV.................
.........................VVVVVVVV.................
.........................VVVVVVVV.................
.........................VVVVVVVV.................
.........................VVVVVVVV.................
.........................VVVVVVVV.................
.........................VVVVVVVV.................
.........................VVVVVVVV.................
.........................VVVVVVVV.................
.........................DDDDDDDD.................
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
.................VVVVVVVVVVVVVVVVVVVVVVV..........
.................VV..........kkkkkkk...V..........
.................VV.........kkkkkkkk...V..........
.................VV.........kkkkkkkk...V..........
.................VV.........kkkkkkkk...V..........
.................VV.........kkkkkkkk...V..........
.................VVVVVVVVVVVVkkkkkkkVVVV..........
..................VVVVVVVVVVVVVVVVVVVVVV..........
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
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
YYYYYYYYYY........................................
YYYYYYYYYY........................................
YYYYYYYYYY........................................
YYYYYYYYYY........................................
YYYYYYYYYY........................................
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC
YYYYYYYY.....................................CCCCC
YYYYYYYY.....................................CCCCC
..CCCCCC..WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW..CCCCC
..CCCCCC..WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW..CCCCC
..CCCCCC..WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW..CCCCC
..CCCCCC..WWW..........kkk..............WWW..CCCCC
..CCCCCC..WWW..........kkk..............WWW..CCCCC
..CCCCCC..WWW..........kkk..............WWW..CCCCC
..CCCCCC..WWW..........kkk..............WWW..CCCCC
..CCCCCC..WWW..........kk...............WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWW...........................WWW..CCCCC
..CCCCCC..WWWWWWWWWWWWNoooooooNWWWWWWWWWWWW..CCCCC
..CCCCCC..WWWWWWWWWWWWNoooooooNWWWWWWWWWWWW..CCCCC
..CCCCCC..WWWWWWWWWWWWNoooooooNWWWWWWWWWWWW..CCCCC
YYYYYYYY.....................................CCCCC
YYYYYYYY.....................................CCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYYCCCCCCCCCCCCNoooooooNCCCCCCCCCCCCCCCCCCC
YYYYYYYYYY........................................
YYYYYYYYYY........................................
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
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWW...........................WWW.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..........WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.......
..................................................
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
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   llllllllln7777777777777777777777777777777777777777
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   llllllllln7777777777777777777777777777777777777777
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   llllllllll7777777777777777777777777777777777777777
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   llllllllln7777777777777777777777777777777777777777
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   llllllllln7777777777777777777777777777777777777777
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   lllllllllnffffffffffffffffffffffffffffffffffffffff
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   llllllllllffffffffffffffffffffffffffffffffffffffff
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   lllllllllnffffffffffffffffffffffffffffffffffffffff
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   lllllllllnffffffffffffffffffffffffffffffffffffffff
YYYYYYYYYMCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   llllllllnnffffffffffffffffffffffffffffffffffffffff
YYYYYYYYcccccccccccccccccccccccccccccccccccccCCCCC   llllllll7777777777777777777777777777777777777fffff
YYYYYYYMcccccccccccccccccccccccccccccccccccccCCCCC   llllllln7777777777777777777777777777777777777fffff
YYMCYMMccccccccccNNNNcccNNNNWccWNNNWcccccccccCCCCC   llnnlnnn77wwwuwwwuwwwuwwwuwwuwwuwwwuwwwuwww77fffff
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWcccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff7luuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWNccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWNccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWNccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff7luuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWcccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff7luuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWNccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWcccCCCCC   77ffffff77wuuuuuuuuuuuxxxxvxxxuuuuuuuuuuuuw77fffff
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC   77ffffff77wuuuuuuuuuuuxvvvvvvxuuuuuuuuuuuuw77fffff
EEECCCCCccMWWWWWWWWWWWMWWWWWWMWWWWWWWWWWWWMccCCCCC   77ffffff77wwwuwwwuwwwuxxxxvxxxwuwwwuwwwuwww77fffff
YYMYYMMMccccccNNNNcccccnNNNNnnccccNNNNcccccccCCCCC   llnnlnnn777777lllll77777lllll77777lllll777777fffff
YYYYYYYccccccccccccccccnnnnnnncccccccccccccccCCCCC   llllllln7777777777777777777777777777777777777fffff
YYYYYYYYcccccccccccccccnnnnnnncccccccccccccccCCCCC   llllllllnnffffffffffffmmmmjmmmffffffffffffffffffff
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   lllllllllnffffffffffffmjjjjjjmffffffffffffffffffff
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   lllllllllnffffffffffffjjjjjjjmffffffffffffffffffff
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   llllllllllffffffffffffmjjjjjjjffffffffffffffffffff
YYYYYYYYYYCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   lllllllllnffffffffffffmjjjjjjmffffffffffffffffffff
YYYYYYYYYYCCCCCCCCCCCCEMEMggMMECCCCCCCCCCCCCCCCCCC   lllllllllnffffffffffffmmmmjmmmffffffffffffffffffff
YYYYYYYYYYEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEE   llllllllll7777777777777777777777777777777777777777
YYYYYYYYYYEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEE   llllllllll7777777777777777777777777777777777777777
```
### Seed 3: plan and heights side by side
```
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   llllllllln7777777777777777777777777777777777777777
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   llllllllln7777777777777777777777777777777777777777
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   llllllllll7777777777777777777777777777777777777777
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   llllllllln7777777777777777777777777777777777777777
YYYYYYYYYYEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   llllllllln7777777777777777777777777777777777777777
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   lllllllllnffffffffffffffffffffffffffffffffffffffff
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   llllllllllffffffffffffffffffffffffffffffffffffffff
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   lllllllllnffffffffffffffffffffffffffffffffffffffff
YYYYYYYYYYCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   lllllllllnffffffffffffffffffffffffffffffffffffffff
YYYYYYYYYMCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC   llllllllnnffffffffffffffffffffffffffffffffffffffff
YYYYYYYYcccccccccccccccccccccccccccccccccccccCCCCC   llllllll7777777777777777777777777777777777777fffff
YYYYYYYMcccccccccccccccccccccccccccccccccccccCCCCC   llllllln7777777777777777777777777777777777777fffff
YYMCYMMccccccccccNNNNcccNNNNWccWNNNWcccccccccCCCCC   llnnlnnn77wwwuwwwuwwwuwwwuwwuwwuwwwuwwwuwww77fffff
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWcccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff7luuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWNccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWcccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWNccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff7luuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWcccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWNccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff7luuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff7lwuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccMWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWMccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWcccCCCCC   77ffffff77wuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuw77fffff
EEECCCCCccWWWZZZZZZZZZZZZZZZZZZZZZZZZZZZWWWccCCCCC   77ffffff77uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu77fffff
EEECCCCCccMWWWWWWWWWWWWMWMWWMMWWWWWWWWWWWWMccCCCCC   77ffffff77wuuuuuuuuuuuxxxxvxxxuuuuuuuuuuuuw77fffff
EEECCCCCccMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWMccCCCCC   77ffffff77wuuuuuuuuuuuxvvvvvvxuuuuuuuuuuuuw77fffff
EEECCCCCccMMcWMMNWMMcWMMNMWNMMcWMMNWMMMWMMcccCCCCC   77ffffff77wwwuwwwuwwwuxxxxvxxxwuwwwuwwwuwww77fffff
EEECCCCCcccccccccccccccnnnnnnncccccccccccccccCCCCC   77ffffff7777777777777777777777777777777777777fffff
EEECCCCCcccccccccccccccnnnnnnncccccccccccccccCCCCC   77ffffff7777777777777777777777777777777777777fffff
EEECCCCCCCCCCCCCCCCCCCNMgMggMMNCCCCCCCCCCCCCCCCCCC   77ffffffffffffffffffffmmmmjmmmffffffffffffffffffff
EEECCCCCCCCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   77ffffffffffffffffffffmjjjjjjmffffffffffffffffffff
EEECCCCCCCCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   77ffffffffffffffffffffmjjjjjjmffffffffffffffffffff
EEECCCCCCCCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   77ffffffffffffffffffffjjjjjjjjffffffffffffffffffff
EEECCCCCCCCCCCCCCCCCCCNgggggggNCCCCCCCCCCCCCCCCCCC   77ffffffffffffffffffffmjjjjjjmffffffffffffffffffff
```
How much the plans of the seeds differ: 0.29 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 100×100×100, 196 nodi, 638 passi, finito in 462 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Honey, E=Emerald (marcatore), h=sala del mastio, w=muro del mastio, c=cortile (marcatore), W=pietra del mastio, t=torre, m=asse, d=porta del mastio, n=lastricato, G=vetro, r=strada, s=scala, l=sala sopra la cantina, P=soglia, x=cinta, A=soglia del portale, f=pavimento, F=solaio, U=feritoia, C=pietra della cinta, Y=pietra della torre, g=pietra del corpo di guardia, O=porta, o=assi della porta, N=cornice, T=scala, k=gradini, M=merli, D=pavimento della cantina, V=muro della cantina, j=corpo di guardia, Z=terrazza di lastre, #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), #93=terreno di prova (marcatore), #94=? (marcatore), #95=? (marcatore), #96=? (marcatore), #97=? (marcatore).
Alla fine: C 60720, W 60685, Y 33142, o 6510, k 5870, V 4256, U 2645, Z 2200, F 2040, f 2000, E 1925, N 1592, M 1506, c 1175, G 830, g 750, D 675, O 240, n 75, r 25.
  #3 map scala 1/5 1/5 1: ×1, 400 celle x0-19 y0-19 z0-99, passi 1
#4-34 all×25, one×1, prl×1: 406 celle x0-19 y1-19 z20, passi 2-41
   #38 map scala 5 5 1: ×1, 10000 celle x0-99 y0-99 z0-99, passi 42
#39-42 all×3, prl×1: 6150 celle x25-79 y35-74 z19-22, passi 43-46
   #43 all . h → h . passi=31: ×31, 124000 celle x25-79 y35-74 z21-52, passi 47-77, h→. 62000, .→h 62000
#44-45 all×2: 16400 celle x25-79 y35-74 z22-53, passi 78-108
   #46 all . h → h . (+1) passi=31: ×31, 136400 celle x25-79 y35-74 z53-84, passi 109-139, h→. 62000, .→h 62000, s→. 6200, .→s 6200
     r1 . h → h . ×62000; r2 . s → s . ×6200
#47-49 prl×1, all×2: 2650 celle x25-79 y35-94 z20-84, passi 140-142
   #50 all . w → w W passi=32: ×32, 67200 celle x20-84 y30-79 z20-53, passi 143-174, w→W 33600, .→w 33600
#51-52 all×2: 37800 celle x20-84 y30-79 z52-71, passi 175-192
#53-54 all×1, prl×1: 32550 celle x20-84 y30-79 z70-86, passi 193-208
   #55 all . x → x C passi=23: ×23, 117300 celle x5-99 y15-94 z20-43, passi 209-231, x→C 58650, .→x 58650
#56-58 prl×2, all×1: 12900 celle x5-99 y15-94 z21-55, passi 232-267
   #59 all . t → t Y passi=39: ×39, 66300 celle x0-19 y5-99 z20-59, passi 268-306, t→Y 33150, .→t 33150
#60-134 prl×15, all×20: 50181 celle x0-99 y5-99 z20-92, passi 307-476
#151-152 all×1, prl×1: 25650 celle x35-79 y50-64 z0-19, passi 477-496
#153-196 prl×11, one×1, all×15: 29405 celle x35-79 y35-64 z1-52, passi 497-636
Senza effetto (non hanno mai cambiato una cella):
#5 prl E/h → h/* passi=1
#7 prl h/E → */h passi=1
#14 all cEEEEEE → *cccc** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#15 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#35 one WWWWWW/cccccc/cccccc/cccccc → ******/bbbbbb/bbbbbb/****** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#36 one ccccc/ccccc/ccccc/ccccc/ccccc → *****/*****/**Q**/*****/***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#61 all . b → b L passi=19: in quel momento nella griglia non c'erano celle "b"
#62 prl b → R: in quel momento nella griglia non c'erano celle "b"
#63 all . q → q * passi=4: in quel momento nella griglia non c'erano celle "q"
#64 all R. → *R passi=1: in quel momento nella griglia non c'erano celle "R"
#65 all *****/*****/**.**/*****/***** **R**/**R**/RRRRR… → *****/*****/**R**/*****/***** *****/*****/*****… passi=10: in quel momento nella griglia non c'erano celle "R"
#66 all S#93 → *S passi=20: in quel momento nella griglia non c'erano celle "S", ""
… e altri 66
Fix it and answer with the whole program.

## Risposta

```xml
<!--
  Rocca di confine.
  Parts: the keep (mastio) h, two storeys and a stone terrace with merlons, inside its walls w, around H;
  the stair zone s along its back wall; the cellar band l under the keep, two cells back from the front wall,
  one cell clear of each side wall so its stair comes out on floor.
  The yard c around the keep; the curtain wall W, two cells thick, around it; towers t on its outer corners.
  The way out runs from H to the front: the keep door d, the paving n, the gatehouse G, the road r.
  Seeds change: the keep's depth behind and in front, where the stair sits, where the barracks and the well go.
  Large: the keep in a thin yard, the ring, the gatehouse. Huge: a wide yard with barracks b and a well Q.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwcWtmdnGrsQbl">
    <rule in="E" out="E"/><rule in="H" out="H"/>

    <all in="E/[Hh]" out="h/*" symmetry="()" steps="3"/>
    <prl in="E/h" out="h/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="4"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="5"/>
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

    <all in="h/h/h/h/h/[wd]" out="l/l/l/*/*/*" symmetry="()"/>
    <all in="wl" out="*h" symmetry="()" steps="1"/>
    <all in="lw" out="h*" symmetry="()" steps="1"/>

    <one in="WWWWWW/cccccc/cccccc/cccccc" out="******/bbbbbb/bbbbbb/******" steps="1"/>
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <map scale="5 5 1" values="BEhlswPxAtbcnrqafFWUCYgLROoNGTkMDVjZ#90#91#92#93#94">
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
      <prl><rule in="h" out="Z"/><rule in="s" out="Z"/></prl>

      <all in="B P" out="w O" steps="1"/>
      <all in="B A" out="j O" steps="1"/>
      <all in="B w" out="w W" steps="32"/>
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
      <union symbol="=" values="fFZ"/>
      <import file="part-door"/>
      <import file="part-window"/>
      <prl in="U" out="W"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>
      <import file="part-cellar"/>
      <import file="part-stair"/>
    </map>
  </map>

  <color symbol="E" hidden="True"/>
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
  <color symbol="Z" value="d8d0bc" name="terrazza di lastre"/>
  <color symbol="W" value="b3a68c" name="pietra del mastio"/>
  <color symbol="U" value="1e1a18" name="feritoia"/>
  <color symbol="C" value="6c675d" name="pietra della cinta"/>
  <color symbol="Y" value="9e978a" name="pietra della torre"/>
  <color symbol="g" value="c4b89c" name="pietra del corpo di guardia"/>
  <color symbol="L" value="c9b48a" name="muro della caserma"/>
  <color symbol="R" value="a8452e" name="tetto"/>
  <color symbol="O" value="6a3c1e" name="porta"/>
  <color symbol="o" value="3e2414" name="assi della porta"/>
  <color symbol="N" value="e2dccb" name="cornice"/>
  <color symbol="G" value="5d7f92" name="vetro"/>
  <color symbol="T" value="a07a4a" name="scala"/>
  <color symbol="k" value="8a6a44" name="gradini"/>
  <color symbol="M" value="cfc8b6" name="merli"/>
  <color symbol="D" value="6e6252" name="pavimento della cantina"/>
  <color symbol="V" value="54504a" name="muro della cantina"/>
  <color symbol="#20" hidden="True" name="porta aperta"/>
  <color symbol="#21" hidden="True" name="assi aperte"/>

  <action name="open" label="Apri la porta"><all><rule in="O" out="#20"/><rule in="o" out="#21"/></all></action>
  <action name="close" label="Chiudi la porta"><all><rule in="#20" out="O"/><rule in="#21" out="o"/></all></action>
</sequence>
```
