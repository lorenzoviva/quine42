# model.sculpt · primo · claude-opus-5-5 · 13 s · 8243 token d'ingresso (0 in cache), 1298 d'uscita, 0 di ragionamento · $0.07

## Richiesta

Sculpt: Masso
What it looks like: un grosso sasso tondeggiante, coperto di muschio da un lato
Class: rock · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

```xml
<sequence values="BRSDMVkK" size="20 20 16" symmetry="(xy)" name="Masso muschiato">
  <color symbol="R" value="8e8f97" name="granito"/>
  <color symbol="S" value="aeafb6" name="granito chiaro"/>
  <color symbol="D" value="56575f" name="crepa"/>
  <color symbol="M" value="6a9442" name="muschio"/>
  <color symbol="V" hidden="True" name="dove nasce un lobo"/>
  <color symbol="k" hidden="True" name="dove può nascere la gobba"/>
  <color symbol="K" hidden="True" name="la gobba"/>
  <!-- The choices: two or three lobes on a disc at the ground -->
  <ellipsoid at="10 10 0" size="9 9 1" color="V"/>
  <box at="10 10 0" size="1 1 1" color="R"/>
  <one in="V" out="R" steps="2"/>
  <ellipsoid at="10 10 0" size="5 5 1" color="k" on="V"/>
  <prl steps="1" in="k" out="K" p="0.08"/>
  <one in="K" out="R" steps="1"/>
  <all in="[VkK]" out="B"/>
  <!-- A low rounded rise above the lobes -->
  <one steps="6" in="B R" out="R R"/>
  <!-- The mass: roundish, wider than tall -->
  <one steps="700" symmetry="(xyz)" in="RB" out="RR"/>
  <one steps="350" in="RB" out="RR"/>
  <convolution neighborhood="Moore" steps="4">
    <rule in="B" out="R" values="R" sum="13..26"/>
    <rule in="R" out="B" values="R" sum="1..8"/>
  </convolution>
  <!-- Light patches and a few cracks -->
  <prl steps="1">
    <rule in="R" out="S" p="0.08"/>
    <rule in="R" out="D" p="0.03"/>
  </prl>
  <!-- Moss: seeded only on the west-facing flank and the top of that side -->
  <prl steps="1" in="BR" out="BM" p="0.15" symmetry="()"/>
  <prl steps="1" in="BS" out="BM" p="0.15" symmetry="()"/>
  <one steps="140" symmetry="()">
    <rule in="BM/B[RSD]" out="BM/BM"/>
    <rule in="BM/B[RSD]" out="BM/BM"/>
    <rule in="B[RSD]/BM" out="BM/BM"/>
    <rule in="B B M [RSD]" out="B B M M"/>
    <rule in="B B [RSD] M" out="B B M M"/>
    <rule in="B B M[RSD]" out="B B MM"/>
  </one>
</sequence>
```
