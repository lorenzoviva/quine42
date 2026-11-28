# model.sculpt · primo · claude-opus-5-5 · 43 s · 12960 token d'ingresso (11861 in cache), 4050 d'uscita, 0 di ragionamento · $0.09

## Richiesta

Sculpt: Casetta del pastore
What it looks like: una casetta di pietra a un piano col tetto di paglia, la porta davanti e una finestra
Class: building · box 50 × 50 × 50 voxels · at least 30 tall

Parts of the seed the program may include with <import file="…"/> where the thing has one, instead of writing it: build what the part reads, mark what it asks, include it, give its letters your colours and use them for nothing else (each says what it reads and writes; never use S nor #90-#97):
- <import file="part-leaf"/>: Leaves and lids that open (part-leaf), included after the piece is built: write each leaf shut with L, one voxel thick on a face with air in front of it, and its hinge with #80, the air cell in front of the end it turns on, at every layer of the leaf (a lid: the air over its back edge, all along it). It writes #81, hidden, where the leaf turns open on its hinge, out into the air as far as the leaf is wide (leave that air free; two hinges at the two ends of one run of L share it). The actions are yours: <action name="open" label="Apri le ante"><all><rule in="L" out="#82"/><rule in="#81" out="#83"/></all></action>, close back; #82 is hidden, give #83 the colour of L.
- <import file="part-window"/>: Rows of windows (part-window), included after the walls have risen, outside <pieces> and before part-slits: mark with U a band of your walls through their whole thickness, as tall as a window with its sill and lintel (8 to 16), with your wall above and under it. On every straight stretch of a face with air in front and past its ends (a corner, a door) it centres a window 8 wide (9 on an odd stretch), then outward piers of 6 and windows of 8 while 3 of wall stay at the end (on a stretch that runs to the edge of the box, from its free end; none on the faces of an inner corner, a room): the frame N, the sill jutting out by one, the glass G, the wall open behind it. What is left of the band stays U: turn it back to your wall after (<prl in="U" out="W"/>). Give N and G your colours.

## Risposta

```xml
<sequence values="BXPQIZNnOURrHhkmD" size="25 25 25" origin="True" symmetry="(xy)">
  <color symbol="X" hidden="True" name="volume casetta"/>
  <color symbol="Q" hidden="True" name="prisma tetto"/>
  <color symbol="I" hidden="True" name="interno"/>
  <color symbol="Z" hidden="True" name="segno"/>
  <color symbol="h" hidden="True" name="misure possibili"/>
  <color symbol="k" hidden="True" name="il taglio"/>
  <color symbol="m" hidden="True" name="mescola"/>
  <color symbol="D" value="9a9284" name="pietra grigia"/>
  <color symbol="P" value="5e584f" name="zoccolo di pietra"/>
  <color symbol="N" value="4a2e18" name="travi scure"/>
  <color symbol="n" value="8a5a2e" name="legno del timpano"/>
  <color symbol="O" value="a8703a" name="porta di assi"/>
  <color symbol="U" value="9fd8e8" alpha="0.4" name="vetro"/>
  <color symbol="R" value="d6ad55" name="paglia"/>
  <color symbol="r" value="94692a" name="orlo della paglia"/>
  <color symbol="H" value="2c1a0e" name="ferro"/>

  <!-- shuffle -->
  <box at="12 0 24" size="25 2 1" color="m"/>
  <prl in="m" out="B" p="0.5" steps="1"/>
  <all in="m" out="B"/>

  <!-- seed to the ground, plan as plinth -->
  <one in="Z B" out="B Z"/>
  <one in="X B" out="B X"/>
  <all in="X" out="P"/>
  <all in="PB" out="*P" steps="7" symmetry="(x)"/>
  <all in="P/B" out="*/P" steps="6" symmetry="(y)"/>

  <!-- random cut on the right: width varies -->
  <box at="18 0 0" size="5 1 1" color="h"/>
  <one in="h" out="k" steps="1"/>
  <all in="h" out="B"/>
  <all symmetry="()">
    <rule in="k/[BP]" out="k/k"/>
    <rule in="[BP]/k" out="k/k"/>
    <rule in="k[BP]" out="kk"/>
  </all>
  <all in="k" out="B"/>

  <!-- walls rise -->
  <all in="B P" out="X *"/>
  <all in="B X" out="X *" steps="15"/>

  <!-- door at the front, 4 wide, 15 tall, wall above -->
  <one steps="1" symmetry="()" in="XXXX/BBBB PPPP/BBBB" out="OOOO/**** ****/****"/>
  <all in="X O" out="O *" steps="14" symmetry="()"/>

  <!-- hollow the inside, ceiling kept -->
  <union symbol="?" values="XO"/>
  <prl in="***/*X*/*** ???/?X?/???" out="***/***/*** ***/*I*/***" p="1" steps="1"/>

  <!-- gable roof -->
  <all in="B X" out="R *"/>
  <all in="RB XB" out="*R **" symmetry="(x)"/>
  <all in="B R" out="Q *"/>
  <all in="B Q" out="Q *" steps="6"/>
  <all in="*Q B*" out="*B **" symmetry="(x)"/>
  <all in="R Q" out="* n" symmetry="(y)"/>
  <all in="n Q" out="* n" symmetry="(y)"/>
  <all in="Q" out="R"/>
  <all in="X" out="D"/>

  <!-- corner beams -->
  <all in="BB/BD" out="**/*N"/>

  <!-- one window at the front, one on a side -->
  <one steps="1" symmetry="()" in="DDD/BBB DDD/BBB DDD/BBB DDD/BBB" out="NNN/*** NUN/*** NUN/*** NNN/***"/>
  <one steps="1" symmetry="(y)" in="D/B D/B D/B D/B" out="N/* U/* U/* N/*"/>

  <map scale="2 2 2" values="BDPNnOURrHIdh">
    <rule in="D" out="DD/DD DD/DD"/>
    <rule in="P" out="PP/PP PP/PP"/>
    <rule in="N" out="NN/NN NN/NN"/>
    <rule in="n" out="nn/nn nn/nn"/>
    <rule in="O" out="BB/OO BB/OO"/>
    <rule in="U" out="UU/UU UU/UU"/>
    <rule in="R" out="RR/RR RR/RR"/>
    <color symbol="d" value="6e685e" name="fuga tra pietre"/>
    <color symbol="h" hidden="True" name="porta aperta"/>

    <!-- thatch edge -->
    <prl in="RB" out="r*" steps="1"/>
    <!-- stone courses -->
    <all in="DD DD" out="*d **" steps="1"/>
    <prl in="DD/DD" out="*d/**" p="0.3" steps="1"/>
    <!-- glass one voxel: inner half becomes air -->
    <all in="UU/BB" out="U*/**" symmetry="()" steps="1"/>
    <all in="U/U" out="B/*" symmetry="()"/>
    <!-- door planks and handle -->
    <all in="OO" out="*H" symmetry="()" steps="1"/>
    <all in="O O" out="O H" symmetry="()" steps="1"/>
  </map>

  <action name="open" label="Apri la porta">
    <all in="O" out="h"/>
  </action>
  <action name="close" label="Chiudi la porta">
    <all in="h" out="O"/>
  </action>
</sequence>
```
