# model.sculpt · primo · claude-opus-5-5 · 13 s · 9711 token d'ingresso (9319 in cache), 1186 d'uscita, 0 di ragionamento · $0.03

## Richiesta

Sculpt: Masso
What it looks like: un grosso sasso tondeggiante, coperto di muschio da un lato
Class: rock · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

```xml
<sequence values="BRSDMVkK" size="20 20 16" symmetry="(xy)" name="Masso">
  <color symbol="R" value="8c8d95" name="granito"/>
  <color symbol="S" value="a3a4ac" name="granito chiaro"/>
  <color symbol="D" value="55565f" name="crepa"/>
  <color symbol="M" value="6a8f45" name="muschio"/>
  <color symbol="V" hidden="True" name="dove nasce un lobo"/>
  <color symbol="k" hidden="True" name="segno"/>
  <color symbol="K" hidden="True" name="segno del muschio"/>
  <!-- Lobes: two or three seeds close together on the ground, for a rounded mass -->
  <ellipsoid at="10 10 0" size="7 7 1" color="V"/>
  <box at="10 10 0" size="1 1 1" color="R"/>
  <one in="V" out="R" steps="2"/>
  <all in="V" out="B"/>
  <!-- Rise a little from each lobe so it grows round and tall -->
  <one steps="12" in="B R" out="R R"/>
  <!-- The mass -->
  <one steps="900" symmetry="(xyz)" in="RB" out="RR"/>
  <one steps="250" in="RB" out="RR"/>
  <convolution neighborhood="Moore" steps="4">
    <rule in="B" out="R" values="R" sum="13..26"/>
    <rule in="R" out="B" values="R" sum="1..9"/>
  </convolution>
  <!-- Cracks as a few short dark lines -->
  <prl steps="1" in="R" out="D" p="0.006"/>
  <one steps="10" in="DR" out="*D" symmetry="(xyz)"/>
  <prl steps="1" in="B R" out="B S" p="0.08"/>
  <!-- Moss: only on the north side, seeded on the faces looking north, then spreading on the surface -->
  <prl steps="1" symmetry="()" in="B/[RSD]" out="B/M" p="0.12"/>
  <prl steps="1" symmetry="()" in="B [RS]" out="B K" p="0.05"/>
  <all in="K" out="R"/>
  <one steps="140" symmetry="()">
    <rule in="B/M/[RSD]" out="*/*/M"/>
    <rule in="BB M[RSD]" out="BB MM"/>
    <rule in="B B/M [RSD]" out="* */* M"/>
  </one>
  <one steps="60" symmetry="(xy)" in="BB M[RS]" out="BB MM"/>
</sequence>
```
