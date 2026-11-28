# model.sculpt · primo · claude-opus-5-5 · 38 s · 10480 token d'ingresso (0 in cache), 3128 d'uscita, 0 di ragionamento · $0.11

## Richiesta

Sculpt: Casetta del pastore
What it looks like: una casetta di pietra a un piano col tetto di paglia, la porta davanti e una finestra
Class: building · box 50 × 50 × 50 voxels · at least 30 tall

Parts of the seed the program may include with <import file="…"/> where the thing has one, instead of writing it: build what the part reads, mark what it asks, include it, give its letters your colours and use them for nothing else (each says what it reads and writes; never use S nor #90-#97):
- <import file="part-leaf"/>: Leaves and lids that open (part-leaf), included after the piece is built: write each leaf shut with L, one voxel thick on a face with air in front of it, and its hinge with #80, the air cell in front of the end it turns on, at every layer of the leaf (a lid: the air over its back edge, all along it). It writes #81, hidden, where the leaf turns open on its hinge, out into the air as far as the leaf is wide (leave that air free; two hinges at the two ends of one run of L share it). The actions are yours: <action name="open" label="Apri le ante"><all><rule in="L" out="#82"/><rule in="#81" out="#83"/></all></action>, close back; #82 is hidden, give #83 the colour of L.
- <import file="part-window"/>: Rows of windows (part-window), included after the walls have risen, outside <pieces> and before part-slits: mark with U a band of your walls through their whole thickness, as tall as a window with its sill and lintel (8 to 16), with your wall above and under it. On every straight stretch of a face with air in front and past its ends (a corner, a door) it centres a window 8 wide (9 on an odd stretch), then outward piers of 6 and windows of 8 while 3 of wall stay at the end (on a stretch that runs to the edge of the box, from its free end; none on the faces of an inner corner, a room): the frame N, the sill jutting out by one, the glass G, the wall open behind it. What is left of the band stays U: turn it back to your wall after (<prl in="U" out="W"/>). Give N and G your colours.

## Risposta

```xml
<sequence values="BDdNnORUAQH" size="50 50 50" symmetry="(xy)">
  <color symbol="D" value="a39e92" name="pietra dei muri"/>
  <color symbol="d" value="5e5850" name="zoccolo di pietra"/>
  <color symbol="N" value="4a2e18" name="travi scure"/>
  <color symbol="n" value="7a4d28" name="frontone di legno"/>
  <color symbol="O" value="9a6233" name="porta di assi"/>
  <color symbol="R" value="d2a146" name="paglia"/>
  <color symbol="U" value="9fd8e8" alpha="0.4" name="vetro"/>
  <color symbol="A" value="7d786f" name="gradino"/>
  <color symbol="Q" hidden="True" name="prisma tetto"/>
  <color symbol="H" hidden="True" name="porta aperta"/>

  <!-- walls: x 7..42, y 11..38, z 0..32 -->
  <box at="25 25 0" size="36 28 33" color="D"/>
  <box at="25 25 1" size="32 24 32" color="B"/>
  <box at="25 25 0" size="36 28 2" color="d" on="D"/>

  <!-- corner beams -->
  <all in="BB/BD" out="**/*N"/>

  <!-- roof: eave layer, prism, slopes along y (ridge along x) -->
  <box at="25 25 33" size="40 32 1" color="Q"/>
  <all in="B Q" out="Q *" steps="16"/>
  <all in="*/Q B/*" out="*/B */*" symmetry="(y)"/>
  <all in="BQ" out="*n" symmetry="(x)"/>
  <all in="Q" out="R"/>

  <!-- door at the front -->
  <box at="25 37 2" size="8 3 29" color="O" on="D"/>
  <box at="25 37 31" size="10 3 2" color="N" on="D"/>
  <box at="25 40 0" size="10 2 1" color="A"/>

  <!-- window beside the door -->
  <box at="14 38 13" size="8 1 10" color="N" on="D"/>
  <box at="14 38 14" size="6 1 8" color="U" on="N"/>
  <box at="14 37 14" size="6 1 8" color="B" on="D"/>
  <box at="14 39 13" size="8 1 1" color="N"/>

  <action name="open" label="Apri la porta">
    <all in="O" out="H"/>
  </action>
  <action name="close" label="Chiudi la porta">
    <all in="H" out="O"/>
  </action>
</sequence>
```
