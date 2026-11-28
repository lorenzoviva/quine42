# model.sculpt · primo · claude-opus-5-5 · 16 s · 9710 token d'ingresso (0 in cache), 1452 d'uscita, 0 di ragionamento · $0.08

## Richiesta

Sculpt: Masso
What it looks like: un grosso sasso tondeggiante, coperto di muschio da un lato
Class: rock · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

```xml
<sequence values="BRSDMVkK" size="20 20 16" symmetry="(xy)" name="Masso">
  <color symbol="R" value="8e8f96" name="granito"/>
  <color symbol="S" value="a8a9b0" name="granito chiaro"/>
  <color symbol="D" value="5a5b64" name="crepa"/>
  <color symbol="M" value="5f8f3e" name="muschio"/>
  <color symbol="V" hidden="True" name="dove nasce un lobo"/>
  <color symbol="k" hidden="True" name="segno"/>
  <color symbol="K" hidden="True" name="segno scelto"/>
  <!-- Lobes chosen on a disc on the ground -->
  <ellipsoid at="10 10 0" size="9 9 1" color="V"/>
  <box at="10 10 0" size="1 1 1" color="R"/>
  <one in="V" out="R" steps="2"/>
  <all in="V" out="B"/>
  <!-- Rise a little so it is round, not flat -->
  <one steps="6" in="B R" out="R R"/>
  <!-- The rounded mass -->
  <one steps="900" symmetry="(xyz)" in="RB" out="RR"/>
  <one steps="200" in="RB" out="RR"/>
  <convolution neighborhood="Moore" steps="4">
    <rule in="B" out="R" values="R" sum="13..26"/>
    <rule in="R" out="B" values="R" sum="1..8"/>
  </convolution>
  <!-- Light stone patches and a few cracks -->
  <prl steps="1" in="R" out="S" p="0.08"/>
  <one steps="2" in="R" out="K"/>
  <one steps="10" in="KR" out="*K"/>
  <all in="K" out="D"/>
  <!-- Moss on one side only: seeds on the west face and top-west -->
  <prl steps="1" symmetry="()" in="B[RSD]" out="BM" p="0.12"/>
  <prl steps="1" symmetry="()" in="BB [RSD]B" out="BB M*" p="0.08"/>
  <one steps="260" symmetry="()">
    <rule in="B[RSD] BM" out="BM **"/>
    <rule in="BM B[RSD]" out="** BM"/>
    <rule in="BM/B[RSD]" out="**/*M"/>
    <rule in="B[RSD]/BM" out="*M/**"/>
    <rule in="BB [RSD]M" out="BB M*"/>
  </one>
</sequence>
```
