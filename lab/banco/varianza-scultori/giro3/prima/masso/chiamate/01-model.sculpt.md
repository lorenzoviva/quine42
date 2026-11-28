# model.sculpt · primo · claude-opus-5-5 · 14 s · 8244 token d'ingresso (7852 in cache), 1284 d'uscita, 0 di ragionamento · $0.03

## Richiesta

Sculpt: Masso
What it looks like: un grosso sasso tondeggiante, coperto di muschio da un lato
Class: rock · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

```xml
<sequence values="BRSDMVkK" size="20 20 16" symmetry="(xy)" name="Masso">
  <color symbol="R" value="8e8f96" name="pietra"/>
  <color symbol="S" value="aaabb2" name="pietra chiara"/>
  <color symbol="D" value="56575f" name="crepa"/>
  <color symbol="M" value="6a9a44" name="muschio"/>
  <color symbol="V" hidden="True" name="dove nasce un lobo"/>
  <color symbol="k" hidden="True" name="dove nasce il muschio"/>
  <color symbol="K" hidden="True" name="segno"/>
  <!-- Lobes: a central one and one or two close beside it, for a round mass -->
  <ellipsoid at="10 10 0" size="7 7 1" color="V"/>
  <box at="10 10 0" size="1 1 1" color="R"/>
  <one in="V" out="R" steps="2"/>
  <all in="V" out="B"/>
  <!-- Rises as a dome -->
  <one steps="5" in="B R" out="R R"/>
  <!-- The mass, roundish -->
  <one steps="900" symmetry="(xyz)" in="RB" out="RR"/>
  <one steps="200" in="RB" out="RR"/>
  <convolution neighborhood="Moore" steps="4">
    <rule in="B" out="R" values="R" sum="13..26"/>
    <rule in="R" out="B" values="R" sum="1..8"/>
  </convolution>
  <!-- Cracks as short lines, a few light stones -->
  <prl steps="1">
    <rule in="R" out="S" p="0.08"/>
    <rule in="R" out="K" p="0.012"/>
  </prl>
  <one steps="12" in="KR" out="KD"/>
  <all in="K" out="D"/>
  <!-- Moss: one seed on the top surface, spreading over one side -->
  <one steps="1" in="B R" out="B M"/>
  <one steps="1" in="B S" out="B M"/>
  <one steps="1" in="B D" out="B M"/>
  <one steps="1" in="BM" out="BM"/>
  <one steps="220" in="B[RSD]/BM" out="BM/BM"/>
  <one steps="180" in="BB M[RSD]" out="BB MM"/>
  <one steps="120" in="B[RSD] BM" out="BM BM"/>
  <!-- Smooth the moss patch: holes inside filled -->
  <convolution neighborhood="NoCorners" steps="2">
    <rule in="R" out="M" values="M" sum="7..18"/>
    <rule in="S" out="M" values="M" sum="7..18"/>
  </convolution>
</sequence>
```
