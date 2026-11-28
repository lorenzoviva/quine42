# model.sculpt · primo · claude-opus-5-5 · 11 s · 8242 token d'ingresso (0 in cache), 1050 d'uscita, 0 di ragionamento · $0.06

## Richiesta

Sculpt: Masso
What it looks like: un grosso sasso tondeggiante, coperto di muschio da un lato
Class: rock · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

```xml
<sequence values="BRSDMVkK" size="20 20 16" symmetry="(xy)" name="Masso">
  <color symbol="R" value="8c8d95" name="granito"/>
  <color symbol="S" value="a9aab2" name="granito chiaro"/>
  <color symbol="D" value="4e4f58" name="crepa"/>
  <color symbol="M" value="5f8f3e" name="muschio"/>
  <color symbol="V" hidden="True" name="dove nasce un lobo"/>
  <color symbol="k" hidden="True" name="dove può nascere la gobba"/>
  <color symbol="K" hidden="True" name="la gobba"/>
  <!-- Choices: lobes on a disc on the ground -->
  <ellipsoid at="10 10 0" size="9 9 1" color="V"/>
  <box at="10 10 0" size="1 1 1" color="R"/>
  <one in="V" out="R" steps="2"/>
  <ellipsoid at="10 10 0" size="5 5 1" color="k" on="V"/>
  <prl steps="1" in="k" out="K" p="0.1"/>
  <one in="K" out="R" steps="1"/>
  <all in="[VkK]" out="B"/>
  <!-- Rise a little from each lobe to make it rounded, not flat -->
  <one steps="7" in="B R" out="R R"/>
  <!-- The mass: round growth -->
  <one steps="900" symmetry="(xyz)" in="RB" out="RR"/>
  <one steps="250" in="RB" out="RR"/>
  <convolution neighborhood="Moore" steps="4">
    <rule in="B" out="R" values="R" sum="13..26"/>
    <rule in="R" out="B" values="R" sum="1..8"/>
  </convolution>
  <!-- Light facets and a few cracks as marks -->
  <prl steps="1" in="B R" out="B S" p="0.35"/>
  <prl steps="1" in="R" out="D" p="0.015"/>
  <one steps="12" in="DR" out="*D" symmetry="(xyz)"/>
  <!-- Moss on one side only: the north face (empty behind) and the top near it -->
  <prl steps="1" in="B/[RSD]" out="*/M" p="0.08" symmetry="()"/>
  <one steps="220" in="B/[RSD]" out="*/M" symmetry="()"/>
  <one steps="60" in="B M[RS]" out="B MM" symmetry="(xy)"/>
  <one steps="40" in="B [RS]/B M" out="B M/B M" symmetry="()"/>
</sequence>
```
