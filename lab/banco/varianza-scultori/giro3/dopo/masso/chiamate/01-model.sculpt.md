# model.sculpt · primo · claude-opus-5-5 · 14 s · 9711 token d'ingresso (9319 in cache), 1221 d'uscita, 0 di ragionamento · $0.03

## Richiesta

Sculpt: Masso
What it looks like: un grosso sasso tondeggiante, coperto di muschio da un lato
Class: rock · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

```xml
<sequence values="BRSDMVkK" size="20 20 16" symmetry="(xy)" name="Masso">
  <color symbol="R" value="8c8d95" name="granito"/>
  <color symbol="S" value="a9aab2" name="granito chiaro"/>
  <color symbol="D" value="4f505a" name="crepa"/>
  <color symbol="M" value="6a9a48" name="muschio"/>
  <color symbol="V" hidden="True" name="dove nasce un lobo"/>
  <color symbol="k" hidden="True" name="dove può nascere la gobba"/>
  <color symbol="K" hidden="True" name="la gobba"/>
  <!-- The choices: lobes on a disc on the ground -->
  <ellipsoid at="10 10 0" size="9 9 1" color="V"/>
  <box at="10 10 0" size="1 1 1" color="R"/>
  <one in="V" out="R" steps="2"/>
  <ellipsoid at="10 10 0" size="5 5 1" color="k" on="V"/>
  <prl steps="1" in="k" out="K" p="0.08"/>
  <one in="K" out="R" steps="1"/>
  <all in="[VkK]" out="B"/>
  <!-- A rounded rise from the centre -->
  <one steps="6" in="B R" out="R R"/>
  <!-- The mass: round growth, then smoothing -->
  <one steps="900" symmetry="(xyz)" in="RB" out="RR"/>
  <one steps="250" in="RB" out="RR"/>
  <convolution neighborhood="Moore" steps="4">
    <rule in="B" out="R" values="R" sum="13..26"/>
    <rule in="R" out="B" values="R" sum="1..9"/>
  </convolution>
  <!-- Light stone patches and a few cracks -->
  <prl steps="1" in="R" out="S" p="0.06"/>
  <one steps="40" in="SR" out="*S" symmetry="(xyz)"/>
  <prl steps="1" in="B R" out="B D" p="0.008"/>
  <one steps="12" in="DR" out="*D" symmetry="(xyz)"/>
  <!-- Moss on one side only: the west face and the top near it -->
  <prl steps="1" in="B[RS]" out="*M" p="0.08" symmetry="()"/>
  <one steps="260" symmetry="()">
    <rule in="BM/B[RSD]" out="**/*M"/>
    <rule in="BM/[RSD]*" out="**/M*"/>
    <rule in="M/[RSD] */B" out="*/* */M" />
    <rule in="BB M[RSD]" out="BB MM"/>
    <rule in="B M/B *" out="B */B M"/>
  </one>
  <one steps="120" symmetry="()">
    <rule in="B B/M [RSD]" out="B B/* M"/>
    <rule in="B [RSD]/B M" out="B M/B *"/>
  </one>
</sequence>
```
