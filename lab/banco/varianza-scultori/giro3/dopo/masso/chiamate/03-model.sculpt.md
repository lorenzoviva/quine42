# model.sculpt · primo · claude-opus-5-5 · 19 s · 9711 token d'ingresso (9319 in cache), 1720 d'uscita, 0 di ragionamento · $0.04

## Richiesta

Sculpt: Masso
What it looks like: un grosso sasso tondeggiante, coperto di muschio da un lato
Class: rock · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

```xml
<sequence values="BRSDMVYXZ" size="20 20 16" symmetry="(xy)" name="Masso muschioso">
  <color symbol="R" value="8e8c86" name="pietra"/>
  <color symbol="S" value="aaa8a0" name="pietra chiara"/>
  <color symbol="D" value="56544f" name="crepa"/>
  <color symbol="M" value="6f9a3e" name="muschio"/>
  <color symbol="V" hidden="True" name="dove nasce un lobo"/>
  <color symbol="X" hidden="True" name="lato possibile del muschio"/>
  <color symbol="Y" hidden="True" name="umido"/>
  <color symbol="Z" hidden="True" name="umido spento"/>
  <!-- Lobes on a disc on the ground -->
  <ellipsoid at="10 10 0" size="9 9 1" color="V"/>
  <box at="10 10 0" size="1 1 1" color="R"/>
  <one in="V" out="R" steps="2"/>
  <all in="V" out="B"/>
  <!-- The damp side: one of four, chosen by the seed -->
  <box at="1 10 0" size="1 1 1" color="X"/>
  <box at="18 10 0" size="1 1 1" color="X"/>
  <box at="10 1 0" size="1 1 1" color="X"/>
  <box at="10 18 0" size="1 1 1" color="X"/>
  <one in="X" out="Y" steps="1"/>
  <all in="X" out="B"/>
  <!-- A round mass, wider than tall -->
  <one steps="7" in="B R" out="R R"/>
  <one steps="900" symmetry="(xyz)" in="RB" out="RR"/>
  <one steps="350" in="RB" out="RR"/>
  <convolution neighborhood="Moore" steps="3">
    <rule in="B" out="R" values="R" sum="13..26"/>
    <rule in="R" out="B" values="R" sum="1..8"/>
  </convolution>
  <!-- Cracks and light stones as marks -->
  <prl steps="1">
    <rule in="R" out="S" p="0.08"/>
    <rule in="R" out="D" p="0.03"/>
  </prl>
  <!-- The damp air hugs one side -->
  <one steps="700" symmetry="(xyz)" in="YB" out="*Y"/>
  <all symmetry="(xyz)" in="Y[RSD]" out="ZM"/>
  <all symmetry="(xyz)" in="ZB" out="*Z" steps="1"/>
  <one steps="40" symmetry="(xyz)" in="MR" out="*M"/>
  <all in="[YZ]" out="B"/>
</sequence>
```
