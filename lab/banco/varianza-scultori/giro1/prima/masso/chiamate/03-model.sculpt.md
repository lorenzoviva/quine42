# model.sculpt · primo · claude-opus-5-5 · 12 s · 8244 token d'ingresso (7852 in cache), 1092 d'uscita, 0 di ragionamento · $0.03

## Richiesta

Sculpt: Masso
What it looks like: un grosso sasso tondeggiante, coperto di muschio da un lato
Class: rock · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

```xml
<sequence values="BRSDMVkK" size="20 20 16" symmetry="(xy)" name="Masso">
  <color symbol="R" value="8e8f96" name="pietra"/>
  <color symbol="S" value="a3a4ab" name="pietra chiara"/>
  <color symbol="D" value="56575f" name="crepa"/>
  <color symbol="M" value="6f9a45" name="muschio"/>
  <color symbol="V" hidden="True" name="dove nasce un lobo"/>
  <color symbol="k" hidden="True" name="segno"/>
  <color symbol="K" hidden="True" name="segno del muschio"/>
  <!-- Lobes chosen on a disc on the ground -->
  <ellipsoid at="10 10 0" size="9 9 1" color="V"/>
  <box at="10 10 0" size="1 1 1" color="R"/>
  <one in="V" out="R" steps="2"/>
  <all in="V" out="B"/>
  <!-- A low rounded core rising from the centre -->
  <one steps="5" in="B R" out="R R"/>
  <!-- The mass: round growth, then wider than tall -->
  <one steps="900" symmetry="(xyz)" in="RB" out="RR"/>
  <one steps="350" in="RB" out="RR"/>
  <convolution neighborhood="Moore" steps="4">
    <rule in="B" out="R" values="R" sum="13..26"/>
    <rule in="R" out="B" values="R" sum="1..8"/>
  </convolution>
  <!-- Light facets and a few crack lines -->
  <prl steps="1" in="R" out="S" p="0.08"/>
  <prl steps="1" in="B R" out="B k" p="0.015"/>
  <one steps="2" in="k" out="D"/>
  <all in="k" out="R"/>
  <one steps="10" in="D R" out="* D"/>
  <!-- Moss on one side only: the north face and the top leaning to it -->
  <prl steps="1" symmetry="()" in="B/[RS]" out="*/K" p="0.12"/>
  <prl steps="1" symmetry="()" in="B [RS]" out="* K" p="0.03"/>
  <all in="K" out="M"/>
  <one steps="140" symmetry="()" in="B/M [RS]" out="*/* M"/>
  <one steps="160" symmetry="()" in="BB/M[RS]" out="**/*M"/>
  <one steps="120" in="B B M [RS]" out="B B M M"/>
  <convolution neighborhood="NoCorners" steps="1">
    <rule in="M" out="R" values="M" sum="0..1"/>
  </convolution>
</sequence>
```
