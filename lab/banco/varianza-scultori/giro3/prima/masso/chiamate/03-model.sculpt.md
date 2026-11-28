# model.sculpt · primo · claude-opus-5-5 · 11 s · 8243 token d'ingresso (7852 in cache), 1011 d'uscita, 0 di ragionamento · $0.02

## Richiesta

Sculpt: Masso
What it looks like: un grosso sasso tondeggiante, coperto di muschio da un lato
Class: rock · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

```xml
<sequence values="BRSDMVkK" size="20 20 16" symmetry="(xy)" name="Masso">
  <color symbol="R" value="9a9b9f" name="pietra"/>
  <color symbol="S" value="b4b5b8" name="pietra chiara"/>
  <color symbol="D" value="5d5e66" name="crepa"/>
  <color symbol="M" value="6a8f3e" name="muschio"/>
  <color symbol="V" hidden="True" name="dove nasce un lobo"/>
  <color symbol="k" hidden="True" name="dove può nascere la gobba"/>
  <color symbol="K" hidden="True" name="la gobba"/>
  <!-- Lobes chosen on a disc on the ground -->
  <ellipsoid at="10 10 0" size="9 9 1" color="V"/>
  <box at="10 10 0" size="1 1 1" color="R"/>
  <one in="V" out="R" steps="2"/>
  <ellipsoid at="10 10 0" size="5 5 1" color="k" on="V"/>
  <prl steps="1" in="k" out="K" p="0.1"/>
  <one in="K" out="R" steps="1"/>
  <all in="[VkK]" out="B"/>
  <!-- A rounded dome: rise a little, then grow all round -->
  <one steps="6" in="B R" out="R R"/>
  <one steps="900" symmetry="(xyz)" in="RB" out="RR"/>
  <one steps="350" in="RB" out="RR"/>
  <convolution neighborhood="Moore" steps="4">
    <rule in="B" out="R" values="R" sum="13..26"/>
    <rule in="R" out="B" values="R" sum="1..9"/>
  </convolution>
  <!-- Light facets and a few cracks as lines -->
  <prl steps="1" in="B R" out="B S" p="0.25"/>
  <prl steps="1" in="R" out="D" p="0.01"/>
  <one steps="12" in="DR" out="*D" symmetry="(xyz)"/>
  <!-- Moss on one side only: surfaces facing west, and from the top downward on that side -->
  <prl steps="1" symmetry="()" in="B[RSD]" out="BM" p="0.08"/>
  <one steps="220" symmetry="()" in="BB/B[RSD]" out="**/*M"/>
  <one steps="120" symmetry="()" in="BM [RSD]B" out="BM M*"/>
  <one steps="80" symmetry="()" in="B[RSD] BM" out="BM **"/>
</sequence>
```
