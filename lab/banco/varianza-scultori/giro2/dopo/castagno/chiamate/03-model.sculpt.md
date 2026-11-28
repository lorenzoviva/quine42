# model.sculpt · primo · claude-opus-5-5 · 12 s · 10572 token d'ingresso (10180 in cache), 1376 d'uscita, 0 di ragionamento · $0.03

## Richiesta

Sculpt: Castagno
What it looks like: un albero dal tronco largo e la chioma tonda
Class: tree · box 40 × 40 × 60 voxels · at least 48 tall

## Risposta

<sequence values="BTGLNhkVrxC" size="40 40 60" symmetry="(xy)" name="Castagno">
  <color symbol="T" value="5e4030" name="tronco"/>
  <color symbol="G" value="6f8a3a" name="chioma"/>
  <color symbol="L" value="93ad55" name="chioma al sole"/>
  <color symbol="N" value="4c6428" name="chioma in ombra"/>
  <color symbol="C" value="8a5a2b" name="ricci"/>
  <color symbol="h" hidden="True" name="altezze possibili"/>
  <color symbol="k" hidden="True" name="quota scelta"/>
  <color symbol="V" hidden="True" name="sagoma della chioma"/>
  <color symbol="r" hidden="True" name="ramo che cresce"/>
  <color symbol="x" hidden="True" name="piede spoglio"/>
  <!-- Trunk height: chosen between 26 and 33 -->
  <box at="0 0 26" size="1 1 8" color="h"/>
  <one in="h" out="k" steps="1"/>
  <all in="h" out="B"/>
  <all in="kB" out="kk"/>
  <box at="20 20 0" size="1 1 1" color="r"/>
  <one steps="40">
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <all in="k" out="B"/>
  <!-- Broad trunk and flared foot with roots -->
  <cylinder at="20 20 0" size="5 5 22" color="T" on="B"/>
  <cylinder at="20 20 0" size="7 7 4" color="T" on="B"/>
  <cylinder at="20 20 0" size="9 9 1" color="T" on="B"/>
  <!-- Round crown outline -->
  <ellipsoid at="20 20 18" size="38 38 41" color="V" on="B"/>
  <box at="20 20 0" size="40 40 20" color="x" on="[BV]"/>
  <!-- Branches spread from the trunk into the crown -->
  <prl steps="1" in="VT" out="rT" p="0.08"/>
  <one steps="300">
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <!-- Leaves around wood -->
  <all steps="3" symmetry="(xyz)">
    <rule in="TV" out="TG"/>
    <rule in="GV" out="GG"/>
  </all>
  <one steps="9000" symmetry="(xyz)" in="GV" out="GG"/>
  <all in="[Vx]" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="G" out="B" values="B" sum="14..26" p="0.5"/>
  </convolution>
  <convolution neighborhood="Moore" steps="3">
    <rule in="G" out="B" values="B" sum="22..26"/>
  </convolution>
  <!-- Burrs in small patches among the leaves -->
  <prl steps="1" in="B G" out="B C" p="0.015"/>
  <prl steps="1">
    <rule in="B G" out="B L" p="0.7"/>
    <rule in="G B" out="N B" p="0.8"/>
  </prl>
</sequence>
