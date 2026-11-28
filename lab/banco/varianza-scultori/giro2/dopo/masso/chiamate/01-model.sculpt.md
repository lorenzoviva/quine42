# model.sculpt · primo · claude-opus-5-5 · 14 s · 9711 token d'ingresso (0 in cache), 1313 d'uscita, 0 di ragionamento · $0.07

## Richiesta

Sculpt: Masso
What it looks like: un grosso sasso tondeggiante, coperto di muschio da un lato
Class: rock · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

```xml
<sequence values="BRSDMVkK" size="20 20 16" symmetry="(xy)" name="Masso">
  <color symbol="R" value="8c8d95" name="granito"/>
  <color symbol="S" value="a9aab2" name="granito chiaro"/>
  <color symbol="D" value="5d5e68" name="crepa"/>
  <color symbol="M" value="5a8a3c" name="muschio"/>
  <color symbol="V" hidden="True" name="dove nasce un lobo"/>
  <color symbol="k" hidden="True" name="dove può nascere la gobba"/>
  <color symbol="K" hidden="True" name="la gobba"/>
  <!-- Lobes chosen on a disc on the ground -->
  <ellipsoid at="10 10 0" size="9 9 1" color="V"/>
  <box at="10 10 0" size="1 1 1" color="R"/>
  <one in="V" out="R" steps="2"/>
  <all in="V" out="B"/>
  <!-- A rounded rise in the middle -->
  <one steps="7" in="B R" out="R R"/>
  <!-- The round mass -->
  <one steps="900" symmetry="(xyz)" in="RB" out="RR"/>
  <one steps="250" in="RB" out="RR"/>
  <convolution neighborhood="Moore" steps="4">
    <rule in="B" out="R" values="R" sum="13..26"/>
    <rule in="R" out="B" values="R" sum="1..8"/>
  </convolution>
  <!-- Cracks as marks, few light facets -->
  <prl steps="1">
    <rule in="R" out="S" p="0.08"/>
    <rule in="R" out="D" p="0.03"/>
  </prl>
  <!-- Moss: seeds only on the faces looking east (+x), then it spreads over that side and on top -->
  <prl steps="1" in="[RSD]B" out="MB" p="0.06" symmetry="()"/>
  <prl steps="1" in="B [RSD]" out="B M" p="0.02" symmetry="()"/>
  <one steps="260" symmetry="()">
    <rule in="MB/[RSD]B" out="**/M*"/>
    <rule in="[RSD]B/MB" out="M*/**"/>
    <rule in="MB [RSD]B" out="** M*"/>
    <rule in="[RSD]B MB" out="M* **"/>
    <rule in="BB [RSD]M" out="BB M*"/>
    <rule in="BB/B[RSD] BM/B[RSD]" out="**/** **/*M"/>
  </one>
  <one steps="60" symmetry="()" in="BB M[RSD]" out="BB *M"/>
</sequence>
```
