# model.sculpt · primo · claude-opus-5-5 · 13 s · 9711 token d'ingresso (9319 in cache), 1084 d'uscita, 0 di ragionamento · $0.03

## Richiesta

Sculpt: Masso
What it looks like: un grosso sasso tondeggiante, coperto di muschio da un lato
Class: rock · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

```xml
<sequence values="BRSDMVkK" size="20 20 16" symmetry="(xy)" name="Masso">
  <color symbol="R" value="8e8c88" name="pietra"/>
  <color symbol="S" value="aaa8a2" name="pietra chiara"/>
  <color symbol="D" value="5c5a58" name="crepa"/>
  <color symbol="M" value="6f9a44" name="muschio"/>
  <color symbol="V" hidden="True" name="dove nasce un lobo"/>
  <color symbol="k" hidden="True" name="segno"/>
  <color symbol="K" hidden="True" name="segno scelto"/>
  <!-- Lobes chosen on a disc on the ground -->
  <ellipsoid at="10 10 0" size="9 9 1" color="V"/>
  <box at="10 10 0" size="1 1 1" color="R"/>
  <one in="V" out="R" steps="2"/>
  <all in="V" out="B"/>
  <!-- A rounded dome rising from the lobes -->
  <one steps="5" in="B R" out="R R"/>
  <one steps="900" symmetry="(xyz)" in="RB" out="RR"/>
  <one steps="250" in="RB" out="RR"/>
  <convolution neighborhood="Moore" steps="4">
    <rule in="B" out="R" values="R" sum="13..26"/>
    <rule in="R" out="B" values="R" sum="1..9"/>
  </convolution>
  <!-- A few cracks as marks -->
  <prl steps="1" in="B R" out="B D" p="0.04"/>
  <one steps="10" in="D/R" out="*/D" symmetry="(xy)"/>
  <!-- Moss on one side: the shaded north face and the top beside it -->
  <prl steps="1" in="B/R" out="*/M" p="0.08" symmetry="()"/>
  <one steps="140" symmetry="(xyz)">
    <rule in="B B/M R" out="* */* M"/>
    <rule in="BB/MR" out="**/*M"/>
  </one>
  <one steps="60" in="B R/M *" out="* M/* *" symmetry="(x)"/>
</sequence>
```
