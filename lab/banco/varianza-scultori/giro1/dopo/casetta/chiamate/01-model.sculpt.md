# model.sculpt · primo · claude-opus-5-5 · 37 s · 12957 token d'ingresso (0 in cache), 4026 d'uscita, 0 di ragionamento · $0.15

## Richiesta

Sculpt: Casetta del pastore
What it looks like: una casetta di pietra a un piano col tetto di paglia, la porta davanti e una finestra
Class: building · box 50 × 50 × 50 voxels · at least 30 tall

Parts of the seed the program may include with <import file="…"/> where the thing has one, instead of writing it: build what the part reads, mark what it asks, include it, give its letters your colours and use them for nothing else (each says what it reads and writes; never use S nor #90-#97):
- <import file="part-leaf"/>: Leaves and lids that open (part-leaf), included after the piece is built: write each leaf shut with L, one voxel thick on a face with air in front of it, and its hinge with #80, the air cell in front of the end it turns on, at every layer of the leaf (a lid: the air over its back edge, all along it). It writes #81, hidden, where the leaf turns open on its hinge, out into the air as far as the leaf is wide (leave that air free; two hinges at the two ends of one run of L share it). The actions are yours: <action name="open" label="Apri le ante"><all><rule in="L" out="#82"/><rule in="#81" out="#83"/></all></action>, close back; #82 is hidden, give #83 the colour of L.
- <import file="part-window"/>: Rows of windows (part-window), included after the walls have risen, outside <pieces> and before part-slits: mark with U a band of your walls through their whole thickness, as tall as a window with its sill and lintel (8 to 16), with your wall above and under it. On every straight stretch of a face with air in front and past its ends (a corner, a door) it centres a window 8 wide (9 on an odd stretch), then outward piers of 6 and windows of 8 while 3 of wall stay at the end (on a stretch that runs to the edge of the box, from its free end; none on the faces of an inner corner, a room): the frame N, the sill jutting out by one, the glass G, the wall open behind it. What is left of the band stays U: turn it back to your wall after (<prl in="U" out="W"/>). Give N and G your colours.

## Risposta

```xml
<sequence values="BXQIWNDnOURrGHhkm" size="25 25 24" origin="True" symmetry="(xy)">
  <color symbol="X" hidden="True" name="volume casetta"/>
  <color symbol="Q" hidden="True" name="prisma tetto"/>
  <color symbol="I" hidden="True" name="interno"/>
  <color symbol="D" value="8a8478" name="pietra grigia"/>
  <color symbol="N" value="4a2e18" name="legno scuro travi"/>
  <color symbol="n" value="7a4d28" name="legno del timpano"/>
  <color symbol="O" value="9a6233" name="porta di assi"/>
  <color symbol="U" value="68a6b8" name="vetro finestra"/>
  <color symbol="R" value="d6a74c" name="paglia chiara"/>
  <color symbol="r" value="9a6e2a" name="paglia scura"/>
  <color symbol="G" value="5a7a38" name="muschio"/>
  <color symbol="H" value="2c1a0e" name="ferramenta"/>
  <color symbol="h" hidden="True" name="misure possibili"/>
  <color symbol="k" hidden="True" name="il taglio"/>
  <color symbol="m" hidden="True" name="mescola"/>
  <union symbol="?" values="DI"/>

  <box at="12 0 23" size="25 2 1" color="m"/>
  <prl in="m" out="B" p="0.5" steps="1"/>
  <all in="m" out="B"/>

  <one in="X B" out="B X"/>
  <all in="XB" out="*X" steps="7" symmetry="(x)"/>
  <all in="X/B" out="*/X" steps="6" symmetry="(y)"/>
  <all in="B X" out="X *" steps="13"/>

  <box at="16 0 0" size="7 1 1" color="h"/>
  <one in="h" out="k" steps="1"/>
  <all in="h" out="B"/>
  <all symmetry="()">
    <rule in="k/[BXQIWNDnOURrGHhm]" out="k/k"/>
    <rule in="[BXQIWNDnOURrGHhm]/k" out="k/k"/>
    <rule in="[BXQIWNDnOURrGHhm] k" out="k k"/>
    <rule in="k [BXQIWNDnOURrGHhm]" out="k k"/>
    <rule in="k[BXQIWNDnOURrGHhm]" out="kk"/>
  </all>
  <all in="k" out="B"/>
  <box at="0 9 0" size="1 7 1" color="h"/>
  <one in="h" out="k" steps="1"/>
  <all in="h" out="B"/>
  <all symmetry="()">
    <rule in="k[BXQIWNDnOURrGHhm]" out="kk"/>
    <rule in="[BXQIWNDnOURrGHhm]k" out="kk"/>
    <rule in="[BXQIWNDnOURrGHhm] k" out="k k"/>
    <rule in="k [BXQIWNDnOURrGHhm]" out="k k"/>
    <rule in="[BXQIWNDnOURrGHhm]/k" out="k/k"/>
  </all>
  <all in="k" out="B"/>
  <box at="24 24 11" size="1 1 3" color="h"/>
  <one in="h" out="k" steps="1"/>
  <all in="h" out="B"/>
  <all in="k[BXQIWNDnOURrGHhm]" out="kk"/>
  <all in="[BXQIWNDnOURrGHhm] k" out="k *"/>
  <all in="k" out="B"/>

  <!-- gable roof -->
  <all in="B X" out="R *"/>
  <all in="RB XB" out="*R **" symmetry="(x)"/>
  <all in="B R" out="Q *"/>
  <all in="B Q" out="Q *" steps="8"/>
  <all in="*Q B*" out="*B **" symmetry="(x)"/>
  <all in="R Q" out="* n" symmetry="(y)"/>
  <all in="n Q" out="* n" symmetry="(y)"/>

  <all in="X" out="D"/>
  <all in="Q" out="R"/>

  <!-- hollow inside -->
  <all in="*?*/???/*?* *?*/?D?/*?* *?*/???/*?*" out="***/***/*** ***/*I*/*** ***/***/***"/>

  <all in="BB/BD" out="**/*N"/>

  <!-- door through the wall -->
  <one steps="1" symmetry="()">
    <in>DDDD/DDDD/BBBB IIII/DDDD/BBBB IIII/DDDD/BBBB IIII/DDDD/BBBB IIII/DDDD/BBBB IIII/DDDD/BBBB IIII/DDDD/BBBB IIII/DDDD/BBBB DDDD/DDDD/BBBB</in>
    <out>****/NNNN/**** ****/NOON/**** ****/NOON/**** ****/NOON/**** ****/NOON/**** ****/NOON/**** ****/NOON/**** ****/NOON/**** ****/NNNN/****</out>
  </one>

  <one steps="1" symmetry="(x)" in="DDD/BBB DDD/BBB DDD/BBB" out="NNN/*** NUN/*** NNN/***"/>
  <one steps="1" symmetry="(y)" in="D/B D/B D/B" out="N/* U/* N/*"/>

  <map scale="2 2 2" values="BDNnOURrGHdFpIk">
    <rule in="D" out="DD/DD DD/DD"/>
    <rule in="N" out="NN/NN NN/NN"/>
    <rule in="n" out="nn/nn nn/nn"/>
    <rule in="O" out="OO/OO OO/OO"/>
    <rule in="U" out="UU/UU UU/UU"/>
    <rule in="R" out="RR/RR RR/RR"/>
    <rule in="I" out="II/II II/II"/>
    <color symbol="d" value="5f5950" name="fuga tra pietre"/>
    <color symbol="F" value="a39d92" name="luce pietra"/>
    <color symbol="p" value="a8daf0" name="riflesso vetro"/>
    <color symbol="I" hidden="True" name="interno"/>
    <color symbol="k" hidden="True" name="porta aperta"/>

    <prl in="RB" out="r*" steps="1"/>
    <prl in="B R" out="* r" p="0.2" steps="1"/>
    <all in="DD DD" out="*d **" steps="1"/>
    <prl in="DD/DD" out="*d/**" p="0.3" steps="1"/>
    <prl in="B D" out="* F" p="0.2" steps="1"/>
    <all in="OO" out="*H" symmetry="()" steps="1"/>
    <all in="UU" out="Up" symmetry="()" steps="1"/>
    <all in="U U" out="N *" symmetry="()" steps="1"/>
    <prl in="B/D" out="*/G" p="0.35" steps="1" symmetry="()"/>
  </map>

  <action name="open" label="Apri la porta">
    <all><rule in="O" out="k"/><rule in="H" out="h"/></all>
  </action>
  <action name="close" label="Chiudi la porta">
    <all><rule in="k" out="O"/><rule in="h" out="H"/></all>
  </action>
</sequence>
```
