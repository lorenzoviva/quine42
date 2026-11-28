# model.sculpt · primo · claude-opus-5-5 · 17 s · 8244 token d'ingresso (7852 in cache), 1496 d'uscita, 0 di ragionamento · $0.03

## Richiesta

Sculpt: Masso
What it looks like: un grosso sasso tondeggiante, coperto di muschio da un lato
Class: rock · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

```xml
<sequence values="BRSDMVkK" size="20 20 16" symmetry="(xy)" name="Masso">
  <color symbol="R" value="9c9ca2" name="pietra"/>
  <color symbol="S" value="b4b4ba" name="pietra chiara"/>
  <color symbol="D" value="5a5b64" name="crepa"/>
  <color symbol="M" value="5b8a37" name="muschio"/>
  <color symbol="V" hidden="True" name="dove nasce un lobo"/>
  <color symbol="k" hidden="True" name="dove nasce la gobba"/>
  <color symbol="K" hidden="True" name="la gobba"/>
  <!-- The choices: lobes on a disc on the ground -->
  <ellipsoid at="10 10 0" size="9 9 1" color="V"/>
  <box at="10 10 0" size="1 1 1" color="R"/>
  <one in="V" out="R" steps="2"/>
  <ellipsoid at="10 10 0" size="5 5 1" color="k" on="V"/>
  <prl steps="1" in="k" out="K" p="0.1"/>
  <one in="K" out="R" steps="1"/>
  <all in="[VkK]" out="B"/>
  <!-- A low core column so it is roundish and tall enough -->
  <one steps="7" in="B R" out="R R"/>
  <!-- The mass: round growth -->
  <one steps="900" symmetry="(xyz)" in="RB" out="RR"/>
  <one steps="250" in="RB" out="RR"/>
  <convolution neighborhood="Moore" steps="4">
    <rule in="B" out="R" values="R" sum="13..26"/>
    <rule in="R" out="B" values="R" sum="1..8"/>
  </convolution>
  <!-- Tone and a few cracks -->
  <prl steps="1">
    <rule in="R" out="S" p="0.08"/>
    <rule in="R" out="D" p="0.03"/>
  </prl>
  <!-- Moss: born on the north face, spreading over it and onto the top -->
  <prl steps="1" symmetry="()" in="B/[RSD]" out="*/M" p="0.06"/>
  <one steps="220" symmetry="()">
    <rule in="BB/M[RSD]" out="**/*M"/>
    <rule in="B/M B/[RSD]" out="*/* */M"/>
    <rule in="B/[RSD] B/M" out="*/M */*"/>
  </one>
  <one steps="90" in="BB M[RSD]" out="** *M"/>
</sequence>
```
